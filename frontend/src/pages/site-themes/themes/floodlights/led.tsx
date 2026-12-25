import { useId, type CSSProperties, type ReactElement } from "react";

/**
 * (Copied from the Floodlights auction theme, plus a "/" glyph, so the site
 * theme does not reach into another theme's folder.)
 *
 * A stadium LED dot-matrix renderer. Text is drawn from a classic 5×7 glyph
 * set as SVG dots: every cell of the board shows a dim "unlit" LED, lit cells
 * get a hot white core fading into the colour. `dense` doubles the pitch
 * (each glyph pixel becomes 2×2 LEDs), which reads like a modern high-res
 * stadium board at large sizes.
 *
 * Independent of web fonts, so the price and SOLD read the same in OBS before
 * any font has arrived.
 */

const G: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "10001", "01010", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ",": ["00", "00", "00", "00", "01", "01", "10"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  ":": ["0", "0", "1", "0", "0", "1", "0"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "₹": ["11111", "00010", "11111", "00010", "11100", "00110", "00011"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

interface Props {
  text: string;
  /** Lit LED colour. */
  color: string;
  /** Halo colour; defaults to `color`. */
  glow?: string | null;
  /** Unlit LED colour. */
  off?: string;
  dense?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
  style?: CSSProperties;
}

export const DotMatrix = ({ text, color, glow, off = "rgba(125,211,252,0.075)", dense = true, align = "left", className, style }: Props) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const chars = (text || " ").toUpperCase().split("");
  const lit: [number, number][] = [];
  let x = 0;
  chars.forEach((ch, i) => {
    const g = G[ch] ?? G[" "];
    const w = g[0].length;
    g.forEach((row, y) => {
      for (let c = 0; c < w; c++) if (row[c] === "1") lit.push([x + c, y]);
    });
    x += w + (i < chars.length - 1 ? 1 : 0);
  });
  const k = dense ? 2 : 1;
  const W = Math.max(1, x) * k;
  const H = 7 * k;
  const r = 0.4;
  const par = align === "center" ? "xMidYMid meet" : align === "right" ? "xMaxYMid meet" : "xMinYMid meet";
  const halo = glow === null ? undefined : `drop-shadow(0 0 0.09em ${glow ?? color})`;
  const dots: ReactElement[] = [];
  for (const [cx, cy] of lit) {
    if (dense) {
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) dots.push(<circle key={`${cx}.${cy}.${dx}${dy}`} cx={cx * 2 + dx + 0.5} cy={cy * 2 + dy + 0.5} r={r} />);
    } else {
      dots.push(<circle key={`${cx}.${cy}`} cx={cx + 0.5} cy={cy + 0.5} r={r} />);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={par}
      className={className}
      role="img"
      aria-label={text}
      style={{ display: "block", overflow: "visible", filter: halo, ...style }}
    >
      <defs>
        <pattern id={`o${uid}`} width="1" height="1" patternUnits="userSpaceOnUse">
          <circle cx="0.5" cy="0.5" r={r} fill={off} />
        </pattern>
        <radialGradient id={`l${uid}`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.42" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#o${uid})`} />
      <g fill={`url(#l${uid})`}>{dots}</g>
    </svg>
  );
};
