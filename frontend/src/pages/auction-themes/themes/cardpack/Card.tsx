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

const hash = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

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

export interface CardData {
  player: Player;
  tier: Tier;
  rating: number;
  pos: string;
  stats: { k: string; v: string }[];
  serial: number | null;
  tournament: string;
}

export const buildCard = (
  player: Player,
  o: { serial: number | null; lot: number; cricHeroes: CricHeroesStat | null; tournament: string; fmt: (n: number) => string; tier?: Tier },
): CardData => {
  const tier = o.tier ?? tierOf(player);
  const ch = o.cricHeroes;
  let rating: number;
  let stats: { k: string; v: string | number | null | undefined }[];
  if (ch) {
    rating = Math.round(58 + Math.min(18, (ch.runs ?? 0) / 120) + Math.min(14, (ch.wickets ?? 0) / 6) + Math.min(6, (ch.matches ?? 0) / 25));
    rating = Math.max(55, Math.min(97, rating));
    stats = [
      { k: "MAT", v: ch.matches },
      { k: "RUNS", v: ch.runs },
      { k: "WKT", v: ch.wickets },
      { k: "AVG", v: ch.average != null ? ch.average.toFixed(1) : null },
      { k: "SR", v: ch.strikeRate != null ? Math.round(ch.strikeRate) : null },
      { k: "ECO", v: ch.economy != null ? ch.economy.toFixed(1) : null },
    ];
  } else {
    rating = { legendary: 89, epic: 83, rare: 77, common: 70 }[tier.id] + (hash(player.name || "") % 5);
    const cat = (player.playerCategory || "").trim();
    stats = [
      { k: "AGE", v: player.age },
      { k: "NO.", v: o.serial ?? player.auctionSerialNumber },
      { k: "LOT", v: o.lot > 0 ? o.lot : null },
      { k: "CAT", v: cat && cat.toLowerCase() !== "all" ? cat.slice(0, 6).toUpperCase() : null },
      { k: "BASE", v: player.basePrice ? o.fmt(player.basePrice) : null },
    ];
  }
  return {
    player,
    tier,
    rating,
    pos: posOf(player.skill),
    stats: stats.filter((s) => s.v !== null && s.v !== undefined && s.v !== "").slice(0, 6).map((s) => ({ k: s.k, v: String(s.v) })),
    serial: o.serial ?? player.auctionSerialNumber ?? null,
    tournament: o.tournament,
  };
};

const cardNameSize = (name: string) => {
  const n = (name || "").length;
  return n <= 11 ? "2em" : n <= 15 ? "1.7em" : n <= 20 ? "1.42em" : "1.2em";
};

/* ── Card face / back ─────────────────────────────────────────────────── */

export const CardFace = ({
  card,
  photo,
  masked,
  grey,
  children,
}: {
  card: CardData;
  photo: string | null;
  masked: boolean;
  grey?: boolean;
  children?: ReactNode;
}) => {
  const p = card.player;
  const cat = (p.playerCategory || "").trim();
  return (
    <div className={`cp-card cp-tier-${card.tier.id}${grey ? " cp-grey" : ""}`} style={tierVars(card.tier)}>
      <div className="cp-card-in">
        <div className="cp-card-burst" />
        <div className="cp-card-pattern" />
        <div className="cp-photo">
          {photo ? (
            <PlayerPhoto player={p} src={photo} masked={masked} />
          ) : (
            <div className="cp-initials">{initials(p.name)}</div>
          )}
        </div>
        <div className="cp-ratecol">
          <div className="cp-rating">{card.rating}</div>
          <div className="cp-pos">{card.pos}</div>
          <div className="cp-raterule" />
          <div className="cp-gem" />
          {cat && cat.toLowerCase() !== "all" && <div className="cp-cat">{cat}</div>}
        </div>
        <div className="cp-tiertag">{card.tier.label}</div>
        <div className="cp-namebar">
          <div className="cp-cardname" style={{ fontSize: cardNameSize(p.name) }}>
            {p.name}
          </div>
        </div>
        <div className="cp-stats">
          {card.stats.map((s) => (
            <div key={s.k} className="cp-stat">
              <b>{s.v}</b>
              <span>{s.k}</span>
            </div>
          ))}
        </div>
        <div className="cp-cardfoot">
          {card.serial !== null ? `No. ${card.serial} · ` : ""}
          {card.tournament}
        </div>
        <div className="cp-foil">
          <div className="cp-foil-band" />
        </div>
        <div className="cp-gloss" />
      </div>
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
      <Emblem className="cp-back-emblem" />
      <div className="cp-back-word">Player pack</div>
      <div className="cp-foil">
        <div className="cp-foil-band" />
      </div>
      <div className="cp-gloss" />
    </div>
  </div>
);

/* ── The reveal: pack back → shake → rays → 3D flip to the face ───────── */

export const FlipCard = ({
  card,
  photo,
  masked,
  motionOn,
  side,
  pulse,
  rays = "persist",
}: {
  card: CardData;
  photo: string | null;
  masked: boolean;
  motionOn: boolean;
  /** -1..1: where the leading team sits (left..right), or null with no leader. */
  side: number | null;
  pulse: BidPulse | null;
  rays?: "persist" | "burst" | "none";
}) => {
  const tilt = useAnimationControls();
  const rest = side === null ? { rotateY: 0, rotateX: 0 } : { rotateY: side * 7, rotateX: 4 };
  const firstPulse = useRef(true);

  useEffect(() => {
    if (!motionOn) {
      tilt.set({ ...rest, scale: 1 });
      return;
    }
    void tilt.start({ ...rest, scale: 1 }, { type: "spring", stiffness: 140, damping: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [side, motionOn]);

  useEffect(() => {
    if (firstPulse.current) {
      firstPulse.current = false;
      return;
    }
    if (!pulse || !motionOn) return;
    const s = side ?? 0;
    const up = pulse.direction === "up";
    void tilt.start(
      {
        rotateY: [up ? s * 19 : -s * 8, rest.rotateY],
        rotateX: [up ? 11 : -5, rest.rotateX],
        scale: [up ? 1.05 : 0.97, 1],
      },
      { duration: 0.5, ease: [0.2, 0.9, 0.3, 1] },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);

  const rayRgb = rgb(card.tier.glow);
  return (
    <motion.div
      className="cp-flipwrap"
      style={{ "--cp-ray": rayRgb } as CSSProperties}
      initial={{ opacity: 0, y: 70, scale: 0.72 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, y: -20, transition: { duration: 0.22 } }}
      transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {rays !== "none" && (
        <motion.div
          className="cp-rays"
          initial={{ scale: 0.2, opacity: 0 }}
          animate={rays === "burst" ? { scale: [0.2, 1, 1.1], opacity: [0, 1, 0] } : { scale: 1, opacity: 1 }}
          transition={rays === "burst" ? { delay: 0.55, duration: 2.2, times: [0, 0.3, 1] } : { delay: 0.55, duration: 0.6, ease: "easeOut" }}
        >
          <div className="cp-rays-spin" />
        </motion.div>
      )}
      <div className="cp-floorglow" />
      <motion.div
        className="cp-shake"
        initial={{ rotate: 0, x: 0 }}
        animate={{ rotate: [0, -4, 4, -3, 3, -1.5, 0], x: [0, -7, 7, -5, 5, -2, 0] }}
        transition={{ delay: 0.28, duration: 0.36 }}
      >
        <motion.div className="cp-tilt" animate={tilt}>
          <motion.div
            className="cp-flipper"
            initial={{ rotateY: 180 }}
            animate={{ rotateY: 0 }}
            transition={{ delay: 0.62, duration: 0.62, ease: [0.3, 1.35, 0.45, 1] }}
          >
            <div className="cp-side">
              <CardFace card={card} photo={photo} masked={masked} />
            </div>
            <div className="cp-side cp-side-back">
              <CardBack />
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
      {motionOn && (
        <motion.div
          className="cp-flash"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ delay: 0.8, duration: 0.5, times: [0, 0.25, 1] }}
        />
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
      <Emblem className="cp-pack-emblem" />
      <div className="cp-pack-band">
        <span>Player pack</span>
      </div>
      <div className="cp-pack-name">{tournament}</div>
      <div className="cp-pack-small">1 player inside</div>
      <div className="cp-foil">
        <div className="cp-foil-band" />
      </div>
      <div className="cp-gloss" />
    </div>
  </div>
);
