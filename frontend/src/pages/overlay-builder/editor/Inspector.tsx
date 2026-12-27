import {
  AlignCenterHorizontal, AlignCenterVertical, ArrowDownToLine, ArrowUpToLine, Copy, Lock, Maximize2, Trash2, Unlock,
} from "lucide-react";
import { BASES, DEFAULT_THEME, FONTS } from "../lib";
import { widgetDef } from "../widgets/registry";
import type { Layout, OTeam, OverlayTheme, Props, Widget } from "../types";
import { ColorInput, FieldEditor, NumberInput, Row } from "./fields";
import type { Backdrop } from "./Stage";

export const SIZES = [
  { value: "1920x1080", label: "1920 × 1080 (Full HD)" },
  { value: "1280x720", label: "1280 × 720 (HD)" },
  { value: "2560x1440", label: "2560 × 1440 (QHD)" },
  { value: "1080x1920", label: "1080 × 1920 (Vertical)" },
];

const PRESETS: { name: string; theme: Partial<OverlayTheme> }[] = [
  { name: "Gold night", theme: { accent: "#f5b301", accent2: "#ff4fd8", panel: "rgba(10, 12, 28, 0.86)", text: "#ffffff" } },
  { name: "Neon", theme: { accent: "#22d3ee", accent2: "#a855f7", panel: "rgba(6, 10, 24, 0.85)", text: "#ffffff" } },
  { name: "Foil", theme: { accent: "#ff4fd8", accent2: "#3ef0ff", panel: "rgba(16, 6, 28, 0.88)", text: "#ffffff" } },
  { name: "Pitch", theme: { accent: "#a3e635", accent2: "#22c55e", panel: "rgba(4, 18, 10, 0.86)", text: "#f0fdf4" } },
  { name: "Fire", theme: { accent: "#f97316", accent2: "#ef4444", panel: "rgba(24, 8, 4, 0.86)", text: "#fff7ed" } },
  { name: "Daylight", theme: { accent: "#2563eb", accent2: "#db2777", panel: "rgba(255, 255, 255, 0.92)", text: "#0f172a", muted: "rgba(15, 23, 42, 0.6)" } },
];

export const WidgetInspector = ({ widget, update, updateProps, onDuplicate, onDelete, onOrder, onAlign, tournamentId, teams, onError }: {
  widget: Widget;
  update: (patch: Partial<Widget>) => void;
  updateProps: (key: string, value: unknown) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOrder: (to: "front" | "back") => void;
  onAlign: (how: "h" | "v" | "fill") => void;
  tournamentId: string;
  teams: OTeam[];
  onError: (m: string) => void;
}) => {
  const def = widgetDef(widget.type);
  const props: Props = { ...(def?.props || {}), ...(widget.props || {}) };
  return (
    <div className="ob-inspector">
      <div className="ob-insp-head">
        <input className="obf-input ob-insp-name" value={widget.name ?? def?.label ?? ""} onChange={(e) => update({ name: e.target.value })} aria-label="Widget name" />
        <p className="ob-hint">{def?.blurb}</p>
      </div>
      <div className="ob-insp-actions">
        <button type="button" className="obf-icon" title="Duplicate (⌘D)" onClick={onDuplicate}><Copy size={15} /></button>
        <button type="button" className="obf-icon" title="Bring to front" onClick={() => onOrder("front")}><ArrowUpToLine size={15} /></button>
        <button type="button" className="obf-icon" title="Send to back" onClick={() => onOrder("back")}><ArrowDownToLine size={15} /></button>
        <button type="button" className="obf-icon" title="Centre horizontally" onClick={() => onAlign("h")}><AlignCenterHorizontal size={15} /></button>
        <button type="button" className="obf-icon" title="Centre vertically" onClick={() => onAlign("v")}><AlignCenterVertical size={15} /></button>
        <button type="button" className="obf-icon" title="Fill the canvas" onClick={() => onAlign("fill")}><Maximize2 size={15} /></button>
        <button type="button" className="obf-icon" title={widget.locked ? "Unlock" : "Lock"} onClick={() => update({ locked: !widget.locked })}>{widget.locked ? <Lock size={15} /> : <Unlock size={15} />}</button>
        <button type="button" className="obf-icon obf-danger" title="Delete (⌫)" onClick={onDelete}><Trash2 size={15} /></button>
      </div>

      <section className="ob-insp-sec">
        <h4>Position</h4>
        <div className="obf-grid4">
          <Row label="X"><NumberInput value={widget.x} onChange={(x) => update({ x })} /></Row>
          <Row label="Y"><NumberInput value={widget.y} onChange={(y) => update({ y })} /></Row>
          <Row label="W"><NumberInput value={widget.w} min={8} onChange={(w) => update({ w: Math.max(8, w) })} /></Row>
          <Row label="H"><NumberInput value={widget.h} min={8} onChange={(h) => update({ h: Math.max(8, h) })} /></Row>
        </div>
        <div className="obf-grid2">
          <Row label="Rotation"><NumberInput value={widget.rotation} min={-180} max={180} onChange={(rotation) => update({ rotation })} /></Row>
          <Row label="Opacity">
            <div className="obf-range">
              <input type="range" min={0} max={1} step={0.05} value={widget.opacity} onChange={(e) => update({ opacity: Number(e.target.value) })} />
              <span>{Math.round(widget.opacity * 100)}%</span>
            </div>
          </Row>
        </div>
      </section>

      {def ? (
        <section className="ob-insp-sec">
          <h4>Settings</h4>
          {def.fields.filter((f) => !f.when || f.when(props)).map((f) => (
            <FieldEditor key={f.key} field={f} props={props} set={updateProps} tournamentId={tournamentId} teams={teams} onError={onError} />
          ))}
        </section>
      ) : null}
    </div>
  );
};

export const LayoutInspector = ({ layout, setTheme, setSize, rename, backdrop, setBackdrop, grid, setGrid, snap, setSnap }: {
  layout: Layout;
  setTheme: (patch: Partial<OverlayTheme>) => void;
  setSize: (w: number, h: number) => void;
  rename: (name: string) => void;
  backdrop: Backdrop;
  setBackdrop: (b: Backdrop) => void;
  grid: boolean;
  setGrid: (b: boolean) => void;
  snap: boolean;
  setSnap: (b: boolean) => void;
}) => {
  const t = { ...DEFAULT_THEME, ...(layout.theme || {}) };
  return (
    <div className="ob-inspector">
      <div className="ob-insp-head">
        <input className="obf-input ob-insp-name" value={layout.name} onChange={(e) => rename(e.target.value)} aria-label="Overlay name" />
        <p className="ob-hint">Nothing selected. These settings apply to the whole overlay; each widget can override its colours.</p>
      </div>

      <section className="ob-insp-sec">
        <h4>Base theme</h4>
        <div className="ob-bases">
          {BASES.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`ob-base ob-base-pick-${b.id}${(t.base || "classic") === b.id ? " is-on" : ""}`}
              aria-pressed={(t.base || "classic") === b.id}
              onClick={() => setTheme(b.theme)}
            >
              <span className="ob-base-sw">{b.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
              <b>{b.name}</b>
              <small>{b.blurb}</small>
            </button>
          ))}
        </div>
        <p className="ob-hint">A card base restyles every widget as Card theme graphics and sets these colours. The Card theme widgets use its edition.</p>
      </section>

      <section className="ob-insp-sec">
        <h4>Canvas</h4>
        <Row label="Size">
          <select className="obf-input" value={`${layout.width}x${layout.height}`} onChange={(e) => { const [w, h] = e.target.value.split("x").map(Number); setSize(w, h); }}>
            {SIZES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Row>
        <Row label="Builder background" help="Only in the builder. OBS always gets a transparent page.">
          <select className="obf-input" value={backdrop} onChange={(e) => setBackdrop(e.target.value as Backdrop)}>
            <option value="checker">Transparent (checkerboard)</option>
            <option value="photo">Sample camera shot</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="green">Green screen</option>
          </select>
        </Row>
        <label className="obf-toggle"><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /><i /><span>Show grid</span></label>
        <label className="obf-toggle"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /><i /><span>Snap to edges and centres</span><em className="obf-help">Hold Alt while dragging to place freely.</em></label>
      </section>

      <section className="ob-insp-sec">
        <h4>Theme</h4>
        <div className="ob-presets">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" className="ob-preset" onClick={() => setTheme(p.theme)} title={p.name}>
              <i style={{ background: p.theme.accent }} /><i style={{ background: p.theme.accent2 }} /><i style={{ background: p.theme.panel }} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        <Row label="Accent"><ColorInput allowEmpty={false} value={t.accent} onChange={(accent) => setTheme({ accent })} /></Row>
        <Row label="Second accent"><ColorInput allowEmpty={false} value={t.accent2} onChange={(accent2) => setTheme({ accent2 })} /></Row>
        <Row label="Panels"><ColorInput allowEmpty={false} value={t.panel} onChange={(panel) => setTheme({ panel })} /></Row>
        <Row label="Text"><ColorInput allowEmpty={false} value={t.text} onChange={(text) => setTheme({ text })} /></Row>
        <Row label="Headline font">
          <select className="obf-input" value={t.display} onChange={(e) => setTheme({ display: e.target.value })}>
            {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Row>
        <Row label="Body font">
          <select className="obf-input" value={t.font} onChange={(e) => setTheme({ font: e.target.value })}>
            {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Row>
        <Row label="Corner radius">
          <div className="obf-range">
            <input type="range" min={0} max={40} value={t.radius} onChange={(e) => setTheme({ radius: Number(e.target.value) })} />
            <span>{t.radius}</span>
          </div>
        </Row>
      </section>
    </div>
  );
};
