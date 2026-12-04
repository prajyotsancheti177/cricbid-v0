import { useState, useEffect, useCallback, useRef } from "react";
import { AuctionPlayerCard } from "@/components/auction/AuctionPlayerCard";
import { useCricHeroesStats } from "@/hooks/useCricHeroesStats";
import { SoldCelebration } from "@/components/auction/SoldCelebration";
import { UnsoldAnimation } from "@/components/auction/UnsoldAnimation";
import { BidSlabEditor, BidSlab } from "@/components/auction/BidSlabEditor";
import { TeamBudgetPanel } from "@/components/auction/TeamBudgetPanel";
import { TeamBidGrid } from "@/components/auction/TeamBidGrid";
import { OverlayControlBar } from "@/components/auction/OverlayControlBar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, Gavel, Search, Settings, Volume2, VolumeX, Sparkles } from "lucide-react";
import stadiumBg from "@/assets/stadium-bg.jpg";
import logo from "@/assets/logo.webp";
import { useNavigate, useParams } from "react-router-dom";
import { Player } from "@/types/auction";
import apiConfig from "@/config/apiConfig";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { getSelectedTournamentId } from "@/lib/tournamentUtils";
import { useToast } from "@/hooks/use-toast";
import { useAuctionSocket, type PresetOrderExport } from "@/hooks/useAuctionSocket";
import { shouldMaskPlayer, useMaskingEligible } from "@/lib/privacyUtils";
import { cn } from "@/lib/utils";
import { jsonAuthHeaders } from "@/lib/auth";

/**
 * Auctioneer room preferences (sound, animations), kept in localStorage.
 *
 * Sound defaults on and animations default off for a first-time room; both
 * survive a refresh, so an auctioneer who changes either mid-auction does not
 * get the old behaviour back when the page reloads. A stored choice always
 * wins over the default — see readRoomPref.
 */
const ROOM_PREF_KEY = "cricbid_auction_prefs";

const readRoomPref = (key: "sound" | "animation"): boolean => {
  // Animations default OFF. They were the main thing making the room feel
  // sluggish on the laptops it actually gets run on, and a host who wants them
  // can switch them on — whereas a host mid-auction should not have to work out
  // why the screen is stuttering. Sound still defaults on.
  const fallback = key !== "animation";
  try {
    const raw = localStorage.getItem(ROOM_PREF_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed?.[key] === undefined) return fallback;
    return parsed[key] !== false;
  } catch {
    return fallback;
  }
};

const writeRoomPref = (key: "sound" | "animation", value: boolean) => {
  try {
    const raw = localStorage.getItem(ROOM_PREF_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    localStorage.setItem(ROOM_PREF_KEY, JSON.stringify({ ...parsed, [key]: value }));
  } catch {
    /* a browser refusing storage should not break the auction room */
  }
};

const Auction = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const maskingEligible = useMaskingEligible(tournamentId);

  // Auth & Context
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  // Only a managing role is offered the host controls. This is a courtesy, not
  // the protection: the server authorises every claim against the session
  // token's role, so hiding the button cannot be the thing that stops a player.
  // Viewers keep full access to the room — they just are not offered the seat.
  const canHost = ["boss", "super_user", "tournament_host"].includes(String(user?.role || ""));
  // const tournamentId = getSelectedTournamentId(); // Legacy usage replaced by params

  // Redirect if not logged in (viewers might be allowed but we check user object validity)
  // Plan said "Anyone with the link", so we shouldn't force login for viewers.
  // But we need user ID for auctioneer actions.
  // If no user, we just don't pass userID to hook.

  const {
    socket,
    isConnected,
    auctionState,
    isAuctioneer,
    infoMessage,
    actions
  } = useAuctionSocket(tournamentId || undefined, user?._id);

  const cricHeroesStats = useCricHeroesStats(tournamentId);

  // Preset random order (tournament feature): host-only download as CSV of
  // the selected category's order.
  //
  // The file is prepared in the background and refreshed whenever the room
  // moves on, so a click saves it straight away, inside the click itself.
  // Building it only after a server round trip lost the click's "user
  // gesture", and phone browsers then dropped the download silently.
  const [downloadingOrder, setDownloadingOrder] = useState(false);
  const preparedOrder = useRef<{ key: string; blob: Blob; name: string } | null>(null);
  const presetSummary = auctionState?.presetOrder || null;
  const presetKey = presetSummary
    ? [presetSummary.drawnAt, presetSummary.category, presetSummary.position,
       auctionState?.currentPlayer?._id || "", auctionState?.auctionMode || ""].join("|")
    : "";

  const buildOrderFile = (res: PresetOrderExport) => {
    const cell = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = ["Position", "Serial", "Name", "Category", "Role", "Status", "Team", "Amount"];
    const lines = (res.rows || []).map((r) =>
      r.missing
        ? [r.position, "", "(player removed)", "", "", "", "", ""]
        : [r.position, r.serial, r.name, r.category, r.role, r.status, r.team, r.amount]);
    const csv = [header, ...lines].map((row) => row.map(cell).join(",")).join("\n");
    const stamp = (res.drawnAt ? new Date(res.drawnAt) : new Date())
      .toISOString().slice(0, 16).replace(/[:T]/g, "-");
    const cat = (res.category || "All").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    return { blob: new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), name: `random-order-${cat}-${stamp}.csv` };
  };

  const saveFile = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  useEffect(() => {
    if (!isAuctioneer || !presetKey) { preparedOrder.current = null; return; }
    let cancelled = false;
    actions.exportPresetOrder().then((res) => {
      if (cancelled || !res.success || !res.rows) return;
      preparedOrder.current = { key: presetKey, ...buildOrderFile(res) };
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuctioneer, presetKey]);

  const downloadPresetOrder = async () => {
    const ready = preparedOrder.current;
    if (ready && ready.key === presetKey) {
      saveFile(ready.blob, ready.name);
      return;
    }
    // Not prepared yet (just drawn, or the room has just moved on): fetch now.
    setDownloadingOrder(true);
    try {
      const res = await actions.exportPresetOrder();
      if (!res.success || !res.rows) throw new Error(res.message || "Could not download the order");
      const file = buildOrderFile(res);
      preparedOrder.current = { key: presetKey, ...file };
      saveFile(file.blob, file.name);
    } catch (e) {
      toast({ title: "Download failed", description: e instanceof Error ? e.message : "Try again", variant: "destructive" });
    } finally {
      setDownloadingOrder(false);
    }
  };

  // Derived State
  const currentPlayer = auctionState?.currentPlayer || null;
  const currentBid = auctionState?.currentBid || 0;
  const leadingTeam = auctionState?.leadingTeam || null;
  // Use teams from auctionState if available, otherwise empty. 
  // We don't fetch teams locally anymore as they come from socket state for budget syncing.
  const teams = auctionState?.teams || [];

  const bidPrice = auctionState?.bidPrice || 100;
  const playerNumber = auctionState?.playerNumber || 1;
  const teamBids = auctionState?.teamBids || {};
  const auctionMode = auctionState?.auctionMode || null;

  // UI State
  const [showCelebration, setShowCelebration] = useState(false);
  const [showUnsoldAnimation, setShowUnsoldAnimation] = useState(false);

  // Captured values for animations to prevent desync when state updates
  const [soldInfo, setSoldInfo] = useState<{ playerName: string; teamName: string; amount: number } | null>(null);
  const [unsoldPlayerName, setUnsoldPlayerName] = useState<string>("");

  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [pendingOrderMode, setPendingOrderMode] = useState<"random" | "serial">("random");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [playerCategories, setPlayerCategories] = useState<string[]>([]);

  // Settings State
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  // We still load initial slabs for the settings dialog
  const [bidIncrementSlabs, setBidIncrementSlabs] = useState<Array<{
    minBid: number;
    maxBid: number | null;
    increment: number;
  }>>([]);
  const [tournamentData, setTournamentData] = useState<{
    _id: string;
    name: string;
    bidIncrementSlabs?: Array<{
      minBid: number;
      maxBid: number | null;
      increment: number;
    }>;
    features?: {
      countdownEnabled?: boolean;
      countdownSeconds?: number;
    };
  } | null>(null);

  // Countdown timer state
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  // Reset unsold players states
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Sound and animation settings
  // Sound and animation are the auctioneer's own preference for the room, so
  // they outlive a refresh and a remount. Plain useState reset them to on every
  // time the page reloaded mid-auction.
  const [soundEnabled, setSoundEnabled] = useState(() => readRoomPref("sound"));
  const [animationEnabled, setAnimationEnabled] = useState(() => readRoomPref("animation"));

  useEffect(() => { writeRoomPref("sound", soundEnabled); }, [soundEnabled]);
  useEffect(() => { writeRoomPref("animation", animationEnabled); }, [animationEnabled]);

  // One class on <html> switches off every CSS animation and transition on the
  // page — the per-bid number pulse, the sold flourish on a card, the page
  // transition. Components that animate in JavaScript read the same class.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("anim-off", !animationEnabled);
    return () => root.classList.remove("anim-off");
  }, [animationEnabled]);

  // Listener for specific events to trigger animations
  useEffect(() => {
    if (!socket) return;

    const onSold = (data: { player: { name: string }; team: { name: string }; amount: number }) => {
      // Capture the sold info at the moment of the event
      setSoldInfo({
        playerName: data.player?.name || currentPlayer?.name || "",
        teamName: data.team?.name || teams.find(t => t._id === leadingTeam)?.name || "",
        amount: data.amount || currentBid
      });
      setShowCelebration(true);
      // Auto-hide handled by component or timeout
      setTimeout(() => {
        setShowCelebration(false);
        setSoldInfo(null);
      }, 4000);
    };

    const onUnsold = () => {
      // Capture the player name at the moment of the event
      setUnsoldPlayerName(currentPlayer?.name || "");
      setShowUnsoldAnimation(true);
      setTimeout(() => {
        setShowUnsoldAnimation(false);
        setUnsoldPlayerName("");
      }, 4000);
    };

    socket.on("auction:sold", onSold);
    socket.on("auction:unsold", onUnsold);

    return () => {
      socket.off("auction:sold", onSold);
      socket.off("auction:unsold", onUnsold);
    };
  }, [socket, currentPlayer, currentBid, leadingTeam, teams]);

  // Fetch initial data for manual search and settings
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!tournamentId) return;
      try {
        // Categories
        const catRes = await fetch(`${apiConfig.baseUrl}/api/auction/player-categories`, {
          method: "POST",
          headers: jsonAuthHeaders(),
          body: JSON.stringify({ touranmentId: tournamentId }),
        });
        const catData = await catRes.json();
        if (catData?.data) setPlayerCategories(catData.data);

        // Slabs (from tournament detail)
        const tournRes = await fetch(`${apiConfig.baseUrl}/api/tournament/detail`, {
          method: "POST",
          headers: jsonAuthHeaders(),
          body: JSON.stringify({ tournamentId }),
        });
        const tournData = await tournRes.json();
        if (tournData?.data) {
          setTournamentData(tournData.data);
          if (tournData.data.bidIncrementSlabs) {
            setBidIncrementSlabs(tournData.data.bidIncrementSlabs);
          } else {
            setBidIncrementSlabs([
              { minBid: 0, maxBid: 499, increment: 50 },
              { minBid: 500, maxBid: null, increment: 100 }
            ]);
          }
        } else {
          setBidIncrementSlabs([
            { minBid: 0, maxBid: 499, increment: 50 },
            { minBid: 500, maxBid: null, increment: 100 }
          ]);
        }

      } catch (err) {
        console.error("Error fetching initial data", err);
      }
    };
    fetchInitialData();
  }, [tournamentId]);

  // Countdown timer: reset when a new player is selected
  useEffect(() => {
    if (tournamentData?.features?.countdownEnabled && tournamentData?.features?.countdownSeconds) {
      setSecondsLeft(tournamentData.features.countdownSeconds);
    } else {
      setSecondsLeft(null);
    }
  }, [currentPlayer?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown timer: tick every second
  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft(s => (s !== null && s > 0 ? s - 1 : s)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  // Fetch unsold players only when dialog opens
  useEffect(() => {
    if (showSearchDialog && tournamentId) {
      const fetchPlayers = async () => {
        try {
          const response = await fetch(`${apiConfig.baseUrl}/api/player/all`, {
            method: "POST",
            headers: jsonAuthHeaders(),
            body: JSON.stringify({ touranmentId: tournamentId }),
          });
          const data = await response.json();
          if (data?.data) {
            const unsold = data.data.filter((p: Player) => !p.sold && !p.auctionStatus);
            setAllPlayers(unsold);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchPlayers();
    }
  }, [showSearchDialog, tournamentId]);

  // Helpers
  const filteredPlayers = allPlayers.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "All" || p.playerCategory === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Action Handlers
  const handleStartAuction = () => {
    actions.startAuction();
  };

  const handleNextPlayer = () => {
    // If we're already in an auction with a category selected, use that category
    // and whatever order mode (random/serial) is already active for this auction.
    if (auctionState?.selectedCategory) {
      const orderMode = auctionState.auctionMode === "serial" ? "serial" : "random";
      actions.selectPlayer(undefined, auctionState.selectedCategory, orderMode);
    } else {
      // Show category selection dialog for initial selection
      setPendingOrderMode("random");
      setShowCategoryDialog(true);
    }
  };

  const handleNextPlayerSerial = () => {
    setPendingOrderMode("serial");
    setShowCategoryDialog(true);
  };

  const handleCategorySelect = (category: string) => {
    setShowCategoryDialog(false);
    actions.selectPlayer(undefined, category, pendingOrderMode);
  };

  const handleChangeMode = () => {
    actions.resetMode();
  };

  const handleManualSelect = (player: Player) => {
    actions.selectPlayer(player._id);
    setShowSearchDialog(false);
  };

  const [bidError, setBidError] = useState<Record<string, string>>({});
  const showBidError = (teamId: string, msg: string) => {
    setBidError(prev => ({ ...prev, [teamId]: msg }));
    setTimeout(() => setBidError(prev => {
      const copy = { ...prev };
      delete copy[teamId];
      return copy;
    }), 3000);
  };

  // Settings Logic
  const saveSettings = () => {
    if (!tournamentId) return;
    actions.updateSlabs(bidIncrementSlabs);
    setShowSettingsDialog(false);
  };

  // Loading / Connection States
  if (!isConnected && !auctionState) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Connecting to Live Auction...</h2>
          <p className="text-muted-foreground">Please wait while we establish connection.</p>
        </div>
      </div>
    );
  }

  // Not Active State (or Active but no Mode selected)
  if (auctionState && (!auctionState.isActive || !auctionMode) && !currentPlayer) {
    return (
      <div className="relative min-h-screen bg-background flex flex-col items-center justify-center p-4">
        {/* Background */}
        <div className="absolute inset-0 bg-cover bg-center opacity-10 pointer-events-none" style={{ backgroundImage: `url(${stadiumBg})` }} />

        <div className="z-10 text-center max-w-md space-y-6 p-8 rounded-xl bg-card border shadow-lg animate-fade-in">
          <Gavel className="w-16 h-16 mx-auto text-primary mb-4" />
          <h1 className="text-3xl font-bold">Live Auction</h1>
          <p className="text-muted-foreground">
            {isAuctioneer
              ? "You are connected as the auctioneer."
              : "Waiting for the auctioneer to start the session."}
          </p>

          {!isAuctioneer && canHost && (
            <Button onClick={handleStartAuction} size="lg" className="w-full">
              Start Auction as Host
            </Button>
          )}

          {isAuctioneer && (
            <div className="space-y-4">
              <Button onClick={handleNextPlayer} size="lg" className="w-full">
                Start with Next Player (Random Order)
              </Button>
              <Button onClick={handleNextPlayerSerial} size="lg" variant="secondary" className="w-full">
                Start with Next Player (Serial Number Order)
              </Button>
              <Button onClick={() => setShowSearchDialog(true)} variant="outline" className="w-full">
                Select Player Manually
              </Button>
            </div>
          )}

          {/* Category Selection Dialog */}
          <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Select Category</DialogTitle>
                <DialogDescription>
                  Choose which category to auction next
                  {pendingOrderMode === "serial" ? " — players will come up in ascending serial number order" : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-4">
                <Button
                  onClick={() => handleCategorySelect("All")}
                  variant="outline"
                  className="w-full justify-start text-left h-12"
                >
                  All Categories
                </Button>
                {playerCategories.map((category) => (
                  <Button
                    key={category}
                    onClick={() => handleCategorySelect(category)}
                    variant="outline"
                    className="w-full justify-start text-left h-12"
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          {!user && (
            <div className="text-sm text-yellow-600 bg-yellow-100 p-3 rounded">
              You are in viewer mode. Log in to host.
            </div>
          )}
        </div>

        {/* Manual Search Dialog (Available here too for initial start) */}
        <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>Select First Player</DialogTitle>
            </DialogHeader>
            {/* Reuse Search UI */}
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                </div>
                <select
                  className="border border-border rounded px-3 py-2 bg-background text-foreground"
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {playerCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="overflow-y-auto max-h-96 space-y-2">
                {filteredPlayers.map(player => (
                  <Card key={player._id} className="p-4 cursor-pointer hover:bg-accent" onClick={() => handleManualSelect(player)}>
                    <div className="flex items-center gap-4">
                      {player.photo && <img src={getDriveThumbnail(player.photo)} className={cn("w-12 h-12 rounded-full object-cover", shouldMaskPlayer(player, maskingEligible) && "blur-md scale-110")} />}
                      <div>
                        <div className="font-bold">{player.name}</div>
                        <div className="text-sm text-muted-foreground">{player.playerCategory}</div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Active Auction Render
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden font-sans selection:bg-primary/20">
      {/* Backgrounds */}
      <div
        className="fixed inset-0 bg-cover bg-center opacity-5 pointer-events-none hidden md:block"
        style={{ backgroundImage: `url(${stadiumBg})` }}
        aria-hidden
      />
      <div
        className="block md:hidden fixed inset-0 bg-cover bg-top opacity-20 pointer-events-none"
        style={{ backgroundImage: `url(${stadiumBg})`, backgroundPosition: 'top center', backgroundSize: 'cover' }}
        aria-hidden
      />

      <div className="relative container mx-auto px-2 py-4 md:px-4 md:py-8">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center mb-4 md:mb-8 gap-2 animate-fade-in">
          <div className="flex-1">
            {!isAuctioneer && (
              <div className="flex items-center gap-2">
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-bold">
                  Viewer Mode
                </span>
                {user && (
                  <Button
                    onClick={handleStartAuction}
                    size="sm"
                    variant="outline"
                    className="ml-2 border-primary text-primary hover:bg-primary/10"
                  >
                    Resume Hosting
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="inline-flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2 md:py-3 rounded-full bg-card border-2 border-primary shadow-glow">
            <div className="bg-white px-1 md:px-2 py-0.5 rounded-md overflow-hidden flex items-center justify-center">
              <img src={logo} alt="Logo" className="h-8 md:h-12 w-auto object-contain scale-[1.35]" />
            </div>
            <span className="text-sm md:text-xl font-bold text-foreground">
              Player #{currentPlayer?.auctionSerialNumber ?? playerNumber}
            </span>
            {auctionState?.selectedCategory && auctionState.selectedCategory !== "All" && (
              <span className="text-xs md:text-sm px-2 py-0.5 rounded-full bg-secondary/20 text-secondary border border-secondary/30">
                {auctionState.selectedCategory}
              </span>
            )}
            {auctionState?.auctionMode === "serial" && (
              <span className="text-xs md:text-sm px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">
                Serial Order
              </span>
            )}
            {/* Host only: the order itself is not for viewers' eyes. */}
            {isAuctioneer && auctionState?.presetOrder && (
              <span className="inline-flex items-center gap-1.5 text-xs md:text-sm pl-2 pr-1 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                <span>
                  Random order
                  {auctionState.presetOrder.category && auctionState.presetOrder.category !== "All" ? ` · ${auctionState.presetOrder.category}` : ""}
                  {auctionState.presetOrder.position ? ` · ${auctionState.presetOrder.position} of ${auctionState.presetOrder.total}` : ` · ${auctionState.presetOrder.total} players`}
                </span>
                <button
                  type="button"
                  onClick={downloadPresetOrder}
                  disabled={downloadingOrder}
                  title="Download this category's order as CSV"
                  className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground disabled:opacity-60"
                >
                  <Download className="h-3 w-3" /> CSV
                </button>
              </span>
            )}
          </div>
          <div className="flex justify-end gap-1 md:gap-2">
            {/* Sound Toggle */}
            <Button
              variant={soundEnabled ? "default" : "outline"}
              size="icon"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="rounded-full"
              title={soundEnabled ? "Sound On" : "Sound Off"}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </Button>
            {/* Animation Toggle - Auctioneer only */}
            {isAuctioneer && (
              <Button
                variant={animationEnabled ? "default" : "outline"}
                size="icon"
                onClick={() => setAnimationEnabled(!animationEnabled)}
                className="rounded-full"
                title={animationEnabled ? "Animations On" : "Animations Off"}
              >
                <Sparkles className={`h-5 w-5 ${!animationEnabled ? 'opacity-50' : ''}`} />
              </Button>
            )}
            {/* Settings */}
            {/* Only Auctioneer can change settings? Maybe anyone for now if allowed */}
            {isAuctioneer && (
              <Button variant="outline" size="icon" onClick={() => setShowSettingsDialog(true)} className="rounded-full">
                <Settings className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Overlay Control Bar — Auctioneer only */}
        {isAuctioneer && tournamentId && (
          <div className="mb-4 md:mb-6 animate-fade-in">
            <OverlayControlBar tournamentId={tournamentId} />
          </div>
        )}

        <div className="space-y-4 md:space-y-8 max-w-full mx-auto">
          {/* Countdown Timer — shown only when enabled and a player is active */}
          {tournamentData?.features?.countdownEnabled && currentPlayer && secondsLeft !== null && (
            <div className="flex justify-center animate-fade-in">
              <div className={`inline-flex flex-col items-center px-6 py-3 rounded-2xl border-2 shadow-elevated transition-all
                ${secondsLeft <= 0
                  ? "border-red-500 bg-red-500/20 animate-pulse"
                  : secondsLeft <= 10
                    ? "border-red-400 bg-red-400/10 animate-pulse"
                    : "border-primary/40 bg-card/80"
                }`}>
                {secondsLeft <= 0 ? (
                  <span className="text-2xl md:text-4xl font-black text-red-500 tracking-widest">TIME'S UP</span>
                ) : (
                  <>
                    <span className={`text-3xl md:text-5xl font-black tabular-nums ${secondsLeft <= 10 ? "text-red-500" : "text-foreground"}`}>
                      {secondsLeft >= 60
                        ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
                        : String(secondsLeft).padStart(2, "0")}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium mt-0.5">seconds remaining</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Player Card + Team Budget Panel */}
          <div className="flex flex-col md:flex-row gap-3 md:gap-4 animate-scale-in mx-2 md:mx-0 max-w-7xl md:mx-auto md:h-[55vh]">
            {/* Large Player Card */}
            <div className="flex-1 h-[45vh] md:h-full">
              {infoMessage && !currentPlayer ? (
                <Card className="w-full h-full flex items-center justify-center bg-card/80 backdrop-blur-sm border-2 border-yellow-500">
                  <div className="text-center p-8">
                    <Gavel className="w-16 h-16 mx-auto text-yellow-500 mb-4" />
                    <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">{infoMessage}</h2>
                    <p className="text-muted-foreground">Select a different category or search for a player manually.</p>
                  </div>
                </Card>
              ) : (
                <AuctionPlayerCard
                  player={currentPlayer}
                  isAnimated
                  className="w-full h-full"
                  currentBid={currentBid}
                  leadingTeamName={teams.find(t => t._id === leadingTeam)?.name}
                  leadingTeamLogo={getDriveThumbnail(teams.find(t => t._id === leadingTeam)?.logo || "")}
                  bidPrice={bidPrice}
                  cricHeroes={currentPlayer ? cricHeroesStats[currentPlayer._id] : undefined}
                />
              )}
            </div>

            {/* Team Budget Panel - Desktop sidebar / Mobile bottom strip */}
            <TeamBudgetPanel
              teams={teams}
              currentBid={currentBid}
              bidPrice={bidPrice}
              leadingTeam={leadingTeam}
            />
          </div>

          {/* Team Bidding Grid - Only for Auctioneer */}
          {isAuctioneer && (
            <Card className="p-3 md:p-5 bg-card/80 backdrop-blur-sm border-2 border-border shadow-elevated max-w-7xl mx-auto">
              <h2 className="text-base md:text-xl font-bold mb-3 md:mb-4 text-foreground text-center">
                Click on Team to Bid
              </h2>

              <TeamBidGrid
                teams={teams}
                currentBid={currentBid}
                bidPrice={bidPrice}
                leadingTeam={leadingTeam}
                teamBids={teamBids}
                onBid={actions.placeBid}
              />

              <div className="flex gap-2 md:gap-3 justify-center flex-wrap">
                <Button onClick={handleChangeMode} variant="ghost" size="sm" className="px-3 md:px-4 text-xs md:text-sm text-muted-foreground hover:text-foreground transition-all hover:scale-[1.04] active:scale-95">
                  ← Change Mode
                </Button>
                <Button onClick={handleNextPlayer} size="sm" className="px-3 md:px-6 text-xs md:text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:scale-[1.06] active:scale-95">
                  Next
                </Button>
                <Button onClick={() => { setShowSearchDialog(true); }} variant="secondary" size="sm" className="px-3 md:px-6 text-xs md:text-sm transition-all hover:scale-[1.06] active:scale-95">
                  <Search className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2" /> Search
                </Button>
                <Button onClick={actions.undoBid} disabled={currentBid === 0 || !currentPlayer} variant="secondary" size="sm" className="px-3 md:px-6 text-xs md:text-sm transition-all hover:scale-[1.06] active:scale-95">
                  Undo
                </Button>
                <Button onClick={actions.markUnsold} disabled={!currentPlayer} variant="outline" size="sm" className="px-4 md:px-8 text-xs md:text-sm transition-all hover:scale-[1.06] active:scale-95">
                  Unsold
                </Button>
                <Button onClick={actions.markSold} disabled={!leadingTeam || !currentPlayer} size="sm" className="px-4 md:px-8 text-xs md:text-sm bg-gradient-accent hover:opacity-90 transition-all hover:scale-[1.08] active:scale-95 disabled:hover:scale-100">
                  Sold!
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Celebration & Animation */}
      <SoldCelebration
        show={showCelebration}
        playerName={soldInfo?.playerName || ""}
        teamName={soldInfo?.teamName || ""}
        amount={soldInfo?.amount || 0}
        soundEnabled={soundEnabled}
        animationEnabled={animationEnabled}
      />

      <UnsoldAnimation
        show={showUnsoldAnimation}
        playerName={unsoldPlayerName}
        soundEnabled={soundEnabled}
        animationEnabled={animationEnabled}
      />

      {/* Manual Search Dialog */}
      <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Search Players</DialogTitle>
            <DialogDescription>Select a player to auction</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search by Name</Label>
                <Input id="search" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div className="w-48">
                <Label htmlFor="category">Category</Label>
                <select id="category" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background">
                  <option value="All">All Categories</option>
                  {playerCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="overflow-y-auto max-h-96 space-y-2">
              {filteredPlayers.length === 0 ? <p className="text-center py-8">No players found</p> :
                filteredPlayers.map(player => (
                  <Card key={player._id} className="p-4 hover:bg-accent cursor-pointer" onClick={() => handleManualSelect(player)}>
                    <div className="flex items-center gap-4">
                      {player.photo && (
                        <img src={getDriveThumbnail(player.photo)} className={cn("w-16 h-16 rounded-full object-cover", shouldMaskPlayer(player, maskingEligible) && "blur-md scale-110")} />
                      )}
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{player.name}</h3>
                        <div className="flex gap-4 text-sm text-muted-foreground">
                          <span>Category: {player.playerCategory}</span>
                          <span>Base Price: {player.basePrice} Pts</span>
                        </div>
                      </div>
                      <Button size="sm">Select</Button>
                    </div>
                  </Card>
                ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Bid Increment Settings</DialogTitle>
            <DialogDescription>Changes apply immediately — no restart needed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto">
            <BidSlabEditor
              slabs={bidIncrementSlabs}
              onChange={setBidIncrementSlabs}
              compact
            />
            <div className="flex gap-2 pt-2">
              <Button onClick={() => setShowSettingsDialog(false)} variant="outline" className="flex-1">Cancel</Button>
              <Button onClick={saveSettings} className="flex-1">Save & Apply</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default Auction;
