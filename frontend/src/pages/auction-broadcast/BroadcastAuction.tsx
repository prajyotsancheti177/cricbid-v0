import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { MotionConfig, motion } from "framer-motion";
import { Download, Eye, Gavel, Search, Settings, Sparkles, Undo2, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BidSlabEditor } from "@/components/auction/BidSlabEditor";
import { OverlayControlBar } from "@/components/auction/OverlayControlBar";
import logo from "@/assets/logo.webp";
import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { getTeamColor } from "@/lib/overlayUtils";
import { shouldMaskPlayer, useMaskingEligible } from "@/lib/privacyUtils";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuctionSocket, type PresetOrderExport } from "@/hooks/useAuctionSocket";
import { useCricHeroesStats } from "@/hooks/useCricHeroesStats";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";
import type { Player, Team } from "@/types/auction";
import { broadcastSounds } from "./broadcastSounds";
import { useBroadcastDirector } from "./useBroadcastDirector";
import { PlayerStage } from "./PlayerStage";
import { TeamBoard } from "./TeamBoard";
import { BidFeed } from "./BidFeed";
import { CountdownRing } from "./CountdownRing";
import { ResultMoment } from "./ResultMoment";

/**
 * The Broadcast auction room.
 *
 * Same socket, same server rules and the same host actions as the classic room
 * (pages/Auction.tsx, which this file does not touch or share state with).
 * What differs is presentation: a dark stage built for a projector, motion on
 * for every viewer by default, rolling bid digits, a phase-coloured countdown,
 * team colours, a live bid feed and a staged SOLD / UNSOLD sequence.
 *
 * The boss decides which tournaments get this room and tunes it on
 * /site-settings; `settings` arrive from AuctionRoomSwitch.
 */

const PREF_KEY = "cricbid_broadcast_prefs";

type Prefs = { sound?: boolean; motion?: boolean };

const readPrefs = (): Prefs => {
  try { return JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch { return {}; }
};
const writePrefs = (p: Prefs) => {
  try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...readPrefs(), ...p })); } catch { /* storage refused: not fatal */ }
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const DEFAULT_SLABS = [
  { minBid: 0, maxBid: 499, increment: 50 },
  { minBid: 500, maxBid: null, increment: 100 },
];

type Slab = { minBid: number; maxBid: number | null; increment: number };

interface TournamentDetail {
  _id: string;
  name?: string;
  bidIncrementSlabs?: Slab[];
  features?: { countdownEnabled?: boolean; countdownSeconds?: number };
}

const BroadcastAuction = ({ settings }: { settings: BroadcastSettings }) => {
  const { toast } = useToast();
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const maskingEligible = useMaskingEligible(tournamentId);

  const user = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  }, []);
  // Courtesy only: the server authorises the seat on the session token.
  const canHost = ["boss", "super_user", "tournament_host"].includes(String(user?.role || ""));

  const { socket, isConnected, auctionState, isAuctioneer, infoMessage, actions } =
    useAuctionSocket(tournamentId || undefined, user?._id);
  const cricHeroesStats = useCricHeroesStats(tournamentId);

  // ── Preferences: everyone may switch sound and motion for their own screen.
  const [soundOn, setSoundOn] = useState(() => readPrefs().sound ?? true);
  const [motionOn, setMotionOn] = useState(() => {
    const stored = readPrefs().motion;
    if (stored !== undefined) return stored;
    return settings.motionForViewers && !prefersReducedMotion();
  });
  useEffect(() => { writePrefs({ sound: soundOn }); broadcastSounds.enabled = soundOn; }, [soundOn]);
  useEffect(() => { writePrefs({ motion: motionOn }); }, [motionOn]);

  // Browsers keep audio locked until a gesture; take the first one.
  useEffect(() => {
    const unlock = () => broadcastSounds.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // ── Derived state
  const currentPlayer = auctionState?.currentPlayer || null;
  const currentBid = auctionState?.currentBid || 0;
  const leadingTeamId = auctionState?.leadingTeam || null;
  const teams = useMemo(() => auctionState?.teams || [], [auctionState?.teams]);
  const bidPrice = auctionState?.bidPrice || 100;
  const auctionMode = auctionState?.auctionMode || null;
  const leadingTeam = useMemo(() => teams.find((t) => t._id === leadingTeamId) || null, [teams, leadingTeamId]);

  const teamColour = useCallback(
    (team: { name?: string; _id?: string } | null) =>
      settings.teamColours && team ? getTeamColor(team.name || team._id || "") : "#a78bfa",
    [settings.teamColours],
  );
  const masked = useCallback((p: Player) => shouldMaskPlayer(p, maskingEligible), [maskingEligible]);

  // ── Tournament detail, categories and the price to beat for a "record sale".
  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [slabs, setSlabs] = useState<Slab[]>(DEFAULT_SLABS);
  const [categories, setCategories] = useState<string[]>([]);
  const [baselineRecord, setBaselineRecord] = useState(0);

  useEffect(() => {
    if (!tournamentId) return;
    const post = (path: string, body: unknown) =>
      fetch(`${apiConfig.baseUrl}${path}`, { method: "POST", headers: jsonAuthHeaders(), body: JSON.stringify(body) })
        .then((r) => r.json())
        .catch(() => null);

    post("/api/tournament/detail", { tournamentId }).then((d) => {
      if (!d?.data) return;
      setTournament(d.data);
      if (d.data.bidIncrementSlabs?.length) setSlabs(d.data.bidIncrementSlabs);
    });
    post("/api/auction/player-categories", { touranmentId: tournamentId }).then((d) => {
      if (Array.isArray(d?.data)) setCategories(d.data);
    });
    post("/api/player/all", { touranmentId: tournamentId }).then((d) => {
      if (!Array.isArray(d?.data)) return;
      const best = d.data.reduce((m: number, p: Player) => (p.sold && (p.amtSold || 0) > m ? p.amtSold || 0 : m), 0);
      setBaselineRecord(best);
    });
  }, [tournamentId]);

  const director = useBroadcastDirector({
    socket,
    teams,
    currentPlayer,
    holdMs: settings.soldHoldMs,
    baselineRecord,
    recordEnabled: settings.recordSaleCelebration,
    bidSoundEnabled: settings.bidSound,
  });

  // ── Countdown: per player, display only (as in the classic room).
  const countdownOn = !!(tournament?.features?.countdownEnabled && tournament?.features?.countdownSeconds);
  const countdownTotal = tournament?.features?.countdownSeconds || 0;
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  useEffect(() => {
    setSecondsLeft(countdownOn && currentPlayer ? countdownTotal : null);
  }, [currentPlayer?._id, countdownOn, countdownTotal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => (s !== null && s > 0 ? s - 1 : s)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  // ── Host: preset random order CSV (prepared ahead so the click keeps its gesture).
  const [downloadingOrder, setDownloadingOrder] = useState(false);
  const preparedOrder = useRef<{ key: string; blob: Blob; name: string } | null>(null);
  const preset = auctionState?.presetOrder || null;
  const presetKey = preset
    ? [preset.drawnAt, preset.category, preset.position, currentPlayer?._id || "", auctionMode || ""].join("|")
    : "";

  const buildOrderFile = (res: PresetOrderExport) => {
    const cell = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = ["Position", "Serial", "Name", "Category", "Role", "Status", "Team", "Amount"];
    const lines = (res.rows || []).map((r) =>
      r.missing ? [r.position, "", "(player removed)", "", "", "", "", ""] : [r.position, r.serial, r.name, r.category, r.role, r.status, r.team, r.amount]);
    const csv = [header, ...lines].map((row) => row.map(cell).join(",")).join("\n");
    const stamp = (res.drawnAt ? new Date(res.drawnAt) : new Date()).toISOString().slice(0, 16).replace(/[:T]/g, "-");
    const cat = (res.category || "All").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    return { blob: new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }), name: `random-order-${cat}-${stamp}.csv` };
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
      if (!cancelled && res.success && res.rows) preparedOrder.current = { key: presetKey, ...buildOrderFile(res) };
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuctioneer, presetKey]);
  const downloadPresetOrder = async () => {
    const ready = preparedOrder.current;
    if (ready && ready.key === presetKey) { saveFile(ready.blob, ready.name); return; }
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

  // ── Host dialogs
  const [showCategory, setShowCategory] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<"random" | "serial">("random");
  const [showSearch, setShowSearch] = useState(false);
  const [showSlabs, setShowSlabs] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [pool, setPool] = useState<Player[]>([]);

  useEffect(() => {
    if (!showSearch || !tournamentId) return;
    fetch(`${apiConfig.baseUrl}/api/player/all`, {
      method: "POST",
      headers: jsonAuthHeaders(),
      body: JSON.stringify({ touranmentId: tournamentId }),
    })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d?.data)) setPool(d.data.filter((p: Player) => !p.sold && !p.auctionStatus)); })
      .catch(() => {});
  }, [showSearch, tournamentId]);

  const filteredPool = pool.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) && (categoryFilter === "All" || p.playerCategory === categoryFilter));

  const nextPlayer = () => {
    if (auctionState?.selectedCategory) {
      actions.selectPlayer(undefined, auctionState.selectedCategory, auctionMode === "serial" ? "serial" : "random");
    } else {
      setPendingOrder("random");
      setShowCategory(true);
    }
  };
  const pickCategory = (category: string) => {
    setShowCategory(false);
    actions.selectPlayer(undefined, category, pendingOrder);
  };
  const pickPlayer = (p: Player) => {
    actions.selectPlayer(p._id);
    setShowSearch(false);
  };

  // Keyboard for the auctioneer: S sold, U unsold, Z undo, N next.
  useEffect(() => {
    if (!isAuctioneer) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      const k = e.key.toLowerCase();
      if (k === "s" && leadingTeamId && currentPlayer) actions.markSold();
      else if (k === "u" && currentPlayer) actions.markUnsold();
      else if (k === "z" && currentBid > 0) actions.undoBid();
      else if (k === "n") nextPlayer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuctioneer, leadingTeamId, currentPlayer, currentBid, auctionState?.selectedCategory, auctionMode]);

  const stageBg = (
    <div className="pointer-events-none fixed inset-0 -z-10 bg-slate-950" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.18),transparent_60%)]" />
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ opacity: leadingTeam && settings.teamColours ? 1 : 0 }}
        transition={{ duration: motionOn ? 0.6 : 0 }}
        style={{ background: `radial-gradient(ellipse at 30% 40%, ${teamColour(leadingTeam)}26, transparent 60%)` }}
      />
    </div>
  );

  const dialogs = (
    <>
      <Dialog open={showCategory} onOpenChange={setShowCategory}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Select category</DialogTitle>
            <DialogDescription>
              Choose which category to auction next{pendingOrder === "serial" ? ", in serial number order" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {["All", ...categories].map((c) => (
              <Button key={c} variant="outline" className="h-11 w-full justify-start" onClick={() => pickCategory(c)}>
                {c === "All" ? "All categories" : c}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSearch} onOpenChange={setShowSearch}>
        <DialogContent className="flex max-h-[80vh] max-w-3xl flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Search players</DialogTitle>
            <DialogDescription>Pick the next player to auction.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-3">
            <div className="flex-1">
              <Label htmlFor="bc-search">Name</Label>
              <Input id="bc-search" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="w-44">
              <Label htmlFor="bc-cat">Category</Label>
              <select id="bc-cat" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3">
                <option value="All">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {filteredPool.length === 0 ? <p className="py-8 text-center text-muted-foreground">No players found</p> :
              filteredPool.map((p) => (
                <Card key={p._id} className="flex cursor-pointer items-center gap-4 p-3 hover:bg-accent" onClick={() => pickPlayer(p)}>
                  {p.photo && <img src={getDriveThumbnail(p.photo)} alt="" className={cn("h-12 w-12 rounded-full object-cover", masked(p) && "blur-md scale-110")} />}
                  <div className="flex-1">
                    <div className="font-bold">{p.name}</div>
                    <div className="text-sm text-muted-foreground">{p.playerCategory} · Base {p.basePrice} Pts</div>
                  </div>
                  <Button size="sm">Select</Button>
                </Card>
              ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSlabs} onOpenChange={setShowSlabs}>
        <DialogContent className="flex max-h-[80vh] max-w-lg flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>Bid increment settings</DialogTitle>
            <DialogDescription>Changes apply immediately — no restart needed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto">
            <BidSlabEditor slabs={slabs} onChange={setSlabs} compact />
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowSlabs(false)}>Cancel</Button>
              <Button className="flex-1" onClick={() => { actions.updateSlabs(slabs); setShowSlabs(false); }}>Save & apply</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

  const toggles = (
    <div className="flex items-center gap-1.5">
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full text-white hover:bg-white/10 hover:text-white"
        onClick={() => setSoundOn(!soundOn)}
        title={soundOn ? "Sound on" : "Sound off"}
        aria-pressed={soundOn}
      >
        {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 opacity-60" />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full text-white hover:bg-white/10 hover:text-white"
        onClick={() => setMotionOn(!motionOn)}
        title={motionOn ? "Animations on" : "Animations off"}
        aria-pressed={motionOn}
      >
        <Sparkles className={cn("h-5 w-5", !motionOn && "opacity-40")} />
      </Button>
      {isAuctioneer && (
        <Button size="icon" variant="ghost" className="rounded-full text-white hover:bg-white/10 hover:text-white" onClick={() => setShowSlabs(true)} title="Bid increments">
          <Settings className="h-5 w-5" />
        </Button>
      )}
    </div>
  );

  // ── Connecting
  if (!isConnected && !auctionState) {
    return (
      <div className="flex min-h-screen items-center justify-center text-white">
        {stageBg}
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">Connecting to the live auction…</h2>
          <p className="text-white/60">Please wait while we establish a connection.</p>
        </div>
      </div>
    );
  }

  // ── Closed by the host
  if (director.ended) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-white">
        {stageBg}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl rounded-3xl border border-white/10 bg-slate-900/80 p-8 text-center"
        >
          <Gavel className="mx-auto mb-4 h-12 w-12 text-amber-300" />
          <h1 className="text-3xl font-black">Auction closed</h1>
          <p className="mt-2 text-white/60">{director.ended}</p>
          {teams.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-2 text-left sm:grid-cols-3">
              {teams.map((t: Team) => (
                <div key={t._id} className="rounded-xl bg-white/5 p-3">
                  <div className="truncate font-bold" style={{ color: teamColour(t) }}>{t.name}</div>
                  <div className="text-sm text-white/60">{t.playersCount ?? 0} players · {(t.remainingBudget ?? 0).toLocaleString("en-IN")} left</div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  // ── Not started, or between modes
  if (auctionState && (!auctionState.isActive || !auctionMode) && !currentPlayer) {
    return (
      <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
        <div className="flex min-h-screen items-center justify-center p-4 text-white">
          {stageBg}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-slate-900/80 p-8 text-center"
          >
            <div className="flex justify-end">{toggles}</div>
            <Gavel className="mx-auto h-14 w-14 text-amber-300" />
            <div>
              <h1 className="text-3xl font-black">{tournament?.name || "Live auction"}</h1>
              <p className="mt-2 text-white/60">
                {isAuctioneer ? "You are the auctioneer." : "Waiting for the auctioneer to start."}
              </p>
            </div>
            {!isAuctioneer && canHost && (
              <Button size="lg" className="w-full" onClick={actions.startAuction}>Start auction as host</Button>
            )}
            {isAuctioneer && (
              <div className="space-y-3">
                <Button size="lg" className="w-full" onClick={nextPlayer}>Start with next player (random order)</Button>
                <Button size="lg" variant="secondary" className="w-full" onClick={() => { setPendingOrder("serial"); setShowCategory(true); }}>
                  Start with next player (serial order)
                </Button>
                <Button variant="outline" className="w-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => setShowSearch(true)}>Select player manually</Button>
              </div>
            )}
            {!user && <p className="rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200">You are watching. Log in to host.</p>}
          </motion.div>
          {dialogs}
        </div>
      </MotionConfig>
    );
  }

  // ── Live
  const leaderColour = teamColour(leadingTeam);

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <div className="min-h-screen text-white">
        {stageBg}
        <div className="mx-auto max-w-[1600px] px-3 py-3 md:px-6 md:py-5">
          {/* Header */}
          <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="rounded-md bg-white px-1.5 py-0.5"><img src={logo} alt="CricBid" className="h-8 w-auto" /></div>
              <div className="min-w-0">
                <div className="truncate text-lg font-black md:text-xl">{tournament?.name || "Live auction"}</div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-500" /> LIVE
                  </span>
                  {auctionState?.selectedCategory && auctionState.selectedCategory !== "All" && <span>· {auctionState.selectedCategory}</span>}
                  {auctionMode === "serial" && <span>· Serial order</span>}
                  {typeof auctionState?.viewerCount === "number" && (
                    <span className="inline-flex items-center gap-1">· <Eye className="h-3 w-3" /> {auctionState.viewerCount} watching</span>
                  )}
                  {!isAuctioneer && <span className="rounded-full bg-white/10 px-2 py-0.5">Viewer</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isAuctioneer && preset && (
                <button
                  type="button"
                  onClick={downloadPresetOrder}
                  disabled={downloadingOrder}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 disabled:opacity-60"
                  title="Download this category's order as CSV"
                >
                  <Download className="h-3.5 w-3.5" />
                  Random order{preset.position ? ` · ${preset.position}/${preset.total}` : ""}
                </button>
              )}
              {!isAuctioneer && user && canHost && (
                <Button size="sm" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={actions.startAuction}>Resume hosting</Button>
              )}
              {toggles}
            </div>
          </header>

          {isAuctioneer && tournamentId && (
            <div className="mb-4"><OverlayControlBar tournamentId={tournamentId} /></div>
          )}

          {/* Stage + side column */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {infoMessage && !currentPlayer ? (
              <div className="flex min-h-[22rem] items-center justify-center rounded-3xl border border-amber-400/40 bg-slate-900/80 p-8 text-center">
                <div>
                  <Gavel className="mx-auto mb-4 h-12 w-12 text-amber-300" />
                  <h2 className="text-2xl font-bold">{infoMessage}</h2>
                  <p className="mt-2 text-white/60">Select a different category or search for a player.</p>
                </div>
              </div>
            ) : (
              <PlayerStage
                player={currentPlayer}
                currentBid={currentBid}
                leadingTeam={leadingTeam}
                leaderColour={leaderColour}
                pulse={director.pulse}
                masked={currentPlayer ? masked(currentPlayer) : false}
                motionOn={motionOn}
                cricHeroes={currentPlayer?._id ? cricHeroesStats[currentPlayer._id] : undefined}
                serial={currentPlayer?.auctionSerialNumber ?? auctionState?.playerNumber}
              />
            )}

            <div className="flex flex-col gap-4">
              {countdownOn && currentPlayer && secondsLeft !== null && (
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/80 p-4">
                  <CountdownRing secondsLeft={secondsLeft} total={countdownTotal} ticks={settings.timerTicks && soundOn} />
                  <p className="text-sm text-white/60">
                    {secondsLeft > 0 ? "Bidding closes when the clock runs out." : "Time is up — over to the auctioneer."}
                  </p>
                </div>
              )}
              {settings.bidFeed && <BidFeed feed={director.feed} teamColour={teamColour} motionOn={motionOn} />}
              {!settings.bidFeed && !countdownOn && (
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-sm text-white/50">
                  {teams.length} teams · next raise {bidPrice.toLocaleString("en-IN")} Pts
                </div>
              )}
            </div>
          </div>

          {/* Host controls */}
          {isAuctioneer && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-3">
              <Button variant="ghost" size="sm" className="text-white/70 hover:bg-white/10 hover:text-white" onClick={actions.resetMode}>← Change mode</Button>
              <Button size="sm" onClick={nextPlayer} title="N">Next player</Button>
              <Button size="sm" variant="secondary" onClick={() => setShowSearch(true)}><Search className="mr-1.5 h-4 w-4" /> Search</Button>
              <Button size="sm" variant="secondary" onClick={actions.undoBid} disabled={currentBid === 0 || !currentPlayer} title="Z">
                <Undo2 className="mr-1.5 h-4 w-4" /> Undo
              </Button>
              <Button size="sm" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={actions.markUnsold} disabled={!currentPlayer} title="U">Unsold</Button>
              <Button
                size="sm"
                onClick={actions.markSold}
                disabled={!leadingTeamId || !currentPlayer}
                className="px-8 font-black text-slate-950 disabled:opacity-40"
                style={{ background: leadingTeamId ? leaderColour : undefined }}
                title="S"
              >
                SOLD
              </Button>
              <span className="hidden text-[11px] text-white/40 md:inline">Keys: S sold · U unsold · Z undo · N next</span>
            </div>
          )}

          {/* Teams */}
          <section className="mt-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/50">
              {isAuctioneer ? "Click a team to bid" : "Teams"}
            </h2>
            <TeamBoard
              teams={teams}
              leadingTeam={leadingTeamId}
              currentBid={currentBid}
              bidPrice={bidPrice}
              openingBid={currentPlayer?.basePrice ?? 0}
              teamColour={teamColour}
              canBid={isAuctioneer}
              onBid={actions.placeBid}
              motionOn={motionOn}
            />
          </section>
        </div>

        <ResultMoment
          moment={director.moment}
          motionOn={motionOn}
          holdMs={settings.soldHoldMs}
          teamColour={teamColour}
          confettiOn={settings.confetti}
          shakeOn={settings.screenShake}
          masked={masked}
        />
        {dialogs}
      </div>
    </MotionConfig>
  );
};

export default BroadcastAuction;
