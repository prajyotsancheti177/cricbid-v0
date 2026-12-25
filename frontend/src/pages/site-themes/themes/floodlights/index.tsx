import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type {
  PageProps,
  SiteHelpers,
  SitePlayer,
  SiteTeam,
  SiteThemeModule,
  SiteTournament,
} from "../../contract";
import {
  STATE_LABEL,
  joinParts,
  placeOf,
  squadFill,
  usePlayerFilters,
  useTeamSearch,
} from "../../kit";
import { DotMatrix } from "./led";
import Register from "./register";
import "./floodlights.css";

/**
 * FLOODLIGHTS — the public pages of a night match under the lights.
 *
 * The same world as the Floodlights auction room: a near-black stadium sky
 * with floodlight pylons fanning beams down through haze, steel-housed LED
 * scoreboards as the main surfaces, dot-matrix numbers, and a perimeter LED
 * ribbon running the auction's news under the header. Team colours light the
 * boards. Cards "power on" (strike, brown-out, steady) as they enter.
 */

const ICE = "#7dd3fc";
const AMBER = "#fbbf24";
const GREY = "#94a3b8";
/** A purse spent past its budget (real auctions do not enforce it). */
const OVER = "#fca5a5";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ── Small utilities ───────────────────────────────────────────────────── */

const rgbArr = (hex: string) =>
  rgb(hex)
    .split(",")
    .map((n) => Number(n.trim()));
const lum = (hex: string) => {
  const [r, g, b] = rgbArr(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const mixWhite = (hex: string, t: number) => {
  const [r, g, b] = rgbArr(hex);
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};
/** A team colour bright enough to read as lit LEDs on black. */
const lit = (hex: string) => mixWhite(hex, lum(hex) < 0.35 ? 0.5 : 0.18);
/** Text colour on a team-coloured band. */
const ink = (hex: string) => (lum(hex) > 0.62 ? "#04070c" : "#ffffff");
const cls = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ");
const pad2 = (n: number) => String(n).padStart(2, "0");
/** "Icon" or "Cat A"; "" when the player or tournament has no category. */
const catLabel = (c: string | undefined) =>
  !c ? "" : c === "Icon" ? "Icon" : `Cat ${c}`;
/** Only the first cards of a long grid stagger in; the rest appear at once. */
const STAGGER_CAP = 24;

const useFonts = () => {
  useGoogleFonts(["Saira+Condensed:wght@500;600;700;800;900"]);
  useGoogleFonts(["Doto:wght@700;900"]);
};

/* ── Choreography ──────────────────────────────────────────────────────── */

const pageV: Variants = {
  off: {},
  on: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
};
const gridV: Variants = {
  off: {},
  on: { transition: { staggerChildren: 0.045 } },
};
/** A board "powering on": blank, strike, brown-out, steady. */
const powerV: Variants = {
  off: { opacity: 0, y: 10 },
  on: {
    opacity: [0, 1, 0.25, 1],
    y: 0,
    transition: {
      duration: 0.5,
      times: [0, 0.22, 0.48, 1],
      y: { duration: 0.35, ease: "easeOut" },
    },
  },
};

export const Power = ({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) => (
  <motion.div variants={powerV} className={className} style={style}>
    {children}
  </motion.div>
);

/** One sweep of the scan line across a board as it powers on. */
export const Scan = ({ on }: { on: boolean }) =>
  on ? (
    <motion.div
      className="sfl-scan"
      aria-hidden
      initial={{ y: "-100%", opacity: 0 }}
      animate={{ y: "520%", opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.1, ease: [0.4, 0, 0.6, 1], delay: 0.15 }}
    />
  ) : null;

/* ── Sky ───────────────────────────────────────────────────────────────── */

const PYLONS = [
  { left: "6%", top: 76, rot: -30, tilt: -12, s: 1, d: 0, mast: true },
  { left: "24%", top: 30, rot: -14, tilt: -6, s: 0.72, d: 2.6, mast: false },
  { left: "76%", top: 30, rot: 14, tilt: 6, s: 0.72, d: 1.3, mast: false },
  { left: "94%", top: 76, rot: 30, tilt: 12, s: 1, d: 3.9, mast: true },
];

const Mast = ({ left }: { left: string }) => {
  let d = "M46 0L30 1000M74 0L90 1000";
  let side = 0;
  for (let y = 0; y < 1000; y += 40) {
    const t = y / 1000;
    const t2 = Math.min(1, (y + 40) / 1000);
    const a = side ? 74 + 16 * t : 46 - 16 * t;
    const b = side ? 46 - 16 * t2 : 74 + 16 * t2;
    d += `M${a} ${y}L${b} ${y + 40}`;
    side = 1 - side;
  }
  return (
    <svg
      className="sfl-mast"
      style={{ left: `calc(${left} - 60px)`, top: 110 }}
      viewBox="0 0 120 1000"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d={d}
        stroke="#141c2b"
        strokeWidth="2.4"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

const Sky = () => (
  <div className="sfl-sky" aria-hidden>
    <div className="sfl-stars" />
    <div className="sfl-haze" />
    {PYLONS.filter((p) => p.mast).map((p) => (
      <Mast key={p.left} left={p.left} />
    ))}
    {PYLONS.map((p) => (
      <div
        key={p.left}
        className="sfl-pylon"
        style={{ left: p.left, top: p.top }}
      >
        <div style={{ transform: `scale(${p.s})`, transformOrigin: "0 0" }}>
          <div
            className="sfl-beam"
            style={
              { "--rot": `${p.rot}deg`, animationDelay: `-${p.d}s` } as Vars
            }
          />
          <div className="sfl-halo" />
          <div
            className="sfl-head"
            style={{ transform: `rotate(${p.tilt}deg)` }}
          />
        </div>
      </div>
    ))}
  </div>
);

/* ── Header + perimeter ribbon ─────────────────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

const ribbonItems = ({ data, helpers }: PageProps) => {
  const t = data.tournament;
  const f = helpers.formatPts;
  const top = [...data.players]
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 5);
  return [
    { t: t.name, c: "#f3fbff" },
    { t: `${t.soldCount} of ${t.playerCount} players sold`, c: ICE },
    ...top.map((p) => ({
      t: `${p.name} to ${p.teamName} ${f(p.amtSold ?? 0)} Pts`,
      c: lit(helpers.teamColour(p.teamName)),
    })),
    { t: `${f(t.totalSpent)} Pts spent so far`, c: AMBER },
    ...data.teams.map((tm) => ({
      t: `${tm.name} ${f(tm.remainingBudget)} Pts left`,
      c: lit(helpers.teamColour(tm)),
    })),
  ];
};

const Ribbon = (props: PageProps) => {
  const items = ribbonItems(props);
  const live = props.data.tournaments.some((t) => t.status === "live");
  return (
    <div
      className="sfl-ribbon sfl-mesh"
      style={{ "--dur": `${Math.max(40, items.length * 5)}s` } as Vars}
    >
      <div
        className="sfl-ribbon-fixed"
        style={live ? undefined : { background: "#0c1a2a" }}
      >
        {live ? (
          <span className="sfl-live">
            <i />
            Live
          </span>
        ) : (
          "Results"
        )}
      </div>
      <div className="sfl-ribbon-win">
        <div className="sfl-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex" aria-hidden={k === 1 || undefined}>
              {items.map((it, i) => (
                <span key={i} className="sfl-tick" style={{ color: it.c }}>
                  {it.t}
                  <i className="sep" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Header = ({ props, active }: { props: PageProps; active: NavKey }) => {
  const { helpers } = props;
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <header className="sfl-header">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:h-[64px] sm:flex-nowrap sm:px-6 sm:py-0">
        <button
          type="button"
          onClick={() => helpers.go.tournaments()}
          aria-label="CricBid, all tournaments"
          className="flex h-11 items-center gap-3 rounded-[3px] px-1"
        >
          <DotMatrix
            text="CRICBID"
            color="#f3fbff"
            glow={ICE}
            dense={false}
            style={{ height: 20, width: "auto" }}
          />
          <span
            className="sfl-label hidden md:inline"
            style={{ color: "rgba(186,230,253,0.62)" }}
          >
            Under the lights
          </span>
        </button>
        <nav
          aria-label="Main"
          className="grid w-full grid-cols-3 gap-1 sm:ml-auto sm:flex sm:w-auto"
        >
          {nav.map(([k, label, go]) => (
            <button
              key={k}
              type="button"
              onClick={() => go()}
              aria-current={active === k ? "page" : undefined}
              className={cls(
                "sfl-nav-btn justify-center",
                active === k && "is-on",
              )}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
      <Ribbon {...props} />
    </header>
  );
};

export const Shell = ({
  props,
  active,
  children,
}: {
  props: PageProps;
  active: NavKey;
  children: ReactNode;
}) => {
  useFonts();
  return (
    <div className={cls("sfl", props.motionOn && "sfl-motion")}>
      <Sky />
      <Header props={props} active={active} />
      <motion.main
        className="relative z-10 mx-auto max-w-[1240px] px-4 pt-6 sm:px-6 sm:pt-10"
        variants={pageV}
        initial={props.motionOn ? "off" : false}
        animate="on"
      >
        {children}
      </motion.main>
      <div className="sfl-grass relative z-10" aria-hidden />
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Shared pieces ─────────────────────────────────────────────────────── */

const PageHead = ({
  kicker,
  title,
  count,
  countLabel,
}: {
  kicker: string;
  title: string;
  count?: number;
  countLabel?: string;
}) => (
  <Power className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <div className="sfl-kicker">{kicker}</div>
      <h1
        className="sfl-title mt-3"
        style={{ fontSize: "clamp(44px, 9vw, 104px)" }}
      >
        {title}
      </h1>
    </div>
    {count !== undefined && (
      <div className="sfl-frame shrink-0">
        <div className="sfl-screen sfl-mesh flex items-center gap-4 px-4 py-3">
          <DotMatrix
            text={pad2(count)}
            color="#f3fbff"
            glow={ICE}
            style={{ height: 40, width: "auto" }}
          />
          <span className="sfl-label leading-tight">{countLabel}</span>
        </div>
      </div>
    )}
  </Power>
);

const SectionHead = ({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <h2
      className="sfl-name text-[26px] sm:text-[32px]"
      style={{ textShadow: "0 0 0.3em rgba(125,211,252,0.35)" }}
    >
      {title}
    </h2>
    {right}
  </div>
);

const Photo = ({
  p,
  helpers,
  className,
  initialsClassName = "text-5xl",
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  className?: string;
  initialsClassName?: string;
}) => (
  <div className={cls("sfl-photo", className)}>
    <div
      className="h-full w-full"
      style={
        p.state === "unsold"
          ? { filter: "grayscale(1) brightness(0.72)" }
          : undefined
      }
    >
      <PlayerPhoto
        player={p}
        src={helpers.photoUrl(p)}
        masked={false}
        initialsClassName={cls("sfl-initials", initialsClassName)}
      />
    </div>
    <div className="sfl-photo-tint" />
  </div>
);

const Badge = ({
  team,
  helpers,
  size = 48,
}: {
  team: SiteTeam;
  helpers: SiteHelpers;
  size?: number;
}) => {
  const c = helpers.teamColour(team);
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        letterSpacing: "0.04em",
        color: ink(c),
        background: `radial-gradient(circle at 35% 28%, ${mixWhite(c, 0.35)}, ${c} 55%, rgba(${rgb(c)},0.85))`,
        boxShadow: `0 0 0 2px #04060a, 0 0 0 4px rgba(${rgb(c)},0.55), 0 0 ${size * 0.5}px rgba(${rgb(c)},0.45)`,
      }}
      aria-hidden
    >
      {team.short}
    </span>
  );
};

const StatusTag = ({ status }: { status: SiteTournament["status"] }) =>
  status === "live" ? (
    <span className="sfl-live sfl-label" style={{ color: "#fecdd3" }}>
      <i />
      Auction live
    </span>
  ) : status === "upcoming" ? (
    <span className="sfl-chip">Upcoming</span>
  ) : (
    <span
      className="sfl-chip"
      style={{
        color: "#cbd5e1",
        boxShadow: "inset 0 0 0 1px rgba(148,163,184,0.45)",
      }}
    >
      Completed
    </span>
  );

export const Segs = ({
  n,
  share,
  colour,
}: {
  n: number;
  share: number;
  colour?: string;
}) => {
  const on = Math.max(0, Math.min(n, Math.round(share * n)));
  return (
    <div
      className="sfl-segs"
      style={{
        gridTemplateColumns: `repeat(${n}, 1fr)`,
        ...(colour ? ({ "--tc": colour, "--tcr": rgb(colour) } as Vars) : {}),
      }}
      aria-hidden
    >
      {Array.from({ length: n }).map((_, i) => (
        <i key={i} className={i < on ? "on" : undefined} />
      ))}
    </div>
  );
};

/** A board stat: label over a dot-matrix value. */
const LedStat = ({
  label,
  value,
  height = 34,
  color = "#f3fbff",
  glow = ICE,
  sub,
}: {
  label: string;
  value: string;
  height?: number;
  color?: string;
  glow?: string;
  sub?: string;
}) => (
  <div className="sfl-panel sfl-stat">
    <span className="sfl-label">{label}</span>
    <div className="sfl-mesh">
      <DotMatrix
        text={value}
        color={color}
        glow={glow}
        dense={false}
        style={{ height, width: "auto", maxWidth: "100%" }}
      />
    </div>
    {sub && (
      <span
        className="sfl-label"
        style={{ color: "rgba(186,230,253,0.62)", letterSpacing: "0.14em" }}
      >
        {sub}
      </span>
    )}
  </div>
);

export const Empty = ({
  word,
  line,
  action,
}: {
  word: string;
  line: string;
  action?: ReactNode;
}) => (
  <div className="sfl-frame mx-auto mt-6 max-w-[640px]">
    <div className="sfl-screen flex flex-col items-center gap-5 px-6 py-10 text-center">
      <div className="sfl-mesh w-full">
        <DotMatrix
          text={word}
          color="#cbd5e1"
          glow={null}
          off="rgba(148,163,184,0.08)"
          align="center"
          dense={false}
          style={{ height: 44, width: "100%" }}
        />
      </div>
      <p className="text-[17px] font-semibold tracking-wide sfl-mute">{line}</p>
      {action}
    </div>
  </div>
);

/* ── Player card ───────────────────────────────────────────────────────── */

const PlayerCard = ({
  p,
  helpers,
  rank,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  rank?: number;
}) => {
  const sold = p.state === "sold";
  const c = sold
    ? helpers.teamColour(p.teamName)
    : p.state === "unsold"
      ? GREY
      : ICE;
  return (
    <button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      className="sfl-card group block h-full"
      aria-label={`${p.name}, details`}
    >
      <div className="relative aspect-[4/5] w-full">
        <Photo
          p={p}
          helpers={helpers}
          className="absolute inset-0"
          initialsClassName="text-[56px]"
        />
        <div className="absolute inset-x-2 top-2 z-[3] flex items-start justify-between gap-1">
          <span
            className="sfl-chip sfl-chip--solid sfl-tnum"
            style={{ height: 22, fontSize: 11.5 }}
          >
            No. {pad2(p.auctionSerialNumber)}
          </span>
          {p.playerCategory && (
            <span
              className="sfl-chip"
              style={{
                height: 22,
                fontSize: 11.5,
                background: "rgba(2,6,12,0.7)",
              }}
            >
              {catLabel(p.playerCategory)}
            </span>
          )}
        </div>
        {rank !== undefined && (
          <div className="absolute bottom-2 right-2 z-[3]">
            <DotMatrix
              text={String(rank)}
              color={AMBER}
              glow={AMBER}
              off="rgba(251,191,36,0.1)"
              dense={false}
              style={{ height: 34, width: "auto" }}
            />
          </div>
        )}
        {p.skill && (
          <div
            className="absolute inset-x-3 bottom-2 z-[3] sfl-label truncate"
            style={{
              color: "#e0f2fe",
              paddingRight: rank !== undefined ? 32 : 0,
            }}
          >
            {p.skill}
          </div>
        )}
      </div>
      {sold && (
        <div
          className="h-[3px] w-full"
          style={{ background: c, boxShadow: `0 0 10px ${c}` }}
        />
      )}
      <div className="px-3 pb-3 pt-2.5">
        <div className="sfl-name truncate text-[19px] sm:text-[21px]">
          {p.name}
        </div>
        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div
              className="truncate text-[13px] font-bold uppercase tracking-[0.12em]"
              style={{
                color: sold ? lit(c) : p.state === "unsold" ? "#cbd5e1" : ICE,
              }}
            >
              {sold ? p.teamName : STATE_LABEL[p.state]}
            </div>
            {!sold && (
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] sfl-mute">
                Base price
              </div>
            )}
          </div>
          <div className="shrink-0 text-right leading-none">
            <span className="sfl-led text-[19px] text-white">
              {helpers.formatPts(sold ? (p.amtSold ?? 0) : p.basePrice)}
            </span>
            <span className="ml-1 text-[11px] font-bold tracking-[0.12em] sfl-mute">
              PTS
            </span>
          </div>
        </div>
      </div>
      <span className="sfl-glare" />
    </button>
  );
};

const PlayerGrid = ({
  players,
  helpers,
  ranked = false,
  className,
}: {
  players: SitePlayer[];
  helpers: SiteHelpers;
  ranked?: boolean;
  className?: string;
}) => (
  <motion.div
    variants={gridV}
    className={cls(
      "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5",
      className,
    )}
  >
    {players.map((p, i) =>
      i < STAGGER_CAP ? (
        <Power key={p._id}>
          <PlayerCard
            p={p}
            helpers={helpers}
            rank={ranked ? i + 1 : undefined}
          />
        </Power>
      ) : (
        <div key={p._id} className="sfl-lazy">
          <PlayerCard
            p={p}
            helpers={helpers}
            rank={ranked ? i + 1 : undefined}
          />
        </div>
      ),
    )}
  </motion.div>
);

/* ── Player panel ──────────────────────────────────────────────────────── */

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const close = () => helpers.openPlayer(null);
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="panel"
          className="sfl-dialog-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={p.name}
            className="sfl-dialog sfl-frame"
            onClick={(e) => e.stopPropagation()}
            initial={motionOn ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <PanelBody
              p={p}
              helpers={helpers}
              motionOn={motionOn}
              closeRef={closeRef}
              onClose={close}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PanelBody = ({
  p,
  helpers,
  motionOn,
  closeRef,
  onClose,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  motionOn: boolean;
  closeRef: React.MutableRefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) => {
  const sold = p.state === "sold";
  const c = sold
    ? helpers.teamColour(p.teamName)
    : p.state === "unsold"
      ? GREY
      : ICE;
  const facts = (
    [
      ["Age", p.age ? `${p.age} yrs` : ""],
      ["City", p.city],
      ["Batting", p.battingStyle],
      ["Bowling", p.bowlingStyle],
    ] as [string, string][]
  ).filter(([, v]) => !!v);
  return (
    <div className="sfl-screen relative grid gap-2 p-2 sm:grid-cols-[260px_minmax(0,1fr)]">
      <motion.div
        className="sfl-panel relative h-[240px] overflow-hidden sm:h-auto sm:min-h-[400px]"
        initial={motionOn ? { opacity: 0 } : false}
        animate={{ opacity: [0, 1, 0.25, 1] }}
        transition={{ duration: 0.5, times: [0, 0.22, 0.48, 1], delay: 0.05 }}
      >
        <Photo
          p={p}
          helpers={helpers}
          className="absolute inset-0"
          initialsClassName="text-[96px]"
        />
        <div className="absolute inset-x-3 bottom-3 z-[3] flex items-end justify-between gap-2">
          <span className="sfl-chip sfl-chip--solid sfl-tnum">
            No. {pad2(p.auctionSerialNumber)}
          </span>
          {p.age ? (
            <span className="sfl-label" style={{ color: "#e0f2fe" }}>
              Age {p.age}
            </span>
          ) : null}
        </div>
        {sold && (
          <div
            className="absolute inset-x-0 bottom-0 z-[3] h-[5px]"
            style={{ background: c, boxShadow: `0 0 14px ${c}` }}
          />
        )}
      </motion.div>

      <motion.div
        className="sfl-panel flex min-w-0 flex-col gap-4 p-4 sm:p-5"
        initial={motionOn ? { opacity: 0 } : false}
        animate={{ opacity: [0, 1, 0.25, 1] }}
        transition={{ duration: 0.5, times: [0, 0.22, 0.48, 1], delay: 0.14 }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap gap-1.5 pt-1">
            {p.playerCategory && (
              <span className="sfl-chip">{catLabel(p.playerCategory)}</span>
            )}
            {p.skill && <span className="sfl-chip">{p.skill}</span>}
            {!p.playerCategory && !p.skill && (
              <span className="sfl-label pt-1">Player card</span>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="sfl-close shrink-0"
            onClick={onClose}
            aria-label="Close player details"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <path
                d="M3 3l10 10M13 3L3 13"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
              />
            </svg>
          </button>
        </div>
        <h2
          className="sfl-title"
          style={{
            fontSize: `clamp(34px, calc(560px / ${Math.max(9, p.name.length)}), 60px)`,
          }}
        >
          {p.name}
        </h2>

        <div className="sfl-mesh">
          <DotMatrix
            text={
              sold ? "SOLD" : p.state === "unsold" ? "UNSOLD" : "YET TO BID"
            }
            color={sold ? lit(c) : p.state === "unsold" ? "#8b9bb0" : ICE}
            glow={sold ? c : p.state === "unsold" ? null : ICE}
            off={sold ? `rgba(${rgb(c)},0.09)` : "rgba(125,211,252,0.07)"}
            style={{ height: 52, width: "auto", maxWidth: "100%" }}
          />
        </div>

        {sold ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <motion.div
              className="flex min-w-0 flex-1 items-center gap-3 rounded-[2px] px-3 py-2.5"
              style={{
                background: `linear-gradient(90deg, ${c}, rgba(${rgb(c)},0.78))`,
                color: ink(c),
                transformOrigin: "0 50%",
              }}
              initial={motionOn ? { scaleX: 0 } : false}
              animate={{ scaleX: 1 }}
              transition={{
                delay: 0.4,
                duration: 0.3,
                ease: [0.2, 0.8, 0.2, 1],
              }}
            >
              <div className="min-w-0">
                <div className="text-[12px] font-extrabold uppercase tracking-[0.22em] opacity-85">
                  Sold to
                </div>
                <div className="truncate text-[22px] font-extrabold uppercase leading-tight tracking-[0.04em]">
                  {p.teamName}
                </div>
              </div>
            </motion.div>
            <div className="sfl-panel flex items-end gap-2 px-3 py-2.5">
              <DotMatrix
                text={helpers.formatPts(p.amtSold ?? 0)}
                color="#f3fbff"
                glow={lit(c)}
                dense={false}
                style={{ height: 34, width: "auto" }}
              />
              <span
                className="text-[15px] font-extrabold tracking-[0.1em]"
                style={{ color: ICE }}
              >
                PTS
              </span>
            </div>
          </div>
        ) : (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] px-3 py-2.5"
            style={{
              background: "rgba(125,211,252,0.05)",
              boxShadow: "inset 0 0 0 1px rgba(125,211,252,0.14)",
            }}
          >
            <span
              className="text-[15px] font-bold uppercase tracking-[0.14em]"
              style={{ color: p.state === "unsold" ? "#cbd5e1" : ICE }}
            >
              {p.state === "unsold"
                ? "Passed over this round"
                : "Waiting for the block"}
            </span>
            <span className="text-[15px] font-bold uppercase tracking-[0.12em] text-white">
              Base{" "}
              <span className="sfl-led text-[18px]">
                {helpers.formatPts(p.basePrice)}
              </span>{" "}
              Pts
            </span>
          </div>
        )}

        {(facts.length > 0 || p.form) && (
          <dl className="grid grid-cols-2 gap-1.5">
            {facts.map(([k, v], i) => (
              <div
                key={k}
                className={cls(
                  "min-w-0 px-3 py-2",
                  i === facts.length - 1 &&
                    facts.length % 2 === 1 &&
                    "col-span-2",
                )}
                style={{ background: "rgba(125,211,252,0.04)" }}
              >
                <dt className="sfl-label" style={{ fontSize: 11 }}>
                  {k}
                </dt>
                <dd className="mt-1 text-[16px] font-semibold leading-snug text-white">
                  {v}
                </dd>
              </div>
            ))}
            {p.form && (
              <div
                className="col-span-2 px-3 py-2"
                style={{ background: "rgba(125,211,252,0.07)" }}
              >
                <dt
                  className="sfl-label"
                  style={{ fontSize: 11, color: AMBER }}
                >
                  Form
                </dt>
                <dd className="sfl-led mt-1 text-[19px] text-white">
                  {p.form}
                </dd>
              </div>
            )}
          </dl>
        )}
      </motion.div>
      <Scan on={motionOn} />
    </div>
  );
};

/* ── Tournaments ───────────────────────────────────────────────────────── */

/** Sort key for an auction date; a missing or bad date sorts last. */
const dateKey = (iso: string) => {
  const n = iso ? +new Date(iso) : NaN;
  return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
};

const statusOrder = { live: 0, upcoming: 1, completed: 2 } as const;

const FeaturedBoard = ({
  t,
  helpers,
  motionOn,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
  motionOn: boolean;
}) => (
  <Power className="mt-8">
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="sfl-frame group block w-full text-left transition-transform duration-200 hover:-translate-y-0.5"
      aria-label={`${t.name}, open tournament`}
    >
      <div className="sfl-screen grid gap-2 p-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="sfl-panel flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <StatusTag status={t.status} />
            {t.city && <span className="sfl-chip">{t.city}</span>}
            <span
              className="sfl-label"
              style={{ color: "rgba(186,230,253,0.72)" }}
            >
              Auction {helpers.formatDate(t.auctionDate)}
            </span>
          </div>
          <h2
            className="sfl-title"
            style={{ fontSize: "clamp(36px, 6vw, 76px)" }}
          >
            {t.name}
          </h2>
          {(placeOf(t) || t.hostName) && (
            <p className="text-[16px] font-semibold tracking-wide sfl-mute">
              {joinParts([placeOf(t), t.hostName && `Hosted by ${t.hostName}`])}
            </p>
          )}
          {t.playerCategories.some(Boolean) && (
            <div className="flex flex-wrap gap-1.5">
              {t.playerCategories.filter(Boolean).map((c) => (
                <span key={c} className="sfl-chip">
                  {catLabel(c)} ·{" "}
                  {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                </span>
              ))}
            </div>
          )}
          <span
            className="mt-auto inline-flex items-center gap-2 pt-2 text-[15px] font-extrabold uppercase tracking-[0.2em]"
            style={{ color: ICE }}
          >
            Enter the tournament
            <span
              className="transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden
            >
              →
            </span>
          </span>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <div className="sfl-panel col-span-2 flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="sfl-label">Sold / registered</span>
              <span
                className="sfl-label"
                style={{ color: "rgba(186,230,253,0.62)" }}
              >
                {Math.round((t.soldCount / Math.max(1, t.playerCount)) * 100)}%
              </span>
            </div>
            <div className="sfl-mesh">
              <DotMatrix
                text={`${t.soldCount}/${t.playerCount}`}
                color="#f3fbff"
                glow={ICE}
                style={{ height: 64, width: "auto", maxWidth: "100%" }}
              />
            </div>
            <Segs n={24} share={t.soldCount / Math.max(1, t.playerCount)} />
          </div>
          <div className="sfl-panel col-span-2 flex flex-col gap-3 p-4 sm:p-5">
            <span className="sfl-label" style={{ color: AMBER }}>
              Spent so far · Pts
            </span>
            <div className="sfl-mesh">
              <DotMatrix
                text={helpers.formatPts(t.totalSpent)}
                color="#fff7db"
                glow={AMBER}
                off="rgba(251,191,36,0.08)"
                dense={false}
                style={{ height: 40, width: "auto", maxWidth: "100%" }}
              />
            </div>
          </div>
          <MiniStat label="Teams" value={String(t.noOfTeams)} />
          <MiniStat
            label="Budget / team"
            value={helpers.formatPts(t.totalBudget)}
          />
          <MiniStat
            label="Players / team"
            value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
          />
          {t.hostName ? (
            <MiniStat label="Host" value={t.hostName} text />
          ) : (
            <MiniStat
              label="Categories"
              value={String(t.playerCategories.filter(Boolean).length)}
            />
          )}
        </div>
      </div>
      <Scan on={motionOn} />
    </button>
  </Power>
);

const MiniStat = ({
  label,
  value,
  text = false,
}: {
  label: string;
  value: string;
  text?: boolean;
}) => (
  <div className="sfl-panel min-w-0 px-3 py-3 sm:px-4">
    <div className="sfl-label truncate" style={{ fontSize: 11 }}>
      {label}
    </div>
    <div
      className={cls(
        "mt-1.5 truncate text-white",
        text
          ? "text-[15px] font-bold uppercase leading-tight tracking-[0.04em]"
          : "sfl-led text-[24px] leading-none",
      )}
    >
      {value}
    </div>
  </div>
);

const TournamentCard = ({
  t,
  helpers,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
}) => {
  const done = t.status === "completed";
  const share = t.soldCount / Math.max(1, t.playerCount);
  return (
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="sfl-card flex h-full flex-col p-4 sm:p-5"
      aria-label={`${t.name}, open tournament`}
    >
      <div className="flex items-center justify-between gap-2">
        <StatusTag status={t.status} />
        <span className="sfl-led text-[17px] text-white">
          {helpers.formatDate(t.auctionDate)}
        </span>
      </div>
      <h3
        className="sfl-name mt-4 line-clamp-2 text-[26px] sm:text-[28px]"
        style={done ? { color: "#e2e8f0" } : undefined}
      >
        {t.name}
      </h3>
      {joinParts([t.city, t.hostName]) && (
        <p className="mt-1.5 truncate text-[15px] font-semibold tracking-wide sfl-mute">
          {joinParts([t.city, t.hostName])}
        </p>
      )}
      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {(
          [
            ["Teams", String(t.noOfTeams)],
            ["Budget", helpers.formatPts(t.totalBudget)],
            ["Per team", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
          ] as const
        ).map(([k, v]) => (
          <div
            key={k}
            className="min-w-0 px-2.5 py-2"
            style={{ background: "rgba(125,211,252,0.045)" }}
          >
            <div className="sfl-label truncate" style={{ fontSize: 10.5 }}>
              {k}
            </div>
            <div className="sfl-led mt-1 truncate text-[19px] leading-none text-white">
              {v}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-2">
        <span className="sfl-label" style={{ fontSize: 11 }}>
          {t.status === "upcoming" ? "Registered" : "Sold / registered"}
        </span>
        <span className="sfl-led text-[17px] text-white">
          {t.status === "upcoming"
            ? t.playerCount
            : `${t.soldCount}/${t.playerCount}`}
        </span>
      </div>
      <div className="mt-2">
        <Segs
          n={20}
          share={t.status === "upcoming" ? 0 : share}
          colour={done ? "#cbd5e1" : undefined}
        />
      </div>
      {t.playerCategories.some(Boolean) && (
        <div className="mt-4 flex flex-wrap gap-1.5 pt-1">
          {t.playerCategories.filter(Boolean).map((c) => (
            <span
              key={c}
              className="sfl-chip"
              style={{ height: 22, fontSize: 11 }}
            >
              {catLabel(c)}
            </span>
          ))}
        </div>
      )}
      <span className="sfl-glare" />
    </button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const sorted = useMemo(
    () =>
      [...data.tournaments].sort(
        (a, b) =>
          statusOrder[a.status] - statusOrder[b.status] ||
          dateKey(a.auctionDate) - dateKey(b.auctionDate),
      ),
    [data.tournaments],
  );
  const live = sorted.find((t) => t.status === "live");
  const rest = sorted.filter((t) => t !== live);
  return (
    <Shell props={props} active="tournaments">
      <PageHead
        kicker="Tonight under the lights"
        title="Tournaments"
        count={data.tournaments.length}
        countLabel={"Fixtures\non the board"}
      />
      {live && <FeaturedBoard t={live} helpers={helpers} motionOn={motionOn} />}
      <Power className="mt-12">
        <SectionHead
          title={live ? "On the fixture list" : "All tournaments"}
          right={<span className="sfl-label">{rest.length} more</span>}
        />
      </Power>
      <motion.div
        variants={gridV}
        className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
      >
        {rest.map((t) => (
          <Power key={t._id}>
            <TournamentCard t={t} helpers={helpers} />
          </Power>
        ))}
      </motion.div>
    </Shell>
  );
};

/* ── Tournament ────────────────────────────────────────────────────────── */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const top = useMemo(
    () =>
      data.players
        .filter((p) => p.state === "sold")
        .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
        .slice(0, 5),
    [data.players],
  );
  const table = useMemo(
    () => [...data.teams].sort((a, b) => b.remainingBudget - a.remainingBudget),
    [data.teams],
  );
  const catCount = (c: string) =>
    data.players.filter((p) => p.playerCategory === c).length;
  const cats = t.playerCategories.filter(Boolean);
  return (
    <Shell props={props} active="tournaments">
      <Power>
        <button
          type="button"
          onClick={() => helpers.go.tournaments()}
          className="sfl-back"
        >
          <span aria-hidden>←</span> All tournaments
        </button>
      </Power>

      <Power className="mt-3">
        <div className="sfl-frame">
          <div className="sfl-screen grid gap-2 p-2">
            <div
              className="sfl-panel flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
              style={{
                background:
                  "linear-gradient(90deg, rgba(125,211,252,0.1), rgba(125,211,252,0.02) 60%)",
              }}
            >
              <StatusTag status={t.status} />
              <span className="sfl-label" style={{ color: "#f3fbff" }}>
                Auction {helpers.formatDate(t.auctionDate)}
              </span>
              {t.city && <span className="sfl-chip">{t.city}</span>}
            </div>
            <div className="sfl-panel px-4 py-6 sm:px-7 sm:py-9">
              <h1
                className="sfl-title"
                style={{ fontSize: "clamp(40px, 7.6vw, 96px)" }}
              >
                {t.name}
              </h1>
              {(placeOf(t) || t.hostName) && (
                <p className="mt-4 text-[17px] font-semibold tracking-wide sfl-mute">
                  {placeOf(t)}
                  {placeOf(t) && t.hostName && (
                    <span className="mx-2 opacity-60">·</span>
                  )}
                  {t.hostName && (
                    <>
                      Hosted by <span className="text-white">{t.hostName}</span>
                    </>
                  )}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
              <LedStat label="Teams" value={pad2(t.noOfTeams)} />
              <LedStat
                label="Budget / team"
                value={helpers.formatPts(t.totalBudget)}
                sub="Pts"
              />
              <LedStat
                label="Players / team"
                value={`${t.minPlayersPerTeam}-${t.maxPlayersPerTeam}`}
              />
              <LedStat
                label="Sold / registered"
                value={`${t.soldCount}/${t.playerCount}`}
              />
              <div className="col-span-2 md:col-span-2 lg:col-span-1">
                <LedStat
                  label="Total spent"
                  value={helpers.formatPts(t.totalSpent)}
                  color="#fff7db"
                  glow={AMBER}
                  sub="Pts"
                />
              </div>
            </div>
          </div>
          <Scan on={motionOn} />
        </div>
      </Power>

      <Power className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => helpers.go.players()}
          className="sfl-btn sfl-btn--lit flex-1 sm:flex-none"
        >
          Player registry <span aria-hidden>→</span>
        </button>
        <button
          type="button"
          onClick={() => helpers.go.teams()}
          className="sfl-btn sfl-btn--ghost flex-1 sm:flex-none"
        >
          Teams &amp; purses
        </button>
      </Power>

      {top.length > 0 && (
        <Power className="mt-14">
          <SectionHead
            title="Top of the board"
            right={
              <button
                type="button"
                onClick={() => helpers.go.players()}
                className="sfl-back"
              >
                All players <span aria-hidden>→</span>
              </button>
            }
          />
          <motion.div
            variants={gridV}
            className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
          >
            {top.map((p, i) => (
              <Power
                key={p._id}
                className={i === 4 ? "hidden lg:block" : undefined}
              >
                <PlayerCard p={p} helpers={helpers} rank={i + 1} />
              </Power>
            ))}
          </motion.div>
        </Power>
      )}

      <div
        className={cls(
          "mt-14 grid gap-8",
          cats.length > 0 && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]",
        )}
      >
        <Power>
          <SectionHead
            title="Purse table"
            right={<span className="sfl-label">{data.teams.length} teams</span>}
          />
          <div className="sfl-frame">
            <div className="sfl-screen flex flex-col gap-1 p-2">
              <div className="grid grid-cols-[6px_minmax(0,1fr)_44px_68px] sm:grid-cols-[6px_minmax(0,1fr)_64px_86px] items-center gap-2 px-3 sm:gap-3 py-1.5">
                <span />
                <span className="sfl-label" style={{ fontSize: 11 }}>
                  Team
                </span>
                <span className="sfl-label text-right" style={{ fontSize: 11 }}>
                  Squad
                </span>
                <span className="sfl-label text-right" style={{ fontSize: 11 }}>
                  Pts left
                </span>
              </div>
              {table.map((tm) => {
                const c = helpers.teamColour(tm);
                return (
                  <button
                    key={tm._id}
                    type="button"
                    onClick={() => helpers.go.team(tm._id)}
                    className="sfl-row gap-2 sm:gap-3 grid-cols-[6px_minmax(0,1fr)_44px_68px] sm:grid-cols-[6px_minmax(0,1fr)_64px_86px]"
                    aria-label={`${tm.name}, open team`}
                  >
                    <span
                      className="h-7 w-1.5 rounded-[1px]"
                      style={{ background: c, boxShadow: `0 0 8px ${c}` }}
                    />
                    <span className="truncate text-[15px] sm:text-[17px] font-bold uppercase tracking-[0.04em]">
                      {tm.name}
                    </span>
                    <span className="sfl-led text-right text-[15px] sm:text-[17px] text-white">
                      {tm.players.length}/{tm.maxPlayersPerTeam}
                    </span>
                    <span className="sfl-led text-right text-[17px] sm:text-[19px] text-white">
                      {helpers.formatPts(tm.remainingBudget)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Power>
        {cats.length > 0 && (
          <Power>
            <SectionHead
              title="Base prices"
              right={
                <span className="sfl-label">
                  {cats.length} {cats.length === 1 ? "category" : "categories"}
                </span>
              }
            />
            <div className="grid grid-cols-2 gap-2">
              {cats.map((c) => (
                <div key={c} className="sfl-frame">
                  <div className="sfl-screen flex flex-col gap-3 p-3 sm:p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="sfl-name truncate text-[22px]">
                        {catLabel(c)}
                      </span>
                      <span
                        className="sfl-label"
                        style={{
                          fontSize: 11,
                          color: "rgba(186,230,253,0.62)",
                        }}
                      >
                        {catCount(c)} players
                      </span>
                    </div>
                    <div className="sfl-mesh">
                      <DotMatrix
                        text={helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                        color={c === "Icon" ? "#fff7db" : "#f3fbff"}
                        glow={c === "Icon" ? AMBER : ICE}
                        dense={false}
                        style={{ height: 30, width: "auto", maxWidth: "100%" }}
                      />
                    </div>
                    <span className="sfl-label" style={{ fontSize: 11 }}>
                      Pts base
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Power>
        )}
      </div>
    </Shell>
  );
};

/* ── Players ───────────────────────────────────────────────────────────── */

const SearchField = ({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder: string;
}) => (
  <label className="relative block min-w-0 flex-1">
    <span className="sr-only">{label}</span>
    <svg
      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      aria-hidden
    >
      <circle
        cx="7.5"
        cy="7.5"
        r="5.5"
        stroke={ICE}
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M12 12l4.5 4.5"
        stroke={ICE}
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      className="sfl-input"
    />
  </label>
);

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const reset = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell props={props} active="players">
      <PageHead
        kicker={data.tournament.name}
        title="Player registry"
        count={f.filtered.length}
        countLabel={"Players\nshowing"}
      />
      <Power className="mt-8">
        <div className="sfl-frame">
          <div className="sfl-screen flex flex-col gap-3 p-3 sm:p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <SearchField
                value={f.query}
                onChange={f.setQuery}
                label="Search players"
                placeholder="Name, skill, city, team or No."
              />
              <label className="block shrink-0">
                <span className="sr-only">Category</span>
                <select
                  value={f.category}
                  onChange={(e) => f.setCategory(e.target.value)}
                  className="sfl-select w-full sm:w-auto"
                  aria-label="Category"
                >
                  <option value="all">All categories</option>
                  {data.tournament.playerCategories.filter(Boolean).map((c) => (
                    <option key={c} value={c}>
                      {c === "Icon" ? "Icon" : `Category ${c}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div
              className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
              role="group"
              aria-label="Filter by auction state"
            >
              {(["all", "sold", "unsold", "remaining"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => f.setState(s)}
                  aria-pressed={f.state === s}
                  className={cls(
                    "sfl-tab justify-between sm:justify-start",
                    f.state === s && "is-on",
                  )}
                >
                  {s === "all" ? "All" : STATE_LABEL[s]}
                  <b>{pad2(f.counts[s])}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Power>
      <div className="mt-6">
        {f.filtered.length ? (
          <PlayerGrid players={f.filtered} helpers={helpers} />
        ) : (
          <Empty
            word="NO MATCH"
            line="No players match these filters."
            action={
              <button
                type="button"
                onClick={reset}
                className="sfl-btn sfl-btn--ghost"
              >
                Clear filters
              </button>
            }
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Teams ─────────────────────────────────────────────────────────────── */

const TeamCard = ({ t, helpers }: { t: SiteTeam; helpers: SiteHelpers }) => {
  const c = helpers.teamColour(t);
  return (
    <button
      type="button"
      onClick={() => helpers.go.team(t._id)}
      className="sfl-card flex h-full flex-col gap-4 p-4 pl-5 sm:p-5 sm:pl-6"
      style={{ "--tc": c } as Vars}
      aria-label={`${t.name}, open team`}
    >
      <span className="sfl-strip" />
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(120deg, rgba(${rgb(c)},0.16), transparent 55%)`,
        }}
      />
      <div className="relative flex items-center gap-3">
        <Badge team={t} helpers={helpers} size={52} />
        <div className="min-w-0">
          <div className="truncate text-[22px] font-extrabold uppercase leading-tight tracking-[0.03em] text-white">
            {t.name}
          </div>
          <div className="truncate text-[14px] font-semibold tracking-wide sfl-mute">
            {t.owner.name ? `Owner ${t.owner.name}` : "Owner TBA"}
          </div>
        </div>
      </div>
      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <div className="sfl-label" style={{ fontSize: 11 }}>
            Purse left
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className="sfl-led text-[32px] leading-none"
              style={{ color: t.remainingBudget < 0 ? OVER : "#fff" }}
            >
              {helpers.formatPts(t.remainingBudget)}
            </span>
            <span className="text-[12px] font-bold tracking-[0.12em] sfl-mute">
              PTS
            </span>
          </div>
        </div>
        <div className="text-right">
          <div
            className="sfl-label"
            style={{ fontSize: 11, color: "rgba(186,230,253,0.72)" }}
          >
            Spent
          </div>
          <div
            className="sfl-led mt-1 text-[19px] leading-none"
            style={{ color: lit(c) }}
          >
            {helpers.formatPts(t.totalSpent)}
          </div>
        </div>
      </div>
      <div className="relative">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="sfl-label" style={{ fontSize: 11 }}>
            Squad
          </span>
          <span className="sfl-led text-[16px] text-white">
            {t.players.length}/{t.maxPlayersPerTeam}
          </span>
        </div>
        <Segs n={t.maxPlayersPerTeam} share={squadFill(t)} colour={c} />
      </div>
      <div
        className="relative mt-auto flex items-center gap-3 border-t pt-3"
        style={{ borderColor: "rgba(125,211,252,0.12)" }}
      >
        {t.topBuy ? (
          <>
            <div
              className="h-10 w-10 shrink-0 overflow-hidden rounded-full"
              style={{ boxShadow: `0 0 0 2px rgba(${rgb(c)},0.6)` }}
            >
              <Photo
                p={t.topBuy}
                helpers={helpers}
                className="h-full w-full"
                initialsClassName="text-[15px]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="sfl-label"
                style={{ fontSize: 10.5, color: AMBER }}
              >
                Top buy
              </div>
              <div className="truncate text-[15px] font-bold uppercase tracking-[0.03em] text-white">
                {t.topBuy.name}
              </div>
            </div>
            <span className="sfl-led shrink-0 text-[17px] text-white">
              {helpers.formatPts(t.topBuy.amtSold ?? 0)}
            </span>
          </>
        ) : (
          <span
            className="sfl-label"
            style={{ color: "rgba(186,230,253,0.62)" }}
          >
            No buys yet
          </span>
        )}
      </div>
      <span className="sfl-glare" />
    </button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell props={props} active="teams">
      <PageHead
        kicker={data.tournament.name}
        title="Teams"
        count={s.filtered.length}
        countLabel={"Teams\non the board"}
      />
      <Power className="mt-8">
        <div className="sfl-frame">
          <div className="sfl-screen p-3 sm:p-4">
            <SearchField
              value={s.query}
              onChange={s.setQuery}
              label="Search teams, owners or players"
              placeholder="Team, owner or player"
            />
          </div>
        </div>
      </Power>
      <div className="mt-6">
        {s.filtered.length ? (
          <motion.div
            variants={gridV}
            className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
          >
            {s.filtered.map((t) => (
              <Power key={t._id}>
                <TeamCard t={t} helpers={helpers} />
              </Power>
            ))}
          </motion.div>
        ) : (
          <Empty
            word="NO TEAMS"
            line="No teams match your search."
            action={
              <button
                type="button"
                onClick={() => s.setQuery("")}
                className="sfl-btn sfl-btn--ghost"
              >
                Clear search
              </button>
            }
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Team ──────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams">
      <Power>
        <button
          type="button"
          onClick={() => helpers.go.teams()}
          className="sfl-back"
        >
          <span aria-hidden>←</span> All teams
        </button>
      </Power>

      <Power className="mt-3">
        <div className="sfl-frame">
          <div className="sfl-screen grid gap-2 p-2">
            <div
              className="sfl-panel relative overflow-hidden px-4 py-6 sm:px-7 sm:py-8"
              style={{
                background: `linear-gradient(105deg, rgba(${rgb(c)},0.32), rgba(${rgb(c)},0.06) 55%, rgba(125,211,252,0.02))`,
              }}
            >
              <div
                className="absolute inset-y-0 left-0 w-[6px]"
                style={{ background: c, boxShadow: `0 0 18px ${c}` }}
              />
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
                <Badge team={t} helpers={helpers} size={96} />
                <div className="min-w-0 flex-1">
                  <div className="sfl-kicker" style={{ color: lit(c) }}>
                    Franchise · {data.tournament.name}
                  </div>
                  <h1
                    className="sfl-title mt-3"
                    style={{ fontSize: "clamp(40px, 7vw, 88px)" }}
                  >
                    {t.name}
                  </h1>
                </div>
              </div>
              <dl className="mt-6 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["Owner", t.owner.name || "TBA"],
                    ["Mobile", t.owner.mobile],
                    ["Email", t.owner.email],
                  ] as const
                )
                  .filter((row) => Boolean(row[row.length - 1]))
                  .map(([k, v]) => (
                    <div
                      key={k}
                      className="min-w-0 px-3 py-2"
                      style={{
                        background: "rgba(2,4,10,0.55)",
                        boxShadow: "inset 0 0 0 1px rgba(125,211,252,0.12)",
                      }}
                    >
                      <dt className="sfl-label" style={{ fontSize: 11 }}>
                        {k}
                      </dt>
                      <dd
                        className={cls(
                          "mt-1 text-[17px] font-semibold text-white",
                          k === "Email" ? "break-all" : "truncate",
                          k === "Mobile" && "sfl-tnum tracking-[0.06em]",
                        )}
                      >
                        {v}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <LedStat
                label="Spent"
                value={helpers.formatPts(t.totalSpent)}
                color={lit(c)}
                glow={c}
                sub="Pts"
              />
              <LedStat
                label={t.remainingBudget < 0 ? "Over purse" : "Purse left"}
                value={helpers.formatPts(t.remainingBudget)}
                {...(t.remainingBudget < 0 ? { color: OVER, glow: "#ef4444" } : {})}
                sub="Pts"
              />
              <LedStat
                label="Squad"
                value={`${t.players.length}/${t.maxPlayersPerTeam}`}
              />
              <LedStat
                label="Slots open"
                value={pad2(open)}
                color={open ? "#f3fbff" : "#cbd5e1"}
              />
            </div>
            <div className="sfl-panel px-4 py-3">
              <div className="mb-2 flex items-baseline justify-between">
                <span className="sfl-label" style={{ fontSize: 11 }}>
                  Squad filled
                </span>
                <span
                  className="sfl-label"
                  style={{ fontSize: 11, color: "rgba(186,230,253,0.72)" }}
                >
                  {Math.round(squadFill(t) * 100)}%
                </span>
              </div>
              <Segs n={t.maxPlayersPerTeam} share={squadFill(t)} colour={c} />
            </div>
          </div>
          <Scan on={motionOn} />
        </div>
      </Power>

      <Power className="mt-14">
        <SectionHead
          title="Squad"
          right={
            <span className="sfl-label">
              {t.players.length} signed · by price
            </span>
          }
        />
      </Power>
      {t.players.length ? (
        <PlayerGrid players={t.players} helpers={helpers} />
      ) : (
        <Power>
          <Empty
            word="NO SIGNINGS"
            line="No players in the squad yet. They will light up here as they are bought."
          />
        </Power>
      )}
    </Shell>
  );
};

const theme: SiteThemeModule = {
  Tournaments,
  Tournament,
  Players,
  Teams,
  Team,
  Register,
};
export default theme;
