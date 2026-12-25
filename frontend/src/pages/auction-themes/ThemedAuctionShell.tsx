import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Download, Gavel, MonitorPlay, Settings, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BidSlabEditor } from "@/components/auction/BidSlabEditor";
import { OverlayControlBar } from "@/components/auction/OverlayControlBar";
import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { useMaskingEligible } from "@/lib/privacyUtils";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuctionSocket, type PresetOrderExport } from "@/hooks/useAuctionSocket";
import { useCricHeroesStats } from "@/hooks/useCricHeroesStats";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";
import type { Player, Team } from "@/types/auction";
import { broadcastSounds } from "../auction-broadcast/broadcastSounds";
import { useBroadcastDirector } from "../auction-broadcast/useBroadcastDirector";
import { HostDock, HOST_DOCK_HEIGHT } from "./HostDock";
import { themeMeta, useThemeModule } from "./registry";
import { buildStageModel, formatPts, toStageSettings, useStageHelpers } from "./stage";

/**
 * The auction room for every theme.
 *
 * Everything that is the same whatever it looks like lives here: the socket,
 * the host's actions and dialogs, keyboard shortcuts, sounds, the countdown,
 * and the director that turns events into SOLD / UNSOLD moments. The theme
 * gets a finished StageModel and draws it (see contract.ts).
 *
 * Same server rules as the classic room: the seat is granted by the server on
 * the session token; nothing here authorises anything.
 */

const PREF_KEY = "cricbid_theme_room_prefs";
type Prefs = { sound?: boolean; motion?: boolean };
const readPrefs = (): Prefs => {
  try { return JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch { return {}; }
};
const writePrefs = (p: Prefs) => {
  try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...readPrefs(), ...p })); } catch { /* not fatal */ }
};
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

type Slab = { minBid: number; maxBid: number | null; increment: number };
const DEFAULT_SLABS: Slab[] = [
  { minBid: 0, maxBid: 499, increment: 50 },
  { minBid: 500, maxBid: null, increment: 100 },
];

interface TournamentDetail {
  _id: string;
  name?: string;
  bidIncrementSlabs?: Slab[];
  features?: { countdownEnabled?: boolean; countdownSeconds?: number };
}

const ThemedAuctionShell = ({ themeId, settings }: { themeId: string; settings: BroadcastSettings }) => {
  const { toast } = useToast();
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const maskingEligible = useMaskingEligible(tournamentId);
  const { module: theme } = useThemeModule(themeId);
  const accent = themeMeta(themeId)?.accent || "#a78bfa";

  const user = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  }, []);
  const canHost = ["boss", "super_user", "tournament_host"].includes(String(user?.role || ""));

  const { socket, isConnected, auctionState, isAuctioneer, infoMessage, actions } =
    useAuctionSocket(tournamentId || undefined, user?._id);
  const cricHeroesStats = useCricHeroesStats(tournamentId);

  // ── Preferences: everyone may switch sound and motion for their own screen.
  const [soundOn, setSoundOn] = useState(() => readPrefs().sound ?? true);
  const [motionOn, setMotionOn] = useState(() => readPrefs().motion ?? (settings.motionForViewers && !prefersReducedMotion()));
  useEffect(() => { writePrefs({ sound: soundOn }); broadcastSounds.enabled = soundOn; }, [soundOn]);
  useEffect(() => { writePrefs({ motion: motionOn }); }, [motionOn]);
  useEffect(() => {
    const unlock = () => broadcastSounds.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const currentPlayer = auctionState?.currentPlayer || null;
  const currentBid = auctionState?.currentBid || 0;
  const leadingTeamId = auctionState?.leadingTeam || null;
  const teams = useMemo(() => auctionState?.teams || [], [auctionState?.teams]);
  const bidPrice = auctionState?.bidPrice || 100;
  const auctionMode = auctionState?.auctionMode || null;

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
      setBaselineRecord(d.data.reduce((m: number, p: Player) => (p.sold && (p.amtSold || 0) > m ? p.amtSold || 0 : m), 0));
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
    if (settings.timerTicks && secondsLeft <= 10) broadcastSounds.tick(secondsLeft <= 5);
    const t = setTimeout(() => setSecondsLeft((s) => (s !== null && s > 0 ? s - 1 : s)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, settings.timerTicks]);

  // ── Host: preset random order CSV (prepared ahead so the click keeps its gesture).
  const [downloadingOrder, setDownloadingOrder] = useState(false);
  const preparedOrder = useRef<{ key: string; blob: Blob; name: string } | null>(null);
  const preset = auctionState?.presetOrder || null;
  const presetKey = preset ? [preset.drawnAt, preset.category, preset.position, currentPlayer?._id || "", auctionMode || ""].join("|") : "";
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
  const [showObs, setShowObs] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [pool, setPool] = useState<Player[]>([]);
  useEffect(() => {
    if (!showSearch || !tournamentId) return;
    fetch(`${apiConfig.baseUrl}/api/player/all`, { method: "POST", headers: jsonAuthHeaders(), body: JSON.stringify({ touranmentId: tournamentId }) })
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

  // ── Stage model for the theme
  const helpers = useStageHelpers({
    teams,
    leadingTeamId,
    currentBid,
    openingBid: currentPlayer?.basePrice ?? 0,
    bidIncrement: bidPrice,
    teamColours: settings.teamColours,
    maskingEligible,
  });
  const model = buildStageModel(
    auctionState ? { ...auctionState, teams } : null,
    director,
    {
      tournamentName: tournament?.name || "Live auction",
      holdMs: settings.soldHoldMs,
      countdown: countdownOn && currentPlayer && secondsLeft !== null ? { secondsLeft, total: countdownTotal } : null,
      cricHeroes: (currentPlayer?._id && cricHeroesStats[currentPlayer._id]) || null,
      notice: infoMessage && !currentPlayer ? infoMessage : null,
    },
  );
  const stageSettings = toStageSettings(settings, motionOn);
  const bid = useCallback((teamId: string) => { if (isAuctioneer) actions.placeBid(teamId); }, [isAuctioneer, actions]);

  const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white";
  const chrome = (
    <div
      className="fixed right-3 z-40 flex items-center gap-1 rounded-full border border-white/10 bg-black/70 px-1.5 py-1 text-white"
      style={{ bottom: (isAuctioneer ? HOST_DOCK_HEIGHT : 0) + 12, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    >
      {isAuctioneer && preset && (
        <button type="button" onClick={downloadPresetOrder} disabled={downloadingOrder} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white/80 hover:bg-white/15 disabled:opacity-60" title="Download this category's order as CSV">
          <Download className="h-3.5 w-3.5" /> Order{preset.position ? ` ${preset.position}/${preset.total}` : ""}
        </button>
      )}
      {!isAuctioneer && user && canHost && (
        <button type="button" onClick={actions.startAuction} className="h-9 rounded-full px-3 text-xs font-semibold hover:bg-white/15">Resume hosting</button>
      )}
      {isAuctioneer && tournamentId && (
        <button type="button" className={cn(iconBtn, showObs && "bg-white/15")} onClick={() => setShowObs((v) => !v)} title="OBS overlay layout">
          <MonitorPlay className="h-4 w-4" />
        </button>
      )}
      {isAuctioneer && (
        <button type="button" className={iconBtn} onClick={() => setShowSlabs(true)} title="Bid increments">
          <Settings className="h-4 w-4" />
        </button>
      )}
      <button type="button" className={iconBtn} onClick={() => setSoundOn(!soundOn)} title={soundOn ? "Sound on" : "Sound off"} aria-pressed={soundOn}>
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-60" />}
      </button>
      <button type="button" className={iconBtn} onClick={() => setMotionOn(!motionOn)} title={motionOn ? "Animations on" : "Animations off"} aria-pressed={motionOn}>
        <Sparkles className={cn("h-4 w-4", !motionOn && "opacity-40")} />
      </button>
    </div>
  );

  const dialogs = (
    <>
      <Dialog open={showCategory} onOpenChange={setShowCategory}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Select category</DialogTitle>
            <DialogDescription>Choose which category to auction next{pendingOrder === "serial" ? ", in serial number order" : ""}.</DialogDescription>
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
              <Label htmlFor="th-search">Name</Label>
              <Input id="th-search" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="w-44">
              <Label htmlFor="th-cat">Category</Label>
              <select id="th-cat" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3">
                <option value="All">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {filteredPool.length === 0 ? <p className="py-8 text-center text-muted-foreground">No players found</p> :
              filteredPool.map((p) => (
                <Card key={p._id} className="flex cursor-pointer items-center gap-4 p-3 hover:bg-accent" onClick={() => pickPlayer(p)}>
                  {p.photo && <img src={getDriveThumbnail(p.photo)} alt="" className={cn("h-12 w-12 rounded-full object-cover", helpers.masked(p) && "blur-md scale-110")} />}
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

  const shellCard = (children: React.ReactNode) => (
    <div className="flex min-h-screen items-center justify-center bg-[#07080d] p-4 text-white">
      <div className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(ellipse at top, ${accent}22, transparent 60%)` }} />
      <div className="relative w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">{children}</div>
    </div>
  );

  if (!isConnected && !auctionState) {
    return shellCard(
      <>
        <h2 className="text-2xl font-bold">Connecting to the live auction…</h2>
        <p className="text-white/60">Please wait while we establish a connection.</p>
      </>,
    );
  }

  if (director.ended) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d] p-6 text-white">
        <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <Gavel className="mx-auto mb-4 h-12 w-12" style={{ color: accent }} />
          <h1 className="text-3xl font-black">Auction closed</h1>
          <p className="mt-2 text-white/60">{director.ended}</p>
          {teams.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-2 text-left sm:grid-cols-3">
              {teams.map((t: Team) => (
                <div key={t._id} className="rounded-xl bg-white/5 p-3">
                  <div className="truncate font-bold" style={{ color: helpers.teamColour(t) }}>{t.name}</div>
                  <div className="text-sm text-white/60">{t.playersCount ?? 0} players · {formatPts(t.remainingBudget ?? 0)} left</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (auctionState && (!auctionState.isActive || !auctionMode) && !currentPlayer && !director.moment) {
    return (
      <>
        {shellCard(
          <>
            <div className="flex justify-end gap-1">
              <button type="button" className={iconBtn} onClick={() => setSoundOn(!soundOn)}>{soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
            </div>
            <Gavel className="mx-auto h-14 w-14" style={{ color: accent }} />
            <div>
              <h1 className="text-3xl font-black">{tournament?.name || "Live auction"}</h1>
              <p className="mt-2 text-white/60">{isAuctioneer ? "You are the auctioneer." : "Waiting for the auctioneer to start."}</p>
            </div>
            {!isAuctioneer && canHost && <Button size="lg" className="w-full" onClick={actions.startAuction}>Start auction as host</Button>}
            {isAuctioneer && (
              <div className="space-y-3">
                <Button size="lg" className="w-full" onClick={nextPlayer}>Start with next player (random order)</Button>
                <Button size="lg" variant="secondary" className="w-full" onClick={() => { setPendingOrder("serial"); setShowCategory(true); }}>Start with next player (serial order)</Button>
                <Button variant="outline" className="w-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => setShowSearch(true)}>Select player manually</Button>
              </div>
            )}
            {!user && <p className="rounded-lg bg-amber-400/10 p-3 text-sm text-amber-200">You are watching. Log in to host.</p>}
          </>,
        )}
        {dialogs}
      </>
    );
  }

  const Room = theme?.Room;
  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <div className="relative min-h-screen bg-[#07080d]">
        {Room && (
          <Room
            model={model}
            helpers={helpers}
            settings={stageSettings}
            host={{ isHost: isAuctioneer, bid, dockHeight: isAuctioneer ? HOST_DOCK_HEIGHT : 0 }}
          />
        )}
        {isAuctioneer && showObs && tournamentId && (
          <div className="fixed inset-x-3 z-40" style={{ bottom: HOST_DOCK_HEIGHT + 64 }}>
            <OverlayControlBar tournamentId={tournamentId} />
          </div>
        )}
        {chrome}
        {isAuctioneer && (
          <HostDock
            leaderColour={model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null}
            canSold={!!leadingTeamId && !!currentPlayer}
            canUnsold={!!currentPlayer}
            canUndo={currentBid > 0 && !!currentPlayer}
            onChangeMode={actions.resetMode}
            onNext={nextPlayer}
            onSearch={() => setShowSearch(true)}
            onUndo={actions.undoBid}
            onUnsold={actions.markUnsold}
            onSold={actions.markSold}
          />
        )}
        {dialogs}
      </div>
    </MotionConfig>
  );
};

export default ThemedAuctionShell;
