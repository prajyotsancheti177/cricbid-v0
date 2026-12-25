import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteData, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, squadFill, usePlayerFilters, useTeamSearch, type StateFilter } from "../../kit";
import "./trailer-site.css";
import Register from "./register";

/**
 * TRAILER — the public pages cut as a movie trailer.
 *
 * Letterbox bars top and bottom, a teal-and-orange grade, film grain and
 * anamorphic flares. The tournament list is a cinema listing of posters with
 * the live auction as the feature presentation; a tournament opens behind an
 * intertitle onto a huge title card; players are "the cast", teams are the
 * studios with their producers; a player's details play as a title card:
 * SOLD and "now starring for", "To be continued" when unsold, "Coming soon"
 * when not yet called.
 */

/* ── Tokens ───────────────────────────────────────────────────────────── */

const AMBER = "#f59e0b";
const GOLD = "#ffd27a";
const CREAM = "#fbf4e8";
const INK = "#010405";
const DISPLAY = '"Bebas Neue", "Oswald", Impact, "Arial Narrow Bold", "Arial Narrow", sans-serif';
const TITLE = '"Cinzel", "Trajan Pro", "Times New Roman", Georgia, serif';
const BODY = '"Oswald", "Arial Narrow", "Roboto Condensed", ui-sans-serif, system-ui, sans-serif';
const FONTS = ["Bebas+Neue", "Cinzel:wght@400;600;700", "Oswald:wght@300;400;500;600"];
const EASE = [0.16, 1, 0.3, 1] as const;

const MUTED = "rgba(255,255,255,0.66)";
const FAINT = "rgba(255,255,255,0.56)";
const KICKER = "rgba(255,214,160,0.88)";

const GRAIN_URL = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

const STATUS: Record<TournamentStatus, { label: string; film: string; colour: string }> = {
  live: { label: "Auction live", film: "Now showing", colour: "#ef4444" },
  upcoming: { label: "Upcoming", film: "Coming soon", colour: AMBER },
  completed: { label: "Completed", film: "The final cut", colour: "#7fb8bd" },
};

/** Mix a hex toward white (t = 0..1), for team colours used as text on black. */
const lift = (hex: string, t = 0.35) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10));
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};
const shade = (hex: string, t = 0.45) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10));
  const m = (c: number) => Math.round(c * (1 - t));
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};

/** Tracked type needs a matching left pad so it looks centred. */
const tracked = (em: number): CSSProperties => ({ letterSpacing: `${em}em`, paddingLeft: `${em}em` });

const rise = (mo: boolean, delay = 0, y = 18) =>
  mo
    ? { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.7, ease: EASE } }
    : { initial: false as const };

const pts = (helpers: SiteHelpers, n: number) => `${helpers.formatPts(n)} Pts`;

/** "Auction 18 Jan 2027", or "Auction date TBA" when the tournament has no date. */
const auctionWhen = (helpers: SiteHelpers, iso: string) => {
  const d = helpers.formatDate(iso);
  return d === "Date TBA" ? "Auction date TBA" : `Auction ${d}`;
};

/** "a X production", or "" when the host is not published. */
const production = (t: SiteTournament) => (t.hostName && t.hostName.trim() ? `a ${t.hostName} production` : "");

/** Real tournaments can carry blank categories: never draw an empty chip for one. */
const catsOf = (t: SiteTournament) => t.playerCategories.filter((c) => c && c.trim());

/** Only the first cards of a long list stagger in; the rest appear at once. */
const STAGGER_CAP = 24;

/* ── Texture ──────────────────────────────────────────────────────────── */

const Grain = ({ motionOn, opacity }: { motionOn: boolean; opacity?: number }) => (
  <div aria-hidden className={`ths-grain ${motionOn ? "ths-grain--live" : ""}`} style={{ backgroundImage: GRAIN_URL, opacity }} />
);

/** An anamorphic streak: a hairline core, a soft horizontal bloom and a hot spot. */
const Streak = ({ top, colour = "#ffb070", motionOn, strength = 1, at = "50%" }: { top: string | number; colour?: string; motionOn: boolean; strength?: number; at?: string }) => {
  const c = rgb(colour);
  return (
    <div aria-hidden className={`pointer-events-none absolute ${motionOn ? "ths-drift" : ""}`} style={{ top, left: "-15%", right: "-15%", height: 0, opacity: strength }}>
      <div
        className="absolute inset-x-0"
        style={{ top: -1, height: 2, background: `linear-gradient(90deg, transparent 0%, rgba(${c},0) 10%, rgba(${c},0.5) 38%, rgba(255,244,225,0.95) 50%, rgba(${c},0.5) 62%, rgba(${c},0) 90%, transparent 100%)` }}
      />
      <div className="absolute" style={{ left: "20%", right: "20%", top: -16, height: 32, background: `radial-gradient(50% 50% at 50% 50%, rgba(${c},0.3), transparent 72%)` }} />
      <div className="absolute" style={{ left: at, top: -42, width: 84, height: 84, marginLeft: -42, background: `radial-gradient(circle, rgba(255,250,240,0.7), rgba(${c},0.22) 32%, transparent 66%)` }} />
    </div>
  );
};

/** The graded frame behind every page. */
const Backdrop = ({ motionOn, colour }: { motionOn: boolean; colour?: string }) => (
  <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
    <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 30%, #0b2c33 0%, #06191e 46%, #020a0c 100%)" }} />
    <div className="absolute inset-0" style={{ background: "radial-gradient(55% 70% at 0% 25%, rgba(20,120,128,0.26), transparent 70%)" }} />
    <div className={`absolute inset-0 ${motionOn ? "ths-breathe" : ""}`} style={{ background: `radial-gradient(50% 60% at 82% 18%, rgba(${rgb(colour ?? "#ff8a3d")},0.2), transparent 72%)` }} />
    <div className="absolute inset-0" style={{ background: "radial-gradient(140% 110% at 50% 40%, transparent 50%, rgba(0,0,0,0.7) 100%)" }} />
    <Grain motionOn={motionOn} />
  </div>
);

/* ── Shell: letterbox bars and the billing block ─────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

const Header = ({ helpers, active, motionOn }: { helpers: SiteHelpers; active: NavKey | null; motionOn: boolean }) => {
  const items: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", () => helpers.go.tournaments()],
    ["players", "Players", () => helpers.go.players()],
    ["teams", "Teams", () => helpers.go.teams()],
  ];
  return (
    <header className="sticky top-0 z-40 bg-black">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 px-4 sm:px-8 md:h-[68px] md:flex-nowrap">
        <button type="button" onClick={() => helpers.go.tournaments()} className="flex h-12 min-w-0 items-center gap-3 md:h-auto" aria-label="CricBid Pictures, all tournaments">
          <svg aria-hidden width="26" height="26" viewBox="0 0 26 26" className="shrink-0">
            <circle cx="13" cy="13" r="11.5" fill="none" stroke={GOLD} strokeWidth="1.2" />
            <circle cx="13" cy="13" r="3" fill={GOLD} />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} cx={13 + 7 * Math.cos((a * Math.PI) / 180)} cy={13 + 7 * Math.sin((a * Math.PI) / 180)} r="2" fill="none" stroke={GOLD} strokeWidth="1" />
            ))}
          </svg>
          <span className="flex flex-col items-start leading-none">
            <span style={{ fontFamily: TITLE, fontWeight: 700, fontSize: 17, color: CREAM, letterSpacing: "0.3em" }}>CRICBID</span>
            <span className="mt-1" style={{ fontFamily: TITLE, fontSize: 9.5, color: KICKER, letterSpacing: "0.52em" }}>
              PICTURES
            </span>
          </span>
        </button>
        <span className="flex items-center gap-2 md:hidden">
          <span className={`h-1.5 w-1.5 rounded-full bg-red-500 ${motionOn ? "ths-live-dot" : ""}`} />
          <span className="uppercase" style={{ fontFamily: BODY, fontSize: 11, letterSpacing: "0.26em", color: FAINT }}>
            Now showing
          </span>
        </span>
        <nav aria-label="Site" className="-mx-1 grid w-[calc(100%+0.5rem)] grid-cols-3 border-t border-white/[0.07] md:mx-0 md:flex md:w-auto md:border-0">
          {items.map(([k, label, go]) => {
            const on = active === k;
            return (
              <button
                key={k}
                type="button"
                onClick={go}
                aria-current={on ? "page" : undefined}
                className="ths-btn ths-link ths-inset-focus relative flex h-11 items-center justify-center px-2 uppercase md:h-[68px] md:px-5"
                style={{ fontFamily: BODY, fontWeight: on ? 500 : 400, fontSize: 13, letterSpacing: "0.22em", paddingLeft: "calc(0.22em + 0.5rem)", color: on ? CREAM : MUTED }}
              >
                {label}
                {on && (
                  <motion.span layoutId="ths-nav" className="absolute inset-x-3 bottom-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${AMBER}, #fff6e6, ${AMBER}, transparent)`, boxShadow: `0 0 14px rgba(245,158,11,0.8)` }} />
                )}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(255,190,120,0.25), transparent)" }} />
    </header>
  );
};

/** The poster's billing block, used as the site footer. */
const BillingBlock = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => (
  <footer className="relative mt-20 bg-black pb-24 pt-10">
    <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, rgba(255,190,120,0.3), transparent)" }} />
    <div className="mx-auto mt-8 flex max-w-[980px] flex-col items-center px-5 text-center">
      <p className="uppercase" style={{ fontFamily: BODY, fontWeight: 300, fontSize: 12, lineHeight: 1.9, letterSpacing: "0.16em", color: FAINT }}>
        CricBid Pictures presents{" "}
        {production(t) && (
          <>
            <span style={{ color: MUTED }}>{production(t)}</span> ·{" "}
          </>
        )}
        {joinParts([t.name, `${t.noOfTeams} teams`, `${t.playerCount} players`, `${pts(helpers, t.totalBudget)} a team`, auctionWhen(helpers, t.auctionDate).toLowerCase(), placeOf(t), "every figure in Pts"])}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <span className="border px-3 py-1.5 uppercase" style={{ borderColor: "rgba(127,184,189,0.55)", fontFamily: BODY, fontSize: 11, letterSpacing: "0.2em", color: "#a8d4d8" }}>
          Approved for all audiences
        </span>
        <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.36em", color: FAINT }}>
          cric-bid.com
        </span>
      </div>
    </div>
  </footer>
);

const Shell = ({ props, active, children, colour }: { props: PageProps; active: NavKey | null; children: ReactNode; colour?: string }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn, data } = props;
  return (
    <div className={`ths relative min-h-screen bg-black text-white ${motionOn ? "ths--motion" : ""}`} style={{ fontFamily: BODY }}>
      <Backdrop motionOn={motionOn} colour={colour} />
      <Header helpers={helpers} active={active} motionOn={motionOn} />
      <main className="relative z-10">{children}</main>
      <div className="relative z-10">
        <BillingBlock t={data.tournament} helpers={helpers} />
      </div>
      {motionOn && (
        <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[45]" style={{ background: INK }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.75, ease: "easeOut" }} />
      )}
      <PlayerPanel {...props} />
    </div>
  );
};

const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`mx-auto max-w-[1320px] px-4 sm:px-8 ${className}`}>{children}</div>;

/** Back link styled as a reel marker. */
const BackLink = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="ths-link inline-flex h-10 items-center gap-3 uppercase" style={{ fontFamily: BODY, fontSize: 12, letterSpacing: "0.24em", color: MUTED }}>
    <svg aria-hidden width="22" height="10" viewBox="0 0 22 10">
      <path d="M6 1 L1 5 L6 9 M1 5 H21" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
    {children}
  </button>
);

/** Section heading: a Cinzel kicker, a Bebas title and an amber hairline. */
const SectionHead = ({ kicker, title, aside }: { kicker: string; title: string; aside?: ReactNode }) => (
  <div className="mb-6">
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="min-w-0">
        <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, color: KICKER, letterSpacing: "0.42em" }}>
          {kicker}
        </div>
        <h2 className="ths-display mt-1 uppercase" style={{ fontSize: "clamp(34px, 5vw, 52px)", lineHeight: 0.95, color: CREAM, letterSpacing: "0.03em" }}>
          {title}
        </h2>
      </div>
      {aside}
    </div>
    <div className="mt-3 h-px w-full" style={{ background: "linear-gradient(90deg, rgba(245,158,11,0.7), rgba(245,158,11,0.15) 50%, transparent)" }} />
  </div>
);

/* ── Pieces ───────────────────────────────────────────────────────────── */

const TeamBadge = ({ team, helpers, size = 48 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const c = helpers.teamColour(team);
  return (
    <span
      aria-hidden
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 34% 28%, ${lift(c, 0.38)}, ${c} 52%, ${shade(c, 0.5)} 100%)`,
        boxShadow: `0 0 0 2px rgba(0,0,0,0.7), 0 0 0 ${size >= 72 ? 3.5 : 3}px ${lift(c, 0.45)}, 0 0 ${Math.round(size * 0.55)}px rgba(${rgb(c)},0.5)`,
      }}
    >
      <span style={{ fontFamily: TITLE, fontWeight: 700, fontSize: size * 0.34, color: "#fff", letterSpacing: "0.04em", textShadow: "0 1px 4px rgba(0,0,0,0.65)" }}>{team.short}</span>
    </span>
  );
};

/** A graded portrait: teal shadows, warm highlights, black at the foot. */
const Portrait = ({ p, helpers, className = "", foot = 0.92, big }: { p: SitePlayer; helpers: SiteHelpers; className?: string; foot?: number; big?: boolean }) => {
  const src = helpers.photoUrl(p);
  return (
    <div className={`${/\babsolute\b/.test(className) ? "" : "relative "}overflow-hidden ${className}`} style={{ background: "radial-gradient(80% 70% at 50% 35%, #1b3a3f, #071417 75%)" }}>
      {!src && (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0" style={{ background: "radial-gradient(60% 50% at 50% 42%, rgba(255,150,70,0.22), transparent 70%)" }} />
          {/* film perforations, so a missing photo reads as an uncut frame */}
          {[0, 1].map((side) => (
            <div key={side} className="absolute bottom-0 top-0 flex flex-col justify-around py-2" style={{ [side ? "right" : "left"]: 6, width: big ? 12 : 8 }}>
              {Array.from({ length: big ? 12 : 8 }).map((_, i) => (
                <span key={i} className="block w-full rounded-[2px]" style={{ height: big ? 10 : 7, background: "rgba(255,236,210,0.1)" }} />
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="ths-photo absolute inset-0" style={{ filter: src ? "contrast(1.08) saturate(0.8)" : undefined }}>
        <PlayerPhoto
          player={p}
          src={src}
          masked={false}
          initialsClassName={`ths-display !font-normal !opacity-100 ${big ? "text-[clamp(88px,18vw,180px)]" : "text-[clamp(56px,11vw,92px)]"} tracking-[0.04em] text-[rgba(255,236,210,0.32)]`}
        />
      </div>
      {src && <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(200deg, rgba(255,150,60,0.42) 0%, rgba(255,150,60,0) 46%, rgba(0,96,106,0.5) 100%)", mixBlendMode: "soft-light" }} />}
      <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(to top, rgba(2,9,11,${foot}) 0%, rgba(2,9,11,0) 50%)` }} />
    </div>
  );
};

/** Category as a rating box. */
const Rating = ({ cat, small }: { cat: string; small?: boolean }) => (
  <span
    className="inline-flex shrink-0 items-center border uppercase"
    style={{
      borderColor: "rgba(255,236,210,0.55)",
      background: "rgba(0,0,0,0.55)",
      fontFamily: DISPLAY,
      fontSize: small ? 14 : 16,
      lineHeight: 1,
      letterSpacing: "0.08em",
      color: CREAM,
      padding: small ? "3px 6px 2px" : "4px 8px 3px",
    }}
  >
    {cat}
  </span>
);

/** "Now starring / To be continued / Coming soon" — the outcome line on a card. */
const Outcome = ({ p, helpers, team }: { p: SitePlayer; helpers: SiteHelpers; team?: SiteTeam }) => {
  if (p.state === "sold") {
    const c = helpers.teamColour(p.teamName);
    return (
      <div className="min-w-0">
        <div className="truncate uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, color: FAINT, letterSpacing: "0.22em" }}>
          Now starring for
        </div>
        <div className="mt-1 flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <span className="flex min-w-0 max-w-full items-center gap-1.5">
            {team ? <TeamBadge team={team} helpers={helpers} size={18} /> : <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c }} />}
            <span className="min-w-0 truncate uppercase" style={{ fontFamily: BODY, fontWeight: 500, fontSize: 13, letterSpacing: "0.06em", color: lift(c, 0.5) }}>
              {p.teamName}
            </span>
          </span>
          <span className="ths-display ths-num shrink-0" style={{ fontSize: 22, lineHeight: 1, color: GOLD }}>
            {helpers.formatPts(p.amtSold ?? 0)}
            <span className="ml-1" style={{ fontFamily: TITLE, fontSize: 10, letterSpacing: "0.14em" }}>
              PTS
            </span>
          </span>
        </div>
      </div>
    );
  }
  const unsold = p.state === "unsold";
  return (
    <div className="min-w-0">
      <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, color: unsold ? "#a8c9cc" : KICKER, letterSpacing: "0.3em" }}>
        {unsold ? "To be continued" : "Coming soon"}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="truncate uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.08em", color: MUTED }}>
          {STATE_LABEL[p.state]}
        </span>
        <span className="shrink-0 uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.06em", color: MUTED }}>
          Base <span className="ths-num" style={{ color: CREAM }}>{helpers.formatPts(p.basePrice)}</span> Pts
        </span>
      </div>
    </div>
  );
};

const teamOf = (data: SiteData, p: SitePlayer) => (p.teamId ? data.teams.find((t) => t._id === p.teamId) : undefined);

/** A cast card: a graded portrait with the name burned in and the outcome below. */
const CastCard = ({ p, props, i, rank }: { p: SitePlayer; props: PageProps; i: number; rank?: number }) => {
  const { helpers, motionOn: mo, data } = props;
  return (
    <motion.button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      aria-label={`${joinParts([p.name, p.skill], ", ")}. ${p.state === "sold" ? `Sold to ${p.teamName} for ${pts(helpers, p.amtSold ?? 0)}` : `${STATE_LABEL[p.state]}, base ${pts(helpers, p.basePrice)}`}`}
      className="ths-hover group relative flex min-w-0 flex-col overflow-hidden text-left"
      style={{ background: "#030b0d", boxShadow: "0 0 0 1px rgba(255,255,255,0.08)" }}
      {...(mo && i < STAGGER_CAP ? { initial: { opacity: 0, y: 22, scale: 1.03 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { delay: Math.min(i, 14) * 0.045, duration: 0.7, ease: EASE } } : { initial: false as const })}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <Portrait p={p} helpers={helpers} className="absolute inset-0" />
        <div aria-hidden className="ths-sweep pointer-events-none absolute inset-y-0 -left-1/4 w-[150%]" style={{ background: "linear-gradient(100deg, transparent 38%, rgba(255,220,170,0.0) 42%, rgba(255,230,190,0.22) 50%, rgba(255,220,170,0) 58%, transparent 62%)" }} />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
          <span className="ths-display ths-num" style={{ fontSize: 15, lineHeight: 1, letterSpacing: "0.12em", color: CREAM, background: "rgba(0,0,0,0.55)", padding: "4px 7px 3px" }}>
            {rank ? `#${String(rank).padStart(2, "0")}` : `No. ${String(p.auctionSerialNumber).padStart(2, "0")}`}
          </span>
          {p.playerCategory && <Rating cat={p.playerCategory} small />}
        </div>
        <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
          <div className="ths-display truncate uppercase" style={{ fontSize: "clamp(22px, 2.1vw, 28px)", lineHeight: 1, letterSpacing: "0.03em", color: CREAM, textShadow: "0 2px 18px rgba(0,0,0,0.8)" }} title={p.name}>
            {p.name}
          </div>
          {p.skill && (
            <div className="mt-1 truncate uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.3em", color: "rgba(236,244,244,0.82)" }}>
              {p.skill}
            </div>
          )}
        </div>
      </div>
      <div className="relative border-t border-white/[0.08] px-3 py-3">
        <Outcome p={p} helpers={helpers} team={teamOf(data, p)} />
      </div>
    </motion.button>
  );
};

const CastGrid = ({ players, props, ranked }: { players: SitePlayer[]; props: PageProps; ranked?: boolean }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
    {players.map((p, i) => (
      <CastCard key={p._id} p={p} props={props} i={i} rank={ranked ? i + 1 : undefined} />
    ))}
  </div>
);

/** An empty state that reads as an end card. */
const EndCard = ({ title, line, action }: { title: string; line: string; action?: ReactNode }) => (
  <div className="relative overflow-hidden py-16 text-center sm:py-24" style={{ background: "rgba(0,0,0,0.55)", boxShadow: "0 0 0 1px rgba(255,255,255,0.06)" }}>
    <div className="uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(26px, 4.5vw, 46px)", color: "#e8e0d2", ...tracked(0.26) }}>
      {title}
    </div>
    <div className="mx-auto mt-5 h-px w-2/3 max-w-md" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)" }} />
    <p className="mx-auto mt-5 max-w-md px-6 uppercase" style={{ fontFamily: BODY, fontSize: 14, letterSpacing: "0.18em", color: MUTED }}>
      {line}
    </p>
    {action && <div className="mt-6 flex justify-center">{action}</div>}
  </div>
);

const GhostButton = ({ onClick, children, primary }: { onClick: () => void; children: ReactNode; primary?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    className={`ths-btn inline-flex h-12 items-center justify-center gap-3 px-6 uppercase ${primary ? "hover:bg-[#fff6e6]" : "hover:bg-white/10"}`}
    style={{
      fontFamily: BODY,
      fontWeight: 500,
      fontSize: 14,
      letterSpacing: "0.22em",
      background: primary ? CREAM : "transparent",
      color: primary ? INK : CREAM,
      boxShadow: primary ? "0 0 32px rgba(255,170,90,0.35)" : "inset 0 0 0 1px rgba(255,236,210,0.45)",
    }}
  >
    {children}
  </button>
);

/* ── Player panel: a title card ───────────────────────────────────────── */

const FactRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-baseline gap-3 py-1.5">
    <span className="shrink-0 uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.26em", color: FAINT }}>
      {label}
    </span>
    <span className="min-w-[1rem] flex-1 border-b border-dotted border-white/20" />
    <span className="min-w-0 text-right uppercase" style={{ fontFamily: BODY, fontSize: 15, letterSpacing: "0.06em", color: CREAM }}>
      {value}
    </span>
  </div>
);

const PanelOutcome = ({ p, helpers, team, mo }: { p: SitePlayer; helpers: SiteHelpers; team?: SiteTeam; mo: boolean }) => {
  if (p.state === "sold") {
    const c = team ? helpers.teamColour(team) : helpers.teamColour(p.teamName);
    return (
      <div className="flex flex-col items-start">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
          <motion.span
            initial={mo ? { opacity: 0, scale: 1.5 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35, duration: 0.34, ease: EASE }}
            className="ths-display uppercase"
            style={{
              fontSize: "clamp(76px, 10vw, 128px)",
              lineHeight: 0.82,
              letterSpacing: "0.06em",
              backgroundImage: `linear-gradient(180deg, #ffffff 10%, #f3ead9 55%, ${lift(c, 0.55)} 100%)`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              filter: `drop-shadow(0 0 30px rgba(${rgb(c)},0.45))`,
              transformOrigin: "0% 80%",
            }}
          >
            Sold
          </motion.span>
          <span className="flex items-baseline gap-2 pb-1">
            <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 13, letterSpacing: "0.32em", color: MUTED }}>
              for
            </span>
            <span className="ths-display ths-num" style={{ fontSize: "clamp(40px, 5vw, 58px)", lineHeight: 1, color: GOLD }}>
              {helpers.formatPts(p.amtSold ?? 0)}
            </span>
            <span style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 15, letterSpacing: "0.18em", color: GOLD }}>PTS</span>
          </span>
        </div>
        <div className="mt-4 uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.4em", color: FAINT }}>
          Now starring for
        </div>
        <div className="mt-2 flex min-w-0 max-w-full items-center gap-3">
          {team && <TeamBadge team={team} helpers={helpers} size={40} />}
          <span className="ths-display min-w-0 truncate uppercase" style={{ fontSize: "clamp(28px, 3.4vw, 40px)", lineHeight: 1.05, letterSpacing: "0.05em", color: "#fff", borderBottom: `3px solid ${c}` }}>
            {p.teamName}
          </span>
        </div>
      </div>
    );
  }
  const unsold = p.state === "unsold";
  return (
    <div className="flex flex-col items-start">
      <motion.div {...(mo ? { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 }, transition: { delay: 0.35, duration: 1.1, ease: EASE } } : {})} className="uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(28px, 3.6vw, 44px)", lineHeight: 1.1, color: "#e8e0d2", letterSpacing: "0.2em" }}>
        {unsold ? "To be continued" : "Coming soon"}
      </motion.div>
      <div className="mt-3 h-px w-full max-w-sm" style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.45), transparent)" }} />
      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 uppercase" style={{ fontFamily: BODY, fontSize: 15, letterSpacing: "0.14em", color: MUTED }}>
        <span>{STATE_LABEL[p.state]}</span>
        <span aria-hidden>·</span>
        <span>
          Base price <span className="ths-display ths-num" style={{ fontSize: 28, color: CREAM, letterSpacing: "0.04em" }}>{helpers.formatPts(p.basePrice)}</span> Pts
        </span>
      </div>
    </div>
  );
};

const PlayerPanel = ({ selectedPlayer: p, helpers, data, motionOn: mo }: PageProps) => {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const team = p ? teamOf(data, p) : undefined;
  const facts = p
    ? (
        [
          ["Age", typeof p.age === "number" && p.age > 0 ? `${p.age} yrs` : ""],
          ["City", p.city],
          ["Bats", p.battingStyle],
          ["Bowls", p.bowlingStyle],
          ["Form", p.form],
        ] as [string, string | undefined][]
      ).filter((f): f is [string, string] => !!f[1] && !!f[1].trim())
    : [];
  const close = () => helpers.openPlayer(null);
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="panel"
          className="ths-scroll fixed inset-0 z-[60] overflow-y-auto"
          style={{ background: "rgba(1,4,5,0.84)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          transition={{ duration: 0.2 }}
          onClick={close}
        >
          {/* Letterbox bars close in from the edges */}
          <motion.div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[2] h-[5vh] bg-black md:h-[7vh]" style={{ transformOrigin: "50% 0%" }} initial={mo ? { scaleY: 0 } : false} animate={{ scaleY: 1 }} exit={mo ? { scaleY: 0 } : undefined} transition={{ duration: 0.45, ease: EASE }} />
          <motion.div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-[2] h-[5vh] bg-black md:h-[7vh]" style={{ transformOrigin: "50% 100%" }} initial={mo ? { scaleY: 0 } : false} animate={{ scaleY: 1 }} exit={mo ? { scaleY: 0 } : undefined} transition={{ duration: 0.45, ease: EASE }} />
          <div className="flex min-h-full items-center justify-center px-3 py-[calc(5vh+12px)] sm:px-6 md:py-[calc(7vh+16px)]">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${p.name}, player details`}
              onClick={(e) => e.stopPropagation()}
              className="relative grid w-full max-w-[1080px] grid-cols-1 overflow-hidden md:grid-cols-[minmax(0,44%)_minmax(0,1fr)]"
              style={{ background: "radial-gradient(110% 90% at 60% 45%, #0a2a31 0%, #04141a 55%, #010405 100%)", boxShadow: "0 0 0 1px rgba(255,236,210,0.12), 0 40px 120px -20px rgba(0,0,0,0.9)" }}
              initial={mo ? { opacity: 0, scale: 1.05 } : false}
              animate={{ opacity: 1, scale: 1 }}
              exit={mo ? { opacity: 0, scale: 0.98, transition: { duration: 0.25 } } : { opacity: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute inset-0" style={{ background: "radial-gradient(45% 60% at 70% 55%, rgba(255,138,61,0.18), transparent 72%)" }} />
                <Grain motionOn={mo} opacity={0.16} />
              </div>
              <div className="relative h-[46vh] min-h-[260px] md:h-auto md:min-h-[560px]">
                <Portrait p={p} helpers={helpers} className="ths-fade-right absolute inset-0" foot={0.5} big />
              </div>
              <div className="relative flex min-w-0 flex-col justify-center px-5 pb-8 pt-2 sm:px-8 md:py-12 md:pl-4 md:pr-12">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.38em", color: KICKER }}>
                    No. {String(p.auctionSerialNumber).padStart(2, "0")}
                  </span>
                  {p.playerCategory && (
                    <>
                      <Rating cat={p.playerCategory} />
                      <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.3em", color: FAINT }}>
                        Category {p.playerCategory}
                      </span>
                    </>
                  )}
                </div>
                <motion.h2
                  initial={mo ? { opacity: 0, scale: 1.25 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.12, duration: 0.4, ease: EASE }}
                  className="ths-display ths-name mt-3 uppercase"
                  style={{ fontSize: "clamp(46px, 6.4vw, 92px)", lineHeight: 0.9, letterSpacing: "0.025em", color: CREAM, textShadow: "0 6px 40px rgba(0,0,0,0.6)", transformOrigin: "0% 50%" }}
                >
                  {p.name}
                </motion.h2>
                {p.skill && (
                  <div className="mt-3 uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(13px, 1.4vw, 17px)", letterSpacing: "0.42em", color: "rgba(236,244,244,0.86)" }}>
                    {p.skill}
                  </div>
                )}
                {facts.length > 0 && (
                  <div className="mt-5 max-w-lg">
                    {facts.map(([label, value]) => (
                      <FactRow key={label} label={label} value={label === "Form" ? <span className="ths-num">{value}</span> : value} />
                    ))}
                  </div>
                )}
                <div className="relative mt-7">
                  <PanelOutcome p={p} helpers={helpers} team={team} mo={mo} />
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="ths-btn absolute right-2 top-2 z-10 inline-flex h-11 items-center gap-2 px-4 uppercase hover:bg-white/15"
                style={{ fontFamily: BODY, fontSize: 12, letterSpacing: "0.24em", color: CREAM, background: "rgba(0,0,0,0.6)" }}
                aria-label="Close player details"
              >
                Close
                <svg aria-hidden width="12" height="12" viewBox="0 0 12 12">
                  <path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
              {mo && (
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-20"
                  style={{ background: "radial-gradient(80% 80% at 50% 50%, #fff8ec, rgba(255,200,140,0.55) 60%, rgba(255,160,90,0.25))" }}
                  initial={{ opacity: 0.55 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ── Tournament posters ───────────────────────────────────────────────── */

const POSTER_GLOWS = ["#ff8a3d", "#2bb3bd", "#ffd27a", "#e2543a", "#6fd0c8", "#ffb347"];

/** Poster key art: a graded sky, a horizon flare and the stumps in silhouette. */
const PosterArt = ({ seed, motionOn, tall, live }: { seed: number; motionOn: boolean; tall?: boolean; live?: boolean }) => {
  const glow = live ? "#ff8a3d" : POSTER_GLOWS[seed % POSTER_GLOWS.length];
  const g = rgb(glow);
  const horizon = tall ? "64%" : "66%";
  const x = [50, 36, 64, 44, 58, 50][seed % 6];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at ${x}% ${horizon}, rgba(${g},0.5) 0%, rgba(${g},0.12) 30%, #06191e 62%, #020a0c 100%)` }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(70% 60% at 10% 10%, rgba(20,120,128,0.35), transparent 70%)" }} />
      <div className={`absolute inset-0 ${motionOn ? "ths-pushin" : ""}`}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`ths-ground-${seed}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#020a0c" stopOpacity="0.2" />
              <stop offset="1" stopColor="#010405" stopOpacity="1" />
            </linearGradient>
          </defs>
          {/* the pitch in perspective */}
          <path d={`M${x * 4 - 18} 200 L${x * 4 + 18} 200 L${x * 4 + 90} 300 L${x * 4 - 90} 300 Z`} fill={`rgba(${g},0.08)`} />
          <rect x="0" y="198" width="400" height="102" fill={`url(#ths-ground-${seed})`} />
          {/* stumps and bails */}
          <g fill="#010405">
            <rect x={x * 4 - 13} y="150" width="5" height="52" rx="1" />
            <rect x={x * 4 - 2.5} y="150" width="5" height="52" rx="1" />
            <rect x={x * 4 + 8} y="150" width="5" height="52" rx="1" />
            <rect x={x * 4 - 14} y="146" width="13" height="3" rx="1.5" />
            <rect x={x * 4 + 1} y="146" width="13" height="3" rx="1.5" />
          </g>
        </svg>
      </div>
      <Streak top={horizon} colour={glow} motionOn={motionOn} strength={0.9} at={`${x}%`} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(1,4,5,0.95) 0%, rgba(1,4,5,0.2) 40%, rgba(1,4,5,0) 60%)" }} />
      <Grain motionOn={motionOn} opacity={0.18} />
    </div>
  );
};

const StatusTag = ({ status, motionOn }: { status: TournamentStatus; motionOn: boolean }) => {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-2 uppercase" style={{ background: "rgba(0,0,0,0.7)", padding: "5px 10px", fontFamily: BODY, fontWeight: 500, fontSize: 11.5, letterSpacing: "0.22em", color: CREAM, boxShadow: `inset 0 0 0 1px rgba(${rgb(s.colour)},0.6)` }}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "live" && motionOn ? "ths-live-dot" : ""}`} style={{ background: s.colour, boxShadow: `0 0 8px ${s.colour}` }} />
      {s.label}
    </span>
  );
};

/** The credits strip under a poster: small numbers in a row. */
const Credits = ({ items }: { items: [string, ReactNode][] }) => (
  <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, background: "rgba(255,255,255,0.08)" }}>
    {items.map(([label, value]) => (
      <div key={label} className="min-w-0 px-2 py-2.5 text-center" style={{ background: "#020809" }}>
        <div className="ths-display ths-num truncate" style={{ fontSize: 22, lineHeight: 1, color: CREAM, letterSpacing: "0.03em" }}>
          {value}
        </div>
        <div className="mt-1 truncate uppercase" style={{ fontFamily: TITLE, fontSize: 9.5, letterSpacing: "0.2em", color: FAINT }}>
          {label}
        </div>
      </div>
    ))}
  </div>
);

const PosterCard = ({ t, i, props }: { t: SiteTournament; i: number; props: PageProps }) => {
  const { helpers, motionOn: mo } = props;
  const s = STATUS[t.status];
  return (
    <motion.button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="ths-hover group relative flex min-w-0 flex-col overflow-hidden text-left"
      style={{ background: "#020809", boxShadow: "0 0 0 1px rgba(255,255,255,0.09)" }}
      aria-label={joinParts([t.name, s.label, auctionWhen(helpers, t.auctionDate).toLowerCase(), placeOf(t)], ", ")}
      {...rise(mo, 0.15 + Math.min(i, 8) * 0.07, 26)}
    >
      <div className="relative h-[250px] w-full overflow-hidden sm:h-[280px]">
        <div className="ths-photo absolute inset-0">
          <PosterArt seed={i + 1} motionOn={false} />
        </div>
        <div aria-hidden className="ths-sweep pointer-events-none absolute inset-y-0 -left-1/4 w-[150%]" style={{ background: "linear-gradient(100deg, transparent 40%, rgba(255,230,190,0.18) 50%, transparent 60%)" }} />
        <div className="absolute left-3 top-3">
          <StatusTag status={t.status} motionOn={mo} />
        </div>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4 text-center">
          <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.34em", color: KICKER }}>
            {s.film}
          </div>
          <h3 className="ths-display ths-name mt-1.5 uppercase" style={{ fontSize: "clamp(32px, 3.2vw, 40px)", lineHeight: 0.92, letterSpacing: "0.03em", color: CREAM, textShadow: "0 4px 24px rgba(0,0,0,0.8)" }}>
            {t.name}
          </h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4 pb-4 pt-3">
        <div className="text-center uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.16em", color: MUTED, lineHeight: 1.6 }}>
          <span style={{ color: CREAM }}>{auctionWhen(helpers, t.auctionDate)}</span>
          {t.city && <> · {t.city}</>}
          <br />
          {production(t) && <span className="block truncate">{production(t)}</span>}
        </div>
        <Credits
          items={[
            ["Teams", t.noOfTeams],
            ["Budget", helpers.formatPts(t.totalBudget)],
            ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap items-center gap-1.5">
            {catsOf(t).map((c) => (
              <Rating key={c} cat={c} small />
            ))}
          </span>
          <span className="uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.1em", color: MUTED }}>
            <span className="ths-num" style={{ color: CREAM }}>{t.playerCount}</span> registered · <span className="ths-num" style={{ color: t.soldCount ? GOLD : CREAM }}>{t.soldCount}</span> sold
          </span>
        </div>
      </div>
    </motion.button>
  );
};

/** The live tournament: the feature presentation. */
const FeaturePresentation = ({ t, props }: { t: SiteTournament; props: PageProps }) => {
  const { helpers, motionOn: mo } = props;
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <motion.button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="ths-hover group relative grid w-full grid-cols-1 overflow-hidden text-left md:grid-cols-[minmax(0,46%)_minmax(0,1fr)]"
      style={{ background: "#020809", boxShadow: "0 0 0 1px rgba(255,190,120,0.25), 0 30px 90px -30px rgba(255,138,61,0.35)" }}
      aria-label={`Feature presentation: ${t.name}, auction live. Open the tournament`}
      {...rise(mo, 0.1, 30)}
    >
      <div className="relative h-[260px] overflow-hidden sm:h-[320px] md:h-auto md:min-h-[440px]">
        <PosterArt seed={0} motionOn={mo} tall live />
        {/* letterbox bars on the key art */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[9%] bg-black" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[9%] bg-black" />
        <div className="absolute left-4 top-[calc(9%+12px)]">
          <StatusTag status="live" motionOn={mo} />
        </div>
        <div className="absolute inset-x-0 bottom-[calc(9%+14px)] text-center">
          <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, color: "rgba(255,255,255,0.75)", ...tracked(0.5) }}>
            Now showing
          </div>
        </div>
      </div>
      <div className="relative flex min-w-0 flex-col justify-center gap-5 px-5 py-7 sm:px-8 md:py-10 md:pl-6 md:pr-10">
        <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.42em", color: KICKER }}>
          The feature presentation
        </div>
        <h2 className="ths-display ths-name uppercase" style={{ fontSize: "clamp(46px, 6.2vw, 92px)", lineHeight: 0.9, letterSpacing: "0.025em", color: CREAM, textShadow: "0 6px 40px rgba(0,0,0,0.6)" }}>
          {t.name}
        </h2>
        <div className="uppercase" style={{ fontFamily: BODY, fontSize: 14, letterSpacing: "0.16em", color: MUTED, lineHeight: 1.6 }}>
          <span style={{ color: CREAM }}>{auctionWhen(helpers, t.auctionDate)}</span>
          {joinParts([t.city, production(t)]) && <> · {joinParts([t.city, production(t)])}</>}
        </div>
        <div className="max-w-xl">
          <Credits
            items={[
              ["Teams", t.noOfTeams],
              ["Budget", helpers.formatPts(t.totalBudget)],
              ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
              ["Spent", helpers.formatPts(t.totalSpent)],
            ]}
          />
        </div>
        <div className="max-w-xl">
          <div className="flex items-baseline justify-between gap-3 uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.14em", color: MUTED }}>
            <span>
              <span className="ths-display ths-num" style={{ fontSize: 26, color: GOLD, letterSpacing: "0.03em" }}>{t.soldCount}</span> of <span className="ths-num" style={{ color: CREAM }}>{t.playerCount}</span> registered sold
            </span>
            <span className="flex flex-wrap justify-end gap-1.5">
              {catsOf(t).map((c) => (
                <Rating key={c} cat={c} small />
              ))}
            </span>
          </div>
          <div className="relative mt-2 h-[3px] w-full overflow-hidden bg-white/10">
            <motion.div className="h-full w-full origin-left" style={{ background: `linear-gradient(90deg, ${AMBER}, #fff6e6)`, boxShadow: "0 0 12px rgba(245,158,11,0.8)" }} initial={mo ? { scaleX: 0 } : false} animate={{ scaleX: share }} transition={{ delay: 0.6, duration: 1.2, ease: EASE }} />
          </div>
        </div>
        <span className="inline-flex h-12 w-fit items-center gap-3 px-6 uppercase" style={{ fontFamily: BODY, fontWeight: 500, fontSize: 14, letterSpacing: "0.22em", background: CREAM, color: INK, boxShadow: "0 0 32px rgba(255,170,90,0.35)" }}>
          Enter the premiere
          <svg aria-hidden width="20" height="10" viewBox="0 0 20 10">
            <path d="M14 1 L19 5 L14 9 M19 5 H1" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </span>
      </div>
    </motion.button>
  );
};

/** Page-top intertitle: a Cinzel kicker over a huge Bebas title. */
const PageTitle = ({ kicker, title, line, mo }: { kicker: string; title: string; line?: ReactNode; mo: boolean }) => (
  <div className="relative pb-8 pt-10 sm:pb-10 sm:pt-14">
    <motion.div {...rise(mo, 0.2, 8)} className="uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(11px, 1.2vw, 14px)", color: KICKER, letterSpacing: "0.48em" }}>
      {kicker}
    </motion.div>
    <motion.h1
      initial={mo ? { opacity: 0, scale: 1.18 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
      className="ths-display ths-name mt-2 uppercase"
      style={{ fontSize: "clamp(64px, 11vw, 150px)", lineHeight: 0.86, letterSpacing: "0.02em", color: CREAM, textShadow: "0 8px 60px rgba(0,0,0,0.6)", transformOrigin: "0% 60%" }}
    >
      {title}
    </motion.h1>
    {line && (
      <motion.div {...rise(mo, 0.45, 8)} className="mt-3 uppercase" style={{ fontFamily: BODY, fontSize: 14, letterSpacing: "0.18em", color: MUTED }}>
        {line}
      </motion.div>
    )}
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0">
      <Streak top={0} motionOn={mo} strength={0.6} at="18%" />
    </div>
  </div>
);

/* ── Pages ────────────────────────────────────────────────────────────── */

const Tournaments = (props: PageProps) => {
  const { data, motionOn: mo } = props;
  const live = data.tournaments.filter((t) => t.status === "live");
  const upcoming = data.tournaments.filter((t) => t.status === "upcoming");
  const done = data.tournaments.filter((t) => t.status === "completed");
  let n = 0;
  return (
    <Shell props={props} active="tournaments">
      <Wrap>
        <PageTitle mo={mo} kicker="CricBid Pictures presents" title="Now showing" line={`${data.tournaments.length} tournaments · ${live.length} live · ${upcoming.length} coming soon · ${done.length} completed`} />
        {live.length > 0 && (
          <div className="flex flex-col gap-6">
            {live.map((t) => (
              <FeaturePresentation key={t._id} t={t} props={props} />
            ))}
          </div>
        )}
        {upcoming.length > 0 && (
          <section className="mt-16">
            <SectionHead kicker="In auction soon" title="Coming soon" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((t) => (
                <PosterCard key={t._id} t={t} i={n++} props={props} />
              ))}
            </div>
          </section>
        )}
        {done.length > 0 && (
          <section className="mt-16">
            <SectionHead kicker="Auction complete" title="The final cut" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {done.map((t) => (
                <PosterCard key={t._id} t={t} i={n++} props={props} />
              ))}
            </div>
          </section>
        )}
      </Wrap>
    </Shell>
  );
};

/** One headline figure for the tournament and team title cards. */
const Figure = ({ label, value, unit, accent }: { label: string; value: ReactNode; unit?: string; accent?: boolean }) => (
  <div className="min-w-0 px-3 py-4 text-center sm:px-5" style={{ background: "rgba(2,8,9,0.82)" }}>
    <div className="uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.24em", color: FAINT, textWrap: "balance" }}>
      {label}
    </div>
    <div className="mt-1.5 flex items-baseline justify-center gap-1.5">
      <span className="ths-display ths-num truncate" style={{ fontSize: "clamp(34px, 4vw, 52px)", lineHeight: 1, color: accent ? GOLD : CREAM, letterSpacing: "0.02em" }}>
        {value}
      </span>
      {unit && (
        <span className="shrink-0" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 11, letterSpacing: "0.16em", color: accent ? GOLD : KICKER }}>
          {unit}
        </span>
      )}
    </div>
  </div>
);

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const t = data.tournament;
  const s = STATUS[t.status];
  const top = useMemo(() => data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5), [data.players]);
  const CUT = 0.9;
  const cats = catsOf(t);
  return (
    <Shell props={props} active="tournaments">
      <Wrap className="pt-4">
        <BackLink onClick={() => helpers.go.tournaments()}>All tournaments</BackLink>
      </Wrap>

      {/* The title card */}
      <section className="relative mt-3 overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <PosterArt seed={0} motionOn={mo} tall live />
        </div>
        <div aria-hidden className="absolute inset-x-0 top-0 h-10 bg-black sm:h-14" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-black sm:h-14" />
        <Wrap className="relative flex flex-col items-center py-20 text-center sm:py-28">
          <motion.div {...rise(mo, CUT + 0.15, 8)} className="flex flex-wrap items-center justify-center gap-3">
            <StatusTag status={t.status} motionOn={mo} />
            <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.4em", color: KICKER }}>
              {s.film}
            </span>
          </motion.div>
          <motion.div {...rise(mo, CUT + 0.1, 6)} className="mt-6 uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(11px, 1.3vw, 15px)", color: "rgba(255,255,255,0.78)", ...tracked(0.42) }}>
            {joinParts(["CricBid Pictures presents", production(t)], " ")}
          </motion.div>
          <div className={mo ? "ths-pushin" : ""}>
            <motion.h1
              initial={mo ? { opacity: 0, scale: 1.4 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: CUT, duration: 0.4, ease: EASE }}
              className="ths-display ths-name mt-3 uppercase"
              style={{ fontSize: "clamp(58px, 10.5vw, 170px)", lineHeight: 0.86, letterSpacing: "0.025em", color: CREAM, textShadow: "0 8px 60px rgba(0,0,0,0.65)" }}
            >
              {t.name}
            </motion.h1>
          </div>
          <div className="relative my-7 h-px w-[min(640px,80%)]" style={{ background: "linear-gradient(90deg, transparent, rgba(255,190,120,0.85), #fff6e6, rgba(255,190,120,0.85), transparent)", boxShadow: "0 0 24px rgba(255,160,80,0.6)" }} />
          <motion.div {...rise(mo, CUT + 0.3, 8)} className="uppercase" style={{ fontFamily: BODY, fontSize: "clamp(13px, 1.4vw, 16px)", letterSpacing: "0.18em", color: MUTED, lineHeight: 1.7 }}>
            {helpers.formatDate(t.auctionDate) === "Date TBA" ? (
              <>Auction date <span style={{ color: CREAM }}>TBA</span></>
            ) : (
              <>
                In auction <span style={{ color: CREAM }}>{helpers.formatDate(t.auctionDate)}</span>
              </>
            )}
            {placeOf(t) && (
              <>
                <br className="sm:hidden" />
                <span className="hidden sm:inline"> · </span>
                {placeOf(t)}
              </>
            )}
          </motion.div>
          <motion.div {...rise(mo, CUT + 0.45, 10)} className="mt-8 flex flex-wrap justify-center gap-3">
            <GhostButton primary onClick={() => helpers.go.players()}>
              Meet the cast
            </GhostButton>
            <GhostButton onClick={() => helpers.go.teams()}>The teams</GhostButton>
          </motion.div>
        </Wrap>
        {/* Intertitle, then the cut */}
        {mo && (
          <>
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" style={{ background: INK }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: CUT, duration: 0.05 }}>
              <motion.div className="px-6 text-center uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(22px, 3.4vw, 44px)", color: "#efe6d6", ...tracked(0.38) }} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1.02 }} transition={{ delay: 0.1, duration: 0.75, ease: "easeOut" }}>
                This season…
              </motion.div>
            </motion.div>
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-20" style={{ background: "radial-gradient(80% 80% at 50% 50%, #fff8ec, rgba(255,200,140,0.6) 60%, rgba(255,160,90,0.3))" }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0] }} transition={{ delay: CUT, duration: 0.45, times: [0, 0.12, 1] }} />
          </>
        )}
      </section>

      <Wrap>
        {/* The numbers */}
        <motion.div {...rise(mo, CUT + 0.5)} className="relative z-10 -mt-px grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-5" style={{ background: "rgba(255,255,255,0.08)", boxShadow: "0 0 0 1px rgba(255,255,255,0.08)" }}>
          <Figure label="Teams" value={t.noOfTeams} />
          <Figure label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="PTS" />
          <Figure label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
          <Figure label="Sold / registered" value={`${t.soldCount} / ${t.playerCount}`} />
          <div className="col-span-2 sm:col-span-2 lg:col-span-1">
            <Figure label="Total spent" value={helpers.formatPts(t.totalSpent)} unit="PTS" accent />
          </div>
        </motion.div>

        {/* Categories */}
        {cats.length > 0 && (
        <section className="mt-16">
          <SectionHead kicker="The rating system" title="Categories & base prices" />
          <div className={`grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 ${cats.length >= 4 ? "sm:grid-cols-4" : cats.length === 3 ? "sm:grid-cols-3" : ""}`}>
            {cats.map((c, i) => (
              <motion.div key={c} {...rise(mo, 0.2 + i * 0.06)} className="relative flex items-center gap-4 overflow-hidden px-4 py-4" style={{ background: "rgba(2,8,9,0.82)", boxShadow: "inset 0 0 0 1px rgba(255,236,210,0.16)" }}>
                <span className="ths-display flex h-14 min-w-14 max-w-[55%] shrink-0 items-center justify-center truncate border-2 px-2" style={{ borderColor: "rgba(255,236,210,0.7)", fontSize: 30, lineHeight: 1, color: CREAM, letterSpacing: "0.04em" }}>
                  {c}
                </span>
                <span className="min-w-0">
                  <span className="block uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.28em", color: FAINT }}>
                    Base price
                  </span>
                  <span className="ths-display ths-num block truncate" style={{ fontSize: 30, lineHeight: 1.05, color: GOLD }}>
                    {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                    <span className="ml-1" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.14em" }}>
                      PTS
                    </span>
                  </span>
                </span>
              </motion.div>
            ))}
          </div>
        </section>
        )}

        {/* Top billing */}
        <section className="mt-16">
          <SectionHead
            kicker="Top billing"
            title="The biggest signings"
            aside={
              <button type="button" onClick={() => helpers.go.players()} className="ths-link inline-flex h-10 items-center uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.22em", color: MUTED }}>
                The full cast →
              </button>
            }
          />
          {top.length ? <CastGrid players={top} props={props} ranked /> : <EndCard title="Coming soon" line="No one has been signed yet" />}
        </section>

        {/* The studios */}
        <section className="mt-16">
          <SectionHead
            kicker="Produced by"
            title="The teams"
            aside={
              <button type="button" onClick={() => helpers.go.teams()} className="ths-link inline-flex h-10 items-center uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.22em", color: MUTED }}>
                All teams →
              </button>
            }
          />
          <div className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-4" style={{ background: "rgba(255,255,255,0.07)", boxShadow: "0 0 0 1px rgba(255,255,255,0.07)" }}>
            {data.teams.map((team) => {
              const c = helpers.teamColour(team);
              return (
                <button key={team._id} type="button" onClick={() => helpers.go.team(team._id)} className="ths-btn ths-inset-focus group relative flex min-w-0 items-center gap-3 overflow-hidden px-4 py-4 text-left hover:bg-white/[0.05]" style={{ background: "rgba(2,8,9,0.86)" }}>
                  <span aria-hidden className="absolute inset-y-0 left-0 w-[2px]" style={{ background: c, boxShadow: `0 0 12px ${c}` }} />
                  <TeamBadge team={team} helpers={helpers} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="ths-display block truncate uppercase" style={{ fontSize: 24, lineHeight: 1.05, letterSpacing: "0.04em", color: CREAM }}>
                      {team.name}
                    </span>
                    <span className="block truncate uppercase" style={{ fontFamily: BODY, fontSize: 12, letterSpacing: "0.12em", color: MUTED }}>
                      <span className="ths-num" style={{ color: CREAM }}>{helpers.formatPts(team.remainingBudget)}</span> Pts left · {team.players.length}/{team.maxPlayersPerTeam}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </Wrap>
    </Shell>
  );
};

/** Search field styled as an underlined title-card line. */
const SearchField = ({ id, label, value, onChange, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div className="min-w-0 flex-1">
    <label htmlFor={id} className="block uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.34em", color: KICKER }}>
      {label}
    </label>
    <div className="relative mt-1">
      <svg aria-hidden className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2" width="18" height="18" viewBox="0 0 18 18" style={{ color: FAINT }}>
        <circle cx="7.5" cy="7.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M12 12 L16.5 16.5" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="h-12 w-full border-0 border-b bg-transparent pl-8 pr-2 uppercase outline-none focus:border-[var(--ths-amber)]"
        style={{ borderColor: "rgba(255,236,210,0.3)", fontFamily: BODY, fontSize: 16, letterSpacing: "0.12em", color: CREAM }}
      />
    </div>
  </div>
);

const Chip = ({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    aria-label={label}
    className={`ths-btn inline-flex h-10 min-w-10 items-center justify-center gap-2 px-3.5 uppercase ${on ? "" : "hover:bg-white/10"}`}
    style={{
      fontFamily: BODY,
      fontWeight: on ? 500 : 400,
      fontSize: 13,
      letterSpacing: "0.16em",
      background: on ? CREAM : "rgba(0,0,0,0.45)",
      color: on ? INK : CREAM,
      boxShadow: on ? "0 0 22px rgba(255,170,90,0.3)" : "inset 0 0 0 1px rgba(255,236,210,0.22)",
    }}
  >
    {children}
  </button>
);

const STATES: StateFilter[] = ["all", "sold", "unsold", "remaining"];
const STATE_FILM: Record<StateFilter, string> = { all: "All", sold: "Sold", unsold: "Unsold", remaining: "Yet to bid" };

const Players = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const f = usePlayerFilters(data.players);
  const cats = catsOf(data.tournament);
  const prices = cats.map((c) => data.tournament.categoryBasePrices[c]).filter((n): n is number => typeof n === "number" && n > 0);
  const floor = prices.length ? Math.min(...prices) : 0;
  return (
    <Shell props={props} active="players">
      <Wrap>
        <PageTitle mo={mo} kicker={data.tournament.name} title="The cast" line={joinParts([`${data.players.length} players`, `${data.players.filter((p) => p.state === "sold").length} signed`, floor > 0 && `base prices from ${pts(helpers, floor)}`])} />

        <motion.div {...rise(mo, 0.4)} className="flex flex-col gap-5 p-4 sm:p-5" style={{ background: "rgba(1,6,8,0.72)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07)" }}>
          <SearchField id="ths-player-search" label="Search the cast" value={f.query} onChange={f.setQuery} placeholder="Name, skill, city, team or no." />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div role="group" aria-label="State" className="flex flex-wrap gap-2">
              {STATES.map((s) => (
                <Chip key={s} on={f.state === s} onClick={() => f.setState(s)}>
                  {STATE_FILM[s]}
                  <span className="ths-display ths-num" style={{ fontSize: 17, lineHeight: 1, letterSpacing: "0.04em", opacity: 0.85 }}>
                    {f.counts[s]}
                  </span>
                </Chip>
              ))}
            </div>
            {cats.length > 0 && (
            <div role="group" aria-label="Category" className="flex flex-wrap items-center gap-2">
              <span className="mr-1 uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.3em", color: FAINT }}>
                Rated
              </span>
              <Chip on={f.category === "all"} onClick={() => f.setCategory("all")} label="All categories">
                All
              </Chip>
              {cats.map((c) => (
                <Chip key={c} on={f.category === c} onClick={() => f.setCategory(c)} label={`Category ${c}`}>
                  {c}
                </Chip>
              ))}
            </div>
            )}
          </div>
        </motion.div>

        <div className="mt-4 mb-5 uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.2em", color: FAINT }} aria-live="polite">
          Showing <span className="ths-num" style={{ color: CREAM }}>{f.filtered.length}</span> of {data.players.length}
        </div>

        {f.filtered.length ? (
          <CastGrid players={f.filtered} props={props} />
        ) : (
          <EndCard
            title="To be continued"
            line="No players match this cut. Try another search or category."
            action={
              <GhostButton
                onClick={() => {
                  f.setQuery("");
                  f.setCategory("all");
                  f.setState("all");
                }}
              >
                Clear filters
              </GhostButton>
            }
          />
        )}
      </Wrap>
    </Shell>
  );
};

/** A team as a widescreen billing card. */
const StudioCard = ({ t, i, props }: { t: SiteTeam; i: number; props: PageProps }) => {
  const { helpers, motionOn: mo } = props;
  const c = helpers.teamColour(t);
  const fill = squadFill(t);
  return (
    <motion.button
      type="button"
      onClick={() => helpers.go.team(t._id)}
      className="ths-hover group relative flex min-w-0 flex-col overflow-hidden text-left"
      style={{ background: "#020809", boxShadow: "0 0 0 1px rgba(255,255,255,0.09)" }}
      aria-label={`${t.name}, ${t.owner.name ? `owner ${t.owner.name}` : "owner TBA"}, ${pts(helpers, t.remainingBudget)} left`}
      {...rise(mo, 0.15 + Math.min(i, 10) * 0.06, 22)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="ths-photo absolute inset-0" style={{ background: `radial-gradient(60% 120% at 8% 30%, rgba(${rgb(c)},0.32), transparent 70%)` }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(50% 90% at 100% 0%, rgba(20,120,128,0.18), transparent 70%)" }} />
        <div className="ths-sweep absolute inset-y-0 -left-1/4 w-[150%]" style={{ background: "linear-gradient(100deg, transparent 40%, rgba(255,230,190,0.14) 50%, transparent 60%)" }} />
      </div>
      <div aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${c}, transparent 80%)`, boxShadow: `0 0 16px rgba(${rgb(c)},0.6)` }} />
      <div className="relative flex min-w-0 items-center gap-4 px-4 pb-4 pt-5 sm:px-6">
        <TeamBadge team={t} helpers={helpers} size={64} />
        <div className="min-w-0 flex-1">
          <div className="ths-display truncate uppercase" style={{ fontSize: "clamp(28px, 3vw, 38px)", lineHeight: 1, letterSpacing: "0.035em", color: CREAM }}>
            {t.name}
          </div>
          <div className="mt-1 truncate uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.14em", color: MUTED }}>
            {t.owner.name ? (
              <>
                <span style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.26em", color: FAINT }}>Produced by</span> {t.owner.name}
              </>
            ) : (
              <span style={{ fontFamily: TITLE, fontSize: 10.5, letterSpacing: "0.26em", color: FAINT }}>Owner TBA</span>
            )}
          </div>
        </div>
      </div>
      <div className="relative grid grid-cols-3 gap-px border-t border-white/[0.07]" style={{ background: "rgba(255,255,255,0.07)" }}>
        {(
          [
            ["Purse left", helpers.formatPts(t.remainingBudget), GOLD],
            ["Spent", helpers.formatPts(t.totalSpent), CREAM],
            ["Squad", `${t.players.length}/${t.maxPlayersPerTeam}`, CREAM],
          ] as const
        ).map(([label, value, colour]) => (
          <div key={label} className="min-w-0 px-3 py-3 text-center" style={{ background: "#020809" }}>
            <div className="ths-display ths-num truncate" style={{ fontSize: 26, lineHeight: 1, color: colour, letterSpacing: "0.02em" }}>
              {value}
            </div>
            <div className="mt-1 truncate uppercase" style={{ fontFamily: TITLE, fontSize: 9.5, letterSpacing: "0.22em", color: FAINT }}>
              {label}
            </div>
          </div>
        ))}
      </div>
      <div className="relative px-4 pb-4 pt-3 sm:px-6">
        <div className="h-[3px] w-full overflow-hidden bg-white/10" role="presentation">
          <motion.div className="h-full w-full origin-left" style={{ background: `linear-gradient(90deg, ${c}, ${lift(c, 0.4)})`, boxShadow: `0 0 10px rgba(${rgb(c)},0.7)` }} initial={mo ? { scaleX: 0 } : false} animate={{ scaleX: fill }} transition={{ delay: 0.5 + Math.min(i, 10) * 0.05, duration: 1, ease: EASE }} />
        </div>
        <div className="mt-3 flex min-w-0 items-center justify-between gap-3">
          {t.topBuy ? (
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full" style={{ boxShadow: `0 0 0 1.5px ${lift(c, 0.3)}` }}>
                <PlayerPhoto player={t.topBuy} src={helpers.photoUrl(t.topBuy)} masked={false} initialsClassName="ths-display !font-normal text-[15px] !opacity-70 text-[#fbf4e8]" />
              </span>
              <span className="min-w-0">
                <span className="block uppercase" style={{ fontFamily: TITLE, fontSize: 9.5, letterSpacing: "0.26em", color: FAINT }}>
                  Top billing
                </span>
                <span className="block truncate uppercase" style={{ fontFamily: BODY, fontSize: 13, letterSpacing: "0.06em", color: CREAM }}>
                  {t.topBuy.name}
                </span>
              </span>
            </span>
          ) : (
            <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 11, letterSpacing: "0.26em", color: FAINT }}>
              Casting now
            </span>
          )}
          {t.topBuy && (
            <span className="ths-display ths-num shrink-0" style={{ fontSize: 22, color: GOLD }}>
              {helpers.formatPts(t.topBuy.amtSold ?? 0)}
              <span className="ml-1" style={{ fontFamily: TITLE, fontSize: 10, letterSpacing: "0.14em" }}>
                PTS
              </span>
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const s = useTeamSearch(data.teams);
  const left = data.teams.reduce((n, t) => n + t.remainingBudget, 0);
  return (
    <Shell props={props} active="teams">
      <Wrap>
        <PageTitle mo={mo} kicker={data.tournament.name} title="The teams" line={`${data.teams.length} teams · ${pts(helpers, left)} still in the purses`} />
        <motion.div {...rise(mo, 0.4)} className="p-4 sm:p-5" style={{ background: "rgba(1,6,8,0.72)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07)" }}>
          <SearchField id="ths-team-search" label="Search the teams" value={s.query} onChange={s.setQuery} placeholder="Team, owner or player" />
        </motion.div>
        <div className="mt-8">
          {s.filtered.length ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {s.filtered.map((t, i) => (
                <StudioCard key={t._id} t={t} i={i} props={props} />
              ))}
            </div>
          ) : (
            <EndCard title="To be continued" line="No team, owner or player matches that search." action={<GhostButton onClick={() => s.setQuery("")}>Clear search</GhostButton>} />
          )}
        </div>
      </Wrap>
    </Shell>
  );
};

const Team = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams" colour={c}>
      <Wrap className="pt-4">
        <BackLink onClick={() => helpers.go.teams()}>Back to teams</BackLink>
      </Wrap>

      {/* The team's title card */}
      <section className="relative mt-3 overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0" style={{ background: "radial-gradient(110% 90% at 50% 50%, #08232a 0%, #031014 55%, #010405 100%)" }} />
          <div className={`absolute inset-0 ${mo ? "ths-breathe" : ""}`} style={{ background: `radial-gradient(45% 70% at 50% 55%, rgba(${rgb(c)},0.36), transparent 72%)` }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(70% 50% at 50% 40%, rgba(255,140,60,0.14), transparent 70%)" }} />
          <Streak top="58%" colour={lift(c, 0.3)} motionOn={mo} strength={0.75} />
          <Grain motionOn={mo} opacity={0.18} />
        </div>
        <div aria-hidden className="absolute inset-x-0 top-0 h-10 bg-black sm:h-14" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-black sm:h-14" />
        <Wrap className="relative flex flex-col items-center py-20 text-center sm:py-24">
          <motion.div initial={mo ? { opacity: 0, scale: 0.6 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.6, ease: EASE }}>
            <TeamBadge team={t} helpers={helpers} size={96} />
          </motion.div>
          <motion.div {...rise(mo, 0.55, 6)} className="mt-6 uppercase" style={{ fontFamily: TITLE, fontSize: "clamp(11px, 1.3vw, 14px)", color: "rgba(255,255,255,0.75)", ...tracked(0.42) }}>
            {data.tournament.name} presents
          </motion.div>
          <motion.h1
            initial={mo ? { opacity: 0, scale: 1.35 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, duration: 0.4, ease: EASE }}
            className="ths-display ths-name mt-3 uppercase"
            style={{ fontSize: "clamp(56px, 10vw, 150px)", lineHeight: 0.88, letterSpacing: "0.03em", color: "#fff", textShadow: `0 0 50px rgba(${rgb(c)},0.55), 0 8px 40px rgba(0,0,0,0.6)` }}
          >
            {t.name}
          </motion.h1>
          <div className="mt-5 h-[3px] w-[min(520px,70%)]" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
          <motion.div {...rise(mo, 0.8, 8)} className="mt-6 flex flex-col items-center gap-2">
            <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 12, letterSpacing: "0.4em", color: FAINT }}>
              {t.owner.name ? "Produced by" : "Owner"}
            </span>
            <span className="ths-display ths-name max-w-full uppercase" style={{ fontSize: "clamp(28px, 3.4vw, 40px)", lineHeight: 1, letterSpacing: "0.05em", color: t.owner.name ? CREAM : MUTED }}>
              {t.owner.name || "TBA"}
            </span>
            {(t.owner.mobile || t.owner.email) && (
              <span className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-1" style={{ fontFamily: BODY, fontSize: 14, letterSpacing: "0.1em", color: MUTED }}>
                {t.owner.mobile && <span className="ths-num">{t.owner.mobile}</span>}
                {t.owner.mobile && t.owner.email && <span aria-hidden className="hidden sm:inline">·</span>}
                {t.owner.email && <span className="min-w-0 break-all">{t.owner.email}</span>}
              </span>
            )}
          </motion.div>
        </Wrap>
      </section>

      <Wrap>
        <motion.div {...rise(mo, 0.9)} className="relative z-10 -mt-px" style={{ boxShadow: "0 0 0 1px rgba(255,255,255,0.08)" }}>
          <div className="grid grid-cols-2 gap-px md:grid-cols-4" style={{ background: "rgba(255,255,255,0.08)" }}>
            <Figure label="Spent" value={helpers.formatPts(t.totalSpent)} unit="PTS" />
            <Figure label="Purse left" value={helpers.formatPts(t.remainingBudget)} unit="PTS" accent />
            <Figure label="Squad" value={`${t.players.length} / ${t.maxPlayersPerTeam}`} />
            <Figure label="Slots open" value={open} />
          </div>
          <div className="h-[3px] w-full overflow-hidden bg-white/10">
            <motion.div className="h-full w-full origin-left" style={{ background: `linear-gradient(90deg, ${c}, ${lift(c, 0.45)})`, boxShadow: `0 0 12px rgba(${rgb(c)},0.8)` }} initial={mo ? { scaleX: 0 } : false} animate={{ scaleX: squadFill(t) }} transition={{ delay: 1.1, duration: 1.2, ease: EASE }} />
          </div>
        </motion.div>

        <section className="mt-16">
          <SectionHead
            kicker="Starring"
            title="The squad"
            aside={
              <span className="uppercase" style={{ fontFamily: BODY, fontSize: 12.5, letterSpacing: "0.2em", color: FAINT }}>
                {t.players.length} signed · by price
              </span>
            }
          />
          {t.players.length ? (
            <CastGrid players={t.players} props={props} />
          ) : (
            <EndCard title="To be continued" line="No one has signed for this team yet." action={<GhostButton onClick={() => helpers.go.players()}>See the cast</GhostButton>} />
          )}
        </section>
      </Wrap>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;

/** Shared with register.tsx (used only inside its components, so the import cycle is safe). */
export { AMBER, GOLD, CREAM, INK, DISPLAY, TITLE, BODY, EASE, MUTED, FAINT, KICKER, tracked, rise, auctionWhen, Shell, Wrap, BackLink, GhostButton, Streak };
