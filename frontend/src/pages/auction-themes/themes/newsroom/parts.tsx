import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb, useGoogleFonts } from "../../kit";
import "./newsroom.css";

/* ── Basics ───────────────────────────────────────────────────────────── */

export const RED = "#e11d48";
export const COND = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Impact, sans-serif';
export const BODY = '"Barlow", "Helvetica Neue", Arial, sans-serif';

export const useNewsFonts = () =>
  useGoogleFonts(["Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;0,900;1,700;1,800;1,900", "Barlow:wght@500;600;700"]);

export interface Ctx {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
}

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);
export const EASE = [0.7, 0, 0.2, 1] as const;
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Dark or light ink for text sitting on a team colour. */
export const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => parseInt(n, 10) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return l > 0.42 ? "#111318" : "#ffffff";
};

/** Shrink a one-line headline so long names still fit: `base` em at up to `max` characters. */
export const fitEm = (text: string, base: number, max: number) => base * Math.min(1, max / Math.max(1, text.length));

const playerTags = (p: Player) => [p.skill, p.playerCategory ? `Cat. ${p.playerCategory}` : null].filter(Boolean) as string[];

/** A 1920×1080 stage scaled to fit the window, pixel-stable for OBS. */
export const useStageScale = () => {
  const calc = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
};

export const Stage = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => {
  const s = useStageScale();
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 1920,
        height: 1080,
        fontSize: 20,
        transform: `translate(-50%, -50%) scale(${s})`,
        transformOrigin: "50% 50%",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ── The story: what the lower third says right now ───────────────────── */

export interface Story {
  key: string;
  tab: string;
  tone: "red" | "dark" | "grey";
  headline: string;
  sub: string[];
}

export const storyOf = ({ model, helpers }: Ctx): Story => {
  const p = model.player;
  const fmt = helpers.formatPts;
  if (!p) {
    const spent = model.teams.reduce((s, t) => s + (t.totalSpent ?? 0), 0);
    return {
      key: `between-${model.notice ?? ""}`,
      tab: "Coming up",
      tone: "dark",
      headline: model.notice ?? "Next player on the block shortly",
      sub: [model.tournamentName, `${model.teams.length} teams in the room`, spent > 0 ? `${fmt(spent)} Pts spent so far` : "Stay with us"].filter(Boolean),
    };
  }
  const leader = model.leadingTeam;
  const tags = playerTags(p);
  if (!leader || model.currentBid <= 0) {
    return {
      key: `idle-${model.playerKey}`,
      tab: "Live auction",
      tone: "red",
      headline: `${p.name} goes under the hammer`,
      sub: [...tags, `Base price ${fmt(model.openingBid)} Pts`, `Bids rise by ${fmt(model.bidIncrement)}`],
    };
  }
  return {
    key: `bid-${model.playerKey}-${model.pulse?.key ?? 0}`,
    tab: "Live auction",
    tone: "red",
    headline: `${leader.name} lead for ${p.name}`,
    sub: [`Next bid ${fmt(model.currentBid + model.bidIncrement)} Pts`, `${model.feed.length} ${model.feed.length === 1 ? "bid" : "bids"} on this lot`, ...tags],
  };
};

/* ── Clock + live bug ─────────────────────────────────────────────────── */

export const Clock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(id);
  }, []);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return (
    <span className="nr-tnum">
      {hh}
      <span className="nr-colon">:</span>
      {mm}
    </span>
  );
};

/** The channel bug: logo · desk + tournament · LIVE · clock. Sized in em. */
export const LiveBug = ({ tournament, compact = false }: { tournament: string; compact?: boolean }) => (
  <div className="flex h-[3em] max-w-full items-stretch shadow-[0_0.6em_1.4em_-0.6em_rgba(0,0,0,0.7)]">
    <div className="nr-logo w-[3.4em] shrink-0 text-[1em]">
      <span className="text-[1.25em]">CB</span>
      <b className="text-[0.95em]">24</b>
    </div>
    {!compact && (
      <div className="nr-cond flex min-w-0 flex-col justify-center bg-[var(--nr-paper)] px-[0.8em] text-[var(--nr-ink)]">
        <div className="text-[1.05em] font-extrabold uppercase leading-none tracking-[0.02em]">Auction desk</div>
        <div className="mt-[0.18em] max-w-[18em] truncate text-[0.78em] font-semibold uppercase leading-none tracking-[0.06em] text-[#5b606b]">{tournament}</div>
      </div>
    )}
    <div className="nr-cond flex shrink-0 items-center gap-[0.45em] bg-[var(--nr-red)] px-[0.8em] text-[1.15em] font-extrabold uppercase italic tracking-[0.06em] text-white">
      <span className="nr-dot" />
      Live
    </div>
    <div className="nr-cond flex shrink-0 items-center bg-[var(--nr-ink)] px-[0.75em] text-[1.25em] font-bold text-white">
      <Clock />
    </div>
  </div>
);

/* ── Studio background ────────────────────────────────────────────────── */

const PANELS: [number, number, number, number, boolean][] = [
  // left%, top%, w%, h%, red
  [3, 8, 14, 18, false],
  [18, 4, 9, 12, true],
  [70, 6, 12, 16, false],
  [83, 22, 14, 20, true],
  [6, 52, 10, 16, true],
  [78, 58, 18, 14, false],
];

export const Studio = ({ fixed = false }: { fixed?: boolean }) => (
  <div className={`${fixed ? "fixed" : "absolute"} nr-studio pointer-events-none inset-0 overflow-hidden`} aria-hidden>
    <div className="nr-wall absolute inset-0" />
    {PANELS.map(([l, t, w, h, red], i) => (
      <div key={i} className={`nr-panel ${red ? "nr-panel--red" : ""}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} />
    ))}
    {/* the globe every news set has, built from ellipses */}
    <svg className="absolute right-[-8%] top-[-14%] h-[95%] opacity-[0.11]" viewBox="0 0 400 400" fill="none" stroke="#fff" strokeWidth="1.2">
      <circle cx="200" cy="200" r="150" />
      <ellipse cx="200" cy="200" rx="60" ry="150" />
      <ellipse cx="200" cy="200" rx="110" ry="150" />
      <line x1="50" y1="200" x2="350" y2="200" />
      <ellipse cx="200" cy="200" rx="150" ry="55" />
      <ellipse cx="200" cy="200" rx="150" ry="105" />
      <g className="nr-ring">
        <circle cx="200" cy="200" r="185" strokeDasharray="2 10" />
        <circle cx="200" cy="200" r="196" strokeOpacity="0.5" />
      </g>
    </svg>
    <div className="nr-sweep" />
    <div className="nr-scan absolute inset-0 opacity-40" />
    <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/70 to-transparent" />
  </div>
);

/* ── Monitor: the player on screen ────────────────────────────────────── */

export const Monitor = ({ model, helpers, settings, className = "" }: Ctx & { className?: string }) => {
  const p = model.player;
  return (
    <div className={`nr-monitor ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {p ? (
          <motion.div key={model.playerKey ?? p.name} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.25 } }}>
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.18, ease: EASE_OUT }}
            >
              <PlayerPhoto
                player={p}
                src={helpers.photoUrl(p)}
                masked={helpers.masked(p)}
                initialsClassName="nr-initials !opacity-100 text-[9em]"
              />
            </motion.div>
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_45%,rgba(8,4,6,0.85)_100%)]" />
            <div className="nr-scan absolute inset-0 opacity-30" />
            {/* reveal: a red panel crosses the screen */}
            {settings.motionOn && (
              <motion.div
                className="absolute inset-0 z-[5] bg-[var(--nr-red)]"
                initial={{ x: "-101%" }}
                animate={{ x: ["-101%", "0%", "0%", "101%"] }}
                transition={{ duration: 0.75, times: [0, 0.4, 0.5, 1], ease: EASE }}
              />
            )}
            {/* tags */}
            <div className="absolute left-[1.6em] top-[1.6em] z-[4] flex flex-col items-start gap-[0.35em]">
              <span className="nr-tab nr-tab--red h-[1.9em] text-[0.95em]">On the block</span>
              {(model.serial !== null || model.lot > 0) && (
                <span className="nr-tab nr-tab--paper nr-tnum h-[1.6em] text-[0.8em]">
                  {model.serial !== null ? `Serial #${model.serial}` : `Lot ${model.lot}`}
                </span>
              )}
            </div>
            {/* name strap */}
            <motion.div
              className="absolute inset-x-[1.6em] bottom-[1.6em] z-[4]"
              initial={settings.motionOn ? { x: "-8%", opacity: 0 } : false}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.55, ease: EASE_OUT }}
            >
              <div className="nr-cond inline-flex max-w-full bg-[var(--nr-red)] px-[0.6em] py-[0.25em] text-[0.85em] font-bold uppercase tracking-[0.12em] text-white">
                <span className="truncate">{playerTags(p).join("  ·  ") || "Player"}</span>
              </div>
              <div
                className="nr-cond bg-[rgba(17,19,24,0.92)] px-[0.45em] pb-[0.08em] pt-[0.12em] font-extrabold uppercase leading-[0.98] text-white"
                style={{ fontSize: `${fitEm(p.name, 3.1, 16)}em` }}
              >
                <span className="line-clamp-2 break-words">{p.name}</span>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="ident"
            className="absolute inset-0 flex flex-col items-center justify-center text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(225,29,72,0.10)_0_1.2em,rgba(225,29,72,0.02)_1.2em_2.4em)]" />
            <div className="nr-logo relative h-[3.2em] w-[7em] text-[1.6em]">
              <span className="text-[1.35em]">CB</span>
              <b className="text-[1em]">24</b>
            </div>
            <div className="nr-cond relative mt-[0.8em] text-[1.6em] font-extrabold uppercase tracking-[0.08em]">Auction desk</div>
            <div className="nr-cond relative mt-[0.3em] text-[1em] font-semibold uppercase tracking-[0.3em] text-white/55">Stay with us</div>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="nr-bracket tl" />
      <span className="nr-bracket tr" />
      <span className="nr-bracket bl" />
      <span className="nr-bracket br" />
    </div>
  );
};

/* ── Price desk: the headline figure ──────────────────────────────────── */

export const PriceDesk = ({ model, helpers, settings, figureEm = 10 }: Ctx & { figureEm?: number }) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const hasBid = model.currentBid > 0 && !!leader;
  const controls = useAnimationControls();
  useEffect(() => {
    if (!model.pulse || !settings.motionOn) return;
    controls.start({ scale: [1.07, 1], x: [model.pulse.direction === "up" ? -6 : 6, 0], transition: { duration: 0.34, ease: EASE_OUT } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const cd = model.countdown;
  return (
    <div className="relative">
      <div className="flex items-end justify-between gap-[1em]">
        <span className={`nr-tab ${hasBid ? "nr-tab--red" : "nr-tab--dark"} h-[2em] text-[1.05em]`}>{hasBid ? "Current bid" : "Opening at"}</span>
        <span className="nr-cond nr-tnum flex items-center gap-[0.9em] pb-[0.2em] text-[0.95em] font-semibold uppercase tracking-[0.14em] text-white/55">
          {hasBid && model.openingBid > 0 && model.currentBid > model.openingBid && (
            <span className="flex items-center gap-[0.4em] bg-white/[0.08] px-[0.6em] py-[0.2em] font-bold text-white">
              <svg viewBox="0 0 10 8" className="h-[0.6em] w-[0.75em]" aria-hidden>
                <path d="M5 0 10 8H0z" fill={RED} />
              </svg>
              {Math.round(((model.currentBid - model.openingBid) / model.openingBid) * 100)}% on base
            </span>
          )}
          <span>{hasBid ? `${model.feed.length} ${model.feed.length === 1 ? "bid" : "bids"}` : "Base price"}</span>
        </span>
      </div>
      <div className="relative mt-[0.4em] overflow-hidden border-t-[0.2em] border-[var(--nr-red)] bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.015))] px-[0.5em]">
        {model.pulse && settings.motionOn && (
          <motion.div
            key={model.pulse.key}
            className="pointer-events-none absolute inset-0"
            style={{ background: model.pulse.direction === "up" ? `linear-gradient(90deg, rgba(${rgb(colour)},0.65), rgba(${rgb(colour)},0.1))` : "rgba(140,146,156,0.4)" }}
            initial={{ opacity: 1, x: "-30%" }}
            animate={{ opacity: 0, x: "0%" }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        )}
        <motion.div animate={controls} className="relative flex items-baseline gap-[0.25em] origin-left">
          <RollingNumber
            value={priceOf(model)}
            motionOn={settings.motionOn}
            className="nr-cond nr-tnum font-black leading-[0.92] tracking-[-0.02em] text-white"
            style={{ fontSize: `${figureEm}em` }}
          />
          <span className="nr-cond font-extrabold uppercase text-[var(--nr-red)]" style={{ fontSize: `${figureEm * 0.24}em` }}>
            Pts
          </span>
        </motion.div>
      </div>
      {/* leader strip */}
      <div className="relative h-[3.2em] overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            className="absolute inset-0 flex items-stretch"
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            {leader ? (
              <>
                <div className="flex w-[3.2em] shrink-0 items-center justify-center" style={{ background: colour }}>
                  <img src={helpers.teamLogo(leader)} alt="" className="h-[2.2em] w-[2.2em] rounded-full bg-white/90 object-cover" />
                </div>
                <div className="nr-cond flex min-w-0 flex-1 items-center bg-[var(--nr-paper)] px-[0.7em] text-[1.6em] font-extrabold uppercase text-[var(--nr-ink)]">
                  <span className="truncate">{leader.name}</span>
                </div>
                <div className="nr-cond flex shrink-0 items-center bg-[var(--nr-ink)] px-[0.8em] text-[1em] font-bold uppercase tracking-[0.14em] text-white">Leading</div>
              </>
            ) : (
              <div className="nr-cond flex flex-1 items-center border border-white/15 px-[0.8em] text-[1.3em] font-bold uppercase tracking-[0.1em] text-white/55">
                Awaiting first bid
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="nr-cond nr-tnum mt-[0.7em] flex flex-wrap items-center gap-x-[1.4em] gap-y-[0.3em] text-[1.05em] font-semibold uppercase tracking-[0.08em] text-white/70">
        <span>
          Next bid <b className="font-extrabold text-white">{helpers.formatPts(hasBid ? model.currentBid + model.bidIncrement : model.openingBid)}</b>
        </span>
        <span>
          Raise <b className="font-extrabold text-white">+{helpers.formatPts(model.bidIncrement)}</b>
        </span>
        {model.category && model.category !== "All" && <span>{model.category}</span>}
      </div>
      {cd && (
        <div className="mt-[0.8em] flex items-center gap-[0.8em]">
          <span className={`nr-cond nr-tnum w-[4.6em] shrink-0 text-[1.05em] font-extrabold uppercase ${cd.secondsLeft <= 5 ? "text-[var(--nr-red)]" : "text-white"}`}>
            {cd.secondsLeft}s left
          </span>
          <div className="relative h-[0.35em] flex-1 overflow-hidden bg-white/10">
            <div
              className="absolute inset-0 origin-left bg-[var(--nr-red)] transition-transform duration-1000 ease-linear"
              style={{ transform: `scaleX(${cd.total > 0 ? Math.max(0, Math.min(1, cd.secondsLeft / cd.total)) : 0})` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Bid wire: the feed as a wire service ─────────────────────────────── */

export const BidWire = ({ model, helpers, rows = 5 }: Ctx & { rows?: number }) => {
  const feed = model.feed.slice(0, rows);
  return (
    <div>
      <div className="flex items-center gap-[0.6em]">
        <span className="nr-cond text-[0.95em] font-extrabold uppercase tracking-[0.18em] text-white">Bid wire</span>
        <span className="h-px flex-1 bg-white/15" />
      </div>
      {feed.length === 0 ? (
        <div className="nr-cond mt-[0.6em] text-[1em] font-semibold uppercase tracking-[0.1em] text-white/40">No bids on this lot yet</div>
      ) : (
        <ul className="mt-[0.5em] space-y-[0.25em]">
          <AnimatePresence initial={false}>
            {feed.map((b, i) => {
              const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
              return (
                <motion.li
                  key={b.key}
                  layout="position"
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.14), x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className={`nr-cond flex h-[2em] items-center gap-[0.6em] pr-[0.6em] text-[1.1em] font-bold uppercase ${i === 0 ? "bg-white/[0.08]" : ""}`}
                >
                  <span className="h-full w-[0.3em] shrink-0" style={{ background: c }} />
                  <span className="nr-tnum w-[2.2em] shrink-0 text-[0.8em] text-white/45">#{model.feed.length - i}</span>
                  <span className="min-w-0 flex-1 truncate">{b.teamName}</span>
                  <span className="nr-tnum font-extrabold">{helpers.formatPts(b.amount)}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
};

/* ── Lower third ──────────────────────────────────────────────────────── */

export const LowerThird = ({
  model,
  helpers,
  settings,
  photo = false,
  priceBox = true,
  headEm = 3,
  maxChars = 38,
}: Ctx & { photo?: boolean; priceBox?: boolean; headEm?: number; maxChars?: number }) => {
  const story = storyOf({ model, helpers, settings });
  const p = model.player;
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const hasBid = model.currentBid > 0 && !!leader;
  const wipeKey = `${model.playerKey ?? "none"}-${model.pulse?.key ?? 0}`;
  const tabClass = story.tone === "red" ? "nr-tab--red" : story.tone === "grey" ? "nr-tab--grey" : "nr-tab--dark";
  return (
    <div className="flex items-end gap-[0.9em]">
      {photo && p && (
        <motion.div
          key={model.playerKey}
          className="nr-monitor relative h-[9.8em] w-[8.4em] shrink-0"
          initial={settings.motionOn ? { opacity: 0, x: -30 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        >
          <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="nr-initials !opacity-100 text-[3.6em]" />
          <div className="absolute inset-x-0 bottom-0 h-[0.3em] bg-[var(--nr-red)]" />
        </motion.div>
      )}
      <div className="min-w-0 flex-1">
        {/* tab row */}
        <div className="flex items-end gap-[0.4em]">
          <span className={`nr-tab ${tabClass} relative h-[2em] overflow-hidden text-[1.2em]`}>
            {story.tone === "red" && <span className="nr-dot !h-[0.45em] !w-[0.45em]" />}
            {story.tab}
            {hasBid && model.pulse && (
              <span key={model.pulse.key} className={`nr-justin ${model.pulse.direction === "down" ? "nr-justin--down" : ""}`}>
                {model.pulse.direction === "down" ? "Correction" : "Just in"}
              </span>
            )}
          </span>
          {p && (
            <span className="nr-tab nr-tab--dark nr-tnum h-[1.7em] text-[0.95em] font-bold not-italic tracking-[0.1em] text-white/80">
              {model.lot > 0 ? `Lot ${model.lot}` : "Lot"}
              {model.serial !== null ? ` · #${model.serial}` : ""}
            </span>
          )}
        </div>
        {/* headline + price box */}
        <div className="flex items-stretch">
          <div className="nr-headbar flex min-h-[2.1em] min-w-0 flex-1 items-center px-[0.42em] pt-[0.14em]" style={{ fontSize: `${fitEm(story.headline, headEm, maxChars)}em` }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={story.key}
                className="block min-w-0 truncate"
                initial={{ opacity: 0, y: "35%" }}
                animate={{ opacity: 1, y: "0%" }}
                exit={{ opacity: 0, y: "-35%" }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                {story.headline}
              </motion.span>
            </AnimatePresence>
            {settings.motionOn && <span key={wipeKey} className="nr-wipe" />}
          </div>
          {priceBox && p && (
            <div className="relative flex w-[15em] shrink-0 flex-col justify-center overflow-hidden bg-[var(--nr-red)] px-[0.9em] pt-[0.3em] text-white">
              <span className="nr-cond text-[0.8em] font-bold uppercase leading-none tracking-[0.16em] text-white/80">{hasBid ? "Current bid" : "Opening at"}</span>
              <span className="flex items-baseline gap-[0.2em]">
                <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="nr-cond nr-tnum text-[3.4em] font-black leading-[0.95]" />
                <span className="nr-cond text-[1.2em] font-extrabold uppercase">Pts</span>
              </span>
              {model.pulse && settings.motionOn && hasBid && (
                <motion.span
                  key={model.pulse.key}
                  className="pointer-events-none absolute inset-0 bg-white"
                  initial={{ opacity: 0.7 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                />
              )}
            </div>
          )}
          {!priceBox && (
            <div className="nr-logo w-[4.2em] shrink-0 flex-col text-[1em]">
              <span className="text-[1.6em]">CB</span>
              <b className="text-[1.05em]">24</b>
            </div>
          )}
        </div>
        {/* subline + leader */}
        <div className="flex items-stretch">
          <div className="nr-subbar flex h-[2.1em] min-w-0 flex-1 items-center gap-[0.7em] px-[0.7em] text-[1.15em]">
            <span className="min-w-0 truncate">{story.sub.join("   ·   ")}</span>
          </div>
          {priceBox && p && (
            <div className="relative flex w-[15em] shrink-0 items-center overflow-hidden" style={{ background: hasBid ? colour : "#2a2e36" }}>
              <AnimatePresence initial={false}>
                <motion.div
                  key={leader?._id ?? "none"}
                  className="nr-cond absolute inset-0 flex items-center gap-[0.5em] px-[0.8em] text-[1.15em] font-extrabold uppercase"
                  style={{ color: hasBid ? inkOn(colour) : "rgba(255,255,255,0.6)" }}
                  initial={{ y: "100%" }}
                  animate={{ y: "0%" }}
                  exit={{ y: "-100%" }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  {hasBid && leader ? (
                    <>
                      <img src={helpers.teamLogo(leader)} alt="" className="h-[1.5em] w-[1.5em] shrink-0 rounded-full bg-white object-cover" />
                      <span className="truncate">{leader.name}</span>
                    </>
                  ) : (
                    <span className="truncate tracking-[0.1em]">Awaiting first bid</span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Ticker ───────────────────────────────────────────────────────────── */

export const Ticker = ({ model, helpers, settings, label = "Auction wire" }: Ctx & { label?: string }) => {
  // Built only from things that change between lots (purses, slots), so the
  // loop does not jump on every bid. The latest bid sits in its own slot.
  const purseLine = model.teams.map((t) => `${t.name}  ${helpers.formatPts(t.remainingBudget ?? 0)} Pts left · ${helpers.teamStatus(t).slotsLeft} slots`).join("|");
  const items = useMemo(() => {
    const list = purseLine ? purseLine.split("|") : [];
    list.unshift(`${model.tournamentName} auction live`);
    if (model.viewerCount !== null) list.push(`${model.viewerCount} watching now`);
    return list;
  }, [purseLine, model.tournamentName, model.viewerCount]);
  const dur = Math.max(30, items.join(" ").length / 5.5);
  const latest = model.feed[0];
  const lc = latest ? helpers.teamColour({ name: latest.teamName, _id: latest.teamId }) : RED;
  const run = (
    <div className="flex items-center pr-[1.1em]">
      {items.map((it, i) => (
        <span key={i} className="flex items-center">
          {it}
          <span className="nr-tick-sep" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="nr-ticker h-full">
      <div className="flex shrink-0 items-center bg-[var(--nr-red)] px-[0.9em] text-[1.05em] font-extrabold italic tracking-[0.08em] text-white">{label}</div>
      {latest && settings.bidFeed && (
        <div className="relative flex shrink-0 items-center overflow-hidden bg-[var(--nr-ink)] text-white">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={latest.key}
              className="flex items-center gap-[0.5em] px-[0.9em]"
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <span className="h-[0.9em] w-[0.3em]" style={{ background: lc }} />
              <span className="text-[0.85em] tracking-[0.12em] text-white/60">Latest</span>
              <span className="max-w-[12em] truncate">{latest.teamName}</span>
              <span className="nr-tnum font-black">{helpers.formatPts(latest.amount)}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className="nr-ticker-track h-full items-center" style={{ ["--nr-ticker-dur" as string]: `${dur}s` } as CSSProperties}>
          {run}
          {run}
        </div>
      </div>
    </div>
  );
};

/* ── Team purses ──────────────────────────────────────────────────────── */

export const PurseRow = ({ team, helpers, leading, aside }: { team: Team; helpers: StageHelpers; leading: boolean; aside?: ReactNode }) => {
  const st = helpers.teamStatus(team);
  const c = helpers.teamColour(team);
  return (
    <div className={`relative flex h-[3.1em] items-center gap-[0.6em] overflow-hidden ${aside ? "pr-0" : "pr-[0.7em]"} ${leading ? "bg-[var(--nr-paper)] text-[var(--nr-ink)]" : "bg-white/[0.04] text-white"}`}>
      <span className="h-full w-[0.35em] shrink-0" style={{ background: c }} />
      <img src={helpers.teamLogo(team)} alt="" className="h-[1.9em] w-[1.9em] shrink-0 rounded-full bg-white/90 object-cover" />
      <div className="min-w-0 flex-1">
        <div className="nr-cond truncate text-[1.15em] font-extrabold uppercase leading-none">{team.name}</div>
        <div className={`mt-[0.35em] h-[0.22em] w-full ${leading ? "bg-black/10" : "bg-white/10"}`}>
          <div className="h-full origin-left transition-transform duration-700" style={{ background: c, transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
        </div>
      </div>
      <div className="text-right">
        <div className="nr-cond nr-tnum text-[1.2em] font-extrabold leading-none">{helpers.formatPts(team.remainingBudget ?? 0)}</div>
        <div className={`nr-cond nr-tnum mt-[0.15em] text-[0.72em] font-semibold uppercase tracking-[0.1em] ${leading ? "text-black/55" : "text-white/50"}`}>{st.slotsLeft} slots</div>
      </div>
      {aside}
      {leading && !aside && <span className="absolute right-0 top-0 h-full w-[0.3em] bg-[var(--nr-red)]" />}
    </div>
  );
};

