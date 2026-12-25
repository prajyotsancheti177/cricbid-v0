import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, TeamBidStatus, ThemeModule } from "../../contract";
import { PlayerPhoto, RollingNumber, initials, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import "./synthwave.css";

/**
 * SYNTHWAVE — an 80s retro-future auction.
 *
 * A neon grid floor rolls toward a striped sun on the horizon. The player is a
 * tape in an arcade cabinet, names are chrome, prices are neon tubes that
 * flicker on with every bid while a laser crosses the console. SOLD is a chrome
 * slam with a starburst and sun flare; a record sale adds a HIGH SCORE banner
 * and a pulsing sun. UNSOLD is a VHS stop: quiet, grey, no fuss.
 */

/* ── Tokens ───────────────────────────────────────────────────────────── */

const MAG = "#ff2bd6";
const CYAN = "#2de2e6";
const SUN = "#ffd319";
const FONTS = ["Monoton", "Orbitron:wght@500;700;800;900", "Share+Tech+Mono"];
const F_HEAD = '"Orbitron", "Eurostile", "Microgramma", "Arial Black", system-ui, sans-serif';
const F_NEON = '"Monoton", "Orbitron", "Arial Black", system-ui, sans-serif';
const F_MONO = '"Share Tech Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");
const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);
const ordinal = (n: number) => {
  const v = n % 100;
  const s = v >= 11 && v <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
  return `${n}${s}`;
};

const channels = (hex: string) => rgb(hex).split(",").map((v) => Number(v.trim()));
/** Mix a hex toward white (0..1). */
const lift = (hex: string, amt: number) => {
  const [r, g, b] = channels(hex);
  const m = (v: number) => Math.round(v + (255 - v) * amt);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};
const lum = (hex: string) => {
  const [r, g, b] = channels(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
/** A team colour bright enough to read as a neon tube on deep indigo. */
const neon = (hex: string) => (lum(hex) < 0.3 ? lift(hex, 0.35) : hex);
const neonText = (hex: string, strength = 1): CSSProperties => {
  const c = neon(hex);
  return {
    color: lift(hex, 0.5),
    textShadow: `0 0 ${2 * strength}px rgba(255,255,255,0.7), 0 0 ${10 * strength}px ${c}, 0 0 ${24 * strength}px ${c}, 0 0 ${50 * strength}px ${c}`,
  };
};
const colourVars = (hex: string): Vars => ({ "--c": neon(hex), "--c-rgb": rgb(neon(hex)) });

const statusOf = (st: TeamBidStatus, fmt: (n: number) => string) =>
  st.leading
    ? { text: "Leading", warn: false }
    : st.squadFull
      ? { text: "Squad full", warn: true }
      : st.overPurse
        ? { text: "Over purse", warn: true }
        : st.overMaxBid
          ? { text: "Over max bid", warn: true }
          : { text: `Bid ${fmt(st.nextBid)}`, warn: false };

const useFonts = () => useGoogleFonts(FONTS);

/** Font size for a chrome name, from its longest word, so long names never overflow. */
const nameSize = (name: string, maxPx: number, widthPx: number) => {
  const words = (name || "").toUpperCase().split(/\s+/);
  const longest = Math.max(4, ...words.map((w) => w.length));
  const total = name.length;
  const byWord = widthPx / (longest * 0.98);
  const byTotal = total > 16 ? widthPx / (Math.ceil(total / 2) * 0.82) : maxPx;
  return Math.round(Math.min(maxPx, byWord, byTotal));
};

/* ── Scenery ──────────────────────────────────────────────────────────── */

const Mountains = () => (
  <svg className="sw-mountains" viewBox="0 0 1920 200" preserveAspectRatio="none" aria-hidden>
    <polygon
      points="0,200 0,118 70,92 150,128 250,46 330,104 410,70 470,96 560,26 650,112 720,86 820,150 880,200"
      fill="#14052f"
      stroke="rgba(255,43,214,0.75)"
      strokeWidth="2"
      vectorEffect="non-scaling-stroke"
    />
    <polygon
      points="1920,200 1920,104 1850,78 1770,122 1680,40 1600,100 1520,64 1440,118 1370,52 1290,124 1210,96 1110,156 1040,200"
      fill="#14052f"
      stroke="rgba(45,226,230,0.6)"
      strokeWidth="2"
      vectorEffect="non-scaling-stroke"
    />
    <polyline points="250,46 290,200 330,104 360,200 560,26 600,200 650,112" fill="none" stroke="rgba(255,43,214,0.22)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    <polyline points="1680,40 1640,200 1600,100 1560,200 1370,52 1330,200 1290,124" fill="none" stroke="rgba(45,226,230,0.2)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
  </svg>
);

const Scene = ({ motionOn, record, mountains = true, stars = true, style, className }: { motionOn: boolean; record?: boolean; mountains?: boolean; stars?: boolean; style?: Vars; className?: string }) => (
  <div className={cx("sw-scene", motionOn && "sw-anim", className)} style={style} aria-hidden>
    {stars && <div className="sw-stars" />}
    <div className={cx("sw-sunwrap", record && "sw-sunpulse")}>
      <div className="sw-sunglow" />
      <div className="sw-sun" />
    </div>
    {mountains && <Mountains />}
    <div className="sw-floor">
      <div className="sw-plane" />
    </div>
    <div className="sw-horizon" />
  </div>
);

const Texture = ({ motionOn }: { motionOn: boolean }) => (
  <div className={cx("pointer-events-none absolute inset-0", motionOn && "sw-anim")} aria-hidden>
    <div className="sw-vignette" />
    <div className="sw-scan" />
    <div className="sw-roll" />
  </div>
);

const Chrome = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => (
  <span className={cx("sw-chrome", className)} style={style}>
    {children}
  </span>
);

/* ── Player: arcade cabinet with a VHS label ──────────────────────────── */

const ScreenArt = ({ player, helpers, initialsPx }: { player: Player; helpers: StageHelpers; initialsPx: number }) => {
  const src = helpers.photoUrl(player);
  if (src) return <PlayerPhoto player={player} src={src} masked={helpers.masked(player)} />;
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Scene motionOn={false} mountains={false} style={{ "--sw-h": "64%", "--sw-sun": "70%", "--sw-persp": "160px", "--sw-cell": "22px", "--sw-depth": "164px" }} />
      <div className="absolute inset-0 flex items-center justify-center pb-[18%]">
        <Chrome style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: initialsPx, letterSpacing: "0.04em", transform: "skewX(-8deg)" }}>{initials(player.name)}</Chrome>
      </div>
    </div>
  );
};

const Cabinet = ({ model, helpers, screenStyle, initialsPx, compact }: { model: StageModel; helpers: StageHelpers; screenStyle: CSSProperties; initialsPx: number; compact?: boolean }) => {
  const p = model.player;
  if (!p) return null;
  const facts = [p.skill, p.age ? `${p.age} yrs` : null].filter(Boolean).join(" · ");
  return (
    <div className="sw-cab">
      <div className="sw-cab-marquee" style={{ fontFamily: F_HEAD }}>
        <span className="whitespace-nowrap text-[13px] font-black tracking-[0.18em]">LOT {pad2(model.lot)}</span>
        <span className={cx("truncate text-[11px] font-bold tracking-[0.3em] opacity-80", compact && "hidden sm:inline")}>PLAYER SELECT</span>
        <span className="text-[13px] font-black tracking-[0.12em]">{model.serial !== null ? `#${model.serial}` : "1P"}</span>
      </div>
      <div className="sw-cab-bezel">
        <motion.div
          className="sw-screen"
          style={screenStyle}
          initial={{ scaleY: 0.012, scaleX: 0.5, opacity: 0 }}
          animate={{ scaleY: [0.012, 0.012, 1], scaleX: [0.5, 1, 1], opacity: [0, 1, 1] }}
          transition={{ duration: 0.75, times: [0, 0.38, 1], ease: [0.2, 0.8, 0.2, 1] }}
        >
          <ScreenArt player={p} helpers={helpers} initialsPx={initialsPx} />
          <div className="sw-screen-tint" />
          <div className="sw-screen-fx" />
          <div className={cx("sw-osd left-4 top-3", compact ? "text-[12px]" : "text-[15px]")} style={{ fontFamily: F_MONO }}>
            PLAY ▶
          </div>
          <div className={cx("sw-osd right-4 top-3", compact ? "text-[12px]" : "text-[15px]")} style={{ fontFamily: F_MONO }}>
            CH {pad2(model.lot)}
          </div>
          <div className={cx("sw-osd bottom-3 left-4", compact ? "text-[11px]" : "text-[13px]")} style={{ fontFamily: F_MONO }}>
            SP 0:{pad2(model.lot)}:{pad2((p.name.length * 7) % 60)}
          </div>
        </motion.div>
      </div>
      <div className="sw-label">
        <div className="sw-label-stripes" />
        <div className="flex items-center justify-between gap-3 px-3 py-2" style={{ fontFamily: F_MONO }}>
          <div className="min-w-0">
            <div className="truncate text-[11px] tracking-[0.25em] opacity-60">{p.playerCategory ? `CATEGORY ${p.playerCategory.toUpperCase()}` : "T-120 · HI-FI"}</div>
            <div className={cx("truncate font-bold uppercase tracking-[0.12em]", compact ? "text-[13px]" : "text-[15px]")}>{facts || "Player"}</div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[11px] tracking-[0.25em] opacity-60">BASE</div>
            <div className={cx("sw-tnum font-bold", compact ? "text-[14px]" : "text-[16px]")}>{helpers.formatPts(model.openingBid)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Chips = ({ model, size = 13 }: { model: StageModel; size?: number }) => {
  const p = model.player;
  if (!p) return null;
  return (
    <div className="flex flex-wrap gap-2 uppercase" style={{ fontFamily: F_MONO, fontSize: size, letterSpacing: "0.18em" }}>
      {p.playerCategory && (
        <span className="sw-chip" style={{ color: MAG }}>
          {p.playerCategory}
        </span>
      )}
      {p.skill && (
        <span className="sw-chip" style={{ color: CYAN }}>
          {p.skill}
        </span>
      )}
      {model.serial !== null && (
        <span className="sw-chip" style={{ color: SUN }}>
          #{model.serial}
        </span>
      )}
    </div>
  );
};

const Stats = ({ model, size = 14 }: { model: StageModel; size?: number }) => {
  const s = model.cricHeroes;
  if (!s) return null;
  const cells = [
    ["MAT", s.matches],
    ["RUNS", s.runs],
    ["HS", s.highestScore],
    ["SR", s.strikeRate],
    ["WKTS", s.wickets],
    ["BEST", s.bestBowling],
  ].filter(([, v]) => v !== null && v !== undefined);
  if (!cells.length) return null;
  return (
    <div className="sw-legible flex flex-wrap gap-x-5 gap-y-1" style={{ fontFamily: F_MONO, fontSize: size }}>
      {cells.map(([k, v]) => (
        <span key={String(k)} className="whitespace-nowrap">
          <span style={{ color: CYAN }} className="tracking-[0.2em]">
            {k}
          </span>{" "}
          <span className="sw-tnum text-white">{String(v)}</span>
        </span>
      ))}
    </div>
  );
};

/* ── Price console: neon tube price, laser, leader ───────────────────── */

const PriceConsole = ({
  model,
  helpers,
  settings,
  priceSize,
  leaderSize,
  pad = 22,
  showRaise = true,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  priceSize: string | number;
  leaderSize: number;
  pad?: number;
  showRaise?: boolean;
}) => {
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : CYAN;
  const controls = useAnimationControls();
  const pulseKey = model.pulse?.key;
  useEffect(() => {
    if (pulseKey === undefined || !settings.motionOn) return;
    controls.start({ opacity: [0.12, 1, 0.3, 1, 0.65, 1], transition: { duration: 0.4, times: [0, 0.12, 0.24, 0.42, 0.62, 1] } });
  }, [pulseKey, settings.motionOn, controls]);
  const down = model.pulse?.direction === "down";
  const laserColour = down ? "#8b9cc8" : neon(colour);

  return (
    <div className="sw-panel sw-console sw-glass" style={{ ...colourVars(colour), padding: pad }}>
      {model.pulse && settings.motionOn && (
        <>
          <motion.div
            key={`b${model.pulse.key}`}
            className="sw-bloom"
            style={{ "--c-rgb": down ? "139, 156, 200" : rgb(neon(colour)) } as Vars}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
          <motion.div
            key={`l${model.pulse.key}`}
            className="sw-laser"
            style={{ top: "54%", "--c": laserColour } as Vars}
            initial={{ x: down ? "230%" : "-110%", opacity: 1 }}
            animate={{ x: down ? "-110%" : "230%", opacity: [1, 1, 0] }}
            transition={{ duration: 0.38, ease: [0.3, 0, 0.2, 1] }}
          />
        </>
      )}
      <div className="relative flex items-center justify-between gap-3" style={{ fontFamily: F_MONO }}>
        <span className="text-[13px] tracking-[0.3em]" style={{ color: CYAN }}>
          {model.currentBid > 0 ? "CURRENT BID" : "OPENING AT"}
        </span>
        {showRaise && model.bidIncrement > 0 && (
          <span className="text-[12px] tracking-[0.2em] text-white/55">
            RAISE <span className="sw-tnum text-white/85">+{helpers.formatPts(model.bidIncrement)}</span>
          </span>
        )}
      </div>
      <motion.div animate={controls} className="relative flex items-baseline gap-3 leading-none" style={{ marginTop: 2 }}>
        <RollingNumber
          value={priceOf(model)}
          motionOn={settings.motionOn}
          className="sw-price sw-tnum font-black"
          style={{ fontFamily: F_HEAD, fontSize: priceSize, letterSpacing: "0.02em", ...neonText(colour, 1) }}
        />
        <span className="font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, fontSize: `calc(${typeof priceSize === "number" ? `${priceSize}px` : priceSize} * 0.26)`, ...neonText(colour, 0.5) }}>
          PTS
        </span>
      </motion.div>
      <div className="relative mt-3 overflow-hidden" style={{ height: leaderSize * 2.5 }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            className="flex h-full items-center gap-3"
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -60, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {leader ? (
              <>
                <img
                  src={helpers.teamLogo(leader)}
                  alt=""
                  className="shrink-0 rounded-full object-cover"
                  style={{ width: leaderSize * 1.6, height: leaderSize * 1.6, boxShadow: `0 0 0 2px ${neon(colour)}, 0 0 16px ${neon(colour)}` }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] tracking-[0.35em] text-white/55" style={{ fontFamily: F_MONO }}>
                    LEADING
                  </div>
                  <div className="sw-padglow truncate font-extrabold uppercase" style={{ fontFamily: F_HEAD, fontSize: leaderSize, letterSpacing: "0.04em", ...neonText(colour, 0.3) }}>
                    {leader.name}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 uppercase text-white/60" style={{ fontFamily: F_MONO, fontSize: Math.max(14, leaderSize * 0.7), letterSpacing: "0.2em" }}>
                Awaiting first bid<span className="sw-blink" style={{ color: CYAN }}>_</span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ── Bid log (arcade high-score table) ────────────────────────────────── */

const BidLog = ({ model, helpers, rows, size = 15, className, style }: { model: StageModel; helpers: StageHelpers; rows: number; size?: number; className?: string; style?: CSSProperties }) => {
  const feed = model.feed.slice(0, rows);
  return (
    <div className={cx("sw-panel flex min-h-0 flex-col p-4", className)} style={style}>
      <div className="mb-3 flex items-baseline justify-between" style={{ fontFamily: F_MONO }}>
        <span className="text-[13px] tracking-[0.35em]" style={{ color: MAG }}>
          BID LOG
        </span>
        <span className="sw-tnum text-[12px] tracking-[0.2em] text-white/50">{model.feed.length} BIDS</span>
      </div>
      {feed.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-6 text-center uppercase text-white/45" style={{ fontFamily: F_MONO, fontSize: size - 1, letterSpacing: "0.2em" }}>
          {model.player ? "No bids yet" : "Stand by"}
          <span className="sw-blink" style={{ color: CYAN }}>
            _
          </span>
        </div>
      ) : (
        <ol className="flex min-h-0 flex-col gap-1 overflow-hidden" style={{ fontFamily: F_MONO, fontSize: size }}>
          <AnimatePresence initial={false}>
            {feed.map((b, i) => {
              const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
              return (
                <motion.li
                  key={b.key}
                  layout="position"
                  initial={{ opacity: 0, x: -26 }}
                  animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 1 - i * 0.09), x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center gap-2 rounded-[3px] px-2 py-[5px]"
                  style={{ background: i === 0 ? `rgba(${rgb(neon(c))},0.16)` : "transparent", boxShadow: i === 0 ? `inset 0 0 0 1px rgba(${rgb(neon(c))},0.7), 0 0 12px rgba(${rgb(neon(c))},0.3)` : "none" }}
                >
                  <span className="w-9 shrink-0 text-white/45">{ordinal(model.feed.length - i).toUpperCase()}</span>
                  <span className="min-w-0 flex-1 truncate uppercase tracking-[0.06em]" style={{ color: lift(neon(c), 0.25) }}>
                    {b.teamName}
                  </span>
                  <span className="sw-tnum shrink-0 font-bold text-white">{helpers.formatPts(b.amount)}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
};

/* ── Team tiles ───────────────────────────────────────────────────────── */

const TeamTile = ({ team, helpers, isHost, onBid, dense }: { team: Team; helpers: StageHelpers; isHost: boolean; onBid?: () => void; dense?: boolean }) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const s = statusOf(st, helpers.formatPts);
  const body = (
    <>
      <div className={cx("flex items-center gap-2.5", dense ? "px-3 pb-2 pt-2.5" : "px-3.5 pb-2.5 pt-3")}>
        <img src={helpers.teamLogo(team)} alt="" className={cx("shrink-0 rounded-full object-cover", dense ? "h-7 w-7" : "h-10 w-10")} style={{ boxShadow: `0 0 0 1.5px ${neon(colour)}` }} />
        <div className="min-w-0 flex-1">
          <div className={cx("truncate font-bold uppercase", dense ? "text-[12px]" : "text-[13px]")} style={{ fontFamily: F_HEAD, letterSpacing: dense ? "0.01em" : "0.05em" }}>
            {team.name}
          </div>
          <div className={cx("sw-mono mt-0.5 flex justify-between gap-2 text-white/70", dense ? "text-[11px]" : "text-[12px]")} style={{ fontFamily: F_MONO }}>
            <span className="truncate">
              <span className="text-white">{helpers.formatPts(team.remainingBudget ?? 0)}</span> PTS
            </span>
            <span className="shrink-0">{st.slotsLeft} SLOTS</span>
          </div>
        </div>
      </div>
      <div className={cx("sw-bar", dense ? "mx-3 mb-2.5" : "mx-3.5 mb-3")}>
        <div className="sw-bar-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
      </div>
      {(isHost || st.leading) && (
        <div
          className={cx("flex items-center justify-between px-3.5 py-1.5 text-[12px] uppercase tracking-[0.18em]", dense && "px-3")}
          style={{
            fontFamily: F_MONO,
            background: st.leading ? `rgba(${rgb(neon(colour))},0.22)` : "rgba(255,255,255,0.04)",
            color: st.leading ? lift(neon(colour), 0.5) : s.warn ? "#ff8fa3" : "rgba(255,255,255,0.8)",
          }}
        >
          <span className="truncate">{isHost ? s.text : "Leading"}</span>
          {isHost && !st.leading && !s.warn && <span style={{ color: CYAN }}>▶</span>}
          {st.leading && <span className="sw-blink">●</span>}
        </div>
      )}
    </>
  );
  const cls = cx("sw-tile", st.leading && "is-lead", isHost && "is-btn", isHost && s.warn && "is-warn");
  return isHost ? (
    <button type="button" className={cls} style={colourVars(colour)} onClick={onBid} title={`${team.name}: ${s.text}`}>
      {body}
    </button>
  ) : (
    <div className={cls} style={colourVars(colour)}>
      {body}
    </div>
  );
};

/* ── Between lots ─────────────────────────────────────────────────────── */

const StandBy = ({ model, big }: { model: StageModel; big?: boolean }) => (
  <motion.div
    key="standby"
    className="flex flex-col items-center justify-center text-center"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.4 }}
  >
    <div className="sw-legible uppercase" style={{ fontFamily: F_MONO, color: CYAN, fontSize: big ? 20 : 15, letterSpacing: "0.45em" }}>
      Please stand by<span className="sw-blink">_</span>
    </div>
    <div className="mt-4 leading-none" style={{ fontFamily: F_NEON, fontSize: big ? 112 : "clamp(44px, 7.5vw, 120px)", ...neonText(MAG, big ? 1.1 : 0.9) }}>
      NEXT PLAYER
    </div>
    <div className="mt-5 max-w-full px-4">
      <Chrome className="uppercase" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: big ? 44 : "clamp(20px, 2.6vw, 40px)", letterSpacing: "0.06em", lineHeight: 1.15 }}>
        {model.tournamentName}
      </Chrome>
    </div>
    {model.notice && (
      <div className="mt-6 max-w-[90%] rounded-[3px] border px-4 py-2 uppercase" style={{ fontFamily: F_MONO, color: SUN, borderColor: `${SUN}88`, fontSize: big ? 20 : 15, letterSpacing: "0.15em", boxShadow: `0 0 16px ${SUN}44` }}>
        {model.notice}
      </div>
    )}
  </motion.div>
);

const PurseTable = ({ model, helpers, size = 18 }: { model: StageModel; helpers: StageHelpers; size?: number }) => {
  const teams = [...model.teams].sort((a, b) => (b.remainingBudget ?? 0) - (a.remainingBudget ?? 0));
  return (
    <div className="sw-panel px-8 py-5" style={{ fontFamily: F_MONO }}>
      <div className="mb-3 flex justify-between text-[14px] tracking-[0.35em]">
        <span style={{ color: MAG }}>PURSE TABLE</span>
        <span className="text-white/50">PTS LEFT · SLOTS</span>
      </div>
      <div className="grid grid-cols-2 gap-x-10 gap-y-1.5" style={{ fontSize: size }}>
        {teams.map((t, i) => {
          const st = helpers.teamStatus(t);
          const c = helpers.teamColour(t);
          return (
            <div key={t._id} className="flex items-center gap-3">
              <span className="w-12 text-white/45">{ordinal(i + 1).toUpperCase()}</span>
              <img src={helpers.teamLogo(t)} alt="" className="h-7 w-7 rounded-full object-cover" style={{ boxShadow: `0 0 0 1.5px ${neon(c)}` }} />
              <span className="min-w-0 flex-1 truncate uppercase" style={{ color: lift(neon(c), 0.3) }}>
                {t.name}
              </span>
              <span className="sw-tnum text-white">{helpers.formatPts(t.remainingBudget ?? 0)}</span>
              <span className="sw-tnum w-10 text-right text-white/55">{st.slotsLeft}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── SOLD / UNSOLD ────────────────────────────────────────────────────── */

const useResultConfetti = (model: StageModel, helpers: StageHelpers, settings: StageSettings, scale = 1, low = false) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = [neon(helpers.teamColour(m.team)), MAG, CYAN, SUN, "#ffffff"];
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(() => fire({ particleCount: Math.round((m.record ? 130 : 90) * scale), spread: low ? 70 : 110, startVelocity: low ? 34 : 52, origin: { x: low ? 0.25 : 0.5, y: low ? 0.86 : 0.58 }, colors, ticks: 240, scalar: 1.05 }), 380),
    );
    if (m.record) {
      timers.push(setTimeout(() => fire({ particleCount: Math.round(70 * scale), angle: 60, spread: 60, startVelocity: low ? 40 : 62, origin: { x: 0, y: low ? 0.98 : 0.85 }, colors, ticks: 260 }), 900));
      timers.push(setTimeout(() => fire({ particleCount: Math.round(70 * scale), angle: 120, spread: 60, startVelocity: low ? 40 : 62, origin: { x: 1, y: low ? 0.98 : 0.85 }, colors, ticks: 260 }), 1050));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

type Fit = "room" | "stage";

const SoldCard = ({ m, helpers, settings, fit }: { m: Extract<NonNullable<StageModel["moment"]>, { kind: "sold" }>; helpers: StageHelpers; settings: StageSettings; fit: Fit }) => {
  const colour = helpers.teamColour(m.team);
  const c = neon(colour);
  const stage = fit === "stage";
  const H = 52; // horizon, % from the top
  const burst = stage ? "1800px" : "max(125vw, 1100px)";
  const namePx = nameSize(m.player.name, stage ? 60 : 52, stage ? 1500 : 1100);
  const priceColour = m.record ? SUN : colour;
  const ease = [0.2, 0.8, 0.2, 1] as const;
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-[60] overflow-hidden"
      style={{ ...colourVars(colour), background: "rgba(6,1,18,0.92)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      <motion.div
        className="absolute inset-0"
        animate={settings.screenShake && settings.motionOn ? { x: [0, -14, 11, -7, 4, 0], y: [0, 6, -4, 2, 0, 0] } : undefined}
        transition={{ duration: 0.42, delay: 0.32 }}
      >
        {/* a title card of its own: starburst, a sun rising on the horizon, the grid below */}
        <div
          className={cx("sw-scene", settings.motionOn && "sw-anim")}
          style={{
            background: `radial-gradient(ellipse 70% 60% at 50% ${H}%, rgba(${rgb(c)},0.42), rgba(${rgb(c)},0) 70%)`,
            "--sw-h": `${H}%`,
            "--sw-sun": stage ? "600px" : "min(44vw, 600px)",
          } as Vars}
        >
          <motion.div className="absolute left-1/2" style={{ top: `${H}%`, width: 0, height: 0 }} initial={{ scale: 0.25, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, delay: 0.3, ease }}>
            <div className="sw-burst sw-burst-spin" style={{ width: burst, height: burst, marginLeft: `calc(${burst} / -2)`, marginTop: `calc(${burst} / -2)` }} />
          </motion.div>
          <motion.div className="sw-sunwrap" initial={{ y: stage ? 320 : "32vh" }} animate={{ y: 0 }} transition={{ duration: 0.85, ease }}>
            <div className={cx("absolute left-0 top-0", m.record && "sw-sunpulse")}>
              <div className="sw-sunglow" />
              <div className="sw-sun" />
            </div>
          </motion.div>
          <div className="sw-floor sw-dimfloor">
            <div className="sw-plane" />
          </div>
          <div className="sw-horizon" />
        </div>
        <motion.div
          className="sw-flare"
          style={{ top: `${H}%`, marginTop: -1 }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1, 1], opacity: [0, 1, 0.7] }}
          transition={{ duration: 0.9, delay: 0.34, times: [0, 0.35, 1] }}
        />

        {/* above the horizon: HIGH SCORE + SOLD */}
        <div className="absolute inset-x-0 flex flex-col items-center px-6 text-center" style={{ bottom: `${100 - H}%` }}>
          {m.record && (
            <motion.div
              className="mb-1 flex flex-col items-center"
              initial={{ y: -40, opacity: 0, scale: 1.3 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.95, duration: 0.45, ease }}
            >
              <div className="leading-none" style={{ fontFamily: F_NEON, fontSize: stage ? 100 : "clamp(40px, 6.4vw, 100px)", ...neonText(CYAN, 1) }}>
                HIGH SCORE
              </div>
              <div className="mt-2 rounded-[3px] px-3 py-1 uppercase" style={{ fontFamily: F_MONO, color: "#1a0333", background: SUN, boxShadow: `0 0 22px ${SUN}`, fontSize: stage ? 20 : 14, letterSpacing: "0.4em" }}>
                <span className="sw-blink">NEW</span> RECORD SALE
              </div>
            </motion.div>
          )}
          <motion.div
            initial={{ scale: 2.6, opacity: 0, rotate: -4 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", damping: 13, stiffness: 210, delay: 0.15 }}
            style={{ marginBottom: stage ? -34 : "calc(clamp(96px, 17vw, 270px) * -0.13)" }}
          >
            <Chrome style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: stage ? 260 : "clamp(96px, 17vw, 270px)", lineHeight: 0.95, letterSpacing: "0.04em", paddingInline: "0.06em", transform: "skewX(-9deg)" }}>
              SOLD
            </Chrome>
          </motion.div>
        </div>

        {/* on the floor: who, to whom, for how much */}
        <div className="absolute inset-x-0 flex flex-col items-center px-6 text-center" style={{ top: `calc(${H}% + ${stage ? "56px" : "clamp(28px, 6vh, 56px)"})` }}>
          <motion.div initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5, duration: 0.4 }} className="max-w-full">
            <div
              className="font-extrabold uppercase text-white"
              style={{ fontFamily: F_HEAD, fontSize: stage ? namePx : `min(${namePx}px, ${(namePx / 1100) * 88}vw)`, letterSpacing: "0.04em", lineHeight: 1.1, textShadow: "0 3px 0 #12032c, 0 0 18px rgba(6,1,18,0.95)", textWrap: "balance" } as CSSProperties}
            >
              {m.player.name}
            </div>
          </motion.div>
          {m.team && (
            <motion.div initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.62, duration: 0.4 }} className="mt-3 flex max-w-full min-w-0 items-center gap-3">
              <span className="sw-legible uppercase text-white/70" style={{ fontFamily: F_MONO, fontSize: stage ? 20 : 15, letterSpacing: "0.3em" }}>
                to
              </span>
              <img src={helpers.teamLogo(m.team)} alt="" className="shrink-0 rounded-full object-cover" style={{ width: stage ? 60 : 44, height: stage ? 60 : 44, boxShadow: `0 0 0 2px ${c}, 0 0 22px ${c}` }} />
              <span className="sw-padglow truncate font-extrabold uppercase" style={{ fontFamily: F_HEAD, fontSize: stage ? 42 : "clamp(20px, 2.6vw, 40px)", letterSpacing: "0.04em", ...neonText(colour, 0.3) }}>
                {m.team.name}
              </span>
            </motion.div>
          )}
          <motion.div
            className="mt-2 flex items-baseline gap-3 leading-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.25, 1, 0.6, 1] }}
            transition={{ delay: 0.78, duration: 0.5, times: [0, 0.15, 0.3, 0.5, 0.7, 1] }}
          >
            <span className="sw-tnum font-black" style={{ fontFamily: F_HEAD, fontSize: stage ? 132 : "clamp(52px, 8vw, 132px)", ...neonText(priceColour, 1.1) }}>
              {helpers.formatPts(m.amount)}
            </span>
            <span className="font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, fontSize: stage ? 36 : "clamp(18px, 2vw, 34px)", ...neonText(priceColour, 0.5) }}>
              PTS
            </span>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
};

const UnsoldCard = ({ m, settings, fit }: { m: Extract<NonNullable<StageModel["moment"]>, { kind: "unsold" }>; settings: StageSettings; fit: Fit }) => {
  const stage = fit === "stage";
  const namePx = nameSize(m.player.name, stage ? 56 : 48, stage ? 1400 : 1000);
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-[60] flex items-center justify-center overflow-hidden"
      style={{ background: "linear-gradient(180deg, rgba(6,4,20,0.9), rgba(10,8,28,0.95))" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      <div className="sw-scan" />
      {settings.motionOn && <motion.div className="sw-track" initial={{ top: "-12%" }} animate={{ top: "105%" }} transition={{ duration: 1.1, ease: "linear" }} style={{ top: 0 }} />}
      <div className="sw-osd left-[4%] top-[6%]" style={{ fontFamily: F_MONO, fontSize: stage ? 34 : "clamp(18px, 2.4vw, 34px)", color: "#d8def0", textShadow: "0 0 6px rgba(160,180,230,0.6)" }}>
        ■ STOP
      </div>
      <div className="sw-osd right-[4%] top-[6%]" style={{ fontFamily: F_MONO, fontSize: stage ? 22 : "clamp(13px, 1.5vw, 22px)", color: "#aab4d0", textShadow: "none" }}>
        LOT CLOSED
      </div>
      <div className="relative flex flex-col items-center px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          <span className="sw-unsold-word font-black" style={{ fontFamily: F_HEAD, fontSize: stage ? 180 : "clamp(64px, 12vw, 180px)", letterSpacing: "0.08em", lineHeight: 1 }}>
            UNSOLD
          </span>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.5 }} className="mt-5 max-w-full">
          <div className="font-extrabold uppercase text-[#e2e6f5]" style={{ fontFamily: F_HEAD, fontSize: namePx, letterSpacing: "0.04em", lineHeight: 1.1, textWrap: "balance" } as CSSProperties}>
            {m.player.name}
          </div>
          <div className="mt-3 uppercase text-[#9aa3c0]" style={{ fontFamily: F_MONO, fontSize: stage ? 20 : 15, letterSpacing: "0.35em" }}>
            Back to the pool
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

const ResultLayer = ({ model, helpers, settings, fit }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; fit: Fit }) => {
  const canvasRef = useResultConfetti(model, helpers, settings);
  const m = model.moment;
  return (
    <>
      <AnimatePresence>
        {m && (m.kind === "sold" ? <SoldCard key={m.key} m={m} helpers={helpers} settings={settings} fit={fit} /> : <UnsoldCard key={m.key} m={m} settings={settings} fit={fit} />)}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[61] h-full w-full" />
    </>
  );
};

/* ── Small header bits ────────────────────────────────────────────────── */

const Countdown = ({ model, size = 13 }: { model: StageModel; size?: number }) => {
  const cd = model.countdown;
  if (!cd) return null;
  const low = cd.secondsLeft <= 10;
  return (
    <span className="sw-chip" style={{ color: low ? MAG : SUN, fontFamily: F_MONO, fontSize: size, letterSpacing: "0.2em" }}>
      TIME <span className={cx("sw-tnum font-bold", low && cd.secondsLeft > 0 && "sw-blink")}>{pad2(cd.secondsLeft)}</span>
    </span>
  );
};

const MetaChips = ({ model, size = 13 }: { model: StageModel; size?: number }) => (
  <div className="flex flex-wrap items-center justify-end gap-2 uppercase" style={{ fontFamily: F_MONO, fontSize: size, letterSpacing: "0.2em" }}>
    {model.lot > 0 && (
      <span className="sw-chip" style={{ color: CYAN }}>
        LOT {pad2(model.lot)}
      </span>
    )}
    {model.category && model.category !== "All" && (
      <span className="sw-chip" style={{ color: MAG }}>
        {model.category}
      </span>
    )}
    {model.viewerCount !== null && (
      <span className="sw-chip text-white/75">
        <span className="sw-blink" style={{ color: "#ff3b6b" }}>
          ●
        </span>
        <span className="sw-tnum">{model.viewerCount}</span> watching
      </span>
    )}
    <Countdown model={model} size={size} />
  </div>
);

const Brand = ({ name, size = 18 }: { name: string; size?: number }) => (
  <div className="flex min-w-0 items-center gap-3">
    <svg width={size * 1.7} height={size * 1.7} viewBox="0 0 40 40" className="shrink-0" aria-hidden>
      <defs>
        <linearGradient id="sw-brand-sun" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff38a" />
          <stop offset="0.5" stopColor="#ff8a3c" />
          <stop offset="1" stopColor="#ff2bd6" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="15" fill="url(#sw-brand-sun)" />
      <rect x="4" y="22" width="32" height="2" fill="#0b0220" />
      <rect x="4" y="27" width="32" height="3" fill="#0b0220" />
      <rect x="4" y="33" width="32" height="4" fill="#0b0220" />
    </svg>
    <Chrome className="sw-chrome-sm truncate uppercase" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: size, letterSpacing: "0.08em", lineHeight: 1.25 }}>
      {name}
    </Chrome>
  </div>
);

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useFonts();
  const p = model.player;
  const record = model.moment?.kind === "sold" && model.moment.record;
  return (
    <div className={cx("th-synthwave fixed inset-0 overflow-hidden", settings.motionOn && "sw-anim")} style={{ background: "#0b0220", fontFamily: F_HEAD }}>
      <Scene motionOn={settings.motionOn} record={record} style={{ "--sw-h": "58%", "--sw-sun": "min(38vw, 620px)" }} />
      <Texture motionOn={settings.motionOn} />

      <div className="sw-scroll absolute inset-0 overflow-y-auto overflow-x-hidden" style={{ paddingBottom: host.dockHeight }}>
        <div className="mx-auto flex min-h-full max-w-[2200px] flex-col gap-4 px-4 pb-16 pt-4 sm:px-6 lg:gap-5 lg:px-8 lg:pt-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Brand name={model.tournamentName} size={18} />
            <MetaChips model={model} />
          </header>

          <main className="relative flex-1">
            <AnimatePresence mode="wait">
              {p ? (
                <motion.div
                  key={model.playerKey ?? "p"}
                  className="grid gap-5 lg:grid-cols-[minmax(260px,clamp(260px,24vw,440px))_minmax(0,1fr)_minmax(240px,clamp(240px,19vw,360px))] lg:items-start"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: -40, transition: { duration: 0.3 } }}
                  transition={{ duration: 0.3 }}
                >
                  <motion.div className="order-2 mx-auto w-full max-w-[300px] lg:order-none lg:max-w-none" initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}>
                    <Cabinet model={model} helpers={helpers} screenStyle={{ aspectRatio: "4 / 5", maxHeight: "max(260px, min(52vh, calc(100vh - 430px)))", width: "100%" }} initialsPx={88} compact />
                  </motion.div>

                  <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-none lg:pt-2">
                    <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.45 }}>
                      <Chips model={model} />
                    </motion.div>
                    <motion.h1
                      className="min-w-0"
                      initial={{ x: 80, opacity: 0, skewX: -20 }}
                      animate={{ x: 0, opacity: 1, skewX: 0 }}
                      transition={{ delay: 0.35, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      <Chrome
                        className="uppercase"
                        style={{
                          fontFamily: F_HEAD,
                          fontWeight: 900,
                          fontSize: `min(${nameSize(p.name, 96, 1000)}px, ${(nameSize(p.name, 96, 1000) / 1000) * 88}vw, ${(nameSize(p.name, 96, 1000) / 96) * 9.5}vh)`,
                          lineHeight: 1.02,
                          letterSpacing: "0.03em",
                          transform: "skewX(-7deg)",
                          paddingInline: "0.08em",
                          textWrap: "balance",
                        } as CSSProperties}
                      >
                        {p.name}
                      </Chrome>
                    </motion.h1>
                    <motion.div className="flex w-fit max-w-full flex-col gap-2 rounded-[4px] px-3 py-2" style={{ background: "rgba(11,2,32,0.72)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55, duration: 0.4 }}>
                      <div className="sw-legible uppercase text-white/75" style={{ fontFamily: F_MONO, fontSize: 14, letterSpacing: "0.2em" }}>
                        Base price <span className="sw-tnum text-white">{helpers.formatPts(model.openingBid)}</span> Pts
                      </div>
                      <Stats model={model} />
                    </motion.div>
                    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                      <PriceConsole model={model} helpers={helpers} settings={settings} priceSize="max(56px, min(190px, 9vw, 15vh))" leaderSize={22} />
                    </motion.div>
                  </div>

                  {settings.bidFeed && (
                    <motion.div className="order-3 lg:order-none" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }}>
                      <BidLog model={model} helpers={helpers} rows={9} />
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <div className="flex min-h-[44vh] items-center justify-center py-8">
                  {!model.moment && <StandBy model={model} />}
                </div>
              )}
            </AnimatePresence>
          </main>

          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 2xl:grid-cols-8">
            {model.teams.map((t) => (
              <TeamTile key={t._id} team={t} helpers={helpers} isHost={host.isHost} onBid={host.isHost ? () => host.bid(String(t._id)) : undefined} dense />
            ))}
          </section>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0" style={{ bottom: host.dockHeight }}>
        <ResultLayer model={model} helpers={helpers} settings={settings} fit="room" />
      </div>
    </div>
  );
};

/* ── 1920×1080 stage, scaled to fit ───────────────────────────────────── */

const fitScale = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));

const Stage1080 = ({ children, transparent, anim }: { children: ReactNode; transparent?: boolean; anim?: boolean }) => {
  const [scale, setScale] = useState(fitScale);
  useEffect(() => {
    const on = () => setScale(fitScale());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div className={cx("th-synthwave fixed inset-0 overflow-hidden", anim && "sw-anim")} style={{ background: transparent ? "transparent" : "#05010e", fontFamily: F_HEAD }}>
      <div className="absolute left-1/2 top-1/2 overflow-hidden" style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: "50% 50%" }}>
        {children}
      </div>
    </div>
  );
};

/* ── Fullscreen ───────────────────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useFonts();
  const p = model.player;
  const record = model.moment?.kind === "sold" && model.moment.record;
  return (
    <Stage1080 anim={settings.motionOn}>
      <Scene motionOn={settings.motionOn} record={record} style={{ "--sw-h": "60%", "--sw-sun": "640px" }} />
      <Texture motionOn={settings.motionOn} />

      <div className="absolute inset-x-[56px] top-[40px] flex items-center justify-between gap-6">
        <Brand name={model.tournamentName} size={24} />
        <MetaChips model={model} size={16} />
      </div>

      <AnimatePresence mode="wait">
        {p ? (
          <motion.div key={model.playerKey ?? "p"} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <motion.div className="absolute left-[56px] top-[124px] w-[470px]" initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
              <Cabinet model={model} helpers={helpers} screenStyle={{ height: 540 }} initialsPx={130} />
            </motion.div>

            <div className="absolute left-[580px] right-[460px] top-[150px] flex flex-col gap-5">
              <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.45 }}>
                <Chips model={model} size={16} />
              </motion.div>
              <motion.div initial={{ x: 100, opacity: 0, skewX: -20 }} animate={{ x: 0, opacity: 1, skewX: 0 }} transition={{ delay: 0.35, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
                <Chrome
                  className="uppercase"
                  style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: nameSize(p.name, 104, 860), lineHeight: 1.02, letterSpacing: "0.03em", transform: "skewX(-7deg)", paddingInline: "0.08em", textWrap: "balance" } as CSSProperties}
                >
                  {p.name}
                </Chrome>
              </motion.div>
              <motion.div className="flex w-fit max-w-full flex-col gap-2 rounded-[4px] px-4 py-2.5" style={{ background: "rgba(11,2,32,0.72)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}>
                <div className="sw-legible uppercase text-white/75" style={{ fontFamily: F_MONO, fontSize: 18, letterSpacing: "0.2em" }}>
                  Base price <span className="sw-tnum text-white">{helpers.formatPts(model.openingBid)}</span> Pts
                </div>
                <Stats model={model} size={18} />
              </motion.div>
            </div>

            <motion.div className="absolute bottom-[236px] left-[580px] right-[460px]" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
              <PriceConsole model={model} helpers={helpers} settings={settings} priceSize={150} leaderSize={28} pad={26} />
            </motion.div>

            {settings.bidFeed && (
              <motion.div className="absolute right-[56px] top-[124px] w-[372px]" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }}>
                <BidLog model={model} helpers={helpers} rows={10} size={18} style={{ maxHeight: 640 }} />
              </motion.div>
            )}

            <motion.div className="absolute bottom-[40px] left-[56px] right-[56px] grid grid-cols-8 gap-3" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45, duration: 0.5 }}>
              {model.teams.map((t) => (
                <TeamTile key={t._id} team={t} helpers={helpers} isHost={false} dense />
              ))}
            </motion.div>
          </motion.div>
        ) : (
          <motion.div key="between" className="absolute inset-0 flex flex-col items-center justify-center gap-10 pt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {!model.moment && (
              <>
                <StandBy model={model} big />
                <div className="w-[1240px]">
                  <PurseTable model={model} helpers={helpers} />
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <ResultLayer model={model} helpers={helpers} settings={settings} fit="stage" />
    </Stage1080>
  );
};

/* ── Stream (transparent, over a camera) ──────────────────────────────── */

const HorizonStrip = ({ motionOn }: { motionOn: boolean }) => (
  <div className="sw-strip absolute inset-x-0 bottom-full h-[78px] overflow-hidden rounded-t-[6px]" aria-hidden>
    <Scene motionOn={motionOn} mountains={false} stars={false} />
  </div>
);

const StreamBug = ({ model }: { model: StageModel }) => (
  <div className="absolute right-[64px] top-[48px]">
  <div className="sw-panel flex items-center gap-4 px-5 py-3">
    <span className="flex items-center gap-2 text-[15px] tracking-[0.3em]" style={{ fontFamily: F_MONO, color: "#ff5c8a" }}>
      <span className="sw-blink">●</span> LIVE
    </span>
    <span className="h-6 w-px bg-white/20" />
    <div className="max-w-[460px]">
      <Brand name={model.tournamentName} size={16} />
    </div>
    {model.lot > 0 && (
      <span className="text-[15px] tracking-[0.2em]" style={{ fontFamily: F_MONO, color: CYAN }}>
        LOT {pad2(model.lot)}
      </span>
    )}
  </div>
  </div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useFonts();
  const p = model.player;
  const m = model.moment;
  const canvasRef = useResultConfetti(model, helpers, settings, 0.6, true);
  const leaderColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : CYAN;

  return (
    <Stage1080 transparent>
      <div className={cx("absolute inset-0", settings.motionOn && "sw-anim")}>
        <StreamBug model={model} />

        {/* recent bids, stacked at the right edge above the lower third */}
        {settings.bidFeed && p && !m && model.feed.length > 0 && (
          <div className="absolute bottom-[300px] right-[80px] flex w-[380px] flex-col gap-1.5" style={{ fontFamily: F_MONO }}>
            <AnimatePresence initial={false}>
              {model.feed.slice(0, 3).map((b, i) => {
                const c = neon(helpers.teamColour({ name: b.teamName, _id: b.teamId }));
                return (
                  <motion.div
                    key={b.key}
                    layout="position"
                    initial={{ x: 60, opacity: 0 }}
                    animate={{ x: 0, opacity: i === 0 ? 1 : 0.75 - i * 0.15 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center gap-3 rounded-[4px] px-4 py-2 text-[18px]"
                    style={{ background: "rgba(11,2,32,0.88)", boxShadow: `inset 0 0 0 1px rgba(${rgb(c)},0.65), 0 0 16px rgba(${rgb(c)},0.3)` }}
                  >
                    <span className="min-w-0 flex-1 truncate uppercase" style={{ color: lift(c, 0.3) }}>
                      {b.teamName}
                    </span>
                    <span className="sw-tnum font-bold text-white">{helpers.formatPts(b.amount)}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        <div className="absolute bottom-[56px] left-[80px] right-[80px]">
          <AnimatePresence mode="wait">
            {m && m.kind === "sold" ? (
              <motion.div key={`s${m.key}`} className="relative" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>
                {m.record && (
                  <motion.div
                    className="absolute bottom-[calc(100%+76px)] left-0 flex items-end gap-5"
                    initial={{ y: -30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.8, duration: 0.45 }}
                  >
                    <span className="leading-none" style={{ fontFamily: F_NEON, fontSize: 76, ...neonText(CYAN, 1) }}>
                      HIGH SCORE
                    </span>
                    <span className="mb-2 rounded-[3px] px-3 py-1 text-[18px] tracking-[0.35em]" style={{ fontFamily: F_MONO, color: "#1a0333", background: SUN, boxShadow: `0 0 20px ${SUN}` }}>
                      <span className="sw-blink">NEW</span> RECORD SALE
                    </span>
                  </motion.div>
                )}
                <HorizonStrip motionOn={settings.motionOn} />
                <div className="sw-panel flex h-[176px] items-center gap-8 overflow-hidden px-8" style={colourVars(helpers.teamColour(m.team))}>
                  <div className="relative flex h-full w-[360px] shrink-0 items-center justify-center">
                    <motion.div className="absolute left-1/2 top-1/2" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5, delay: 0.1 }}>
                      <div className="sw-burst sw-burst-spin" style={{ width: 560, height: 560, marginLeft: -280, marginTop: -280 }} />
                    </motion.div>
                    <motion.div initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", damping: 13, stiffness: 220, delay: 0.12 }} style={{ transform: "skewX(-9deg)" }}>
                      <Chrome style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 92, lineHeight: 1, letterSpacing: "0.04em", paddingInline: "0.06em" }}>SOLD</Chrome>
                    </motion.div>
                  </div>
                  <motion.div className="min-w-0 flex-1" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.4 }}>
                    <div className="truncate font-extrabold uppercase text-white" style={{ fontFamily: F_HEAD, fontSize: nameSize(m.player.name, 50, 760), letterSpacing: "0.04em", lineHeight: 1.15 }}>
                      {m.player.name}
                    </div>
                    {m.team && (
                      <div className="mt-2 flex min-w-0 items-center gap-3">
                        <span className="text-[16px] tracking-[0.3em] text-white/60" style={{ fontFamily: F_MONO }}>
                          TO
                        </span>
                        <img src={helpers.teamLogo(m.team)} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px ${neon(helpers.teamColour(m.team))}` }} />
                        <span className="sw-padglow truncate text-[30px] font-extrabold uppercase" style={{ fontFamily: F_HEAD, letterSpacing: "0.04em", ...neonText(helpers.teamColour(m.team), 0.3) }}>
                          {m.team.name}
                        </span>
                      </div>
                    )}
                  </motion.div>
                  <motion.div className="flex shrink-0 items-baseline gap-2 leading-none" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.25, 1, 0.6, 1] }} transition={{ delay: 0.55, duration: 0.5 }}>
                    <span className="sw-tnum font-black" style={{ fontFamily: F_HEAD, fontSize: 96, ...neonText(m.record ? SUN : helpers.teamColour(m.team), 1) }}>
                      {helpers.formatPts(m.amount)}
                    </span>
                    <span className="text-[28px] font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, ...neonText(m.record ? SUN : helpers.teamColour(m.team), 0.5) }}>
                      PTS
                    </span>
                  </motion.div>
                </div>
              </motion.div>
            ) : m && m.kind === "unsold" ? (
              <motion.div key={`u${m.key}`} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                <div className="relative flex h-[132px] items-center gap-8 overflow-hidden rounded-[6px] border border-white/15 px-8" style={{ background: "rgba(10,8,28,0.92)" }}>
                  <div className="sw-scan" />
                  <span className="relative text-[26px] tracking-[0.2em] text-[#d8def0]" style={{ fontFamily: F_MONO }}>
                    ■ STOP
                  </span>
                  <span className="sw-unsold-word relative text-[76px] font-black leading-none tracking-[0.08em]" style={{ fontFamily: F_HEAD }}>
                    UNSOLD
                  </span>
                  <div className="relative min-w-0 flex-1 text-right">
                    <div className="truncate text-[38px] font-extrabold uppercase text-[#e2e6f5]" style={{ fontFamily: F_HEAD, letterSpacing: "0.04em" }}>
                      {m.player.name}
                    </div>
                    <div className="text-[16px] uppercase tracking-[0.35em] text-[#9aa3c0]" style={{ fontFamily: F_MONO }}>
                      Back to the pool
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : p ? (
              <motion.div key={model.playerKey ?? "p"} className="relative" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
                <HorizonStrip motionOn={settings.motionOn} />
                <div className="sw-panel flex h-[176px] items-center gap-7 pl-[208px] pr-7">
                  <motion.div
                    className="absolute bottom-[14px] left-[22px] h-[200px] w-[166px] overflow-hidden rounded-[14px] border-2"
                    style={{ borderColor: "rgba(255,43,214,0.7)", boxShadow: "0 0 24px rgba(255,43,214,0.45)", background: "#12052a", transformOrigin: "50% 50%" }}
                    initial={{ scaleY: 0.02, opacity: 0 }}
                    animate={{ scaleY: [0.02, 0.02, 1], opacity: [0, 1, 1] }}
                    transition={{ duration: 0.65, times: [0, 0.35, 1], delay: 0.15 }}
                  >
                    <ScreenArt player={p} helpers={helpers} initialsPx={56} />
                    <div className="sw-screen-tint" />
                    <div className="sw-screen-fx" />
                  </motion.div>
                  <motion.div className="min-w-0 flex-1" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.45 }}>
                    <Chips model={model} size={14} />
                    <div className="mt-2">
                      <Chrome className="sw-chrome-sm max-w-full truncate uppercase" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: nameSize(p.name, 58, 820), letterSpacing: "0.03em", lineHeight: 1.12, transform: "skewX(-7deg)", paddingInline: "0.06em" }}>
                        {p.name}
                      </Chrome>
                    </div>
                    <div className="mt-1 flex items-center gap-4 text-[15px] uppercase tracking-[0.2em] text-white/65" style={{ fontFamily: F_MONO }}>
                      <span>
                        Base <span className="sw-tnum text-white">{helpers.formatPts(model.openingBid)}</span> Pts
                      </span>
                      <Countdown model={model} size={14} />
                    </div>
                  </motion.div>
                  <div className="w-[560px] shrink-0">
                    <StreamPrice model={model} helpers={helpers} settings={settings} colour={leaderColour} />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="between" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.4 }} className="relative mx-auto w-[1000px]">
                <HorizonStrip motionOn={settings.motionOn} />
                <div className="sw-panel flex h-[110px] items-center justify-between gap-6 px-8">
                  <div className="leading-none" style={{ fontFamily: F_NEON, fontSize: 48, ...neonText(MAG, 0.8) }}>
                    NEXT PLAYER
                  </div>
                  <div className="text-right uppercase" style={{ fontFamily: F_MONO }}>
                    <div className="text-[16px] tracking-[0.35em]" style={{ color: model.notice ? SUN : CYAN }}>
                      {model.notice ?? (
                        <>
                          Please stand by<span className="sw-blink">_</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
    </Stage1080>
  );
};

/** The lower third's price block: lighter than the room console, same tube flicker and laser. */
const StreamPrice = ({ model, helpers, settings, colour }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; colour: string }) => {
  const controls = useAnimationControls();
  const pulseKey = model.pulse?.key;
  useEffect(() => {
    if (pulseKey === undefined || !settings.motionOn) return;
    controls.start({ opacity: [0.12, 1, 0.3, 1, 0.65, 1], transition: { duration: 0.4, times: [0, 0.12, 0.24, 0.42, 0.62, 1] } });
  }, [pulseKey, settings.motionOn, controls]);
  const leader = model.leadingTeam;
  const down = model.pulse?.direction === "down";
  return (
    <div className="sw-console relative flex flex-col justify-center border-l border-white/10 py-2 pl-7" style={colourVars(colour)}>
      {model.pulse && settings.motionOn && (
        <motion.div
          key={`l${model.pulse.key}`}
          className="sw-laser"
          style={{ top: "58%", "--c": down ? "#8b9cc8" : neon(colour) } as Vars}
          initial={{ x: down ? "230%" : "-110%" }}
          animate={{ x: down ? "-110%" : "230%", opacity: [1, 1, 0] }}
          transition={{ duration: 0.38 }}
        />
      )}
      <div className="flex items-center justify-between text-[14px] tracking-[0.3em]" style={{ fontFamily: F_MONO }}>
        <span style={{ color: CYAN }}>{model.currentBid > 0 ? "CURRENT BID" : "OPENING AT"}</span>
      </div>
      <motion.div animate={controls} className="flex items-baseline gap-2 leading-none">
        <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="sw-price sw-tnum font-black" style={{ fontFamily: F_HEAD, fontSize: 88, ...neonText(colour, 0.9) }} />
        <span className="text-[24px] font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, ...neonText(colour, 0.5) }}>
          PTS
        </span>
      </motion.div>
      <div className="relative mt-1 h-[34px] overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={leader?._id ?? "none"} className="flex h-full items-center gap-2.5" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.25 }}>
            {leader ? (
              <>
                <img src={helpers.teamLogo(leader)} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px ${neon(colour)}` }} />
                <span className="sw-padglow truncate text-[22px] font-extrabold uppercase" style={{ fontFamily: F_HEAD, letterSpacing: "0.04em", ...neonText(colour, 0.3) }}>
                  {leader.name}
                </span>
              </>
            ) : (
              <span className="text-[15px] uppercase tracking-[0.25em] text-white/55" style={{ fontFamily: F_MONO }}>
                Awaiting first bid<span className="sw-blink">_</span>
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const theme = { Room, Fullscreen, Stream } satisfies ThemeModule;
export default theme;
