import { useMemo, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, initials, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import "./synthwave-site.css";
import Register from "./register";

/**
 * SYNTHWAVE — the public pages of the 80s retro-future auction.
 *
 * The site lives on the same neon grid that rolls toward a striped sun. The
 * tournament list is a shelf of VHS tapes with the live one lit up as an arcade
 * cabinet; a tournament is a title screen; players are cartridges with a CRT
 * screen and a cream tape label; teams are coin-op tiles with energy bars; the
 * player panel is a cabinet that powers on like an old tube.
 */

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const MAG = "#ff2bd6";
export const CYAN = "#2de2e6";
export const SUN = "#ffd319";
export const LILAC = "#b18cff";
const FONTS = ["Monoton", "Orbitron:wght@500;700;800;900", "Share+Tech+Mono"];
export const F_HEAD = '"Orbitron", "Eurostile", "Microgramma", "Arial Black", system-ui, sans-serif';
export const F_NEON = '"Monoton", "Orbitron", "Arial Black", system-ui, sans-serif';
export const F_MONO = '"Share Tech Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
export const EASE = [0.2, 0.8, 0.2, 1] as const;

export type Vars = CSSProperties & Record<`--${string}`, string | number>;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");

const channels = (hex: string) => rgb(hex).split(",").map((v) => Number(v.trim()));
/** Mix a hex toward white (0..1). */
const lift = (hex: string, amt: number) => {
  const [r, g, b] = channels(hex);
  const m = (v: number) => Math.round(v + (255 - v) * amt);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};
const toHex = (css: string) => {
  if (css.startsWith("#")) return css;
  const [r, g, b] = (css.match(/\d+/g) ?? ["0", "0", "0"]).map(Number);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const lum = (hex: string) => {
  const [r, g, b] = channels(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
/** A team colour bright enough to read as a neon tube on deep indigo. */
const neon = (hex: string) => (lum(hex) < 0.3 ? toHex(lift(hex, 0.35)) : hex);
export const neonText = (hex: string, strength = 1): CSSProperties => {
  const c = neon(hex);
  return {
    color: lift(hex, 0.55),
    textShadow: `0 0 ${2 * strength}px rgba(255,255,255,0.7), 0 0 ${10 * strength}px ${c}, 0 0 ${24 * strength}px ${c}, 0 0 ${46 * strength}px ${c}`,
  };
};
const colourVars = (hex: string): Vars => ({ "--c": neon(hex), "--c-rgb": rgb(neon(hex)) });

const CAT_COLOURS = [SUN, MAG, CYAN, LILAC];
const catColour = (cat: string, cats: string[]) => CAT_COLOURS[Math.max(0, cats.indexOf(cat)) % CAT_COLOURS.length];

const STATUS: Record<TournamentStatus, { label: string; tag: string; colour: string; stripes: string }> = {
  live: { label: "Auction live", tag: "NOW PLAYING", colour: MAG, stripes: "" },
  upcoming: { label: "Upcoming", tag: "COMING SOON", colour: CYAN, stripes: "is-cool" },
  completed: { label: "Completed", tag: "REWIND", colour: "#b9b3c9", stripes: "is-grey" },
};

const useFonts = () => useGoogleFonts(FONTS);

/* ── Motion ───────────────────────────────────────────────────────────── */

/**
 * Lists animate in with a stagger that stops growing after STAGGER_CAP items,
 * so a 300-player registry finishes its entrance in about a second. Each item
 * passes its index as `custom`.
 */
const STAGGER_CAP = 24;
const listV: Variants = { hidden: {}, show: {} };
const itemV: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: 0.08 + Math.min(i, STAGGER_CAP) * 0.045 } }),
};

export const Reveal = ({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease: EASE }}>
    {children}
  </motion.div>
);

/* ── Scenery ──────────────────────────────────────────────────────────── */

const Mountains = () => (
  <svg className="sws-mountains" viewBox="0 0 1920 200" preserveAspectRatio="none" aria-hidden>
    <polygon points="0,200 0,118 70,92 150,128 250,46 330,104 410,70 470,96 560,26 650,112 720,86 820,150 880,200" fill="#14052f" stroke="rgba(255,43,214,0.75)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    <polygon points="1920,200 1920,104 1850,78 1770,122 1680,40 1600,100 1520,64 1440,118 1370,52 1290,124 1210,96 1110,156 1040,200" fill="#14052f" stroke="rgba(45,226,230,0.6)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    <polyline points="250,46 290,200 330,104 360,200 560,26 600,200 650,112" fill="none" stroke="rgba(255,43,214,0.22)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    <polyline points="1680,40 1640,200 1600,100 1560,200 1370,52 1330,200 1290,124" fill="none" stroke="rgba(45,226,230,0.2)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
  </svg>
);

export const Scene = ({ mountains = true, stars = true, style, className }: { mountains?: boolean; stars?: boolean; style?: Vars; className?: string }) => (
  <div className={cx("sws-scene", className)} style={style} aria-hidden>
    {stars && <div className="sws-stars" />}
    <div className="sws-sunwrap">
      <div className="sws-sunglow" />
      <div className="sws-sun" />
    </div>
    {mountains && <Mountains />}
    <div className="sws-floor">
      <div className="sws-plane" />
    </div>
    <div className="sws-horizon" />
  </div>
);

export const Chrome = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => (
  <span className={cx("sws-chrome", className)} style={style}>
    {children}
  </span>
);

const SunLogo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className="shrink-0" aria-hidden>
    <defs>
      <linearGradient id="sws-logo-sun" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff38a" />
        <stop offset="0.5" stopColor="#ff8a3c" />
        <stop offset="1" stopColor="#ff2bd6" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="15" fill="url(#sws-logo-sun)" />
    <rect x="4" y="22" width="32" height="2" fill="#0b0220" />
    <rect x="4" y="27" width="32" height="3" fill="#0b0220" />
    <rect x="4" y="33" width="32" height="4" fill="#0b0220" />
  </svg>
);

/** Neon tube heading for a section (Monoton), with a mono caption on the right. */
const SectionHead = ({ title, colour = MAG, aside }: { title: string; colour?: string; aside?: ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
    <h2 className="leading-none" style={{ fontFamily: F_NEON, fontWeight: 400, fontSize: "clamp(22px, 4.6vw, 36px)", ...neonText(colour, 0.75) }}>
      {title}
    </h2>
    {aside && (
      <div className="text-[12px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
        {aside}
      </div>
    )}
  </div>
);

/** Page title: mono kicker, chrome headline, mono sub line. */
const PageTitle = ({ kicker, title, sub }: { kicker: string; title: string; sub?: ReactNode }) => (
  <div className="mb-6 sm:mb-8">
    <Reveal>
      <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.35em] sm:text-[13px]" style={{ fontFamily: F_MONO, color: CYAN }}>
        <span aria-hidden>▶</span> {kicker}
        <span className="sws-blink" aria-hidden>
          _
        </span>
      </div>
    </Reveal>
    <motion.h1 className="mt-2 min-w-0" initial={{ opacity: 0, x: 60, skewX: -18 }} animate={{ opacity: 1, x: 0, skewX: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: EASE }}>
      <Chrome
        className="uppercase"
        style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: "clamp(34px, 8.4vw, 88px)", lineHeight: 1.02, letterSpacing: "0.03em", transform: "skewX(-8deg)", paddingInline: "0.08em" }}
      >
        {title}
      </Chrome>
    </motion.h1>
    {sub && (
      <Reveal delay={0.2}>
        <div className="mt-3 inline-block max-w-full rounded-[4px] px-2.5 py-1.5 text-[13px] uppercase tracking-[0.2em] sm:text-[14px]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)", background: "rgba(8,1,24,0.72)" }}>
          {sub}
        </div>
      </Reveal>
    )}
  </div>
);

/* ── Shell ────────────────────────────────────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

export const Shell = ({ props, active, children }: { props: PageProps; active: NavKey | null; children: ReactNode }) => {
  useFonts();
  const { helpers, motionOn } = props;
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div className={cx("sws relative min-h-screen", motionOn && "sws-anim")} style={{ fontFamily: F_HEAD }}>
      <div className="sws-backdrop">
        <Scene />
        <div className="sws-backdrop-dim" />
        <div className="sws-scan" />
        <div className="sws-roll" />
      </div>

      <header className="sws-header sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-3 py-2 sm:px-6">
          <button type="button" onClick={helpers.go.tournaments} className="flex min-h-[40px] min-w-0 items-center gap-2.5 rounded-[4px] pr-1" aria-label="CricBid, all tournaments">
            <SunLogo size={30} />
            <Chrome className="sws-chrome-sm hidden uppercase sm:inline-block" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 18, letterSpacing: "0.12em", lineHeight: 1.3 }}>
              CricBid
            </Chrome>
          </button>
          <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-2">
            {nav.map(([k, label, go]) => (
              <button
                key={k}
                type="button"
                onClick={() => go()}
                aria-current={active === k ? "page" : undefined}
                className={cx("sws-nav px-2 text-[12px] uppercase tracking-[0.12em] sm:px-3 sm:text-[14px] sm:tracking-[0.2em]", active === k && "is-on")}
                style={{ fontFamily: F_MONO }}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1280px] px-4 pb-28 pt-6 sm:px-6 sm:pt-10">{children}</main>

      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Small parts ──────────────────────────────────────────────────────── */

export const Chip = ({ colour, children, className }: { colour: string; children: ReactNode; className?: string }) => (
  <span className={cx("sws-chip uppercase", className)} style={{ color: colour, fontFamily: F_MONO, letterSpacing: "0.16em" }}>
    {children}
  </span>
);

const LiveDot = () => (
  <span className="sws-blink" style={{ color: "#ff4f8b" }} aria-hidden>
    ●
  </span>
);

const Coin = ({ team, helpers, size = 44 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => (
  <span className="sws-coin font-black" style={{ ...colourVars(helpers.teamColour(team)), width: size, height: size, fontFamily: F_HEAD, fontSize: size * 0.34, letterSpacing: "0.04em" }} aria-hidden>
    {team.short}
  </span>
);

/** HUD readout: mono label over a neon or white Orbitron number. */
const Hud = ({ label, value, unit, colour, big, className }: { label: string; value: ReactNode; unit?: string; colour?: string; big?: boolean; className?: string }) => (
  <div className={cx("min-w-0", className)}>
    <div className="truncate text-[11px] uppercase tracking-[0.25em] sm:text-[12px]" style={{ fontFamily: F_MONO, color: "var(--sws-faint)" }}>
      {label}
    </div>
    <div className="mt-1 flex min-w-0 items-baseline gap-1.5 leading-none">
      <span className={cx("sws-tnum truncate font-black", colour && "sws-padglow", big ? "text-[24px] sm:text-[32px]" : "text-[19px] sm:text-[22px]")} style={{ fontFamily: F_HEAD, ...(colour ? neonText(colour, 0.6) : { color: "#fff" }) }}>
        {value}
      </span>
      {unit && (
        <span className="shrink-0 text-[11px] font-bold tracking-[0.18em]" style={{ fontFamily: F_HEAD, color: colour ? lift(colour, 0.4) : "var(--sws-dim)" }}>
          {unit}
        </span>
      )}
    </div>
  </div>
);

const Bar = ({ value, colour }: { value: number; colour: string }) => (
  <div className="sws-bar" style={colourVars(colour)} role="presentation">
    <motion.div className="sws-bar-fill" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, value)) }} transition={{ duration: 0.9, delay: 0.25, ease: EASE }} />
  </div>
);

const Reel = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className="sws-reel shrink-0" aria-hidden>
    <circle cx="20" cy="20" r="18" fill="#f6efe4" opacity="0.92" />
    <circle cx="20" cy="20" r="7" fill="#0b0220" />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <rect key={a} x="18.6" y="4" width="2.8" height="8" rx="1" fill="#0b0220" transform={`rotate(${a} 20 20)`} />
    ))}
  </svg>
);

const Empty = ({ title, line }: { title: string; line: string }) => (
  <div className="sws-panel mx-auto mt-8 max-w-xl px-6 py-12 text-center">
    <div className="leading-none" style={{ fontFamily: F_NEON, fontSize: "clamp(26px, 6vw, 40px)", ...neonText(MAG, 0.7) }}>
      {title}
    </div>
    <p className="mt-4 text-[13px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
      {line}
      <span className="sws-blink" style={{ color: CYAN }}>
        _
      </span>
    </p>
  </div>
);

/* ── Player cartridge ─────────────────────────────────────────────────── */

const Screen = ({ p, helpers, className, initialsPx = 40, osd = true }: { p: SitePlayer; helpers: SiteHelpers; className?: string; initialsPx?: number; osd?: boolean }) => {
  const src = helpers.photoUrl(p);
  return (
    <div className={cx("sws-screen", p.state === "unsold" && "is-off", className)}>
      {src ? (
        <PlayerPhoto player={p} src={src} masked={false} />
      ) : (
        <div className="sws-mini relative h-full w-full overflow-hidden">
          <Scene mountains={false} className="sws-still" style={{ "--h": "70%", "--sun": "72%" }} />
          <div className="absolute inset-0 flex items-center justify-center pb-[22%]">
            <Chrome style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: initialsPx, letterSpacing: "0.04em", transform: "skewX(-8deg)", paddingInline: "0.06em" }}>{initials(p.name)}</Chrome>
          </div>
        </div>
      )}
      <div className="sws-screen-tint" />
      <div className="sws-screen-fx" />
      {osd && (
        <>
          <div className="sws-osd left-2.5 top-2 text-[12px]" style={{ fontFamily: F_MONO }}>
            #{pad2(p.auctionSerialNumber)}
          </div>
          <div className="sws-osd right-2.5 top-2 text-[12px]" style={{ fontFamily: F_MONO }}>
            {p.state === "sold" ? "■ SOLD" : p.state === "unsold" ? "■ STOP" : "▶ PLAY"}
          </div>
        </>
      )}
    </div>
  );
};

const Cartridge = ({ p, helpers, cats, i }: { p: SitePlayer; helpers: SiteHelpers; cats: string[]; i: number }) => {
  const cc = catColour(p.playerCategory, cats);
  const tc = p.teamName ? helpers.teamColour(p.teamName) : MAG;
  return (
    <motion.button variants={itemV} custom={i} type="button" onClick={() => helpers.openPlayer(p)} className="sws-cart" aria-label={`${p.name}, open details`}>
      <Screen p={p} helpers={helpers} className="aspect-[4/5] w-full" initialsPx={44} />
      <div className="sws-label mt-2">
        <div className={cx("sws-stripes", p.state === "unsold" && "is-grey", p.state === "remaining" && "is-cool")} />
        <div className="px-2.5 pb-2 pt-1.5" style={{ fontFamily: F_MONO }}>
          {(p.skill || p.playerCategory) && (
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#4a2e6e]">
              <span className="truncate">{p.skill}</span>
              {p.playerCategory && (
                <span className="shrink-0 rounded-[2px] px-1.5 font-bold text-[#1a0333]" style={{ background: cc }}>
                  {p.playerCategory}
                </span>
              )}
            </div>
          )}
          <div className="truncate text-[14px] font-extrabold uppercase leading-tight tracking-[0.03em] text-[#1b0738] sm:text-[15px]" style={{ fontFamily: F_HEAD }} title={p.name}>
            {p.name}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-dashed border-[#1b0738]/25 pt-1.5 text-[12px] uppercase">
            {p.state === "sold" ? (
              <>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tc, boxShadow: `0 0 0 1px rgba(0,0,0,0.25)` }} />
                  <span className="truncate text-[#3b1d5e]">{p.teamName}</span>
                </span>
                <span className="sws-tnum shrink-0 font-bold text-[#1b0738]">{helpers.formatPts(p.amtSold ?? 0)}</span>
              </>
            ) : (
              <>
                <span className={cx("truncate", p.state === "unsold" ? "text-[#5e5672]" : "text-[#1f5f80]")}>{STATE_LABEL[p.state]}</span>
                <span className="sws-tnum shrink-0 text-[#3b1d5e]">
                  <span className="opacity-70">B </span>
                  {helpers.formatPts(p.basePrice)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.button>
  );
};

const CartGrid = ({ players, helpers, cats }: { players: SitePlayer[]; helpers: SiteHelpers; cats: string[] }) => (
  <motion.div variants={listV} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
    {players.map((p, i) => (
      <Cartridge key={p._id} p={p} helpers={helpers} cats={cats} i={i} />
    ))}
  </motion.div>
);

/* ── Player panel: a cabinet that powers on ───────────────────────────── */

const PlayerPanel = ({ selectedPlayer: p, helpers, data }: PageProps) => {
  const team = p?.teamId ? data.teams.find((t) => t._id === p.teamId) ?? null : null;
  const cats = data.tournament.playerCategories;
  const facts = p
    ? ([
        ["Age", p.age ? `${p.age} yrs` : ""],
        ["City", p.city],
        ["Bat", p.battingStyle],
        ["Bowl", p.bowlingStyle],
        ["Form", p.form],
      ] as const).filter(([, v]) => Boolean(v))
    : [];
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="sws-panel"
          className="sws-dialog-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onClick={() => helpers.openPlayer(null)}
        >
          <div className="sws-scan" aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            className="sws-cab sws-scroll relative max-h-[calc(100vh-24px)] w-full max-w-[820px] overflow-y-auto"
            style={{ fontFamily: F_HEAD, transformOrigin: "50% 50%" }}
            initial={{ scaleY: 0.012, scaleX: 0.4, opacity: 0 }}
            animate={{ scaleY: [0.012, 0.012, 1], scaleX: [0.4, 1, 1], opacity: [0, 1, 1] }}
            exit={{ scaleY: [1, 0.012, 0.012], scaleX: [1, 1, 0], opacity: [1, 1, 0], transition: { duration: 0.32, times: [0, 0.6, 1] } }}
            transition={{ duration: 0.6, times: [0, 0.38, 1], ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sws-marquee">
              <span className="min-w-0 truncate text-[12px] font-black uppercase tracking-[0.2em] sm:text-[13px]">
                {joinParts([`Player ${pad2(p.auctionSerialNumber)}`, p.playerCategory && `Category ${p.playerCategory}`])}
              </span>
              <button type="button" className="sws-x shrink-0" onClick={() => helpers.openPlayer(null)} aria-label="Close player details">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
                </svg>
              </button>
            </div>

            <div className="sws-bezel mt-2.5 grid gap-4 p-3 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)] sm:gap-6 sm:p-5">
              <div className="mx-auto w-full max-w-[220px] sm:max-w-none">
                <Screen p={p} helpers={helpers} className="aspect-[4/5] w-full" initialsPx={72} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap gap-2 text-[12px]">
                  {p.playerCategory && <Chip colour={catColour(p.playerCategory, cats)}>{p.playerCategory}</Chip>}
                  {p.skill && <Chip colour={CYAN}>{p.skill}</Chip>}
                  <Chip colour={SUN}>#{p.auctionSerialNumber}</Chip>
                </div>
                <h2 className="mt-3 min-w-0">
                  <Chrome
                    className="uppercase"
                    style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: p.name.length > 18 ? "clamp(22px, 5.4vw, 34px)" : "clamp(26px, 6.4vw, 42px)", lineHeight: 1.08, letterSpacing: "0.03em", transform: "skewX(-7deg)", paddingInline: "0.06em", overflowWrap: "anywhere" }}
                  >
                    {p.name}
                  </Chrome>
                </h2>

                {facts.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]" style={{ fontFamily: F_MONO }}>
                    {facts.map(([k, v]) => (
                      <div key={k} className={cx("min-w-0", k === "Form" && "col-span-2")}>
                        <dt className="text-[11px] uppercase tracking-[0.28em]" style={{ color: CYAN }}>
                          {k}
                        </dt>
                        <dd className="mt-0.5 break-words text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <Outcome p={p} team={team} helpers={helpers} />
              </div>
            </div>

            <div className="mt-2.5 flex justify-end">
              <button type="button" onClick={() => helpers.openPlayer(null)} className="sws-btn sws-btn-line text-[12px]" style={{ fontFamily: F_MONO }}>
                ⏏ Eject
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Outcome = ({ p, team, helpers }: { p: SitePlayer; team: SiteTeam | null; helpers: SiteHelpers }) => {
  if (p.state === "sold") {
    const colour = helpers.teamColour(p.teamName);
    return (
      <div className="relative mt-5 overflow-hidden rounded-[6px] border px-4 py-4" style={{ ...colourVars(colour), borderColor: `rgba(${rgb(neon(colour))},0.6)`, background: `rgba(${rgb(neon(colour))},0.08)` }}>
        <div className="pointer-events-none absolute right-[-60px] top-1/2 h-0 w-0" aria-hidden>
          <div className="sws-burst sws-burst-spin" style={{ width: 360, height: 360, marginLeft: -180, marginTop: -180 }} />
        </div>
        <div className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <Chrome style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: 40, lineHeight: 1, letterSpacing: "0.05em", transform: "skewX(-9deg)", paddingInline: "0.06em" }}>SOLD</Chrome>
          <div className="flex items-baseline gap-1.5 leading-none">
            <span className="sws-tnum text-[34px] font-black" style={{ fontFamily: F_HEAD, ...neonText(colour, 0.9) }}>
              {helpers.formatPts(p.amtSold ?? 0)}
            </span>
            <span className="text-[13px] font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, ...neonText(colour, 0.4) }}>
              PTS
            </span>
          </div>
        </div>
        <div className="relative mt-3 flex min-w-0 items-center gap-3">
          <span className="text-[12px] uppercase tracking-[0.3em] text-white/75" style={{ fontFamily: F_MONO }}>
            To
          </span>
          {team && <Coin team={team} helpers={helpers} size={34} />}
          <span className="sws-padglow min-w-0 truncate text-[16px] font-extrabold uppercase tracking-[0.04em]" style={{ fontFamily: F_HEAD, ...neonText(colour, 0.3) }}>
            {p.teamName}
          </span>
        </div>
      </div>
    );
  }
  if (p.state === "unsold") {
    return (
      <div className="relative mt-5 overflow-hidden rounded-[6px] border border-white/20 px-4 py-4" style={{ background: "rgba(10,8,28,0.85)" }}>
        <div className="sws-scan" aria-hidden />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] tracking-[0.2em] text-[#d8def0]" style={{ fontFamily: F_MONO }}>
            ■ STOP
          </span>
          <span className="sws-unsold-word text-[34px] font-black leading-none tracking-[0.08em]" style={{ fontFamily: F_HEAD }}>
            UNSOLD
          </span>
        </div>
        <div className="relative mt-2 text-[13px] uppercase tracking-[0.2em] text-[#b8c0dc]" style={{ fontFamily: F_MONO }}>
          Back to the pool · base <span className="sws-tnum text-white">{helpers.formatPts(p.basePrice)}</span> Pts
        </div>
      </div>
    );
  }
  return (
    <div className="relative mt-5 rounded-[6px] border px-4 py-4" style={{ borderColor: "rgba(45,226,230,0.55)", background: "rgba(45,226,230,0.06)" }}>
      <div className="text-[13px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: CYAN }}>
        Yet to bid<span className="sws-blink">_</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2 leading-none">
        <span className="text-[12px] uppercase tracking-[0.25em] text-white/75" style={{ fontFamily: F_MONO }}>
          Opens at
        </span>
        <span className="sws-tnum text-[30px] font-black" style={{ fontFamily: F_HEAD, ...neonText(CYAN, 0.8) }}>
          {helpers.formatPts(p.basePrice)}
        </span>
        <span className="text-[12px] font-bold tracking-[0.2em]" style={{ fontFamily: F_HEAD, color: lift(CYAN, 0.4) }}>
          PTS
        </span>
      </div>
    </div>
  );
};

/* ── Tournaments ──────────────────────────────────────────────────────── */

const LiveCabinet = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => (
  <motion.button
    type="button"
    onClick={() => helpers.go.tournament(t._id)}
    className="sws-live block"
    initial={{ opacity: 0, y: 26 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
    aria-label={`${t.name}, auction live, open tournament`}
  >
    <div className="sws-mini absolute inset-0" aria-hidden>
      <Scene style={{ "--h": "58%", "--sun": "min(56vw, 360px)" }} className="opacity-90" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(8,1,24,0.96) 0%, rgba(8,1,24,0.88) 46%, rgba(8,1,24,0.35) 100%)" }} />
      <div className="sws-scan" />
    </div>
    <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:p-9">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <Chip colour="#ff4f8b">
            <LiveDot /> Auction live
          </Chip>
          <Chip colour={SUN}>{helpers.formatDate(t.auctionDate)}</Chip>
        </div>
        <div className="mt-4 leading-none" style={{ fontFamily: F_NEON, fontSize: "clamp(20px, 4vw, 34px)", ...neonText(CYAN, 0.7) }}>
          Now playing
        </div>
        <div className="mt-2 min-w-0">
          <Chrome className="uppercase" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: t.name.length > 40 ? "clamp(24px, 4vw, 44px)" : "clamp(28px, 5.2vw, 60px)", lineHeight: 1.05, letterSpacing: "0.03em", transform: "skewX(-7deg)", paddingInline: "0.06em", overflowWrap: "anywhere" }}>
            {t.name}
          </Chrome>
        </div>
        {(placeOf(t) || t.hostName) && (
          <div className="sws-legible mt-3 text-[13px] uppercase tracking-[0.18em] text-white/80" style={{ fontFamily: F_MONO }}>
            {joinParts([placeOf(t), t.hostName && `by ${t.hostName}`])}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-1.5 text-[12px]">
          {t.playerCategories.filter(Boolean).map((c) => (
            <Chip key={c} colour={catColour(c, t.playerCategories)}>
              {joinParts([c, t.categoryBasePrices[c] != null && helpers.formatPts(t.categoryBasePrices[c])])}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-end gap-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-[6px] border border-white/10 p-4" style={{ background: "rgba(8,1,24,0.78)" }}>
          <Hud label="Teams" value={t.noOfTeams} />
          <Hud label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="PTS" />
          <Hud label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
          <Hud label="Spent" value={helpers.formatPts(t.totalSpent)} unit="PTS" colour={SUN} />
          <div className="col-span-2">
            <div className="mb-1.5 flex justify-between text-[12px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO }}>
              <span style={{ color: CYAN }}>Sold</span>
              <span className="sws-tnum text-white">
                {t.soldCount} / {t.playerCount} registered
              </span>
            </div>
            <Bar value={t.soldCount / Math.max(1, t.playerCount)} colour={MAG} />
          </div>
        </div>
        <span className="sws-start sws-btn self-start text-[13px] sm:self-end" style={{ fontFamily: F_HEAD }}>
          Press start <span aria-hidden>▶</span>
        </span>
      </div>
    </div>
  </motion.button>
);

const Tape = ({ t, helpers, i }: { t: SiteTournament; helpers: SiteHelpers; i: number }) => {
  const s = STATUS[t.status];
  return (
    <motion.button variants={itemV} custom={i} type="button" onClick={() => helpers.go.tournament(t._id)} className="sws-tape" aria-label={`${t.name}, ${s.label}, open tournament`}>
      <div className="sws-label">
        <div className={cx("sws-stripes", s.stripes)} />
        <div className="px-3 pb-3 pt-2">
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.2em] text-[#4a2e6e]" style={{ fontFamily: F_MONO }}>
            <span className="truncate">{s.tag}</span>
            <span className="shrink-0">{helpers.formatDate(t.auctionDate)}</span>
          </div>
          <div className="mt-1.5 line-clamp-2 min-h-[2.3em] text-[17px] font-black uppercase leading-[1.15] tracking-[0.02em] text-[#1b0738]" style={{ fontFamily: F_HEAD }}>
            {t.name}
          </div>
          {joinParts([t.city, t.hostName]) && (
            <div className="mt-1 truncate text-[12px] uppercase tracking-[0.12em] text-[#4a2e6e]" style={{ fontFamily: F_MONO }}>
              {joinParts([t.city, t.hostName])}
            </div>
          )}
        </div>
      </div>

      <div className="sws-window mt-2.5">
        <Reel />
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-2 text-center" style={{ fontFamily: F_MONO }}>
          {(
            [
              ["Teams", String(t.noOfTeams)],
              ["Budget", helpers.formatPts(t.totalBudget)],
              ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/60">{k}</div>
              <div className="sws-tnum truncate text-[14px] text-white">{v}</div>
            </div>
          ))}
        </div>
        <Reel />
      </div>

      <div className="mt-3 px-1" style={{ fontFamily: F_MONO }}>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {t.playerCategories.filter(Boolean).map((c) => (
            <Chip key={c} colour={t.status === "completed" ? "#c9c3d9" : catColour(c, t.playerCategories)}>
              {c}
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-[12px] uppercase tracking-[0.16em]">
          <span style={{ color: t.status === "completed" ? "#c9c3d9" : CYAN }}>{t.status === "upcoming" ? "Registered" : "Sold"}</span>
          <span className="sws-tnum text-white">{t.status === "upcoming" ? `${t.playerCount} players` : `${t.soldCount} / ${t.playerCount}`}</span>
        </div>
        <div className="mt-1.5">
          <Bar value={t.status === "upcoming" ? 0 : t.soldCount / Math.max(1, t.playerCount)} colour={t.status === "completed" ? "#a59ec0" : MAG} />
        </div>
      </div>
    </motion.button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers } = props;
  const live = data.tournaments.filter((t) => t.status === "live");
  const rest = data.tournaments.filter((t) => t.status !== "live");
  const counts = { live: live.length, upcoming: rest.filter((t) => t.status === "upcoming").length, completed: rest.filter((t) => t.status === "completed").length };
  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        kicker="Stage select"
        title="Tournaments"
        sub={
          <>
            {data.tournaments.length} stages · {counts.live} live · {counts.upcoming} coming soon · {counts.completed} on rewind
          </>
        }
      />
      {live.length > 0 && (
        <div className="flex flex-col gap-5">
          {live.map((t) => (
            <LiveCabinet key={t._id} t={t} helpers={helpers} />
          ))}
        </div>
      )}
      <div className="mt-10 sm:mt-14">
        <SectionHead title="The tape shelf" colour={MAG} aside={`${rest.length} tapes`} />
        <motion.div variants={listV} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {rest.map((t, i) => (
            <Tape key={t._id} t={t} helpers={helpers} i={i} />
          ))}
        </motion.div>
      </div>
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

export const BackLink = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="sws-back sws-legible inline-flex items-center gap-2 text-[12px] uppercase sm:text-[13px]" style={{ fontFamily: F_MONO }}>
    <span aria-hidden>◀</span> {children}
  </button>
);

const Tournament = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.tournament;
  const s = STATUS[t.status];
  const top = useMemo(() => data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5), [data.players]);
  const teamsByPurse = useMemo(() => [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent), [data.teams]);
  const cats = t.playerCategories.filter(Boolean);

  return (
    <Shell props={props} active="tournaments">
      <BackLink onClick={helpers.go.tournaments}>All tournaments</BackLink>

      {/* title screen */}
      <Reveal className="mt-4">
        <section className="sws-mini relative overflow-hidden rounded-[12px] border border-[rgba(255,43,214,0.45)]" style={{ boxShadow: "0 0 46px rgba(255,43,214,0.25), 0 30px 60px rgba(0,0,0,0.5)" }}>
          <Scene style={{ "--h": "64%", "--sun": "min(62vw, 420px)", "--persp": "220px", "--cell": "30px", "--depth": "224px" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 70% at 50% 40%, rgba(8,1,24,0.35), rgba(8,1,24,0.8))" }} aria-hidden />
          <div className="sws-scan" aria-hidden />
          <div className="relative flex min-h-[380px] flex-col items-center justify-center px-4 py-10 text-center sm:min-h-[440px] sm:px-10">
            <div className="flex flex-wrap justify-center gap-2 text-[12px]">
              <Chip colour={t.status === "live" ? "#ff4f8b" : s.colour}>
                {t.status === "live" && <LiveDot />} {s.label}
              </Chip>
              <Chip colour={SUN}>Auction {helpers.formatDate(t.auctionDate)}</Chip>
            </div>
            <motion.h1 className="mt-5 max-w-full" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", damping: 14, stiffness: 160, delay: 0.15 }}>
              <Chrome
                className="uppercase"
                style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: t.name.length > 40 ? "clamp(26px, 5vw, 60px)" : "clamp(30px, 6.6vw, 82px)", lineHeight: 1.04, letterSpacing: "0.03em", transform: "skewX(-8deg)", paddingInline: "0.08em", textWrap: "balance", overflowWrap: "anywhere" } as CSSProperties}
              >
                {t.name}
              </Chrome>
            </motion.h1>
            {(placeOf(t) || t.hostName) && (
              <div className="sws-legible mt-4 max-w-2xl text-[13px] uppercase tracking-[0.18em] text-white/85 sm:text-[14px]" style={{ fontFamily: F_MONO }}>
                {placeOf(t) && <div>{placeOf(t)}</div>}
                {t.hostName && <div>Hosted by {t.hostName}</div>}
              </div>
            )}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={helpers.go.players} className="sws-btn sws-btn-hot text-[13px]" style={{ fontFamily: F_HEAD }}>
                Players <span aria-hidden>▶</span>
              </button>
              <button type="button" onClick={helpers.go.teams} className="sws-btn sws-btn-line text-[13px]" style={{ fontFamily: F_HEAD }}>
                Teams <span aria-hidden>▶</span>
              </button>
            </div>
          </div>
        </section>
      </Reveal>

      {/* HUD */}
      <Reveal delay={0.2} className="mt-5">
        <div className="sws-panel grid grid-cols-2 gap-x-4 gap-y-5 p-5 sm:grid-cols-3 lg:grid-cols-5 lg:p-6">
          <Hud label="Teams" value={t.noOfTeams} big />
          <Hud label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="PTS" big />
          <Hud label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} big />
          <Hud label="Sold / registered" value={`${t.soldCount}/${t.playerCount}`} colour={MAG} big />
          <Hud label="Total spent" value={helpers.formatPts(t.totalSpent)} unit="PTS" colour={SUN} big className="col-span-2 sm:col-span-1" />
          <div className="col-span-2 sm:col-span-3 lg:col-span-5">
            <Bar value={t.soldCount / Math.max(1, t.playerCount)} colour={MAG} />
          </div>
        </div>
      </Reveal>

      <div className={cx("mt-10 grid gap-8 lg:gap-6", cats.length > 0 && "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]")}>
        {/* high scores */}
        <section className="min-w-0">
          <SectionHead title="High scores" colour={CYAN} aside="Top buys" />
          <div className="sws-panel p-2 sm:p-3">
            {top.length ? (
              <motion.ol variants={listV} initial="hidden" animate="show" className="flex flex-col gap-1" style={{ fontFamily: F_MONO }}>
                {top.map((p, i) => {
                  const c = helpers.teamColour(p.teamName);
                  return (
                    <motion.li key={p._id} variants={itemV} custom={i}>
                      <button type="button" onClick={() => helpers.openPlayer(p)} className="sws-row flex w-full min-w-0 items-center gap-3 rounded-[4px] px-2 py-2 text-left sm:px-3" style={colourVars(c)}>
                        <span className="w-9 shrink-0 text-[14px] sm:w-11" style={{ color: i === 0 ? SUN : "var(--sws-faint)" }}>
                          {["1ST", "2ND", "3RD", "4TH", "5TH"][i]}
                        </span>
                        <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[6px]" style={{ boxShadow: `0 0 0 1.5px ${neon(c)}` }}>
                          <Screen p={p} helpers={helpers} className="h-full w-full !rounded-[6px]" initialsPx={16} osd={false} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-bold uppercase tracking-[0.04em] text-white sm:text-[15px]" style={{ fontFamily: F_HEAD }}>
                            {p.name}
                          </span>
                          <span className="block truncate text-[12px] uppercase tracking-[0.12em]" style={{ color: lift(neon(c), 0.35) }}>
                            {p.teamName}
                          </span>
                        </span>
                        <span className="sws-tnum shrink-0 text-[16px] font-black sm:text-[20px]" style={{ fontFamily: F_HEAD, ...(i === 0 ? neonText(SUN, 0.6) : { color: "#fff" }) }}>
                          {helpers.formatPts(p.amtSold ?? 0)}
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </motion.ol>
            ) : (
              <div className="px-3 py-8 text-center text-[13px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
                No sales yet. Insert coin<span className="sws-blink">_</span>
              </div>
            )}
          </div>
        </section>

        {/* categories */}
        {cats.length > 0 && (
        <section className="min-w-0">
          <SectionHead title="Categories" colour={SUN} aside="Base price" />
          <motion.ul variants={listV} initial="hidden" animate="show" className="flex flex-col gap-2.5">
            {cats.map((c, i) => {
              const cc = catColour(c, t.playerCategories);
              const n = data.players.filter((p) => p.playerCategory === c).length;
              return (
                <motion.li key={c} variants={itemV} custom={i} className="sws-tile items-center gap-4 px-4 py-3.5" style={{ ...colourVars(cc), flexDirection: "row" }}>
                  <span className="w-14 shrink-0 text-[11px] uppercase tracking-[0.2em] text-white/60" style={{ fontFamily: F_MONO }}>
                    Lvl {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="sws-padglow block truncate text-[18px] font-black uppercase tracking-[0.06em]" style={{ fontFamily: F_HEAD, ...neonText(cc, 0.4) }}>
                      {c}
                    </span>
                    <span className="block text-[12px] uppercase tracking-[0.18em] text-white/70" style={{ fontFamily: F_MONO }}>
                      {n} players
                    </span>
                  </span>
                  {t.categoryBasePrices[c] != null && (
                    <span className="shrink-0 text-right leading-none">
                      <span className="sws-tnum text-[20px] font-black text-white" style={{ fontFamily: F_HEAD }}>
                        {helpers.formatPts(t.categoryBasePrices[c])}
                      </span>
                      <span className="ml-1 text-[11px] font-bold tracking-[0.18em] text-white/70">PTS</span>
                    </span>
                  )}
                </motion.li>
              );
            })}
          </motion.ul>
        </section>
        )}
      </div>

      {/* teams teaser */}
      <section className="mt-12">
        <SectionHead
          title="Team select"
          colour={MAG}
          aside={
            <button type="button" onClick={helpers.go.teams} className="sws-back inline-flex items-center gap-2 uppercase">
              All teams <span aria-hidden>▶</span>
            </button>
          }
        />
        <motion.div variants={listV} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {teamsByPurse.map((tm, i) => (
            <motion.button key={tm._id} variants={itemV} custom={i} type="button" onClick={() => helpers.go.team(tm._id)} className="sws-tile p-3.5" style={colourVars(helpers.teamColour(tm))} aria-label={`${tm.name}, open team`}>
              <span className="flex min-w-0 items-center gap-3">
                <Coin team={tm} helpers={helpers} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold uppercase tracking-[0.04em] text-white" style={{ fontFamily: F_HEAD }}>
                    {tm.name}
                  </span>
                  <span className="mt-0.5 flex justify-between gap-2 text-[12px] uppercase text-white/75" style={{ fontFamily: F_MONO }}>
                    <span className="sws-tnum truncate">
                      <span className="text-white">{helpers.formatPts(tm.remainingBudget)}</span> left
                    </span>
                    <span className="sws-tnum shrink-0">
                      {tm.players.length}/{tm.maxPlayersPerTeam}
                    </span>
                  </span>
                </span>
              </span>
              <span className="mt-3 block">
                <Bar value={squadFill(tm)} colour={helpers.teamColour(tm)} />
              </span>
            </motion.button>
          ))}
        </motion.div>
      </section>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const SearchBox = ({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) => (
  <label className="sws-term px-3" style={{ fontFamily: F_MONO }}>
    <span className="shrink-0 text-[14px] tracking-[0.15em]" style={{ color: MAG }} aria-hidden>
      &gt;
    </span>
    <span className="sr-only">{label}</span>
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} className="h-11 text-[15px] uppercase tracking-[0.1em]" />
    {value && (
      <button type="button" onClick={() => onChange("")} className="flex h-9 shrink-0 items-center rounded-[3px] px-2 text-[12px] uppercase tracking-[0.2em] text-white/70 hover:text-white" aria-label="Clear search">
        Clr
      </button>
    )}
  </label>
);

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const cats = data.tournament.playerCategories.filter(Boolean);
  const tabs = [
    ["all", "All", LILAC],
    ["sold", STATE_LABEL.sold, MAG],
    ["unsold", STATE_LABEL.unsold, "#c9c3d9"],
    ["remaining", STATE_LABEL.remaining, CYAN],
  ] as const;
  return (
    <Shell props={props} active="players">
      <PageTitle kicker="Player select" title="Players" sub={`${data.tournament.name} · ${data.players.length} on the roster`} />

      <Reveal delay={0.15}>
        <div className="sws-panel flex flex-col gap-4 p-4 sm:p-5">
          <SearchBox value={f.query} onChange={f.setQuery} label="Search players by name, skill, city, team or serial number" placeholder="Name, skill, city, team, #" />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="Player state" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {tabs.map(([k, label, colour]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => f.setState(k)}
                  aria-pressed={f.state === k}
                  className={cx("sws-seg flex items-center justify-between gap-3 px-3 text-[12px] uppercase tracking-[0.16em] sm:justify-center", f.state === k && "is-on")}
                  style={{ ...colourVars(colour), fontFamily: F_MONO }}
                >
                  <span className="truncate">{label}</span>
                  <span className="sws-tnum rounded-[2px] bg-white/10 px-1.5 text-white">{f.counts[k]}</span>
                </button>
              ))}
            </div>
            <div role="group" aria-label="Category" className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] uppercase tracking-[0.25em] text-white/60" style={{ fontFamily: F_MONO }}>
                Cat
              </span>
              {["all", ...cats].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => f.setCategory(c)}
                  aria-pressed={f.category === c}
                  className={cx("sws-seg min-w-[44px] px-3 text-[12px] uppercase tracking-[0.14em]", f.category === c && "is-on")}
                  style={{ ...colourVars(c === "all" ? LILAC : catColour(c, cats)), fontFamily: F_MONO }}
                >
                  {c === "all" ? "All" : c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Reveal>

      <div className="mb-3 mt-6 flex items-center justify-between text-[12px] uppercase tracking-[0.22em]" style={{ fontFamily: F_MONO, color: "var(--sws-dim)" }}>
        <span className="sws-legible">
          Showing <span className="sws-tnum text-white">{f.filtered.length}</span> of {data.players.length}
        </span>
        <span className="sws-legible hidden sm:inline">Tap a cartridge for details</span>
      </div>

      {f.filtered.length ? (
        <CartGrid key={`${f.state}-${f.category}-${f.query}`} players={f.filtered} helpers={helpers} cats={cats} />
      ) : (
        <Empty title="Game over" line="No players match these filters" />
      )}
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const TeamCard = ({ t, helpers, i }: { t: SiteTeam; helpers: SiteHelpers; i: number }) => {
  const colour = helpers.teamColour(t);
  return (
    <motion.button variants={itemV} custom={i} type="button" onClick={() => helpers.go.team(t._id)} className="sws-tile" style={colourVars(colour)} aria-label={`${t.name}, open team`}>
      <div className="flex min-w-0 items-center gap-3 px-4 pb-3 pt-4">
        <Coin team={t} helpers={helpers} size={52} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[15px] font-black uppercase leading-tight tracking-[0.04em] text-white" style={{ fontFamily: F_HEAD }}>
            {t.name}
          </div>
          <div className="mt-1 truncate text-[12px] uppercase tracking-[0.14em] text-white/70" style={{ fontFamily: F_MONO }}>
            Owner {t.owner.name || "TBA"}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-y border-white/10 px-4 py-3" style={{ background: "rgba(4,0,16,0.45)" }}>
        <Hud label="Purse left" value={helpers.formatPts(t.remainingBudget)} colour={colour} />
        <Hud label="Spent" value={helpers.formatPts(t.totalSpent)} />
      </div>
      <div className="px-4 pb-3 pt-3" style={{ fontFamily: F_MONO }}>
        <div className="mb-1.5 flex justify-between text-[12px] uppercase tracking-[0.18em]">
          <span className="text-white/70">Squad</span>
          <span className="sws-tnum text-white">
            {t.players.length} / {t.maxPlayersPerTeam}
          </span>
        </div>
        <Bar value={squadFill(t)} colour={colour} />
        <div className="mt-1.5 flex justify-between text-[11px] uppercase tracking-[0.18em] text-white/55">
          <span>Purse used</span>
          <span className="sws-tnum">{Math.round(purseUsed(t) * 100)}%</span>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 px-4 py-2.5 text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: F_MONO, background: `rgba(${rgb(neon(colour))},0.14)` }}>
        {t.topBuy ? (
          <>
            <span className="min-w-0 truncate text-white/85">
              <span style={{ color: SUN }}>★</span> {t.topBuy.name}
            </span>
            <span className="sws-tnum shrink-0 text-white">{helpers.formatPts(t.topBuy.amtSold ?? 0)}</span>
          </>
        ) : (
          <span className="text-white/65">No buys yet</span>
        )}
      </div>
    </motion.button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((a, t) => a + t.totalSpent, 0);
  return (
    <Shell props={props} active="teams">
      <PageTitle
        kicker="Team select"
        title="Teams"
        sub={
          <>
            {data.tournament.name} · {data.teams.length} teams · {helpers.formatPts(spent)} Pts spent
          </>
        }
      />
      <Reveal delay={0.15}>
        <div className="sws-panel p-4 sm:p-5">
          <SearchBox value={s.query} onChange={s.setQuery} label="Search teams, owners or players" placeholder="Team, owner or player" />
        </div>
      </Reveal>
      <div className="mt-6">
        {s.filtered.length ? (
          <motion.div key={s.query} variants={listV} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {s.filtered.map((t, i) => (
              <TeamCard key={t._id} t={t} helpers={helpers} i={i} />
            ))}
          </motion.div>
        ) : (
          <Empty title="No signal" line="No teams match your search" />
        )}
      </div>
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.team;
  const colour = helpers.teamColour(t);
  const c = neon(colour);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams">
      <BackLink onClick={helpers.go.teams}>All teams</BackLink>

      <Reveal className="mt-4">
        <section className="sws-panel relative overflow-hidden p-5 sm:p-8" style={{ ...colourVars(colour), borderColor: `rgba(${rgb(c)},0.6)`, boxShadow: `0 0 40px rgba(${rgb(c)},0.22), 0 24px 50px rgba(0,0,0,0.5)` }}>
          <div className="pointer-events-none absolute left-[60px] top-1/2 h-0 w-0 sm:left-[110px]" aria-hidden>
            <div className="sws-burst sws-burst-spin" style={{ width: 620, height: 620, marginLeft: -310, marginTop: -310 }} />
          </div>
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
            <motion.div initial={{ scale: 0.3, rotate: -90, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", damping: 14, stiffness: 170, delay: 0.1 }} className="self-start md:self-center">
              <Coin team={t} helpers={helpers} size={112} />
            </motion.div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] uppercase tracking-[0.35em]" style={{ fontFamily: F_MONO, color: lift(c, 0.3) }}>
                {data.tournament.name}
              </div>
              <h1 className="mt-2 min-w-0">
                <Chrome className="uppercase" style={{ fontFamily: F_HEAD, fontWeight: 900, fontSize: t.name.length > 24 ? "clamp(26px, 5vw, 56px)" : "clamp(30px, 6vw, 68px)", lineHeight: 1.04, letterSpacing: "0.03em", transform: "skewX(-8deg)", paddingInline: "0.08em", overflowWrap: "anywhere" }}>
                  {t.name}
                </Chrome>
              </h1>
              <dl className="mt-4 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:justify-start" style={{ fontFamily: F_MONO }}>
                {(
                  [
                    ["Owner", t.owner.name || "TBA"],
                    ["Tel", t.owner.mobile],
                    ["Mail", t.owner.email],
                  ] as const
                ).filter((row) => Boolean(row[row.length - 1])).map(([k, v]) => (
                  <div key={k} className="flex min-w-0 items-baseline gap-2">
                    <dt className="w-12 shrink-0 text-[11px] uppercase tracking-[0.25em] sm:w-auto" style={{ color: CYAN }}>
                      {k}
                    </dt>
                    <dd className="min-w-0 break-all text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal delay={0.2} className="mt-5">
        <div className="sws-panel grid grid-cols-2 gap-x-4 gap-y-5 p-5 md:grid-cols-4 lg:p-6">
          <Hud label="Spent" value={helpers.formatPts(t.totalSpent)} unit="PTS" colour={SUN} big />
          <Hud label="Purse left" value={helpers.formatPts(t.remainingBudget)} unit="PTS" colour={colour} big />
          <Hud label="Squad" value={`${t.players.length}/${t.maxPlayersPerTeam}`} big />
          <Hud label="Slots open" value={open} big />
          <div className="col-span-2 md:col-span-4">
            <div className="mb-1.5 flex justify-between text-[12px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO }}>
              <span style={{ color: CYAN }}>Squad energy</span>
              <span className="sws-tnum text-white/80">{Math.round(squadFill(t) * 100)}%</span>
            </div>
            <Bar value={squadFill(t)} colour={colour} />
          </div>
        </div>
      </Reveal>

      <section className="mt-10">
        <SectionHead title="Roster" colour={c} aside={`${t.players.length} loaded · by price`} />
        {t.players.length ? <CartGrid players={t.players} helpers={helpers} cats={data.tournament.playerCategories} /> : <Empty title="Insert coin" line="No players in the squad yet" />}
      </section>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
