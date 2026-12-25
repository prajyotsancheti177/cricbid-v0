import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts, squadFill } from "../../kit";
import "./newsroom-site.css";

/* ── Basics ───────────────────────────────────────────────────────────── */

export const EASE = [0.7, 0, 0.2, 1] as const;
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const useNewsFonts = () =>
  useGoogleFonts(["Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;0,900;1,700;1,800;1,900", "Barlow:wght@500;600;700"]);

/** Dark or light ink for text sitting on a team colour. */
export const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => parseInt(n, 10) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return l > 0.36 ? "#111318" : "#ffffff";
};

export const STATUS_TAB: Record<TournamentStatus, { label: string; tone: string }> = {
  live: { label: "Live now", tone: "sn-tab--red" },
  upcoming: { label: "Coming up", tone: "sn-tab--dark" },
  completed: { label: "Final result", tone: "sn-tab--grey" },
};

/** Cards past this index appear at once: a 300-player grid must not stagger for seconds. */
const STAGGER_MAX = 24;

/** An entrance that rises in, staggered by index; past STAGGER_MAX there is no entrance at all. */
export const rise = (i = 0, y = 16) =>
  i < STAGGER_MAX
    ? {
        initial: { opacity: 0, y },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, delay: Math.min(i, 12) * 0.04, ease: EASE_OUT },
      }
    : { initial: false as const };

/** "Cat A" for a letter grade, the name itself for a named category ("Icon", "Marquee"); "" stays "". */
export const catLabel = (c: string, long = false) => (!c ? "" : c.length <= 2 ? `${long ? "Category" : "Cat"} ${c}` : c);

/* ── Clock + the masthead ─────────────────────────────────────────────── */

const Clock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="sn-tnum">
      {String(now.getHours()).padStart(2, "0")}
      <span className="sn-colon">:</span>
      {String(now.getMinutes()).padStart(2, "0")}
    </span>
  );
};

export const Logo = ({ className = "" }: { className?: string }) => (
  <span className={`sn-logo ${className}`} aria-hidden>
    <span className="text-[1.25em]">CB</span>
    <b className="text-[0.95em]">24</b>
  </span>
);

type NavKey = "tournaments" | "players" | "teams";

const Masthead = ({ helpers, active, tournamentName }: { helpers: SiteHelpers; active: NavKey; tournamentName: string }) => {
  const items: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div className="border-b border-white/10 bg-[rgba(11,12,16,0.94)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1320px] items-stretch gap-2 px-2.5 sm:gap-4 md:px-6">
        <button
          type="button"
          onClick={helpers.go.tournaments}
          className="sn-focus my-2 flex shrink-0 items-stretch shadow-[0_8px_18px_-8px_rgba(0,0,0,0.7)]"
          aria-label="CricBid 24, all tournaments"
        >
          <Logo className="w-12 text-[17px]" />
          <span className="sn-cond hidden min-w-0 flex-col justify-center bg-[var(--sn-paper)] px-3 text-left text-[var(--sn-ink)] md:flex">
            <span className="text-[17px] font-extrabold uppercase leading-none tracking-[0.02em]">Auction desk</span>
            <span className="mt-1 max-w-[15rem] truncate text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-[#4b5058]">{tournamentName}</span>
          </span>
        </button>
        <nav aria-label="Site" className="flex min-w-0 items-stretch">
          {items.map(([k, label, go]) => (
            <button
              key={k}
              type="button"
              onClick={() => go()}
              aria-current={active === k ? "page" : undefined}
              className="sn-nav sn-focus px-3 text-[15px] sm:px-5 sm:text-[17px]"
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="sn-cond ml-auto hidden items-stretch py-2 lg:flex">
          <span className="flex items-center gap-2 bg-[var(--sn-red)] px-3 text-[17px] font-extrabold uppercase italic tracking-[0.06em] text-white">
            <span className="sn-dot text-white" />
            Live
          </span>
          <span className="flex items-center bg-[var(--sn-ink)] px-3 text-[18px] font-bold text-white ring-1 ring-inset ring-white/10">
            <Clock />
          </span>
        </div>
      </div>
    </div>
  );
};

/* ── Ticker: the auction wire under the masthead ──────────────────────── */

const Ticker = ({ data, helpers }: Pick<PageProps, "data" | "helpers">) => {
  const items = useMemo(() => {
    const t = data.tournament;
    const sold = data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0));
    const list: string[] = [
      `${t.name}: ${t.soldCount} of ${t.playerCount} players sold, ${helpers.formatPts(t.totalSpent)} Pts spent`,
      ...sold.slice(0, 6).map((p) => `Sold: ${p.name} to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts`),
      ...data.teams.map((tm) => `${tm.name} ${helpers.formatPts(tm.remainingBudget)} Pts left`),
      ...data.tournaments.filter((x) => x.status === "upcoming").map((x) => `Coming up: ${joinParts([x.name, x.city, helpers.formatDate(x.auctionDate)], ", ")}`),
    ];
    return list;
  }, [data, helpers]);
  const dur = Math.max(40, items.join(" ").length / 5);
  const run = (hidden: boolean) => (
    <div className="flex items-center pr-[1.1em]" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <span key={i} className="flex items-center">
          {it}
          <span className="sn-tick-sep" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="sn-ticker h-9 text-[15px] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.8)]" role="marquee" aria-label="Auction wire">
      <div className="flex shrink-0 items-center bg-[var(--sn-red)] px-3 font-extrabold italic tracking-[0.08em] text-white sm:px-4">Latest</div>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className="sn-ticker-track h-full items-center" style={{ ["--sn-ticker-dur" as string]: `${dur}s` } as CSSProperties}>
          {run(false)}
          {run(true)}
        </div>
      </div>
    </div>
  );
};

/* ── Studio background ────────────────────────────────────────────────── */

const PANELS: [number, number, number, number, boolean][] = [
  [3, 9, 14, 16, false],
  [18, 4, 9, 11, true],
  [70, 7, 12, 15, false],
  [84, 24, 13, 19, true],
  [5, 55, 10, 14, true],
  [80, 62, 16, 12, false],
];

const Studio = () => (
  <div className="sn-studio pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
    <div className="sn-wall absolute inset-0" />
    {PANELS.map(([l, t, w, h, red], i) => (
      <div key={i} className={`sn-panel ${red ? "sn-panel--red" : ""}`} style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} />
    ))}
    <svg className="absolute right-[-18%] top-[-6%] h-[80vh] max-h-[900px] opacity-[0.1] md:right-[-6%]" viewBox="0 0 400 400" fill="none" stroke="#fff" strokeWidth="1.2">
      <circle cx="200" cy="200" r="150" />
      <ellipse cx="200" cy="200" rx="60" ry="150" />
      <ellipse cx="200" cy="200" rx="110" ry="150" />
      <line x1="50" y1="200" x2="350" y2="200" />
      <ellipse cx="200" cy="200" rx="150" ry="55" />
      <ellipse cx="200" cy="200" rx="150" ry="105" />
      <g className="sn-ring">
        <circle cx="200" cy="200" r="185" strokeDasharray="2 10" />
        <circle cx="200" cy="200" r="196" strokeOpacity="0.5" />
      </g>
    </svg>
    <div className="sn-sweep" />
    <div className="sn-scan absolute inset-0 opacity-30" />
  </div>
);

/* ── Shell ────────────────────────────────────────────────────────────── */

export const Shell = ({ props, active, children }: { props: PageProps; active: NavKey; children: ReactNode }) => {
  useNewsFonts();
  const { data, helpers, motionOn } = props;
  return (
    <div className={`sn ${motionOn ? "" : "sn-still"} relative min-h-screen overflow-x-hidden bg-[#0b0c10] text-white`}>
      <Studio />
      <header className="sticky top-0 z-30">
        <Masthead helpers={helpers} active={active} tournamentName={data.tournament.name} />
        <Ticker data={data} helpers={helpers} />
      </header>
      <main className="relative z-10 mx-auto max-w-[1320px] px-3 pb-12 pt-6 sm:px-4 md:px-6 md:pt-9">{children}</main>
      <footer className="relative z-10 mx-auto max-w-[1320px] px-3 pb-28 sm:px-4 md:px-6">
        <div className="sn-cond flex items-center gap-3 border-t border-white/10 pt-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55">
          <Logo className="h-6 w-10 shrink-0 text-[12px]" />
          <span className="truncate">CricBid 24 · Auction desk · Every bid, as it happens</span>
        </div>
      </footer>
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Headline strap: the page title as a lower third ──────────────────── */

export const Strap = ({
  tab,
  tone = "sn-tab--red",
  live = false,
  aside,
  headline,
  sub,
  size = "text-[clamp(2.1rem,6.2vw,4.6rem)]",
}: {
  tab: string;
  tone?: string;
  live?: boolean;
  aside?: ReactNode;
  headline: ReactNode;
  sub: ReactNode[];
  size?: string;
}) => (
  <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
    <div className="flex flex-wrap items-end gap-1.5">
      <span className={`sn-tab ${tone} h-9 text-[19px]`}>
        {live && <span className="sn-dot text-white" />}
        {tab}
      </span>
      {aside}
    </div>
    <div className="flex items-stretch">
      <h1 className={`sn-headbar min-w-0 flex-1 break-words px-3 pb-1.5 pt-3 sm:px-4 ${size}`}>
        {headline}
        <span className="sn-wipe" />
      </h1>
      <Logo className="hidden w-20 shrink-0 flex-col text-[22px] sm:flex" />
    </div>
    {sub.some(Boolean) && (
    <div className="sn-subbar flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-[15px] sm:px-4 sm:text-[16px]">
      {sub.filter(Boolean).map((s, i) => (
        <span key={i} className="flex min-w-0 items-center gap-3">
          {i > 0 && <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--sn-red)]" aria-hidden />}
          <span className="min-w-0 break-words">{s}</span>
        </span>
      ))}
    </div>
    )}
  </motion.div>
);

/** A section slug: red tab, hairline, optional meta. */
export const Slug = ({ label, meta, tone = "sn-tab--red", id }: { label: string; meta?: ReactNode; tone?: string; id?: string }) => (
  <div className="mb-3 flex items-center gap-3">
    <h2 id={id} className={`sn-tab ${tone} h-8 text-[17px]`}>
      {label}
    </h2>
    <span className="h-px min-w-4 flex-1 bg-white/15" />
    {meta && <span className="sn-cond shrink-0 text-[14px] font-bold uppercase tracking-[0.14em] text-white/60">{meta}</span>}
  </div>
);

export const BackTab = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="sn-focus sn-cond group mb-4 inline-flex h-10 items-center gap-2 bg-white/[0.06] pl-2 pr-4 text-[15px] font-bold uppercase tracking-[0.12em] text-white/80 ring-1 ring-inset ring-white/10 hover:bg-white/10 hover:text-white"
  >
    <span className="flex h-7 w-7 items-center justify-center bg-[var(--sn-red)] text-white transition-transform group-hover:-translate-x-0.5" aria-hidden>
      <svg viewBox="0 0 10 10" className="h-3 w-3" fill="currentColor">
        <path d="M7 0 2 5l5 5V0z" />
      </svg>
    </span>
    {label}
  </button>
);

/* ── Team badge: a squared channel bug in the team colour ─────────────── */

export const TeamBadge = ({ team, helpers, size = 48 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const c = helpers.teamColour(team);
  return (
    <span
      className="sn-cond relative inline-flex shrink-0 items-center justify-center font-black italic tracking-[-0.02em]"
      style={{ width: size, height: size, background: c, color: inkOn(c), fontSize: size * 0.44 }}
      aria-hidden
    >
      {team.short}
      <span className="absolute inset-x-0 bottom-0 h-[10%] bg-black/25" />
    </span>
  );
};

/* ── Player card: a studio monitor with a name strap ──────────────────── */

export const Outcome = ({ p, helpers, className = "h-10 text-[15px]" }: { p: SitePlayer; helpers: SiteHelpers; className?: string }) => {
  if (p.state === "sold") {
    const c = helpers.teamColour(p.teamName);
    return (
      <div className={`sn-cond flex items-stretch font-extrabold uppercase ${className}`}>
        <span className="w-1.5 shrink-0" style={{ background: c }} />
        <span className="flex min-w-0 flex-1 items-center bg-[var(--sn-paper)] px-2 text-[var(--sn-ink)]">
          <span className="truncate">{p.teamName}</span>
        </span>
        <span className="sn-tnum flex shrink-0 items-center bg-[var(--sn-red)] px-2 text-white">{helpers.formatPts(p.amtSold ?? 0)}</span>
      </div>
    );
  }
  const unsold = p.state === "unsold";
  return (
    <div className={`sn-cond flex items-stretch font-bold uppercase ${className}`}>
      <span className={`flex min-w-0 flex-1 items-center px-2 tracking-[0.06em] ${unsold ? "bg-[#3a3e47] text-white/85" : "bg-[var(--sn-ink)] text-white ring-1 ring-inset ring-white/10"}`}>
        <span className="truncate">{STATE_LABEL[p.state]}</span>
      </span>
      <span className="sn-tnum flex shrink-0 items-center gap-1 bg-white/[0.08] px-2 text-white/80">
        <span className="text-[0.8em] tracking-[0.08em] text-white/60">Base</span>
        {helpers.formatPts(p.basePrice)}
      </span>
    </div>
  );
};

export const PlayerCard = ({ p, helpers, i = 0 }: { p: SitePlayer; helpers: SiteHelpers; i?: number }) => (
  <motion.button
    type="button"
    {...rise(i)}
    onClick={() => helpers.openPlayer(p)}
    className="sn-focus sn-lift group block w-full min-w-0 text-left"
    aria-label={`${p.name}, ${p.state === "sold" ? `sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : `${STATE_LABEL[p.state]}, base ${helpers.formatPts(p.basePrice)} Pts`}`}
  >
    <div className="sn-monitor aspect-[4/5] w-full">
      <div className="sn-zoom absolute inset-0">
        <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="sn-initials !opacity-100 text-[clamp(2.6rem,9vw,4.2rem)]" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.25)_0%,rgba(0,0,0,0)_28%,rgba(0,0,0,0)_48%,rgba(8,4,6,0.88)_100%)]" />
      <div className="sn-scan absolute inset-0 opacity-25" />
      <span className="sn-bracket tl" />
      <span className="sn-bracket br" />
      <div className="absolute left-2 top-2 z-[5] flex flex-col items-start gap-1">
        <span className="sn-tab sn-tab--paper sn-tnum h-6 pl-2 text-[13px] not-italic">#{String(p.auctionSerialNumber).padStart(2, "0")}</span>
      </div>
      {p.playerCategory && (
        <span className="absolute right-0 top-2 z-[5] flex max-w-[60%] justify-end">
          <span className={`sn-tab ${p.playerCategory === "Icon" ? "sn-tab--red" : "sn-tab--dark"} h-6 max-w-full text-[13px]`}>
            <span className="truncate">{catLabel(p.playerCategory)}</span>
          </span>
        </span>
      )}
      <div className="absolute inset-x-2 bottom-2 z-[5]">
        {p.skill && (
          <div className="sn-cond inline-flex max-w-full bg-[var(--sn-red)] px-1.5 py-0.5 text-[12px] font-bold uppercase tracking-[0.12em] text-white">
            <span className="truncate">{p.skill}</span>
          </div>
        )}
        <div className="sn-cond bg-[rgba(17,19,24,0.92)] px-1.5 pb-0.5 pt-1 text-[clamp(1rem,3.6vw,1.3rem)] font-extrabold uppercase leading-[0.98] text-white">
          <span className="line-clamp-2 break-words">{p.name}</span>
        </div>
      </div>
      <span className="sn-hoverbar absolute inset-x-0 bottom-0 z-[6] h-1 bg-[var(--sn-red)]" />
    </div>
    <Outcome p={p} helpers={helpers} />
  </motion.button>
);

/* ── Test card for empty results ──────────────────────────────────────── */

export const NoSignal = ({ headline, sub, action }: { headline: string; sub: string; action?: ReactNode }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative overflow-hidden ring-1 ring-white/10">
    <div className="sn-bars h-40 opacity-35 sm:h-52" aria-hidden />
    <div className="sn-scan absolute inset-0 opacity-50" aria-hidden />
    <div className="absolute inset-x-3 bottom-3 sm:inset-x-6 sm:bottom-6">
      <span className="sn-tab sn-tab--red h-8 text-[16px]">No signal</span>
      <div className="sn-headbar px-3 pb-1 pt-2.5 text-[clamp(1.4rem,4vw,2.2rem)]">{headline}</div>
      <div className="sn-subbar flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[15px]">
        <span>{sub}</span>
        {action}
      </div>
    </div>
  </motion.div>
);

/* ── Figure cell for the stat desks ───────────────────────────────────── */

export const Figure = ({ label, value, unit, accent = false }: { label: string; value: ReactNode; unit?: string; accent?: boolean }) => (
  <div className={`relative min-w-0 px-3 py-3 ${accent ? "bg-[var(--sn-red)]" : "bg-[rgba(20,22,28,0.86)] ring-1 ring-inset ring-white/[0.07]"}`}>
    <div className={`sn-cond text-[13px] font-bold uppercase tracking-[0.16em] ${accent ? "text-white/90" : "text-white/60"}`}>{label}</div>
    <div className="sn-cond sn-tnum mt-1 flex items-baseline gap-1.5 text-[clamp(1.6rem,4vw,2.3rem)] font-extrabold leading-none">
      <span className="min-w-0 truncate">{value}</span>
      {unit && <span className={`text-[0.5em] font-bold uppercase tracking-[0.08em] ${accent ? "text-white/90" : "text-[var(--sn-red-soft)]"}`}>{unit}</span>}
    </div>
  </div>
);

/** A squad-fill bar: transform only. */
export const FillBar = ({ share, colour, className = "h-1.5" }: { share: number; colour: string; className?: string }) => (
  <div className={`relative overflow-hidden bg-white/10 ${className}`}>
    <motion.div
      className="absolute inset-0 origin-left"
      style={{ background: colour }}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: Math.max(0, Math.min(1, share)) }}
      transition={{ duration: 0.9, delay: 0.2, ease: EASE_OUT }}
    />
  </div>
);

/* ── Team card ────────────────────────────────────────────────────────── */

export const TeamCard = ({ t, helpers, i = 0 }: { t: SiteTeam; helpers: SiteHelpers; i?: number }) => {
  const c = helpers.teamColour(t);
  return (
    <motion.button
      type="button"
      {...rise(i)}
      onClick={() => helpers.go.team(t._id)}
      className="sn-focus sn-lift group relative flex w-full min-w-0 flex-col overflow-hidden bg-[rgba(20,22,28,0.88)] text-left ring-1 ring-inset ring-white/[0.08]"
      aria-label={`${t.name}, ${helpers.formatPts(t.remainingBudget)} Pts left, squad ${t.players.length} of ${t.maxPlayersPerTeam}`}
    >
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: c }} />
      <div className="flex items-center gap-3 px-4 pt-5">
        <TeamBadge team={t} helpers={helpers} size={52} />
        <div className="min-w-0 flex-1">
          <div className="sn-cond line-clamp-2 text-[22px] font-extrabold uppercase leading-[0.95]">{t.name}</div>
          <div className="mt-1 truncate text-[14px] text-white/65">{t.owner.name ? `Owner · ${t.owner.name}` : "Owner TBA"}</div>
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3 px-4">
        <div className="min-w-0">
          <div className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-white/55">Purse left</div>
          <div className="sn-cond sn-tnum text-[34px] font-extrabold leading-none">
            {helpers.formatPts(t.remainingBudget)}
            <span className="ml-1 text-[14px] font-bold tracking-[0.08em] text-[var(--sn-red-soft)]">PTS</span>
          </div>
        </div>
        <div className="text-right">
          <div className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-white/55">Spent</div>
          <div className="sn-cond sn-tnum text-[20px] font-bold leading-none text-white/85">{helpers.formatPts(t.totalSpent)}</div>
        </div>
      </div>
      <div className="mt-4 px-4">
        <div className="sn-cond sn-tnum mb-1.5 flex justify-between text-[13px] font-bold uppercase tracking-[0.12em] text-white/65">
          <span>Squad</span>
          <span className="text-white">
            {t.players.length} / {t.maxPlayersPerTeam}
          </span>
        </div>
        <FillBar share={squadFill(t)} colour={c} />
      </div>
      <div className="sn-cond mt-4 flex h-10 items-stretch text-[14px] font-extrabold uppercase">
        <span className="flex shrink-0 items-center bg-[var(--sn-ink)] px-3 tracking-[0.12em] text-white/75">Top buy</span>
        {t.topBuy ? (
          <span className="flex min-w-0 flex-1 items-center justify-between gap-2 bg-[var(--sn-paper)] px-3 text-[var(--sn-ink)]">
            <span className="truncate">{t.topBuy.name}</span>
            <span className="sn-tnum shrink-0 text-[var(--sn-red-deep)]">{helpers.formatPts(t.topBuy.amtSold ?? 0)}</span>
          </span>
        ) : (
          <span className="flex flex-1 items-center bg-white/[0.06] px-3 tracking-[0.1em] text-white/60">No buys yet</span>
        )}
      </div>
      <span className="sn-hoverbar absolute inset-x-0 bottom-0 h-1 bg-[var(--sn-red)]" />
    </motion.button>
  );
};

/* ── Player panel: the player file, on air ────────────────────────────── */

const Fact = ({ label, value, wide = false }: { label: string; value: ReactNode; wide?: boolean }) => (
  <div className={`min-w-0 border-l-2 border-white/15 pl-3 ${wide ? "col-span-2" : ""}`}>
    <dt className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-white/55">{label}</dt>
    <dd className="mt-0.5 break-words text-[15px] font-semibold text-white">{value}</dd>
  </div>
);

/** The subbar and fact sheet: only what the player actually has on file. */
const PanelFacts = ({ p }: { p: SitePlayer }) => {
  const sub = joinParts([p.skill, catLabel(p.playerCategory, true), p.city]);
  const facts = (
    [
      ["Age", p.age ? `${p.age} yrs` : ""],
      ["City", p.city],
      ["Batting", p.battingStyle],
      ["Bowling", p.bowlingStyle],
    ] as const
  ).filter(([, v]) => Boolean(v));
  return (
    <>
      {sub && <div className="sn-subbar break-words px-3 py-2 text-[15px]">{sub}</div>}
      {(facts.length > 0 || p.form) && (
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
          {facts.map(([k, v], i) => (
            <Fact key={k} label={k} value={v} wide={facts.length % 2 === 1 && i === facts.length - 1} />
          ))}
          {p.form && (
            <div className="col-span-2 min-w-0 border-l-2 border-[var(--sn-red)] bg-white/[0.04] py-2 pl-3 pr-2">
              <dt className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-[var(--sn-red-soft)]">Form guide</dt>
              <dd className="sn-cond sn-tnum mt-0.5 break-words text-[20px] font-bold uppercase leading-tight text-white">{p.form}</dd>
            </div>
          )}
        </dl>
      )}
    </>
  );
};

const PanelOutcome = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => {
  if (p.state === "sold") {
    const c = helpers.teamColour(p.teamName);
    return (
      <div>
        <div className="relative overflow-hidden bg-[var(--sn-red)] px-4 pb-3 pt-3">
          <div className="sn-cond flex items-center gap-2 text-[15px] font-extrabold uppercase italic tracking-[0.1em] text-white">
            <span className="bg-white px-2 py-0.5 not-italic text-[var(--sn-red)]">Breaking</span>
            Sold
          </div>
          <div className="sn-cond sn-tnum mt-1 flex items-baseline gap-2 font-black leading-[0.9] text-white">
            <span className="text-[clamp(3rem,9vw,4.6rem)] tracking-[-0.02em]">{helpers.formatPts(p.amtSold ?? 0)}</span>
            <span className="text-[22px] font-extrabold uppercase">Pts</span>
          </div>
          <span className="sn-wipe" />
        </div>
        <div className="sn-cond flex h-12 items-stretch text-[19px] font-extrabold uppercase">
          <span className="flex shrink-0 items-center bg-[var(--sn-ink)] px-3 text-[13px] tracking-[0.14em] text-white/75">Sold to</span>
          <span className="w-2 shrink-0" style={{ background: c }} />
          <span className="flex min-w-0 flex-1 items-center bg-[var(--sn-paper)] px-3 text-[var(--sn-ink)]">
            <span className="truncate">{p.teamName}</span>
          </span>
        </div>
      </div>
    );
  }
  const unsold = p.state === "unsold";
  return (
    <div className={`px-4 py-3 ${unsold ? "bg-[#3a3e47]" : "bg-[var(--sn-ink)] ring-1 ring-inset ring-[var(--sn-red)]"}`}>
      <div className="sn-cond text-[15px] font-extrabold uppercase italic tracking-[0.1em] text-white/85">{unsold ? "Went unsold" : "Yet to bid"}</div>
      <div className="sn-cond sn-tnum mt-1 flex items-baseline gap-2 font-black leading-[0.9] text-white">
        <span className="text-[clamp(2.4rem,7vw,3.4rem)]">{helpers.formatPts(p.basePrice)}</span>
        <span className="text-[18px] font-extrabold uppercase text-white/80">Pts base</span>
      </div>
      <div className="mt-1.5 text-[14px] text-white/70">{unsold ? "Passed over at base price. May return in the re-auction." : "Still waiting for the hammer."}</div>
    </div>
  );
};

export const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => (
  <AnimatePresence>
    {p && (
      <motion.div
        key="sn-panel"
        className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(5,6,8,0.78)] backdrop-blur-[3px] sm:items-center sm:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => helpers.openPlayer(null)}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${p.name}, player file`}
          className="relative max-h-[92vh] w-full max-w-[900px] overflow-y-auto overflow-x-hidden bg-[#111318] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10"
          initial={{ y: 48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 32, opacity: 0, transition: { duration: 0.18, ease: EASE } }}
          transition={{ duration: 0.42, ease: EASE_OUT }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* top rail */}
          <div className="sticky top-0 z-20 flex h-12 items-stretch bg-[#111318]">
            <Logo className="w-12 shrink-0 text-[16px]" />
            <span className="sn-tab sn-tab--paper my-auto ml-2 h-7 text-[15px]">Player file</span>
            <span className="sn-cond sn-tnum my-auto ml-1 truncate text-[14px] font-bold uppercase tracking-[0.12em] text-white/60">
              Serial #{String(p.auctionSerialNumber).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => helpers.openPlayer(null)}
              className="sn-focus ml-auto flex w-12 shrink-0 items-center justify-center bg-white/[0.06] text-white hover:bg-[var(--sn-red)]"
              aria-label="Close player file"
            >
              <svg viewBox="0 0 14 14" className="h-4 w-4" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path d="M2 2l10 10M12 2 2 12" />
              </svg>
            </button>
          </div>
          <div className="grid sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div className="sn-monitor aspect-[4/3] w-full sm:aspect-auto sm:min-h-[420px]">
              <motion.div className="absolute inset-0" initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, delay: 0.15, ease: EASE_OUT }}>
                <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="sn-initials !opacity-100 text-[6rem]" />
              </motion.div>
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_50%,rgba(8,4,6,0.8)_100%)]" />
              <div className="sn-scan absolute inset-0 opacity-25" />
              {motionOn && (
                <motion.div
                  className="absolute inset-0 z-[5] bg-[var(--sn-red)]"
                  initial={{ x: "-101%" }}
                  animate={{ x: ["-101%", "0%", "0%", "101%"] }}
                  transition={{ duration: 0.75, times: [0, 0.4, 0.5, 1], ease: EASE }}
                />
              )}
              <span className="sn-bracket tl" />
              <span className="sn-bracket tr" />
              <span className="sn-bracket bl" />
              <span className="sn-bracket br" />
              {p.playerCategory && (
                <div className="absolute bottom-4 left-4 right-4 z-[4] flex">
                  <span className={`sn-tab ${p.playerCategory === "Icon" ? "sn-tab--red" : "sn-tab--dark"} h-7 max-w-full text-[14px]`}>
                    <span className="truncate">{p.playerCategory === "Icon" ? "Icon player" : catLabel(p.playerCategory, true)}</span>
                  </span>
                </div>
              )}
            </div>
            <div className="min-w-0 p-4 sm:p-6">
              <span className={`sn-tab ${p.state === "sold" ? "sn-tab--red" : p.state === "unsold" ? "sn-tab--grey" : "sn-tab--dark"} h-8 text-[16px] ${p.state === "remaining" ? "ring-1 ring-white/20" : ""}`}>
                {p.state === "remaining" && <span className="sn-dot text-[var(--sn-red-soft)]" />}
                {STATE_LABEL[p.state]}
              </span>
              <h2 className="sn-headbar break-words px-3 pb-1 pt-3 text-[clamp(1.9rem,5vw,2.9rem)]">{p.name}</h2>
              <PanelFacts p={p} />
              <div className="mt-5">
                <PanelOutcome p={p} helpers={helpers} />
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
