import type { CSSProperties, ReactElement, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import {
  ArchOutline,
  Diya,
  Divider,
  Finial,
  GOLD,
  GOLD_SOFT,
  Mandala,
  MehndiCorner,
  MiniGarland,
  Rosette,
  Toran,
  useArchClip,
} from "../../../auction-themes/themes/utsav/ornaments";
import { glow, inkOn } from "../../../auction-themes/themes/utsav/parts";
import type {
  PageProps,
  SiteHelpers,
  SitePlayer,
  SiteTeam,
  TournamentStatus,
} from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import "../../../auction-themes/themes/utsav/utsav.css";
import "./site.css";

/**
 * Utsav site pieces: the festival evening of the auction room carried onto
 * the browsing pages. Jharokha arches frame players, rosette medallions carry
 * team codes and dates, a marigold garland counts a squad.
 */

export const FONTS = ["Rozha+One", "Poppins:wght@400;500;600;700"];
export const EASE = [0.2, 0.8, 0.25, 1] as const;
export { glow, inkOn, rgb };

export const rise = (delay = 0, y = 22) => ({
  initial: { opacity: 0, y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: EASE },
});

/** Entrance for the nth item of a grid, capped so long grids do not crawl. */
export const stagger = (i: number, base = 0.1) =>
  rise(base + Math.min(i, 14) * 0.045, 26);

/** Grids stagger only their first cards; the rest are simply there, so 300 players never crawl in. */
const STAGGERED = 24;

const BLOOM = [
  { base: "#f97316", edge: "#fb923c", core: "#c2410c" },
  { base: "#f5b316", edge: "#fcd34d", core: "#d97706" },
  { base: "#c0265f", edge: "#e2558a", core: "#7f1d3f" },
];

const ring = (n: number, render: (i: number) => ReactElement, offset = 0) =>
  Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${offset + (i * 360) / n})`}>
      {render(i)}
    </g>
  ));

/* ── Backdrop and shell ────────────────────────────────────────────────── */

const Backdrop = () => (
  <>
    <div className="ut-ground pointer-events-none fixed inset-0" />
    <div className="ut-jaal pointer-events-none fixed inset-0" />
    <div className="ut-vignette pointer-events-none fixed inset-0" />
  </>
);

type NavKey = "tournaments" | "players" | "teams";

export const Shell = ({
  props,
  active,
  children,
}: {
  props: PageProps;
  /** The nav item to mark as current; none on the registration form. */
  active?: NavKey;
  children: ReactNode;
}) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn } = props;
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <div
      className={`th-utsav uts-site relative pb-28 ${motionOn ? "" : "ut-still"}`}
    >
      <Backdrop />
      <div className="relative">
        <Toran drops={[3, 4, 5]} />
        <header className="relative z-10 mx-auto flex max-w-7xl flex-col gap-3 px-4 pt-2 md:-mt-[3.4%] md:flex-row md:items-center md:justify-between md:px-8 md:pt-0">
          <button
            type="button"
            onClick={helpers.go.tournaments}
            className="flex min-h-[44px] items-center gap-3 self-start rounded-xl pr-2 text-left"
          >
            <Rosette className="h-10 w-10 flex-none" />
            <span>
              <span className="ut-display block text-[1.7rem] leading-none text-[#f6d58b]">
                CricBid
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.34em] text-[#fff3dc]/70">
                Auction utsav
              </span>
            </span>
          </button>
          <nav
            aria-label="Site"
            className="grid grid-cols-3 gap-1.5 md:flex md:gap-2"
          >
            {nav.map(([k, label, go]) => (
              <button
                key={k}
                type="button"
                onClick={() => go()}
                aria-current={active === k ? "page" : undefined}
                data-on={active === k}
                className="uts-cartbtn h-11 w-full md:w-auto"
              >
                <span
                  className="uts-edge ut-cart"
                  style={{ ["--ut-notch" as string]: "0.85em" }}
                >
                  <span
                    className="uts-fill ut-cart px-3 text-[13px] md:px-6 md:text-[14px]"
                    style={{ ["--ut-notch" as string]: "0.8em" }}
                  >
                    {label}
                  </span>
                </span>
              </button>
            ))}
          </nav>
        </header>
        <main className="relative z-10 mx-auto max-w-7xl px-4 pt-8 md:px-8 md:pt-12">
          {children}
        </main>
        <footer className="relative z-10 mx-auto mt-16 flex max-w-7xl flex-col items-center gap-2 px-4 text-center">
          <Divider className="h-3 w-44" />
          <div className="text-[12px] tracking-[0.2em] text-[#fff3dc]/60">
            CRICBID · PLAYER AUCTIONS
          </div>
        </footer>
      </div>
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Headings and small pieces ─────────────────────────────────────────── */

export const PageTitle = ({
  hi,
  title,
  sub,
  children,
}: {
  hi: string;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
}) => (
  <motion.div {...rise(0.05)} className="min-w-0">
    <div lang="hi" className="uts-kicker text-[1.05rem] md:text-[1.2rem]">
      {hi}
    </div>
    <h1
      className="ut-display ut-balance uts-break mt-1 text-[clamp(2.3rem,6.4vw,4.4rem)] leading-[1.04] text-[#fff3dc]"
      style={{ textShadow: "0 0.05em 0.3em rgba(20,2,10,0.6)" }}
    >
      {title}
    </h1>
    <Divider className="mt-3 h-3 w-48" />
    {sub && (
      <p className="mt-3 max-w-2xl text-[15px] text-[#f6d58b]/85">{sub}</p>
    )}
    {children}
  </motion.div>
);

export const SectionTitle = ({
  hi,
  title,
  right,
}: {
  hi?: string;
  title: string;
  right?: ReactNode;
}) => (
  <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-2">
    <div>
      {hi && (
        <div lang="hi" className="uts-kicker text-[0.95rem]">
          {hi}
        </div>
      )}
      <h2 className="ut-display text-[1.8rem] leading-tight text-[#f6d58b] md:text-[2.1rem]">
        {title}
      </h2>
    </div>
    <span className="mb-3 hidden h-px flex-1 bg-gradient-to-r from-[#e8b64c]/55 to-transparent sm:block" />
    {right}
  </div>
);

export const BackLink = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group mb-6 inline-flex min-h-[44px] items-center gap-2 rounded-full pr-3 text-[14px] font-medium text-[#f6d58b]/85 hover:text-[#fff3dc]"
  >
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 transition-transform group-hover:-translate-x-1"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M15 5 L8 12 L15 19" />
    </svg>
    {children}
  </button>
);

/** A notched cartouche face for a button or a label. */
export const CartButton = ({
  onClick,
  children,
  primary = false,
  className,
}: {
  onClick: () => void;
  children: ReactNode;
  primary?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`uts-cartbtn h-12 ${primary ? "uts-primary" : ""} ${className ?? ""}`}
  >
    <span
      className="uts-edge ut-cart"
      style={{ ["--ut-notch" as string]: "1em" }}
    >
      <span
        className="uts-fill ut-cart text-[15px]"
        style={{ ["--ut-notch" as string]: "0.95em" }}
      >
        {children}
      </span>
    </span>
  </button>
);

const STATUS: Record<TournamentStatus, { label: string; cls: string }> = {
  live: {
    label: "Auction live",
    cls: "border-[#f9a8d4] bg-gradient-to-r from-[#db2777] to-[#9d174d] text-[#fff8ea]",
  },
  upcoming: {
    label: "Upcoming",
    cls: "border-[#fbbf24]/70 bg-[#2a0716]/70 text-[#fcd34d]",
  },
  completed: {
    label: "Completed",
    cls: "border-[#c8c2dc]/45 bg-[#1d1830]/70 text-[#ddd8ee]",
  },
};

export const StatusChip = ({
  status,
  className,
}: {
  status: TournamentStatus;
  className?: string;
}) => (
  <span
    className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${STATUS[status].cls} ${className ?? ""}`}
  >
    {status === "live" && <span className="uts-live-dot" />}
    {STATUS[status].label}
  </span>
);

/** Rosette medallion: a ring of petals round a disc, for dates, codes and categories. */
export const Medallion = ({
  size,
  petal = "#f97316",
  disc = "#3b0a1c",
  children,
  spin = false,
  className,
  style,
}: {
  size: number | string;
  petal?: string;
  disc?: string;
  children?: ReactNode;
  spin?: boolean;
  className?: string;
  style?: CSSProperties;
}) => (
  <span
    className={`relative inline-flex flex-none items-center justify-center ${className ?? ""}`}
    style={{ width: size, height: size, ...style }}
  >
    <svg
      viewBox="-50 -50 100 100"
      className={`absolute inset-0 h-full w-full ${spin ? "ut-spin-slow" : ""}`}
      aria-hidden="true"
    >
      {ring(16, () => (
        <path
          d="M0,-49 C7,-44 7,-38 0,-33 C-7,-38 -7,-44 0,-49Z"
          fill={petal}
          stroke={GOLD}
          strokeWidth="0.7"
        />
      ))}
      {ring(
        16,
        () => (
          <circle cy="-40" r="1.3" fill={GOLD_SOFT} />
        ),
        11.25,
      )}
    </svg>
    <svg
      viewBox="-50 -50 100 100"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <circle r="35" fill={disc} stroke={GOLD} strokeWidth="1.4" />
      <circle
        r="31"
        fill="none"
        stroke={GOLD}
        strokeWidth="1.3"
        strokeDasharray="0.1 2.6"
        strokeLinecap="round"
      />
    </svg>
    <span className="relative flex flex-col items-center justify-center text-center leading-none">
      {children}
    </span>
  </span>
);

export const TeamMedallion = ({
  team,
  helpers,
  size = 64,
  spin = false,
}: {
  team: SiteTeam;
  helpers: SiteHelpers;
  size?: number;
  spin?: boolean;
}) => {
  const c = helpers.teamColour(team);
  return (
    <Medallion size={size} petal={glow(c)} disc={c} spin={spin}>
      <span
        className="ut-display"
        style={{ fontSize: size * 0.27, color: inkOn(c) }}
      >
        {team.short}
      </span>
    </Medallion>
  );
};

/** A string of marigolds: one bloom per squad place, filled places in flower. */
export const SquadGarland = ({
  filled,
  total,
  className,
}: {
  filled: number;
  total: number;
  className?: string;
}) => {
  const n = Math.max(1, total);
  const w = n * 20;
  return (
    <svg
      viewBox={`0 0 ${w} 24`}
      preserveAspectRatio="xMinYMid meet"
      className={className}
      role="img"
      aria-label={`${filled} of ${total} squad places filled`}
    >
      <path
        d={`M2,12 H${w - 2}`}
        stroke={GOLD}
        strokeWidth="0.8"
        strokeOpacity="0.55"
      />
      {Array.from({ length: n }, (_, k) => {
        const x = k * 20 + 10;
        if (k >= filled)
          return (
            <circle
              key={k}
              cx={x}
              cy={12}
              r={5}
              fill="#22061a"
              stroke={GOLD}
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeDasharray="1.4 1.8"
            />
          );
        const c = BLOOM[k % 3 === 2 ? 2 : k % 2];
        return (
          <g key={k} transform={`translate(${x} 12)`}>
            <circle
              r={7.4}
              fill={c.base}
              stroke={c.edge}
              strokeWidth={4}
              strokeDasharray="2.6 1.6"
            />
            <circle r={3} fill={c.core} />
          </g>
        );
      })}
    </svg>
  );
};

/* ── Jharokha: a player in an arched palace window ─────────────────────── */

export const Jharokha = ({
  p,
  helpers,
  accent,
  className,
  style,
  initialsClassName = "text-[2.4rem]",
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  accent?: string;
  className?: string;
  style?: CSSProperties;
  initialsClassName?: string;
}) => {
  const { def, clip } = useArchClip();
  return (
    <div className={`relative ${className ?? ""}`} style={style}>
      {def}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: clip, WebkitClipPath: clip }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 80% 60% at 50% 30%, ${accent ? `rgba(${rgb(accent)},0.5)` : "rgba(219,39,119,0.42)"}, transparent 70%), linear-gradient(180deg, #5a1230, #23081f)`,
          }}
        />
        <PlayerPhoto
          player={p}
          src={helpers.photoUrl(p)}
          masked={false}
          initialsClassName={`ut-display !font-normal !opacity-95 pt-[0.4em] text-[#f6d58b] ${initialsClassName}`}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[28%]"
          style={{
            background: "linear-gradient(0deg, rgba(30,5,18,0.8), transparent)",
          }}
        />
      </div>
      <ArchOutline
        className="absolute"
        style={{ left: "-5%", top: "-4%", width: "110%", height: "106%" }}
        color={GOLD}
        width={0.9}
        dashed
      />
      <ArchOutline
        className="absolute inset-0 h-full w-full"
        color={GOLD_SOFT}
        width={1.8}
      />
      <Finial
        className="absolute left-1/2"
        style={{ width: "10%", top: "-12%", transform: "translateX(-50%)" }}
      />
      <div
        className="absolute bottom-[-3%] left-[-7%] right-[-7%] h-[3%]"
        style={{
          background: `linear-gradient(90deg, transparent, ${GOLD} 14%, ${GOLD_SOFT} 50%, ${GOLD} 86%, transparent)`,
        }}
      />
    </div>
  );
};

/** One player in the registry or a squad: an arched window with a caption. */
export const PlayerCard = ({
  p,
  helpers,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
}) => {
  const tc = p.state === "sold" ? helpers.teamColour(p.teamName) : undefined;
  return (
    <button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      className="uts-pcard group"
      aria-label={`${p.name}, details`}
    >
      <div className="relative px-[9%] pt-[16%]">
        <div
          className="uts-halo pointer-events-none absolute inset-x-0 top-[6%] bottom-[-6%] rounded-full"
          style={{
            background: `radial-gradient(closest-side, rgba(${rgb(tc ?? "#f97316")},0.35), transparent)`,
          }}
        />
        <Jharokha
          p={p}
          helpers={helpers}
          accent={tc}
          className="aspect-[4/5] w-full"
        />
        <span className="ut-num absolute left-[2%] top-[13%] rounded-full border border-[#e8b64c]/60 bg-[#2a0716]/90 px-2 py-0.5 text-[11px] font-semibold text-[#f6d58b]">
          #{p.auctionSerialNumber}
        </span>
        {p.playerCategory && (
          <span className="absolute right-[2%] top-[13%] max-w-[45%] truncate rounded-full bg-[#f6d58b] px-2 py-0.5 text-[11px] font-bold text-[#3b0a1c]">
            {p.playerCategory}
          </span>
        )}
      </div>
      <div className="mt-4 min-w-0 px-1">
        <div
          className="ut-display truncate text-[1.12rem] leading-tight text-[#fff3dc] md:text-[1.22rem]"
          title={p.name}
        >
          {p.name}
        </div>
        {/* kept as an empty line when there is no skill, so captions in a row stay aligned */}
        <div className="mt-0.5 h-[1.4em] truncate text-[11px] font-medium uppercase tracking-[0.16em] text-[#f6d58b]/80">
          {p.skill}
        </div>
        <div className="mt-2 flex min-w-0 flex-col items-center gap-0.5">
          {p.state === "sold" ? (
            <>
              <span
                className="max-w-full truncate text-[12.5px] font-semibold"
                style={{ color: glow(tc!) }}
              >
                {p.teamName}
              </span>
              <span className="ut-display ut-num text-[1.05rem] leading-none text-[#ffe3a3]">
                {helpers.formatPts(p.amtSold ?? 0)}{" "}
                <span className="text-[0.75em] text-[#e8b64c]">Pts</span>
              </span>
            </>
          ) : (
            <>
              <span
                className={`text-[12.5px] font-semibold ${p.state === "unsold" ? "text-[#d9d3e8]" : "text-[#fcd34d]"}`}
              >
                {STATE_LABEL[p.state]}
              </span>
              <span className="ut-num text-[12.5px] text-[#fff3dc]/75">
                Base {helpers.formatPts(p.basePrice)} Pts
              </span>
            </>
          )}
        </div>
      </div>
    </button>
  );
};

export const PlayerGrid = ({
  players,
  helpers,
}: {
  players: SitePlayer[];
  helpers: SiteHelpers;
}) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 xl:gap-x-7">
    {players.map((p, i) =>
      i < STAGGERED ? (
        <motion.div key={p._id} {...stagger(i)} className="min-w-0">
          <PlayerCard p={p} helpers={helpers} />
        </motion.div>
      ) : (
        <div key={p._id} className="min-w-0">
          <PlayerCard p={p} helpers={helpers} />
        </div>
      ),
    )}
  </div>
);

export const EmptyState = ({
  title,
  body,
}: {
  title: string;
  body: string;
}) => (
  <motion.div
    {...rise(0.05)}
    className="ut-panel mx-auto mt-10 flex max-w-lg flex-col items-center rounded-[24px] px-6 py-10 text-center"
  >
    <Diya lit={false} size={72} />
    <div className="ut-display mt-4 text-[1.8rem] leading-tight text-[#fff3dc]">
      {title}
    </div>
    <p className="mt-2 text-[14px] text-[#fff3dc]/75">{body}</p>
  </motion.div>
);

export const StatTile = ({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) => (
  <div className="ut-panel relative min-w-0 overflow-hidden rounded-[18px] px-4 py-4">
    <MehndiCorner className="pointer-events-none absolute right-1.5 top-1.5 h-7 w-7 rotate-90 opacity-50" />
    <div className="uts-cap">{label}</div>
    <div className="ut-display ut-num mt-1.5 truncate text-[1.65rem] leading-none text-[#ffe3a3] md:text-[1.9rem]">
      {value}
    </div>
    {sub && (
      <div className="mt-1 truncate text-[12px] text-[#fff3dc]/70">{sub}</div>
    )}
  </div>
);

/* ── Player panel ──────────────────────────────────────────────────────── */

const Fact = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="min-w-0 border-b border-[#e8b64c]/15 pb-2">
    <dt className="uts-cap !text-[10px]">{k}</dt>
    <dd className="mt-0.5 text-[14.5px] text-[#fff3dc]">{v}</dd>
  </div>
);

const Outcome = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => {
  if (p.state === "sold") {
    const tc = helpers.teamColour(p.teamName);
    return (
      <div
        className="relative mt-5 overflow-hidden rounded-[18px] border border-[#e8b64c]/55 p-4"
        style={{
          background: `radial-gradient(ellipse 70% 140% at 0% 50%, rgba(${rgb(tc)},0.38), transparent 70%), linear-gradient(180deg, rgba(84,14,40,0.9), rgba(40,8,26,0.92))`,
        }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span
            className="ut-cart p-[1.5px]"
            style={{
              ["--ut-notch" as string]: "16px",
              background: "linear-gradient(90deg,#e8b64c,#f6d58b 50%,#e8b64c)",
            }}
          >
            <span
              className="ut-cart block px-7 py-0.5"
              style={{
                ["--ut-notch" as string]: "15px",
                background:
                  "radial-gradient(ellipse 80% 140% at 50% 0%, #6a1636, #2a0716 75%)",
              }}
            >
              <span className="ut-display block text-[1.7rem] uppercase leading-[1.2] tracking-[0.08em] text-[#ffe3a3]">
                Sold
              </span>
            </span>
          </span>
          <div className="min-w-[9rem] flex-1">
            <div className="text-[12px] italic text-[#f6d58b]/80">to</div>
            <div
              className="uts-break text-[16px] font-semibold leading-snug"
              style={{ color: glow(tc) }}
            >
              {p.teamName}
            </div>
          </div>
          <div className="ml-auto text-right">
            <div className="uts-cap !text-[10px]">For</div>
            <div className="ut-display ut-num text-[2.1rem] leading-none text-[#ffe3a3]">
              {helpers.formatPts(p.amtSold ?? 0)}{" "}
              <span className="text-[0.5em] text-[#e8b64c]">Pts</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const unsold = p.state === "unsold";
  return (
    <div
      className="mt-5 flex items-center gap-4 rounded-[18px] border p-4"
      style={
        unsold
          ? {
              borderColor: "rgba(200,194,220,0.4)",
              background:
                "linear-gradient(180deg, rgba(40,34,64,0.9), rgba(20,16,36,0.92))",
            }
          : {
              borderColor: "rgba(251,191,36,0.5)",
              background:
                "linear-gradient(180deg, rgba(84,14,40,0.85), rgba(40,8,26,0.9))",
            }
      }
    >
      <Diya lit={!unsold} size={52} />
      <div className="min-w-0">
        <div
          className={`ut-display text-[1.7rem] leading-tight ${unsold ? "text-[#e4dff0]" : "text-[#ffe3a3]"}`}
        >
          {STATE_LABEL[p.state]}
        </div>
        <div className="text-[14px] text-[#fff3dc]/80">
          {unsold ? "Passed over at" : "Opens at"} base price{" "}
          <span className="ut-num font-semibold text-[#fff3dc]">
            {helpers.formatPts(p.basePrice)} Pts
          </span>
        </div>
      </div>
    </div>
  );
};

export const PlayerPanel = ({
  selectedPlayer: p,
  helpers,
  motionOn,
}: PageProps) => (
  <AnimatePresence>
    {p && (
      <motion.div
        key="uts-panel"
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#12030a]/75 p-3 pb-[92px] backdrop-blur-[3px] sm:items-center sm:p-6 sm:pb-[92px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.25 } }}
        onClick={() => helpers.openPlayer(null)}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${p.name}, player details`}
          className="ut-scroll relative max-h-[calc(100dvh-110px)] w-full max-w-3xl overflow-y-auto overflow-x-hidden rounded-[26px] border border-[#e8b64c]/60"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 22% 30%, rgba(160,28,62,0.55), transparent 70%), radial-gradient(ellipse 60% 60% at 100% 0%, rgba(46,30,120,0.5), transparent 70%), linear-gradient(170deg, #4a0c22, #2b0716 55%, #1a0b30)",
            boxShadow:
              "inset 0 0 0 6px rgba(20,4,12,0.4), inset 0 0 0 7px rgba(232,182,76,0.22), 0 40px 80px -30px rgba(0,0,0,0.85)",
          }}
          initial={{ opacity: 0, y: 46, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{
            opacity: 0,
            y: 30,
            scale: 0.97,
            transition: { duration: 0.22 },
          }}
          transition={{ duration: 0.5, ease: EASE }}
          onClick={(e) => e.stopPropagation()}
        >
          <MiniGarland
            className="pointer-events-none absolute inset-x-8 top-1 h-5 w-[calc(100%-4rem)]"
            count={36}
          />
          <MehndiCorner className="pointer-events-none absolute bottom-3 left-3 h-12 w-12 -rotate-90 opacity-70" />
          <MehndiCorner className="pointer-events-none absolute bottom-3 right-3 h-12 w-12 rotate-180 opacity-70" />
          <button
            type="button"
            onClick={() => helpers.openPlayer(null)}
            aria-label="Close player details"
            className="absolute right-3 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#e8b64c]/55 bg-[#2a0716]/90 text-[#f6d58b] transition-colors hover:bg-[#5a1230] hover:text-[#fff3dc]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6 L18 18 M18 6 L6 18" />
            </svg>
          </button>

          <div className="grid gap-6 px-5 pb-8 pt-12 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-8 sm:px-8 sm:pt-14">
            <div className="relative mx-auto w-[9.5rem] pt-6 sm:w-full sm:pt-8">
              <motion.div
                className="pointer-events-none absolute left-1/2 top-[52%]"
                style={{
                  width: "190%",
                  aspectRatio: "1",
                  x: "-50%",
                  y: "-50%",
                }}
                initial={{ scale: 0.3, rotate: -120, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ duration: 1.1, ease: [0.16, 0.84, 0.3, 1] }}
              >
                <div className={`h-full w-full ${motionOn ? "ut-spin" : ""}`}>
                  <Mandala
                    className="h-full w-full"
                    style={{ opacity: 0.38 }}
                  />
                </div>
              </motion.div>
              <Jharokha
                p={p}
                helpers={helpers}
                accent={
                  p.state === "sold"
                    ? helpers.teamColour(p.teamName)
                    : undefined
                }
                className="aspect-[4/5] w-full"
                initialsClassName="text-[3.6rem]"
              />
            </div>

            <div className="relative min-w-0">
              <div className="flex flex-wrap gap-2 pr-12 text-[14px]">
                <span className="ut-chip ut-num">
                  No. {p.auctionSerialNumber}
                </span>
                {p.playerCategory && (
                  <span className="ut-chip">{p.playerCategory}</span>
                )}
                {p.skill && <span className="ut-chip">{p.skill}</span>}
              </div>
              <h2 className="ut-display ut-balance uts-break mt-3 text-[clamp(2rem,5vw,2.9rem)] leading-[1.05] text-[#fff3dc]">
                {p.name}
              </h2>
              {joinParts([p.age ? `${p.age} yrs` : "", p.city]) && (
                <div className="mt-1 text-[15px] text-[#f6d58b]/85">
                  {joinParts([p.age ? `${p.age} yrs` : "", p.city])}
                </div>
              )}
              <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {p.battingStyle && <Fact k="Batting" v={p.battingStyle} />}
                {p.bowlingStyle && <Fact k="Bowling" v={p.bowlingStyle} />}
                {p.form && <Fact k="Form" v={p.form} />}
                <Fact
                  k="Base price"
                  v={
                    <span className="ut-num">
                      {helpers.formatPts(p.basePrice)} Pts
                    </span>
                  }
                />
              </dl>
              <Outcome p={p} helpers={helpers} />
            </div>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
