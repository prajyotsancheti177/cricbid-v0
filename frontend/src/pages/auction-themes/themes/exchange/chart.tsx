import { useId, useLayoutEffect, useRef, useState } from "react";

/**
 * The bid ladder drawn as a stepped price chart, sized to its parent in real
 * pixels (ResizeObserver) so strokes, dots and labels never distort.
 *
 * points[0] is the opening (base) price; the rest are bids, oldest → newest.
 * The newest step is a separate path keyed on `pulseKey`, so each bid draws in.
 */

export interface ChartPoint {
  value: number;
  colour: string;
}

interface Props {
  points: ChartPoint[];
  colour: string;
  revealKey: string | number | null;
  pulseKey: number | null;
  pulseDir: "up" | "down" | null;
  format: (n: number) => string;
  axis?: boolean;
  tag?: boolean;
  minSlots?: number;
  /** Draw the dashed all-time-high line at this value (record sale). */
  ath?: number | null;
  /** Vertical padding scale for very small charts. */
  compact?: boolean;
}

const niceStep = (x: number) => {
  if (!isFinite(x) || x <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const f = x / p;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * p;
};

const useSize = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (w: number, h: number) =>
      setSize((p) => (Math.abs(p.w - w) < 1 && Math.abs(p.h - h) < 1 ? p : { w, h }));
    measure(el.clientWidth, el.clientHeight);
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) measure(r.width, r.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
};

export const PriceChart = ({ points, colour, revealKey, pulseKey, pulseDir, format, axis = true, tag = true, minSlots = 6, ath = null, compact = false }: Props) => {
  const [ref, { w, h }] = useSize();
  const gid = `exg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const pts = points.length ? points : [{ value: 0, colour }];
  const vals = pts.map((p) => p.value);
  const opening = vals[0] || 1;
  const maxV = Math.max(...vals, ath ?? 0);
  const minV = Math.min(...vals);
  const hiRaw = Math.max(maxV * 1.12, opening * 1.5, minV + 1);
  const loRaw = Math.max(0, minV - (hiRaw - minV) * 0.14);
  const step = niceStep((hiRaw - loRaw) / 4);
  const hi = Math.ceil(hiRaw / step) * step;
  const lo = Math.floor(loRaw / step) * step;

  const pl = compact ? 4 : 14;
  const pr = axis || tag ? (compact ? 8 : 78) : 8;
  const pt = compact ? 8 : 22;
  const pb = compact ? 6 : 18;
  const plotW = Math.max(10, w - pl - pr);
  const plotH = Math.max(10, h - pt - pb);
  const segs = Math.max(pts.length - 1, minSlots);
  const x = (i: number) => pl + (i * plotW * 0.92) / segs;
  const y = (v: number) => pt + plotH - ((v - lo) / (hi - lo || 1)) * plotH;
  const xRight = pl + plotW;
  const yBottom = pt + plotH;

  const n = pts.length;
  const last = pts[n - 1];
  const stepPath = (from: number, to: number) => {
    let d = `M${x(from).toFixed(1)} ${y(pts[from].value).toFixed(1)}`;
    for (let i = from + 1; i <= to; i++) d += ` H${x(i).toFixed(1)} V${y(pts[i].value).toFixed(1)}`;
    return d;
  };
  const mainPath = n >= 2 ? stepPath(0, n - 2) : null;
  const segPath = n >= 2 ? stepPath(n - 2, n - 1) : null;
  let area = `M${x(0).toFixed(1)} ${yBottom} V${y(pts[0].value).toFixed(1)}`;
  for (let i = 1; i < n; i++) area += ` H${x(i).toFixed(1)} V${y(pts[i].value).toFixed(1)}`;
  area += ` H${xRight} V${yBottom} Z`;

  const grid: number[] = [];
  for (let v = lo; v <= hi + 0.0001; v += step) grid.push(v);

  const lx = x(n - 1);
  const ly = y(last.value);
  const athY = ath !== null ? y(ath) : null;

  return (
    <div ref={ref} className="ex-chart">
      {w > 0 && h > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colour} stopOpacity={0.36} />
              <stop offset="70%" stopColor={colour} stopOpacity={0.06} />
              <stop offset="100%" stopColor={colour} stopOpacity={0} />
            </linearGradient>
          </defs>

          {/* grid */}
          {grid.map((v) => (
            <g key={v}>
              <line x1={pl} x2={xRight} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.055)" strokeWidth={1} />
              {axis && !compact && (
                <text x={xRight + 10} y={y(v) + 4} className="ex-svgtxt">
                  {format(v)}
                </text>
              )}
            </g>
          ))}
          {!compact &&
            Array.from({ length: segs + 1 }, (_, i) => (
              <line key={`v${i}`} x1={x(i)} x2={x(i)} y1={pt} y2={yBottom} stroke="rgba(255,255,255,0.028)" strokeWidth={1} />
            ))}

          {/* opening reference */}
          <line x1={pl} x2={xRight} y1={y(opening)} y2={y(opening)} stroke="rgba(255,255,255,0.22)" strokeDasharray="2 5" strokeWidth={1} />
          {!compact && (
            <text x={pl + 4} y={y(opening) + 15} className="ex-svgtxt">
              OPEN {format(opening)}
            </text>
          )}

          {/* area */}
          <path key={`a${revealKey}`} d={area} fill={`url(#${gid})`} className="ex-area" />

          {/* all-time high */}
          {athY !== null && (
            <g className="ex-athline">
              <line x1={pl} x2={xRight} y1={athY} y2={athY} stroke="#f5a524" strokeWidth={compact ? 1.5 : 2} strokeDasharray="7 6" />
              {!compact && (
                <text x={pl + 4} y={athY - 8} className="ex-svgtxt ex-svgtxt-ath">
                  PREVIOUS ALL-TIME HIGH
                </text>
              )}
            </g>
          )}

          {/* current price line to the axis */}
          <line x1={lx} x2={xRight} y1={ly} y2={ly} stroke={colour} strokeOpacity={0.55} strokeDasharray="3 4" strokeWidth={1} />

          {/* ladder */}
          {mainPath && (
            <path key={`m${revealKey}`} d={mainPath} pathLength={1} fill="none" stroke={colour} strokeWidth={compact ? 2 : 2.5} strokeLinejoin="miter" className="ex-draw" />
          )}
          {segPath && (
            <path
              key={`s${pulseKey ?? 0}-${revealKey}`}
              d={segPath}
              pathLength={1}
              fill="none"
              stroke={pulseDir === "down" ? "#ef4444" : colour}
              strokeWidth={compact ? 2.5 : 3}
              strokeLinejoin="miter"
              className="ex-draw-seg"
            />
          )}

          {/* bid dots */}
          {!compact &&
            pts.slice(1, -1).map((p, i) => (
              <circle key={i} cx={x(i + 1)} cy={y(p.value)} r={3.5} fill={p.colour} stroke="#05070a" strokeWidth={1.5} />
            ))}
          {athY !== null && n >= 2 && (
            <circle cx={lx} cy={athY} r={6} fill="none" stroke="#f5a524" strokeWidth={2} className="ex-burst" />
          )}
          <circle cx={lx} cy={ly} r={compact ? 4 : 6} fill="none" stroke={n >= 2 ? last.colour : "#e9eff3"} strokeWidth={1.5} className="ex-ping" />
          <circle
            key={`d${pulseKey ?? 0}`}
            cx={lx}
            cy={ly}
            r={compact ? 3.5 : 5.5}
            fill={n >= 2 ? last.colour : "#e9eff3"}
            stroke="#05070a"
            strokeWidth={2}
            className="ex-pop"
          />

          {/* price tag on the axis */}
          {tag && !compact && (
            <g>
              <rect x={xRight + 4} y={ly - 12} width={pr - 6} height={24} fill={n >= 2 ? colour : "#2a343c"} />
              {pulseKey !== null && pulseDir === "down" && <rect key={`u${pulseKey}`} x={xRight + 4} y={ly - 12} width={pr - 6} height={24} fill="#ef4444" className="ex-fadeout" />}
              <text x={xRight + 10} y={ly + 4.5} className="ex-svgtxt ex-svgtag" fill={n >= 2 ? "#03140a" : "#e9eff3"}>
                {format(last.value)}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  );
};
