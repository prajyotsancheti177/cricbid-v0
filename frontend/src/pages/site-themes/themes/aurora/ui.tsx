import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, initials, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import { AuroraSky } from "../../../auction-themes/themes/aurora/Sky";
import { LiveDot, Mark } from "../../../auction-themes/themes/aurora/parts";
import { EASE_OUT, FONTS, glowable, mix, readable } from "../../../auction-themes/themes/aurora/util";
import "../../../auction-themes/themes/aurora/aurora.css";
import "./site.css";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteTournament } from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";

/**
 * Shared pieces for the Aurora site pages: the sky, the floating glass
 * header, cards, badges, rings and the player sheet. The look comes straight
 * from the Aurora auction room (same sky, glass, fonts and easing).
 */

export { EASE_OUT, glowable, readable, rgb, mix };

export const STATUS_LABEL = { upcoming: "Upcoming", live: "Auction live", completed: "Completed" } as const;

const MotionCtx = createContext(true);
export const useMotionOn = () => useContext(MotionCtx);

export const pad2 = (n: number) => String(n).padStart(2, "0");

/* ── Motion ───────────────────────────────────────────────────────────── */

/**
 * Rises gently into place. `i` staggers siblings; the stagger is capped, and
 * items past the first couple of dozen (a 300-player registry) simply appear.
 */
export const Rise = ({ i = 0, className, children, style }: { i?: number; className?: string; children: ReactNode; style?: CSSProperties }) => {
  const on = useMotionOn();
  return (
    <motion.div
      className={className}
      style={style}
      initial={on && i < 24 ? { opacity: 0, y: 22 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.06 + Math.min(i, 14) * 0.055, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
};

const useMedia = (q: string) => {
  const [m, setM] = useState(() => (typeof window === "undefined" ? true : window.matchMedia(q).matches));
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
};

/* ── Icons (inline, stroke) ───────────────────────────────────────────── */

const Icon = ({ d, size = 16, className }: { d: string; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d={d} />
  </svg>
);
export const ICON = {
  arrowR: "M5 12h14M13 6l6 6-6 6",
  arrowL: "M19 12H5M11 6l-6 6 6 6",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  close: "M6 6l12 12M18 6L6 18",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  pin: "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
};
export { Icon };

/* ── Shell ────────────────────────────────────────────────────────────── */

type Nav = "tournaments" | "players" | "teams";

const Header = ({ helpers, active, tournament }: { helpers: SiteHelpers; active: Nav | null; tournament: SiteTournament }) => {
  const items: [Nav, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="aur-glass mx-auto flex max-w-[1320px] items-center gap-2 p-1.5 sm:gap-5" style={{ borderRadius: 999 }}>
        <button type="button" onClick={() => helpers.go.tournaments()} className="flex min-h-[40px] shrink-0 items-center gap-2.5 rounded-full pl-1 pr-1 sm:pr-2" aria-label="CricBid, all tournaments">
          <Mark size={32} />
          <span className="aur-display hidden text-[17px] font-semibold tracking-[-0.01em] sm:inline">CricBid</span>
        </button>
        <nav aria-label="Main" className="ml-auto flex items-center gap-0.5 sm:ml-0">
          {items.map(([k, label, go]) => (
            <button key={k} type="button" onClick={() => go()} className="aus-nav-btn" aria-current={active === k ? "page" : undefined}>
              {label}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => helpers.go.tournament(tournament._id)}
          className="ml-auto hidden min-h-[40px] min-w-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-4 text-[13px] font-semibold transition-colors duration-500 hover:bg-white/[0.08] lg:flex"
        >
          {tournament.status === "live" ? <LiveDot /> : <span className="h-1.5 w-1.5 rounded-full bg-white/40" />}
          <span className="max-w-[260px] truncate">{tournament.name}</span>
        </button>
      </div>
    </header>
  );
};

export const Shell = ({ props, active, tint = null, children }: { props: PageProps; active: Nav | null; tint?: string | null; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn, selectedPlayer: sel, data } = props;
  const selTint = sel?.state === "sold" ? helpers.teamColour(sel.teamName) : null;
  return (
    <MotionCtx.Provider value={motionOn}>
      <div className={`th-aurora aus ${motionOn ? "" : "aur-still"}`}>
        <AuroraSky tint={selTint ?? tint} mode={selTint ? "bloom" : "calm"} motionOn={motionOn} style={{ position: "fixed" }} />
        <Header helpers={helpers} active={active} tournament={data.tournament} />
        <main className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pb-36 pt-8 sm:px-6 sm:pt-12 lg:px-8">{children}</main>
        <PlayerPanel {...props} />
      </div>
    </MotionCtx.Provider>
  );
};

/* ── Headings ─────────────────────────────────────────────────────────── */

export const PageHead = ({ eyebrow, title, sub, aside }: { eyebrow: ReactNode; title: ReactNode; sub?: ReactNode; aside?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
    <div className="min-w-0">
      <Rise>
        <div className="aur-eyebrow">{eyebrow}</div>
      </Rise>
      <Rise i={1}>
        <h1 className="aur-display mt-3 text-[clamp(40px,7vw,92px)] font-extralight leading-[0.98] tracking-[-0.04em] sm:mt-4">{title}</h1>
      </Rise>
      {sub && (
        <Rise i={2}>
          <p className="aus-ink2 mt-4 max-w-[60ch] text-[15px] leading-relaxed sm:text-base">{sub}</p>
        </Rise>
      )}
    </div>
    {aside && <Rise i={3}>{aside}</Rise>}
  </div>
);

export const SectionHead = ({ title, count, action }: { title: string; count?: ReactNode; action?: ReactNode }) => (
  <div className="mb-5 flex items-center gap-4">
    <h2 className="aur-display shrink-0 text-[22px] font-light tracking-[-0.02em] sm:text-[26px]">
      {title}
      {count !== undefined && <span className="aus-ink3 ml-2.5 align-middle text-[13px] font-semibold tracking-normal">{count}</span>}
    </h2>
    <div className="aur-hairline min-w-[24px] flex-1" />
    {action}
  </div>
);

export const BackLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="aus-link -ml-1 mb-6">
    <Icon d={ICON.arrowL} className="aus-arrow aus-arrow-l" />
    {label}
  </button>
);

export const MoreLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="aus-link shrink-0">
    {label}
    <Icon d={ICON.arrowR} className="aus-arrow aus-arrow-r" />
  </button>
);

/* ── Small pieces ─────────────────────────────────────────────────────── */

/** A quiet aurora wash inside a card, optionally tinted by a team colour. */
export const Wash = ({ tint, strength = 0.3 }: { tint?: string | null; strength?: number }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: "inherit" }} aria-hidden>
    <div className="absolute inset-0" style={{ background: "radial-gradient(60% 90% at 0% 0%, rgba(94,234,212,0.13), transparent 60%), radial-gradient(50% 90% at 100% 100%, rgba(139,92,246,0.16), transparent 60%)" }} />
    {tint && <div className="absolute inset-0" style={{ background: `radial-gradient(70% 90% at 100% 0%, rgba(${rgb(glowable(tint))},${strength}), transparent 68%)` }} />}
    <div className="aur-grain absolute inset-0" />
  </div>
);

export const StatusChip = ({ status }: { status: SiteTournament["status"] }) => {
  if (status === "live")
    return (
      <span className="aur-chip" style={{ color: "#ccfbf1", borderColor: "rgba(94,234,212,0.4)", background: "rgba(94,234,212,0.1)" }}>
        <LiveDot /> {STATUS_LABEL.live}
      </span>
    );
  if (status === "upcoming")
    return (
      <span className="aur-chip" style={{ color: "#e9e3ff", borderColor: "rgba(167,139,250,0.35)" }}>
        <span className="h-1.5 w-1.5 rounded-full bg-[#a78bfa]" /> {STATUS_LABEL.upcoming}
      </span>
    );
  return (
    <span className="aur-chip">
      <span className="h-1.5 w-1.5 rounded-full bg-white/40" /> {STATUS_LABEL.completed}
    </span>
  );
};

export const TeamBadge = ({ team, helpers, size = 48 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const c = helpers.teamColour(team);
  const g = rgb(glowable(c));
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(from 210deg, ${readable(c)}, ${mix(glowable(c), "#ffffff", 0.45)}, rgba(255,255,255,0.08) 62%, ${readable(c)})`,
        boxShadow: `0 0 ${Math.round(size * 0.55)}px -${Math.round(size * 0.18)}px rgba(${g},0.75)`,
      }}
      aria-hidden
    >
      <span className="absolute rounded-full" style={{ inset: Math.max(2, Math.round(size * 0.06)), background: `radial-gradient(circle at 34% 24%, rgba(${g},0.5), #080b18 72%)`, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)" }} />
      <span className="aur-display relative font-semibold text-white" style={{ fontSize: Math.round(size * 0.33), letterSpacing: "0.03em" }}>
        {team.short}
      </span>
    </span>
  );
};

/** A thin bar that fills with light. Transform only. */
export const Bar = ({ value, colour, delay = 0.3 }: { value: number; colour?: string; delay?: number }) => {
  const on = useMotionOn();
  return (
    <div className="aur-bar" style={{ height: 4 }}>
      <motion.i
        style={{ background: colour ?? "linear-gradient(90deg, #5eead4, #8b5cf6)", boxShadow: `0 0 12px ${colour ?? "rgba(94,234,212,0.6)"}`, transformOrigin: "left center", transition: "none" }}
        initial={on ? { scaleX: 0 } : false}
        animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
        transition={{ duration: 1.6, delay, ease: EASE_OUT }}
      />
    </div>
  );
};

let ringId = 0;
/** A progress ring that draws in slowly, with a teal-to-violet stroke. */
export const Ring = ({ value, size = 180, stroke = 6, colour, children }: { value: number; size?: number; stroke?: number; colour?: string; children?: ReactNode }) => {
  const on = useMotionOn();
  const [id] = useState(() => `aus-ring-${++ringId}`);
  const r = size / 2 - stroke;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={colour ?? "#5eead4"} />
            <stop offset="100%" stopColor={colour ? mix(colour, "#ffffff", 0.4) : "#a78bfa"} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${colour ?? "rgba(94,234,212,0.6)"})` }}
          initial={on ? { pathLength: 0 } : false}
          animate={{ pathLength: Math.max(0.001, Math.min(1, value)) }}
          transition={{ duration: 2, delay: 0.4, ease: EASE_OUT }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
};

/** Concentric rings with a slow orbiting point; the auction room's halo. */
export const Halo = ({ className = "", style }: { className?: string; style?: CSSProperties }) => (
  <div className={`pointer-events-none absolute ${className}`} style={style} aria-hidden>
    <div className="aur-breathe absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(94,234,212,0.2), rgba(139,92,246,0.11) 45%, transparent 70%)" }} />
    <div className="absolute inset-[16%] rounded-full border border-white/[0.08]" />
    <div className="absolute inset-[30%] rounded-full border border-white/[0.06]" />
    <div className="aur-orbit absolute inset-[16%]">
      <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5eead4] shadow-[0_0_12px_#5eead4]" />
    </div>
  </div>
);

export const Stat = ({ label, value, unit, i = 0 }: { label: string; value: ReactNode; unit?: string; i?: number }) => (
  <Rise i={i} className="aus-card min-w-0 px-4 py-4 sm:px-5 sm:py-5">
    <div className="aur-eyebrow" style={{ fontSize: 10.5, letterSpacing: "0.22em" }}>
      {label}
    </div>
    <div className="mt-2 flex min-w-0 items-baseline gap-1.5">
      <span className="aur-num truncate text-[24px] font-semibold leading-none tracking-[-0.03em] sm:text-[30px]">{value}</span>
      {unit && <span className="aur-display aus-ink3 text-[13px] font-light">{unit}</span>}
    </div>
  </Rise>
);

export const EmptyState = ({ title, body, action }: { title: string; body: string; action?: ReactNode }) => (
  <Rise className="aur-glass relative flex min-h-[320px] flex-col items-center justify-center overflow-hidden px-6 py-14 text-center">
    <Halo className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 420, height: 420 }} />
    <div className="relative aur-eyebrow">Nothing here yet</div>
    <h3 className="aur-display relative mt-3 text-[26px] font-light tracking-[-0.02em] sm:text-[32px]">{title}</h3>
    <p className="aus-ink2 relative mt-2 max-w-[40ch] text-[15px]">{body}</p>
    {action && <div className="relative mt-6">{action}</div>}
  </Rise>
);

/* ── Photos ───────────────────────────────────────────────────────────── */

/** Initials on a quiet aurora, for players without a photo. */
export const Monogram = ({ name, fontSize }: { name: string; fontSize: number | string }) => (
  <div className="absolute inset-0 flex items-center justify-center overflow-hidden" style={{ background: "#0a0f22" }}>
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(70% 55% at 25% 20%, rgba(94,234,212,0.32), transparent 70%), radial-gradient(70% 60% at 85% 85%, rgba(139,92,246,0.42), transparent 70%), radial-gradient(50% 40% at 70% 30%, rgba(244,114,182,0.16), transparent 70%)",
      }}
    />
    <div className="absolute rounded-full border border-white/15" style={{ width: "62%", aspectRatio: "1" }} />
    <div className="absolute rounded-full border border-white/[0.07]" style={{ width: "84%", aspectRatio: "1" }} />
    <span className="aur-display relative font-extralight uppercase tracking-[0.06em] text-white/90" style={{ fontSize }}>
      {initials(name)}
    </span>
  </div>
);

/** Photo or monogram, filling its (sized, rounded) parent. */
export const Portrait = ({ p, helpers, monogram = 40, focus = false, shade = true }: { p: SitePlayer; helpers: SiteHelpers; monogram?: number | string; focus?: boolean; shade?: boolean }) => {
  const on = useMotionOn();
  const src = helpers.photoUrl(p);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: "inherit" }}>
      <div className="aus-zoom absolute inset-0">{src ? <PlayerPhoto player={p} src={src} masked={false} /> : <Monogram name={p.name} fontSize={monogram} />}</div>
      {src && focus && on && (
        <motion.img
          src={src}
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-top"
          style={{ filter: "blur(22px) saturate(120%)", scale: 1.12 }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 0.3, duration: 1.3, ease: "easeOut" }}
        />
      )}
      {shade && <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(4,6,13,0) 55%, rgba(4,6,13,0.6) 100%)" }} />}
      <div className="absolute inset-0" style={{ borderRadius: "inherit", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.22)" }} />
    </div>
  );
};

/* ── Player card ──────────────────────────────────────────────────────── */

export const PlayerCard = ({ p, helpers, i = 0 }: { p: SitePlayer; helpers: SiteHelpers; i?: number }) => {
  const sold = p.state === "sold";
  const c = sold ? helpers.teamColour(p.teamName) : null;
  return (
    <Rise i={i} className="min-w-0">
      <button
        type="button"
        onClick={() => helpers.openPlayer(p)}
        className="aus-card block overflow-hidden p-1.5 sm:p-2"
        style={c ? ({ "--c": rgb(glowable(c)) } as CSSProperties) : undefined}
        aria-label={`${p.name}, ${sold ? `sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : STATE_LABEL[p.state]}`}
      >
        <span className="aus-card-glow" />
        <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-[#0a0f22]">
          <Portrait p={p} helpers={helpers} monogram="clamp(30px, 6vw, 46px)" />
          <span className="aus-tag absolute left-2 top-2">No. {pad2(p.auctionSerialNumber)}</span>
          {p.playerCategory && <span className="aus-tag absolute right-2 top-2">{p.playerCategory}</span>}
          {sold && c && <span className="absolute inset-x-6 bottom-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${readable(c)}, transparent)` }} />}
        </div>
        <div className="px-1.5 pb-1.5 pt-3 sm:px-2">
          <div className="aur-display truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] sm:text-[16px]" title={p.name}>
            {p.name}
          </div>
          {/* A blank line when skill is unknown, so cards in a row stay level. */}
          <div className="aus-ink2 mt-1 truncate text-[12.5px]" aria-hidden={!p.skill || undefined}>
            {p.skill || "\u00a0"}
          </div>
          <div className="aur-hairline my-2.5" />
          {sold && c ? (
            <>
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: readable(c), boxShadow: `0 0 8px ${readable(c)}` }} />
                <span className="truncate text-[12px] font-semibold" style={{ color: readable(c) }}>
                  {p.teamName}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="aur-num text-[17px] font-semibold tracking-[-0.02em] text-white">{helpers.formatPts(p.amtSold ?? 0)}</span>
                <span className="aus-ink3 text-[11px] font-semibold">Pts</span>
              </div>
            </>
          ) : (
            <>
              <div className="aus-ink2 flex items-center gap-1.5 text-[12px] font-semibold">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${p.state === "unsold" ? "bg-[#fda4af]" : "bg-[#a78bfa]"}`} />
                {STATE_LABEL[p.state]}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="aus-ink3 text-[11px] font-semibold">Base</span>
                <span className="aur-num text-[17px] font-semibold tracking-[-0.02em] text-white/80">{helpers.formatPts(p.basePrice)}</span>
                <span className="aus-ink3 text-[11px] font-semibold">Pts</span>
              </div>
            </>
          )}
        </div>
      </button>
    </Rise>
  );
};

export const PlayerGrid = ({ players, helpers }: { players: SitePlayer[]; helpers: SiteHelpers }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
    {players.map((p, i) => (
      <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
    ))}
  </div>
);

/* ── Player sheet ─────────────────────────────────────────────────────── */

const Fact = ({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) => (
  <div className={`min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-3 ${wide ? "col-span-2" : ""}`}>
    <div className="aur-eyebrow" style={{ fontSize: 10, letterSpacing: "0.22em" }}>
      {label}
    </div>
    <div className="mt-1.5 text-[14px] font-semibold leading-snug text-white">{value}</div>
  </div>
);

export const PlayerPanel = ({ selectedPlayer: p, helpers, data }: PageProps) => {
  const wide = useMedia("(min-width: 768px)");
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const close = () => helpers.openPlayer(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const team = p?.teamId ? data.teams.find((t) => t._id === p.teamId) : undefined;
  const c = p?.state === "sold" ? helpers.teamColour(p.teamName) : null;
  const from = wide ? { opacity: 0, x: 48 } : { opacity: 0, y: 90 };
  // Real players often lack these: show only what is known, and let the last
  // fact span the row when the count is odd. Age and city live in the subline.
  const hasAge = typeof p?.age === "number" && p.age > 0;
  const facts = p
    ? (
        [
          ["Batting", p.battingStyle],
          ["Bowling", p.bowlingStyle],
          ["Form", p.form],
        ] as const
      ).filter(([, v]) => Boolean(v))
    : [];
  const subline = p ? joinParts([hasAge && `${p.age} yrs`, p.city]) : "";

  return (
    <AnimatePresence>
      {p && (
        <motion.div key="aus-panel" className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
          <div className="absolute inset-0 bg-[#02040a]/65" onClick={close} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            className="aus-sheet aur-scroll absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-[30px] md:inset-y-3 md:left-auto md:right-3 md:max-h-none md:w-[460px] md:rounded-[30px]"
            initial={from}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ ...from, transition: { duration: 0.4, ease: "easeIn" } }}
            transition={{ duration: 0.8, ease: EASE_OUT }}
          >
            <Wash tint={c} strength={0.34} />
            <div className="relative p-4 pb-8 sm:p-5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 md:hidden" aria-hidden />
              <div className="flex items-center justify-between gap-3">
                <span className="aur-eyebrow">Player · No. {pad2(p.auctionSerialNumber)}</span>
                <button ref={closeRef} type="button" onClick={close} aria-label="Close player details" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] transition-colors duration-500 hover:bg-white/[0.12]">
                  <Icon d={ICON.close} size={18} />
                </button>
              </div>

              <div className="relative mt-4 h-[min(42vh,330px)] overflow-hidden rounded-[22px] bg-[#0a0f22] md:h-[min(50vh,440px)]">
                <Portrait p={p} helpers={helpers} monogram={84} focus />
                {(p.playerCategory || p.skill) && (
                  <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
                    {p.playerCategory && <span className="aus-tag">Category {p.playerCategory}</span>}
                    {p.skill && <span className="aus-tag">{p.skill}</span>}
                  </div>
                )}
              </div>

              <h2 className="aur-display mt-5 break-words text-[clamp(26px,7vw,34px)] font-semibold leading-[1.05] tracking-[-0.03em]">{p.name}</h2>
              {subline && <p className="aus-ink2 mt-2 text-[14px]">{subline}</p>}

              {facts.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {facts.map(([label, v], k) => (
                    <Fact key={label} label={label} value={v} wide={label === "Form" || (k === facts.length - 1 && facts.length % 2 === 1)} />
                  ))}
                </div>
              )}

              <div className={`relative ${facts.length ? "mt-3" : "mt-5"} overflow-hidden rounded-[22px] border p-4 sm:p-5`} style={{ borderColor: c ? `rgba(${rgb(glowable(c))},0.45)` : "rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.04)" }}>
                {c && <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(80% 120% at 100% 0%, rgba(${rgb(glowable(c))},0.32), transparent 70%)` }} aria-hidden />}
                {p.state === "sold" && c ? (
                  <div className="relative flex items-center gap-4">
                    {team && <TeamBadge team={team} helpers={helpers} size={52} />}
                    <div className="min-w-0 flex-1">
                      <div className="aur-eyebrow" style={{ color: readable(c) }}>
                        Sold to
                      </div>
                      <div className="aur-display mt-1 truncate text-[18px] font-semibold">{p.teamName}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="aur-num text-[30px] font-semibold leading-none tracking-[-0.03em]">{helpers.formatPts(p.amtSold ?? 0)}</div>
                      <div className="aus-ink3 mt-1 text-[12px] font-semibold">Pts</div>
                    </div>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="aur-eyebrow" style={{ color: p.state === "unsold" ? "#fecdd3" : "#ddd6fe" }}>
                        {STATE_LABEL[p.state]}
                      </div>
                      <div className="aus-ink2 mt-1 text-[14px]">{p.state === "unsold" ? "Passed in this auction" : "Still to come under the hammer"}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="aur-num text-[26px] font-semibold leading-none tracking-[-0.03em] text-white/90">{helpers.formatPts(p.basePrice)}</div>
                      <div className="aus-ink3 mt-1 text-[12px] font-semibold">Base Pts</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
