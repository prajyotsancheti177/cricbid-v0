import { useId, type CSSProperties, type ReactElement } from "react";

/* Utsav ornaments: every motif is drawn here as SVG, no images. */

export const GOLD = "#e8b64c";
export const GOLD_SOFT = "#f6d58b";
export const MARIGOLD = "#f97316";
export const SAFFRON = "#fbbf24";
export const MAGENTA = "#db2777";
export const IVORY = "#fff3dc";
export const LEAF = "#3f7d3a";

const ring = (n: number, render: (i: number) => ReactElement, offset = 0) =>
  Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${offset + (i * 360) / n})`}>
      {render(i)}
    </g>
  ));

/* ── Mandala / rangoli ─────────────────────────────────────────────────── */

export const Mandala = ({
  className,
  style,
  gold = GOLD,
  petal = MAGENTA,
  bloom = MARIGOLD,
  weight = 1,
}: {
  className?: string;
  style?: CSSProperties;
  gold?: string;
  petal?: string;
  bloom?: string;
  weight?: number;
}) => (
  <svg viewBox="-100 -100 200 200" className={className} style={style} aria-hidden="true">
    <g fill="none" stroke={gold} strokeWidth={0.45 * weight} strokeLinejoin="round" strokeLinecap="round">
      <circle r="98.5" />
      <circle r="95.8" strokeDasharray="0.1 2.6" strokeWidth={1.5 * weight} />
      {ring(24, () => <path d="M-11.49,-87.25 A11.5,11.5 0 0 1 11.49,-87.25" />)}
      {ring(24, () => <circle cy="-92.6" r="0.95" fill={gold} stroke="none" />, 7.5)}
      <circle r="87.2" />
      {ring(16, () => (
        <>
          <path d="M0,-84 C9,-76 11,-66 0,-57 C-11,-66 -9,-76 0,-84Z" fill={petal} fillOpacity="0.14" />
          <path d="M0,-79 L0,-63" />
        </>
      ))}
      {ring(16, () => <circle cy="-77" r="1.35" fill={gold} stroke="none" />, 11.25)}
      {ring(32, () => <circle cy="-61.5" r="0.75" fill={gold} stroke="none" />, 5.625)}
      <circle r="56" />
      <circle r="52.8" strokeDasharray="0.1 2" strokeWidth={1.15 * weight} />
      {ring(12, () => (
        <path d="M0,-50 C13,-42 15,-29 0,-19 C-15,-29 -13,-42 0,-50Z" fill={petal} fillOpacity="0.3" />
      ))}
      {ring(12, () => <path d="M0,-44 C6,-38 7,-31 0,-25 C-7,-31 -6,-38 0,-44Z" fill={bloom} fillOpacity="0.4" stroke="none" />)}
      {ring(12, () => <circle cy="-45" r="1.6" fill={gold} stroke="none" />, 15)}
      <circle r="19" />
      <circle r="16" strokeDasharray="0.1 1.8" strokeWidth={weight} />
      {ring(8, () => <path d="M0,-15 C5,-11 5.5,-7 0,-4 C-5.5,-7 -5,-11 0,-15Z" fill={bloom} fillOpacity="0.75" />)}
      <circle r="3.2" fill={gold} stroke="none" />
    </g>
  </svg>
);

/** A small rosette: a flat flower medallion for cartouche ends and bullets. */
export const Rosette = ({ className, style, fill = MARIGOLD, gold = GOLD }: { className?: string; style?: CSSProperties; fill?: string; gold?: string }) => (
  <svg viewBox="-20 -20 40 40" className={className} style={style} aria-hidden="true">
    {ring(8, () => <path d="M0,-18 C5,-13 5,-8 0,-5 C-5,-8 -5,-13 0,-18Z" fill={fill} stroke={gold} strokeWidth="0.8" />)}
    {ring(8, () => <circle cy="-11" r="1.1" fill={gold} />, 22.5)}
    <circle r="5.2" fill={gold} />
    <circle r="2.4" fill="#7c1d1d" />
  </svg>
);

/* ── Marigold toran (garland) ──────────────────────────────────────────── */

const FLOWER = {
  orange: { base: "#f97316", edge: "#fb923c", core: "#c2410c" },
  yellow: { base: "#f5b316", edge: "#fcd34d", core: "#d97706" },
  rani: { base: "#c0265f", edge: "#e2558a", core: "#7f1d3f" },
};
type FlowerTone = keyof typeof FLOWER;

const Flower = ({ x, y, r, tone }: { x: number; y: number; r: number; tone: FlowerTone }) => {
  const c = FLOWER[tone];
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={r} fill={c.base} stroke={c.edge} strokeWidth={r * 0.55} strokeDasharray={`${(r * 0.36).toFixed(2)} ${(r * 0.22).toFixed(2)}`} />
      <circle r={r * 0.42} fill={c.core} />
    </g>
  );
};

const Leaf = ({ x, y, rot, s = 1 }: { x: number; y: number; rot: number; s?: number }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${s})`}>
    <path d="M0,0 C5,4 6,14 0,22 C-6,14 -5,4 0,0Z" fill={LEAF} stroke="#2a5a27" strokeWidth="0.6" />
    <path d="M0,2 L0,19" stroke="#8fbf6a" strokeWidth="0.5" />
  </g>
);

const SWAGS = 8;
const UNIT = 1920 / SWAGS;

const swagFlowers = () => {
  const out: ReactElement[] = [];
  for (let s = 0; s < SWAGS; s++) {
    const x0 = s * UNIT;
    const n = 13;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = x0 + UNIT * t;
      const y = 8 + 2 * (1 - t) * t * 92; // quadratic sag to ~54
      const tone: FlowerTone = k % 4 === 2 ? "rani" : k % 2 === 0 ? "orange" : "yellow";
      if (k % 3 === 1) out.push(<Leaf key={`l${s}-${k}`} x={x} y={y + 6} rot={k % 2 ? 12 : -12} s={0.75} />);
      out.push(<Flower key={`f${s}-${k}`} x={x} y={y} r={k === 0 || k === n ? 10 : 8.2} tone={tone} />);
    }
  }
  return out;
};

const SWAG_NODES = swagFlowers();

const Drop = () => (
  <svg viewBox="0 0 40 150" className="h-full w-full overflow-visible" aria-hidden="true">
    <path d="M20,0 L20,108" stroke={GOLD} strokeWidth="1" />
    <Flower x={20} y={22} r={9} tone="orange" />
    <Flower x={20} y={44} r={9} tone="yellow" />
    <Flower x={20} y={66} r={9} tone="orange" />
    <Flower x={20} y={88} r={8} tone="rani" />
    <Leaf x={20} y={98} rot={0} s={1.1} />
    <circle cx="20" cy="128" r="3" fill={GOLD} />
    <path d="M14,131 L26,131 L23,146 L17,146Z" fill={GOLD_SOFT} opacity="0.9" />
  </svg>
);

/**
 * Full-width marigold garland. Keeps a 1920:150 aspect so the HTML drops
 * line up with the swag at any width. The drops sway (CSS, transform only).
 */
export const Toran = ({ className, style, drops = [1, 3, 5, 7] }: { className?: string; style?: CSSProperties; drops?: number[] }) => (
  <div className={`pointer-events-none relative w-full ${className ?? ""}`} style={{ aspectRatio: "1920 / 150", ...style }} aria-hidden="true">
    <svg viewBox="0 0 1920 150" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMin meet">
      <path d="M0,4 H1920" stroke={GOLD} strokeWidth="1.5" />
      <path d="M0,8 H1920" stroke={GOLD} strokeWidth="0.6" strokeDasharray="2 5" />
      {SWAG_NODES}
    </svg>
    {drops.map((d, i) => (
      <div
        key={d}
        className="ut-sway absolute top-0"
        style={{
          left: `${((d * UNIT - 20) / 1920) * 100}%`,
          width: `${(40 / 1920) * 100}%`,
          height: "100%",
          animationDelay: `${-i * 1.7}s`,
          animationDuration: `${5.6 + (i % 2) * 1.3}s`,
        }}
      >
        <Drop />
      </div>
    ))}
  </div>
);

/** A short garland string for small panels (no drops). */
export const MiniGarland = ({ className, count = 18 }: { className?: string; count?: number }) => {
  const w = count * 20;
  return (
    <svg viewBox={`0 0 ${w} 26`} className={className} preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: count + 1 }, (_, k) => {
        const t = k / count;
        const swag = (t * 3) % 1;
        const y = 6 + 2 * (1 - swag) * swag * 14;
        return <Flower key={k} x={k * 20} y={y} r={5.4} tone={k % 4 === 2 ? "rani" : k % 2 ? "yellow" : "orange"} />;
      })}
    </svg>
  );
};

/* ── Diya (oil lamp) ───────────────────────────────────────────────────── */

export const Diya = ({ lit = true, size = 48, className, style }: { lit?: boolean; size?: number | string; className?: string; style?: CSSProperties }) => {
  const id = useId().replace(/:/g, "");
  return (
    <div className={`ut-diya ${className ?? ""}`} style={{ width: size, height: size, ...style }} aria-hidden="true">
      {lit && <div className="ut-diya-glow" />}
      {lit ? (
        <svg className="ut-diya-flame" viewBox="0 0 20 32">
          <defs>
            <radialGradient id={`${id}f`} cx="50%" cy="70%" r="60%">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.35" stopColor="#ffd36b" />
              <stop offset="0.75" stopColor="#f97316" />
              <stop offset="1" stopColor="#c2410c" stopOpacity="0.6" />
            </radialGradient>
          </defs>
          <path d="M10,0 C13,8 18,14 18,21 C18,27 14,31 10,31 C6,31 2,27 2,21 C2,14 7,8 10,0Z" fill={`url(#${id}f)`} />
          <path d="M10,13 C11.5,17 13,19 13,23 C13,26 11.6,28 10,28 C8.4,28 7,26 7,23 C7,19 8.5,17 10,13Z" fill="#fffdf2" opacity="0.85" />
        </svg>
      ) : (
        <svg className="ut-smoke" viewBox="0 0 20 60">
          <path d="M10,60 C4,48 16,40 9,28 C4,19 14,12 10,0" fill="none" stroke="rgba(226,220,240,0.55)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
      <svg viewBox="0 0 60 34" className="absolute bottom-0 left-0 w-full" style={{ height: "56%" }}>
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lit ? "#d9772b" : "#6b5a66"} />
            <stop offset="1" stopColor={lit ? "#7c2d12" : "#2f2433"} />
          </linearGradient>
        </defs>
        <path d="M1,9 C3,24 15,32 29,32 C42,32 51,25 55,16 L60,8 C52,12 41,14 29,14 C17,14 8,12 1,9Z" fill={`url(#${id}b)`} />
        <path d="M1,9 C8,12 17,14 29,14 C41,14 52,12 60,8" fill="none" stroke={lit ? GOLD_SOFT : "#8b8197"} strokeWidth="1.3" />
        <path d="M10,20 C16,25 24,27 30,27" fill="none" stroke={lit ? GOLD : "#6f6679"} strokeWidth="0.8" strokeDasharray="1 2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
};

/* ── Mehndi corner and paisley ─────────────────────────────────────────── */

export const MehndiCorner = ({ className, style, color = GOLD }: { className?: string; style?: CSSProperties; color?: string }) => (
  <svg viewBox="0 0 80 80" className={className} style={style} fill="none" stroke={color} strokeWidth="0.9" strokeLinecap="round" aria-hidden="true">
    <path d="M3,78 V22 Q3,3 22,3 H78" />
    <path d="M9,70 V26 Q9,9 26,9 H70" strokeWidth="0.5" />
    <path d="M16,46 C14,28 26,16 46,16" />
    <path d="M22,30 C26,24 30,22 34,22" strokeWidth="0.6" />
    <path d="M17,17 C22,22 24,28 21,34 C18,38 13,36 13,31 C13,27 17,26 19,28" />
    <path d="M30,16 C33,11 38,10 42,12 C38,14 34,15 30,16Z" fill={color} fillOpacity="0.35" />
    <path d="M16,30 C11,33 10,38 12,42 C14,38 15,34 16,30Z" fill={color} fillOpacity="0.35" />
    {[54, 60, 66].map((x) => (
      <circle key={`x${x}`} cx={x} cy="16" r="0.9" fill={color} stroke="none" />
    ))}
    {[54, 60, 66].map((y) => (
      <circle key={`y${y}`} cx="16" cy={y} r="0.9" fill={color} stroke="none" />
    ))}
  </svg>
);

export const Paisley = ({ className, style, color = GOLD, fill = MAGENTA }: { className?: string; style?: CSSProperties; color?: string; fill?: string }) => (
  <svg viewBox="0 0 70 100" className={className} style={style} fill="none" stroke={color} strokeWidth="1" strokeLinecap="round" aria-hidden="true">
    <path d="M32,96 C10,96 2,74 10,56 C17,40 36,34 44,20 C48,12 46,6 40,4 C52,4 62,16 62,34 C62,62 52,96 32,96Z" fill={fill} fillOpacity="0.16" />
    <path d="M33,88 C18,88 12,74 17,61 C22,49 36,44 44,34 C47,30 49,26 50,22 C55,32 55,46 52,58 C48,76 44,88 33,88Z" strokeWidth="0.6" />
    <circle cx="34" cy="66" r="7" />
    <circle cx="34" cy="66" r="2.4" fill={color} stroke="none" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i / 8) * Math.PI * 2;
      return <circle key={i} cx={34 + Math.cos(a) * 11} cy={66 + Math.sin(a) * 11} r="0.9" fill={color} stroke="none" />;
    })}
    <path d="M40,4 C36,8 37,13 42,13" strokeWidth="0.8" />
  </svg>
);

/** A horizontal fine-line divider with a centre rosette. */
export const Divider = ({ className, color = GOLD }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 240 14" className={className} fill="none" stroke={color} strokeLinecap="round" aria-hidden="true">
    <path d="M2,7 H100" strokeWidth="0.8" />
    <path d="M140,7 H238" strokeWidth="0.8" />
    <path d="M104,7 C110,1 114,1 120,7 C126,13 130,13 136,7" strokeWidth="1" />
    <path d="M104,7 C110,13 114,13 120,7 C126,1 130,1 136,7" strokeWidth="1" />
    <circle cx="120" cy="7" r="2" fill={color} stroke="none" />
    <circle cx="94" cy="7" r="1.2" fill={color} stroke="none" />
    <circle cx="146" cy="7" r="1.2" fill={color} stroke="none" />
  </svg>
);

/* ── Jharokha arch ─────────────────────────────────────────────────────── */

/** Ogee arch outline in a 0..1 box. */
const ARCH_BOX =
  "M0,1 L0,0.37 C0,0.23 0.13,0.16 0.27,0.115 C0.39,0.078 0.465,0.05 0.5,0 C0.535,0.05 0.61,0.078 0.73,0.115 C0.87,0.16 1,0.23 1,0.37 L1,1 Z";
const ARCH_100 =
  "M0,100 L0,37 C0,23 13,16 27,11.5 C39,7.8 46.5,5 50,0 C53.5,5 61,7.8 73,11.5 C87,16 100,23 100,37 L100,100 Z";

/** A clip-path definition for an arch; returns the CSS value to use. */
export const useArchClip = () => {
  const id = `utarch${useId().replace(/:/g, "")}`;
  const def = (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <clipPath id={id} clipPathUnits="objectBoundingBox">
        <path d={ARCH_BOX} />
      </clipPath>
    </svg>
  );
  return { def, clip: `url(#${id})` };
};

/** Gold arch outline drawn over a box of any size (stroke never scales). */
export const ArchOutline = ({ className, style, color = GOLD, width = 1.5, dashed = false }: { className?: string; style?: CSSProperties; color?: string; width?: number; dashed?: boolean }) => (
  <svg viewBox="-1 -1 102 102" preserveAspectRatio="none" className={className} style={style} fill="none" aria-hidden="true">
    <path
      d={ARCH_100}
      stroke={color}
      strokeWidth={width}
      vectorEffect="non-scaling-stroke"
      strokeDasharray={dashed ? "1 5" : undefined}
      strokeLinecap="round"
    />
  </svg>
);

/** The finial (kalash bud) that sits on the arch's point. */
export const Finial = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 24 40" className={className} style={style} aria-hidden="true">
    <path d="M12,0 C14,5 17,8 17,13 C17,17 15,19 12,19 C9,19 7,17 7,13 C7,8 10,5 12,0Z" fill={GOLD} />
    <ellipse cx="12" cy="24" rx="7" ry="3.2" fill={GOLD_SOFT} />
    <path d="M6,30 H18 L15,38 H9Z" fill={GOLD} />
    <circle cx="12" cy="11" r="2" fill="#7c1d1d" />
  </svg>
);

/* ── Petal (for bid bursts) ────────────────────────────────────────────── */

export const Petal = ({ color, className, style }: { color: string; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 -8 22 16" className={className} style={style} aria-hidden="true">
    <path d="M0,0 C4,-7 13,-8 22,0 C13,8 4,7 0,0Z" fill={color} />
    <path d="M2,0 C8,-1 14,-1 20,0" stroke="rgba(255,255,255,0.45)" strokeWidth="0.7" fill="none" />
  </svg>
);
