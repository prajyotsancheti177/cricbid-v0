/**
 * Auction State Manager
 * In-memory state management for active auctions
 * Each tournament can have one active auction session
 */

const crypto = require("crypto");
const prisma = require("../db/prisma");
const { computeMaxBiddableAmount, describeCategoryLimit } = require("./teamService");
const { playerWithoutPhone, teamWithoutPhones } = require("../utils/maskMobile");

// Store active auctions by tournamentId
const activeAuctions = new Map();

/*
 * The map above is the source of truth while the process lives. A restart,
 * deploy or crash would otherwise lose whichever lot is on the block, so every
 * change is mirrored to auction_live_state and read back at boot.
 */

// Writes are coalesced per tournament: a burst of bids becomes one row update.
const PERSIST_DEBOUNCE_MS = 250;
const pendingWrites = new Map();

/** Fields worth surviving a restart. Socket ids and viewer sets are not. */
const snapshotOf = (auction) => ({
  isActive: auction.isActive,
  auctionMode: auction.auctionMode,
  selectedCategory: auction.selectedCategory,
  currentPlayer: auction.currentPlayer,
  currentBid: auction.currentBid,
  leadingTeam: auction.leadingTeam,
  bidHistory: auction.bidHistory,
  teamBids: auction.teamBids,
  teams: auction.teams,
  playerNumber: auction.playerNumber,
  bidPrice: auction.bidPrice,
  auctioneerUserId: auction.auctioneerUserId,
  bidIncrementSlabs: auction.bidIncrementSlabs,
  presetOrder: auction.presetOrder || null,
});

/**
 * Mirror an auction to the database. Fire-and-forget on purpose: the live room
 * must never wait on, or fail because of, the backup write.
 */
const persist = (tournamentId) => {
  if (pendingWrites.has(tournamentId)) clearTimeout(pendingWrites.get(tournamentId));
  pendingWrites.set(tournamentId, setTimeout(async () => {
    pendingWrites.delete(tournamentId);
    const auction = activeAuctions.get(tournamentId);
    if (!auction) return;
    try {
      const snapshot = snapshotOf(auction);
      await prisma.auctionLiveState.upsert({
        where: { tournamentId },
        create: { tournamentId, snapshot },
        update: { snapshot },
      });
    } catch (err) {
      console.error("[auction] could not persist live state:", err.message);
    }
  }, PERSIST_DEBOUNCE_MS));
};

/** Drop the mirror when an auction ends or is cleared. */
const forget = async (tournamentId) => {
  if (pendingWrites.has(tournamentId)) {
    clearTimeout(pendingWrites.get(tournamentId));
    pendingWrites.delete(tournamentId);
  }
  try {
    await prisma.auctionLiveState.deleteMany({ where: { tournamentId } });
  } catch (err) {
    console.error("[auction] could not clear live state:", err.message);
  }
};

/**
 * Reload auctions that were live when the process stopped.
 *
 * The auctioneer's socket is gone, so auctioneerSocketId starts null and the
 * first claim re-attaches them (setAuctioneer already recognises the same
 * auctioneerUserId reconnecting). Rows older than the cutoff are stale — an
 * auction nobody ended days ago — and are dropped rather than resurrected.
 */
const restoreFromDatabase = async ({ maxAgeHours = 12 } = {}) => {
  try {
    const rows = await prisma.auctionLiveState.findMany();
    const cutoff = Date.now() - maxAgeHours * 3600 * 1000;
    let restored = 0, dropped = 0;

    for (const row of rows) {
      if (new Date(row.updatedAt).getTime() < cutoff) {
        await prisma.auctionLiveState.deleteMany({ where: { tournamentId: row.tournamentId } });
        dropped++;
        continue;
      }
      const snap = row.snapshot || {};
      activeAuctions.set(row.tournamentId, {
        tournamentId: row.tournamentId,
        isActive: snap.isActive ?? false,
        auctionMode: snap.auctionMode ?? null,
        selectedCategory: snap.selectedCategory ?? null,
        currentPlayer: snap.currentPlayer ?? null,
        currentBid: snap.currentBid ?? 0,
        leadingTeam: snap.leadingTeam ?? null,
        bidHistory: snap.bidHistory ?? [],
        teamBids: snap.teamBids ?? {},
        teams: snap.teams ?? [],
        playerNumber: snap.playerNumber ?? 1,
        bidPrice: snap.bidPrice ?? 0,
        auctioneerSocketId: null,
        auctioneerUserId: snap.auctioneerUserId ?? null,
        bidIncrementSlabs: snap.bidIncrementSlabs ?? [],
        presetOrder: snap.presetOrder ?? null,
        connectedViewers: new Set(),
      });
      restored++;
    }

    if (restored || dropped) {
      console.log(`[auction] restored ${restored} live auction(s); dropped ${dropped} stale`);
    }
    return { restored, dropped };
  } catch (err) {
    console.error("[auction] could not restore live state:", err.message);
    return { restored: 0, dropped: 0 };
  }
};

/**
 * Create or get an auction session for a tournament
 */
const getOrCreateAuction = (tournamentId) => {
  if (!activeAuctions.has(tournamentId)) {
    activeAuctions.set(tournamentId, {
      tournamentId,
      isActive: false,
      auctionMode: null, // 'category' | 'manual' | 'serial'
      selectedCategory: null,
      currentPlayer: null,
      currentBid: 0,
      leadingTeam: null,
      bidHistory: [],
      teamBids: {}, // { teamId: lastBidAmount }
      teams: [],
      playerNumber: 1,
      bidPrice: 0, // Current increment
      auctioneerSocketId: null,
      auctioneerUserId: null, // Track by User ID for reconnection
      bidIncrementSlabs: [],
      // { ids: string[], drawnAt: ISO string } when the tournament's
      // presetRandomOrder feature is on and the host chose Random.
      presetOrder: null,
      connectedViewers: new Set()
    });
  }
  return activeAuctions.get(tournamentId);
};

/**
 * Get auction state (safe copy without socket-specific data)
 */
const getAuctionState = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction) return null;

  return {
    tournamentId: auction.tournamentId,
    isActive: auction.isActive,
    auctionMode: auction.auctionMode,
    selectedCategory: auction.selectedCategory,
    // Phone numbers are left out here: this state goes to every viewer.
    currentPlayer: playerWithoutPhone(auction.currentPlayer),
    currentBid: auction.currentBid,
    leadingTeam: auction.leadingTeam,
    teamBids: auction.teamBids,
    // Derived here rather than trusted from the stored team object: the
    // auction mutates remainingBudget and playersCount as players sell, and a
    // cached maxBiddableAmount beside them went stale — showing a team a cap
    // higher than the budget it had left.
    // The cap depends on who is on the block: winning a Female uses up a
    // Female slot, which changes what finishing the squad costs.
    teams: (auction.teams || []).map(teamWithoutPhones).map((t) => {
      // A team restored from a snapshot written before minBasePrice was carried
      // has nothing to reserve against; recomputing would reserve 0 and hand
      // out a cap that is too HIGH, so the stored figure is kept instead.
      if (!t || t.minBasePrice == null) return t;
      const currentPlayerCategory = auction.currentPlayer
        ? auction.currentPlayer.playerCategory
        : null;
      return {
        ...t,
        maxBiddableAmount: computeMaxBiddableAmount({ ...t, currentPlayerCategory }),
        // Advisory only. Bidding past a cap stays possible on purpose; this
        // just says why the number went red.
        categoryLimitReached: describeCategoryLimit({
          playersByCategory: t.playersByCategory,
          categoryLimits: t.categoryLimits,
          category: currentPlayerCategory,
        }),
      };
    }),
    playerNumber: auction.playerNumber,
    bidPrice: auction.bidPrice,
    hasAuctioneer: !!auction.auctioneerSocketId,
    viewerCount: auction.connectedViewers.size,
    // A summary only. This state is broadcast to every viewer, so the order
    // itself never goes in it — the host fetches that separately.
    presetOrder: presetOrderSummary(auction),
  };
};

/**
 * The draw seen from the category being auctioned: the host works one
 * category at a time, so positions count within it ("Icon · 4 of 6"), not
 * across the whole mixed list. "All" (or an order drawn before categories
 * were recorded) counts the whole list.
 */
const presetOrderView = (po, selectedCategory) => {
  // Drawn for one round (the normal case now): the list is that round.
  if (po.category) return { ids: po.ids, category: po.category };
  // Older draw over every category: filter to the selected one.
  const all = !selectedCategory || selectedCategory === "All" || !po.categories;
  const ids = all ? po.ids : po.ids.filter((id) => po.categories[id] === selectedCategory);
  return { ids, category: all ? "All" : selectedCategory };
};

const presetOrderSummary = (auction) => {
  const po = auction.presetOrder;
  if (!po || !Array.isArray(po.ids)) return null;
  const { ids, category } = presetOrderView(po, auction.selectedCategory);
  const currentId = auction.currentPlayer ? String(auction.currentPlayer._id || auction.currentPlayer.id || "") : "";
  const index = currentId ? ids.indexOf(currentId) : -1;
  return { category, total: ids.length, position: index >= 0 ? index + 1 : null, drawnAt: po.drawnAt };
};

/** Fisher–Yates with a cryptographic source, so the draw is fair. */
const shuffle = (ids) => {
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * Shuffle a fresh preset order for this auction, replacing any earlier one.
 * `players` is [{ id, category }]; categories are kept so the badge and the
 * download can show one category's order.
 */
const drawPresetOrder = (tournamentId, players, category) => {
  const auction = getOrCreateAuction(tournamentId);
  const categories = {};
  players.forEach((p) => { categories[p.id] = p.category; });
  auction.presetOrder = {
    ids: shuffle(players.map((p) => p.id)),
    category: category || "All",
    categories,
    drawnAt: new Date().toISOString(),
  };
  persist(tournamentId);
  return auction.presetOrder;
};

const clearPresetOrder = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.presetOrder) return;
  auction.presetOrder = null;
  persist(tournamentId);
};

/** The ids to walk, or null when this auction has no preset order. */
const presetOrderIds = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  return auction && auction.presetOrder && Array.isArray(auction.presetOrder.ids) && auction.presetOrder.ids.length
    ? auction.presetOrder.ids
    : null;
};

/**
 * A player picked from outside the list (became eligible after the shuffle)
 * joins the end of it, so the downloaded order matches what actually happened.
 */
const notePresetPick = (tournamentId, playerId, category) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.presetOrder || !playerId) return;
  const id = String(playerId);
  if (!auction.presetOrder.ids.includes(id)) {
    auction.presetOrder.ids.push(id);
    if (auction.presetOrder.categories) auction.presetOrder.categories[id] = category || null;
  }
  // Where the walk is up to, so the next pick continues forward from here —
  // also after Sold/Unsold, when the player on the block has been cleared.
  auction.presetOrder.cursorId = id;
  persist(tournamentId);
};

/** The last player picked from the preset order, or null before the first. */
const presetCursorId = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  return auction && auction.presetOrder ? auction.presetOrder.cursorId || null : null;
};

const getPresetOrder = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  return auction && auction.presetOrder ? auction.presetOrder : null;
};

/**
 * Set auctioneer for a tournament
 */
const setAuctioneer = (tournamentId, socketId, userId) => {
  const auction = getOrCreateAuction(tournamentId);

  // If already has auctioneer, check if it's the same user trying to reconnect
  if (auction.auctioneerSocketId && auction.auctioneerSocketId !== socketId) {
    if (userId && auction.auctioneerUserId === userId) {
      // Reconnecting same user
      auction.auctioneerSocketId = socketId;
      persist(tournamentId);
      return { success: true };
    }
    return { success: false, error: "Another user is already conducting this auction" };
  }

  auction.auctioneerSocketId = socketId;
  auction.auctioneerUserId = userId;
  auction.isActive = true;
  persist(tournamentId);
  return { success: true };
};

/**
 * Check if a socket is the auctioneer
 */
const isAuctioneer = (tournamentId, socketId) => {
  const auction = activeAuctions.get(tournamentId);
  return auction && auction.auctioneerSocketId === socketId;
};

/**
 * Add a viewer to the auction
 */
const addViewer = (tournamentId, socketId) => {
  const auction = getOrCreateAuction(tournamentId);
  auction.connectedViewers.add(socketId);
  return auction.connectedViewers.size;
};

/**
 * Remove a viewer from the auction
 */
const removeViewer = (tournamentId, socketId) => {
  const auction = activeAuctions.get(tournamentId);
  if (auction) {
    auction.connectedViewers.delete(socketId);

    // If the auctioneer disconnected, clear the auctioneer
    if (auction.auctioneerSocketId === socketId) {
      auction.auctioneerSocketId = null;
      // Keep state but mark as paused
      console.log(`Auctioneer disconnected from tournament ${tournamentId}`);
    }

    return auction.connectedViewers.size;
  }
  return 0;
};

/**
 * Start auction with player selection
 */
const startAuction = (tournamentId, { mode, category, teams, bidIncrementSlabs }) => {
  const auction = getOrCreateAuction(tournamentId);
  auction.isActive = true;
  auction.auctionMode = mode;
  auction.selectedCategory = category || null;
  auction.teams = teams || [];
  auction.bidIncrementSlabs = bidIncrementSlabs || [];
  auction.playerNumber = 1;
  persist(tournamentId);
  return auction;
};

/**
 * Select a player for auction
 */
const selectPlayer = (tournamentId, player, bidIncrementSlabs) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction) return { success: false, error: "Auction not found" };

  auction.currentPlayer = player;
  auction.currentBid = player.basePrice || 0;
  auction.leadingTeam = null;
  auction.teamBids = {};
  auction.bidHistory = [];
  auction.bidOrder = 0; // Reset bid order counter

  // Set initial bid increment
  if (bidIncrementSlabs && bidIncrementSlabs.length > 0) {
    // Keep the slabs, not just the opening increment. The caller re-reads them
    // from the tournament on every selection, so this is where a host's edit
    // actually reaches a running auction — without it the opening bid used the
    // new slabs while every later bid used whatever was loaded at start, and a
    // mid-auction change silently did nothing.
    auction.bidIncrementSlabs = bidIncrementSlabs;
    const slab = bidIncrementSlabs.find(s =>
      auction.currentBid >= s.minBid &&
      (s.maxBid === null || auction.currentBid <= s.maxBid)
    );
    auction.bidPrice = slab ? slab.increment : 100;
  } else {
    auction.bidPrice = 100;
  }

  persist(tournamentId);
  return { success: true, state: getAuctionState(tournamentId) };
};

/**
 * Get current bid increment based on bid amount
 */
const getCurrentBidIncrement = (tournamentId, bidAmount) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.bidIncrementSlabs.length) return 100;

  const slab = auction.bidIncrementSlabs.find(s =>
    bidAmount >= s.minBid &&
    (s.maxBid === null || bidAmount <= s.maxBid)
  );

  return slab ? slab.increment : 100;
};

/**
 * Place a bid
 */
const placeBid = (tournamentId, teamId, teams) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.currentPlayer) {
    return { success: false, error: "No active auction or player" };
  }

  const team = teams.find(t => t._id === teamId);
  if (!team) {
    return { success: false, error: "Team not found" };
  }

  // Calculate new bid
  let newBid;
  if (auction.leadingTeam === null) {
    // First bid - use base price
    newBid = auction.currentBid;
  } else {
    // Subsequent bid
    newBid = auction.currentBid + auction.bidPrice;
  }

  // Note: Budget, max biddable, and slot checks are intentionally removed.
  // The frontend highlights teams as warnings but bidding is never blocked.

  // Increment bid order
  auction.bidOrder = (auction.bidOrder || 0) + 1;

  // Save to history with proper format for auction log
  auction.bidHistory.push({
    teamId: teamId,
    teamName: team.name,
    bidAmount: newBid,
    bidIncrement: auction.bidPrice,
    bidOrder: auction.bidOrder,
    timestamp: new Date()
  });

  // Update state
  auction.currentBid = newBid;
  auction.leadingTeam = teamId;
  auction.teamBids[teamId] = newBid;

  // Calculate next increment
  auction.bidPrice = getCurrentBidIncrement(tournamentId, newBid);

  persist(tournamentId);
  return {
    success: true,
    state: getAuctionState(tournamentId),
    newBid,
    teamName: team.name
  };
};

/**
 * Undo last bid
 */
const undoBid = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || auction.bidHistory.length === 0) {
    return { success: false, error: "No bids to undo" };
  }

  // Remove the last bid
  const removedBid = auction.bidHistory.pop();
  auction.bidOrder = (auction.bidOrder || 1) - 1;

  // Rebuild teamBids map
  auction.teamBids = {};
  auction.bidHistory.forEach(bid => {
    auction.teamBids[bid.teamId] = bid.bidAmount;
  });

  // Restore state from previous bid or reset to base price
  if (auction.bidHistory.length > 0) {
    const previousBid = auction.bidHistory[auction.bidHistory.length - 1];
    auction.currentBid = previousBid.bidAmount;
    auction.leadingTeam = previousBid.teamId;
    auction.bidPrice = getCurrentBidIncrement(tournamentId, auction.currentBid);
  } else {
    // No more bids, reset to base price
    auction.currentBid = auction.currentPlayer?.basePrice || 0;
    auction.leadingTeam = null;
    auction.bidPrice = getCurrentBidIncrement(tournamentId, auction.currentBid);
  }

  persist(tournamentId);
  return {
    success: true,
    state: getAuctionState(tournamentId)
  };
};

/**
 * Mark player as sold
 */
const markSold = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.currentPlayer || !auction.leadingTeam) {
    return { success: false, error: "Cannot mark sold - no leading team" };
  }

  const result = {
    success: true,
    player: auction.currentPlayer,
    teamId: auction.leadingTeam,
    team: auction.teams.find(t => t._id === auction.leadingTeam),
    amount: auction.currentBid,
    bids: [...auction.bidHistory] // Return copy of bid history
  };

  // Update the winning team's stats in-memory
  const winningTeam = auction.teams.find(t => t._id === result.teamId);
  if (winningTeam) {
    winningTeam.playersCount = (winningTeam.playersCount || 0) + 1;
    winningTeam.remainingBudget = (winningTeam.remainingBudget || 0) - result.amount;
    // maxBiddableAmount is deliberately NOT patched here — getAuctionState
    // derives it from the two fields above, so it cannot fall out of step.
  }

  // Increment player number
  auction.playerNumber++;

  // Clear current player state (will be set by next selectPlayer)
  auction.currentPlayer = null;
  auction.currentBid = 0;
  auction.leadingTeam = null;
  auction.teamBids = {};
  auction.bidHistory = [];

  persist(tournamentId);
  return result;
};

/**
 * Mark player as unsold
 */
const markUnsold = (tournamentId) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction || !auction.currentPlayer) {
    return { success: false, error: "No player to mark unsold" };
  }

  const result = {
    success: true,
    player: auction.currentPlayer,
    bids: [...auction.bidHistory]
  };

  // Increment player number
  auction.playerNumber++;

  // Clear current player state
  auction.currentPlayer = null;
  auction.currentBid = 0;
  auction.leadingTeam = null;
  auction.teamBids = {};
  auction.bidHistory = [];

  persist(tournamentId);
  return result;
};

/**
 * Update teams data
 */
const updateTeams = (tournamentId, teams) => {
  const auction = activeAuctions.get(tournamentId);
  if (auction) {
    auction.teams = teams;
    persist(tournamentId);
  }
};

/**
 * Update bid increment slabs mid-auction (live)
 */
const updateBidIncrementSlabs = (tournamentId, slabs) => {
  const auction = activeAuctions.get(tournamentId);
  if (!auction) return { success: false, error: "Auction not found" };

  auction.bidIncrementSlabs = slabs || [];

  // Recalculate current bidPrice based on new slabs
  if (auction.currentPlayer && auction.currentBid > 0) {
    auction.bidPrice = getCurrentBidIncrement(tournamentId, auction.currentBid);
  }

  persist(tournamentId);
  return { success: true, state: getAuctionState(tournamentId) };
};

/**
 * End auction session
 */
const endAuction = (tournamentId) => {
  forget(tournamentId);
  const auction = activeAuctions.get(tournamentId);
  if (auction) {
    auction.isActive = false;
    auction.auctioneerSocketId = null;
  }
};

/**
 * Clean up auction (remove from memory)
 */
const cleanupAuction = (tournamentId) => {
  forget(tournamentId);
  activeAuctions.delete(tournamentId);
};

/**
 * Get all active auctions metadata
 */
const getAllActiveAuctions = () => {
  // console.log("Getting all active auctions. Total in map:", activeAuctions.size);
  const auctions = [];
  for (const [tournamentId, auction] of activeAuctions.entries()) {
    // console.log(`Checking auction ${tournamentId}: isActive=${auction.isActive}`);
    if (auction.isActive) {
      auctions.push({
        tournamentId: auction.tournamentId,
        viewerCount: auction.connectedViewers.size,
        hasAuctioneer: !!auction.auctioneerSocketId,
        creationTime: Date.now() // or store creation time in state
      });
    }
  }
  return auctions;
};

module.exports = {
  restoreFromDatabase,
  getOrCreateAuction,
  getAuctionState,
  setAuctioneer,
  isAuctioneer,
  addViewer,
  removeViewer,
  startAuction,
  selectPlayer,
  placeBid,
  undoBid,
  markSold,
  markUnsold,
  updateTeams,
  endAuction,
  cleanupAuction,
  getCurrentBidIncrement,
  getAllActiveAuctions,
  updateBidIncrementSlabs,
  drawPresetOrder,
  clearPresetOrder,
  presetOrderIds,
  notePresetPick,
  presetCursorId,
  getPresetOrder,
  presetOrderView,
  shuffle,
};
