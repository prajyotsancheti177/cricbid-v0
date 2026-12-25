import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type {
  PageProps,
  SiteHelpers,
  SitePlayer,
  SiteTeam,
  TournamentStatus,
} from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import "./gala-site.css";

/*
 * GALA, site pages — the evening sale's printed catalogue.
 *
 * Same room as the auction theme: black velvet, oxblood glow, a warm house
 * light from above, champagne-gold hairlines, Bodoni for names and prices,
 * Cormorant italic for the auctioneer's voice, Jost small caps for labels.
 * Players are lots with a lot number; teams are bidders holding paddles;
 * a tournament is a sale. Motion is slow and assured: things rise and settle,
 * frames draw themselves, and the gavel falls once.
 */

export const GOLD = "#d4af37";
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IN: [number, number, number, number] = [0.55, 0, 0.9, 0.35];

export const FONTS = [
  "Bodoni+Moda:ital,opsz,wght@0,6..96,400..800;1,6..96,400..800",
  "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500",
  "Jost:wght@400;500;600",
];

export const STATUS: Record<
  TournamentStatus,
  { label: string; voice: string }
> = {
  live: { label: "Live now", voice: "The sale is in session" },
  upcoming: { label: "Upcoming", voice: "Forthcoming sale" },
  completed: { label: "Completed", voice: "The sale has closed" },
};

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const ROMAN = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
];

/** Paddle number of a team: its place in the room, from 1. */
export const paddleNo = (teams: SiteTeam[], id: string | undefined | null) => {
  const i = teams.findIndex((t) => t._id === id);
  return i >= 0 ? i + 1 : null;
};

/** Rise-in for an element; nothing moves when motion is off. */
export const rise = (mo: boolean, delay = 0, y = 16) => ({
  initial: mo ? { opacity: 0, y } : false,
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: EASE, delay },
});

/**
 * Rise-in for items in a list or grid. Runs on mount (not on scroll), so the
 * caller caps the stagger: long grids animate only their first cards.
 */
export const riseInView = (mo: boolean, delay = 0) => ({
  initial: mo ? ({ opacity: 0, y: 18 } as const) : false,
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.65, ease: EASE, delay: 0.3 + Math.min(delay, 0.6) },
});

/* ── Ornaments ────────────────────────────────────────────────────────── */

export const Ornament = ({
  width = 120,
  className,
  style,
}: {
  width?: number;
  className?: string;
  style?: CSSProperties;
}) => (
  <svg
    viewBox="0 0 120 12"
    width={width}
    height={(width / 120) * 12}
    className={className}
    style={style}
    aria-hidden
  >
    <line x1="0" y1="6" x2="48" y2="6" stroke={GOLD} strokeWidth="0.8" />
    <line x1="72" y1="6" x2="120" y2="6" stroke={GOLD} strokeWidth="0.8" />
    <path
      d="M60 0.8 L65.2 6 L60 11.2 L54.8 6 Z"
      fill="none"
      stroke={GOLD}
      strokeWidth="0.9"
    />
    <circle cx="60" cy="6" r="1.6" fill={GOLD} />
    <circle cx="51" cy="6" r="0.9" fill={GOLD} />
    <circle cx="69" cy="6" r="0.9" fill={GOLD} />
  </svg>
);

export const Crest = ({ size = 38 }: { size?: number }) => (
  <svg
    viewBox="0 0 40 40"
    width={size}
    height={size}
    aria-hidden
    className="shrink-0"
  >
    <circle
      cx="20"
      cy="20"
      r="18.5"
      fill="none"
      stroke={GOLD}
      strokeWidth="0.8"
    />
    <circle
      cx="20"
      cy="20"
      r="15"
      fill="none"
      stroke="rgba(212,175,55,0.4)"
      strokeWidth="0.6"
    />
    <path
      d="M20 8 L27 20 L20 32 L13 20 Z"
      fill="none"
      stroke={GOLD}
      strokeWidth="0.9"
    />
    <path d="M20 13 L24 20 L20 27 L16 20 Z" fill={GOLD} />
  </svg>
);

/** A section heading: small-caps label, hairline, optional aside. */
export const SectionHead = ({
  label,
  aside,
  className = "",
}: {
  label: string;
  aside?: ReactNode;
  className?: string;
}) => (
  <div className={`flex min-h-[40px] items-center gap-4 ${className}`}>
    <span className="g-diamond !h-[5px] !w-[5px]" />
    <h2 className="g-sc shrink-0 text-[11px] g-gold">{label}</h2>
    <span className="g-rule-left min-w-[24px] flex-1" />
    {aside && (
      <span className="g-gara shrink-0 text-[15px] italic g-mute">{aside}</span>
    )}
  </div>
);

/**
 * Thin gold double frame with diamond corners. With `draw`, the hairlines
 * draw themselves from the middle out (scale only).
 */
export const Hairframe = ({
  draw = false,
  motionOn,
  gap = 6,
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
      <motion.div
        {...line("x")}
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: colour }}
      />
      <motion.div
        {...line("x")}
        className="absolute inset-x-0 bottom-0 h-px"
        style={{ background: colour }}
      />
      <motion.div
        {...line("y")}
        className="absolute inset-y-0 left-0 w-px"
        style={{ background: colour }}
      />
      <motion.div
        {...line("y")}
        className="absolute inset-y-0 right-0 w-px"
        style={{ background: colour }}
      />
      <motion.div
        initial={anim ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: delay + 0.45 }}
        className="absolute"
        style={{ inset: gap, border: `1px solid rgba(${rgb(colour)}, 0.3)` }}
      />
      {corners &&
        (
          [
            "-left-[4px] -top-[4px]",
            "-right-[4px] -top-[4px]",
            "-left-[4px] -bottom-[4px]",
            "-right-[4px] -bottom-[4px]",
          ] as const
        ).map((pos) => (
          <motion.span
            key={pos}
            initial={anim ? { opacity: 0, scale: 0.2 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: delay + 0.6 }}
            className={`absolute h-[9px] w-[9px] ${pos}`}
          >
            <span
              className="g-diamond absolute left-[1px] top-[1px]"
              style={{ background: colour }}
            />
          </motion.span>
        ))}
    </div>
  );
};

/** A slow gold sheen across a surface, once (or `repeat` times). */
export const Sheen = ({
  motionOn,
  delay = 0.8,
  repeat = 0,
  strength = 0.12,
}: {
  motionOn: boolean;
  delay?: number;
  repeat?: number;
  strength?: number;
}) =>
  motionOn ? (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      <motion.div
        className="absolute inset-y-[-20%] w-[38%]"
        style={{
          left: 0,
          background: `linear-gradient(100deg, transparent 0%, rgba(255,236,180,${strength}) 45%, rgba(255,250,230,${strength * 1.6}) 50%, rgba(255,236,180,${strength}) 55%, transparent 100%)`,
          rotate: 8,
        }}
        initial={{ x: "-120%" }}
        animate={{ x: "320%" }}
        transition={{
          duration: 2.4,
          ease: [0.45, 0, 0.25, 1],
          delay,
          repeat,
          repeatDelay: 5,
        }}
      />
    </div>
  ) : null;

/* ── Paddle badge: the team's bidding paddle with its code ────────────── */

export const PaddleBadge = ({
  team,
  helpers,
  size = 56,
  no,
}: {
  team: SiteTeam;
  helpers: SiteHelpers;
  size?: number;
  no?: number | null;
}) => {
  const colour = helpers.teamColour(team);
  const code = team.short;
  return (
    <svg
      viewBox="0 0 44 62"
      width={(size * 44) / 62}
      height={size}
      aria-hidden
      className="shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id="sg-gala-walnut" x1="0" x2="1">
          <stop offset="0" stopColor="#2a160e" />
          <stop offset="0.5" stopColor="#6b3d24" />
          <stop offset="1" stopColor="#2a160e" />
        </linearGradient>
      </defs>
      <rect
        x="18.5"
        y="38"
        width="7"
        height="23"
        rx="2.2"
        fill="url(#sg-gala-walnut)"
      />
      <rect x="17.5" y="38" width="9" height="3" rx="1" fill={GOLD} />
      <ellipse
        cx="22"
        cy="21"
        rx="20"
        ry="20"
        fill="#f4ecda"
        stroke={colour}
        strokeWidth="3.2"
      />
      <ellipse
        cx="22"
        cy="21"
        rx="15.5"
        ry="15.5"
        fill="none"
        stroke={GOLD}
        strokeWidth="0.8"
      />
      <text
        x="22"
        y={no != null ? 23.5 : 26.5}
        textAnchor="middle"
        fontFamily='"Bodoni Moda", Didot, Georgia, serif'
        fontWeight="700"
        fontSize={code.length > 2 ? 11.5 : 14.5}
        fill="#1b120e"
      >
        {code}
      </text>
      {no != null && (
        <text
          x="22"
          y="32"
          textAnchor="middle"
          fontFamily='"Jost", Futura, sans-serif'
          fontWeight="600"
          fontSize="5.4"
          letterSpacing="0.8"
          fill={colour}
        >
          {`Nº ${no}`}
        </text>
      )}
    </svg>
  );
};

/* ── The gavel and its block ──────────────────────────────────────────── */

/** The gavel, falling once onto its sound block when `strike` and motion allow. */
export const Gavel = ({
  motionOn,
  scale = 1,
  strike = true,
  delay = 0.4,
  ripple = GOLD,
}: {
  motionOn: boolean;
  scale?: number;
  strike?: boolean;
  delay?: number;
  ripple?: string;
}) => {
  const anim = motionOn && strike;
  const impact = delay + 0.62 * 0.55;
  return (
    <div
      style={{ width: 360 * scale, height: 240 * scale }}
      className="relative shrink-0"
      aria-hidden
    >
      <div
        className="absolute left-0 top-0"
        style={{
          width: 360,
          height: 240,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        {anim && (
          <div
            className="absolute"
            style={{ left: 125, top: 188, width: 0, height: 0 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute rounded-[50%]"
                style={{
                  left: -110,
                  top: -22,
                  width: 220,
                  height: 44,
                  border: `1px solid rgba(${rgb(ripple)}, ${0.85 - i * 0.2})`,
                }}
                initial={{ scale: 0.25, opacity: 0 }}
                animate={{ scale: [0.25, 1.9 + i * 0.5], opacity: [0.95, 0] }}
                transition={{
                  duration: 1.1 + i * 0.2,
                  ease: "easeOut",
                  delay: impact + i * 0.12,
                }}
              />
            ))}
            {Array.from({ length: 8 }).map((_, i) => (
              <span
                key={`s${i}`}
                className="absolute left-0 top-0"
                style={{ transform: `rotate(${-180 + i * 25.7}deg)` }}
              >
                <motion.span
                  className="absolute block h-px origin-left"
                  style={{
                    left: 18,
                    top: 0,
                    width: 34,
                    background:
                      "linear-gradient(90deg, rgba(255,240,200,0.95), rgba(212,175,55,0))",
                  }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{
                    scaleX: [0, 1, 1],
                    opacity: [0, 1, 0],
                    x: [0, 6, 16],
                  }}
                  transition={{
                    duration: 0.55,
                    ease: "easeOut",
                    delay: impact,
                  }}
                />
              </span>
            ))}
          </div>
        )}
        <svg
          viewBox="0 0 170 46"
          width="170"
          height="46"
          className="absolute"
          style={{ left: 40, top: 178 }}
        >
          <defs>
            <linearGradient id="sg-gala-block" x1="0" x2="1">
              <stop offset="0" stopColor="#1e0f09" />
              <stop offset="0.45" stopColor="#5a3220" />
              <stop offset="0.6" stopColor="#6e3f27" />
              <stop offset="1" stopColor="#1e0f09" />
            </linearGradient>
            <linearGradient id="sg-gala-blocktop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a5536" />
              <stop offset="1" stopColor="#4a2817" />
            </linearGradient>
          </defs>
          <path
            d="M2 12 L2 34 Q85 52 168 34 L168 12 Z"
            fill="url(#sg-gala-block)"
          />
          <path
            d="M2 27 Q85 45 168 27"
            fill="none"
            stroke={GOLD}
            strokeWidth="1.1"
            opacity="0.85"
          />
          <ellipse
            cx="85"
            cy="12"
            rx="83"
            ry="10"
            fill="url(#sg-gala-blocktop)"
            stroke={GOLD}
            strokeWidth="0.9"
          />
          <ellipse
            cx="85"
            cy="12"
            rx="56"
            ry="5.5"
            fill="none"
            stroke="rgba(255,225,170,0.18)"
            strokeWidth="0.8"
          />
        </svg>
        <motion.div
          className="absolute"
          style={{
            left: 87,
            top: 92,
            width: 260,
            height: 100,
            transformOrigin: "92.3% 50%",
          }}
          initial={anim ? { rotate: 40 } : false}
          animate={anim ? { rotate: [40, 36, 0, 5, 0] } : { rotate: 0 }}
          transition={
            anim
              ? {
                  duration: 0.62,
                  times: [0, 0.3, 0.55, 0.75, 1],
                  ease: [EASE, EASE_IN, "easeOut", "easeInOut"],
                  delay,
                }
              : undefined
          }
        >
          <svg viewBox="0 0 260 100" width="260" height="100">
            <defs>
              <linearGradient id="sg-gala-head" x1="0" x2="1">
                <stop offset="0" stopColor="#24120b" />
                <stop offset="0.35" stopColor="#7a4529" />
                <stop offset="0.55" stopColor="#8d5432" />
                <stop offset="1" stopColor="#24120b" />
              </linearGradient>
              <linearGradient id="sg-gala-handle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8a5434" />
                <stop offset="0.5" stopColor="#5a3220" />
                <stop offset="1" stopColor="#2a150c" />
              </linearGradient>
              <linearGradient id="sg-gala-brass" x1="0" x2="1">
                <stop offset="0" stopColor="#8f6d1f" />
                <stop offset="0.45" stopColor="#f1dc9c" />
                <stop offset="1" stopColor="#9c7a22" />
              </linearGradient>
            </defs>
            <rect
              x="66"
              y="45"
              width="186"
              height="10"
              rx="5"
              fill="url(#sg-gala-handle)"
            />
            <ellipse
              cx="250"
              cy="50"
              rx="8"
              ry="7.5"
              fill="url(#sg-gala-head)"
              stroke="url(#sg-gala-brass)"
              strokeWidth="1.2"
            />
            <rect
              x="64"
              y="42"
              width="10"
              height="16"
              rx="2"
              fill="url(#sg-gala-brass)"
            />
            <rect
              x="8"
              y="6"
              width="60"
              height="88"
              rx="9"
              fill="url(#sg-gala-head)"
            />
            <rect
              x="6"
              y="18"
              width="64"
              height="6"
              rx="1.5"
              fill="url(#sg-gala-brass)"
            />
            <rect
              x="6"
              y="76"
              width="64"
              height="6"
              rx="1.5"
              fill="url(#sg-gala-brass)"
            />
            <rect x="12" y="2" width="52" height="6" rx="3" fill="#2a150c" />
            <rect x="12" y="92" width="52" height="6" rx="3" fill="#2a150c" />
            <rect
              x="22"
              y="10"
              width="5"
              height="80"
              rx="2.5"
              fill="rgba(255,226,180,0.14)"
            />
          </svg>
        </motion.div>
      </div>
    </div>
  );
};

/** A tiny gavel glyph for inline use ("sold" marks). */
export const GavelGlyph = ({
  size = 14,
  className,
}: {
  size?: number;
  className?: string;
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    aria-hidden
  >
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <rect
        x="4.2"
        y="3.5"
        width="7"
        height="10"
        rx="1.4"
        transform="rotate(-45 7.7 8.5)"
      />
      <path d="M10.6 11.4 L19.5 20.3" />
      <path d="M3 21 H12" />
    </g>
  </svg>
);

/* ── Portrait under museum light ──────────────────────────────────────── */

export const Portrait = ({
  p,
  helpers,
  initialsClass = "text-6xl",
  plain = false,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  initialsClass?: string;
  plain?: boolean;
}) => (
  <div className="g-portrait g-monogram relative h-full w-full overflow-hidden">
    <PlayerPhoto
      player={p}
      src={helpers.photoUrl(p)}
      masked={false}
      initialsClassName={`g-serif italic !font-normal !opacity-100 g-goldtext ${initialsClass}`}
    />
    {!plain && (
      <>
        <div className="g-vignette pointer-events-none absolute inset-0" />
        <div className="g-beam pointer-events-none absolute inset-0" />
      </>
    )}
  </div>
);

/* ── The house: backdrop, header, footer ──────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

export const Shell = ({
  props,
  active,
  children,
}: {
  props: PageProps;
  /** The nav item to mark as current; null on pages outside the nav (the registration form). */
  active: NavKey | null;
  children: ReactNode;
}) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn: mo, data } = props;
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div className={`sg-gala ${mo ? "" : "g-still"}`}>
      <div className="g-bg pointer-events-none fixed inset-0" aria-hidden>
        <div className="g-drape g-drape-l" />
        <div className="g-drape g-drape-r" />
        <div
          className={`g-houselight absolute inset-x-[12%] top-0 h-[70%] ${mo ? "g-breathe" : ""}`}
        />
        <div className="g-grain" />
      </div>

      <header className="relative z-20">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pb-3 pt-5 md:px-10">
          <button
            type="button"
            onClick={helpers.go.tournaments}
            className="flex min-h-[44px] min-w-0 items-center gap-3 text-left"
            aria-label="CricBid, all tournaments"
          >
            <Crest size={36} />
            <span className="min-w-0">
              <span
                className="g-sc block text-[12px] g-gold"
                style={{ letterSpacing: "0.34em" }}
              >
                CricBid
              </span>
              <span className="g-gara block truncate text-[16px] italic g-mute">
                The house of evening sales
              </span>
            </span>
          </button>
          <nav aria-label="Site" className="-mx-1 flex items-center">
            {nav.map(([k, label, go], i) => (
              <span key={k} className="flex items-center">
                {i > 0 && (
                  <span
                    className="g-diamond mx-1 !h-[4px] !w-[4px] opacity-50"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={() => go()}
                  aria-current={active === k ? "page" : undefined}
                  className={`g-sc relative min-h-[44px] px-2.5 text-[11px] transition-colors sm:px-3.5 ${active === k ? "text-[#f1dc9c]" : "g-mute hover:text-[#f3ead8]"}`}
                >
                  {label}
                  {active === k && (
                    <motion.span
                      layoutId="sg-gala-nav"
                      className="absolute inset-x-2.5 bottom-[8px] flex items-center justify-center sm:inset-x-3.5"
                      transition={{ duration: 0.5, ease: EASE }}
                    >
                      <span className="h-px flex-1 bg-[#d4af37]" />
                      <span className="g-diamond mx-1 !h-[4px] !w-[4px]" />
                      <span className="h-px flex-1 bg-[#d4af37]" />
                    </motion.span>
                  )}
                </button>
              </span>
            ))}
          </nav>
        </div>
        <div className="g-rule mx-auto max-w-[1320px]" />
      </header>

      <main className="relative z-10 mx-auto max-w-[1320px] px-5 pb-10 pt-8 md:px-10 md:pt-12">
        {children}
      </main>

      <footer className="relative z-10 mx-auto max-w-[1320px] px-5 pb-28 md:px-10">
        <div className="g-rule mb-5" />
        <div className="flex flex-col items-center gap-3 text-center">
          <Ornament width={120} />
          <p className="g-sc text-[10px] g-mute">
            {data.tournament.name} · Sale conducted in Pts
          </p>
          <p className="g-gara text-[15px] italic g-mute">
            The result stands when the gavel falls.
          </p>
        </div>
      </footer>

      <PlayerSheet {...props} />
    </div>
  );
};

/** Page title block: kicker, a big Bodoni title, an italic line. */
export const Masthead = ({
  mo,
  kicker,
  title,
  line,
  aside,
}: {
  mo: boolean;
  kicker: ReactNode;
  title: ReactNode;
  line?: ReactNode;
  aside?: ReactNode;
}) => (
  <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      <motion.div
        {...rise(mo, 0.05)}
        className="g-sc flex items-center gap-3 text-[11px] g-gold"
      >
        {kicker}
      </motion.div>
      <div className="mt-3 overflow-hidden pb-[0.08em]">
        <motion.h1
          initial={mo ? { y: "105%" } : false}
          animate={{ y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
          className="g-serif text-[clamp(2.5rem,6.4vw,5.4rem)] leading-[1] tracking-[-0.01em]"
          style={{ fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {title}
        </motion.h1>
      </div>
      {line && (
        <motion.p
          {...rise(mo, 0.35)}
          className="g-gara mt-3 max-w-[52ch] text-[clamp(1.15rem,1.6vw,1.45rem)] italic g-mute"
        >
          {line}
        </motion.p>
      )}
    </div>
    {aside && (
      <motion.div {...rise(mo, 0.45)} className="shrink-0">
        {aside}
      </motion.div>
    )}
  </div>
);

/** A ruled figure: small-caps label over a Bodoni number. */
export const Figure = ({
  label,
  value,
  unit,
  className = "",
  warn = false,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  className?: string;
  warn?: boolean;
}) => (
  <div className={`min-w-0 ${className}`}>
    <div
      className={`g-sc truncate text-[10px] ${warn ? "text-[#e8957f]" : "g-mute"}`}
    >
      {label}
    </div>
    <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
      <span
        className={`g-serif g-num whitespace-nowrap text-[clamp(1.45rem,2.4vw,2.1rem)] leading-tight ${warn ? "text-[#e8957f]" : "g-price"}`}
        style={{ fontWeight: 500 }}
      >
        {value}
      </span>
      {unit && <span className="g-sc text-[10px] g-mute">{unit}</span>}
    </div>
  </div>
);

/** An empty catalogue page. */
export const EmptyNote = ({ title, line }: { title: string; line: string }) => (
  <div className="flex flex-col items-center py-20 text-center">
    <Ornament width={150} />
    <p
      className="g-serif mt-6 text-[clamp(1.6rem,3vw,2.2rem)] italic"
      style={{ fontWeight: 400 }}
    >
      {title}
    </p>
    <p className="g-gara mt-2 max-w-[38ch] text-[18px] italic g-mute">{line}</p>
    <Ornament width={150} className="mt-6" />
  </div>
);

/* ── A lot card (player) ──────────────────────────────────────────────── */

export const LotCard = ({
  p,
  helpers,
  mo,
  index = 0,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  mo: boolean;
  index?: number;
}) => {
  const colour = helpers.teamColour(p.teamName);
  return (
    <motion.button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      {...(index < 24 ? riseInView(mo, Math.min(index, 12) * 0.035) : {})}
      className="g-card group flex min-w-0 flex-col p-2.5 sm:p-3"
      aria-label={`Lot ${p.auctionSerialNumber}, ${p.name}`}
    >
      <div className="relative aspect-[4/5] w-full">
        <div className="absolute inset-[5px] overflow-hidden">
          <Portrait
            p={p}
            helpers={helpers}
            initialsClass="text-[clamp(2.6rem,6vw,4rem)]"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 border border-[rgba(212,175,55,0.35)]" />
        {p.state === "sold" && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 bg-[rgba(10,8,7,0.82)] px-2 py-1 text-[#f1dc9c]">
            <GavelGlyph size={12} />
            <span className="g-sc text-[9px]">Sold</span>
          </span>
        )}
        <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-baseline gap-1.5 whitespace-nowrap border border-[rgba(212,175,55,0.6)] bg-[#0d0908] px-3 py-1">
          <span className="g-sc text-[8.5px] g-gold">Lot</span>
          <span className="g-serif g-num text-[15px] leading-none">
            {pad2(p.auctionSerialNumber)}
          </span>
        </div>
      </div>
      <div className="mt-5 min-w-0 px-0.5 text-center">
        <div className="g-sc truncate text-[9px] g-mute">
          {joinParts([
            p.playerCategory && `Cat. ${p.playerCategory}`,
            p.skill,
          ]) || "\u00a0"}
        </div>
        <div
          className="g-serif mt-1 line-clamp-2 text-[clamp(1rem,1.5vw,1.2rem)] leading-[1.15]"
          style={{ fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {p.name}
        </div>
        <div className="g-rule mx-auto my-2 w-2/3" />
        {p.state === "sold" ? (
          <div className="min-w-0">
            <div className="flex items-center justify-center gap-1.5 text-[14px]">
              <span
                className="h-[7px] w-[7px] shrink-0 rotate-45"
                style={{ background: colour }}
              />
              <span className="g-gara truncate italic text-[rgba(243,234,216,0.85)]">
                {p.teamName}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-center gap-1">
              <span
                className="g-serif g-num g-price text-[18px] leading-tight"
                style={{ fontWeight: 500 }}
              >
                {helpers.formatPts(p.amtSold ?? 0)}
              </span>
              <span className="g-sc text-[8.5px] g-mute">Pts</span>
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <div
              className={`g-gara text-[14px] italic ${p.state === "unsold" ? "text-[rgba(243,234,216,0.72)]" : "g-gold"}`}
            >
              {p.state === "unsold" ? "Passed · unsold" : STATE_LABEL[p.state]}
            </div>
            <div className="mt-0.5 flex items-baseline justify-center gap-1">
              <span className="g-sc text-[8.5px] g-mute">Base</span>
              <span
                className="g-serif g-num text-[18px] leading-tight text-[rgba(243,234,216,0.82)]"
                style={{ fontWeight: 500 }}
              >
                {helpers.formatPts(p.basePrice)}
              </span>
              <span className="g-sc text-[8.5px] g-mute">Pts</span>
            </div>
          </div>
        )}
      </div>
    </motion.button>
  );
};

/* ── The catalogue entry (player detail sheet) ────────────────────────── */

/** "Batsman, aged 23, of Pune", leaving out whatever is not known. */
const describe = (p: SitePlayer) => {
  const line = joinParts(
    [
      p.skill,
      typeof p.age === "number" && p.age > 0 && `aged ${p.age}`,
      p.city && `of ${p.city}`,
    ],
    ", ",
  );
  return line ? line[0].toUpperCase() + line.slice(1) : "";
};

const useIsWide = () => {
  const q = "(min-width: 768px)";
  const [wide, setWide] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia(q).matches,
  );
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
};

export const PlayerSheet = ({
  selectedPlayer: p,
  helpers,
  motionOn: mo,
  data,
}: PageProps) => {
  const wide = useIsWide();
  const team = p?.teamId
    ? (data.teams.find((t) => t._id === p.teamId) ?? null)
    : null;
  const no = team ? paddleNo(data.teams, team._id) : null;
  const particulars = p
    ? (
        [
          ["Batting", p.battingStyle],
          ["Bowling", p.bowlingStyle],
          ["Form", p.form],
        ] as const
      ).filter(([, v]) => v && v.trim())
    : [];
  const from = wide
    ? { opacity: 0, y: 24, scale: 0.98 }
    : { opacity: 1, y: "100%" };
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="sheet"
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={{ duration: 0.35 }}
        >
          <button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            onClick={() => helpers.openPlayer(null)}
            className="absolute inset-0 cursor-default bg-[rgba(5,3,3,0.78)] backdrop-blur-[3px]"
          />
          <motion.div
            key={p._id}
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, lot ${p.auctionSerialNumber}`}
            className="g-sheet relative max-h-[90vh] w-full overflow-y-auto overflow-x-hidden md:max-w-[860px]"
            initial={mo ? from : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              mo
                ? { ...from, transition: { duration: 0.3, ease: EASE } }
                : { opacity: 0 }
            }
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div
              className="pointer-events-none absolute inset-[8px] border border-[rgba(212,175,55,0.22)] md:inset-[10px]"
              aria-hidden
            />
            <div
              className="g-houselight absolute inset-x-[10%] top-0 h-[60%]"
              aria-hidden
            />
            <button
              type="button"
              onClick={() => helpers.openPlayer(null)}
              aria-label="Close the catalogue entry"
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(212,175,55,0.5)] bg-[rgba(10,8,7,0.7)] text-[#f1dc9c] transition-colors hover:border-[#d4af37] hover:bg-[rgba(212,175,55,0.12)]"
            >
              <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden>
                <path
                  d="M4 4 L16 16 M16 4 L4 16"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <div className="relative grid gap-7 px-6 pb-8 pt-8 md:grid-cols-[280px_minmax(0,1fr)] md:gap-10 md:p-12">
              {/* Portrait, hung and lit */}
              <div className="relative mx-auto aspect-[4/5] w-[min(62vw,240px)] md:w-full">
                <div className="absolute inset-[9px] overflow-hidden">
                  <motion.div
                    className="h-full w-full"
                    initial={mo ? { scale: 1.08, opacity: 0 } : false}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1, ease: EASE, delay: 0.1 }}
                  >
                    <Portrait
                      p={p}
                      helpers={helpers}
                      initialsClass="text-[clamp(4rem,10vw,6.5rem)]"
                    />
                  </motion.div>
                </div>
                <Hairframe draw motionOn={mo} gap={5} delay={0.1} />
                <div className="absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-baseline gap-2 whitespace-nowrap border border-[rgba(212,175,55,0.6)] bg-[#0d0908] px-4 py-1.5">
                  <span className="g-sc text-[9.5px] g-gold">Lot</span>
                  <span className="g-serif g-num text-[20px] leading-none">
                    {pad2(p.auctionSerialNumber)}
                  </span>
                </div>
              </div>

              {/* The entry */}
              <div className="min-w-0 pt-2 md:pt-0">
                <motion.div
                  {...rise(mo, 0.2, 10)}
                  className="g-sc flex flex-wrap items-center gap-x-3 gap-y-1 pr-12 text-[10.5px]"
                >
                  <span className="g-gold">Lot {p.auctionSerialNumber}</span>
                  {p.playerCategory && (
                    <>
                      <span className="g-diamond !h-[5px] !w-[5px]" />
                      <span className="g-mute">
                        Category {p.playerCategory}
                      </span>
                    </>
                  )}
                </motion.div>
                <motion.h2
                  {...rise(mo, 0.28, 14)}
                  className="g-serif mt-2 pr-10 text-[clamp(2rem,4.2vw,3.1rem)] leading-[1.04] md:pr-6"
                  style={{ fontWeight: 500, overflowWrap: "anywhere" }}
                >
                  {p.name}
                </motion.h2>
                {describe(p) && (
                  <motion.p
                    {...rise(mo, 0.36, 10)}
                    className="g-gara mt-1.5 text-[1.3rem] italic g-mute"
                  >
                    {describe(p)}
                  </motion.p>
                )}

                {particulars.length > 0 && (
                  <motion.dl
                    {...rise(mo, 0.44, 10)}
                    className="mt-5 border-t border-[rgba(212,175,55,0.22)]"
                  >
                    {particulars.map(([k, v]) => (
                      <div
                        key={k}
                        className="flex items-baseline gap-4 border-b border-[rgba(212,175,55,0.14)] py-2.5"
                      >
                        <dt className="g-sc w-[76px] shrink-0 text-[9.5px] g-gold">
                          {k}
                        </dt>
                        <dd className="g-gara min-w-0 text-[1.15rem] text-[rgba(243,234,216,0.88)]">
                          {v}
                        </dd>
                      </div>
                    ))}
                  </motion.dl>
                )}

                <motion.div {...rise(mo, 0.55, 10)} className="mt-6">
                  {p.state === "sold" ? (
                    <div className="relative overflow-hidden border border-[rgba(212,175,55,0.45)] bg-[rgba(212,175,55,0.05)] p-4 sm:p-5">
                      <Sheen motionOn={mo} delay={0.9} strength={0.1} />
                      <div className="g-sc flex items-center gap-2 text-[10px] text-[#f1dc9c]">
                        <GavelGlyph size={14} /> Sold
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                        <span className="g-gara text-[1.2rem] italic g-mute">
                          to
                        </span>
                        {team && (
                          <PaddleBadge
                            team={team}
                            helpers={helpers}
                            size={40}
                          />
                        )}
                        <span
                          className="g-serif min-w-0 text-[1.35rem] leading-tight"
                          style={{ fontWeight: 500, overflowWrap: "anywhere" }}
                        >
                          {p.teamName}
                        </span>
                        {no && (
                          <span className="g-sc text-[9.5px] g-gold">
                            Paddle {no}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-baseline gap-3">
                        <span className="g-gara text-[1.2rem] italic g-mute">
                          for
                        </span>
                        <span
                          className="g-serif g-num g-price text-[clamp(2.4rem,5vw,3.4rem)] leading-none"
                          style={{ fontWeight: 500 }}
                        >
                          {helpers.formatPts(p.amtSold ?? 0)}
                        </span>
                        <span className="g-sc text-[11px] g-mute">Pts</span>
                      </div>
                    </div>
                  ) : p.state === "unsold" ? (
                    <div className="border border-[rgba(243,234,216,0.2)] p-4 sm:p-5">
                      <div className="g-serif text-[2.4rem] italic leading-none text-[rgba(243,234,216,0.85)]">
                        Passed
                      </div>
                      <p className="g-gara mt-2 text-[1.1rem] italic g-mute">
                        Unsold this round · base price{" "}
                        <span className="g-num not-italic text-[#f3ead8]">
                          {helpers.formatPts(p.basePrice)} Pts
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="border border-[rgba(212,175,55,0.3)] p-4 sm:p-5">
                      <div className="g-sc text-[10px] g-gold">
                        Yet to bid · to be offered
                      </div>
                      <div className="mt-2 flex items-baseline gap-3">
                        <span className="g-gara text-[1.2rem] italic g-mute">
                          opening at
                        </span>
                        <span
                          className="g-serif g-num g-price text-[clamp(2.2rem,4.6vw,3rem)] leading-none"
                          style={{ fontWeight: 500 }}
                        >
                          {helpers.formatPts(p.basePrice)}
                        </span>
                        <span className="g-sc text-[11px] g-mute">Pts</span>
                      </div>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  {...rise(mo, 0.62, 8)}
                  className="mt-6 flex flex-wrap items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => helpers.openPlayer(null)}
                    className="g-btn-ghost g-sc text-[10.5px]"
                  >
                    Return to the catalogue
                  </button>
                  {team && (
                    <button
                      type="button"
                      onClick={() => {
                        helpers.openPlayer(null);
                        helpers.go.team(team._id);
                      }}
                      className="g-back g-gara px-2 text-[1.1rem] italic"
                    >
                      See {team.short}'s squad →
                    </button>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
