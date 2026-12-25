import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type {
  PageProps,
  SiteHelpers,
  SitePlayer,
  SiteTeam,
  TournamentStatus,
} from "../../contract";
import { STATE_LABEL } from "../../kit";
import "./hologram-site.css";

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const ACCENT = "#22d3ee";
export const AMBER = "#f59e0b";
export const RED = "#ef4444";
export const SLATE = "#94a3b8";
export const FONTS = [
  "Orbitron:wght@500;700;900",
  "Rajdhani:wght@500;600;700",
  "Share+Tech+Mono",
];

export const pad = (n: number, w = 3) =>
  String(Math.max(0, Math.round(n || 0))).padStart(w, "0");
/** Team colour as CSS custom properties, read by the stylesheet. */
export const tc = (hex: string): CSSProperties =>
  ({
    ["--tc" as string]: hex,
    ["--tc-rgb" as string]: rgb(hex),
  }) as CSSProperties;
export const vars = (o: Record<string, string | number>) => o as CSSProperties;
/** Cards past this index skip the entrance, so a 300-player grid doesn't stagger forever. */
export const STAGGER_MAX = 24;
/** "Icon" / "Cat A", or "" when the player has no category. */
export const catLabel = (c: string) =>
  !c ? "" : c === "Icon" ? "Icon" : `Cat ${c}`;
/** Stagger delay for entrance i, capped so long grids don't crawl in. */
export const delay = (i: number, base = 0, step = 0.045) =>
  vars({ "--d": `${(base + Math.min(i, 14) * step).toFixed(3)}s` });

export const STATUS: Record<
  TournamentStatus,
  { label: string; short: string; colour: string }
> = {
  live: { label: "Live // Auction in progress", short: "Live", colour: RED },
  upcoming: {
    label: "Scheduled // Awaiting auction",
    short: "Scheduled",
    colour: AMBER,
  },
  completed: {
    label: "Archived // Auction complete",
    short: "Archived",
    colour: SLATE,
  },
};

/* ── Small pieces ─────────────────────────────────────────────────────── */

export const Corners = ({ colour, len }: { colour?: string; len?: number }) => (
  <span
    aria-hidden
    className="hs-corners"
    style={
      {
        ...(colour ? { ["--cc" as string]: colour } : {}),
        ...(len ? { ["--cl" as string]: `${len}px` } : {}),
      } as CSSProperties
    }
  />
);

export const LockBr = ({ big, colour }: { big?: boolean; colour?: string }) => (
  <span
    aria-hidden
    className="hs-lockbr"
    data-big={big ? "true" : undefined}
    style={colour ? tc(colour) : undefined}
  >
    <i />
    <i />
    <i />
    <i />
  </span>
);

export const MiniMark = ({ size = 34 }: { size?: number }) => (
  <svg
    viewBox="0 0 40 40"
    width={size}
    height={size}
    aria-hidden
    className="flex-none"
  >
    <circle cx="20" cy="20" r="17" className="hs-s-dim" strokeWidth="1" />
    <path
      d="M20 1v8M20 31v8M1 20h8M31 20h8"
      className="hs-s-hot"
      strokeWidth="1.5"
    />
    <g className="hs-spin-c">
      <circle
        cx="20"
        cy="20"
        r="9"
        className="hs-s-hot"
        strokeWidth="1.5"
        strokeDasharray="10 4"
      />
    </g>
    <circle cx="20" cy="20" r="2.5" className="hs-f-hot" />
  </svg>
);

export const Chevron = ({ dir = "left" }: { dir?: "left" | "right" }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    aria-hidden
    style={{ transform: dir === "right" ? "scaleX(-1)" : undefined }}
  >
    <path
      d="M10 2 4 8l6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path d="M14 8H5" stroke="currentColor" strokeWidth="1" opacity="0.6" />
  </svg>
);

export const Chip = ({
  k,
  v,
  colour,
  live,
}: {
  k?: string;
  v: ReactNode;
  colour?: string;
  live?: boolean;
}) => (
  <span
    className="hs-chip"
    style={
      colour
        ? { borderColor: `rgba(${rgb(colour)}, 0.55)`, color: colour }
        : undefined
    }
  >
    {live && <span className="hs-rec" />}
    {k && <span>{k}</span>}
    <b style={colour ? { color: colour } : undefined}>{v}</b>
  </span>
);

export const StatusChip = ({ status }: { status: TournamentStatus }) => {
  const s = STATUS[status];
  return (
    <span
      className="hs-chip"
      style={{
        borderColor: `rgba(${rgb(s.colour)}, 0.6)`,
        color: status === "completed" ? "#cbd5e1" : s.colour,
        background: `rgba(${rgb(s.colour)}, 0.1)`,
      }}
    >
      {status === "live" ? (
        <span className="hs-rec" />
      ) : (
        <span className="hs-diamond" style={tc(s.colour)} />
      )}
      {s.short}
    </span>
  );
};

export const SectionHead = ({
  children,
  right,
  className = "",
}: {
  children: ReactNode;
  right?: ReactNode;
  className?: string;
}) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <span className="hs-label min-w-0 truncate">{children}</span>
    <span className="hs-ruler" />
    {right && <span className="flex-none">{right}</span>}
  </div>
);

export const Rail = ({
  value,
  colour,
  seg = 10,
  className = "",
  d,
}: {
  value: number;
  colour?: string;
  seg?: number;
  className?: string;
  d?: number;
}) => (
  <div
    className={`hs-rail ${className}`}
    style={{ ...(colour ? tc(colour) : {}), ...vars({ "--seg": `${seg}px` }) }}
    role="presentation"
  >
    <div
      className="hs-rail-fill"
      style={{
        transform: `scaleX(${Math.max(0, Math.min(1, value))})`,
        ...(d !== undefined ? vars({ "--d": `${d}s` }) : {}),
      }}
    />
  </div>
);

/** One pip per squad slot, filled up to n. */
export const Pips = ({
  n,
  max,
  colour,
}: {
  n: number;
  max: number;
  colour: string;
}) => (
  <div
    className="hs-pips"
    style={{
      ...tc(colour),
      gridTemplateColumns: `repeat(${Math.max(1, max)}, minmax(0, 1fr))`,
    }}
    aria-hidden
  >
    {Array.from({ length: Math.max(1, max) }).map((_, i) => (
      <i key={i} data-on={i < n ? "true" : undefined} />
    ))}
  </div>
);

export const Readout = ({
  label,
  value,
  unit,
  size = "clamp(1.25rem, 2.2vw, 1.9rem)",
  children,
  style,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  size?: string;
  children?: ReactNode;
  style?: CSSProperties;
}) => (
  <div className="hs-readout" style={style}>
    <div className="hs-label">{label}</div>
    <div className="hs-readout-v" style={{ fontSize: size }}>
      {value}
      {unit && <small>{unit}</small>}
    </div>
    {children}
  </div>
);

export const TeamBadge = ({
  team,
  helpers,
  size = 48,
}: {
  team: Pick<SiteTeam, "name" | "short">;
  helpers: SiteHelpers;
  size?: number;
}) => (
  <span
    className="hs-badge"
    style={{
      ...tc(helpers.teamColour(team)),
      width: size,
      height: size * 0.88,
      fontSize: Math.round(size * 0.3),
    }}
    aria-hidden
  >
    <span className="hs-badge-hex" />
    <span className="relative">{team.short}</span>
  </span>
);

/** The face as a hologram: photo, cyan tint and scanlines. Fills its parent. */
export const HoloPhoto = ({
  p,
  helpers,
  initialsClassName = "hs-initials",
  noImgLabel = true,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  initialsClassName?: string;
  noImgLabel?: boolean;
}) => {
  const src = helpers.photoUrl(p);
  return (
    <>
      <PlayerPhoto
        player={p}
        src={src}
        masked={false}
        initialsClassName={initialsClassName}
      />
      {!src && noImgLabel && <div className="hs-noimg">No image on file</div>}
      <div className="hs-tint" />
      <div className="hs-lines" />
    </>
  );
};

/* ── Reticle around a round portrait ──────────────────────────────────── */

const C = 100;
const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
};
const ticks = (
  r: number,
  count: number,
  short: number,
  long: number,
  every: number,
) => {
  let d = "";
  for (let i = 0; i < count; i++) {
    const deg = (i / count) * 360;
    const len = i % every === 0 ? long : short;
    const [x1, y1] = polar(r, deg);
    const [x2, y2] = polar(r - len, deg);
    d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return d;
};
const arc = (r: number, from: number, to: number) => {
  const [x1, y1] = polar(r, from);
  const [x2, y2] = polar(r, to);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
const TICKS_OUTER = ticks(98, 90, 2.5, 7, 6);
const QUARTERS = [
  arc(86, -35, 35),
  arc(86, 55, 125),
  arc(86, 145, 215),
  arc(86, 235, 305),
].join("");

export const Rings = ({
  colour = ACCENT,
  tag,
  children,
  thin,
}: {
  colour?: string;
  tag?: string;
  children?: ReactNode;
  thin?: boolean;
}) => {
  const rawId = useId();
  const arcId = `hsarc${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="hs-ring" style={tc(colour)}>
      <svg viewBox="-8 -8 216 216" aria-hidden>
        <defs>
          <path
            id={arcId}
            d={`M ${C - 104} ${C} A 104 104 0 0 1 ${C + 104} ${C}`}
          />
        </defs>
        <g className="hs-spin-a">
          <path d={TICKS_OUTER} className="hs-s-mid" strokeWidth="0.8" />
        </g>
        <circle
          cx={C}
          cy={C}
          r="92"
          className="hs-s-dim hs-draw"
          strokeWidth="0.7"
          pathLength={1}
        />
        <g className="hs-spin-b">
          <circle
            cx={C}
            cy={C}
            r="89"
            className="hs-s-hot"
            strokeWidth="1"
            strokeDasharray="32 7 3 7"
            opacity="0.75"
          />
        </g>
        <g className="hs-spin-c">
          <path
            d={QUARTERS}
            className="hs-s-team"
            strokeWidth={thin ? 2 : 3}
            opacity="0.95"
          />
        </g>
        <circle
          cx={C}
          cy={C}
          r="76"
          className="hs-s-hot hs-draw"
          strokeWidth="1.1"
          pathLength={1}
          style={vars({ "--d": "0.2s" })}
        />
        <path
          d={`M${C} -6V4M${C} 196V206M-6 ${C}H4M196 ${C}H206`}
          className="hs-s-hot"
          strokeWidth="1.4"
        />
        {tag && !thin && (
          <text className="hs-svgtxt" fontSize="6.5">
            <textPath href={`#${arcId}`} startOffset="8%">
              BIOMETRIC SCAN // {tag} // SIGNAL LOCK
            </textPath>
          </text>
        )}
      </svg>
      <div className="hs-ring-portrait">{children}</div>
    </div>
  );
};

/* ── Player card ──────────────────────────────────────────────────────── */

export const PlayerCard = ({
  p,
  helpers,
  i = 0,
  rank,
}: {
  p: SitePlayer;
  helpers: SiteHelpers;
  i?: number;
  rank?: number;
}) => {
  const colour =
    p.state === "sold"
      ? helpers.teamColour(p.teamName)
      : p.state === "unsold"
        ? SLATE
        : ACCENT;
  return (
    <button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      className={`hs-pcard${i < STAGGER_MAX ? " hs-rise" : ""}`}
      style={{
        ...tc(colour),
        ...(i < STAGGER_MAX ? delay(i, 0.1, 0.035) : {}),
      }}
      aria-label={`${p.name}, ${p.state === "sold" ? `sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : `${STATE_LABEL[p.state]}, base ${helpers.formatPts(p.basePrice)} Pts`}`}
    >
      <div className="hs-pcard-shell hs-chamfer">
        {p.state === "sold" && <span className="hs-pcard-edge" />}
        <div className="hs-pcard-photo">
          <HoloPhoto p={p} helpers={helpers} />
          <span className="hs-pcard-id">
            {rank ? `#${rank}` : `ID ${pad(p.auctionSerialNumber)}`}
          </span>
          {p.playerCategory && (
            <span
              className="hs-pcard-cat"
              data-icon={p.playerCategory === "Icon" ? "true" : undefined}
            >
              {catLabel(p.playerCategory)}
            </span>
          )}
          <svg
            className="hs-pcard-cross"
            viewBox="0 0 100 115"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              d="M50 30v10M50 70v10M28 55h10M62 55h10"
              stroke="var(--tc)"
              strokeWidth="0.8"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx="50"
              cy="55"
              r="22"
              fill="none"
              stroke="var(--tc)"
              strokeWidth="0.6"
              strokeDasharray="4 3"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span className="hs-sheen" />
        </div>
        <div className="hs-pcard-body">
          {p.skill && (
            <div
              className="hs-label truncate"
              style={{ fontSize: 10.5, letterSpacing: "0.16em" }}
            >
              {p.skill}
            </div>
          )}
          <div className="hs-pcard-name">{p.name}</div>
          <div className="hs-pcard-out">
            {p.state === "sold" ? (
              <>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="hs-diamond" />
                  <span
                    className="truncate font-semibold uppercase"
                    style={{
                      color: colour,
                      fontSize: 13.5,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {p.teamName}
                  </span>
                </span>
                <span className="hs-price" style={{ fontSize: 15 }}>
                  {helpers.formatPts(p.amtSold ?? 0)}
                  <small>PTS</small>
                </span>
              </>
            ) : (
              <>
                <span
                  className="hs-label"
                  style={{
                    color: p.state === "unsold" ? "#cbd5e1" : "#a5f3fc",
                    fontSize: 10.5,
                    letterSpacing: "0.16em",
                  }}
                >
                  {STATE_LABEL[p.state]}
                </span>
                <span
                  className="hs-label"
                  style={{ fontSize: 10.5, letterSpacing: "0.12em" }}
                >
                  Base <b>{helpers.formatPts(p.basePrice)}</b>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </button>
  );
};

/* ── Search field ─────────────────────────────────────────────────────── */

export const SearchField = ({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) => (
  <label className="hs-field hs-chamfer" style={vars({ "--ch": "10px" })}>
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      aria-hidden
      className="flex-none"
      style={{ color: ACCENT }}
    >
      <circle
        cx="9"
        cy="9"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M9 1v3M9 14v3M1 9h3M14 9h3"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="m13.5 13.5 5 5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
    <span className="hs-label hidden flex-none sm:inline">Scan //</span>
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      autoComplete="off"
      spellCheck={false}
    />
    {value && (
      <button
        type="button"
        className="hs-clear"
        onClick={() => onChange("")}
        aria-label="Clear search"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path
            d="M2 2l10 10M12 2 2 12"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      </button>
    )}
  </label>
);

export const Empty = ({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
}) => (
  <div className="hs-empty hs-panel hs-fade mt-6">
    <Corners />
    <div className="w-28 opacity-80">
      <Rings colour={SLATE} thin>
        <div
          className="flex h-full w-full items-center justify-center hs-display text-xl"
          style={{ color: SLATE }}
        >
          ∅
        </div>
      </Rings>
    </div>
    <div className="hs-display mt-4 text-lg font-bold uppercase tracking-[0.12em] text-white">
      {title}
    </div>
    <div className="hs-label mt-2 max-w-sm">{sub}</div>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/* ── Backdrop + shell ─────────────────────────────────────────────────── */

const Backdrop = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0">
    <div className="hs-bg absolute inset-0" />
    <div className="hs-grid absolute inset-0" />
    <div className="hs-scanwrap absolute inset-0">
      <div className="hs-scanlines" />
      <div className="hs-sweepline" />
    </div>
    <div className="hs-vignette absolute inset-0" />
  </div>
);

type NavKey = "tournaments" | "players" | "teams";

const Header = ({
  helpers,
  active,
  tournamentName,
}: {
  helpers: SiteHelpers;
  active: NavKey | null;
  tournamentName: string;
}) => {
  const items: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <header className="hs-header">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 px-3 sm:px-6">
        <button
          type="button"
          onClick={helpers.go.tournaments}
          className="hs-brand"
          aria-label="CricBid, all tournaments"
        >
          <MiniMark size={32} />
          <span className="flex flex-col items-start leading-none">
            <span className="hs-display text-[15px] font-black tracking-[0.18em]">
              CRICBID
            </span>
            <span className="hs-label mt-1 hidden text-[9.5px] sm:block">
              Command net // public feed
            </span>
          </span>
        </button>
        <nav aria-label="Main" className="-mr-2 flex items-center sm:mr-0">
          {items.map(([k, label, go]) => (
            <button
              key={k}
              type="button"
              onClick={() => go()}
              className="hs-navbtn"
              aria-current={active === k ? "page" : undefined}
            >
              <LockBr />
              {label}
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <span className="hs-label max-w-[260px] truncate">
            Channel // <b>{tournamentName}</b>
          </span>
          <Chip k="Uplink" v="Stable" live />
        </div>
      </div>
    </header>
  );
};

export const Shell = ({
  props,
  active,
  children,
}: {
  props: PageProps;
  active: NavKey | null;
  children: ReactNode;
}) => {
  useGoogleFonts(FONTS);
  return (
    <div className={`ths-hologram${props.motionOn ? "" : " hs-still"}`}>
      <Backdrop />
      <Header
        helpers={props.helpers}
        active={active}
        tournamentName={props.data.tournament.name}
      />
      <main className="relative z-10 mx-auto max-w-[1400px] px-3 pb-28 pt-5 sm:px-6 sm:pt-8">
        {children}
      </main>
      <PlayerPanel {...props} />
    </div>
  );
};

/** Page title block: a mono kicker, an Orbitron headline, an optional side. */
export const PageTitle = ({
  kicker,
  title,
  sub,
  side,
}: {
  kicker: ReactNode;
  title: string;
  sub?: ReactNode;
  side?: ReactNode;
}) => (
  <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
    <div className="min-w-0">
      <div className="hs-label hs-fade">{kicker}</div>
      <h1
        className="hs-h1 hs-glow hs-boot mt-3"
        style={{
          fontSize: "clamp(2rem, 5.4vw, 4.2rem)",
          ...vars({ "--d": "0.05s" }),
        }}
      >
        {title}
      </h1>
      {sub && (
        <div
          className="hs-fade mt-3 text-[17px] font-semibold uppercase tracking-wide"
          style={{ color: "#a5f3fc", ...vars({ "--d": "0.2s" }) }}
        >
          {sub}
        </div>
      )}
    </div>
    {side}
  </div>
);

/* ── Player panel (target dossier) ────────────────────────────────────── */

const PlayerPanel = ({
  selectedPlayer: p,
  helpers,
  data,
  motionOn,
}: PageProps) => {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const team = p?.teamId
    ? data.teams.find((t) => t._id === p.teamId)
    : undefined;
  const colour = p
    ? p.state === "sold"
      ? helpers.teamColour(p.teamName)
      : p.state === "unsold"
        ? SLATE
        : ACCENT
    : ACCENT;
  const wide =
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 768px)").matches;
  const off = wide ? { x: 70, opacity: 0 } : { y: 70, opacity: 0 };
  // Only the facts this player actually has; real players often have none of them.
  const facts: [string, string][] = p
    ? (
        [
          ["Age", p.age ? `${p.age} yrs` : ""],
          ["City", p.city],
          ["Batting", p.battingStyle],
          ["Bowling", p.bowlingStyle],
          ["Form", p.form],
        ] as [string, string | undefined][]
      ).filter((r): r is [string, string] => Boolean(r[1]))
    : [];

  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="hs-panel"
          className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <button
            type="button"
            aria-label="Close player details"
            tabIndex={-1}
            className="absolute inset-0 cursor-default"
            style={{
              background: "rgba(1, 5, 12, 0.72)",
              backdropFilter: "blur(3px)",
            }}
            onClick={() => helpers.openPlayer(null)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name} — player details`}
            className="hs-dossier relative flex max-h-[90vh] w-full flex-col overflow-y-auto md:h-full md:max-h-none md:w-[480px]"
            style={tc(colour)}
            initial={motionOn ? off : false}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={motionOn ? off : { opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span className="hs-dossier-edge" />
            <div className="flex items-center justify-between gap-3 px-5 pt-4">
              <span className="hs-label">
                Target dossier // <b>ID {pad(p.auctionSerialNumber)}</b>
              </span>
              <button
                ref={closeRef}
                type="button"
                className="hs-x"
                onClick={() => helpers.openPlayer(null)}
                aria-label="Close"
              >
                <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden>
                  <path
                    d="M2 2l10 10M12 2 2 12"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>

            <div className="flex flex-col items-center px-5 pt-3">
              <motion.div
                key={p._id}
                className="w-[min(62vw,250px)]"
                initial={
                  motionOn ? { scale: 0.85, rotate: -12, opacity: 0 } : false
                }
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.2, 0.9, 0.2, 1] }}
              >
                <Rings colour={colour} tag={`ID ${pad(p.auctionSerialNumber)}`}>
                  <HoloPhoto
                    p={p}
                    helpers={helpers}
                    initialsClassName="hs-initials hs-initials-lg"
                  />
                </Rings>
              </motion.div>
            </div>

            <div className="px-5 pb-6 pt-2">
              {(p.playerCategory || p.skill) && (
                <div className="flex flex-wrap items-center gap-2">
                  {p.playerCategory && (
                    <Chip
                      v={catLabel(p.playerCategory)}
                      colour={p.playerCategory === "Icon" ? AMBER : ACCENT}
                    />
                  )}
                  {p.skill && <Chip k="Role" v={p.skill} />}
                </div>
              )}
              <div className="hs-mask mt-3" key={`n${p._id}`}>
                <h2
                  className="hs-name"
                  style={{
                    fontSize:
                      p.name.length > 18
                        ? "clamp(1.9rem, 7vw, 2.4rem)"
                        : "clamp(2.2rem, 8vw, 3rem)",
                  }}
                >
                  <span className="hs-name-in">{p.name}</span>
                </h2>
                <span className="hs-wipe" />
              </div>

              {facts.length > 0 && (
                <div className="mt-4">
                  {facts.map(([k, v], i) => (
                    <div
                      key={k}
                      className="hs-callout hs-rise"
                      style={delay(i, 0.25, 0.05)}
                    >
                      <span>{pad(i + 1, 2)}</span>
                      <span className="hs-label">{k}</span>
                      <span />
                      <span className="hs-callout-v">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              <div
                className="hs-outcome hs-chamfer hs-rise mt-5"
                data-kind={p.state}
                style={{ ...tc(colour), ...delay(0, 0.55) }}
              >
                {p.state === "sold" ? (
                  <>
                    <div className="hs-outcome-title">
                      Acquisition confirmed
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      {team && (
                        <TeamBadge team={team} helpers={helpers} size={44} />
                      )}
                      <div className="min-w-0">
                        <div className="hs-label">Assigned to</div>
                        <div
                          className="truncate text-xl font-bold uppercase leading-tight"
                          style={{ color: colour }}
                        >
                          {p.teamName}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span
                        className="hs-big-price"
                        style={{ fontSize: "clamp(2.2rem, 9vw, 3rem)" }}
                      >
                        {helpers.formatPts(p.amtSold ?? 0)}
                      </span>
                      <span className="hs-label" style={{ fontSize: 13 }}>
                        Pts
                      </span>
                      <span className="hs-label ml-auto">
                        Base <b>{helpers.formatPts(p.basePrice)}</b>
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="hs-outcome-title">
                      {p.state === "unsold"
                        ? "No acquisition // returned to pool"
                        : "Awaiting bid // in the pool"}
                    </div>
                    <div className="hs-label mt-2">{STATE_LABEL[p.state]}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="hs-label">Base price</span>
                      <span
                        className="hs-big-price"
                        style={{
                          fontSize: "clamp(1.8rem, 7vw, 2.4rem)",
                          color: p.state === "unsold" ? "#cbd5e1" : "#fff",
                        }}
                      >
                        {helpers.formatPts(p.basePrice)}
                      </span>
                      <span className="hs-label" style={{ fontSize: 13 }}>
                        Pts
                      </span>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                className="hs-btn mt-5 w-full"
                data-ghost="true"
                onClick={() => helpers.openPlayer(null)}
              >
                Close dossier
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
