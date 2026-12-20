/**
 * Activity feed and live money figures.
 *
 * Everything here reads `user_event`, which already carries the domain events
 * we care about with rich payloads — `auction_player_sold` holds finalPrice,
 * playerName and winningTeamName; `player_created` tags its source as
 * `public_form` or manual. Nothing new needed instrumenting: the data was
 * already being written and simply had no reader.
 *
 * Two consumers, one source: the admin dashboard panel and the Android app
 * both call these, so the shaping lives here rather than in either client.
 *
 * Money is in **points** ("Pts"), not rupees — that is the unit the auction UI,
 * the PDF exports and the WhatsApp templates all use. Do not add a currency
 * symbol here.
 */

const prisma = require("../db/prisma");

/**
 * The events worth showing. Anything high-volume is deliberately absent:
 * `auction_bid_placed` alone ran to 9,631 rows in 90 days and would bury
 * everything else. Individual bids are visible live in the auction room; this
 * feed is for what you would want to know having not been watching.
 */
const FEED_EVENTS = [
    "tournament_created",
    "tournament_deleted",
    "team_created",
    "player_created",
    "auction_started",
    "auction_ended",
    "auction_player_sold",
    "players_payment_verified",
];

/** Events that count as a milestone worth a push notification. */
const MILESTONE_EVENTS = new Set([
    "tournament_created",
    "team_created",
    "auction_started",
    "auction_ended",
]);

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const str = (v) => (v === null || v === undefined ? "" : String(v));

/**
 * Turn a raw user_event row into something displayable.
 *
 * Titles are written to read on a phone's lock screen, where there is room for
 * roughly one line: the subject first, the number second.
 *
 * @param {Object} row - a user_event row, with `tournament` included
 * @returns {Object|null} feed item, or null if the row cannot be shaped
 */
const shape = (row) => {
    const d = row.eventData && typeof row.eventData === "object" ? row.eventData : {};
    const tournamentName = row.tournament?.name || str(d.tournamentName) || null;
    const base = {
        id: row.id,
        at: row.timestamp || row.createdAt,
        type: row.eventType,
        tournamentId: row.tournamentId || str(d.tournamentId) || null,
        tournamentName,
        amount: null,
        severity: MILESTONE_EVENTS.has(row.eventType) ? "milestone" : "info",
    };

    switch (row.eventType) {
        case "tournament_created":
            return { ...base, title: "New tournament", detail: str(d.tournamentName) || tournamentName || "Unnamed" };

        case "tournament_deleted":
            return { ...base, title: "Tournament deleted", detail: str(d.tournamentName) || tournamentName || "Unnamed" };

        case "team_created":
            return {
                ...base,
                title: `Team joined: ${str(d.teamName) || "Unnamed"}`,
                detail: d.ownerName ? `Owner ${str(d.ownerName)}` : tournamentName || "",
            };

        case "player_created":
            return {
                ...base,
                // The source split is the one thing that makes this row useful:
                // a public-form registration is a stranger finding the product,
                // a manual one is the host typing it in.
                title: d.source === "public_form" ? "Player registered" : "Player added",
                detail: [str(d.playerName), tournamentName].filter(Boolean).join(" · "),
            };

        case "auction_started":
            return { ...base, title: "Auction started", detail: str(d.tournamentName) || tournamentName || "" };

        case "auction_ended":
            return { ...base, title: "Auction ended", detail: str(d.tournamentName) || tournamentName || "" };

        case "auction_player_sold":
            return {
                ...base,
                amount: num(d.finalPrice),
                title: `${str(d.playerName) || "Player"} sold`,
                detail: [str(d.winningTeamName), tournamentName].filter(Boolean).join(" · "),
            };

        case "players_payment_verified":
            return {
                ...base,
                title: "Payment verified",
                detail: [str(d.playerName), tournamentName].filter(Boolean).join(" · ") || "Player payment",
            };

        default:
            return null;
    }
};

/**
 * Recent activity, newest first.
 *
 * @param {Object} opts
 * @param {number} [opts.limit=50] - how many items, capped at 200
 * @param {Date}   [opts.before]   - only items older than this, for paging
 * @param {string} [opts.tournamentId] - restrict to one tournament
 * @returns {Promise<Object[]>} feed items
 */
const getFeed = async ({ limit = 50, before, tournamentId } = {}) => {
    const take = Math.min(Math.max(Number(limit) || 50, 1), 200);

    const rows = await prisma.userEvent.findMany({
        where: {
            eventType: { in: FEED_EVENTS },
            ...(before ? { timestamp: { lt: new Date(before) } } : {}),
            ...(tournamentId ? { tournamentId } : {}),
        },
        orderBy: { timestamp: "desc" },
        take,
        select: {
            id: true,
            eventType: true,
            eventData: true,
            tournamentId: true,
            timestamp: true,
            createdAt: true,
            tournament: { select: { name: true } },
        },
    });

    return rows.map(shape).filter(Boolean);
};

const startOfToday = () => {
    // The audience is in India and so is every tournament; a "today" that rolls
    // over at UTC midnight would cut an evening auction in half.
    const now = new Date();
    const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    ist.setUTCHours(0, 0, 0, 0);
    return new Date(ist.getTime() - 5.5 * 60 * 60 * 1000);
};

/**
 * Auction money: what has been spent, and the record sale.
 *
 * Reads Player rows rather than the event log, because a player resold after an
 * undo would be counted twice in the events but once here — the row is the
 * truth about what a team currently owns.
 *
 * @param {string[]} tournamentIds - tournaments to report on
 * @returns {Promise<Object>} spend totals and the top sale
 */
const auctionMoney = async (tournamentIds) => {
    if (!tournamentIds.length) return { totalSpend: 0, soldCount: 0, unsoldCount: 0, avgPrice: 0, topSale: null };

    const [agg, unsoldCount, top] = await Promise.all([
        prisma.player.aggregate({
            where: { touranmentId: { in: tournamentIds }, sold: true },
            _sum: { amtSold: true },
            _avg: { amtSold: true },
            _count: { _all: true },
        }),
        prisma.player.count({
            where: { touranmentId: { in: tournamentIds }, sold: false, auctionStatus: true },
        }),
        prisma.player.findFirst({
            where: { touranmentId: { in: tournamentIds }, sold: true, amtSold: { not: null } },
            orderBy: { amtSold: "desc" },
            select: {
                name: true,
                amtSold: true,
                playerCategory: true,
                team: { select: { name: true } },
                tournament: { select: { name: true } },
            },
        }),
    ]);

    return {
        totalSpend: num(agg._sum.amtSold),
        soldCount: num(agg._count._all),
        unsoldCount: num(unsoldCount),
        avgPrice: Math.round(num(agg._avg.amtSold)),
        topSale: top
            ? {
                  player: top.name,
                  price: num(top.amtSold),
                  team: top.team?.name || null,
                  tournament: top.tournament?.name || null,
                  category: top.playerCategory || null,
              }
            : null,
    };
};

/**
 * Team purse: what each team has left to spend.
 *
 * Remaining = the tournament's per-team budget, plus any host top-ups, minus
 * what the team has already committed. This is cash left, which is not the same
 * as the maximum a team may legally bid — that formula reserves a base price
 * for every slot still to fill and lives in `teamService.computeMaxBiddableAmount`.
 * Showing cash here and calling it "remaining" is correct; calling it "max bid"
 * would not be.
 *
 * @param {string[]} tournamentIds
 * @returns {Promise<Object>} per-team purse rows and the biggest spender
 */
const teamPurse = async (tournamentIds) => {
    if (!tournamentIds.length) return { teams: [], biggestSpender: null };

    const [teams, tournaments, topups] = await Promise.all([
        prisma.team.findMany({
            where: { touranmentId: { in: tournamentIds } },
            select: {
                id: true,
                name: true,
                touranmentId: true,
                players: { where: { sold: true }, select: { amtSold: true } },
            },
        }),
        prisma.tournament.findMany({
            where: { id: { in: tournamentIds } },
            select: { id: true, name: true, totalBudget: true, maxPlayersPerTeam: true },
        }),
        prisma.teamBudgetTopup.groupBy({
            by: ["teamId"],
            where: { touranmentId: { in: tournamentIds } },
            _sum: { amount: true },
        }),
    ]);

    const budgetOf = new Map(tournaments.map((t) => [t.id, num(t.totalBudget)]));
    const slotsOf = new Map(tournaments.map((t) => [t.id, num(t.maxPlayersPerTeam)]));
    const topupOf = new Map(topups.map((t) => [t.teamId, num(t._sum.amount)]));

    const rows = teams
        .map((team) => {
            const spent = team.players.reduce((sum, p) => sum + num(p.amtSold), 0);
            const budget = budgetOf.get(team.touranmentId) + (topupOf.get(team.id) || 0);
            const slots = slotsOf.get(team.touranmentId) || 0;
            return {
                teamId: team.id,
                team: team.name,
                tournamentId: team.touranmentId,
                budget,
                spent,
                remaining: budget - spent,
                bought: team.players.length,
                slotsLeft: Math.max(slots - team.players.length, 0),
            };
        })
        .sort((a, b) => b.spent - a.spent);

    // Teams that broke a rule the auction does not actually enforce.
    //
    // `computeMaxBiddableAmount` is advisory — `placeBid` never rejects a bid
    // that exceeds it, and nothing caps squad size either. Both have already
    // happened in production: in Sakal Marwadi Yuva Premier League one team
    // finished 100 Pts over its purse and four teams carry 11 players against a
    // limit of 10. The figures are the only place this shows up, so the
    // dashboard flags it rather than quietly rendering a negative number.
    const anomalies = rows.flatMap((r) => {
        const flags = [];
        if (r.remaining < 0) {
            flags.push({ kind: "over_budget", team: r.team, teamId: r.teamId, by: -r.remaining, tournamentId: r.tournamentId });
        }
        const slots = slotsOf.get(r.tournamentId) || 0;
        if (slots && r.bought > slots) {
            flags.push({ kind: "over_squad", team: r.team, teamId: r.teamId, by: r.bought - slots, limit: slots, tournamentId: r.tournamentId });
        }
        return flags;
    });

    return { teams: rows, biggestSpender: rows[0] || null, anomalies };
};

/**
 * Registrations and payment verification.
 *
 * The public/manual split matters: roughly 937 strangers a month open a
 * registration form and about a quarter finish, so the public number is the one
 * that moves when the funnel changes.
 *
 * @returns {Promise<Object>} registration counts
 */
const registrations = async () => {
    const since = startOfToday();
    const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [today, last7, publicToday, pendingPayment] = await Promise.all([
        prisma.player.count({ where: { createdAt: { gte: since } } }),
        prisma.player.count({ where: { createdAt: { gte: week } } }),
        prisma.userEvent.count({
            where: {
                eventType: "player_created",
                timestamp: { gte: since },
                eventData: { path: ["source"], equals: "public_form" },
            },
        }),
        prisma.player.count({ where: { paymentVerified: false } }),
    ]);

    return {
        today,
        last7Days: last7,
        publicFormToday: publicToday,
        manualToday: Math.max(today - publicToday, 0),
        awaitingPaymentVerification: pendingPayment,
    };
};

/**
 * Tournaments with a live auction right now, from the mirrored socket state.
 * @returns {Promise<Object[]>}
 */
const liveAuctions = async () => {
    const rows = await prisma.auctionLiveState.findMany({
        select: { tournamentId: true, updatedAt: true, snapshot: true },
        orderBy: { updatedAt: "desc" },
        take: 10,
    });
    if (!rows.length) return [];

    const names = await prisma.tournament.findMany({
        where: { id: { in: rows.map((r) => r.tournamentId) } },
        select: { id: true, name: true },
    });
    const nameOf = new Map(names.map((t) => [t.id, t.name]));

    return rows.map((r) => {
        const snap = r.snapshot && typeof r.snapshot === "object" ? r.snapshot : {};
        return {
            tournamentId: r.tournamentId,
            tournamentName: nameOf.get(r.tournamentId) || null,
            updatedAt: r.updatedAt,
            currentPlayer: str(snap.currentPlayer?.name) || null,
            currentBid: num(snap.currentBid) || null,
            currentBidTeam: str(snap.currentBidTeam?.name) || null,
        };
    });
};

/**
 * Everything the dashboard and the app show, in one call.
 *
 * Scoped to tournaments with a live auction when there is one, otherwise the
 * most recently active. A figure that silently spans every tournament ever run
 * is not a figure anyone can act on.
 *
 * @returns {Promise<Object>} money, registration and live-auction figures
 */
const getStats = async () => {
    const live = await liveAuctions();

    let scopeIds = live.map((l) => l.tournamentId);
    let scope = "live";
    if (!scopeIds.length) {
        const recent = await prisma.tournament.findMany({
            orderBy: { updatedAt: "desc" },
            take: 3,
            select: { id: true },
        });
        scopeIds = recent.map((t) => t.id);
        scope = "recent";
    }

    const [auction, purse, regs] = await Promise.all([
        auctionMoney(scopeIds),
        teamPurse(scopeIds),
        registrations(),
    ]);

    return { scope, scopeTournamentIds: scopeIds, live, auction, purse, registrations: regs };
};

module.exports = {
    FEED_EVENTS,
    MILESTONE_EVENTS,
    shape,
    getFeed,
    getStats,
};
