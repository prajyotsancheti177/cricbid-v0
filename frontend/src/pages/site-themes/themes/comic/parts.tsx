import { useMemo, type CSSProperties, type ReactNode } from "react";

/* Drawing pieces for the comic site theme: bursts, rays, speed lines, balloons. All SVG, all
   static unless the caller animates the wrapper (transform/opacity only). Same shapes as the
   comic auction room (auction-themes/themes/comic/parts.tsx), kept here so this folder stands
   alone. */

/** Deterministic PRNG so every burst keeps its shape across renders. */
const rng = (seed: number) => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const luminance = (hex: string) => {
  const h = (hex || "#000000").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Ink or white, whichever reads better on this colour (for small body text). */
export const textOn = (hex: string) => (luminance(hex) > 0.179 ? "#111111" : "#ffffff");

/** True when big outlined lettering should be ink rather than white. */
export const isLight = (hex: string) => luminance(hex) > 0.42;

const burstPoints = (spikes: number, seed: number, inner: number, jitter: number) => {
  const r = rng(seed);
  const pts: string[] = [];
  const n = spikes * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2 + (r() - 0.5) * (Math.PI / spikes) * 0.55;
    const rad = i % 2 === 0 ? 50 * (1 - r() * jitter) : 50 * inner * (1 - r() * jitter * 0.5);
    pts.push(`${(50 + Math.cos(a) * rad).toFixed(2)},${(50 + Math.sin(a) * rad).toFixed(2)}`);
  }
  return pts.join(" ");
};

/** A jagged starburst / explosion balloon that stretches to its box. */
export const Burst = ({
  spikes = 18,
  seed = 1,
  inner = 0.74,
  jitter = 0.14,
  fill,
  stroke = "#111111",
  strokeWidth = 4,
  shadow,
  className = "",
  style,
  children,
}: {
  spikes?: number;
  seed?: number;
  inner?: number;
  jitter?: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  shadow?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) => {
  const pts = useMemo(() => burstPoints(spikes, seed, inner, jitter), [spikes, seed, inner, jitter]);
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} ${className}`} style={style}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        {shadow && <polygon points={pts} fill={shadow} transform="translate(2.2 3)" />}
        <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {children !== undefined && <div className="relative flex h-full w-full flex-col items-center justify-center text-center">{children}</div>}
    </div>
  );
};

/** Sunburst rays filling (and overflowing) the parent; origin at cx/cy. */
export const Rays = ({ a, b, n = 22, cx = "50%", cy = "50%", spin = false }: { a: string; b: string; n?: number; cx?: string; cy?: string; spin?: boolean }) => {
  const wedges = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = a0 + Math.PI / n;
        const R = 150;
        return `0,0 ${(Math.cos(a0) * R).toFixed(2)},${(Math.sin(a0) * R).toFixed(2)} ${(Math.cos(a1) * R).toFixed(2)},${(Math.sin(a1) * R).toFixed(2)}`;
      }),
    [n],
  );
  return (
    <div className="pointer-events-none absolute aspect-square" style={{ left: cx, top: cy, width: "max(260%, 1400px)", transform: "translate(-50%, -50%)" }} aria-hidden>
      <svg viewBox="-100 -100 200 200" className={`h-full w-full ${spin ? "cm-spin" : ""}`}>
        <rect x="-100" y="-100" width="200" height="200" fill={a} />
        {wedges.map((p, i) => (
          <polygon key={i} points={p} fill={b} />
        ))}
      </svg>
    </div>
  );
};

/** Speed lines converging on the centre; stretches to the box as an ellipse. */
export const ActionLines = ({
  colour,
  count = 70,
  seed = 3,
  inner = [30, 42],
  width = [0.25, 1.1],
  className = "",
}: {
  colour: string;
  count?: number;
  seed?: number;
  inner?: [number, number];
  width?: [number, number];
  className?: string;
}) => {
  const [i0, i1] = inner;
  const [w0, w1] = width;
  const polys = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => {
      const a = r() * Math.PI * 2;
      const w = ((w0 + r() * (w1 - w0)) * Math.PI) / 180;
      const r0 = i0 + r() * (i1 - i0);
      const R = 80;
      return `${(50 + Math.cos(a) * r0).toFixed(2)},${(50 + Math.sin(a) * r0).toFixed(2)} ${(50 + Math.cos(a - w) * R).toFixed(2)},${(50 + Math.sin(a - w) * R).toFixed(2)} ${(50 + Math.cos(a + w) * R).toFixed(2)},${(50 + Math.sin(a + w) * R).toFixed(2)}`;
    });
  }, [count, seed, i0, i1, w0, w1]);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden>
      {polys.map((p, i) => (
        <polygon key={i} points={p} fill={colour} />
      ))}
    </svg>
  );
};

const cloudPath = (n: number, seed: number) => {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.18;
    pts.push([50 + Math.cos(a) * 42, 50 + Math.sin(a) * 36]);
  }
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    const chord = Math.hypot(x2 - x1, y2 - y1);
    const R = chord * (0.5 + r() * 0.04);
    d += ` A ${R.toFixed(2)} ${R.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  return `${d} Z`;
};

/** A thought cloud (scalloped) that stretches to its box. */
export const Cloud = ({
  fill = "#ececec",
  bumps = 11,
  seed = 5,
  className = "",
  style,
  children,
}: {
  fill?: string;
  bumps?: number;
  seed?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) => {
  const d = useMemo(() => cloudPath(bumps, seed), [bumps, seed]);
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} ${className}`} style={style}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <path d={d} fill="rgba(0,0,0,0.35)" transform="translate(1.4 2)" />
        <path d={d} fill={fill} stroke="#111111" strokeWidth={3.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="relative flex h-full w-full flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
};

/** Speech balloon with a pointed tail. */
export const Speech = ({
  children,
  tail = "left",
  className = "",
  style,
  tailSize = 30,
}: {
  children: ReactNode;
  tail?: "left" | "right" | "none";
  className?: string;
  style?: CSSProperties;
  tailSize?: number;
}) => (
  <div className={`cm-speech ${className}`} style={style}>
    {children}
    {tail !== "none" && (
      <svg
        viewBox="0 0 40 40"
        width={tailSize}
        height={tailSize}
        className="absolute"
        style={{ top: "calc(100% - 1.5px)", ...(tail === "left" ? { left: "14%" } : { right: "14%" }) }}
        aria-hidden
      >
        <path d={tail === "left" ? "M6 0 L3 38 L30 0 Z" : "M10 0 L37 38 L34 0 Z"} fill="#fff" />
        <path d={tail === "left" ? "M6 0 L3 38 L30 0" : "M10 0 L37 38 L34 0"} fill="none" stroke="#111" strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    )}
  </div>
);

/** Font size factor so the longest word of a name fits its column. */
export const nameScale = (name: string, maxSegment = 10) => {
  const longest = Math.max(1, ...(name || "").split(/[\s-]+/).map((w) => w.length));
  const total = (name || "").length;
  return Math.max(0.5, Math.min(1, maxSegment / longest, 26 / Math.max(total, 1)));
};

/** Stable small number from a string, for picking burst shapes and tilts. */
export const seedOf = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
