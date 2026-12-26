import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, Check, CircleAlert, Copy, ExternalLink, Eye, Grid3x3, Layers as LayersIcon, Loader2, Minus, Plus,
  Redo2, Shapes, Undo2, Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import pushkarPhoto from "@/assets/demo-player-pushkar.jpg";
import { obsUrl, overlayApi } from "./api";
import { demoStep, makeDemoData, useLiveOverlay } from "./data";
import { clone, uid } from "./lib";
import { makeWidget } from "./templates";
import type { Layout, OverlayTheme, Widget } from "./types";
import { widgetDef } from "./widgets/registry";
import { LayoutInspector, WidgetInspector } from "./editor/Inspector";
import { Layers, Library } from "./editor/Panels";
import { Stage, type Backdrop } from "./editor/Stage";
import "./builder.css";

type SaveState = "saved" | "dirty" | "saving" | "error";
const HISTORY = 100;

const OverlayBuilder = () => {
  const { tournamentId = "", layoutId = "" } = useParams();
  const { toast } = useToast();
  const [layout, setLayout] = useState<Layout | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [tab, setTab] = useState<"widgets" | "layers">("widgets");
  const [save, setSave] = useState<SaveState>("saved");
  const [autosave, setAutosave] = useState(true);
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [scale, setScale] = useState(0.5);
  const [backdrop, setBackdrop] = useState<Backdrop>("photo");
  const [grid, setGrid] = useState(false);
  const [snap, setSnap] = useState(true);
  const [preview, setPreview] = useState(false);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const past = useRef<Layout[]>([]);
  const future = useRef<Layout[]>([]);
  const [, bumpHistory] = useState(0);
  const clipboard = useRef<Widget[]>([]);
  const layoutRef = useRef<Layout | null>(null);
  layoutRef.current = layout;
  const revision = useRef(0);

  const err = useCallback((m: string) => toast({ title: "Something went wrong", description: m, variant: "destructive" }), [toast]);

  /* ── Load ─────────────────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    overlayApi.get(tournamentId, layoutId)
      .then((l) => { if (!cancelled) setLayout(l); })
      .catch((e) => { if (!cancelled) setLoadError(e.message); });
    return () => { cancelled = true; };
  }, [tournamentId, layoutId]);

  /* ── Data: demo with simulate buttons, or the real auction ────────────── */
  const live = useLiveOverlay(layout?.publicKey, { pollMs: 20000 });
  const [demo, setDemo] = useState(() => makeDemoData());
  useEffect(() => {
    if (live.data?.tournament?.name) setDemo((d) => ({ ...d, tournament: { id: "demo", name: live.data!.tournament!.name } }));
  }, [live.data?.tournament?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const data = mode === "live" && live.data ? live.data : demo;
  const realTeams = live.data?.teams || [];

  /* ── Editing with undo ────────────────────────────────────────────────── */
  const markDirty = () => { revision.current += 1; setSave("dirty"); };

  const snapshot = useCallback(() => {
    const cur = layoutRef.current;
    if (!cur) return;
    past.current = [...past.current.slice(-HISTORY + 1), clone(cur)];
    future.current = [];
    bumpHistory((n) => n + 1);
  }, []);

  /** A one-off change: one undo step. */
  const change = useCallback((fn: (l: Layout) => Layout) => {
    snapshot();
    setLayout((l) => (l ? fn(l) : l));
    markDirty();
  }, [snapshot]);

  /** A step inside a gesture; the gesture's snapshot was taken at its start. */
  const patchWidgets = useCallback((fn: (ws: Widget[]) => Widget[]) => {
    setLayout((l) => (l ? { ...l, widgets: fn(l.widgets) } : l));
    markDirty();
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev || !layoutRef.current) return;
    future.current.push(clone(layoutRef.current));
    setLayout(prev);
    markDirty();
    bumpHistory((n) => n + 1);
  }, []);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next || !layoutRef.current) return;
    past.current.push(clone(layoutRef.current));
    setLayout(next);
    markDirty();
    bumpHistory((n) => n + 1);
  }, []);

  /* ── Save ─────────────────────────────────────────────────────────────── */
  const saveNow = useCallback(async () => {
    const l = layoutRef.current;
    if (!l) return;
    const rev = revision.current;
    setSave("saving");
    try {
      await overlayApi.update(tournamentId, l.id, { name: l.name, widgets: l.widgets, theme: l.theme, width: l.width, height: l.height });
      setSave(revision.current === rev ? "saved" : "dirty");
    } catch (e) {
      setSave("error");
      err((e as Error).message);
    }
  }, [tournamentId, err]);

  useEffect(() => {
    if (!autosave || save !== "dirty") return;
    const t = window.setTimeout(saveNow, 1200);
    return () => window.clearTimeout(t);
  }, [autosave, save, layout, saveNow]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (save === "dirty" || save === "saving") { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  /* ── Widget operations ────────────────────────────────────────────────── */
  const addWidget = useCallback((type: string, cx?: number, cy?: number) => {
    const l = layoutRef.current;
    const def = widgetDef(type);
    if (!l || !def) return;
    const w = Math.min(def.size.w, l.width), h = Math.min(def.size.h, l.height);
    const x = cx === undefined ? (l.width - w) / 2 : cx - w / 2;
    const y = cy === undefined ? (l.height - h) / 2 : cy - h / 2;
    const widget = makeWidget(type, { x: Math.round(x), y: Math.round(y), w, h });
    change((cur) => ({ ...cur, widgets: [...cur.widgets, widget] }));
    setSelected([widget.id]);
  }, [change]);

  const updateWidget = (id: string, patch: Partial<Widget>) => change((l) => ({ ...l, widgets: l.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));

  // Typing in a field makes many changes; group them into one undo step per burst.
  const lastPropEdit = useRef<{ id: string; key: string; at: number } | null>(null);
  const updateProp = (id: string, key: string, value: unknown) => {
    const prev = lastPropEdit.current;
    const now = Date.now();
    if (!prev || prev.id !== id || prev.key !== key || now - prev.at > 1000) snapshot();
    lastPropEdit.current = { id, key, at: now };
    setLayout((l) => (l ? { ...l, widgets: l.widgets.map((w) => (w.id === id ? { ...w, props: { ...w.props, [key]: value } } : w)) } : l));
    markDirty();
  };

  const removeSelected = useCallback(() => {
    if (!selected.length) return;
    change((l) => ({ ...l, widgets: l.widgets.filter((w) => !selected.includes(w.id)) }));
    setSelected([]);
  }, [selected, change]);

  const duplicateSelected = useCallback(() => {
    const l = layoutRef.current;
    if (!l || !selected.length) return;
    const copies = l.widgets.filter((w) => selected.includes(w.id)).map((w) => ({ ...clone(w), id: uid(), x: w.x + 24, y: w.y + 24, locked: false }));
    change((cur) => ({ ...cur, widgets: [...cur.widgets, ...copies] }));
    setSelected(copies.map((c) => c.id));
  }, [selected, change]);

  const reorder = (id: string, to: "front" | "back" | 1 | -1) => change((l) => {
    const ws = [...l.widgets];
    const i = ws.findIndex((w) => w.id === id);
    if (i < 0) return l;
    const [w] = ws.splice(i, 1);
    const j = to === "front" ? ws.length : to === "back" ? 0 : Math.max(0, Math.min(ws.length, i + to));
    ws.splice(j, 0, w);
    return { ...l, widgets: ws };
  });

  const align = (id: string, how: "h" | "v" | "fill") => change((l) => ({
    ...l,
    widgets: l.widgets.map((w) => w.id !== id ? w
      : how === "h" ? { ...w, x: Math.round((l.width - w.w) / 2) }
      : how === "v" ? { ...w, y: Math.round((l.height - w.h) / 2) }
      : { ...w, x: 0, y: 0, w: l.width, h: l.height, rotation: 0 }),
  }));

  /* ── Keyboard ─────────────────────────────────────────────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && k === "y") { e.preventDefault(); redo(); return; }
      if (mod && k === "s") { e.preventDefault(); saveNow(); return; }
      if (mod && k === "d") { e.preventDefault(); duplicateSelected(); return; }
      if (mod && k === "a") { e.preventDefault(); setSelected((layoutRef.current?.widgets || []).filter((w) => !w.locked && !w.hidden).map((w) => w.id)); return; }
      if (mod && k === "c") { clipboard.current = (layoutRef.current?.widgets || []).filter((w) => selected.includes(w.id)).map(clone); return; }
      if (mod && k === "v" && clipboard.current.length) {
        e.preventDefault();
        const copies = clipboard.current.map((w) => ({ ...clone(w), id: uid(), x: w.x + 32, y: w.y + 32 }));
        clipboard.current = copies;
        change((l) => ({ ...l, widgets: [...l.widgets, ...copies] }));
        setSelected(copies.map((c) => c.id));
        return;
      }
      if (k === "escape") { setSelected([]); setPreview(false); return; }
      if ((k === "delete" || k === "backspace") && selected.length) { e.preventDefault(); removeSelected(); return; }
      const arrows: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
      if (arrows[k] && selected.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const [dx, dy] = arrows[k];
        change((l) => ({ ...l, widgets: l.widgets.map((w) => (selected.includes(w.id) && !w.locked ? { ...w, x: w.x + dx * step, y: w.y + dy * step } : w)) }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, undo, redo, saveNow, duplicateSelected, removeSelected, change]);

  const selectedWidget = useMemo(() => (selected.length === 1 ? layout?.widgets.find((w) => w.id === selected[0]) || null : null), [selected, layout]);

  if (loadError) {
    return (
      <div className="ob-shell ob-center">
        <CircleAlert size={28} />
        <p>{loadError}</p>
        <Link className="obf-btn" to={`/tournament/${tournamentId}/manage/overlay-builder`}>Back to overlays</Link>
      </div>
    );
  }
  if (!layout) return <div className="ob-shell ob-center"><Loader2 className="obf-spin" /></div>;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(obsUrl(layout.publicKey));
      toast({ title: "OBS link copied", description: `Add it as a Browser source at ${layout.width} × ${layout.height}.` });
    } catch {
      err("Couldn't copy. Select the link from the overlay list instead.");
    }
  };

  const zoomBy = (d: number) => setZoom(Math.max(0.1, Math.min(2, Math.round(((zoom === "fit" ? scale : zoom) + d) * 10) / 10)));

  return (
    <div className="ob-shell">
      <header className="ob-top">
        <Link to={`/tournament/${tournamentId}/manage/overlay-builder`} className="obf-icon" title="Back to overlays"><ArrowLeft size={18} /></Link>
        <input className="ob-name" value={layout.name} onChange={(e) => { const name = e.target.value; setLayout((l) => (l ? { ...l, name } : l)); markDirty(); }} aria-label="Overlay name" />
        <span className={`ob-save ob-save-${save}`}>
          {save === "saving" ? <><Loader2 size={13} className="obf-spin" /> Saving</> : save === "saved" ? <><Check size={13} /> Saved{autosave ? " · live in OBS" : ""}</> : save === "error" ? <><CircleAlert size={13} /> Not saved</> : <>Unsaved changes</>}
        </span>
        <div className="ob-top-group">
          <button type="button" className="obf-icon" title="Undo (⌘Z)" onClick={undo} disabled={!past.current.length}><Undo2 size={16} /></button>
          <button type="button" className="obf-icon" title="Redo (⇧⌘Z)" onClick={redo} disabled={!future.current.length}><Redo2 size={16} /></button>
        </div>
        <div className="ob-top-group">
          <button type="button" className="obf-icon" title="Zoom out" onClick={() => zoomBy(-0.1)}><Minus size={15} /></button>
          <button type="button" className="ob-zoom" onClick={() => setZoom("fit")} title="Fit to screen">{Math.round(scale * 100)}%</button>
          <button type="button" className="obf-icon" title="Zoom in" onClick={() => zoomBy(0.1)}><Plus size={15} /></button>
          <button type="button" className={`obf-icon ${grid ? "is-on" : ""}`} title="Grid" onClick={() => setGrid(!grid)}><Grid3x3 size={15} /></button>
        </div>
        <div className="ob-seg" role="group" aria-label="Data">
          <button type="button" className={mode === "demo" ? "is-on" : ""} onClick={() => setMode("demo")}>Demo data</button>
          <button type="button" className={mode === "live" ? "is-on" : ""} onClick={() => setMode("live")} disabled={!live.data}>
            Live auction {live.data?.live.isActive ? <i className="ob-dot" /> : null}
          </button>
        </div>
        {mode === "demo" ? (
          <div className="ob-sim" title="Play the demo auction to see how widgets react">
            <Zap size={14} />
            <button type="button" onClick={() => setDemo((d) => demoStep(d, "bid"))}>Bid</button>
            <button type="button" onClick={() => setDemo((d) => demoStep(d, "sold"))}>Sold</button>
            <button type="button" onClick={() => setDemo((d) => demoStep(d, "record"))}>Record</button>
            <button type="button" onClick={() => setDemo((d) => demoStep(d, "unsold"))}>Unsold</button>
            <button type="button" onClick={() => setDemo((d) => demoStep(d, "next"))}>Next player</button>
          </div>
        ) : null}
        <div className="ob-top-right">
          <label className="obf-toggle ob-autosave" title="Save automatically; open OBS sources update within seconds">
            <input type="checkbox" checked={autosave} onChange={(e) => setAutosave(e.target.checked)} /><i /><span>Auto-save</span>
          </label>
          {!autosave || save === "error" ? <button type="button" className="obf-btn" onClick={saveNow} disabled={save === "saving" || save === "saved"}>Save</button> : null}
          <button type="button" className={`obf-btn ${preview ? "is-on" : ""}`} onClick={() => { setPreview(!preview); setSelected([]); }}><Eye size={14} /> {preview ? "Exit preview" : "Preview"}</button>
          <a className="obf-btn" href={obsUrl(layout.publicKey)} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open</a>
          <button type="button" className="obf-btn obf-primary" onClick={copyLink}><Copy size={14} /> Copy OBS link</button>
        </div>
      </header>

      <aside className="ob-left">
        <div className="ob-tabs">
          <button type="button" className={tab === "widgets" ? "is-on" : ""} onClick={() => setTab("widgets")}><Shapes size={14} /> Widgets</button>
          <button type="button" className={tab === "layers" ? "is-on" : ""} onClick={() => setTab("layers")}><LayersIcon size={14} /> Layers <small>{layout.widgets.length}</small></button>
        </div>
        <div className="ob-left-body">
          {tab === "widgets" ? <Library onAdd={(t) => addWidget(t)} /> : (
            <Layers
              widgets={layout.widgets}
              selected={selected}
              onSelect={(id, add) => setSelected((s) => (add ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]))}
              onToggle={(id, key) => change((l) => ({ ...l, widgets: l.widgets.map((w) => (w.id === id ? { ...w, [key]: !w[key] } : w)) }))}
              onMove={(id, d) => reorder(id, d)}
            />
          )}
        </div>
      </aside>

      <main className="ob-main">
        <Stage
          layout={layout}
          data={data}
          selected={selected}
          setSelected={setSelected}
          beginGesture={snapshot}
          patchWidgets={patchWidgets}
          onDropWidget={(t, x, y) => addWidget(t, x, y)}
          zoom={zoom}
          onScale={setScale}
          backdrop={backdrop}
          backdropImage={pushkarPhoto}
          grid={grid}
          snap={snap}
          preview={preview}
        />
        {mode === "live" && live.data && !live.data.live.isActive ? <div className="ob-banner">No auction is running, so live widgets show their empty state. Switch to Demo data to design with sample players.</div> : null}
      </main>

      <aside className="ob-right">
        {selectedWidget ? (
          <WidgetInspector
            key={selectedWidget.id}
            widget={selectedWidget}
            update={(patch) => updateWidget(selectedWidget.id, patch)}
            updateProps={(k, v) => updateProp(selectedWidget.id, k, v)}
            onDuplicate={duplicateSelected}
            onDelete={removeSelected}
            onOrder={(to) => reorder(selectedWidget.id, to)}
            onAlign={(how) => align(selectedWidget.id, how)}
            tournamentId={tournamentId}
            teams={realTeams}
            onError={err}
          />
        ) : selected.length > 1 ? (
          <div className="ob-inspector">
            <div className="ob-insp-head"><b>{selected.length} widgets selected</b><p className="ob-hint">Drag to move them together. Arrow keys nudge (Shift for 10px).</p></div>
            <div className="ob-insp-actions">
              <button type="button" className="obf-btn" onClick={duplicateSelected}>Duplicate</button>
              <button type="button" className="obf-btn obf-danger" onClick={removeSelected}>Delete</button>
            </div>
          </div>
        ) : (
          <LayoutInspector
            layout={layout}
            setTheme={(patch: Partial<OverlayTheme>) => change((l) => ({ ...l, theme: { ...(l.theme || {}), ...patch } }))}
            setSize={(width, height) => change((l) => ({ ...l, width, height }))}
            rename={(name) => { setLayout((l) => (l ? { ...l, name } : l)); markDirty(); }}
            backdrop={backdrop}
            setBackdrop={setBackdrop}
            grid={grid}
            setGrid={setGrid}
            snap={snap}
            setSnap={setSnap}
          />
        )}
      </aside>
    </div>
  );
};

export default OverlayBuilder;
