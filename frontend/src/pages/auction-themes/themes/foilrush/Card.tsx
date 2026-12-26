import { useEffect, useId, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { motion, useAnimationControls } from "framer-motion";
import type { Player } from "@/types/auction";
import type { CricHeroesStat } from "@/hooks/useCricHeroesStats";
import type { BidPulse } from "../../contract";
import { PlayerPhoto, initials, rgb } from "../../kit";

/* ── Rarity tiers ─────────────────────────────────────────────────────── */

export type TierId = "legendary" | "epic" | "rare" | "common";

export interface Tier {
  id: TierId;
  label: string;
  frame: string;
  glow: string;
  ink: string;
  face1: string;
  face2: string;
}

export const TIERS: Record<TierId, Tier> = {
  legendary: {
    id: "legendary",
    label: "Legendary",
    frame: "linear-gradient(135deg,#fffbe0 0%,#ffd24a 12%,#ff4fd8 26%,#7a3c00 38%,#fff1a8 50%,#3ff0ff 62%,#b8860b 74%,#fff6c2 86%,#ff4fd8 100%)",
    glow: "#ffcf3f",
    ink: "#fff2b8",
    face1: "#5a1f4a",
    face2: "#07020d",
  },
  epic: {
    id: "epic",
    label: "Epic",
    frame: "linear-gradient(135deg,#ffe6fb 0%,#ff4fd8 14%,#4a0a5e 32%,#ffc2f3 50%,#b31bd6 66%,#3ff0ff 82%,#ff4fd8 100%)",
    glow: "#ff4fd8",
    ink: "#ffe3fa",
    face1: "#4b0b55",
    face2: "#08020f",
  },
  rare: {
    id: "rare",
    label: "Rare",
    frame: "linear-gradient(135deg,#e8feff 0%,#3ff0ff 14%,#0a2a6b 32%,#c6fbff 50%,#1aa3ff 66%,#a78bfa 84%,#3ff0ff 100%)",
    glow: "#3ff0ff",
    ink: "#dffcff",
    face1: "#0d2c5e",
    face2: "#03050f",
  },
  common: {
    id: "common",
    label: "Common",
    frame: "linear-gradient(135deg,#ffffff 0%,#cfc8e6 15%,#3c3456 34%,#f2eefc 52%,#8a80a8 70%,#ffffff 86%,#a59cc4 100%)",
    glow: "#b9a8ff",
    ink: "#f1eeff",
    face1: "#2c2342",
    face2: "#07050d",
  },
};

export const tierOf = (p: Player): Tier => {
  const c = (p.playerCategory || "").trim().toLowerCase();
  if (/icon|legend|marquee|platinum|diamond|elite|star/.test(c)) return TIERS.legendary;
  if (c === "a" || c === "a+" || /gold|premium|\bcat(egory)?\s*a\b/.test(c)) return TIERS.epic;
  if (c === "b" || /silver|\bcat(egory)?\s*b\b/.test(c)) return TIERS.rare;
  if (c === "c" || c === "d" || /bronze|emerging|uncapped|\bcat(egory)?\s*[cd]\b/.test(c)) return TIERS.common;
  const b = p.basePrice || 0;
  return b >= 1000 ? TIERS.legendary : b >= 500 ? TIERS.epic : b >= 300 ? TIERS.rare : TIERS.common;
};

export const tierVars = (t: Tier): CSSProperties =>
  ({
    "--fr-frame": t.frame,
    "--fr-glow": t.glow,
    "--fr-glow-rgb": rgb(t.glow),
    "--fr-tier-rgb": rgb(t.glow),
    "--fr-ink": t.ink,
    "--fr-face1": t.face1,
    "--fr-face2": t.face2,
  }) as CSSProperties;

/* ── Card data ────────────────────────────────────────────────────────── */

export const posOf = (skill?: string) => {
  const s = (skill || "").toLowerCase();
  if (/keep/.test(s)) return "WK";
  if (/all/.test(s)) return "AR";
  if (/spin/.test(s)) return "SPN";
  if (/fast|pace|seam|medium/.test(s)) return "PACE";
  if (/bowl/.test(s)) return "BWL";
  if (/bat/.test(s)) return "BAT";
  return s ? s.slice(0, 3).toUpperCase() : "PLR";
};

/**
 * The big number in the card's top-left corner. Always a real value from the
 * model, always printed with its label: the player's serial number, else the
 * base price; with CricHeroes stats, their headline career stat.
 */
export interface CardCorner {
  value: string;
  label: string;
  kind: "serial" | "base" | "stat";
}

export interface CardData {
  player: Player;
  tier: Tier;
  /** @deprecated Always null. The card no longer shows a rating: there is no real one to show. Use `corner`. */
  rating: number | null;
  corner: CardCorner | null;
  pos: string;
  stats: { k: string; v: string }[];
  /** Where `stats` come from: CricHeroes career numbers, or the player's registration. */
  statsSource: "cricheroes" | "profile";
  serial: number | null;
  tournament: string;
}

const BOWLING = new Set(["PACE", "SPN", "BWL"]);

export const buildCard = (
  player: Player,
  o: { serial: number | null; lot: number; cricHeroes: CricHeroesStat | null; tournament: string; fmt: (n: number) => string; tier?: Tier },
): CardData => {
  const tier = o.tier ?? tierOf(player);
  const pos = posOf(player.skill);
  const serial = o.serial ?? player.auctionSerialNumber ?? null;
  const ch = o.cricHeroes;
  const real = (v: unknown) => v !== null && v !== undefined && v !== "";
  let corner: CardCorner | null = null;
  let stats: { k: string; v: string | number | null | undefined }[];

  if (ch) {
    // The corner is the stat this kind of player is judged on, straight from CricHeroes.
    const runs = ch.runs ?? null;
    const wkts = ch.wickets ?? null;
    const bowlerFirst = BOWLING.has(pos) || (pos === "AR" && wkts !== null && runs !== null && wkts * 20 > runs);
    const pick: [string, number | null][] = bowlerFirst
      ? [["WKTS", wkts], ["RUNS", runs], ["MAT", ch.matches]]
      : [["RUNS", runs], ["WKTS", wkts], ["MAT", ch.matches]];
    const hit = pick.find(([, v]) => v !== null && v !== undefined);
    if (hit) corner = { value: o.fmt(hit[1] as number), label: hit[0], kind: "stat" };
    const all: { k: string; v: string | number | null | undefined }[] = [
      { k: "MAT", v: ch.matches },
      { k: "RUNS", v: ch.runs != null ? o.fmt(ch.runs) : null },
      { k: "WKTS", v: ch.wickets },
      { k: "AVG", v: ch.average != null ? ch.average.toFixed(1) : null },
      { k: "SR", v: ch.strikeRate != null ? Math.round(ch.strikeRate) : null },
      { k: "ECON", v: ch.economy != null ? ch.economy.toFixed(1) : null },
    ];
    stats = all.filter((s) => s.k !== corner?.label);
  } else {
    if (serial !== null) corner = { value: String(serial), label: "No.", kind: "serial" };
    else if (player.basePrice) corner = { value: o.fmt(player.basePrice), label: "Base", kind: "base" };
    const cat = (player.playerCategory || "").trim();
    stats = [
      { k: "AGE", v: player.age },
      { k: "BASE PTS", v: corner?.kind !== "base" && player.basePrice ? o.fmt(player.basePrice) : null },
      { k: "CATEGORY", v: cat && cat.toLowerCase() !== "all" ? (cat.length > 7 ? cat.slice(0, 6) + "." : cat).toUpperCase() : null },
    ];
  }
  return {
    player,
    tier,
    rating: null,
    corner,
    pos,
    stats: stats.filter((s) => real(s.v)).slice(0, 6).map((s) => ({ k: s.k, v: String(s.v) })),
    statsSource: ch ? "cricheroes" : "profile",
    serial,
    tournament: o.tournament,
  };
};

/** First name(s) small over the surname big, the way printed player cards set it. */
const splitName = (name: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { first: "", last: parts[0] ?? "" };
  return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
};

/** The surname fills the card's width on one line when it can (Barlow Condensed caps run ~0.53 em a letter). */
const lastSize = (s: string) => {
  const n = Math.max(1, s.length);
  return `${Math.max(1.05, Math.min(2.5, 15.4 / (n * 0.53))).toFixed(2)}em`;
};

const cornerSize = (v: string) => {
  const n = v.length;
  return n <= 2 ? "4.4em" : n <= 3 ? "3.6em" : n <= 4 ? "3em" : "2.5em";
};

/* ── Card face / back ─────────────────────────────────────────────────── */

export const CardFace = ({
  card,
  photo,
  masked,
  grey,
  compact,
  children,
}: {
  card: CardData;
  photo: string | null;
  masked: boolean;
  grey?: boolean;
  /** Small rendering (below ~260 px wide): keeps photo, name and tier, drops fine print. */
  compact?: boolean;
  children?: ReactNode;
}) => {
  const p = card.player;
  const { first, last } = splitName(p.name);
  const c = card.corner;
  return (
    <div className={`fr-card fr-tier-${card.tier.id}${grey ? " fr-grey" : ""}${compact ? " fr-compact" : ""}`} style={tierVars(card.tier)}>
      <div className="fr-card-in">
        <div className="fr-card-burst" />
        <div className="fr-card-pattern" />
        <div className="fr-photo">
          {photo ? (
            <PlayerPhoto player={p} src={photo} masked={masked} />
          ) : (
            <div className="fr-initials" aria-hidden>
              <div className="fr-initials-ring" />
              <span>{initials(p.name)}</span>
            </div>
          )}
        </div>
        <div className="fr-heatedge" />
        <div className="fr-corner">
          {c && (
            <>
              <div className={`fr-corner-label fr-corner-${c.kind}`}>{c.label}</div>
              <div className="fr-corner-value" style={{ fontSize: cornerSize(c.value) }}>
                {c.value}
              </div>
            </>
          )}
          <div className="fr-pos">{card.pos}</div>
          <div className="fr-gem" />
        </div>
        <div className="fr-tiertag">
          <i />
          {card.tier.label}
        </div>
        <div className="fr-lower">
          <div className="fr-namebar">
            {first && <div className="fr-firstname">{first}</div>}
            <div className="fr-lastname" data-text={last} style={{ fontSize: lastSize(last) }}>
              {last}
            </div>
          </div>
          <div className="fr-namerule" />
          {card.stats.length > 0 && (
            <>
              {card.statsSource === "cricheroes" && <div className="fr-statshead">CricHeroes career</div>}
              <div className={`fr-stats fr-stats-${card.stats.length > 3 ? "grid" : "row"}`}>
                {card.stats.map((s) => (
                  <div key={s.k} className="fr-stat">
                    <b>{s.v}</b>
                    <span>{s.k}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="fr-cardfoot">{card.tournament}</div>
        </div>
        <div className="fr-foil">
          <div className="fr-foil-band" />
        </div>
        <div className="fr-holo" aria-hidden />
        <div className="fr-glare" aria-hidden />
        <div className="fr-gloss" />
      </div>
      <div className="fr-edge" />
      <div className="fr-prism-edge" aria-hidden />
      {children}
    </div>
  );
};

export const Emblem = ({ className }: { className?: string }) => {
  const id = `cpg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const g = `url(#${id})`;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c7" />
          <stop offset=".45" stopColor="#e7b84e" />
          <stop offset=".7" stopColor="#9a6a1c" />
          <stop offset="1" stopColor="#ffe39a" />
        </linearGradient>
      </defs>
      <path d="M50 3 L97 50 L50 97 L3 50 Z" fill="rgba(20,6,34,.65)" stroke={g} strokeWidth="2.6" />
      <path d="M50 13 L87 50 L50 87 L13 50 Z" fill="none" stroke={g} strokeWidth="1" strokeOpacity=".7" />
      <g fill={g}>
        <rect x="37" y="35" width="5" height="34" rx="1.5" />
        <rect x="47.5" y="35" width="5" height="34" rx="1.5" />
        <rect x="58" y="35" width="5" height="34" rx="1.5" />
        <rect x="35" y="30" width="14" height="3.4" rx="1.7" />
        <rect x="51" y="30" width="14" height="3.4" rx="1.7" />
      </g>
      <circle cx="68" cy="66" r="5.5" fill="none" stroke={g} strokeWidth="2" />
    </svg>
  );
};

export const CardBack = () => (
  <div className="fr-card fr-back">
    <div className="fr-card-in fr-back-in">
      <div className="fr-back-lattice" />
      <div className="fr-back-ring" />
      <div className="fr-back-halo" />
      <Emblem className="fr-back-emblem" />
      <div className="fr-back-word">Player pack</div>
      <div className="fr-foil">
        <div className="fr-foil-band" />
      </div>
      <div className="fr-gloss" />
    </div>
    <div className="fr-edge" />
  </div>
);

/* ── The reveal ───────────────────────────────────────────────────────────
 *
 *  0.00  the sealed card back drops onto the table and lands
 *  0.30  tension: it shakes harder and harder while light leaks from its
 *        edges and a seam of light tears across the foil
 *  tB    burst: flash, shock ring, shards (more for rarer tiers), rays
 *  tB    the 3D flip to the face, with a little lift
 *  +0.4  a holographic sheen sweeps across the face
 *  then  the card floats and breathes on its own
 *
 * Higher tiers shake longer and harder and burst bigger.
 */

const REVEAL: Record<TierId, { tension: number; amp: number; sparks: number; rings: number; flash: number; leak: number }> = {
  common: { tension: 0.3, amp: 2.6, sparks: 6, rings: 1, flash: 0.5, leak: 0.5 },
  rare: { tension: 0.42, amp: 4, sparks: 14, rings: 2, flash: 0.75, leak: 0.75 },
  epic: { tension: 0.55, amp: 5.6, sparks: 22, rings: 2, flash: 0.9, leak: 0.9 },
  legendary: { tension: 0.75, amp: 8, sparks: 36, rings: 3, flash: 1, leak: 1 },
};
const DROP = 0.3;
/** The seam of light that tears across the sealed back. */
const TEAR = "M-3 50 L9 44 L17 53 L28 43 L37 55 L47 42 L57 56 L66 44 L76 54 L86 43 L95 51 L103 47";

const sparksFor = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
    const d = 15 + ((i * 7) % 5) * 2.4 + (i % 3) * 3;
    return { x: Math.cos(a) * d * 0.8, y: Math.sin(a) * d, s: 0.7 + ((i * 5) % 4) * 0.22 };
  });

/** Ember start positions along the card's lower edge, and their loop lengths (≥ 4 s). */
const EMBERS = [
  { l: 8, d: 4.6, dl: 0 },
  { l: 22, d: 5.4, dl: 1.7 },
  { l: 37, d: 4.2, dl: 0.9 },
  { l: 55, d: 5.8, dl: 2.6 },
  { l: 70, d: 4.8, dl: 0.4 },
  { l: 86, d: 5.2, dl: 3.1 },
  { l: 96, d: 4.4, dl: 1.3 },
];

export const FlipCard = ({
  card,
  photo,
  masked,
  motionOn,
  side,
  pulse,
  rays = "persist",
  leadColour = null,
  heat = 0,
  compact = false,
}: {
  card: CardData;
  photo: string | null;
  masked: boolean;
  motionOn: boolean;
  /** -1..1: where the leading team sits (left..right), or null with no leader. */
  side: number | null;
  pulse: BidPulse | null;
  rays?: "persist" | "burst" | "none";
  /** The leading team's colour (#rrggbb), or null with no leader. Callers pass helpers.teamColour(model.leadingTeam). */
  leadColour?: string | null;
  /** 0..1, how hot the bidding is: min(1, (currentBid / openingBid - 1) / 3); 0 with no bids. */
  heat?: number;
  /** Small rendering (stream lower third): drop fine detail that will not read at that size. */
  compact?: boolean;
}) => {
  const tilt = useAnimationControls();
  const rest = side === null ? { rotateY: 0, rotateX: 0 } : { rotateY: side * 7, rotateX: 4 };
  const mountPulse = useRef(pulse?.key ?? null);
  const R = REVEAL[card.tier.id];
  const tB = DROP + R.tension;
  const h = Math.max(0, Math.min(1, Number.isFinite(heat) ? heat : 0));
  const livePulse = pulse && pulse.key !== mountPulse.current ? pulse : null;
  const lead = leadColour ? rgb(leadColour) : null;
  const intro = motionOn;
  const wrapRef = useRef<HTMLDivElement>(null);
  const pointerOn = motionOn && !compact;
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    el.style.setProperty("--fr-px", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--fr-py", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--fr-rx", `${((px - 0.5) * 22).toFixed(2)}deg`);
    el.style.setProperty("--fr-ry", `${((0.5 - py) * 18).toFixed(2)}deg`);
    el.style.setProperty("--fr-hov", "1");
  };
  const onPointerLeave = () => {
    const el = wrapRef.current;
    if (!el) return;
    el.style.setProperty("--fr-rx", "0deg");
    el.style.setProperty("--fr-ry", "0deg");
    el.style.setProperty("--fr-px", "50%");
    el.style.setProperty("--fr-py", "35%");
    el.style.setProperty("--fr-hov", "0");
  };

  useEffect(() => {
    if (!motionOn) {
      tilt.set({ ...rest, scale: 1, y: "0%" });
      return;
    }
    void tilt.start({ ...rest, scale: 1, y: "0%" }, { type: "spring", stiffness: 140, damping: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [side, motionOn]);

  useEffect(() => {
    if (!livePulse || !motionOn) return;
    const s = side ?? 0;
    if (livePulse.direction === "up") {
      // Forward punch: the card jumps at the camera and leans toward the bidder.
      void tilt.start(
        {
          scale: [1, 1.075, 1],
          rotateY: [rest.rotateY, rest.rotateY + (s === 0 ? 0 : s * 12), rest.rotateY],
          rotateX: [rest.rotateX, rest.rotateX + 9, rest.rotateX],
          y: ["0%", "-1.6%", "0%"],
        },
        { duration: 0.36, times: [0, 0.28, 1], ease: [0.2, 0.9, 0.3, 1] },
      );
    } else {
      // Undo: a short recoil, back and down.
      void tilt.start(
        {
          scale: [1, 0.95, 1],
          rotateY: [rest.rotateY, rest.rotateY - s * 5, rest.rotateY],
          rotateX: [rest.rotateX, rest.rotateX - 8, rest.rotateX],
          y: ["0%", "1.4%", "0%"],
        },
        { duration: 0.32, times: [0, 0.35, 1], ease: [0.3, 0.7, 0.4, 1] },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);

  const a = R.amp;
  const rimDir = side === null ? "to bottom" : side < -0.15 ? "to right" : side > 0.15 ? "to left" : "to bottom";
  const vars = {
    "--fr-ray": rgb(card.tier.glow),
    "--fr-heat": h.toFixed(3),
    "--fr-ray-o": String(0.45 + 0.55 * R.leak),
    ...(lead ? { "--fr-lead-rgb": lead, "--fr-rim-dir": rimDir } : {}),
  } as CSSProperties;

  return (
    <motion.div
      className={`fr-flipwrap fr-reveal-${card.tier.id}${compact ? " fr-flip-compact" : ""}${motionOn ? " fr-alive" : ""}${h > 0.02 ? " fr-hot" : ""}`}
      ref={wrapRef}
      style={vars}
      onPointerMove={pointerOn ? onPointerMove : undefined}
      onPointerLeave={pointerOn ? onPointerLeave : undefined}
      initial={intro ? { opacity: 0 } : false}
      animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      exit={
        motionOn
          ? { opacity: 0, y: "-14%", x: `${(side ?? 0) * 18}%`, rotate: side ? side * 9 : -5, scale: 0.86, transition: { duration: 0.3, ease: [0.55, 0, 0.8, 0.35] } }
          : { opacity: 0, transition: { duration: 0.15 } }
      }
      transition={{ duration: 0.12 }}
    >
      {rays !== "none" && (
        <motion.div
          className="fr-rays fr-rays-reveal"
          initial={intro ? { scale: 0.2, opacity: 0 } : false}
          animate={rays === "burst" ? { scale: [0.2, 1, 1.1], opacity: [0, 1, 0] } : { scale: 1, opacity: 1 }}
          transition={rays === "burst" ? { delay: tB, duration: 2.2, times: [0, 0.25, 1] } : { delay: tB, duration: 0.6, ease: "easeOut" }}
        >
          <div className="fr-rays-spin" />
        </motion.div>
      )}
      {/* Heat: a warm bloom behind the card that grows with the price. */}
      <div className="fr-heatglow" />
      {intro && (
        <motion.div
          className="fr-leakglow"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, R.leak * 0.6, R.leak, 0], scale: [0.7, 0.9, 1.15, 1.35] }}
          transition={{ duration: tB + 0.5, times: [0, DROP / (tB + 0.5), tB / (tB + 0.5), 1], ease: "easeOut" }}
        />
      )}
      <div className="fr-floorglow" />
      <div className="fr-shake">
        <motion.div
          className="fr-3d fr-drop"
          initial={intro ? { y: "-34%", rotate: -7, scale: 1.12 } : false}
          animate={{ y: "0%", rotate: 0, scale: 1 }}
          transition={{ duration: DROP, ease: [0.5, 0, 0.75, 1] }}
        >
          <motion.div
            className="fr-3d fr-jitter"
            initial={{ rotate: 0, x: "0%", y: "0%" }}
            animate={
              intro
                ? {
                    rotate: [0, 0, -a * 0.35, a * 0.45, -a * 0.6, a * 0.75, -a * 0.9, a, -a * 0.5, 0],
                    x: ["0%", "1.2%", "-1%", "1.3%", "-1.6%", "1.8%", "-2.1%", "2.2%", "-1%", "0%"],
                    y: ["0%", "-2.4%", "0%", "0%", "0%", "0%", "0%", "0%", "0%", "0%"],
                  }
                : { rotate: 0, x: "0%", y: "0%" }
            }
            transition={intro ? { delay: DROP - 0.02, duration: R.tension + 0.06, ease: "linear" } : { duration: 0 }}
          >
            <div className="fr-3d fr-float">
              <div className="fr-3d fr-ptilt">
              <motion.div className="fr-3d fr-tilt" animate={tilt}>
                {lead && (
                  <motion.div
                    key={leadColour}
                    className="fr-rim"
                    initial={motionOn ? { opacity: 0, scale: 1.07, z: -1 } : false}
                    animate={{ opacity: 1, scale: 1, z: -1 }}
                    transition={{ duration: 0.34, ease: [0.2, 0.9, 0.3, 1] }}
                  />
                )}
                <motion.div
                  className="fr-3d fr-flipper"
                  initial={intro ? { rotateY: 180 } : false}
                  animate={{ rotateY: 0, scale: intro ? [0.92, 1.14, 1] : 1, y: intro ? ["4%", "-9%", "0%"] : "0%", z: intro ? [0, 120, 0] : 0 }}
                  transition={{
                    delay: tB - 0.02,
                    duration: 0.8,
                    ease: [0.3, 1.3, 0.45, 1],
                    scale: { delay: tB - 0.02, duration: 0.8, times: [0, 0.4, 1] },
                    y: { delay: tB - 0.02, duration: 0.8, times: [0, 0.4, 1], ease: [0.2, 0.9, 0.3, 1] },
                    z: { delay: tB - 0.02, duration: 0.8, times: [0, 0.4, 1] },
                  }}
                >
                  <div className="fr-side">
                    <CardFace card={card} photo={photo} masked={masked} compact={compact}>
                      <div className="fr-fx-clip">
                        {intro && (
                          <motion.div
                            className="fr-sheen"
                            initial={{ x: "-130%" }}
                            animate={{ x: "130%" }}
                            transition={{ delay: tB + 0.5, duration: 0.7, ease: [0.4, 0, 0.3, 1] }}
                          />
                        )}
                        {livePulse && motionOn && (
                          <motion.div
                            key={livePulse.key}
                            className={`fr-hitwash fr-hitwash-${livePulse.direction}`}
                            initial={{ opacity: livePulse.direction === "up" ? 0.55 : 0.5 }}
                            animate={{ opacity: 0 }}
                            transition={{ duration: livePulse.direction === "up" ? 0.36 : 0.3, ease: "easeOut" }}
                          />
                        )}
                      </div>
                    </CardFace>
                  </div>
                  <div className="fr-side fr-side-back">
                    <CardBack />
                    {intro && (
                      <>
                        <motion.div
                          className="fr-edgeleak"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0, R.leak] }}
                          transition={{ duration: tB, times: [0, DROP / tB, 1], ease: "easeIn" }}
                        />
                        <svg className="fr-tear" viewBox="0 0 100 140" aria-hidden>
                          {(["fr-tear-glow", "fr-tear-mid", "fr-tear-core"] as const).map((k) => (
                            <motion.path
                              key={k}
                              className={k}
                              d={TEAR}
                              initial={{ pathLength: 0, opacity: 0 }}
                              animate={{ pathLength: 1, opacity: 1 }}
                              transition={{ delay: DROP + R.tension * 0.12, duration: R.tension * 0.8, ease: "easeIn" }}
                            />
                          ))}
                        </svg>
                      </>
                    )}
                  </div>
                </motion.div>
              </motion.div>
              </div>
            </div>
            {intro && (
              <>
                {/* The foil wrapper: it seals the card, then rips in two at the burst. */}
                <motion.div
                  className="fr-wrap fr-wrap-top"
                  initial={{ y: "0%", rotate: 0, opacity: 1 }}
                  animate={{ y: ["0%", "0%", "-90%"], x: ["0%", "0%", "-18%"], rotate: [0, 0, -24], opacity: [1, 1, 0] }}
                  transition={{ duration: tB + 0.55, times: [0, tB / (tB + 0.55), 1], ease: [0.5, 0, 0.2, 1] }}
                />
                <motion.div
                  className="fr-wrap fr-wrap-bot"
                  initial={{ y: "0%", rotate: 0, opacity: 1 }}
                  animate={{ y: ["0%", "0%", "95%"], x: ["0%", "0%", "14%"], rotate: [0, 0, 16], opacity: [1, 1, 0] }}
                  transition={{ duration: tB + 0.6, times: [0, tB / (tB + 0.6), 1], ease: [0.5, 0, 0.2, 1] }}
                />
              </>
            )}
          </motion.div>
        </motion.div>
      </div>
      {/* Embers rise off the card once the price is running hot. */}
      {motionOn && h > 0.25 && (
        <div className="fr-embers" aria-hidden>
          {EMBERS.map((e, i) => (
            <span key={i} style={{ left: `${e.l}%`, animationDuration: `${e.d}s`, animationDelay: `${e.dl}s` }} />
          ))}
        </div>
      )}
      {livePulse && motionOn && (
        <motion.div
          key={`ring${livePulse.key}`}
          className={`fr-hitring fr-hitring-${livePulse.direction}`}
          initial={{ opacity: livePulse.direction === "up" ? 1 : 0.6, scale: livePulse.direction === "up" ? 1 : 1.03 }}
          animate={{ opacity: 0, scale: livePulse.direction === "up" ? 1.12 : 0.97 }}
          transition={{ duration: livePulse.direction === "up" ? 0.38 : 0.3, ease: [0.2, 0.8, 0.3, 1] }}
        />
      )}
      {intro && (
        <>
          {Array.from({ length: R.rings }, (_, i) => (
            <motion.div
              key={`r${i}`}
              className="fr-shock"
              initial={{ opacity: 0, scale: 0.35 }}
              animate={{ opacity: [0, 1, 0], scale: [0.35, 1, 2.1 + i * 0.5] }}
              transition={{ delay: tB + i * 0.14, duration: 0.7, times: [0, 0.12, 1], ease: "easeOut" }}
            />
          ))}
          {R.sparks > 0 && (
            <div className="fr-shards">
              {sparksFor(R.sparks).map((s, i) => (
                <motion.span
                  key={i}
                  className="fr-shard"
                  initial={{ x: 0, y: 0, scale: 0, rotate: 45, opacity: 0 }}
                  animate={{ x: `${s.x}em`, y: `${s.y}em`, scale: [0, s.s, 0], rotate: 45, opacity: [0, 1, 0] }}
                  transition={{ delay: tB, duration: 0.75, ease: [0.1, 0.8, 0.3, 1] }}
                />
              ))}
            </div>
          )}
          {card.tier.id === "legendary" && (
            <motion.div
              className="fr-godrays"
              aria-hidden
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: [0, 1, 0.75], scale: [0.3, 1.1, 1] }}
              transition={{ delay: tB - 0.06, duration: 1.4, times: [0, 0.3, 1], ease: "easeOut" }}
            >
              <div className="fr-godrays-spin" />
            </motion.div>
          )}
          {(card.tier.id === "legendary" || card.tier.id === "epic") && (
            <motion.div
              className="fr-chroma"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.9, 0], x: ["0%", "-1.5%", "0%"] }}
              transition={{ delay: tB, duration: 0.45, times: [0, 0.25, 1] }}
            />
          )}
          <motion.div
            className="fr-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, R.flash, 0] }}
            transition={{ delay: tB - 0.04, duration: 0.5, times: [0, 0.2, 1] }}
          />
        </>
      )}
    </motion.div>
  );
};

/* ── The sealed pack, between lots ────────────────────────────────────── */

const crimp = (() => {
  const teeth = 16;
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const x = ((i / (teeth * 2)) * 100).toFixed(2);
    top.push(`${x}% ${i % 2 ? "2.2%" : "0%"}`);
    bot.unshift(`${x}% ${i % 2 ? "97.8%" : "100%"}`);
  }
  return `polygon(${[...top, ...bot].join(",")})`;
})();

export const SealedPack = ({ tournament }: { tournament: string }) => (
  <div className="fr-pack-float">
    <div className="fr-pack" style={{ clipPath: crimp, WebkitClipPath: crimp }}>
      <div className="fr-pack-crimp fr-pack-crimp-t" />
      <div className="fr-pack-crimp fr-pack-crimp-b" />
      <div className="fr-pack-swirl" />
      <div className="fr-pack-tearline" />
      <Emblem className="fr-pack-emblem" />
      <div className="fr-pack-band">
        <span>Player pack</span>
      </div>
      <div className="fr-pack-name">{tournament}</div>
      <div className="fr-pack-small">1 player inside</div>
      <div className="fr-foil">
        <div className="fr-foil-band" />
      </div>
      <div className="fr-pack-edge" />
      <div className="fr-gloss" />
    </div>
  </div>
);
