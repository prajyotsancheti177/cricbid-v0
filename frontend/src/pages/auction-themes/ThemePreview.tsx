import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { ChevronLeft, ChevronRight, Grid3x3 } from "lucide-react";
import { BROADCAST_DEFAULTS } from "@/lib/auctionRoomConfig";
import { broadcastSounds } from "../auction-broadcast/broadcastSounds";
import { useBroadcastDirector } from "../auction-broadcast/useBroadcastDirector";
import { HostDock, HOST_DOCK_HEIGHT } from "./HostDock";
import { THEMES, themeMeta, useThemeModule } from "./registry";
import { buildStageModel, toStageSettings, useStageHelpers } from "./stage";
import { DEMO_RECORD_BASELINE, DEMO_SCENES, type DemoScene } from "./demo/demoAuction";
import { useDemoAuction, useStartDemo } from "./demo/useDemoAuction";

/**
 * /auction-themes/:themeId/:view — a theme playing a made-up auction.
 *
 *   view   room | fullscreen | stream
 *   ?scene=idle|bidding|sold|record|unsold|between   freeze on one moment
 *          (default: a scripted auction that loops)
 *   ?as=host      room only: the auctioneer's screen; the dock and team tiles work
 *   ?bg=none      stream only: no pretend camera behind (transparent, for OBS)
 *   ?chrome=0     hide the review bar (press H to toggle)
 *   ?motion=0     no animation      ?sound=1  play the sounds
 *
 * Nothing here talks to the server: no tournament, no socket, no API.
 */

type View = "room" | "fullscreen" | "stream";
const VIEWS: View[] = ["room", "fullscreen", "stream"];
const FROZEN_HOLD = 1_000_000_000;

const ThemePreview = () => {
  const { themeId = "", view: rawView = "room" } = useParams<{ themeId: string; view: string }>();
  const view: View = (VIEWS as string[]).includes(rawView) ? (rawView as View) : "room";
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const sceneParam = params.get("scene") as DemoScene | null;
  const scene = sceneParam && DEMO_SCENES.includes(sceneParam) ? sceneParam : null;
  const asHost = view === "room" && params.get("as") === "host";
  const motionOn = params.get("motion") !== "0";
  const sound = params.get("sound") === "1";
  const [chrome, setChrome] = useState(params.get("chrome") !== "0");
  const settings = BROADCAST_DEFAULTS;
  const holdMs = scene ? FROZEN_HOLD : settings.soldHoldMs;

  const { module: theme, loading } = useThemeModule(themeId);
  const meta = themeMeta(themeId);

  useEffect(() => {
    broadcastSounds.enabled = sound;
    if (!sound) return;
    const unlock = () => broadcastSounds.unlock();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [sound]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey) setChrome((c) => !c);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Order matters: demo, then director (attaches listeners), then start.
  const { demo, state, socket } = useDemoAuction(holdMs);
  const director = useBroadcastDirector({
    socket,
    teams: state.teams,
    currentPlayer: state.currentPlayer,
    holdMs,
    baselineRecord: DEMO_RECORD_BASELINE,
    recordEnabled: settings.recordSaleCelebration,
    bidSoundEnabled: sound && settings.bidSound,
  });
  useStartDemo(demo, scene ?? (asHost ? "host" : "auto"));

  // A countdown that restarts per player, so themes can show one.
  const [secondsLeft, setSecondsLeft] = useState(30);
  useEffect(() => { setSecondsLeft(scene ? 18 : 30); }, [state.currentPlayer?._id, scene]);
  useEffect(() => {
    if (scene || secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, scene]);

  const helpers = useStageHelpers({
    teams: state.teams,
    leadingTeamId: state.leadingTeam,
    currentBid: state.currentBid,
    openingBid: state.currentPlayer?.basePrice ?? 0,
    bidIncrement: state.bidPrice,
    teamColours: settings.teamColours,
    maskingEligible: false,
  });
  const model = buildStageModel(state, director, {
    tournamentName: "Maharashtra Premier League 2026",
    holdMs,
    countdown: state.currentPlayer ? { secondsLeft, total: 30 } : null,
    cricHeroes: state.currentPlayer?._id === "demo-p1"
      ? { cricheroesPlayerId: 0, name: "Rohan Deshmukh", matches: 86, runs: 2140, highestScore: "112*", wickets: 47, bestBowling: "5/18", strikeRate: 148.2, average: 34.5, economy: 7.1, catches: 31, fetchedAt: "2026-12-01T00:00:00Z" }
      : null,
    notice: null,
  });
  const stageSettings = toStageSettings(settings, motionOn);
  const bid = useCallback((teamId: string) => demo.bid(teamId), [demo]);

  const go = (patch: { theme?: string; view?: View; q?: Record<string, string | null> }) => {
    const next = new URLSearchParams(params);
    Object.entries(patch.q || {}).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
    navigate(`/auction-themes/${patch.theme ?? themeId}/${patch.view ?? view}?${next.toString()}`);
  };
  const idx = THEMES.findIndex((t) => t.id === themeId);
  const prev = THEMES[(idx - 1 + THEMES.length) % THEMES.length];
  const next = THEMES[(idx + 1) % THEMES.length];

  const showCamera = view === "stream" && params.get("bg") !== "none";
  const Component = useMemo(() => {
    if (!theme) return null;
    return view === "room" ? null : view === "fullscreen" ? theme.Fullscreen : theme.Stream;
  }, [theme, view]);

  if (!meta) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d] text-white">
        <div className="text-center">
          <p className="mb-4 text-white/60">No theme called “{themeId}”.</p>
          <Link className="underline" to="/auction-themes">See all themes</Link>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <div className="relative min-h-screen" style={{ background: view === "stream" ? "transparent" : "#07080d" }}>
        {showCamera && <PretendCamera />}

        {!loading && !theme && (
          <div className="flex min-h-screen items-center justify-center text-white/60">This theme failed to load.</div>
        )}

        {theme && view === "room" && (
          <theme.Room
            model={model}
            helpers={helpers}
            settings={stageSettings}
            host={{ isHost: asHost, bid, dockHeight: asHost ? HOST_DOCK_HEIGHT : 0 }}
          />
        )}
        {Component && <Component model={model} helpers={helpers} settings={stageSettings} />}

        {asHost && (
          <HostDock
            leaderColour={model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null}
            canSold={!!state.leadingTeam && !!state.currentPlayer}
            canUnsold={!!state.currentPlayer}
            canUndo={state.currentBid > 0 && !!state.currentPlayer}
            onChangeMode={() => {}}
            onNext={() => demo.next()}
            onSearch={() => demo.next()}
            onUndo={() => demo.undo()}
            onUnsold={() => demo.unsold()}
            onSold={() => demo.sold()}
          />
        )}

        {chrome && (
          <div
            className="fixed left-3 top-3 z-[100] flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-black/80 p-1.5 text-xs text-white"
            style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
          >
            <Link to="/auction-themes" className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 hover:bg-white/15" title="All themes">
              <Grid3x3 className="h-3.5 w-3.5" /> All
            </Link>
            <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-white/15" onClick={() => go({ theme: prev.id })} title={prev.name}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1 font-bold" style={{ color: meta.accent }}>{meta.name}</span>
            <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-xl hover:bg-white/15" onClick={() => go({ theme: next.id })} title={next.name}>
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="mx-1 h-5 w-px bg-white/15" />
            {VIEWS.map((v) => (
              <button key={v} type="button" onClick={() => go({ view: v })} className={`h-8 rounded-xl px-2.5 capitalize ${v === view ? "bg-white text-black" : "hover:bg-white/15"}`}>
                {v === "stream" ? "YouTube / OBS" : v}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-white/15" />
            <select
              value={scene ?? "live"}
              onChange={(e) => go({ q: { scene: e.target.value === "live" ? null : e.target.value } })}
              className="h-8 rounded-xl bg-white/10 px-2 text-white"
            >
              <option value="live">Live loop</option>
              {DEMO_SCENES.map((s) => <option key={s} value={s}>Freeze: {s}</option>)}
            </select>
            {view === "room" && (
              <button type="button" onClick={() => setParams((p) => { const n = new URLSearchParams(p); if (asHost) n.delete("as"); else n.set("as", "host"); return n; })} className={`h-8 rounded-xl px-2.5 ${asHost ? "bg-white text-black" : "hover:bg-white/15"}`}>
                Auctioneer view
              </button>
            )}
            <span className="hidden px-1.5 text-white/40 md:inline">H hides this bar</span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

/** Stands in for the camera feed behind a stream overlay, so its transparency can be judged. */
const PretendCamera = () => (
  <div className="fixed inset-0 -z-0 overflow-hidden" aria-hidden>
    <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#5b6b7a 0%,#3d4a3a 55%,#2f3a2b 100%)" }} />
    <div className="absolute inset-x-0 top-0 h-1/2" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(255,255,230,0.55), transparent 60%)" }} />
    <div className="absolute left-[38%] top-[22%] h-[58%] w-[24%] rounded-t-full" style={{ background: "linear-gradient(180deg,#2b2f3a,#1d2029)" }} />
    <div className="absolute left-[44%] top-[12%] h-[16%] w-[12%] rounded-full" style={{ background: "#c79a7a" }} />
    <div className="absolute bottom-[8%] left-[6%] h-[30%] w-[22%] rounded-xl bg-[#6b4f3a]" />
    <div className="absolute bottom-[8%] right-[8%] h-[24%] w-[18%] rounded-xl bg-[#4a5a6a]" />
    <div className="absolute right-4 top-4 rounded bg-black/50 px-2 py-1 text-[11px] font-semibold uppercase tracking-widest text-white/70">Pretend camera</div>
  </div>
);

export default ThemePreview;
