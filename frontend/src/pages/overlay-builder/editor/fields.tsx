import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Loader2, Trash2, Upload, X } from "lucide-react";
import { overlayApi } from "../api";
import { safeUrl, youTubeId } from "../lib";
import type { Field, OTeam, Props } from "../types";
import type { MediaItem } from "../widgets/media";

export const Row = ({ label, children, help }: { label: string; children: ReactNode; help?: string }) => (
  <label className="obf-row">
    <span className="obf-label">{label}</span>
    {children}
    {help ? <span className="obf-help">{help}</span> : null}
  </label>
);

export const NumberInput = ({ value, onChange, step = 1, min, max }: { value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number }) => (
  <input
    className="obf-input"
    type="number"
    value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
    step={step}
    min={min}
    max={max}
    onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(n); }}
  />
);

const toHex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? `#${c.slice(1).split("").map((x) => x + x).join("")}` : "#000000");

export const ColorInput = ({ value, onChange, allowEmpty = true }: { value: string; onChange: (v: string) => void; allowEmpty?: boolean }) => (
  <div className="obf-color">
    <span className="obf-swatch" style={{ background: value || "transparent" }}>
      <input type="color" value={toHex(value)} onChange={(e) => onChange(e.target.value)} aria-label="Pick colour" />
    </span>
    <input className="obf-input" value={value} placeholder={allowEmpty ? "Layout colour" : "#ffffff"} onChange={(e) => onChange(e.target.value)} />
    {allowEmpty && value ? <button type="button" className="obf-icon" onClick={() => onChange("")} title="Use the layout colour"><X size={14} /></button> : null}
  </div>
);

const useUpload = (tournamentId: string, onError: (m: string) => void) => {
  const [busy, setBusy] = useState(false);
  const run = async (file: File) => {
    setBusy(true);
    try {
      return await overlayApi.upload(tournamentId, file);
    } catch (e) {
      onError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
};

const MediaInput = ({ value, onChange, accept, tournamentId, onError, kind }: {
  value: string; onChange: (v: string) => void; accept: string; tournamentId: string; onError: (m: string) => void; kind: "image" | "video";
}) => {
  const file = useRef<HTMLInputElement>(null);
  const { busy, run } = useUpload(tournamentId, onError);
  const src = safeUrl(value);
  const yt = kind === "video" ? youTubeId(value) : null;
  return (
    <div className="obf-media">
      {src ? (
        <div className="obf-media-preview">
          {kind === "image" ? <img src={src} alt="" /> : yt ? <img src={`https://i.ytimg.com/vi/${yt}/mqdefault.jpg`} alt="" /> : <video src={src} muted />}
          <button type="button" className="obf-icon" onClick={() => onChange("")} title="Remove"><Trash2 size={14} /></button>
        </div>
      ) : null}
      <div className="obf-media-actions">
        <button type="button" className="obf-btn" disabled={busy} onClick={() => file.current?.click()}>
          {busy ? <Loader2 size={14} className="obf-spin" /> : <Upload size={14} />} {busy ? "Uploading…" : "Upload"}
        </button>
        <input ref={file} type="file" accept={accept} hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const r = await run(f);
          if (r) onChange(r.url);
        }} />
      </div>
      <div className="obf-url">
        <Link2 size={13} />
        <input className="obf-input" value={value} placeholder={kind === "video" ? "or paste an MP4 or YouTube link" : "or paste an image link"} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
};

const ImageList = ({ value, onChange, tournamentId, onError }: { value: MediaItem[]; onChange: (v: MediaItem[]) => void; tournamentId: string; onError: (m: string) => void }) => {
  const file = useRef<HTMLInputElement>(null);
  const { busy, run } = useUpload(tournamentId, onError);
  const [url, setUrl] = useState("");
  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="obf-list">
      {value.map((it, i) => (
        <div key={i} className="obf-list-item">
          <img src={safeUrl(it.url) || ""} alt="" />
          <input className="obf-input" value={it.name || ""} placeholder="Sponsor name" onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
          <button type="button" className="obf-icon" onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><ArrowUp size={13} /></button>
          <button type="button" className="obf-icon" onClick={() => move(i, 1)} disabled={i === value.length - 1} title="Move down"><ArrowDown size={13} /></button>
          <button type="button" className="obf-icon" onClick={() => onChange(value.filter((_, k) => k !== i))} title="Remove"><Trash2 size={13} /></button>
        </div>
      ))}
      <button type="button" className="obf-btn obf-btn-wide" disabled={busy} onClick={() => file.current?.click()}>
        {busy ? <Loader2 size={14} className="obf-spin" /> : <ImagePlus size={14} />} {busy ? "Uploading…" : "Upload logos"}
      </button>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple hidden onChange={async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = "";
        const added: MediaItem[] = [];
        for (const f of files) {
          const r = await run(f);
          if (r) added.push({ url: r.url, name: f.name.replace(/\.[^.]+$/, "") });
        }
        if (added.length) onChange([...value, ...added]);
      }} />
      <div className="obf-url">
        <Link2 size={13} />
        <input className="obf-input" value={url} placeholder="or paste a logo link, then Enter" onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (!safeUrl(url)) return onError("That isn't a valid http(s) link");
          onChange([...value, { url: url.trim() }]);
          setUrl("");
        }} />
      </div>
    </div>
  );
};

const toLocalInput = (iso: string) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** One editor for a widget field, by its kind. */
export const FieldEditor = ({ field, props, set, tournamentId, teams, onError }: {
  field: Field; props: Props; set: (key: string, v: unknown) => void; tournamentId: string; teams: OTeam[]; onError: (m: string) => void;
}) => {
  const v = props[field.key];
  const s = typeof v === "string" ? v : v == null ? "" : String(v);
  switch (field.kind) {
    case "text":
      return <Row label={field.label} help={field.help}><input className="obf-input" value={s} placeholder={field.placeholder} onChange={(e) => set(field.key, e.target.value)} /></Row>;
    case "textarea":
      return <Row label={field.label} help={field.help}><textarea className="obf-input obf-textarea" value={s} placeholder={field.placeholder} onChange={(e) => set(field.key, e.target.value)} rows={4} /></Row>;
    case "number":
      return <Row label={field.label} help={field.help}><NumberInput value={Number(v) || 0} min={field.min} max={field.max} step={field.step} onChange={(n) => set(field.key, n)} /></Row>;
    case "range":
      return (
        <Row label={field.label} help={field.help}>
          <div className="obf-range">
            <input type="range" min={field.min ?? 0} max={field.max ?? 100} step={field.step ?? 1} value={Number(v) || 0} onChange={(e) => set(field.key, Number(e.target.value))} />
            <span>{Number(v) || 0}</span>
          </div>
        </Row>
      );
    case "color":
      return <Row label={field.label} help={field.help}><ColorInput value={s} onChange={(c) => set(field.key, c)} /></Row>;
    case "toggle":
      return (
        <label className="obf-toggle">
          <input type="checkbox" checked={v === true} onChange={(e) => set(field.key, e.target.checked)} />
          <i />
          <span>{field.label}</span>
          {field.help ? <em className="obf-help">{field.help}</em> : null}
        </label>
      );
    case "select":
      return (
        <Row label={field.label} help={field.help}>
          <select className="obf-input" value={s} onChange={(e) => set(field.key, e.target.value)}>
            {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Row>
      );
    case "team":
      return (
        <Row label={field.label} help={field.help}>
          <select className="obf-input" value={s || "__leading"} onChange={(e) => set(field.key, e.target.value)}>
            <option value="__leading">Leading team (follows the bid)</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Row>
      );
    case "datetime":
      return (
        <Row label={field.label} help={field.help}>
          <input className="obf-input" type="datetime-local" value={toLocalInput(s)} onChange={(e) => {
            const t = Date.parse(e.target.value);
            set(field.key, Number.isFinite(t) ? new Date(t).toISOString() : "");
          }} />
        </Row>
      );
    case "image":
      return <Row label={field.label} help={field.help}><MediaInput kind="image" value={s} onChange={(u) => set(field.key, u)} accept="image/png,image/jpeg,image/webp,image/gif,image/avif" tournamentId={tournamentId} onError={onError} /></Row>;
    case "video":
      return <Row label={field.label} help={field.help ?? "MP4 or WebM up to 60 MB, or a YouTube link."}><MediaInput kind="video" value={s} onChange={(u) => set(field.key, u)} accept="video/mp4,video/webm,video/quicktime" tournamentId={tournamentId} onError={onError} /></Row>;
    case "images":
      return <Row label={field.label} help={field.help}><ImageList value={Array.isArray(v) ? (v as MediaItem[]) : []} onChange={(l) => set(field.key, l)} tournamentId={tournamentId} onError={onError} /></Row>;
    default:
      return null;
  }
};
