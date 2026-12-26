import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Canvas } from "../Canvas";
import type { Layout, OverlayData, Widget } from "../types";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const DIRS: Dir[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export type Backdrop = "checker" | "dark" | "light" | "green" | "photo";

interface Guides { x: number[]; y: number[] }

interface Props {
  layout: Layout;
  data: OverlayData;
  selected: string[];
  setSelected: (ids: string[]) => void;
  /** Called once when a drag/resize/rotate starts, so it can be undone as one step. */
  beginGesture: () => void;
  /** Live update while a gesture runs. */
  patchWidgets: (fn: (ws: Widget[]) => Widget[]) => void;
  onDropWidget: (type: string, x: number, y: number) => void;
  zoom: "fit" | number;
  onScale: (s: number) => void;
  backdrop: Backdrop;
  backdropImage?: string | null;
  grid: boolean;
  snap: boolean;
  preview: boolean;
}

const SNAP_PX = 7;

export const Stage = ({
  layout, data, selected, setSelected, beginGesture, patchWidgets, onDropWidget, zoom, onScale,
  backdrop, backdropImage, grid, snap, preview,
}: Props) => {
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.5);
  const [guides, setGuides] = useState<Guides>({ x: [], y: [] });
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const W = layout.width, H = layout.height;
  const scale = zoom === "fit" ? fit : zoom;

  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const measure = () => {
      const pad = 48;
      setFit(Math.max(0.1, Math.min((el.clientWidth - pad) / W, (el.clientHeight - pad) / H)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [W, H]);

  useEffect(() => onScale(scale), [scale, onScale]);

  const toCanvas = useCallback((cx: number, cy: number) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (cx - r.left) / scale, y: (cy - r.top) / scale };
  }, [scale]);

  /** Snap lines from the canvas and every widget not being moved. */
  const targets = useCallback((moving: Set<string>) => {
    const xs = [0, W / 2, W], ys = [0, H / 2, H];
    for (const w of layout.widgets) {
      if (moving.has(w.id) || w.hidden) continue;
      xs.push(w.x, w.x + w.w / 2, w.x + w.w);
      ys.push(w.y, w.y + w.h / 2, w.y + w.h);
    }
    return { xs, ys };
  }, [layout.widgets, W, H]);

  const nearest = (cands: number[], lines: number[], thr: number) => {
    let best: { d: number; line: number } | null = null;
    for (const c of cands) for (const l of lines) {
      const d = l - c;
      if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line: l };
    }
    return best;
  };

  /* ── Move ─────────────────────────────────────────────────────────────── */
  const startMove = (e: RPointerEvent, w: Widget) => {
    if (preview || e.button !== 0) return;
    e.stopPropagation();
    let ids = selected;
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      ids = selected.includes(w.id) ? selected.filter((i) => i !== w.id) : [...selected, w.id];
      setSelected(ids);
      return;
    }
    if (!selected.includes(w.id)) { ids = [w.id]; setSelected(ids); }
    const movable = layout.widgets.filter((x) => ids.includes(x.id) && !x.locked);
    if (!movable.length) return;
    const start = toCanvas(e.clientX, e.clientY);
    const origin = new Map(movable.map((x) => [x.id, { x: x.x, y: x.y }]));
    const box = {
      x: Math.min(...movable.map((m) => m.x)), y: Math.min(...movable.map((m) => m.y)),
      r: Math.max(...movable.map((m) => m.x + m.w)), b: Math.max(...movable.map((m) => m.y + m.h)),
    };
    const t = targets(new Set(origin.keys()));
    let began = false;
    const onMove = (ev: PointerEvent) => {
      const p = toCanvas(ev.clientX, ev.clientY);
      let dx = p.x - start.x, dy = p.y - start.y;
      if (!began) {
        if (Math.hypot(dx, dy) * scale < 3) return;
        began = true;
        beginGesture();
      }
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const g: Guides = { x: [], y: [] };
      if (snap && !ev.altKey) {
        const thr = SNAP_PX / scale;
        const sx = nearest([box.x + dx, (box.x + box.r) / 2 + dx, box.r + dx], t.xs, thr);
        const sy = nearest([box.y + dy, (box.y + box.b) / 2 + dy, box.b + dy], t.ys, thr);
        if (sx) { dx += sx.d; g.x.push(sx.line); }
        if (sy) { dy += sy.d; g.y.push(sy.line); }
      }
      setGuides(g);
      patchWidgets((ws) => ws.map((x) => {
        const o = origin.get(x.id);
        return o ? { ...x, x: Math.round(o.x + dx), y: Math.round(o.y + dy) } : x;
      }));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setGuides({ x: [], y: [] });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /* ── Resize ───────────────────────────────────────────────────────────── */
  const startResize = (e: RPointerEvent, w: Widget, dir: Dir) => {
    e.stopPropagation();
    e.preventDefault();
    beginGesture();
    const start = toCanvas(e.clientX, e.clientY);
    const o = { x: w.x, y: w.y, w: w.w, h: w.h };
    const ratio = o.w / o.h;
    const t = targets(new Set([w.id]));
    const onMove = (ev: PointerEvent) => {
      const p = toCanvas(ev.clientX, ev.clientY);
      const dx = p.x - start.x, dy = p.y - start.y;
      let { x, y, w: nw, h: nh } = o;
      const g: Guides = { x: [], y: [] };
      const thr = SNAP_PX / scale;
      const doSnap = snap && !ev.altKey;
      if (dir.includes("e")) {
        nw = o.w + dx;
        const s = doSnap && nearest([x + nw], t.xs, thr);
        if (s) { nw += s.d; g.x.push(s.line); }
      }
      if (dir.includes("w")) {
        let nx = o.x + dx;
        const s = doSnap && nearest([nx], t.xs, thr);
        if (s) { nx += s.d; g.x.push(s.line); }
        nw = o.w + (o.x - nx); x = nx;
      }
      if (dir.includes("s")) {
        nh = o.h + dy;
        const s = doSnap && nearest([y + nh], t.ys, thr);
        if (s) { nh += s.d; g.y.push(s.line); }
      }
      if (dir.includes("n")) {
        let ny = o.y + dy;
        const s = doSnap && nearest([ny], t.ys, thr);
        if (s) { ny += s.d; g.y.push(s.line); }
        nh = o.h + (o.y - ny); y = ny;
      }
      if (ev.shiftKey && dir.length === 2) {
        if (nw / nh > ratio) nw = nh * ratio; else nh = nw / ratio;
        if (dir.includes("w")) x = o.x + o.w - nw;
        if (dir.includes("n")) y = o.y + o.h - nh;
      }
      if (nw < 8) { if (dir.includes("w")) x -= 8 - nw; nw = 8; }
      if (nh < 8) { if (dir.includes("n")) y -= 8 - nh; nh = 8; }
      setGuides(g);
      patchWidgets((ws) => ws.map((it) => (it.id === w.id ? { ...it, x: Math.round(x), y: Math.round(y), w: Math.round(nw), h: Math.round(nh) } : it)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setGuides({ x: [], y: [] });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /* ── Rotate ───────────────────────────────────────────────────────────── */
  const startRotate = (e: RPointerEvent, w: Widget) => {
    e.stopPropagation();
    e.preventDefault();
    beginGesture();
    const cx = w.x + w.w / 2, cy = w.y + w.h / 2;
    const onMove = (ev: PointerEvent) => {
      const p = toCanvas(ev.clientX, ev.clientY);
      let a = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      if (a > 180) a -= 360;
      a = ev.shiftKey ? Math.round(a / 15) * 15 : Math.abs(a) < 3 ? 0 : Math.round(a);
      patchWidgets((ws) => ws.map((it) => (it.id === w.id ? { ...it, rotation: a } : it)));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /* ── Marquee on empty canvas ──────────────────────────────────────────── */
  const startMarquee = (e: RPointerEvent) => {
    if (preview || e.button !== 0) return;
    const additive = e.shiftKey || e.metaKey || e.ctrlKey;
    const base = additive ? selected : [];
    if (!additive) setSelected([]);
    const s = toCanvas(e.clientX, e.clientY);
    const onMove = (ev: PointerEvent) => {
      const p = toCanvas(ev.clientX, ev.clientY);
      const r = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) };
      setMarquee(r);
      const hit = layout.widgets.filter((w) => !w.locked && !w.hidden && w.x < r.x + r.w && w.x + w.w > r.x && w.y < r.y + r.h && w.y + w.h > r.y).map((w) => w.id);
      setSelected([...new Set([...base, ...hit])]);
    };
    const onUp = () => {
      setMarquee(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const single = selected.length === 1 ? layout.widgets.find((w) => w.id === selected[0]) : null;
  const hs = 11 / scale;

  return (
    <div
      ref={viewRef}
      className={`ob-stage ob-bg-${backdrop}`}
      onPointerDown={(e) => { if (e.target === e.currentTarget) setSelected([]); }}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("application/x-ob-widget")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
      onDrop={(e) => {
        const type = e.dataTransfer.getData("application/x-ob-widget");
        if (!type || !canvasRef.current) return;
        e.preventDefault();
        const p = toCanvas(e.clientX, e.clientY);
        onDropWidget(type, p.x, p.y);
      }}
    >
      <div className="ob-stage-inner" style={{ width: W * scale, height: H * scale }}>
        <div
          ref={canvasRef}
          className={`ob-canvas-wrap ob-bg-${backdrop}`}
          style={{
            width: W, height: H, transform: `scale(${scale})`,
            backgroundImage: backdrop === "photo" && backdropImage ? `url(${backdropImage})` : undefined,
          }}
          onPointerDown={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains("ob-canvas")) startMarquee(e); }}
        >
          <Canvas layout={layout} data={data} editing={!preview} showHidden={false} />
          {grid && !preview ? <div className="ob-grid" style={{ backgroundSize: `${W / 24}px ${H / 13.5}px` }} /> : null}
          {!preview ? (
            <div className="ob-hits">
              {layout.widgets.map((w, i) => {
                if (w.hidden) return null;
                const sel = selected.includes(w.id);
                return (
                  <div
                    key={w.id}
                    className={`ob-hit ${sel ? "is-selected" : ""} ${w.locked ? "is-locked" : ""}`}
                    style={{ left: w.x, top: w.y, width: w.w, height: w.h, zIndex: i + 1, transform: w.rotation ? `rotate(${w.rotation}deg)` : undefined, ["--s" as string]: 1 / scale }}
                    onPointerDown={(e) => startMove(e, w)}
                    onDoubleClick={(e) => e.stopPropagation()}
                  >
                    {sel && single?.id === w.id && !w.locked ? (
                      <>
                        {DIRS.map((d) => (
                          <span key={d} className={`ob-handle ob-h-${d}`} style={{ width: hs, height: hs }} onPointerDown={(e) => startResize(e, w, d)} />
                        ))}
                        <span className="ob-rot" style={{ width: hs * 1.2, height: hs * 1.2, top: -hs * 3.2 }} onPointerDown={(e) => startRotate(e, w)} />
                        <span className="ob-size" style={{ fontSize: 11 / scale }}>{Math.round(w.w)} × {Math.round(w.h)}</span>
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
          {guides.x.map((x, i) => <div key={`gx${i}`} className="ob-guide ob-guide-v" style={{ left: x, width: 1 / scale }} />)}
          {guides.y.map((y, i) => <div key={`gy${i}`} className="ob-guide ob-guide-h" style={{ top: y, height: 1 / scale }} />)}
          {marquee ? <div className="ob-marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, borderWidth: 1 / scale }} /> : null}
        </div>
      </div>
    </div>
  );
};
