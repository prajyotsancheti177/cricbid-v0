import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, useGoogleFonts } from "../../../auction-themes/kit";
import {
  ACCENT,
  Caption,
  DrawRule,
  DuotoneDefs,
  EASE,
  EASE_IN,
  FONTS,
  GridLines,
  INK,
  MaskText,
  PAPER,
  Rise,
  pad2,
  splitName,
  textEm,
} from "../../../auction-themes/themes/editorial/parts";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam } from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import "../../../auction-themes/themes/editorial/editorial.css";
import "./editorial-site.css";

/**
 * Pieces shared by the editorial site pages. The type, tokens and kinetic
 * primitives come straight from the editorial auction room, so a tournament
 * reads as one publication from its listing to its live auction.
 */

export { ACCENT, Caption, DrawRule, EASE, EASE_IN, INK, MaskText, PAPER, Rise, pad2, splitName, textEm };

export type Nav = "tournaments" | "players" | "teams";

/* ── Fitted display type ──────────────────────────────────────────────── */

/**
 * Greedy line breaks: no line wider than the longest word (or `minEm`), and
 * wide enough that a very long name still sets in about `maxLines` lines.
 */
const breakLines = (text: string, minEm: number, maxLines: number) => {
  const words = (text || "").toUpperCase().split(/\s+/).filter(Boolean);
  const total = textEm(words.join(" "));
  const limit = Math.max(minEm, total / Math.max(1, maxLines), ...words.map(textEm));
  const lines: string[] = [];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (cur && textEm(`${cur} ${w}`) <= limit * 1.02) lines[lines.length - 1] = `${cur} ${w}`;
    else lines.push(w);
  }
  return lines.length ? lines : [""];
};

/**
 * Enormous condensed type, set to run the full width of its column: the
 * longest line spans it, the rest rag right. Letters rise through masks.
 * Trailing numerals (a year) take the accent.
 */
export const FitLines = ({
  text,
  as: Tag = "div",
  max = 400,
  minEm = 0,
  delay = 0,
  stagger = 0.03,
  accentDigits = true,
  className,
  style,
  lineHeight = 0.84,
  maxLines = 3,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "div";
  max?: number;
  minEm?: number;
  delay?: number;
  stagger?: number;
  accentDigits?: boolean;
  className?: string;
  style?: CSSProperties;
  lineHeight?: number;
  maxLines?: number;
}) => {
  const lines = breakLines(text, minEm, maxLines);
  const em = Math.max(...lines.map(textEm));
  const size = `min(${(97 / em).toFixed(2)}cqw, ${max}px)`;
  let count = 0;
  return (
    <div className={`ed-namebox ${className ?? ""}`} style={{ overflowX: "clip", ...style }}>
      <Tag className="ed-display m-0" style={{ fontSize: size, lineHeight }}>
        <span className="sr-only">{text}</span>
        <span aria-hidden className="block">
          {lines.map((ln, i) => {
            const words = ln.split(" ");
            const out = (
              <span key={i} className="block whitespace-nowrap">
                {words.map((w, j) => {
                  const d = delay + count * stagger;
                  count += w.length + 1;
                  const accent = accentDigits && /^\d{2,}$/.test(w);
                  return (
                    <span key={j} style={accent ? { color: ACCENT } : undefined}>
                      <MaskText text={w} by="letter" delay={d} stagger={stagger} />
                      {j < words.length - 1 ? " " : null}
                    </span>
                  );
                })}
              </span>
            );
            return out;
          })}
        </span>
      </Tag>
    </div>
  );
};

/* ── Photo ────────────────────────────────────────────────────────────── */

/** Grayscale photo mapped onto signal orange, with the static halftone screen. */
export const Duo = ({ p, helpers, className, style }: { p: SitePlayer; helpers: SiteHelpers; className?: string; style?: CSSProperties }) => (
  <div className={`ed-duo ${className ?? ""}`} style={style}>
    <PlayerPhoto
      player={p}
      src={helpers.photoUrl(p)}
      masked={false}
      initialsClassName="st-initials items-end justify-start opacity-100"
    />
    <div className="ed-halftone" />
  </div>
);

/* ── Team marks ───────────────────────────────────────────────────────── */

const lum = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};

/** Ink or paper, whichever reads on this colour. */
export const onColour = (hex: string) => (lum(hex) > 0.22 ? INK : PAPER);

/** A flat square in the team colour with its code set in the display cut. */
export const TeamBadge = ({ team, helpers, size = 44, className }: { team: SiteTeam; helpers: SiteHelpers; size?: number; className?: string }) => {
  const c = helpers.teamColour(team);
  return (
    <span
      className={`ed-display inline-flex shrink-0 items-end justify-start ${className ?? ""}`}
      style={{ width: size, height: size, background: c, color: onColour(c), fontSize: size * 0.5, padding: size * 0.1, lineHeight: 0.8, letterSpacing: "-0.02em" }}
      aria-hidden
    >
      {team.short}
    </span>
  );
};

/* ── Shell ────────────────────────────────────────────────────────────── */

const NAV: { k: Nav; label: string; n: string }[] = [
  { k: "tournaments", label: "Tournaments", n: "01" },
  { k: "players", label: "Players", n: "02" },
  { k: "teams", label: "Teams", n: "03" },
];

const Masthead = ({ helpers, active }: { helpers: SiteHelpers; active: Nav }) => {
  const items = NAV.map((it) => (
    <button
      key={it.k}
      type="button"
      onClick={() => helpers.go[it.k]()}
      aria-current={active === it.k ? "page" : undefined}
      className="st-navlink ed-mono flex min-h-[44px] items-center justify-center gap-[0.55em] px-1 text-[11px] sm:justify-start sm:text-[12px]"
      style={{ fontWeight: active === it.k ? 600 : 500 }}
    >
      <span className="hidden sm:inline" style={{ color: active === it.k ? ACCENT : "var(--st-mute)" }}>{it.n}</span>
      <span>{it.label}</span>
      <span className="st-u" />
    </button>
  ));
  return (
    <header className="ed-paper sticky top-0 z-30">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-6 pt-2 sm:pt-3">
          <button type="button" onClick={helpers.go.tournaments} className="flex min-h-[44px] shrink-0 items-center gap-2.5" aria-label="CricBid, all tournaments">
            <span className="inline-block h-3 w-3 shrink-0 lg:h-3.5 lg:w-3.5" style={{ background: ACCENT }} />
            <span className="ed-display text-[28px] lg:text-[34px]" style={{ lineHeight: 0.9, fontStretch: "72%" }}>
              CricBid
            </span>
          </button>
          <nav aria-label="Sections" className="hidden items-center gap-8 sm:flex">
            {items}
          </nav>
          <span className="ed-mono st-mute hidden text-[11px] xl:inline">Auction journal — Swiss edition</span>
        </div>
        <nav aria-label="Sections" className="grid grid-cols-3 gap-2 sm:hidden">
          {items}
        </nav>
        <div className="ed-rule" />
      </div>
    </header>
  );
};

const Footer = () => (
  <footer className="relative mt-20 lg:mt-28">
    <div className="ed-rule" />
    <div className="ed-mono st-mute grid gap-2 py-5 text-[10px] sm:grid-cols-3 lg:text-[11px]">
      <span style={{ color: INK }}>CricBid — Tournament pages</span>
      <span>Set in Archivo &amp; IBM Plex Mono</span>
      <span className="sm:text-right">All names and figures are illustrative</span>
    </div>
  </footer>
);

/** Page frame: masthead, the visible 12-column grid, the reveal, the panel. */
export const Page = ({ props, active, children }: { props: PageProps; active: Nav; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  return (
    <div className={`th-editorial st-ed ed-paper relative min-h-screen pb-24 ${props.motionOn ? "" : "ed-still"}`}>
      <DuotoneDefs />
      <Masthead helpers={props.helpers} active={active} />
      <div className="relative mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <GridLines className="!hidden lg:!grid" style={{ top: 0, bottom: 0, left: 40, right: 40, columnGap: 24 }} />
        <motion.main className="relative" initial={props.motionOn ? "hidden" : false} animate="show">
          {children}
        </motion.main>
        <Footer />
      </div>
      <PlayerPanel {...props} />
    </div>
  );
};

/** A section head: numbered caption, a right-hand note, and a thick rule that draws. */
export const SectionHead = ({ n, label, note, delay = 0.2, className }: { n: string; label: string; note?: ReactNode; delay?: number; className?: string }) => (
  <div className={className}>
    <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
      <Rise delay={delay}>
        <Caption n={n} label={label} />
      </Rise>
      {note && (
        <Rise delay={delay + 0.05}>
          <span className="ed-mono ed-num st-mute">{note}</span>
        </Rise>
      )}
    </div>
    <DrawRule className="ed-rule mt-2" delay={delay + 0.05} />
  </div>
);

/** Rises in, staggered by index (capped so long lists don't lag). */
/** Only the first screenful staggers in; past this index items are simply there. */
export const STAGGER_MAX = 24;

export const itemV: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay: 0.25 + Math.min(i, 14) * 0.045 } }),
};

/* ── Player card ──────────────────────────────────────────────────────── */

export const PlayerCard = ({ p, helpers, index }: { p: SitePlayer; helpers: SiteHelpers; index: number }) => {
  const { first, last } = splitName(p.name);
  const sold = p.state === "sold";
  return (
    <motion.li variants={index < STAGGER_MAX ? itemV : undefined} custom={index} className="st-card min-w-0">
      <button type="button" onClick={() => helpers.openPlayer(p)} className="st-hover relative block w-full pb-3 text-left" aria-label={`${p.name}: open player details`}>
        <div className="relative aspect-[4/5] w-full overflow-hidden">
          <div className="st-zoom absolute inset-0">
            <Duo p={p} helpers={helpers} />
          </div>
          <div className="ed-paper absolute bottom-0 left-0 flex items-baseline gap-1.5 px-2 py-1">
            <span className="ed-mono st-mute text-[9px]">No.</span>
            <span className="ed-display ed-num text-[20px] lg:text-[24px]" style={{ lineHeight: 0.9 }}>
              {pad2(p.auctionSerialNumber)}
            </span>
          </div>
          {p.state === "unsold" && (
            <span className="ed-mono absolute right-0 top-0 px-2 py-1 text-[9px]" style={{ background: INK, color: PAPER }}>
              Unsold
            </span>
          )}
          {p.state === "remaining" && (
            <span className="ed-mono ed-paper absolute right-0 top-0 px-2 py-1 text-[9px]">Yet to bid</span>
          )}
        </div>
        <div className="ed-mono st-mute mt-2.5 truncate text-[10px]">
          {joinParts([p.playerCategory, p.skill]) || "\u00a0"}
        </div>
        <div className="ed-sub mt-1.5 truncate text-[15px] lg:text-[17px]">{first ? `${first} ` : "\u00a0"}</div>
        <div className="relative max-w-full">
          <div className="ed-display truncate text-[28px] sm:text-[32px] xl:text-[34px]" style={{ lineHeight: 0.92, color: p.state === "unsold" ? "rgba(13,13,13,.5)" : INK }}>
            {last}
          </div>
        </div>
        <div className="ed-hairline mt-2.5" />
        {sold ? (
          <div className="mt-2 min-w-0">
            <div className="flex min-w-0 items-center gap-1.5">
              <i className="inline-block h-2.5 w-2.5 shrink-0" style={{ background: helpers.teamColour(p.teamName) }} />
              <span className="truncate text-[12px] font-semibold" style={{ fontStretch: "90%" }}>
                {p.teamName}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="ed-display ed-num text-[24px] lg:text-[26px]" style={{ lineHeight: 0.9 }}>
                {helpers.formatPts(p.amtSold ?? 0)}
              </span>
              <span className="ed-mono text-[10px]">Pts</span>
            </div>
          </div>
        ) : (
          <div className="mt-2 min-w-0">
            <div className="ed-mono st-mute text-[10px]">{STATE_LABEL[p.state]}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="ed-mono st-mute text-[10px]">Base</span>
              <span className="ed-display ed-num text-[24px] lg:text-[26px]" style={{ lineHeight: 0.9 }}>
                {helpers.formatPts(p.basePrice)}
              </span>
              <span className="ed-mono text-[10px]">Pts</span>
            </div>
          </div>
        )}
        <span className="st-hoverbar" />
      </button>
    </motion.li>
  );
};

export const CardGrid = ({ children }: { children: ReactNode }) => (
  <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5">{children}</ul>
);

/** "Nothing." — a full stop in the accent. */
export const Empty = ({ word = "Nothing", line, action }: { word?: string; line: string; action?: ReactNode }) => (
  <motion.div className="py-14 lg:py-24" initial="hidden" animate="show">
    <div className="ed-display" style={{ fontSize: "clamp(64px, 16vw, 220px)" }}>
      <MaskText text={word.toUpperCase()} by="letter" stagger={0.04} />
      <Rise delay={0.3}>
        <span style={{ color: ACCENT }}>.</span>
      </Rise>
    </div>
    <p className="ed-sub mt-5 max-w-[34ch] text-[20px] lg:text-[28px]">{line}</p>
    {action && <div className="mt-6">{action}</div>}
  </motion.div>
);

/** A big typographic button: ink block, or outlined; fills on hover. */
export const BigButton = ({ label, count, onClick, variant = "ink", className }: { label: string; count?: ReactNode; onClick: () => void; variant?: "ink" | "line"; className?: string }) => {
  const ink = variant === "ink";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`st-fillable st-hover ${ink ? "st-fill-accent" : ""} flex min-h-[88px] w-full items-end justify-between gap-4 px-4 pb-3 pt-3 text-left lg:min-h-[132px] lg:px-6 lg:pb-5 ${className ?? ""}`}
      style={ink ? { background: INK, color: PAPER } : { boxShadow: `inset 0 0 0 3px ${INK}` }}
    >
      <span className="st-fill" />
      <span className="min-w-0">
        {count !== undefined && <span className="ed-mono st-mute block text-[10px] lg:text-[12px]" style={ink ? { color: "inherit", opacity: 0.8 } : undefined}>{count}</span>}
        <span className="ed-display block truncate text-[44px] sm:text-[56px] lg:text-[84px]" style={{ lineHeight: 0.84 }}>
          {label}
        </span>
      </span>
      <span className="st-arrow ed-display shrink-0 text-[40px] lg:text-[72px]" style={{ lineHeight: 0.84 }} aria-hidden>
        →
      </span>
    </button>
  );
};

/** A small mono back link. */
export const BackLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="st-hover ed-mono relative inline-flex min-h-[44px] items-center gap-2 text-[11px] lg:text-[12px]">
    <span className="st-arrow" style={{ transform: "scaleX(-1)" }} aria-hidden>
      →
    </span>
    <span>{label}</span>
    <span className="st-hoverbar" style={{ height: 3 }} />
  </button>
);

/* ── Player panel ─────────────────────────────────────────────────────── */

const panelV: Variants = {
  hidden: { x: "100%" },
  show: { x: "0%", transition: { duration: 0.62, ease: EASE } },
  gone: { x: "100%", transition: { duration: 0.34, ease: EASE_IN } },
};

const wipeV: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.25 } },
  gone: { scaleX: 0, transition: { duration: 0.2 } },
};

const photoV: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay: 0.5 } },
  gone: { opacity: 0, transition: { duration: 0.15 } },
};

const Outcome = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => {
  if (p.state === "sold") {
    const c = helpers.teamColour(p.teamName);
    return (
      <div className="relative overflow-hidden" style={{ color: INK }}>
        <motion.div className="absolute inset-0" style={{ background: ACCENT, transformOrigin: "0% 50%" }} variants={{ ...wipeV, show: { scaleX: 1, transition: { duration: 0.6, ease: EASE, delay: 0.7 } } }} />
        <div className="relative p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3 text-[11px]">
            <Caption n="02" label="Outcome" nColour={INK} />
            <span className="ed-mono">Sold</span>
          </div>
          <div className="ed-display mt-3 text-[72px] sm:text-[96px]" style={{ lineHeight: 0.8 }}>
            <MaskText text="SOLD" by="letter" delay={0.8} stagger={0.05} />
          </div>
          <div className="mt-4 flex min-w-0 items-center gap-2.5">
            <span className="ed-mono text-[11px]">To</span>
            <i className="inline-block h-5 w-5 shrink-0" style={{ background: c, boxShadow: `0 0 0 2px ${INK}` }} />
            <span className="truncate text-[22px] font-extrabold sm:text-[26px]" style={{ fontStretch: "82%", letterSpacing: "-0.02em", lineHeight: 1 }}>
              {p.teamName}
            </span>
          </div>
          <div className="mt-3 flex items-end gap-2 border-t-[3px] pt-3" style={{ borderColor: INK }}>
            <span className="ed-mono pb-1 text-[11px]">For</span>
            <span className="ed-display ed-num text-[56px] sm:text-[72px]" style={{ lineHeight: 0.8 }}>
              <Rise delay={0.95}>{helpers.formatPts(p.amtSold ?? 0)}</Rise>
            </span>
            <span className="ed-mono pb-1 text-[14px]">Pts</span>
          </div>
        </div>
      </div>
    );
  }
  if (p.state === "unsold") {
    return (
      <div className="p-4 sm:p-5" style={{ boxShadow: `inset 0 0 0 3px ${INK}` }}>
        <div className="flex items-baseline justify-between gap-3 text-[11px]">
          <Caption n="02" label="Outcome" nColour={INK} />
          <span className="ed-mono st-mute">Not sold this round</span>
        </div>
        <div className="relative mt-3 inline-block">
          <div className="ed-display text-[64px] sm:text-[88px]" style={{ lineHeight: 0.8, color: "rgba(13,13,13,.45)" }}>
            <MaskText text="UNSOLD" by="letter" delay={0.7} stagger={0.04} />
          </div>
          <DrawRule className="st-strike" delay={1.05} />
        </div>
        <div className="ed-mono st-mute mt-4 text-[11px]">
          Base price <span className="ed-num" style={{ color: INK }}>{helpers.formatPts(p.basePrice)} Pts</span>
        </div>
      </div>
    );
  }
  return (
    <div className="p-4 sm:p-5" style={{ background: INK, color: PAPER }}>
      <div className="flex items-baseline justify-between gap-3 text-[11px]">
        <Caption n="02" label="Outcome" />
        <span className="ed-mono" style={{ color: "rgba(242,239,233,.72)" }}>
          Still to be called
        </span>
      </div>
      <div className="ed-display mt-3 text-[56px] sm:text-[76px]" style={{ lineHeight: 0.82 }}>
        <MaskText text="YET TO BID" delay={0.7} stagger={0.08} />
      </div>
      <div className="mt-4 flex items-end gap-2 border-t pt-3" style={{ borderColor: "rgba(242,239,233,.3)" }}>
        <span className="ed-mono pb-1 text-[11px]" style={{ color: "rgba(242,239,233,.72)" }}>
          Opens at
        </span>
        <span className="ed-display ed-num text-[44px] sm:text-[56px]" style={{ lineHeight: 0.8, color: ACCENT }}>
          {helpers.formatPts(p.basePrice)}
        </span>
        <span className="ed-mono pb-1 text-[12px]">Pts</span>
      </div>
    </div>
  );
};

export const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const { first, last } = splitName(p?.name ?? "");
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="scrim"
          className="fixed inset-0 z-50"
          style={{ background: "rgba(13,13,13,.74)" }}
          initial={motionOn ? { opacity: 0 } : false}
          animate={{ opacity: 1, transition: { duration: 0.3 } }}
          exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.1 } }}
          onClick={() => helpers.openPlayer(null)}
        >
          <motion.aside
            key={p._id}
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            className="st-panel ed-paper absolute inset-y-0 right-0 flex w-[calc(100%-20px)] max-w-[620px] flex-col overflow-y-auto overflow-x-hidden"
            style={{ boxShadow: `-6px 0 0 ${ACCENT}` }}
            variants={panelV}
            initial={motionOn ? "hidden" : false}
            animate="show"
            exit="gone"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ed-paper sticky top-0 z-10 px-4 pt-2 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <Caption n={pad2(p.auctionSerialNumber)} label="Player file" className="text-[11px]" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => helpers.openPlayer(null)}
                  className="st-fillable ed-mono inline-flex min-h-[44px] items-center gap-2 px-3 text-[11px]"
                  style={{ boxShadow: `inset 0 0 0 2px ${INK}` }}
                  aria-label="Close player details"
                >
                  <span className="st-fill" />
                  Close <span aria-hidden className="text-[14px]">✕</span>
                </button>
              </div>
              <div className="ed-rule mt-2" />
            </div>

            <div className="px-4 pb-24 pt-5 sm:px-6">
              <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 sm:gap-5">
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <motion.div className="absolute inset-0" style={{ background: ACCENT, transformOrigin: "0% 50%" }} variants={wipeV} />
                  <motion.div className="absolute inset-0" variants={photoV}>
                    <Duo p={p} helpers={helpers} />
                  </motion.div>
                  <div className="ed-paper absolute bottom-0 left-0 flex items-baseline gap-1.5 px-2 py-1">
                    <span className="ed-mono st-mute text-[9px]">No.</span>
                    <span className="ed-display ed-num text-[26px]" style={{ lineHeight: 0.9 }}>
                      {p.auctionSerialNumber}
                    </span>
                  </div>
                </div>
                <div className="flex min-w-0 flex-col">
                  {p.playerCategory ? (
                    <>
                      <Rise delay={0.3} block className="text-[10px] sm:text-[11px]">
                        <Caption n="01" label="Category" />
                      </Rise>
                      <div className="ed-display mt-1 truncate text-[48px] sm:text-[72px]" style={{ lineHeight: 0.84 }}>
                        <Rise delay={0.35}>{p.playerCategory}</Rise>
                      </div>
                    </>
                  ) : (
                    <Rise delay={0.3} block className="text-[10px] sm:text-[11px]">
                      <Caption n="01" label="Player" />
                    </Rise>
                  )}
                  <dl className="mt-auto border-t-[3px] pt-1 text-[13px] sm:text-[14px]" style={{ borderColor: INK }}>
                    {[
                      ["Role", p.skill],
                      ["Age", p.age ? `${p.age} yrs` : ""],
                      ["City", p.city],
                      ["Base", `${helpers.formatPts(p.basePrice)} Pts`],
                      ["Status", STATE_LABEL[p.state]],
                    ]
                      .filter((row) => Boolean(row[1]))
                      .map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-3 border-b py-[6px]" style={{ borderColor: "var(--ed-hair)" }}>
                        <dt className="ed-mono st-mute text-[9px] sm:text-[10px]">{k}</dt>
                        <dd className="ed-num truncate font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <div className="ed-mono st-mute mt-2 truncate text-[10px]">
                Fig. {pad2(p.auctionSerialNumber)} — {joinParts([p.name, p.skill], ", ")}
              </div>

              <div className="mt-6">
                <div className="ed-sub text-[26px] sm:text-[34px]" style={{ minHeight: "1em" }}>
                  {first && <MaskText text={first} delay={0.4} />}
                </div>
                <FitLines text={last} max={150} delay={0.45} stagger={0.03} accentDigits={false} className="mt-1" as="h2" />
              </div>
              <DrawRule className="ed-rule mt-4" delay={0.6} />

              <div className="mt-5">
                <Outcome p={p} helpers={helpers} />
              </div>

              <div className="mt-8">
                <Caption n="03" label="Particulars" className="text-[11px]" />
                <dl className="mt-2 border-t-[3px] text-[14px] sm:text-[15px]" style={{ borderColor: INK }}>
                  {[
                    ["Batting", p.battingStyle],
                    ["Bowling", p.bowlingStyle],
                    ["Form", p.form],
                    ["Serial", `No. ${p.auctionSerialNumber}`],
                  ]
                    .filter((row) => Boolean(row[1]))
                    .map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-3 border-b py-2.5" style={{ borderColor: "var(--ed-hair)" }}>
                      <dt className="ed-mono st-mute text-[10px]">{k}</dt>
                      <dd className="ed-num min-w-0 break-words font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
