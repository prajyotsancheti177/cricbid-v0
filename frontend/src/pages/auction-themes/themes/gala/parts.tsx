import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { StageHelpers, StageModel, StageSettings, TeamBidStatus } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb, useConfetti } from "../../kit";

/* ── Shared vocabulary ────────────────────────────────────────────────── */

export interface Ctx {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
}

export const GOLD = "#d4af37";
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN: [number, number, number, number] = [0.55, 0, 0.9, 0.35];

export const FONTS = [
  "Bodoni+Moda:ital,opsz,wght@0,6..96,400..800;1,6..96,400..800",
  "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500",
  "Jost:wght@400;500;600",
];

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/** The catalogue lot number: the player's serial, else the session counter. */
export const lotOf = (m: StageModel) => m.serial ?? (m.lot > 0 ? m.lot : null);
export const lotOfPlayer = (p: Player) => (typeof p.auctionSerialNumber === "number" ? p.auctionSerialNumber : null);

/** Each team carries a paddle number: its place in the room, from 1. */
export const paddleOf = (teams: Team[], id: string | null | undefined) => {
  if (!id) return null;
  const i = teams.findIndex((t) => String(t._id) === String(id));
  return i >= 0 ? i + 1 : null;
};

/** Shrink factor for long names so they never overflow. */
export const nameScale = (name: string) => (name.length > 20 ? 0.7 : name.length > 15 ? 0.84 : 1);

export const describe = (p: Player) =>
  [p.skill, typeof p.age === "number" && p.age > 0 ? `aged ${p.age}` : null].filter(Boolean).join(", ");

export const statusLabel = (st: TeamBidStatus, fmt: (n: number) => string) =>
  st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${fmt(st.nextBid)}`;

export const useViewport = () => {
  const read = () => ({ w: typeof window === "undefined" ? 1920 : window.innerWidth, h: typeof window === "undefined" ? 1080 : window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
};

/** A fixed 1920×1080 stage scaled to fit the window, for the OBS views. */
export const Stage1080 = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => {
  const { w, h } = useViewport();
  const s = Math.min(w / 1920, h / 1080);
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
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ── Ornaments ────────────────────────────────────────────────────────── */

export const Ornament = ({ width = 120, className, style }: { width?: number; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 120 12" width={width} height={(width / 120) * 12} className={className} style={style} aria-hidden>
    <line x1="0" y1="6" x2="48" y2="6" stroke={GOLD} strokeWidth="0.8" />
    <line x1="72" y1="6" x2="120" y2="6" stroke={GOLD} strokeWidth="0.8" />
    <path d="M60 0.8 L65.2 6 L60 11.2 L54.8 6 Z" fill="none" stroke={GOLD} strokeWidth="0.9" />
    <circle cx="60" cy="6" r="1.6" fill={GOLD} />
    <circle cx="51" cy="6" r="0.9" fill={GOLD} />
    <circle cx="69" cy="6" r="0.9" fill={GOLD} />
  </svg>
);

/**
 * Thin gold double frame with diamond corners. With `draw`, the outer hairlines
 * draw themselves from the middle out (scale only).
 */
export const Hairframe = ({
  draw = false,
  motionOn,
  gap = 7,
  delay = 0,
  colour = GOLD,
  corners = true,
}: {
  draw?: boolean;
  motionOn: boolean;
  gap?: number;
  delay?: number;
  colour?: string;
  corners?: boolean;
}) => {
  const anim = draw && motionOn;
  const line = (axis: "x" | "y") => ({
    initial: anim ? (axis === "x" ? { scaleX: 0 } : { scaleY: 0 }) : false,
    animate: axis === "x" ? { scaleX: 1 } : { scaleY: 1 },
    transition: { duration: 0.9, ease: EASE, delay },
  });
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <motion.div {...line("x")} className="absolute inset-x-0 top-0 h-px" style={{ background: colour }} />
      <motion.div {...line("x")} className="absolute inset-x-0 bottom-0 h-px" style={{ background: colour }} />
      <motion.div {...line("y")} className="absolute inset-y-0 left-0 w-px" style={{ background: colour }} />
      <motion.div {...line("y")} className="absolute inset-y-0 right-0 w-px" style={{ background: colour }} />
      <motion.div
        initial={anim ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: delay + 0.45 }}
        className="absolute"
        style={{ inset: gap, border: `1px solid rgba(${rgb(colour)}, 0.32)` }}
      />
      {corners &&
        (["-left-[4px] -top-[4px]", "-right-[4px] -top-[4px]", "-left-[4px] -bottom-[4px]", "-right-[4px] -bottom-[4px]"] as const).map((pos) => (
          <motion.span
            key={pos}
            initial={anim ? { opacity: 0, scale: 0.2 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: delay + 0.6 }}
            className={`absolute h-[9px] w-[9px] ${pos}`}
          >
            <span className="g-diamond absolute left-[1px] top-[1px]" style={{ background: colour }} />
          </motion.span>
        ))}
    </div>
  );
};

/* ── Paddle ───────────────────────────────────────────────────────────── */

/** An ivory bidding paddle with the team's number, ringed in its colour. */
export const Paddle = ({ no, colour, size = 40, className, style }: { no: number | null; colour: string; size?: number; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 44 62" width={(size * 44) / 62} height={size} className={className} style={style} aria-hidden>
    <defs>
      <linearGradient id="gala-walnut" x1="0" x2="1">
        <stop offset="0" stopColor="#2a160e" />
        <stop offset="0.5" stopColor="#6b3d24" />
        <stop offset="1" stopColor="#2a160e" />
      </linearGradient>
    </defs>
    <rect x="18.5" y="38" width="7" height="23" rx="2.2" fill="url(#gala-walnut)" />
    <rect x="17.5" y="38" width="9" height="3" rx="1" fill={GOLD} />
    <ellipse cx="22" cy="21" rx="20" ry="20" fill="#f4ecda" stroke={colour} strokeWidth="3" />
    <ellipse cx="22" cy="21" rx="15.5" ry="15.5" fill="none" stroke={GOLD} strokeWidth="0.8" />
    <text
      x="22"
      y="27.5"
      textAnchor="middle"
      fontFamily='"Bodoni Moda", Didot, Georgia, serif'
      fontWeight="700"
      fontSize={no !== null && no >= 10 ? 15 : 18}
      fill="#1b120e"
    >
      {no ?? "–"}
    </text>
  </svg>
);

/* ── Portrait in a museum light ───────────────────────────────────────── */

export const Portrait = ({ player, helpers, initialsClass = "text-[7rem]" }: { player: Player; helpers: StageHelpers; initialsClass?: string }) => (
  <div className="g-portrait g-monogram relative h-full w-full overflow-hidden">
    <PlayerPhoto
      player={player}
      src={helpers.photoUrl(player)}
      masked={helpers.masked(player)}
      initialsClassName={`g-serif italic !font-normal !opacity-100 g-goldtext ${initialsClass}`}
    />
    <div className="g-vignette pointer-events-none absolute inset-0" />
    <div className="g-beam pointer-events-none absolute inset-0" />
  </div>
);

/* ── The price, set in serif numerals ─────────────────────────────────── */

/**
 * The hero number. On every bid: a short lift, a bright gold glint that fades
 * back to champagne (two synced numbers, opacity only) and two hairline rings
 * that open like a struck chime. On undo: a quiet dip.
 */
export const PriceFigure = ({
  ctx,
  numClass,
  numStyle,
  unitClass,
  labelClass,
  showLabel = true,
  rings = true,
  stackedUnit = false,
}: {
  ctx: Ctx;
  numClass: string;
  numStyle?: CSSProperties;
  unitClass: string;
  labelClass?: string;
  showLabel?: boolean;
  rings?: boolean;
  /** Put the label beside the number, over "Pts" (for tight lower thirds). */
  stackedUnit?: boolean;
}) => {
  const { model, settings, helpers } = ctx;
  const lift = useAnimationControls();
  const glint = useAnimationControls();
  const pulse = model.pulse;
  useEffect(() => {
    if (!pulse || !settings.motionOn) return;
    if (pulse.direction === "up") {
      lift.start({ scale: [1.045, 1], y: [-4, 0], transition: { duration: 0.38, ease: EASE } });
      glint.start({ opacity: [1, 0], transition: { duration: 0.9, ease: "easeOut" } });
    } else {
      lift.start({ opacity: [0.35, 1], y: [4, 0], transition: { duration: 0.4, ease: EASE } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const value = priceOf(model);
  const colour = helpers.teamColour(model.leadingTeam);
  return (
    <div className="relative">
      {showLabel && !stackedUnit && (
        <div className={`g-sc ${labelClass ?? ""}`}>
          <span className="g-gold">{model.currentBid > 0 ? "Current bid" : "Opening at"}</span>
        </div>
      )}
      <div className="relative inline-flex max-w-full items-baseline">
        {rings && settings.motionOn && pulse?.direction === "up" && (
          <span key={pulse.key} className="pointer-events-none absolute inset-0" aria-hidden>
            {[0, 1].map((i) => (
              <motion.span
                key={i}
                className="absolute rounded-[50%]"
                style={{
                  left: "-8%",
                  right: "-8%",
                  top: "6%",
                  bottom: "-2%",
                  border: `1px solid ${i === 0 ? "rgba(212,175,55,0.7)" : `rgba(${rgb(colour)},0.75)`}`,
                }}
                initial={{ scale: 0.7, opacity: 0.9 }}
                animate={{ scale: 1.35, opacity: 0 }}
                transition={{ duration: 1.05, ease: "easeOut", delay: i * 0.14 }}
              />
            ))}
          </span>
        )}
        <motion.span animate={lift} className="relative inline-block origin-bottom-left">
          <RollingNumber value={value} motionOn={settings.motionOn} className={`g-serif g-num g-price block whitespace-nowrap ${numClass}`} style={numStyle} />
          <motion.span initial={{ opacity: 0 }} animate={glint} className="pointer-events-none absolute inset-0" aria-hidden>
            <RollingNumber value={value} motionOn={settings.motionOn} className={`g-serif g-num g-price-hi block whitespace-nowrap ${numClass}`} style={numStyle} />
          </motion.span>
        </motion.span>
        {stackedUnit ? (
          <span className={`flex flex-col gap-1 self-center ${unitClass}`}>
            <span className={`g-sc g-gold whitespace-nowrap ${labelClass ?? ""}`}>{model.currentBid > 0 ? "Current bid" : "Opening at"}</span>
            <span className="g-sc g-mute">Pts</span>
          </span>
        ) : (
          <span className={`g-sc g-mute ${unitClass}`}>Pts</span>
        )}
      </div>
    </div>
  );
};

/* ── The leading paddle ───────────────────────────────────────────────── */

export const PaddleLine = ({ ctx, size, textClass, emptyClass }: { ctx: Ctx; size: number; textClass: string; emptyClass: string }) => {
  const { model, helpers, settings } = ctx;
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const no = paddleOf(model.teams, leader?._id);
  return (
    <div className="relative overflow-hidden" style={{ minHeight: size + 4 }}>
      <AnimatePresence mode="wait" initial={false}>
        {leader ? (
          <motion.div
            key={String(leader._id)}
            className="flex min-w-0 items-center gap-[0.6em]"
            initial={settings.motionOn ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12, transition: { duration: 0.16 } }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <motion.span
              className="shrink-0 origin-bottom"
              initial={settings.motionOn ? { rotate: -24, y: 10 } : false}
              animate={{ rotate: 0, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 16 }}
            >
              <Paddle no={no} colour={colour} size={size} />
            </motion.span>
            <span className={`min-w-0 truncate ${textClass}`}>
              <span className="g-sc g-gold" style={{ fontSize: "0.62em" }}>
                Paddle {no ?? ""}
              </span>
              <span className="g-faint"> — </span>
              <span className="g-serif">{leader.name}</span>
            </span>
          </motion.div>
        ) : (
          <motion.div key="none" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`g-gara italic g-mute ${emptyClass}`} style={{ lineHeight: `${size}px` }}>
            Awaiting the first paddle
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── The book of bids ─────────────────────────────────────────────────── */

export const Book = ({ ctx, max = 8, rowClass = "py-2", amountClass = "text-[21px]", teamClass = "text-[17px]" }: { ctx: Ctx; max?: number; rowClass?: string; amountClass?: string; teamClass?: string }) => {
  const { model, helpers, settings } = ctx;
  const rows = model.feed.slice(0, max);
  if (!rows.length)
    return <div className="g-gara py-3 text-[17px] italic g-mute">The book is open. No bids yet.</div>;
  return (
    <ul>
      {rows.map((b, i) => {
        const no = paddleOf(model.teams, b.teamId);
        const colour = helpers.teamColour({ name: b.teamName, _id: b.teamId });
        return (
          <motion.li
            key={b.key}
            initial={settings.motionOn ? { opacity: 0, x: -10 } : false}
            animate={{ opacity: Math.max(0.28, 1 - i * 0.1), x: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className={`flex items-baseline justify-between gap-3 border-b border-[rgba(212,175,55,0.12)] ${rowClass}`}
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="mt-[2px] inline-block h-[7px] w-[7px] shrink-0 rotate-45 self-center" style={{ background: colour }} />
              <span className="g-sc shrink-0 text-[10px] g-gold">No. {no ?? "–"}</span>
              <span className={`g-gara truncate italic ${teamClass}`}>{b.teamName}</span>
            </span>
            <span className={`g-serif g-num shrink-0 ${i === 0 ? "g-price" : ""} ${amountClass}`}>{helpers.formatPts(b.amount)}</span>
          </motion.li>
        );
      })}
    </ul>
  );
};

/* ── A bidder in the room ─────────────────────────────────────────────── */

export const BidderTile = ({ ctx, team, index, isHost, onBid, compact = false }: { ctx: Ctx; team: Team; index: number; isHost: boolean; onBid?: () => void; compact?: boolean }) => {
  const { helpers } = ctx;
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const off = st.squadFull || st.overPurse || st.overMaxBid;
  const cls = `g-tile block w-full min-w-0 text-left ${st.leading ? "is-lead" : ""} ${isHost && off && !st.leading ? "is-off" : ""} ${compact ? "px-3 py-2.5" : "px-3.5 py-3"}`;
  const body = (
    <>
      <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: colour, opacity: st.leading ? 1 : 0.55 }} />
      {st.leading && (
        <span className="g-sc absolute right-2 top-2 bg-[#d4af37] px-1.5 py-[2px] text-[8px] text-[#1a120c]" style={{ letterSpacing: "0.2em", fontWeight: 600 }}>
          Leading
        </span>
      )}
      <span className="flex items-center gap-2.5">
        <img src={helpers.teamLogo(team)} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[rgba(212,175,55,0.45)]" />
        <span className="min-w-0 flex-1">
          <span className="g-sc block truncate text-[9.5px] g-gold">Paddle {index + 1}</span>
          <span className="g-serif block truncate text-[15.5px] leading-tight">{team.name}</span>
        </span>
      </span>
      <span className="mt-2 flex items-baseline justify-between gap-2">
        <span className="g-serif g-num whitespace-nowrap text-[19px] leading-none text-[#e9d9a8]">
          {helpers.formatPts(team.remainingBudget ?? 0)}
          <span className="g-sc ml-1 text-[9px] g-faint">Pts</span>
        </span>
        <span className="g-sc whitespace-nowrap text-[9.5px] g-mute">
          {st.slotsLeft} {st.slotsLeft === 1 ? "place" : "places"}
        </span>
      </span>
      <span className="g-bar mt-2 block">
        <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
      </span>
      {isHost && (
        <span
          className={`g-sc mt-2 block text-[10px] ${st.leading ? "g-gold" : off ? "text-[#e08a7a]" : "text-[#f3ead8]"}`}
          style={{ letterSpacing: "0.18em" }}
        >
          {statusLabel(st, helpers.formatPts)}
        </span>
      )}
    </>
  );
  if (isHost)
    return (
      <button type="button" className={cls} onClick={onBid} aria-label={`Bid for ${team.name}: ${statusLabel(st, helpers.formatPts)}`}>
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
};

/* ── Countdown, as a fine timepiece rule ──────────────────────────────── */

export const Countdown = ({ ctx, className = "" }: { ctx: Ctx; className?: string }) => {
  const c = ctx.model.countdown;
  if (!c) return null;
  const share = c.total > 0 ? Math.max(0, Math.min(1, c.secondsLeft / c.total)) : 0;
  const late = c.secondsLeft <= 5;
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <span className="g-sc text-[10px] g-mute">Closing in</span>
      <span className={`g-serif g-num text-[20px] leading-none ${late ? "text-[#f0b2a2]" : "g-gold"}`}>{c.secondsLeft}s</span>
      <span className="g-bar inline-block w-20">
        <span style={{ transform: `scaleX(${share})`, transition: "transform 900ms linear" }} />
      </span>
    </span>
  );
};

/* ── The gavel ────────────────────────────────────────────────────────── */

/**
 * A walnut gavel and sound block. The gavel pivots at the hand and swings down
 * onto the block; the strike throws hairline ripples and a small star of light.
 * Drawn on a 360×240 box, scaled by `scale`.
 */
export const Gavel = ({ strikeKey, motionOn, scale = 1, strike = true, ripple = "#d4af37" }: { strikeKey: number | string; motionOn: boolean; scale?: number; strike?: boolean; ripple?: string }) => {
  const anim = motionOn && strike;
  const impact = 0.1 + 0.55 * 0.62;
  return (
    <div style={{ width: 360 * scale, height: 240 * scale }} className="relative shrink-0" aria-hidden>
      <div className="absolute left-0 top-0" style={{ width: 360, height: 240, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        {/* Ripples from the point of impact */}
        {anim && (
          <div key={`r${strikeKey}`} className="absolute" style={{ left: 125, top: 188, width: 0, height: 0 }}>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute rounded-[50%]"
                style={{ left: -110, top: -22, width: 220, height: 44, border: `1px solid rgba(${rgb(ripple)}, ${0.85 - i * 0.2})` }}
                initial={{ scale: 0.25, opacity: 0 }}
                animate={{ scale: [0.25, 1.9 + i * 0.5], opacity: [0.95, 0] }}
                transition={{ duration: 1.1 + i * 0.2, ease: "easeOut", delay: impact + i * 0.12 }}
              />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={`s${i}`} className="absolute left-0 top-0" style={{ transform: `rotate(${-180 + i * 25.7}deg)` }}>
                <motion.span
                  className="absolute block h-px origin-left"
                  style={{ left: 18, top: 0, width: 34, background: "linear-gradient(90deg, rgba(255,240,200,0.95), rgba(212,175,55,0))" }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: [0, 1, 1], opacity: [0, 1, 0], x: [0, 6, 16] }}
                  transition={{ duration: 0.55, ease: "easeOut", delay: impact }}
                />
              </span>
            ))}
          </div>
        )}
        {/* Sound block */}
        <svg viewBox="0 0 170 46" width="170" height="46" className="absolute" style={{ left: 40, top: 178 }}>
          <defs>
            <linearGradient id="gala-block" x1="0" x2="1">
              <stop offset="0" stopColor="#1e0f09" />
              <stop offset="0.45" stopColor="#5a3220" />
              <stop offset="0.6" stopColor="#6e3f27" />
              <stop offset="1" stopColor="#1e0f09" />
            </linearGradient>
            <linearGradient id="gala-blocktop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a5536" />
              <stop offset="1" stopColor="#4a2817" />
            </linearGradient>
          </defs>
          <path d="M2 12 L2 34 Q85 52 168 34 L168 12 Z" fill="url(#gala-block)" />
          <path d="M2 27 Q85 45 168 27" fill="none" stroke={GOLD} strokeWidth="1.1" opacity="0.85" />
          <ellipse cx="85" cy="12" rx="83" ry="10" fill="url(#gala-blocktop)" stroke={GOLD} strokeWidth="0.9" />
          <ellipse cx="85" cy="12" rx="56" ry="5.5" fill="none" stroke="rgba(255,225,170,0.18)" strokeWidth="0.8" />
        </svg>
        {/* Gavel: pivots at the end of the handle */}
        <motion.div
          key={`g${strikeKey}`}
          className="absolute"
          style={{ left: 87, top: 92, width: 260, height: 100, transformOrigin: "92.3% 50%" }}
          initial={anim ? { rotate: 40 } : false}
          animate={anim ? { rotate: [40, 36, 0, 5, 0] } : { rotate: 0 }}
          transition={anim ? { duration: 0.62, times: [0, 0.3, 0.55, 0.75, 1], ease: [EASE, EASE_IN, "easeOut", "easeInOut"], delay: 0.1 } : undefined}
        >
          <svg viewBox="0 0 260 100" width="260" height="100">
            <defs>
              <linearGradient id="gala-head" x1="0" x2="1">
                <stop offset="0" stopColor="#24120b" />
                <stop offset="0.35" stopColor="#7a4529" />
                <stop offset="0.55" stopColor="#8d5432" />
                <stop offset="1" stopColor="#24120b" />
              </linearGradient>
              <linearGradient id="gala-handle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8a5434" />
                <stop offset="0.5" stopColor="#5a3220" />
                <stop offset="1" stopColor="#2a150c" />
              </linearGradient>
              <linearGradient id="gala-brass" x1="0" x2="1">
                <stop offset="0" stopColor="#8f6d1f" />
                <stop offset="0.45" stopColor="#f1dc9c" />
                <stop offset="1" stopColor="#9c7a22" />
              </linearGradient>
            </defs>
            <rect x="66" y="45" width="186" height="10" rx="5" fill="url(#gala-handle)" />
            <ellipse cx="250" cy="50" rx="8" ry="7.5" fill="url(#gala-head)" stroke="url(#gala-brass)" strokeWidth="1.2" />
            <rect x="64" y="42" width="10" height="16" rx="2" fill="url(#gala-brass)" />
            <rect x="8" y="6" width="60" height="88" rx="9" fill="url(#gala-head)" />
            <rect x="6" y="18" width="64" height="6" rx="1.5" fill="url(#gala-brass)" />
            <rect x="6" y="76" width="64" height="6" rx="1.5" fill="url(#gala-brass)" />
            <rect x="12" y="2" width="52" height="6" rx="3" fill="#2a150c" />
            <rect x="12" y="92" width="52" height="6" rx="3" fill="#2a150c" />
            <rect x="22" y="10" width="5" height="80" rx="2.5" fill="rgba(255,226,180,0.14)" />
          </svg>
        </motion.div>
      </div>
    </div>
  );
};

/* ── Gold-leaf confetti ───────────────────────────────────────────────── */

export const useGoldLeaf = (ctx: Ctx, delayMs: number, origin: { x: number; y: number } = { x: 0.5, y: 0.45 }) => {
  const { canvasRef, fire } = useConfetti();
  const m = ctx.model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !ctx.settings.motionOn || !ctx.settings.confetti) return;
    const team = ctx.helpers.teamColour(m.team);
    const leaf = ["#d4af37", "#f1dc9c", "#b88a2a", "#fff3cf"];
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(() => {
        fire({ particleCount: m.record ? 90 : 60, spread: 70, startVelocity: 38, gravity: 0.55, drift: 0.2, ticks: 320, scalar: 0.9, shapes: ["square"], origin, colors: m.record ? leaf : [...leaf, team] });
      }, delayMs),
    );
    if (m.record) {
      timers.push(
        setTimeout(() => {
          fire({ particleCount: 70, angle: 60, spread: 55, startVelocity: 52, gravity: 0.45, ticks: 380, scalar: 1.1, shapes: ["square"], origin: { x: 0, y: 0.7 }, colors: leaf });
          fire({ particleCount: 70, angle: 120, spread: 55, startVelocity: 52, gravity: 0.45, ticks: 380, scalar: 1.1, shapes: ["square"], origin: { x: 1, y: 0.7 }, colors: leaf });
        }, delayMs + 380),
      );
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

/** A slow band of light glancing across gold leaf (transform only). */
export const Sheen = ({ motionOn, delay = 0.8, repeat = 1, strength = 0.14 }: { motionOn: boolean; delay?: number; repeat?: number; strength?: number }) =>
  motionOn ? (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute inset-y-[-20%] w-[38%]"
        style={{ left: 0, background: `linear-gradient(100deg, transparent 0%, rgba(255,236,180,${strength}) 45%, rgba(255,250,230,${strength * 1.6}) 50%, rgba(255,236,180,${strength}) 55%, transparent 100%)`, rotate: 8 }}
        initial={{ x: "-120%" }}
        animate={{ x: "320%" }}
        transition={{ duration: 2.2, ease: [0.45, 0, 0.25, 1], delay, repeat, repeatDelay: 1.4 }}
      />
    </div>
  ) : null;

/* ── SOLD / PASSED, full frame (Room and Fullscreen) ──────────────────── */

export const Takeover = ({ ctx, variant, bottomInset = 0 }: { ctx: Ctx; variant: "room" | "frame"; bottomInset?: number }) => {
  const { model, helpers, settings } = ctx;
  const m = model.moment;
  const { w, h } = useViewport();
  const frame = variant === "frame";
  const canvasRef = useGoldLeaf(ctx, 520, { x: 0.5, y: 0.42 });
  // Room scales with the window; the 1080 stage uses fixed sizes.
  const k = frame ? 1 : Math.max(0.5, Math.min(1, Math.min(w / 1500, h / 980)));
  const impact = 0.1 + 0.55 * 0.62;
  const pos = frame ? "absolute inset-0" : "fixed inset-0";

  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[62] h-full w-full" />
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className={`${pos} z-[60] overflow-hidden`}
            style={frame ? undefined : { bottom: bottomInset }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45 } }}
            transition={{ duration: 0.3 }}
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  m.kind === "sold"
                    ? `radial-gradient(55% 50% at 50% 46%, rgba(${rgb(helpers.teamColour(m.team))}, 0.10), transparent 70%), radial-gradient(90% 70% at 50% 110%, rgba(92,16,26,0.7), transparent 70%), #080605`
                    : "radial-gradient(70% 60% at 50% 40%, rgba(40,34,30,0.6), transparent 70%), #0a0909",
              }}
            />
            <div className="g-houselight absolute inset-x-[15%] top-0 h-[70%]" />
            {m.kind === "sold" && m.record && (
              <>
                <div className="absolute" style={{ inset: frame ? 44 : 18 * k + 8 }}>
                  <Hairframe draw motionOn={settings.motionOn} gap={frame ? 10 : 7} delay={0.5} />
                </div>
                <Sheen motionOn={settings.motionOn} delay={0.95} repeat={1} strength={0.1} />
              </>
            )}

            <motion.div
              className="relative flex h-full flex-col items-center justify-center px-6 text-center"
              style={{ paddingBottom: frame ? 0 : 40 }}
              animate={settings.motionOn && settings.screenShake && m.kind === "sold" ? { x: [0, -7, 6, -4, 2, 0], y: [0, 3, -2, 1, 0, 0] } : undefined}
              transition={{ duration: 0.42, delay: impact }}
            >
              {m.kind === "sold" ? (
                <>
                  {m.record && (
                    <motion.div
                      initial={settings.motionOn ? { opacity: 0, y: -10 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.75, ease: EASE }}
                      className="mb-2 flex items-center gap-4"
                      style={{ fontSize: 17 * k }}
                    >
                      <Ornament width={110 * k} />
                      <span className="g-sc g-goldtext whitespace-nowrap" style={{ letterSpacing: "0.48em", fontWeight: 600 }}>
                        A house record
                      </span>
                      <Ornament width={110 * k} />
                    </motion.div>
                  )}
                  <Gavel strikeKey={m.key} motionOn={settings.motionOn} scale={(frame ? 1.15 : 0.95) * k} ripple={helpers.teamColour(m.team)} />
                  <motion.div
                    initial={settings.motionOn ? { opacity: 0, y: 26, scale: 0.96 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.7, delay: impact + 0.05, ease: EASE }}
                    className="g-serif g-goldtext italic leading-[0.9]"
                    style={{ fontSize: 190 * k, fontWeight: 500, marginTop: 6 * k, marginBottom: 10 + 22 * (1 - k), paddingBottom: 8 * k, paddingRight: 24 * k }}
                  >
                    Sold
                  </motion.div>
                  <motion.div
                    initial={settings.motionOn ? { opacity: 0, y: 12 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: impact + 0.25, ease: EASE }}
                    className="flex max-w-full flex-col items-center"
                  >
                    <div className="g-sc g-gold" style={{ fontSize: 15 * k }}>
                      {lotOfPlayer(m.player) !== null ? `Lot ${lotOfPlayer(m.player)}` : "The lot"}
                    </div>
                    <div className="g-serif mt-1 max-w-[90vw] leading-tight" style={{ fontSize: 54 * k * nameScale(m.player.name), fontWeight: 500 }}>
                      {m.player.name}
                    </div>
                    <div className="g-rule my-4" style={{ width: 520 * k }} />
                    <div className="flex max-w-[92vw] items-center gap-3" style={{ fontSize: 28 * k }}>
                      <span className="g-gara italic g-mute">to</span>
                      <Paddle no={paddleOf(model.teams, m.team?._id)} colour={helpers.teamColour(m.team)} size={46 * k} />
                      <span className="g-sc g-gold" style={{ fontSize: "0.6em" }}>
                        Paddle {paddleOf(model.teams, m.team?._id) ?? ""}
                      </span>
                      <span className="g-faint">—</span>
                      <span className="g-serif truncate">{m.team?.name ?? "the room"}</span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-3">
                      <span className="g-gara italic g-mute" style={{ fontSize: 28 * k }}>
                        for
                      </span>
                      <span className="g-serif g-num g-price" style={{ fontSize: 104 * k, fontWeight: 500, lineHeight: 1 }}>
                        {helpers.formatPts(m.amount)}
                      </span>
                      <span className="g-sc g-mute" style={{ fontSize: 22 * k }}>
                        Pts
                      </span>
                    </div>
                    {m.record && (
                      <div className="g-gara mt-3 italic g-mute" style={{ fontSize: 22 * k }}>
                        The highest price of the sale so far
                      </div>
                    )}
                  </motion.div>
                </>
              ) : (
                <>
                  <motion.div
                    initial={settings.motionOn ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="g-sc g-mute"
                    style={{ fontSize: 15 * k }}
                  >
                    {lotOfPlayer(m.player) !== null ? `Lot ${lotOfPlayer(m.player)}` : "The lot"}
                  </motion.div>
                  <motion.div
                    initial={settings.motionOn ? { opacity: 0, y: 14 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
                    className="g-serif italic leading-[0.95] text-[rgba(243,234,216,0.82)]"
                    style={{ fontSize: 176 * k, fontWeight: 400, paddingRight: 20 * k }}
                  >
                    Passed
                  </motion.div>
                  <motion.div
                    initial={settings.motionOn ? { scaleX: 0 } : false}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
                    className="my-4 h-px bg-[rgba(243,234,216,0.3)]"
                    style={{ width: 420 * k }}
                  />
                  <motion.div initial={settings.motionOn ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.6 }}>
                    <div className="g-serif max-w-[90vw] leading-tight" style={{ fontSize: 48 * k * nameScale(m.player.name), fontWeight: 500 }}>
                      {m.player.name}
                    </div>
                    <div className="g-gara mt-2 italic g-mute" style={{ fontSize: 26 * k }}>
                      The lot did not sell this round
                    </div>
                  </motion.div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
