import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { BidPulse, FeedEntry, StageHelpers, StageModel } from "../../contract";
import { PlayerPhoto } from "../../kit";

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const INK = "#0d0d0d";
export const PAPER = "#f2efe9";
export const ACCENT = "#ff3b00";
export const GREY = "#8c8780";

export const FONTS = ["Archivo:wdth,wght@62..125,100..900", "IBM+Plex+Mono:wght@400;500;600"];

/** Expo-out for arrivals, a hard ease-in for exits. */
export const EASE = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;

/** `calc(var(--u) * n)`: sizes in stage units (1px on the 1920 stage). */
export const u = (n: number) => `calc(var(--u) * ${n})`;
/** A stage-unit size that never drops below `min` px (phones). */
export const um = (n: number, min: number) => `max(${min}px, calc(var(--u) * ${n}))`;

export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");

export const splitName = (name: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { first: "", last: parts[0] ?? "" };
  return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
};

/** Advance widths (em) of the display cut (Archivo 900, 74% width), measured in the browser. */
const GLYPH: Record<string, number> = {
  A: 0.573, B: 0.551, C: 0.562, D: 0.559, E: 0.509, F: 0.451, G: 0.6, H: 0.579, I: 0.261, J: 0.486, K: 0.577, L: 0.471, M: 0.754,
  N: 0.582, O: 0.607, P: 0.525, Q: 0.607, R: 0.559, S: 0.514, T: 0.518, U: 0.572, V: 0.546, W: 0.78, X: 0.553, Y: 0.54, Z: 0.518,
  "-": 0.234, "'": 0.199, ".": 0.222, " ": 0.22,
};
/** Width of `text` in em when set uppercase in the display cut. */
export const textEm = (text: string) => Array.from((text || "").toUpperCase()).reduce((w, ch) => w + (GLYPH[ch] ?? 0.56), 0) || 0.56;

/** Font size that sets `text` across `width` px in the display cut. */
export const fitSize = (text: string, width: number, max: number, min = 10) => Math.max(min, Math.min(max, width / textEm(text)));

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/** Scale a fixed 1920×1080 stage to the window. */
export const useStageScale = () => {
  const read = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
  const [s, setS] = useState(read);
  useEffect(() => {
    const on = () => setS(read());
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
        transform: `translate(-50%, -50%) scale(${s})`,
        transformOrigin: "50% 50%",
        ["--u" as string]: "1px",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ── Kinetic type ─────────────────────────────────────────────────────── */

/**
 * Letters / words slide up through masks. Driven by variant labels inherited
 * from the nearest motion parent: "hidden" → "show" → "gone".
 */
export const maskV: Variants = {
  hidden: { y: "112%" },
  show: (d: number) => ({ y: "0%", transition: { duration: 0.78, ease: EASE, delay: d } }),
  gone: (d: number) => ({ y: "-112%", transition: { duration: 0.3, ease: EASE_IN, delay: Math.min(d * 0.15, 0.12) } }),
};

export const MaskText = ({
  text,
  by = "word",
  delay = 0,
  stagger = 0.06,
  className,
  style,
}: {
  text: string;
  by?: "word" | "letter";
  delay?: number;
  stagger?: number;
  className?: string;
  style?: CSSProperties;
}) => {
  const units = by === "letter" ? Array.from(text) : text.split(/\s+/).filter(Boolean);
  return (
    <span className={className} style={style} aria-label={text}>
      {units.map((unit, i) => (
        <span key={i} aria-hidden>
          <span className={by === "letter" ? "ed-mask ed-l" : "ed-mask"}>
            <motion.span variants={maskV} custom={delay + i * stagger}>
              {unit === " " ? "\u00a0" : unit}
            </motion.span>
          </span>
          {by === "word" && i < units.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
};

/** A block that rises through its own mask (inherits variants). */
export const Rise = ({ children, delay = 0, className, style, block }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties; block?: boolean }) => (
  <span className={`ed-mask ${block ? "ed-block" : ""} ${className ?? ""}`} style={style}>
    <motion.span variants={maskV} custom={delay}>
      {children}
    </motion.span>
  </span>
);

/** A rule that draws across (scaleX), inheriting variants. */
export const DrawRule = ({ delay = 0, className, style, origin = "0% 50%" }: { delay?: number; className?: string; style?: CSSProperties; origin?: string }) => (
  <motion.div
    className={className}
    style={{ transformOrigin: origin, ...style }}
    variants={{
      hidden: { scaleX: 0 },
      show: { scaleX: 1, transition: { duration: 0.9, ease: EASE, delay } },
      gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN } },
    }}
  />
);

/** Numbered caption: "01 — Player". */
export const Caption = ({ n, label, nColour, className, style, children }: { n?: string; label: string; nColour?: string; className?: string; style?: CSSProperties; children?: ReactNode }) => (
  <div className={`ed-mono flex items-baseline gap-[0.6em] ${className ?? ""}`} style={style}>
    {n && <span style={{ color: nColour ?? ACCENT }}>{n}</span>}
    {n && <span style={{ opacity: 0.4 }}>—</span>}
    <span>{label}</span>
    {children}
  </div>
);

/* ── Price ────────────────────────────────────────────────────────────── */

/** The price, re-set by a vertical mask slide on each change (up on a bid, down on an undo). */
export const BidFigure = ({ value, pulse, helpers, className, style }: { value: number; pulse: BidPulse | null; helpers: StageHelpers; className?: string; style?: CSSProperties }) => {
  const dir = pulse?.direction ?? "up";
  return (
    <span className={`ed-mask ed-num ${className ?? ""}`} style={style}>
      <AnimatePresence initial={false} mode="popLayout" custom={dir}>
        <motion.span
          key={value}
          custom={dir}
          variants={{
            enter: (d: string) => ({ y: d === "down" ? "-105%" : "105%" }),
            center: { y: "0%", transition: { duration: 0.36, ease: EASE } },
            exit: (d: string) => ({ y: d === "down" ? "105%" : "-105%", transition: { duration: 0.26, ease: EASE_IN } }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {helpers.formatPts(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/** A thin rule in the leader's colour that draws across on every bid. */
export const PulseRule = ({ pulse, colour, motionOn, className, style }: { pulse: BidPulse | null; colour: string; motionOn: boolean; className?: string; style?: CSSProperties }) => (
  <div className={`relative overflow-hidden ${className ?? ""}`} style={{ background: "var(--ed-hair)", ...style }}>
    {pulse && (
      <motion.div
        key={pulse.key}
        className="absolute inset-0"
        style={{ background: pulse.direction === "up" ? colour : GREY, transformOrigin: "0% 50%" }}
        initial={motionOn ? { scaleX: 0 } : false}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.38, ease: EASE }}
      />
    )}
  </div>
);

/** The leading team's name; a change ticks in through a mask. */
export const LeaderName = ({ team, helpers, className, style, emptyLabel = "No bids yet" }: { team: Team | null; helpers: StageHelpers; className?: string; style?: CSSProperties; emptyLabel?: string }) => (
  <span className={`ed-mask ed-block ${className ?? ""}`} style={style}>
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={team?._id ?? "none"}
        className="!flex min-w-0 items-center gap-[0.32em]"
        initial={{ y: "110%" }}
        animate={{ y: "0%", transition: { duration: 0.34, ease: EASE } }}
        exit={{ y: "-110%", transition: { duration: 0.22, ease: EASE_IN } }}
      >
        {team ? (
          <>
            <i className="inline-block shrink-0" style={{ width: "0.6em", height: "0.6em", background: helpers.teamColour(team) }} />
            <span className="truncate">{team.name}</span>
          </>
        ) : (
          <span className="truncate" style={{ opacity: 0.32 }}>
            {emptyLabel}
          </span>
        )}
      </motion.span>
    </AnimatePresence>
  </span>
);

/** The bid ledger, newest first, numbered. */
export const Ledger = ({ feed, helpers, max, rowClassName, style }: { feed: FeedEntry[]; helpers: StageHelpers; max: number; rowClassName?: string; style?: CSSProperties }) => {
  const rows = feed.slice(0, max);
  return (
    <ol style={style}>
      <AnimatePresence initial={false}>
        {rows.map((b, i) => (
          <motion.li
            key={b.key}
            className={`flex items-baseline gap-[0.7em] border-b ${rowClassName ?? ""}`}
            style={{ borderColor: "var(--ed-hair)" }}
            initial={{ opacity: 0, y: "-60%" }}
            animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 1 - i * 0.14), y: "0%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <span className="ed-mono ed-num w-[2.2em] shrink-0 text-[0.62em]" style={{ color: i === 0 ? ACCENT : "var(--ed-faint)" }}>
              {pad2(feed.length - i)}
            </span>
            <i className="inline-block h-[0.55em] w-[3px] shrink-0 self-center" style={{ background: helpers.teamColour({ name: b.teamName, _id: b.teamId }) }} />
            <span className="min-w-0 flex-1 truncate font-semibold">{b.teamName}</span>
            <span className="ed-num font-extrabold">{helpers.formatPts(b.amount)}</span>
          </motion.li>
        ))}
      </AnimatePresence>
      {rows.length === 0 && (
        <li className="ed-mono border-b py-[0.4em] text-[0.62em]" style={{ borderColor: "var(--ed-hair)", color: "var(--ed-faint)" }}>
          Waiting for the first bid
        </li>
      )}
    </ol>
  );
};

/* ── Photo ────────────────────────────────────────────────────────────── */

/** Gradient map ink → signal orange → paper, applied to photos (static filter). */
export const DuotoneDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute", width: 0, height: 0 }} aria-hidden focusable="false">
    <filter id="editorial-duotone" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values="0.4 0.75 0.15 0 0  0.4 0.75 0.15 0 0  0.4 0.75 0.15 0 0  0 0 0 1 0" />
      <feComponentTransfer>
        <feFuncR type="table" tableValues="0.05 0.62 1 0.95" />
        <feFuncG type="table" tableValues="0.05 0.12 0.23 0.94" />
        <feFuncB type="table" tableValues="0.05 0.03 0 0.91" />
      </feComponentTransfer>
    </filter>
  </svg>
);

export const Duotone = ({ player, helpers, className, style, initialsStyle }: { player: Player; helpers: StageHelpers; className?: string; style?: CSSProperties; initialsStyle?: CSSProperties }) => {
  const src = helpers.photoUrl(player);
  return (
    <div className={`ed-duo ${className ?? ""}`} style={style}>
      {src ? (
        <PlayerPhoto player={player} src={src} masked={helpers.masked(player)} />
      ) : (
        <div className="ed-initials flex h-full w-full items-end p-[6%] leading-[0.8]" style={initialsStyle}>
          {initialsOf(player.name)}
        </div>
      )}
      <div className="ed-halftone" />
    </div>
  );
};

const initialsOf = (name: string) =>
  (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/* ── Team tile ────────────────────────────────────────────────────────── */

export const statusLabel = (helpers: StageHelpers, team: Team) => {
  const st = helpers.teamStatus(team);
  if (st.leading) return { text: "Leading", warn: false, dim: false };
  if (st.squadFull) return { text: "Squad full", warn: true, dim: true };
  if (st.overPurse) return { text: "Over purse", warn: true, dim: true };
  if (st.overMaxBid) return { text: "Over max bid", warn: true, dim: true };
  return { text: `Bid ${helpers.formatPts(st.nextBid)}`, warn: false, dim: false };
};

export const TeamTile = ({
  team,
  index,
  helpers,
  host,
  biddable,
  size = "room",
}: {
  team: Team;
  index: number;
  helpers: StageHelpers;
  host?: { isHost: boolean; bid: (teamId: string) => void };
  biddable?: boolean;
  size?: "room" | "stage";
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const isHost = !!host?.isHost;
  const status = statusLabel(helpers, team);
  const left = team.remainingBudget ?? 0;
  const max = team.maxPlayersPerTeam ?? 0;
  const cls = `ed-tile flex h-full min-w-0 flex-col ${st.leading ? "is-leading" : ""} ${isHost && status.dim ? "is-dim" : ""}`;
  const body = (
    <>
      <span className="ed-tile-fill" />
      <span className="block h-[3px] w-full shrink-0" style={{ background: colour }} />
      <span className={`ed-tile-body flex min-w-0 flex-1 flex-col ${size === "stage" ? "gap-[8px] px-[14px] pb-[14px] pt-[10px]" : "gap-1.5 px-3 pb-3 pt-2"}`}>
        <span className="flex items-center justify-between gap-2">
          <span className={`ed-mono ed-num truncate whitespace-nowrap ${size === "stage" ? "text-[13px]" : "text-[11px]"}`} style={{ color: st.leading ? ACCENT : "var(--ed-faint)" }}>
            {pad2(index + 1)}
            {st.leading && !isHost ? " — Leading" : ""}
          </span>
          <img
            src={helpers.teamLogo(team)}
            alt=""
            className={`${size === "stage" ? "h-[30px] w-[30px]" : "h-6 w-6"} shrink-0 rounded-full object-cover`}
            style={{ boxShadow: st.leading ? "0 0 0 1.5px rgba(242,239,233,.5)" : "0 0 0 1px rgba(13,13,13,.15)" }}
          />
        </span>
        <span
          className={`line-clamp-2 font-bold leading-[1.05] ${size === "stage" ? "min-h-[2.1em] text-[21px]" : "min-h-[2.1em] text-[15px] xl:text-[16px]"}`}
          style={{ fontStretch: "90%", letterSpacing: "-0.015em" }}
        >
          {team.name}
        </span>
        <span className="mt-auto flex items-baseline gap-1.5">
          <span className={`ed-num font-black leading-none ${size === "stage" ? "text-[34px]" : "text-[22px] xl:text-[26px]"}`} style={{ fontStretch: "78%", letterSpacing: "-0.02em" }}>
            {helpers.formatPts(left)}
          </span>
          <span className={`ed-mono ${size === "stage" ? "text-[12px]" : "text-[10px]"}`} style={{ opacity: 0.55 }}>
            Pts left
          </span>
        </span>
        <span className="ed-bar block">
          <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})`, color: st.leading ? PAPER : INK }} />
        </span>
        <span className={`ed-mono ed-num flex justify-between ${size === "stage" ? "text-[12px]" : "text-[10px]"}`} style={{ opacity: 0.62 }}>
          <span>{st.slotsLeft} slots left</span>
          {max > 0 && (
            <span>
              {team.playersCount ?? 0}/{max}
            </span>
          )}
        </span>
        {isHost && (
          <span
            className="ed-mono ed-num mt-0.5 flex items-center justify-between border-t pt-1.5 text-[11px] font-semibold"
            style={{ borderColor: st.leading ? "rgba(242,239,233,.25)" : "var(--ed-hair)", color: status.warn ? ACCENT : st.leading ? ACCENT : INK }}
          >
            <span>{status.text}</span>
            {!st.leading && biddable && <span aria-hidden>→</span>}
          </span>
        )}
      </span>
      {isHost && <span className="ed-tile-hover" />}
    </>
  );
  if (isHost) {
    return (
      <button type="button" className={cls} onClick={() => host!.bid(String(team._id))} aria-label={`Bid for ${team.name}: ${status.text}`}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
};

export const GridLines = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <div className={`ed-gridlines ${className ?? ""}`} style={style} aria-hidden>
    {Array.from({ length: 12 }, (_, i) => (
      <i key={i} />
    ))}
  </div>
);
