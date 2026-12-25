import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import "./arena-site.css";

/* ── Constants and small helpers ──────────────────────────────────────── */

export const LIME = "#a3e635";
export const LIME_RGB = "163, 230, 53";
export const SKY = "#38bdf8";
export const SLATE = "#94a3b8";
export const ROSE = "#fb7185";
export const FONTS = ["Russo+One", "Chakra+Petch:wght@500;600;700", "Saira+Condensed:wght@600;700;800"];
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_SNAP: [number, number, number, number] = [0.2, 0.9, 0.25, 1];

export const cssVars = (v: Record<string, string | number>) => v as unknown as CSSProperties;

/** Readable text colour on top of a team colour. */
export const ink = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => Number(n.trim()));
  const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return l > 0.6 ? "#07090c" : "#ffffff";
};

/** Darken a hex towards black, for gradients. */
export const shade = (hex: string, k: number) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => Number(n.trim()));
  return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
};

/** First name(s) small, surname big. */
export const splitName = (name: string): [string, string] => {
  const w = (name || "").trim().split(/\s+/);
  if (w.length < 2) return ["", w[0] || ""];
  return [w.slice(0, -1).join(" "), w[w.length - 1]];
};

/** Font size so an uppercase Russo One line of `text` fits `width` px. */
export const fitPx = (text: string, max: number, width: number, min = 14, k = 0.74) =>
  Math.max(min, Math.min(max, width / Math.max(1, (text || "").length * k)));

export const pad2 = (n: number) => String(n).padStart(2, "0");

export const initialsOf = (name: string) =>
  (name || "CB")
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w[0] || ""))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export const STATUS: Record<TournamentStatus, { label: string; colour: string }> = {
  live: { label: "Auction live", colour: LIME },
  upcoming: { label: "Upcoming", colour: SKY },
  completed: { label: "Completed", colour: SLATE },
};

export const useWide = (q = "(min-width: 640px)") => {
  const [wide, setWide] = useState(() => (typeof window === "undefined" ? true : window.matchMedia(q).matches));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [q]);
  return wide;
};

/** Entrance: slide in from the left, staggered by index. */
export const enter = (motionOn: boolean, i = 0, x = -28) => ({
  initial: motionOn ? { opacity: 0, x } : false,
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.5, delay: Math.min(i, 14) * 0.045, ease: EASE_OUT },
});

/* ── Role icons ──────────────────────────────────────────────────────── */

export type RoleKey = "bat" | "bowl" | "all" | "keep" | "none";

export const roleOf = (skill?: string): RoleKey => {
  const s = (skill || "").toLowerCase();
  if (s.includes("keep")) return "keep";
  if (s.includes("all")) return "all";
  if (/bowl|spin|pace|seam|fast/.test(s)) return "bowl";
  if (s.includes("bat")) return "bat";
  return "none";
};

const Bat = () => (
  <g transform="rotate(40 12 12)">
    <rect x="9.3" y="8.2" width="5.4" height="13.4" rx="1.4" fill="currentColor" />
    <rect x="11.15" y="1.6" width="1.7" height="7.2" rx="0.6" fill="currentColor" />
  </g>
);
const Ball = ({ cx = 12, cy = 12, r = 7 }: { cx?: number; cy?: number; r?: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="currentColor" />
    <path d={`M${cx - r * 0.55} ${cy - r * 0.8} C ${cx - r * 0.05} ${cy - r * 0.3}, ${cx - r * 0.05} ${cy + r * 0.3}, ${cx - r * 0.55} ${cy + r * 0.8}`} stroke="#0a0c0f" strokeWidth="1.2" fill="none" strokeDasharray="1.4 1.2" />
    <path d={`M${cx + r * 0.55} ${cy - r * 0.8} C ${cx + r * 0.05} ${cy - r * 0.3}, ${cx + r * 0.05} ${cy + r * 0.3}, ${cx + r * 0.55} ${cy + r * 0.8}`} stroke="#0a0c0f" strokeWidth="1.2" fill="none" strokeDasharray="1.4 1.2" />
  </g>
);

export const RoleIcon = ({ role, style }: { role: RoleKey; style?: CSSProperties }) => (
  <svg viewBox="0 0 24 24" style={style} aria-hidden>
    {role === "bat" && <Bat />}
    {role === "bowl" && <Ball />}
    {role === "all" && (
      <>
        <g transform="translate(-2.2 0.6) scale(0.92)">
          <Bat />
        </g>
        <Ball cx={17.6} cy={17} r={4.4} />
      </>
    )}
    {role === "keep" && (
      <path
        fill="currentColor"
        d="M7.2 21.5v-6.3L5 10.4a1.5 1.5 0 0 1 2.7-1.3l1.6 3.1V4.6a1.4 1.4 0 0 1 2.8 0v6.2-7.5a1.4 1.4 0 0 1 2.8 0v7.5-6a1.4 1.4 0 0 1 2.8 0v6.9-4.2a1.3 1.3 0 0 1 2.6 0v7.3c0 3.9-2.6 6.7-6.3 6.7Z"
      />
    )}
    {role === "none" && <path fill="currentColor" d="M12 3l2.6 6.1 6.4.5-4.9 4.2 1.5 6.4L12 16.8l-5.6 3.4 1.5-6.4L3 9.6l6.4-.5Z" />}
  </svg>
);

export const RoleHex = ({ role, size, colour = LIME }: { role: RoleKey; size: number; colour?: string }) => (
  <div className="a-hex relative flex shrink-0 items-center justify-center" style={{ width: size * 1.12, height: size, background: colour }}>
    <div className="a-hex absolute flex items-center justify-center" style={{ inset: Math.max(2, size * 0.07), background: "#0b0e12" }}>
      <RoleIcon role={role} style={{ width: size * 0.56, height: size * 0.56, color: colour }} />
    </div>
  </div>
);

/** Hex badge with text inside (tournament initials, team code, category). */
export const HexBadge = ({ text, size, colour = LIME, fill = "#0b0e12", textColour, className }: { text: string; size: number; colour?: string; fill?: string; textColour?: string; className?: string }) => (
  <div className={`a-hex relative flex shrink-0 items-center justify-center ${className ?? ""}`} style={{ width: size * 1.12, height: size, background: colour }} aria-hidden>
    <div className="a-hex absolute flex items-center justify-center" style={{ inset: Math.max(2, size * 0.07), background: fill }}>
      <span className="a-display leading-none" style={{ fontSize: size * (text.length > 2 ? 0.3 : 0.38), color: textColour ?? colour }}>
        {text}
      </span>
    </div>
  </div>
);

export const TeamHex = ({ team, helpers, size }: { team: SiteTeam; helpers: SiteHelpers; size: number }) => {
  const c = helpers.teamColour(team);
  return <HexBadge text={team.short} size={size} colour={c} fill={`linear-gradient(160deg, ${c}, ${shade(c, 0.45)})`} textColour={ink(c)} />;
};

/* ── Chevrons, energy bars, frames ───────────────────────────────────── */

export const Chevrons = ({ className, colour = LIME, size = 14, reverse, style }: { className?: string; colour?: string; size?: number; reverse?: boolean; style?: CSSProperties }) => (
  <div className={`a-chevrons ${reverse ? "a-rev" : ""} ${className ?? ""}`} style={{ color: colour, ...cssVars({ "--chev": `${size}px` }), ...style }} aria-hidden>
    <div className="a-chev-track" />
  </div>
);

export const EnergyBar = ({ share, colour, height = 6, motionOn, delay = 0, className }: { share: number; colour: string; height?: number; motionOn: boolean; delay?: number; className?: string }) => (
  <div className={`a-slant relative overflow-hidden ${className ?? ""}`} style={{ height, background: "rgba(255,255,255,0.08)", ...cssVars({ "--s": `${Math.max(3, height * 0.7)}px` }) }} aria-hidden>
    <motion.div
      className="absolute inset-0 origin-left"
      style={{ background: `linear-gradient(90deg, rgba(${rgb(colour)},0.45), ${colour})` }}
      initial={motionOn ? { scaleX: 0 } : false}
      animate={{ scaleX: Math.max(0, Math.min(1, share)) }}
      transition={{ duration: 0.9, delay, ease: EASE_OUT }}
    />
    <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, transparent 0 10px, rgba(9,11,14,0.85) 10px 12px)" }} />
  </div>
);

/** Squad pips: one slanted cell per slot. */
export const Pips = ({ filled, total, colour, motionOn }: { filled: number; total: number; colour: string; motionOn: boolean }) => (
  <div className="flex gap-[3px]" aria-hidden>
    {Array.from({ length: total }, (_, i) => (
      <motion.span
        key={i}
        className="a-slant block h-[9px] flex-1"
        style={{ background: i < filled ? colour : "rgba(255,255,255,0.09)", ...cssVars({ "--s": "3px" }) }}
        initial={motionOn && i < filled ? { opacity: 0, scaleY: 0.2 } : false}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{ duration: 0.3, delay: 0.3 + i * 0.04 }}
      />
    ))}
  </div>
);

type Shape = "chamfer" | "chamfer-r" | "slant" | "slant-l";

/** A clipped panel with a visible edge: the edge is the outer box, the fill the inner one. */
export const Frame = ({
  shape = "chamfer",
  edge = "rgba(255,255,255,0.11)",
  fill = "linear-gradient(160deg, #14181d, #0e1115)",
  cut = 14,
  bw = 1.5,
  className,
  innerClassName,
  style,
  children,
}: {
  shape?: Shape;
  edge?: string;
  fill?: string;
  cut?: number;
  bw?: number;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => {
  const v = shape.startsWith("slant") ? "--s" : "--c";
  return (
    <div className={`a-${shape} ${className ?? ""}`} style={{ padding: bw, background: edge, ...cssVars({ [v]: `${cut}px` }), ...style }}>
      <div className={`a-${shape} relative h-full ${innerClassName ?? ""}`} style={{ background: fill, ...cssVars({ [v]: `${Math.max(1, cut - bw * 0.6)}px` }) }}>
        {children}
      </div>
    </div>
  );
};

export const LiveDot = ({ size = 7 }: { size?: number }) => <span className="a-live-dot inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: "#f43f5e", boxShadow: "0 0 10px rgba(244,63,94,0.8)" }} />;

/** Slanted status tag. */
export const StatusTag = ({ status, big }: { status: TournamentStatus; big?: boolean }) => {
  const s = STATUS[status];
  return (
    <span className="a-slant a-label inline-flex shrink-0 items-center gap-1.5" style={{ background: status === "live" ? LIME : `rgba(${rgb(s.colour)},0.16)`, color: status === "live" ? "#07090c" : s.colour, fontSize: big ? 12 : 10, letterSpacing: "0.16em", padding: big ? "6px 18px" : "4px 14px", ...cssVars({ "--s": "8px" }) }}>
      {status === "live" && <span className="a-live-dot inline-block h-1.5 w-1.5 rounded-full bg-[#07090c]" />}
      {s.label}
    </span>
  );
};

/** Section heading: lime dash, label, rule, optional right side. */
export const SectionHead = ({ label, right, className }: { label: string; right?: ReactNode; className?: string }) => (
  <div className={`a-label flex items-center gap-3 text-[11px] sm:text-xs ${className ?? ""}`} style={{ color: "var(--dim)" }}>
    <span className="shrink-0" style={{ width: 18, height: 2, background: LIME }} />
    <h2 className="shrink-0 text-white">{label}</h2>
    <span className="h-px min-w-4 flex-1 bg-white/10" />
    {right && <span className="shrink-0">{right}</span>}
  </div>
);

/** Page title block: small lime kicker, huge two-tone display line. */
export const PageTitle = ({ kicker, lead, accent, sub, motionOn }: { kicker: ReactNode; lead: string; accent: string; sub?: ReactNode; motionOn: boolean }) => (
  <div className="relative">
    <motion.div className="a-label flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs" style={{ color: LIME }} {...enter(motionOn, 0, -16)}>
      {kicker}
    </motion.div>
    <div className="overflow-hidden">
      <motion.h1
        className="a-display mt-2 uppercase leading-[0.95] text-white"
        style={{ fontSize: "clamp(34px, 7.4vw, 84px)" }}
        initial={motionOn ? { y: "105%" } : false}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
      >
        {lead} <span style={{ color: LIME }}>{accent}</span>
      </motion.h1>
    </div>
    {sub && (
      <motion.div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" style={{ color: "var(--dim)" }} {...enter(motionOn, 3, -16)}>
        {sub}
      </motion.div>
    )}
  </div>
);

/** Caster-style call-out: a lime "caster" plate and a line of commentary. */
export const CasterCall = ({ tag = "Caster call", children, motionOn, className }: { tag?: string; children: ReactNode; motionOn: boolean; className?: string }) => (
  <motion.div className={`flex min-w-0 items-stretch ${className ?? ""}`} {...enter(motionOn, 2, -40)}>
    <div className="a-slant-l a-label relative z-[1] flex shrink-0 items-center gap-2 py-2 pl-3 pr-6 text-[10px] text-[#07090c] sm:pl-4 sm:pr-7 sm:text-[11px]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "12px" }) }}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
        <path fill="currentColor" d="M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.92V21h3v2H8v-2h3v-3.08A7 7 0 0 1 5 11Z" />
      </svg>
      <span className="hidden min-[420px]:inline">{tag}</span>
    </div>
    <div className="a-slant-l relative -ml-3 flex min-w-0 flex-1 items-center overflow-hidden py-2 pl-6 pr-6 sm:pr-8" style={{ background: "linear-gradient(100deg, rgba(24,28,34,0.95), rgba(14,17,21,0.7))", ...cssVars({ "--s": "12px" }) }}>
      <div className="a-scanlines absolute inset-0" />
      <motion.p
        className="relative min-w-0 text-[13px] font-semibold leading-snug text-white sm:text-[15px]"
        initial={motionOn ? { clipPath: "inset(0 100% 0 0)" } : false}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 0.9, delay: 0.35, ease: [0.5, 0, 0.2, 1] }}
      >
        {children}
      </motion.p>
    </div>
  </motion.div>
);

/** Stat tile: label on top, big condensed number below. */
export const StatTile = ({ label, value, unit, accent, children, motionOn, i = 0 }: { label: string; value: ReactNode; unit?: string; accent?: string; children?: ReactNode; motionOn: boolean; i?: number }) => (
  <motion.div className="min-w-0" {...enter(motionOn, i, -20)}>
    <Frame shape="slant" cut={12} fill="linear-gradient(110deg, rgba(24,28,34,0.95), rgba(14,17,21,0.92))" className="h-full">
      <div className="px-5 py-3 sm:px-6">
        <div className="a-label truncate text-[10px] sm:text-[11px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
          {label}
        </div>
        <div className="mt-1 flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="a-num text-[28px] leading-none sm:text-[34px]" style={{ color: accent ?? "#fff" }}>
            {value}
          </span>
          {unit && (
            <span className="a-display text-[11px] sm:text-xs" style={{ color: LIME }}>
              {unit}
            </span>
          )}
        </div>
        {children}
      </div>
    </Frame>
  </motion.div>
);

/** Primary (lime) and secondary (outline) action buttons. */
export const ActionButton = ({ children, onClick, primary, className }: { children: ReactNode; onClick: () => void; primary?: boolean; className?: string }) => (
  <button type="button" onClick={onClick} className={`a-hover group inline-flex min-h-[44px] ${className ?? ""}`}>
    <span className="a-lift block w-full">
      {primary ? (
        <span className="a-slant a-label relative flex min-h-[44px] items-center justify-center gap-2 overflow-hidden px-7 text-[12px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "12px" }) }}>
          <span className="a-sweep absolute inset-y-0 left-0 w-1/3" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)" }} />
          <span className="relative flex items-center gap-2">{children}</span>
        </span>
      ) : (
        <Frame shape="slant" cut={12} edge="rgba(255,255,255,0.28)" fill="rgba(12,14,18,0.92)">
          <span className="a-label flex min-h-[41px] items-center justify-center gap-2 px-7 text-[12px] text-white" style={{ letterSpacing: "0.18em" }}>
            {children}
          </span>
        </Frame>
      )}
    </span>
  </button>
);

export const BackButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="a-hover a-label -ml-1 inline-flex min-h-[40px] items-center gap-2 px-1 text-[11px] text-white/70 hover:text-white" style={{ letterSpacing: "0.18em" }}>
    <svg viewBox="0 0 24 24" className="a-go h-4 w-4 rotate-180" aria-hidden>
      <path fill="currentColor" d="M4 4h5l7 8-7 8H4l7-8Z" opacity="0.55" />
      <path fill="currentColor" d="M11 4h5l7 8-7 8h-5l7-8Z" />
    </svg>
    {label}
  </button>
);

/** Chevron arrow used on "open" affordances. */
export const GoArrow = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`a-go h-4 w-4 ${className ?? ""}`} aria-hidden>
    <path fill="currentColor" d="M2 4h5l7 8-7 8H2l7-8Z" opacity="0.5" />
    <path fill="currentColor" d="M9 4h5l7 8-7 8H9l7-8Z" />
  </svg>
);

/* ── Search + segmented filters ──────────────────────────────────────── */

export const SearchBox = ({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) => (
  <Frame shape="chamfer" cut={12} edge={value ? `rgba(${LIME_RGB},0.6)` : "rgba(255,255,255,0.16)"} fill="rgba(12,14,18,0.95)" className="min-w-0 flex-1">
    <label className="flex min-h-[46px] items-center gap-3 px-4">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" style={{ color: LIME }} aria-hidden>
        <path fill="none" stroke="currentColor" strokeWidth="2.4" d="M10.5 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm5.2 12.2L21 21" />
      </svg>
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="a-search min-w-0 flex-1 bg-transparent py-2 text-[15px] font-semibold text-white outline-none"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} className="a-label -mr-2 flex h-10 w-10 shrink-0 items-center justify-center text-white/70 hover:text-white" aria-label="Clear search">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  </Frame>
);

export const Segments = <K extends string>({ items, value, onChange, label }: { items: { key: K; label: string; count?: number; colour?: string }[]; value: K; onChange: (k: K) => void; label: string }) => (
  <div role="group" aria-label={label} className="a-noscroll -mx-1 flex gap-1 overflow-x-auto px-1 py-1">
    {items.map((it) => {
      const on = it.key === value;
      return (
        <button key={it.key} type="button" aria-pressed={on} onClick={() => onChange(it.key)} className="group shrink-0">
          <span
            className="a-slant a-label flex min-h-[40px] items-center gap-2 px-5 text-[11px] transition-colors"
            style={{ background: on ? LIME : "rgba(255,255,255,0.06)", color: on ? "#07090c" : "rgba(241,245,249,0.85)", letterSpacing: "0.14em", ...cssVars({ "--s": "10px" }) }}
          >
            {it.colour && !on && <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: it.colour }} />}
            {it.label}
            {it.count !== undefined && (
              <span className="a-num text-[15px] leading-none" style={{ color: on ? "#07090c" : LIME }}>
                {it.count}
              </span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

/* ── Player card ─────────────────────────────────────────────────────── */

/** Only the first cards of a long list slide in; the rest are simply there. */
export const STAGGER_CAP = 24;

export const playerEdge = (p: SitePlayer, helpers: SiteHelpers) => (p.state === "sold" ? helpers.teamColour(p.teamName) : p.state === "unsold" ? "rgba(148,163,184,0.45)" : `rgba(${LIME_RGB},0.55)`);

export const PlayerCard = ({ p, helpers, motionOn, i = 0 }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean; i?: number }) => {
  const sold = p.state === "sold";
  const unsold = p.state === "unsold";
  const edge = playerEdge(p, helpers);
  const tint = sold ? edge : unsold ? SLATE : LIME;
  return (
    <motion.div className="min-w-0" initial={motionOn && i < STAGGER_CAP ? { opacity: 0, y: 24 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: i * 0.03, ease: EASE_OUT }}>
      <button type="button" onClick={() => helpers.openPlayer(p)} className="a-hover group block w-full text-left" aria-label={`${p.name}, ${p.state === "sold" ? `sold to ${p.teamName}` : STATE_LABEL[p.state]}`}>
        <div className="a-lift">
          <Frame shape="chamfer" cut={16} edge={edge} bw={2} fill="#0d1014">
            <div className="relative aspect-[4/5] overflow-hidden">
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 30%, rgba(${rgb(sold ? edge : unsold ? SLATE : LIME)},0.28), transparent 70%), linear-gradient(180deg,#171b21,#0b0d10)` }} />
              <div className="a-display absolute -right-1 top-1 select-none leading-none text-white/[0.06]" style={{ fontSize: 96 }} aria-hidden>
                {pad2(p.auctionSerialNumber)}
              </div>
              <div className="absolute inset-0" style={unsold ? { filter: "grayscale(1) brightness(0.72)" } : undefined}>
                <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="a-display text-[64px] text-white !opacity-70" />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: "linear-gradient(0deg, rgba(8,10,13,0.95), rgba(8,10,13,0))" }} />
              <div className="a-scanlines absolute inset-0 opacity-60" />
              <div className="a-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3" style={{ background: `linear-gradient(90deg, transparent, rgba(${rgb(tint)},0.45), transparent)` }} />
              <div className="absolute left-0 top-0 pl-2.5">
                <div className="a-slant-l a-label py-1 pl-2.5 pr-4 text-[10px]" style={{ background: sold ? edge : unsold ? SLATE : LIME, color: sold ? ink(edge) : "#07090c", letterSpacing: "0.16em", ...cssVars({ "--s": "8px" }) }}>
                  #{pad2(p.auctionSerialNumber)}
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-2.5 pb-2.5">
                <RoleHex role={roleOf(p.skill)} size={30} colour={unsold ? SLATE : LIME} />
                {p.playerCategory && (
                  <span className="a-slant a-display max-w-[60%] truncate px-3 py-0.5 text-[13px] uppercase text-white" style={{ background: "rgba(10,12,15,0.85)", ...cssVars({ "--s": "7px" }) }}>
                    {p.playerCategory}
                  </span>
                )}
              </div>
            </div>
            <div className="px-3 pb-3 pt-2.5">
              <div className="a-display truncate text-[15px] uppercase leading-tight text-white sm:text-base">{p.name}</div>
              <div className="a-label mt-0.5 min-h-[15px] truncate text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.12em" }}>
                {joinParts([p.skill, p.age ? `${p.age} yrs` : ""])}
              </div>
              <div className="mt-2 border-t border-white/[0.08] pt-2">
                {sold ? (
                  <>
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="a-slant inline-block h-2.5 w-3 shrink-0" style={{ background: edge, ...cssVars({ "--s": "3px" }) }} />
                      <span className="truncate text-[12px] font-semibold text-white/85">{p.teamName}</span>
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1">
                      <span className="a-num text-[24px] leading-none text-white">{helpers.formatPts(p.amtSold ?? 0)}</span>
                      <span className="a-display text-[10px]" style={{ color: LIME }}>
                        PTS
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="a-label text-[10px]" style={{ color: unsold ? ROSE : LIME, letterSpacing: "0.14em" }}>
                      {STATE_LABEL[p.state]}
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1 whitespace-nowrap">
                      <span className="a-label text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.12em" }}>
                        Base
                      </span>
                      <span className="a-num text-[24px] leading-none text-white/90">{helpers.formatPts(p.basePrice)}</span>
                      <span className="a-display text-[10px]" style={{ color: LIME }}>
                        PTS
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </Frame>
        </div>
      </button>
    </motion.div>
  );
};

/** Grid used by every player listing. */
export const PlayerGrid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 xl:grid-cols-6">{children}</div>;

/** Empty state: chevrons, a display line and an optional action. */
export const EmptyState = ({ title, body, action }: { title: string; body: string; action?: ReactNode }) => (
  <Frame shape="chamfer" cut={20} edge="rgba(255,255,255,0.1)" fill="linear-gradient(160deg, rgba(20,24,29,0.9), rgba(12,14,18,0.9))" className="mt-6">
    <div className="a-hexgrid absolute inset-0 opacity-70" />
    <div className="relative flex flex-col items-center px-6 py-14 text-center">
      <div className="flex w-full items-center justify-center gap-4">
        <Chevrons className="h-3 max-w-[140px] flex-1" style={{ transform: "scaleX(-1)", opacity: 0.7 }} size={12} />
        <HexBadge text="0" size={46} />
        <Chevrons className="h-3 max-w-[140px] flex-1" style={{ opacity: 0.7 }} size={12} />
      </div>
      <div className="a-display mt-5 text-[22px] uppercase text-white sm:text-[28px]">{title}</div>
      <p className="mt-2 max-w-md text-sm" style={{ color: "var(--dim)" }}>
        {body}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  </Frame>
);

/* ── Shell: background, header, nav, player panel ────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

export const Shell = ({ props, active, children }: { props: PageProps; active?: NavKey; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, data, motionOn } = props;
  const live = data.tournaments.find((t) => t.status === "live");
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div className={`st-arena relative min-h-screen overflow-x-hidden ${motionOn ? "" : "a-still"}`}>
      <div aria-hidden className="a-hexgrid a-hexgrid-fade pointer-events-none fixed inset-0" />
      <div aria-hidden className="a-drift pointer-events-none fixed left-[20%] top-[-35%] h-[80vh] w-[70vw]" style={{ background: `radial-gradient(closest-side, rgba(${LIME_RGB},0.07), transparent)` }} />

      <header className="sticky top-0 z-30 border-b border-white/[0.07]" style={{ background: "linear-gradient(180deg, rgba(9,11,14,0.96), rgba(9,11,14,0.88))", backdropFilter: "blur(10px)" }}>
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-5 gap-y-2 px-3 py-2.5 sm:px-6">
          <button type="button" onClick={helpers.go.tournaments} className="flex min-h-[40px] items-center gap-2.5" aria-label="CricBid, all tournaments">
            <HexBadge text="CB" size={34} />
            <span className="text-left leading-none">
              <span className="a-display block text-[16px] uppercase text-white">CricBid</span>
              <span className="a-label mt-1 block text-[9px]" style={{ color: LIME, letterSpacing: "0.32em" }}>
                Arena
              </span>
            </span>
          </button>

          {live && (
            <button type="button" onClick={() => helpers.go.tournament(live._id)} className="a-hover ml-auto flex min-h-[40px] min-w-0 items-center gap-2 md:order-3">
              <span className="a-slant a-label flex items-center gap-2 py-1.5 pl-3 pr-4 text-[10px] text-white" style={{ background: "rgba(244,63,94,0.14)", letterSpacing: "0.16em", ...cssVars({ "--s": "8px" }) }}>
                <LiveDot />
                Live
              </span>
              <span className="a-label hidden max-w-[220px] truncate text-[10px] text-white/80 lg:inline" style={{ letterSpacing: "0.14em" }}>
                {live.name}
              </span>
            </button>
          )}

          <nav aria-label="Site" className="order-last flex w-full gap-1 md:order-2 md:w-auto md:flex-none">
            {nav.map(([k, label, go]) => {
              const on = active === k;
              return (
                <button key={k} type="button" onClick={() => go()} aria-current={on ? "page" : undefined} className="relative min-w-0 flex-1 md:flex-none">
                  <span
                    className="a-slant a-label flex min-h-[40px] items-center justify-center px-2 text-[11px] transition-colors md:px-6 md:text-[12px]"
                    style={{ background: on ? LIME : "rgba(255,255,255,0.05)", color: on ? "#07090c" : "rgba(241,245,249,0.8)", letterSpacing: "0.1em", ...cssVars({ "--s": "10px" }) }}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
        <Chevrons className="h-[3px] w-full opacity-30" size={10} />
      </header>

      <main className="relative mx-auto max-w-[1360px] px-3 pb-28 pt-6 sm:px-6 sm:pt-10">{children}</main>

      <footer className="relative mx-auto flex max-w-[1360px] items-center gap-3 px-3 pb-24 sm:px-6">
        <Chevrons className="h-3 w-16 opacity-70" size={12} />
        <span className="a-label truncate text-[10px]" style={{ color: "var(--faint)" }}>
          CricBid Arena · {data.tournament.name}
        </span>
      </footer>

      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Player detail panel ─────────────────────────────────────────────── */

const Fact = ({ k, v }: { k: string; v: string }) => (
  <div className="a-chamfer-r min-w-0 px-3 py-2" style={{ background: "rgba(255,255,255,0.045)", ...cssVars({ "--c": "8px" }) }}>
    <div className="a-label text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
      {k}
    </div>
    <div className="mt-0.5 text-[13px] font-semibold leading-snug text-white">{v}</div>
  </div>
);

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const wide = useWide();
  const off = wide ? { x: "100%" } : { y: "100%" };
  return (
    <AnimatePresence>
      {p && (
        <motion.div key="backdrop" className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-[#05070a]/75" onClick={() => helpers.openPlayer(null)} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player profile`}
            className="absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[480px]"
            style={{ background: "linear-gradient(180deg, #0f1216, #090b0e)", boxShadow: "-30px 0 80px rgba(0,0,0,0.6)" }}
            initial={motionOn ? off : false}
            animate={{ x: 0, y: 0 }}
            exit={off}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <PanelBody p={p} helpers={helpers} motionOn={motionOn} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PanelBody = ({ p, helpers, motionOn }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean }) => {
  const sold = p.state === "sold";
  const unsold = p.state === "unsold";
  const edge = playerEdge(p, helpers);
  const team = sold ? helpers.teamColour(p.teamName) : LIME;
  const [first, last] = splitName(p.name);
  const facts = (
    [
      ["Age", p.age ? `${p.age} yrs` : ""],
      ["City", p.city],
      ["Batting", p.battingStyle],
      ["Bowling", p.bowlingStyle],
    ] as [string, string | undefined][]
  ).filter((f): f is [string, string] => !!f[1]);
  const st = (i: number) => ({
    initial: motionOn ? { opacity: 0, x: 30 } : false,
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.45, delay: 0.15 + i * 0.06, ease: EASE_OUT },
  });
  return (
    <div className="relative min-h-full">
      <div className="a-hexgrid pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <div className="absolute inset-y-0 left-0 hidden w-[4px] sm:block" style={{ background: edge }} aria-hidden />
      <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-white/20 sm:hidden" aria-hidden />

      {/* Top bar */}
      <div className="relative flex items-center gap-3 px-5 pt-3 sm:px-7 sm:pt-5">
        <span className="shrink-0" style={{ width: 18, height: 2, background: LIME }} />
        <span className="a-label min-w-0 flex-1 truncate text-[11px] text-white/80">Player profile · Pick #{pad2(p.auctionSerialNumber)}</span>
        <button type="button" onClick={() => helpers.openPlayer(null)} className="flex h-11 w-11 shrink-0 items-center justify-center" aria-label="Close player profile">
          <span className="a-hex flex h-10 w-11 items-center justify-center bg-white/10 text-white transition-colors hover:bg-white/20">
            <X className="h-4 w-4" />
          </span>
        </button>
      </div>

      {/* Photo + name */}
      <div className="relative mt-3 flex gap-4 px-5 sm:px-7">
        <motion.div className="w-[128px] shrink-0 sm:w-[168px]" {...st(0)}>
          <Frame shape="chamfer" cut={18} edge={edge} bw={2} fill="#0d1014">
            <div className="relative aspect-[4/5] overflow-hidden">
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 30%, rgba(${rgb(sold ? team : unsold ? SLATE : LIME)},0.32), transparent 70%), linear-gradient(180deg,#171b21,#0b0d10)` }} />
              <div className="absolute inset-0" style={unsold ? { filter: "grayscale(1) brightness(0.75)" } : undefined}>
                <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="a-display text-[56px] text-white !opacity-70" />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(0deg, rgba(8,10,13,0.9), transparent)" }} />
              <div className="a-scanlines absolute inset-0 opacity-60" />
              {motionOn && (
                <motion.div
                  className="absolute inset-y-0 w-1/3"
                  style={{ background: `linear-gradient(90deg, transparent, rgba(${LIME_RGB},0.5), transparent)` }}
                  initial={{ x: "-120%", skewX: -18, opacity: 1 }}
                  animate={{ x: "420%", opacity: [1, 1, 0] }}
                  transition={{ duration: 0.85, delay: 0.3, ease: [0.6, 0, 0.3, 1] }}
                />
              )}
            </div>
          </Frame>
        </motion.div>
        <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
          <motion.div {...st(1)}>
            {p.skill && (
              <div className="a-label mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px]" style={{ color: LIME, letterSpacing: "0.16em" }}>
                <RoleIcon role={roleOf(p.skill)} style={{ width: 16, height: 16 }} />
                {p.skill}
              </div>
            )}
            {first && <div className="a-display break-words text-[15px] uppercase leading-tight text-white/65 sm:text-[18px]">{first}</div>}
            <h2 className="a-display break-words uppercase leading-[1.02] text-white" style={{ fontSize: fitPx(last, 40, 190, 18) }}>
              {last}
            </h2>
          </motion.div>
          {p.playerCategory ? (
            <motion.div className="mt-3 flex items-center gap-2.5" {...st(2)}>
              <HexBadge text={p.playerCategory.length > 3 ? p.playerCategory.slice(0, 1) : p.playerCategory} size={38} />
              <div className="min-w-0">
                <div className="a-label text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                  Category
                </div>
                <div className="a-display truncate text-[15px] uppercase text-white">{p.playerCategory}</div>
              </div>
            </motion.div>
          ) : (
            <motion.div className="mt-3 flex items-center gap-2.5" {...st(2)}>
              <RoleHex role={roleOf(p.skill)} size={38} colour={unsold ? SLATE : LIME} />
              <span className="a-label text-[10px] text-white/75" style={{ letterSpacing: "0.16em" }}>
                {STATE_LABEL[p.state]}
              </span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Facts */}
      {facts.length > 0 && (
        <motion.div className="relative mt-5 grid grid-cols-2 gap-2 px-5 sm:px-7" {...st(3)}>
          {facts.map(([k, v], i) => (
            <div key={k} className={facts.length % 2 === 1 && i === facts.length - 1 ? "col-span-2" : undefined}>
              <Fact k={k} v={v} />
            </div>
          ))}
        </motion.div>
      )}

      {/* Form */}
      {p.form && (
      <motion.div className="relative mt-4 px-5 sm:px-7" {...st(4)}>
        <div className="a-label mb-1.5 flex items-center gap-2 text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
          Recent form
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <div className="flex items-center gap-3">
          <Chevrons className="h-3 w-10 shrink-0" size={10} />
          <span className="a-num text-[22px] leading-tight text-white">{p.form}</span>
        </div>
      </motion.div>
      )}

      {/* Outcome */}
      <motion.div className="relative mt-5 px-5 sm:px-7" {...st(5)}>
        {sold ? (
          <div className="a-slant-l relative overflow-hidden py-4 pl-5 pr-10" style={{ background: `linear-gradient(110deg, ${team}, ${shade(team, 0.5)})`, color: ink(team), ...cssVars({ "--s": "22px" }) }}>
            <div className="a-stripes absolute inset-0" />
            <div className="relative">
              <div className="a-display text-[30px] uppercase leading-none sm:text-[36px]">Picked</div>
              <div className="a-label mt-1.5 text-[10px]" style={{ opacity: 0.8, letterSpacing: "0.16em" }}>
                Locked in by
              </div>
              <div className="a-display break-words text-[17px] uppercase leading-tight">{p.teamName}</div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="a-num text-[44px] leading-none">{helpers.formatPts(p.amtSold ?? 0)}</span>
                <span className="a-display text-[14px]">PTS</span>
              </div>
            </div>
          </div>
        ) : unsold ? (
          <div className="a-slant-l relative overflow-hidden py-4 pl-5 pr-10" style={{ background: "#1a1e24", ...cssVars({ "--s": "22px" }) }}>
            <div className="absolute inset-x-0 top-0 h-[3px] bg-[#64748b]" />
            <div className="a-display text-[30px] uppercase leading-none text-slate-200 sm:text-[36px]">Unsold</div>
            <div className="a-label mt-1.5 text-[10px] text-slate-300" style={{ letterSpacing: "0.16em" }}>
              Not picked this round
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 text-slate-200">
              <span className="a-label text-[10px]" style={{ letterSpacing: "0.14em" }}>
                Base price
              </span>
              <span className="a-num text-[30px] leading-none">{helpers.formatPts(p.basePrice)}</span>
              <span className="a-display text-[12px]" style={{ color: LIME }}>
                PTS
              </span>
            </div>
          </div>
        ) : (
          <Frame shape="slant-l" cut={22} edge={`rgba(${LIME_RGB},0.7)`} bw={2} fill="linear-gradient(110deg, rgba(163,230,53,0.12), rgba(12,14,18,0.95) 70%)">
            <div className="py-4 pl-5 pr-10">
              <div className="flex items-center gap-3">
                <div className="a-display text-[28px] uppercase leading-none sm:text-[34px]" style={{ color: LIME }}>
                  Yet to bid
                </div>
                <Chevrons className="h-3 flex-1" size={12} />
              </div>
              <div className="a-label mt-1.5 text-[10px] text-white/75" style={{ letterSpacing: "0.16em" }}>
                In the pool · opens at
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="a-num text-[40px] leading-none text-white">{helpers.formatPts(p.basePrice)}</span>
                <span className="a-display text-[13px]" style={{ color: LIME }}>
                  PTS
                </span>
              </div>
            </div>
          </Frame>
        )}
      </motion.div>

      <div className="relative px-5 pb-8 pt-5 sm:px-7">
        <ActionButton onClick={() => helpers.openPlayer(null)} className="w-full">
          Back to the pool
        </ActionButton>
      </div>
    </div>
  );
};
