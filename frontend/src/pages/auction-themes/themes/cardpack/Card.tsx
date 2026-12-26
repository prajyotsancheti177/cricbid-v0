import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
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
    frame: "linear-gradient(135deg,#fff7d6 0%,#f2c75c 15%,#8a5a12 33%,#ffe7a0 51%,#b07d22 69%,#fff0b8 85%,#c8962f 100%)",
    glow: "#f5c451",
    ink: "#ffe9ad",
    face1: "#7a5514",
    face2: "#170d02",
  },
  epic: {
    id: "epic",
    label: "Epic",
    frame: "linear-gradient(135deg,#f7e8ff 0%,#d8a8ff 15%,#5b1a91 34%,#ecd0ff 52%,#8b3fd6 70%,#f4e2ff 86%,#a855f7 100%)",
    glow: "#c084fc",
    ink: "#f3e2ff",
    face1: "#55208a",
    face2: "#10051c",
  },
  rare: {
    id: "rare",
    label: "Rare",
    frame: "linear-gradient(135deg,#eef6ff 0%,#93c5fd 15%,#1e3a8a 34%,#dbeafe 52%,#2563eb 70%,#e6f0ff 86%,#3b82f6 100%)",
    glow: "#60a5fa",
    ink: "#e0edff",
    face1: "#173f86",
    face2: "#040b1c",
  },
  common: {
    id: "common",
    label: "Common",
    frame: "linear-gradient(135deg,#ffffff 0%,#d5dbe4 15%,#5b6676 34%,#f4f6f9 52%,#8d98a8 70%,#ffffff 86%,#a3adbb 100%)",
    glow: "#cbd5e1",
    ink: "#f1f5f9",
    face1: "#3d4656",
    face2: "#0a0d12",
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
    "--cp-frame": t.frame,
    "--cp-glow": t.glow,
    "--cp-glow-rgb": rgb(t.glow),
    "--cp-tier-rgb": rgb(t.glow),
    "--cp-ink": t.ink,
    "--cp-face1": t.face1,
    "--cp-face2": t.face2,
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
    <div className={`cp-card cp-tier-${card.tier.id}${grey ? " cp-grey" : ""}${compact ? " cp-compact" : ""}`} style={tierVars(card.tier)}>
      <div className="cp-card-in">
        <div className="cp-card-burst" />
        <div className="cp-card-pattern" />
        <div className="cp-photo">
          {photo ? (
            <PlayerPhoto player={p} src={photo} masked={masked} />
          ) : (
            <div className="cp-initials" aria-hidden>
              <div className="cp-initials-ring" />
              <span>{initials(p.name)}</span>
            </div>
          )}
        </div>
        <div className="cp-heatedge" />
        <div className="cp-corner">
          {c && (
            <>
              <div className={`cp-corner-label cp-corner-${c.kind}`}>{c.label}</div>
              <div className="cp-corner-value" style={{ fontSize: cornerSize(c.value) }}>
                {c.value}
              </div>
            </>
          )}
          <div className="cp-pos">{card.pos}</div>
          <div className="cp-gem" />
        </div>
        <div className="cp-tiertag">
          <i />
          {card.tier.label}
        </div>
        <div className="cp-lower">
          <div className="cp-namebar">
            {first && <div className="cp-firstname">{first}</div>}
            <div className="cp-lastname" style={{ fontSize: lastSize(last) }}>
              {last}
            </div>
          </div>
          <div className="cp-namerule" />
          {card.stats.length > 0 && (
            <>
              {card.statsSource === "cricheroes" && <div className="cp-statshead">CricHeroes career</div>}
              <div className={`cp-stats cp-stats-${card.stats.length > 3 ? "grid" : "row"}`}>
                {card.stats.map((s) => (
                  <div key={s.k} className="cp-stat">
                    <b>{s.v}</b>
                    <span>{s.k}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="cp-cardfoot">{card.tournament}</div>
        </div>
        <div className="cp-foil">
          <div className="cp-foil-band" />
        </div>
        <div className="cp-gloss" />
      </div>
      <div className="cp-edge" />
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
  <div className="cp-card cp-back">
    <div className="cp-card-in cp-back-in">
      <div className="cp-back-lattice" />
      <div className="cp-back-ring" />
      <div className="cp-back-halo" />
      <Emblem className="cp-back-emblem" />
      <div className="cp-back-word">Player pack</div>
      <div className="cp-foil">
        <div className="cp-foil-band" />
      </div>
      <div className="cp-gloss" />
    </div>
    <div className="cp-edge" />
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
  common: { tension: 0.22, amp: 2.2, sparks: 0, rings: 1, flash: 0.4, leak: 0.45 },
  rare: { tension: 0.3, amp: 3.2, sparks: 8, rings: 1, flash: 0.6, leak: 0.7 },
  epic: { tension: 0.38, amp: 4.4, sparks: 12, rings: 1, flash: 0.8, leak: 0.85 },
  legendary: { tension: 0.5, amp: 6, sparks: 18, rings: 2, flash: 1, leak: 1 },
};
const DROP = 0.3;
/** The seam of light that tears across the sealed back. */
const TEAR = "M-3 50 L9 44 L17 53 L28 43 L37 55 L47 42 L57 56 L66 44 L76 54 L86 43 L95 51 L103 47";

const sparksFor = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
    const d = 15 + ((i * 7) % 5) * 1.6;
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
    "--cp-ray": rgb(card.tier.glow),
    "--cp-heat": h.toFixed(3),
    "--cp-ray-o": String(0.45 + 0.55 * R.leak),
    ...(lead ? { "--cp-lead-rgb": lead, "--cp-rim-dir": rimDir } : {}),
  } as CSSProperties;

  return (
    <motion.div
      className={`cp-flipwrap cp-reveal-${card.tier.id}${compact ? " cp-flip-compact" : ""}${motionOn ? " cp-alive" : ""}${h > 0.02 ? " cp-hot" : ""}`}
      style={vars}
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
          className="cp-rays cp-rays-reveal"
          initial={intro ? { scale: 0.2, opacity: 0 } : false}
          animate={rays === "burst" ? { scale: [0.2, 1, 1.1], opacity: [0, 1, 0] } : { scale: 1, opacity: 1 }}
          transition={rays === "burst" ? { delay: tB, duration: 2.2, times: [0, 0.25, 1] } : { delay: tB, duration: 0.6, ease: "easeOut" }}
        >
          <div className="cp-rays-spin" />
        </motion.div>
      )}
      {/* Heat: a warm bloom behind the card that grows with the price. */}
      <div className="cp-heatglow" />
      {intro && (
        <motion.div
          className="cp-leakglow"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, R.leak * 0.6, R.leak, 0], scale: [0.7, 0.9, 1.15, 1.35] }}
          transition={{ duration: tB + 0.5, times: [0, DROP / (tB + 0.5), tB / (tB + 0.5), 1], ease: "easeOut" }}
        />
      )}
      <div className="cp-floorglow" />
      <div className="cp-shake">
        <motion.div
          className="cp-3d cp-drop"
          initial={intro ? { y: "-34%", rotate: -7, scale: 1.12 } : false}
          animate={{ y: "0%", rotate: 0, scale: 1 }}
          transition={{ duration: DROP, ease: [0.5, 0, 0.75, 1] }}
        >
          <motion.div
            className="cp-3d cp-jitter"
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
            <div className="cp-3d cp-float">
              <motion.div className="cp-3d cp-tilt" animate={tilt}>
                {lead && (
                  <motion.div
                    key={leadColour}
                    className="cp-rim"
                    initial={motionOn ? { opacity: 0, scale: 1.07, z: -1 } : false}
                    animate={{ opacity: 1, scale: 1, z: -1 }}
                    transition={{ duration: 0.34, ease: [0.2, 0.9, 0.3, 1] }}
                  />
                )}
                <motion.div
                  className="cp-3d cp-flipper"
                  initial={intro ? { rotateY: 180 } : false}
                  animate={{ rotateY: 0, scale: intro ? [1, 1.07, 1] : 1 }}
                  transition={{ delay: tB - 0.02, duration: 0.56, ease: [0.3, 1.3, 0.45, 1], scale: { delay: tB - 0.02, duration: 0.56, times: [0, 0.45, 1] } }}
                >
                  <div className="cp-side">
                    <CardFace card={card} photo={photo} masked={masked} compact={compact}>
                      <div className="cp-fx-clip">
                        {intro && (
                          <motion.div
                            className="cp-sheen"
                            initial={{ x: "-130%" }}
                            animate={{ x: "130%" }}
                            transition={{ delay: tB + 0.38, duration: 0.55, ease: [0.4, 0, 0.3, 1] }}
                          />
                        )}
                        {livePulse && motionOn && (
                          <motion.div
                            key={livePulse.key}
                            className={`cp-hitwash cp-hitwash-${livePulse.direction}`}
                            initial={{ opacity: livePulse.direction === "up" ? 0.55 : 0.5 }}
                            animate={{ opacity: 0 }}
                            transition={{ duration: livePulse.direction === "up" ? 0.36 : 0.3, ease: "easeOut" }}
                          />
                        )}
                      </div>
                    </CardFace>
                  </div>
                  <div className="cp-side cp-side-back">
                    <CardBack />
                    {intro && (
                      <>
                        <motion.div
                          className="cp-edgeleak"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0, R.leak] }}
                          transition={{ duration: tB, times: [0, DROP / tB, 1], ease: "easeIn" }}
                        />
                        <svg className="cp-tear" viewBox="0 0 100 140" aria-hidden>
                          {(["cp-tear-glow", "cp-tear-mid", "cp-tear-core"] as const).map((k) => (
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
          </motion.div>
        </motion.div>
      </div>
      {/* Embers rise off the card once the price is running hot. */}
      {motionOn && h > 0.25 && (
        <div className="cp-embers" aria-hidden>
          {EMBERS.map((e, i) => (
            <span key={i} style={{ left: `${e.l}%`, animationDuration: `${e.d}s`, animationDelay: `${e.dl}s` }} />
          ))}
        </div>
      )}
      {livePulse && motionOn && (
        <motion.div
          key={`ring${livePulse.key}`}
          className={`cp-hitring cp-hitring-${livePulse.direction}`}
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
              className="cp-shock"
              initial={{ opacity: 0, scale: 0.35 }}
              animate={{ opacity: [0, 1, 0], scale: [0.35, 1, 2.1 + i * 0.5] }}
              transition={{ delay: tB + i * 0.14, duration: 0.7, times: [0, 0.12, 1], ease: "easeOut" }}
            />
          ))}
          {R.sparks > 0 && (
            <div className="cp-shards">
              {sparksFor(R.sparks).map((s, i) => (
                <motion.span
                  key={i}
                  className="cp-shard"
                  initial={{ x: 0, y: 0, scale: 0, rotate: 45, opacity: 0 }}
                  animate={{ x: `${s.x}em`, y: `${s.y}em`, scale: [0, s.s, 0], rotate: 45, opacity: [0, 1, 0] }}
                  transition={{ delay: tB, duration: 0.75, ease: [0.1, 0.8, 0.3, 1] }}
                />
              ))}
            </div>
          )}
          <motion.div
            className="cp-flash"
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
  <div className="cp-pack-float">
    <div className="cp-pack" style={{ clipPath: crimp, WebkitClipPath: crimp }}>
      <div className="cp-pack-crimp cp-pack-crimp-t" />
      <div className="cp-pack-crimp cp-pack-crimp-b" />
      <div className="cp-pack-swirl" />
      <div className="cp-pack-tearline" />
      <Emblem className="cp-pack-emblem" />
      <div className="cp-pack-band">
        <span>Player pack</span>
      </div>
      <div className="cp-pack-name">{tournament}</div>
      <div className="cp-pack-small">1 player inside</div>
      <div className="cp-foil">
        <div className="cp-foil-band" />
      </div>
      <div className="cp-pack-edge" />
      <div className="cp-gloss" />
    </div>
  </div>
);
