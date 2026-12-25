import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL } from "../../kit";
import "./primetime-site.css";

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const GOLD = "#f5b301";
export const GOLD_HI = "#ffe08a";
export const NAVY = "#050d26";
export const FONTS = ["Anton", "Barlow+Condensed:wght@500;600;700;800"];
export const EASE = [0.16, 1, 0.3, 1] as const;
export const DIM = "rgba(255,255,255,0.68)";
export const GOLD_DIM = "rgba(255,224,138,0.82)";

const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => Number(v.trim()));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/** Text colour that reads on a fill of `hex`. */
export const inkOn = (hex: string) => (lum(hex) > 0.6 ? "#06102b" : "#ffffff");
/** The team colour, lifted when it is too dark to read on navy. */
export const onNavy = (hex: string) => {
  if (lum(hex) >= 0.42) return hex;
  const [r, g, b] = rgb(hex).split(",").map((v) => Number(v.trim()));
  const mix = (c: number) => Math.round(c + (255 - c) * 0.5);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
};

export const pts = (h: SiteHelpers, n: number) => `${h.formatPts(n)} Pts`;

export const wipe = (delay = 0): Variants => ({
  hidden: { x: "-104%" },
  show: { x: "0%", transition: { duration: 0.62, delay, ease: EASE } },
});
export const rise = (delay = 0): Variants => ({
  hidden: { y: "108%" },
  show: { y: "0%", transition: { duration: 0.6, delay, ease: EASE } },
});
export const grow = (delay = 0): Variants => ({
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.7, delay, ease: EASE } },
});
export const fadeUp = (delay = 0): Variants => ({
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, delay, ease: EASE } },
});

/* ── Decoration ───────────────────────────────────────────────────────── */

export const Chevrons = ({ n = 3, size = 18, colour = GOLD, run = false, className = "" }: { n?: number; size?: number; colour?: string; run?: boolean; className?: string }) => (
  <span className={`inline-flex shrink-0 items-center ${run ? "pts-chev-run" : ""} ${className}`} style={{ height: size, gap: size * -0.18 }} aria-hidden>
    {Array.from({ length: n }, (_, i) => (
      <svg key={i} viewBox="0 0 20 32" style={{ height: size, width: size * 0.62 }}>
        <path d="M0 0 H9 L20 16 L9 32 H0 L11 16 Z" fill={colour} />
      </svg>
    ))}
  </span>
);

export const BigChevron = ({ className, style, colour = GOLD }: { className?: string; style?: CSSProperties; colour?: string }) => (
  <svg className={className} style={style} viewBox="0 0 200 200" aria-hidden>
    <path d="M20 0 H85 L165 100 L85 200 H20 L100 100 Z" fill={colour} />
  </svg>
);

const Backdrop = ({ motionOn }: { motionOn: boolean }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(70% 55% at 82% -10%, rgba(46,92,220,0.36), rgba(46,92,220,0) 62%)," +
          "radial-gradient(50% 50% at -8% 108%, rgba(245,179,1,0.11), rgba(245,179,1,0) 60%)," +
          "linear-gradient(160deg, #081639 0%, #050d26 52%, #020617 100%)",
      }}
    />
    <div className="pts-pinstripe absolute inset-0" />
    <BigChevron className="absolute" style={{ right: "-6%", top: "8%", height: "88%", opacity: 0.04 }} />
    <BigChevron className="absolute" style={{ right: "12%", top: "8%", height: "88%", opacity: 0.022 }} colour="#7aa2ff" />
    {motionOn && (
      <div
        className="pts-beam absolute"
        style={{ top: "-20%", bottom: "-20%", left: 0, width: "16%", background: "linear-gradient(90deg, rgba(140,170,255,0), rgba(140,170,255,0.06), rgba(140,170,255,0))" }}
      />
    )}
  </div>
);

/* ── Shell: score-bug header, ticker, page, panel ─────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

const Ticker = ({ data, helpers, motionOn }: { data: PageProps["data"]; helpers: SiteHelpers; motionOn: boolean }) => {
  const t = data.tournament;
  const top = [...data.players].filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 4);
  const items = [
    `${t.name}`,
    `${t.soldCount} of ${t.playerCount} sold`,
    `${pts(helpers, t.totalSpent)} spent`,
    ...top.map((p) => `${p.name} to ${p.teamName} · ${pts(helpers, p.amtSold ?? 0)}`),
    `${t.noOfTeams} teams · ${pts(helpers, t.totalBudget)} purse`,
  ];
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center" aria-hidden={k === "b"}>
      {items.map((s, i) => (
        <span key={i} className="flex items-center whitespace-nowrap">
          <span className="pts-label px-5 text-[13px]" style={{ letterSpacing: "0.12em", color: i === 0 ? GOLD_HI : "rgba(255,255,255,0.86)" }}>{s}</span>
          <span className="block h-3 w-[3px] bg-[#f5b301]" style={{ transform: "skewX(-18deg)" }} />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative flex h-9 items-stretch overflow-hidden border-b border-[#f5b301]/25" style={{ background: "linear-gradient(180deg, rgba(10,26,70,0.92), rgba(5,13,38,0.92))" }}>
      <div className="relative z-[2] flex shrink-0 items-center gap-2 pl-4 pr-6" style={{ color: NAVY }}>
        <span className="pts-gold-metal pts-cr-s absolute inset-0" />
        <span className={`relative block h-2 w-2 rounded-full bg-[#d0142c] ${motionOn ? "pts-live-dot" : ""}`} />
        <span className="pts-display relative text-[15px]">{t.status === "live" ? "Live" : "Next"}</span>
      </div>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className={`flex w-max items-center ${motionOn ? "pts-crawl" : ""}`} style={{ height: "100%" }}>
          {row("a")}
          {row("b")}
        </div>
      </div>
    </div>
  );
};

export const Shell = ({ active, props, children }: { active: NavKey | null; props: PageProps; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn, data } = props;
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div className={`pts relative min-h-screen pb-28 ${motionOn ? "" : "pts-still"}`} style={{ background: NAVY }}>
      <Backdrop motionOn={motionOn} />
      <header className="sticky top-0 z-30" style={{ background: "rgba(5,13,38,0.9)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-6">
          <button type="button" onClick={helpers.go.tournaments} className="relative flex h-11 shrink-0 items-center gap-2 pl-3 pr-6" style={{ color: NAVY }} aria-label="CricBid home">
            <span className="pts-gold-metal pts-cr-s absolute inset-0" />
            <Chevrons n={2} size={18} colour={NAVY} className="relative" />
            <span className="pts-display relative text-[24px] leading-none">CricBid</span>
          </button>
          <span className="pts-label hidden text-[12px] lg:inline" style={{ color: GOLD_DIM }}>Prime time cricket auctions</span>
          <nav aria-label="Main" className="ml-auto grid w-full grid-cols-3 gap-1 sm:flex sm:w-auto">
            {nav.map(([k, label, go]) => {
              const on = active === k;
              return (
                <button key={k} type="button" onClick={() => go()} aria-current={on ? "page" : undefined} className="relative flex h-11 min-w-0 items-center justify-center px-3 sm:px-6">
                  <span className={`${on ? "pts-gold-metal" : "pts-navy-slab"} pts-par-s absolute inset-0`} />
                  {!on && <span className="pts-edge absolute inset-x-3 top-0 h-px opacity-60" />}
                  <span className="pts-label relative truncate text-[13px] tracking-[0.04em] sm:text-[15px] sm:tracking-[0.12em]" style={{ color: on ? NAVY : "#fff" }}>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        <span className="pts-edge-solid block h-[3px]" />
        <Ticker data={data} helpers={helpers} motionOn={motionOn} />
      </header>
      <main className="relative z-[1] mx-auto max-w-[1320px] px-4 pt-7 sm:px-6 sm:pt-10">{children}</main>
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Headings, tags, buttons ──────────────────────────────────────────── */

export const PageTitle = ({ kicker, title, right }: { kicker: ReactNode; title: ReactNode; right?: ReactNode }) => (
  <motion.div initial="hidden" animate="show" className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <motion.div variants={fadeUp(0)} className="flex items-center gap-3">
        <Chevrons n={3} size={18} />
        <span className="pts-label min-w-0 truncate text-[13px] sm:text-[14px]" style={{ color: GOLD_HI }}>{kicker}</span>
      </motion.div>
      <div className="overflow-hidden pb-1 pt-2">
        <motion.h1 variants={rise(0.06)} className="pts-display text-[46px] sm:text-[72px] lg:text-[88px]" style={{ textShadow: "0 8px 30px rgba(0,0,0,0.45)" }}>
          {title}
        </motion.h1>
      </div>
      <motion.div variants={grow(0.25)} className="pts-edge-solid mt-2 h-[5px] w-40 origin-left sm:w-64" />
    </div>
    {right && <motion.div variants={fadeUp(0.2)} className="min-w-0">{right}</motion.div>}
  </motion.div>
);

export const Tag = ({ children, tone = "royal", className = "" }: { children: ReactNode; tone?: "gold" | "royal" | "navy" | "slate"; className?: string }) => (
  <span className={`relative inline-flex h-7 shrink-0 items-center whitespace-nowrap px-4 ${className}`} style={{ color: tone === "gold" ? NAVY : "#fff" }}>
    <span className={`pts-${tone === "gold" ? "gold-metal" : `${tone}-slab`} pts-par-s absolute inset-0`} />
    <span className="pts-label relative text-[12px]" style={{ letterSpacing: "0.14em" }}>{children}</span>
  </span>
);

export const STATUS_LABEL: Record<TournamentStatus, string> = { upcoming: "Upcoming", live: "Auction live", completed: "Completed" };

export const StatusTag = ({ status, motionOn }: { status: TournamentStatus; motionOn: boolean }) =>
  status === "live" ? (
    <span className="relative inline-flex h-7 shrink-0 items-center gap-2 px-4" style={{ color: NAVY }}>
      <span className="pts-gold-metal pts-par-s absolute inset-0" />
      <span className={`relative block h-2 w-2 rounded-full bg-[#d0142c] ${motionOn ? "pts-live-dot" : ""}`} />
      <span className="pts-label relative text-[12px]" style={{ letterSpacing: "0.14em" }}>Live now</span>
    </span>
  ) : (
    <Tag tone={status === "upcoming" ? "royal" : "slate"}>{STATUS_LABEL[status]}</Tag>
  );

export const SlabButton = ({ children, onClick, gold, className = "", motionOn = false, label }: { children: ReactNode; onClick: () => void; gold?: boolean; className?: string; motionOn?: boolean; label?: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className={`pts-hover-x group relative inline-flex h-12 items-center gap-3 overflow-hidden pl-5 pr-9 ${className}`} style={{ color: gold ? NAVY : "#fff" }}>
    <span className={`${gold ? "pts-gold-metal" : "pts-navy-slab"} pts-cr-m absolute inset-0`} />
    {!gold && <span className="pts-edge-solid absolute inset-x-0 top-0 h-[2px]" />}
    {gold && motionOn && <span className="pts-sweep pts-sweep-loop" style={{ ["--pts-delay" as string]: "1.2s" } as CSSProperties} />}
    <span className="pts-display relative text-[20px] leading-none">{children}</span>
    <Chevrons n={2} size={16} colour={gold ? NAVY : GOLD} className="pts-arrow relative" />
  </button>
);

export const BackButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="group relative inline-flex h-10 items-center gap-2 pl-6 pr-5">
    <span className="pts-navy-slab pts-par-s absolute inset-0" />
    <svg viewBox="0 0 20 32" className="relative h-3.5 w-2.5 transition-transform group-hover:-translate-x-1" aria-hidden>
      <path d="M20 0 H11 L0 16 L11 32 H20 L9 16 Z" fill={GOLD} />
    </svg>
    <span className="pts-label relative text-[13px]" style={{ letterSpacing: "0.14em" }}>{children}</span>
  </button>
);

/** Section header inside a page: label, a gold rule, an optional action. */
export const SectionHead = ({ title, note, action }: { title: string; note?: ReactNode; action?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
    <div className="relative flex h-10 items-center gap-3 pl-4 pr-8" style={{ color: NAVY }}>
      <span className="pts-gold-metal pts-cr-s absolute inset-0" />
      <span className="pts-display relative text-[22px] leading-none">{title}</span>
    </div>
    {note && <span className="pts-label text-[13px]" style={{ color: DIM }}>{note}</span>}
    <span className="hidden h-px min-w-[40px] flex-1 sm:block" style={{ background: "linear-gradient(90deg, rgba(245,179,1,0.5), rgba(245,179,1,0))" }} />
    {action}
  </div>
);

/** A row of numbers on a slanted navy ribbon, divided by skewed gold ticks. */
export const StatRibbon = ({ cells, className = "", size = "md" }: { cells: { label: string; value: ReactNode; hi?: boolean }[]; className?: string; size?: "md" | "lg" }) => (
  <div className={`relative ${className}`} style={{ filter: "drop-shadow(0 10px 22px rgba(0,0,0,0.4))" }}>
    <span className="pts-navy-slab pts-cr-m absolute inset-0" />
    <span className="pts-edge absolute inset-x-0 top-0 h-[2px]" />
    <div className="relative grid grid-cols-2 sm:flex sm:items-stretch">
      {cells.map((c, i) => (
        <div key={c.label} className={`relative flex min-w-0 flex-1 flex-col justify-center px-4 sm:px-5 ${size === "lg" ? "py-4" : "py-3"} ${i % 2 === 1 ? "" : ""}`}>
          {i > 0 && <span className="absolute left-0 hidden sm:block" style={{ top: "22%", bottom: "22%", width: 3, background: GOLD, transform: "skewX(-18deg)", opacity: 0.8 }} />}
          {i % 2 === 1 && <span className="absolute left-0 sm:hidden" style={{ top: "22%", bottom: "22%", width: 3, background: GOLD, transform: "skewX(-18deg)", opacity: 0.8 }} />}
          <span className="pts-label truncate text-[11px] sm:text-[12px]" style={{ color: GOLD_DIM }}>{c.label}</span>
          <span className={`pts-display pts-num truncate leading-[1.08] ${size === "lg" ? "text-[28px] sm:text-[38px]" : "text-[24px] sm:text-[30px]"}`} style={{ color: c.hi ? GOLD_HI : "#fff" }}>{c.value}</span>
        </div>
      ))}
    </div>
  </div>
);

/** A skewed meter. */
export const Meter = ({ value, colour, h = 8 }: { value: number; colour?: string; h?: number }) => (
  <span className="relative block overflow-hidden" style={{ height: h, background: "rgba(255,255,255,0.1)", transform: "skewX(-20deg)" }}>
    <motion.span
      className={`absolute inset-0 origin-left ${colour ? "" : "pts-gold-flat"}`}
      style={colour ? { background: colour } : undefined}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
      transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
    />
  </span>
);

/* ── Team badge ───────────────────────────────────────────────────────── */

export const TeamBadge = ({ team, helpers, size = 48 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const c = helpers.teamColour(team);
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size * 1.25, height: size }} aria-hidden>
      <span className="pts-gold-metal pts-shield absolute inset-0" />
      <span className="pts-shield absolute" style={{ inset: Math.max(2, size * 0.06), background: `linear-gradient(160deg, ${c} 0%, ${c} 55%, rgba(${rgb(c)},0.75) 100%)` }} />
      <span className="pts-display relative" style={{ fontSize: size * 0.46, color: inkOn(c), lineHeight: 1 }}>{team.short}</span>
    </span>
  );
};

/* ── Player photo ─────────────────────────────────────────────────────── */

/** Photo, or a broadcast-style initials card when there is none. */
export const Photo = ({ p, helpers, initials = "text-[56px]" }: { p: SitePlayer; helpers: SiteHelpers; initials?: string }) => {
  const src = helpers.photoUrl(p);
  return (
    <div className="absolute inset-0" style={{ background: "linear-gradient(170deg, #17337f 0%, #0a1a46 60%, #050d26 100%)" }}>
      {!src && (
        <svg viewBox="0 0 100 80" className="absolute bottom-0 left-1/2 w-[92%] -translate-x-1/2" style={{ opacity: 0.16 }} aria-hidden>
          <circle cx="50" cy="22" r="17" fill="#9db4ff" />
          <path d="M4 80 C8 52 28 42 50 42 C72 42 92 52 96 80 Z" fill="#9db4ff" />
        </svg>
      )}
      <PlayerPhoto player={p} src={src} masked={false} className="pts-photo-zoom" initialsClassName={`pts-display !opacity-100 !items-start pt-[16%] text-[#f5b301] ${initials}`} />
    </div>
  );
};

/* ── Player card ──────────────────────────────────────────────────────── */

/** Only the first cards stagger in; the rest of a long registry appears at once. */
const STAGGER_CAP = 20;

export const PlayerCard = ({ p, helpers, i = 0 }: { p: SitePlayer; helpers: SiteHelpers; i?: number }) => {
  const sold = p.state === "sold";
  const col = sold ? helpers.teamColour(p.teamName) : null;
  const outcome = sold ? `sold to ${p.teamName} for ${pts(helpers, p.amtSold ?? 0)}` : `${STATE_LABEL[p.state]}, base ${pts(helpers, p.basePrice)}`;
  return (
    <motion.button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      className="pts-hover group relative block w-full min-w-0 text-left"
      initial={i < STAGGER_CAP ? { opacity: 0, y: 22 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 + i * 0.035, ease: EASE }}
      aria-label={`${p.name}, number ${p.auctionSerialNumber}, ${outcome}`}
    >
      <div className="relative aspect-[4/5] w-full">
        <span className={`${p.playerCategory === "Icon" ? "pts-gold-metal" : "pts-royal-slab"} pts-card-clip absolute inset-0`} />
        <div className="pts-card-clip absolute left-[3px] top-[3px] overflow-hidden" style={{ right: 3, bottom: 3 }}>
          <div className={`absolute inset-0 ${p.state === "unsold" ? "grayscale-[0.85]" : ""}`}>
            <Photo p={p} helpers={helpers} initials="text-[52px] sm:text-[64px]" />
          </div>
          <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(5,13,38,0.92) 0%, rgba(5,13,38,0.3) 30%, rgba(5,13,38,0) 52%)" }} />
          {col && <div className="absolute inset-0" style={{ background: `linear-gradient(200deg, rgba(${rgb(col)},0) 55%, rgba(${rgb(col)},0.35) 100%)` }} />}
          <span className="pts-sweep pts-sweep-hover" />
          <span className="pts-display pts-outline-num pts-num absolute left-2.5 top-1.5 text-[34px] leading-none sm:text-[42px]">{String(p.auctionSerialNumber).padStart(2, "0")}</span>
          {p.playerCategory && (
            <span className="absolute right-0 top-2">
              <Tag tone={p.playerCategory === "Icon" ? "gold" : "navy"} className="!h-6 !px-3">{p.playerCategory}</Tag>
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5 pr-6">
            <div className="pts-display line-clamp-2 break-words text-[19px] leading-[1.02] sm:text-[23px]" style={{ textShadow: "0 3px 14px rgba(0,0,0,0.6)" }}>{p.name}</div>
            {p.skill && <div className="pts-label mt-1 truncate text-[11px]" style={{ color: GOLD_HI, letterSpacing: "0.12em" }}>{p.skill}</div>}
          </div>
        </div>
      </div>
      {/* outcome slab */}
      <div className="relative mt-1.5 flex min-h-[46px] items-stretch overflow-hidden">
        <span className={`${sold ? "pts-navy-slab" : "pts-navy-slab opacity-70"} pts-cr-s absolute inset-0`} />
        <span className="relative w-[5px] shrink-0" style={{ background: col ?? (p.state === "unsold" ? "#64748b" : GOLD) }} />
        <div className="relative flex min-w-0 flex-1 flex-col justify-center py-1 pl-2.5 pr-5">
          <span className="pts-label truncate text-[10.5px]" style={{ color: col ? onNavy(col) : p.state === "unsold" ? "#cbd5e1" : GOLD_DIM, letterSpacing: "0.1em" }}>
            {sold ? p.teamName : STATE_LABEL[p.state]}
          </span>
          <span className="pts-display pts-num truncate text-[19px] leading-[1.05]" style={{ color: sold ? GOLD_HI : "#fff" }}>
            {sold ? helpers.formatPts(p.amtSold ?? 0) : `Base ${helpers.formatPts(p.basePrice)}`}
            <span className="pts-label ml-1 text-[11px]" style={{ color: DIM }}>Pts</span>
          </span>
        </div>
      </div>
    </motion.button>
  );
};

export const PlayerGrid = ({ players, helpers }: { players: SitePlayer[]; helpers: SiteHelpers }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-5">
    {players.map((p, i) => <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />)}
  </div>
);

/** Empty board: a slab with a big chevron and a line. */
export const EmptyBoard = ({ title, line, action }: { title: string; line: string; action?: ReactNode }) => (
  <div className="relative mt-6 overflow-hidden px-6 py-12 text-center sm:py-16">
    <span className="pts-navy-slab pts-cr-l absolute inset-0 opacity-80" />
    <span className="pts-edge absolute inset-x-0 top-0 h-[2px]" />
    <BigChevron className="absolute left-1/2 top-1/2 h-[140%] -translate-x-1/2 -translate-y-1/2" style={{ opacity: 0.05 }} />
    <div className="relative">
      <Chevrons n={4} size={26} run className="mx-auto" />
      <div className="pts-display mt-4 text-[34px] sm:text-[48px]">{title}</div>
      <p className="mx-auto mt-2 max-w-md text-[17px]" style={{ color: DIM }}>{line}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  </div>
);

/** Search field in a navy slab with a gold edge. */
export const SearchField = ({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) => (
  <label className="relative flex h-12 w-full min-w-0 shrink-0 items-center sm:w-auto sm:flex-1">
    <span className="pts-navy-slab pts-cr-m absolute inset-0" />
    <span className="pts-edge-solid absolute inset-x-0 bottom-0 h-[2px]" />
    <svg viewBox="0 0 24 24" className="relative ml-4 h-5 w-5 shrink-0" fill="none" stroke={GOLD} strokeWidth="2.4" aria-hidden>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 L21 21" strokeLinecap="round" />
    </svg>
    <span className="sr-only">{label}</span>
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      className="relative h-full min-w-0 flex-1 bg-transparent pl-3 pr-8 text-[17px] font-semibold tracking-wide text-white outline-none focus-visible:!outline-none"
    />
  </label>
);

/* ── Tournament helpers ───────────────────────────────────────────────── */

/** A line of facts split by gold dots; empty parts are dropped, and nothing renders when all are empty. */
export const MetaLine = ({ parts, className = "", style }: { parts: Array<ReactNode | false | null | undefined | "">; className?: string; style?: CSSProperties }) => {
  const kept = parts.filter((p) => p !== "" && p !== null && p !== undefined && p !== false);
  if (!kept.length) return null;
  return (
    <p className={className} style={style}>
      {kept.map((p, i) => (
        <span key={i}>
          {i > 0 && <span style={{ color: GOLD }}> · </span>}
          {p}
        </span>
      ))}
    </p>
  );
};

/** Display-size classes that step down as a name gets longer. */
export const nameScale = (name: string, sizes: [string, string, string]) => (name.length > 44 ? sizes[2] : name.length > 26 ? sizes[1] : sizes[0]);

/** The categories worth showing: no blanks. */
export const categoriesOf = (t: SiteTournament) => t.playerCategories.filter(Boolean);

/** Day, month and year for a date block; `tba` when the auction has no date yet. */
export const dateParts = (helpers: SiteHelpers, iso: string) => {
  if (!iso) return { tba: true, d: "TBA", m: "", y: "" };
  const [d, m = "", y = ""] = helpers.formatDate(iso).split(" ");
  return { tba: false, d, m, y };
};

/** Sort key that puts tournaments without a date after the dated ones. */
export const dateKey = (iso: string) => iso || "9999";

export const featuredOf = (list: SiteTournament[]) =>
  list.find((t) => t.status === "live") ?? [...list].filter((t) => t.status === "upcoming").sort((a, b) => dateKey(a.auctionDate).localeCompare(dateKey(b.auctionDate)))[0] ?? list[0];

/* ── Player detail panel: a broadcast takeover card ───────────────────── */

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="panel"
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6"
          style={{ background: "rgba(2,6,23,0.72)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={() => helpers.openPlayer(null)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            onClick={(e) => e.stopPropagation()}
            className="pts-scroll relative max-h-[92vh] w-full max-w-[880px] overflow-y-auto overflow-x-hidden"
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: 30, transition: { duration: 0.2 } }}
            variants={{ hidden: { y: 40, opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: 0.45, ease: EASE } } }}
          >
            <PanelBody p={p} helpers={helpers} motionOn={motionOn} closeRef={closeRef} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PanelBody = ({ p, helpers, motionOn, closeRef }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean; closeRef: React.RefObject<HTMLButtonElement> }) => {
  const sold = p.state === "sold";
  const col = sold ? helpers.teamColour(p.teamName) : null;
  type Cell = { label: string; value: string; hi?: boolean };
  const stats = ([
    p.age ? { label: "Age", value: `${p.age}` } : null,
    p.city ? { label: "City", value: p.city } : null,
    // unsold / yet to bid already print the base price in the outcome slab
    sold ? { label: "Base", value: helpers.formatPts(p.basePrice), hi: true } : null,
    { label: "No.", value: String(p.auctionSerialNumber).padStart(2, "0") },
  ] as (Cell | null)[]).filter((c): c is Cell => c !== null);
  const styles = [
    ["Batting", p.battingStyle],
    ["Bowling", p.bowlingStyle],
  ].filter(([, v]) => Boolean(v));
  return (
    <div className="relative">
      {/* slab body */}
      <span className="pts-navy-slab absolute inset-0 sm:[clip-path:polygon(0_0,100%_0,100%_calc(100%-40px),calc(100%-40px)_100%,0_100%)]" />
      <span className="pts-pinstripe absolute inset-0" />
      <span className="pts-edge-solid absolute inset-x-0 top-0 z-[3] h-1" />
      <BigChevron className="pointer-events-none absolute -right-10 top-0 h-full" style={{ opacity: 0.05 }} />

      <button
        ref={closeRef}
        type="button"
        onClick={() => helpers.openPlayer(null)}
        className="absolute right-3 top-4 z-[5] flex h-11 w-11 items-center justify-center"
        aria-label="Close player details"
      >
        <span className="pts-gold-metal pts-par-s absolute inset-0" />
        <svg viewBox="0 0 24 24" className="relative h-5 w-5" stroke={NAVY} strokeWidth="3" strokeLinecap="round" aria-hidden>
          <path d="M6 6 L18 18 M18 6 L6 18" />
        </svg>
      </button>

      <div className="relative grid sm:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
        {/* photo, slanted, with a gold edge-light wiping in behind it */}
        <div className="relative h-[300px] overflow-hidden sm:h-auto sm:min-h-[420px]">
          <motion.span variants={wipe(0.05)} className="pts-royal-slab pts-photo-clip absolute inset-0 opacity-60" />
          <motion.span variants={wipe(0.1)} className="pts-gold-metal pts-photo-clip absolute inset-y-0 left-0" style={{ right: 14 }} />
          <motion.div variants={wipe(0.16)} className="pts-photo-clip absolute inset-y-0 left-0 overflow-hidden" style={{ right: 22 }}>
            <div className={`absolute inset-0 ${p.state === "unsold" ? "grayscale-[0.85]" : ""}`}>
              <Photo p={p} helpers={helpers} initials="text-[110px]" />
            </div>
            <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(5,13,38,0.9) 0%, rgba(5,13,38,0.2) 30%, rgba(5,13,38,0) 50%)" }} />
            {col && <div className="absolute inset-0" style={{ background: `linear-gradient(200deg, rgba(${rgb(col)},0) 50%, rgba(${rgb(col)},0.35) 100%)` }} />}
            <span className="pts-display pts-outline-num pts-num absolute left-4 top-3 text-[64px] leading-none">{String(p.auctionSerialNumber).padStart(2, "0")}</span>
          </motion.div>
        </div>

        <div className="relative flex min-w-0 flex-col justify-center px-5 pb-7 pt-5 sm:py-9 sm:pl-4 sm:pr-10">
          <motion.div variants={fadeUp(0.25)} className="flex flex-wrap items-center gap-1.5 pr-12">
            <Chevrons n={3} size={20} />
            {p.playerCategory && <Tag tone="gold">{p.playerCategory}</Tag>}
            {p.skill && <Tag>{p.skill}</Tag>}
          </motion.div>
          <div className="mt-3 overflow-hidden pb-1">
            <motion.h2 variants={rise(0.3)} className="pts-display break-words text-[40px] sm:text-[56px]" style={{ overflowWrap: "anywhere" }}>
              {p.name}
            </motion.h2>
          </div>
          <motion.div variants={grow(0.45)} className="pts-edge-solid h-1 w-1/2 origin-left" />

          {(styles.length > 0 || p.form) && (
          <motion.dl variants={fadeUp(0.4)} className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2.5 text-[17px] sm:grid-cols-2">
            {styles.map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="pts-label text-[11px]" style={{ color: GOLD_DIM }}>{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
            {p.form && (
              <div className="min-w-0 sm:col-span-2">
                <dt className="pts-label text-[11px]" style={{ color: GOLD_DIM }}>Form</dt>
                <dd className="pts-display text-[24px] tracking-wide">{p.form}</dd>
              </div>
            )}
          </motion.dl>
          )}

          <motion.div variants={fadeUp(0.5)} className="mt-5">
            <StatRibbon cells={stats} />
          </motion.div>

          {/* outcome */}
          <div className="mt-4 overflow-hidden">
            <motion.div variants={wipe(0.6)} className="relative">
              {sold && col ? (
                <div className="relative flex flex-wrap items-center gap-x-5 gap-y-1 overflow-hidden py-3 pl-5 pr-10" style={{ color: inkOn(col) }}>
                  <span className="pts-cr-m absolute inset-0" style={{ background: `linear-gradient(90deg, ${col} 0%, ${col} 60%, rgba(${rgb(col)},0.75) 100%)` }} />
                  <span className="pts-gold-metal absolute inset-y-0 left-0 w-1.5" />
                  {motionOn && <span className="pts-sweep pts-sweep-loop" style={{ ["--pts-delay" as string]: "0.9s" } as CSSProperties} />}
                  <div className="relative min-w-0">
                    <div className="pts-label text-[12px] opacity-85">Sold to</div>
                    <div className="pts-display truncate text-[26px] leading-[1.05]">{p.teamName}</div>
                  </div>
                  <div className="relative ml-auto flex items-baseline gap-1.5">
                    <span className="pts-display pts-num text-[44px] leading-none">{helpers.formatPts(p.amtSold ?? 0)}</span>
                    <span className="pts-display text-[18px]">Pts</span>
                  </div>
                </div>
              ) : (
                <div className="relative flex flex-wrap items-center gap-x-5 gap-y-1 py-3 pl-5 pr-10">
                  <span className={`${p.state === "unsold" ? "pts-slate-slab" : "pts-royal-slab"} pts-cr-m absolute inset-0`} />
                  <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: p.state === "unsold" ? "#94a3b8" : GOLD }} />
                  <div className="relative">
                    <div className="pts-label text-[12px]" style={{ color: p.state === "unsold" ? "#cbd5e1" : GOLD_HI }}>{p.state === "unsold" ? "Went unsold" : "On the block soon"}</div>
                    <div className="pts-display text-[26px] leading-[1.05]">{STATE_LABEL[p.state]}</div>
                  </div>
                  <div className="relative ml-auto text-right">
                    <div className="pts-label text-[12px]" style={{ color: DIM }}>Base price</div>
                    <div className="pts-display pts-num text-[32px] leading-none">{pts(helpers, p.basePrice)}</div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};
