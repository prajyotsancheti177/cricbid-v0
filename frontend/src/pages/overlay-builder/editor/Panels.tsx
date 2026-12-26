import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, GripVertical, Lock, Search, Unlock } from "lucide-react";
import { CATEGORIES, WIDGETS, widgetDef } from "../widgets/registry";
import type { Widget } from "../types";

export const Library = ({ onAdd }: { onAdd: (type: string) => void }) => {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? WIDGETS.filter((w) => `${w.label} ${w.blurb} ${w.category}`.toLowerCase().includes(s)) : WIDGETS;
  }, [q]);
  return (
    <div className="ob-lib">
      <div className="ob-search">
        <Search size={14} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${WIDGETS.length} widgets`} />
      </div>
      <p className="ob-hint">Click to add, or drag onto the canvas.</p>
      {CATEGORIES.map((cat) => {
        const items = list.filter((w) => w.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="ob-lib-group">
            <h4>{cat}</h4>
            <div className="ob-lib-grid">
              {items.map((w) => {
                const Icon = w.icon;
                return (
                  <button
                    key={w.type}
                    type="button"
                    className="ob-lib-item"
                    draggable
                    title={w.blurb}
                    onDragStart={(e) => { e.dataTransfer.setData("application/x-ob-widget", w.type); e.dataTransfer.effectAllowed = "copy"; }}
                    onClick={() => onAdd(w.type)}
                  >
                    <Icon size={18} />
                    <span>{w.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      {!list.length ? <p className="ob-hint">No widget matches “{q}”.</p> : null}
    </div>
  );
};

export const Layers = ({ widgets, selected, onSelect, onToggle, onMove }: {
  widgets: Widget[];
  selected: string[];
  onSelect: (id: string, additive: boolean) => void;
  onToggle: (id: string, key: "hidden" | "locked") => void;
  onMove: (id: string, dir: 1 | -1) => void;
}) => {
  if (!widgets.length) return <p className="ob-hint">No widgets yet. Add some from the Widgets tab.</p>;
  // Topmost first, as in every design tool.
  const ordered = [...widgets].reverse();
  return (
    <div className="ob-layers">
      {ordered.map((w, i) => {
        const def = widgetDef(w.type);
        const Icon = def?.icon || GripVertical;
        return (
          <div
            key={w.id}
            className={`ob-layer ${selected.includes(w.id) ? "is-selected" : ""} ${w.hidden ? "is-hidden" : ""}`}
            onClick={(e) => onSelect(w.id, e.shiftKey || e.metaKey || e.ctrlKey)}
          >
            <Icon size={14} />
            <span className="ob-layer-name">{w.name || def?.label || w.type}</span>
            <button type="button" className="obf-icon" title="Bring forward" disabled={i === 0} onClick={(e) => { e.stopPropagation(); onMove(w.id, 1); }}><ChevronUp size={13} /></button>
            <button type="button" className="obf-icon" title="Send backward" disabled={i === ordered.length - 1} onClick={(e) => { e.stopPropagation(); onMove(w.id, -1); }}><ChevronDown size={13} /></button>
            <button type="button" className="obf-icon" title={w.locked ? "Unlock" : "Lock"} onClick={(e) => { e.stopPropagation(); onToggle(w.id, "locked"); }}>{w.locked ? <Lock size={13} /> : <Unlock size={13} />}</button>
            <button type="button" className="obf-icon" title={w.hidden ? "Show" : "Hide"} onClick={(e) => { e.stopPropagation(); onToggle(w.id, "hidden"); }}>{w.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
          </div>
        );
      })}
    </div>
  );
};
