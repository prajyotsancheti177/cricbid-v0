import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, initials, rgb } from "../../kit";

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const ACCENT = "#22d3ee";
export const AMBER = "#f59e0b";
export const RED = "#ef4444";
export const FONTS = ["Orbitron:wght@500;700;900", "Rajdhani:wght@500;600;700", "Share+Tech+Mono"];

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);
export const pad = (n: number, w = 3) => String(Math.max(0, Math.round(n || 0))).padStart(w, "0");
/** Team colour as CSS custom properties, read by the stylesheet. */
export const tc = (hex: string): CSSProperties => ({ ["--tc" as string]: hex, ["--tc-rgb" as string]: rgb(hex) }) as CSSProperties;

export const Corners = ({ colour, len }: { colour?: string; len?: number }) => (
  <span
    aria-hidden
    className="hl-corners"
    style={{ ...(colour ? { ["--cc" as string]: colour } : {}), ...(len ? { ["--cl" as string]: `${len}px` } : {}) } as CSSProperties}
  />
);

/** The fixed backdrop: deep blue, faint grid, drifting scanlines, vignette. */
export const Backdrop = ({ fixed = false }: { fixed?: boolean }) => {
  const pos = fixed ? "fixed" : "absolute";
  return (
    <div aria-hidden className={`pointer-events-none ${pos} inset-0`}>
      <div className="hl-bg absolute inset-0" />
      <div className="hl-grid absolute inset-0" />
      <div className="hl-scanwrap absolute inset-0">
        <div className="hl-scanlines" />
      </div>
      <div className="hl-vignette absolute inset-0" />
    </div>
  );
};

/* ── Fixed 1920×1080 stage, scaled to fit the window ──────────────────── */

const fit = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));

export const Stage = ({ children }: { children: ReactNode }) => {
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const on = () => setScale(fit());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div
      data-stage=""
      className="absolute left-1/2 top-1/2 overflow-hidden"
      style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: "50% 50%" }}
    >
      {children}
    </div>
  );
};

/* ── Reticle geometry ─────────────────────────────────────────────────── */

const C = 200;
const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
};
const ticks = (r: number, count: number, short: number, long: number, every: number) => {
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
const TICKS_OUTER = ticks(196, 120, 4, 12, 10);
const TICKS_INNER = ticks(160, 60, 3, 3, 1);
const QUARTERS = [arc(170, -35, 35), arc(170, 55, 125), arc(170, 145, 215), arc(170, 235, 305)].join("");
const CROSS = [
  [C, -16, C, 4],
  [C, 396, C, 416],
  [-16, C, 4, C],
  [396, C, 416, C],
];

/** A tiny reticle used as a logo mark / bullet. */
export const MiniMark = ({ size = 34 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className="flex-none">
    <circle cx="20" cy="20" r="17" className="hl-s-dim" strokeWidth="1" />
    <path d="M20 1v8M20 31v8M1 20h8M31 20h8" className="hl-s-hot" strokeWidth="1.5" />
    <circle cx="20" cy="20" r="9" className="hl-s-hot" strokeWidth="1.5" strokeDasharray="10 4" />
    <circle cx="20" cy="20" r="2.5" className="hl-f-hot" />
  </svg>
);

/* ── The targeting scope around the player portrait ───────────────────── */

interface ReticleProps {
  player: Player;
  helpers: StageHelpers;
  colour: string;
  pulseKey?: number | null;
  pulseDown?: boolean;
  motionOn: boolean;
  tag?: string;
}

export const Reticle = ({ player, helpers, colour, pulseKey, pulseDown, motionOn, tag }: ReticleProps) => {
  const rawId = useId();
  const arcId = `hlarc${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const src = helpers.photoUrl(player);
  return (
    <div className="hl-reticle" style={tc(colour)}>
      <svg viewBox="-20 -20 440 440" className="hl-reticle-svg" aria-hidden>
        <defs>
          <path id={arcId} d={`M ${C - 208} ${C} A 208 208 0 0 1 ${C + 208} ${C}`} />
        </defs>
        <g className="hl-reticle-in">
          <g className="hl-spin-a">
            <path d={TICKS_OUTER} className="hl-s-mid" strokeWidth="1.2" />
          </g>
          <circle cx={C} cy={C} r="184" className="hl-s-dim hl-draw" strokeWidth="1" pathLength={1} style={{ ["--d" as string]: "0.1s" } as CSSProperties} />
          <g className="hl-spin-b">
            <circle cx={C} cy={C} r="178" className="hl-s-hot" strokeWidth="1.5" strokeDasharray="64 14 6 14" opacity="0.75" />
          </g>
          <g className="hl-spin-c">
            <path d={QUARTERS} className="hl-s-team" strokeWidth="4" opacity="0.9" />
          </g>
          <path d={TICKS_INNER} className="hl-s-dim" strokeWidth="1" />
          <circle cx={C} cy={C} r="151" className="hl-s-hot hl-draw" strokeWidth="1.6" pathLength={1} style={{ ["--d" as string]: "0.25s", ["--dur" as string]: "1.1s" } as CSSProperties} />
          {CROSS.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="hl-s-hot" strokeWidth="2" />
          ))}
          {/* Triangles pointing in at N / E / S / W */}
          <path d={`M${C - 6} ${C - 192}L${C + 6} ${C - 192}L${C} ${C - 182}Z M${C - 6} ${C + 192}L${C + 6} ${C + 192}L${C} ${C + 182}Z`} className="hl-f-hot" />
          <text className="hl-svgtxt" fontSize="10">
            <textPath href={`#${arcId}`} startOffset="6%">
              BIOMETRIC SCAN // {tag ?? "PROFILE"} // SIGNAL LOCK
            </textPath>
          </text>
          <text x={C + 214} y={C + 22} className="hl-svgtxt" fontSize="9" textAnchor="end">090</text>
          <text x={C - 214} y={C + 22} className="hl-svgtxt" fontSize="9">270</text>
          <text x={C + 8} y={C + 216} className="hl-svgtxt" fontSize="9">180</text>
        </g>
      </svg>
      <div className="hl-portrait">
        <PlayerPhoto player={player} src={src} masked={helpers.masked(player)} initialsClassName="hl-initials" />
        {!src && <div className="hl-noimg">No image on file</div>}
        <div className="hl-portrait-tint" />
        <div className="hl-portrait-lines" />
        <div className="hl-shutter" />
        <div className="hl-beam" />
      </div>
      {pulseKey != null && motionOn && (
        <motion.div
          key={pulseKey}
          className="hl-pulse-ring"
          style={pulseDown ? { borderColor: "#64748b" } : undefined}
          initial={{ scale: 0.95, opacity: 0.95 }}
          animate={{ scale: 1.22, opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        />
      )}
    </div>
  );
};

/* ── Data callouts with leader lines ──────────────────────────────────── */

export interface Callout {
  label: string;
  value: string;
}

export const profileCallouts = (model: StageModel, helpers: StageHelpers): Callout[] => {
  const p = model.player;
  if (!p) return [];
  return [
    { label: "Role", value: p.skill || "—" },
    { label: "Class", value: p.playerCategory ? `Cat ${p.playerCategory}` : "—" },
    { label: "Age", value: p.age ? `${p.age} yrs` : "—" },
    { label: "Base value", value: `${helpers.formatPts(model.openingBid)} Pts` },
  ];
};

// Ring anchor angles and row heights for the four callouts (viewBox units).
const CO_ANGLES = [-58, -20, 20, 58];
const CO_ROWS = [46, 150, 254, 358];

/** Reticle + four callouts on its right, in one 760×440 drawing. */
export const Scope = (props: ReticleProps & { callouts: Callout[] }) => {
  const { callouts } = props;
  return (
    <div className="relative w-full" style={{ aspectRatio: "760 / 440" }}>
      <svg viewBox="-20 -20 760 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        {callouts.slice(0, 4).map((c, i) => {
          const [ax, ay] = polar(194, CO_ANGLES[i]);
          const y = CO_ROWS[i];
          const ex = 438;
          const d0 = 0.55 + i * 0.09;
          return (
            <g key={c.label}>
              <circle cx={ax} cy={ay} r="3.5" className="hl-f-hot hl-fade" style={{ ["--d" as string]: `${d0}s` } as CSSProperties} />
              <path
                d={`M${ax.toFixed(1)} ${ay.toFixed(1)}L${ex} ${y}L478 ${y}`}
                className="hl-s-mid hl-draw"
                strokeWidth="1.2"
                pathLength={1}
                style={{ ["--d" as string]: `${d0}s`, ["--dur" as string]: "0.55s" } as CSSProperties}
              />
              <rect x={ex - 3} y={y - 3} width="6" height="6" className="hl-f-hot hl-fade" style={{ ["--d" as string]: `${d0 + 0.2}s` } as CSSProperties} />
              <g className="hl-fade" style={{ ["--d" as string]: `${d0 + 0.3}s` } as CSSProperties}>
                <text x="488" y={y - 10} className="hl-co-num">{pad(i + 1, 2)}</text>
                <text x="516" y={y - 10} className="hl-co-label">{c.label.toUpperCase()}</text>
                <text x="488" y={y + 24} className="hl-co-value" textLength={c.value.length > 15 ? 250 : undefined} lengthAdjust="spacingAndGlyphs">
                  {c.value.toUpperCase()}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
      <div className="absolute left-0 top-0 h-full" style={{ width: `${(440 / 760) * 100}%` }}>
        <Reticle {...props} />
      </div>
    </div>
  );
};

/** The same profile data as HTML chips, for narrow screens. */
export const CalloutChips = ({ callouts }: { callouts: Callout[] }) => (
  <div className="grid grid-cols-2 gap-2">
    {callouts.map((c, i) => (
      <div key={c.label} className="hl-panel px-3 py-2">
        <Corners len={8} />
        <div className="hl-label">
          <b>{pad(i + 1, 2)}</b> {c.label}
        </div>
        <div className="truncate text-xl font-bold uppercase leading-tight">{c.value}</div>
      </div>
    ))}
  </div>
);

/* ── Name, price, lock ────────────────────────────────────────────────── */

export const NameBlock = ({ player, fontSize }: { player: Player; fontSize: string }) => (
  <div className="hl-mask">
    <h1 className="hl-name" style={{ fontSize }}>
      <span className="hl-name-in">{player.name}</span>
    </h1>
    <span className="hl-wipe" />
  </div>
);

/** Shrink very long names so they stay on two lines. */
export const nameScale = (name: string) => (name.length > 20 ? 0.74 : name.length > 15 ? 0.86 : 1);

export const PriceReadout = ({
  model,
  helpers,
  settings,
  size,
  unitSize,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  size: string;
  unitSize: string;
}) => {
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : ACCENT;
  const price = priceOf(model);
  const pulse = model.pulse;
  const down = pulse?.direction === "down";
  const glitch = !!pulse && settings.motionOn;
  return (
    <div className="relative" style={tc(colour)}>
      <div className="hl-label flex flex-wrap items-center justify-between gap-x-4">
        <span>{model.currentBid > 0 ? "Current bid" : "Opening at // Base price"}</span>
        <AnimatePresence mode="wait" initial={false}>
          {pulse && (
            <motion.span
              key={pulse.key}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{ color: down ? "#94a3b8" : colour }}
            >
              {down ? "Bid reverted" : "Bid registered"}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="relative mt-1">
        {glitch && (
          <motion.div key={`f${pulse.key}`} className="hl-flash" initial={{ opacity: 1, scaleX: 0.2 }} animate={{ opacity: 0, scaleX: 1 }} style={{ transformOrigin: "left" }} transition={{ duration: 0.4 }} />
        )}
        <motion.div
          key={glitch ? `p${pulse.key}` : "still"}
          className="relative flex items-baseline gap-3"
          animate={glitch ? { x: [0, -9, 7, -4, 2, 0], skewX: [0, -6, 4, 0, 0, 0] } : undefined}
          transition={{ duration: 0.3, ease: "linear" }}
        >
          <RollingNumber value={price} motionOn={settings.motionOn} className="hl-price-num" style={{ fontSize: size }} />
          <span className="hl-price-unit" style={{ fontSize: unitSize }}>
            PTS
          </span>
        </motion.div>
        {glitch && (
          <>
            <motion.span
              key={`g1${pulse.key}`}
              className="hl-ghost"
              style={{ fontSize: size, color: down ? "#64748b" : colour }}
              initial={{ x: -14, opacity: 0.85 }}
              animate={{ x: 0, opacity: 0 }}
              transition={{ duration: 0.32, ease: "easeOut" }}
            >
              {helpers.formatPts(price)}
            </motion.span>
            <motion.span
              key={`g2${pulse.key}`}
              className="hl-ghost"
              style={{ fontSize: size, color: "#ff2bd6" }}
              initial={{ x: 12, opacity: 0.6 }}
              animate={{ x: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {helpers.formatPts(price)}
            </motion.span>
          </>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="hl-rail flex-1">
          <span className="hl-rail-fill" style={{ transform: `scaleX(${Math.min(1, model.feed.length / 14 + (model.currentBid > 0 ? 0.08 : 0))})` }} />
        </div>
        <span className="hl-label whitespace-nowrap">
          Next raise <b>+{helpers.formatPts(model.bidIncrement)}</b>
        </span>
      </div>
    </div>
  );
};

export const LockPanel = ({
  model,
  helpers,
  logoSize,
  nameSize,
  label = "Target lock // Leading bidder",
}: {
  model: StageModel;
  helpers: StageHelpers;
  logoSize: number;
  nameSize: string;
  label?: string;
}) => {
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : ACCENT;
  return (
    <div className="relative overflow-hidden" style={{ ...tc(colour), minHeight: logoSize + 8 }}>
      <AnimatePresence mode="wait" initial={false}>
        {leader ? (
          <motion.div
            key={leader._id ?? leader.name}
            className="flex items-center gap-4"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span className="hl-lock-logo" style={{ width: logoSize, height: logoSize }}>
              <img src={helpers.teamLogo(leader)} alt="" />
              <span className="hl-lockbr" style={{ inset: -6 }}>
                <i />
                <i />
                <i />
                <i />
              </span>
            </span>
            <div className="min-w-0">
              <div className="hl-label" style={{ color: colour }}>
                {label}
              </div>
              <div className="hl-lock-name truncate" style={{ fontSize: nameSize }}>
                {leader.name}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div key="none" className="flex items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="flex-none" style={{ width: logoSize, height: logoSize }}>
              <MiniMark size={logoSize} />
            </span>
            <div className="min-w-0">
              <div className="hl-label">No lock</div>
              <div className="hl-lock-name" style={{ fontSize: nameSize, color: "rgba(165,243,252,0.45)" }}>
                Awaiting first bid
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/** CricHeroes career numbers as a compact readout. */
export const FieldRecord = ({ model, big = false }: { model: StageModel; big?: boolean }) => {
  const s = model.cricHeroes;
  if (!s) return null;
  const items: [string, string | number | null][] = [
    ["Mat", s.matches],
    ["Runs", s.runs !== null ? s.runs.toLocaleString("en-IN") : null],
    ["HS", s.highestScore],
    ["SR", s.strikeRate],
    ["Wkts", s.wickets],
    ["Best", s.bestBowling],
  ];
  const shown = items.filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (!shown.length) return null;
  return (
    <div>
      <div className="hl-label mb-1.5">Field record // CricHeroes</div>
      <div className="grid grid-cols-3 gap-px sm:grid-cols-6" style={{ background: "rgba(34,211,238,0.14)" }}>
        {shown.map(([k, v]) => (
          <div key={k} className="px-2.5 py-1.5" style={{ background: "#041222" }}>
            <div className="hl-label" style={{ fontSize: big ? 12 : 10 }}>
              {k}
            </div>
            <div className="hl-display hl-tab" style={{ fontSize: big ? 26 : 17, fontWeight: 700, color: "#effeff" }}>
              {v}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Countdown ring ───────────────────────────────────────────────────── */

export const Countdown = ({ model, size = 46 }: { model: StageModel; size?: number }) => {
  const cd = model.countdown;
  if (!cd) return null;
  const share = cd.total > 0 ? Math.max(0, Math.min(1, cd.secondsLeft / cd.total)) : 0;
  const col = cd.secondsLeft <= 5 ? RED : cd.secondsLeft <= 10 ? AMBER : ACCENT;
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-none" style={{ width: size, height: size }}>
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
          <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(34,211,238,0.15)" strokeWidth="3" />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke={col}
            strokeWidth="3"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - share}
            transform="rotate(-90 24 24)"
          />
        </svg>
        <span className="hl-display hl-tab absolute inset-0 flex items-center justify-center" style={{ fontSize: size * 0.34, fontWeight: 700, color: col }}>
          {cd.secondsLeft}
        </span>
      </div>
      <span className="hl-label leading-tight">
        T-minus
        <br />
        <b>seconds</b>
      </span>
    </div>
  );
};

/* ── Team tile ────────────────────────────────────────────────────────── */

export const LockBrackets = ({ snapKey, motionOn }: { snapKey: string; motionOn: boolean }) => (
  <motion.span
    key={snapKey}
    className="hl-lockbr"
    initial={motionOn ? { opacity: 0, scale: 1.3 } : false}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ type: "spring", stiffness: 640, damping: 26 }}
  >
    <i />
    <i />
    <i />
    <i />
  </motion.span>
);

export const TeamTile = ({
  team,
  helpers,
  isHost,
  onBid,
  pulseKey,
  motionOn,
  compact = false,
}: {
  team: Team;
  helpers: StageHelpers;
  isHost: boolean;
  onBid: (id: string) => void;
  pulseKey: number | null;
  motionOn: boolean;
  compact?: boolean;
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const warn = st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : null;
  const inner = (
    <>
      <span className="hl-tile-bg" />
      <span className="hl-tile-stripe" />
      <div className="relative flex min-w-0 items-center gap-3">
        <span className="hl-tile-logo">
          <img src={helpers.teamLogo(team)} alt="" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="hl-tile-name truncate">{team.name}</div>
          <div className="hl-tile-meta">
            <span>
              {compact ? "" : "Purse "}
              <b className="hl-tab">{helpers.formatPts(team.remainingBudget ?? 0)}</b>
              {compact ? " pts" : ""}
            </span>
            <span>
              {compact ? "" : "Slots "}
              <b className="hl-tab">{pad(st.slotsLeft, 2)}</b>
              {compact ? " slots" : ""}
            </span>
          </div>
        </div>
      </div>
      <div className="hl-purse">
        <span className="hl-purse-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
      </div>
      {isHost && (
        <div className="hl-tile-status" data-kind={st.leading ? "lead" : warn ? "warn" : "bid"}>
          {st.leading ? (
            "Leading"
          ) : warn ? (
            warn
          ) : (
            <>
              Bid ▸ <b className="hl-tab">{helpers.formatPts(st.nextBid)}</b>
            </>
          )}
        </div>
      )}
      {st.leading && (
        <>
          <LockBrackets snapKey={`${team._id}-${pulseKey ?? 0}`} motionOn={motionOn} />
          <span className="hl-tag">Locked</span>
        </>
      )}
    </>
  );
  const common = {
    className: "hl-tile",
    "data-leading": st.leading,
    "data-dim": !st.leading && !!warn,
    "data-compact": compact,
    style: tc(colour),
  };
  return isHost ? (
    <button type="button" {...common} onClick={() => onBid(String(team._id))} aria-label={`Bid for ${team.name}`}>
      {inner}
    </button>
  ) : (
    <div {...common}>{inner}</div>
  );
};

/* ── Bid log ──────────────────────────────────────────────────────────── */

export const BidLog = ({ model, helpers, max = 8 }: { model: StageModel; helpers: StageHelpers; max?: number }) => (
  <div className="hl-panel h-full">
    <Corners />
    <div className="flex items-center justify-between border-b px-3 py-2.5" style={{ borderColor: "rgba(34,211,238,0.14)" }}>
      <span className="hl-label">
        <b>Bid log</b>
      </span>
      <span className="hl-label">Lot {pad(model.lot)}</span>
    </div>
    {model.feed.length === 0 ? (
      <div className="hl-label px-3 py-6 text-center">{model.player ? "Channel open // awaiting first bid" : "No active lot"}</div>
    ) : (
      <ul>
        {model.feed.slice(0, max).map((b, i) => (
          <motion.li
            key={b.key}
            className="hl-log-row"
            data-top={i === 0}
            style={{ ...tc(helpers.teamColour({ name: b.teamName, _id: b.teamId })), opacity: i === 0 ? 1 : Math.max(0.4, 1 - i * 0.1) }}
            initial={i === 0 ? { x: 18, opacity: 0 } : false}
            animate={{ x: 0, opacity: i === 0 ? 1 : Math.max(0.4, 1 - i * 0.1) }}
            transition={{ duration: 0.22 }}
          >
            <span className="hl-mono text-[11px]" style={{ color: "rgba(165,243,252,0.5)" }}>
              {pad(model.feed.length - i, 2)}
            </span>
            <span className="hl-dot" />
            <span className="truncate uppercase">{b.teamName}</span>
            <span className="hl-log-amt">{helpers.formatPts(b.amount)}</span>
          </motion.li>
        ))}
      </ul>
    )}
  </div>
);

/* ── Radar (between lots): the field, with teams as blips by purse ─────── */

export const Radar = ({ teams, helpers }: { teams: Team[]; helpers: StageHelpers }) => (
  <div className="hl-radar">
    <svg viewBox="-20 -20 440 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      <path d={TICKS_OUTER} className="hl-s-mid" strokeWidth="1.2" />
      <circle cx={C} cy={C} r="182" className="hl-s-mid" strokeWidth="1.4" />
      <circle cx={C} cy={C} r="120" className="hl-s-dim" strokeWidth="1" strokeDasharray="5 6" />
      <circle cx={C} cy={C} r="60" className="hl-s-dim" strokeWidth="1" />
      <path d={`M${C} 18V382M18 ${C}H382`} className="hl-s-dim" strokeWidth="0.8" />
      <path d={`M${C - 70} ${C - 70}L${C + 70} ${C + 70}M${C + 70} ${C - 70}L${C - 70} ${C + 70}`} className="hl-s-dim" strokeWidth="0.6" strokeDasharray="2 6" />
      {/* The pitch, with creases */}
      <rect x={C - 9} y={C - 34} width="18" height="68" className="hl-s-hot" strokeWidth="1.4" />
      <path d={`M${C - 14} ${C - 26}H${C + 14}M${C - 14} ${C + 26}H${C + 14}`} className="hl-s-hot" strokeWidth="1.2" />
      {CROSS.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="hl-s-hot" strokeWidth="2" />
      ))}
      <text x={C + 6} y={C - 186} className="hl-svgtxt" fontSize="9">BOUNDARY</text>
      <text x={C + 6} y={C - 124} className="hl-svgtxt" fontSize="9">30 YD</text>
    </svg>
    <div className="hl-radar-sweep">
      <i />
    </div>
    {teams.map((t, i) => {
      const st = helpers.teamStatus(t);
      const deg = (i / Math.max(1, teams.length)) * 360 - 90 + 18;
      const r = 70 + Math.max(0, Math.min(1, st.purseShare)) * 100;
      const [x, y] = polar(r, deg);
      return (
        <div key={t._id ?? t.name} className="hl-blip" style={{ ...tc(helpers.teamColour(t)), left: `${((x + 20) / 440) * 100}%`, top: `${((y + 20) / 440) * 100}%` }}>
          <i />
          <span>{initials(t.name)}</span>
        </div>
      );
    })}
  </div>
);

/** Totals shown while waiting for the next lot. */
export const fleetTotals = (teams: Team[], helpers: StageHelpers) => {
  const purse = teams.reduce((s, t) => s + (t.remainingBudget ?? 0), 0);
  const slots = teams.reduce((s, t) => s + helpers.teamStatus(t).slotsLeft, 0);
  return { purse, slots, count: teams.length };
};
