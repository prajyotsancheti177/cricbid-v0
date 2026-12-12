import { PLAYER_SHEET_TEMPLATES, type PlayerSheetTemplate } from "@/lib/exportPlayerCardsPdf";
import { Check } from "lucide-react";

/**
 * Miniature of the showcase layout: dark page, 3x4 grid of photo cards.
 *
 * Hand-drawn rather than a rasterised sample so the picker needs no data, no
 * network and no fonts — it loads instantly and cannot fail. The real thing is
 * one click away behind "Preview first page".
 */
const ShowcaseThumb = () => (
  <svg viewBox="0 0 120 170" className="h-full w-full" role="img" aria-label="Dark page with twelve large photo cards, three to a row">
    <rect width="120" height="170" fill="#1d0a16" />
    <rect x="0.4" y="0.4" width="119.2" height="169.2" fill="none" stroke="#6b4a5c" strokeWidth="0.8" />
    <rect x="34" y="9" width="52" height="5" rx="1" fill="#ffffff" opacity="0.85" />
    <rect x="26" y="19" width="68" height="7" rx="1" fill="#f0c040" opacity="0.5" />
    {[0, 1, 2, 3].map((row) =>
      [0, 1, 2].map((col) => {
        const x = 8 + col * 36;
        const y = 34 + row * 33;
        return (
          <g key={`${row}-${col}`}>
            <rect x={x} y={y} width="32" height="29" rx="2" fill="#15101c" stroke="#3a2a36" strokeWidth="0.6" />
            <rect x={x} y={y} width="1.6" height="29" fill="#2ecc71" />
            <rect x={x + 4} y={y + 3} width="7" height="4" rx="1" fill="#2ecc71" />
            <rect x={x + 13} y={y + 3.5} width="15" height="3" rx="1" fill="#ffffff" opacity="0.8" />
            <rect x={x + 4} y={y + 10} width="9" height="15" rx="1" fill="#3a2230" />
            {[0, 1, 2, 3, 4].map((line) => (
              <rect key={line} x={x + 15} y={y + 10.5 + line * 3} width={line % 2 ? 9 : 13} height="1.6" rx="0.8" fill="#ffffff" opacity="0.3" />
            ))}
          </g>
        );
      })
    )}
  </svg>
);

/** Miniature of the compact layout: dark themed page, 3 columns of slim rows. */
const CompactThumb = () => (
  <svg viewBox="0 0 120 170" className="h-full w-full" role="img" aria-label="Dark violet page of slim rows four to a line, a team crest in the header and the Vardhaman CricBid auction-partner mark in the footer">
    <defs>
      <linearGradient id="pcsPage" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0f0e15" />
        <stop offset="100%" stopColor="#141320" />
      </linearGradient>
      <radialGradient id="pcsGlow" cx="0.85" cy="0.1" r="0.7">
        <stop offset="0%" stopColor="#6b26d9" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#6b26d9" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="pcsRule" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#6b26d9" />
        <stop offset="25%" stopColor="#9767e4" />
        <stop offset="50%" stopColor="#ff8c1a" />
        <stop offset="100%" stopColor="#2e2e38" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width="120" height="170" fill="url(#pcsPage)" />
    <rect width="120" height="170" fill="url(#pcsGlow)" />
    <rect x="0.4" y="0.4" width="119.2" height="169.2" fill="none" stroke="#2e2e38" strokeWidth="0.8" />

    {/* header: tournament logo, names, range pill */}
    <rect x="7" y="8" width="11" height="11" rx="2" fill="#16161d" stroke="#6b26d9" strokeWidth="0.7" />
    <rect x="21" y="9" width="30" height="2" rx="1" fill="#9767e4" />
    <rect x="21" y="13.5" width="44" height="5" rx="1" fill="#fafafa" />
    <rect x="88" y="11" width="25" height="6" rx="3" fill="#16161d" stroke="#2e2e38" strokeWidth="0.6" />
    <rect x="7" y="23" width="106" height="1.4" fill="url(#pcsRule)" />

    {/* 20 rows x 4 columns, matching the default "dense" setting */}
    {Array.from({ length: 20 }).map((_, row) =>
      [0, 1, 2, 3].map((col) => {
        const x = 7 + col * 26.6;
        const y = 28 + row * 6.7;
        return (
          <g key={`${row}-${col}`}>
            <rect x={x} y={y} width="25.1" height="6.0" rx="0.8" fill="#1a1826" stroke="#2e2e38" strokeWidth="0.4" />
            <rect x={x} y={y} width="0.8" height="6.0" fill="#6b26d9" />
            <rect x={x + 1.9} y={y + 1.9} width="2.4" height="2.2" rx="0.4" fill="#7b36df" />
            <rect x={x + 5.2} y={y + 1.0} width="3.4" height="4.0" rx="0.4" fill="#141320" stroke="#3c3450" strokeWidth="0.3" />
            <rect x={x + 9.6} y={y + 1.5} width="11" height="1.3" rx="0.6" fill="#fafafa" />
            <rect x={x + 9.6} y={y + 3.5} width="5.5" height="1.1" rx="0.5" fill="#9767e4" />
            <rect x={x + 17} y={y + 3.5} width="7.2" height="1.1" rx="0.5" fill="#c3c6d4" />
          </g>
        );
      })
    )}

    {/* footer: the CricBid mark */}
    <rect x="7" y="162" width="106" height="0.6" fill="#2e2e38" />
    <rect x="7" y="165.6" width="16" height="1.8" rx="0.8" fill="#8f93a8" />
    <rect x="25" y="163.6" width="30" height="5.8" rx="1" fill="#ffffff" />
    <rect x="78" y="165.8" width="35" height="1.6" rx="0.8" fill="#8f93a8" />
  </svg>
);

const THUMBS: Record<PlayerSheetTemplate, () => JSX.Element> = {
  showcase: ShowcaseThumb,
  compact: CompactThumb,
};

interface Props {
  value: PlayerSheetTemplate;
  onChange: (next: PlayerSheetTemplate) => void;
  disabled?: boolean;
}

const PlayerSheetTemplatePicker = ({ value, onChange, disabled }: Props) => (
  <div
    role="radiogroup"
    aria-label="Player sheet template"
    className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-xl"
  >
    {PLAYER_SHEET_TEMPLATES.map((tpl) => {
      const Thumb = THUMBS[tpl.id];
      const selected = value === tpl.id;
      return (
        <button
          key={tpl.id}
          type="button"
          role="radio"
          aria-checked={selected}
          disabled={disabled}
          onClick={() => onChange(tpl.id)}
          className={[
            "group relative flex flex-col gap-3 rounded-lg border p-3 text-left",
            "transition-colors duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:opacity-60 disabled:cursor-not-allowed",
            selected
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border hover:border-muted-foreground/40",
          ].join(" ")}
        >
          {selected && (
            <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
          )}

          <div className="h-40 w-full overflow-hidden rounded border border-border bg-muted">
            <Thumb />
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold leading-snug">{tpl.name}</p>
            <p className="text-xs text-muted-foreground leading-snug">{tpl.tagline}</p>
            <p className="text-xs text-muted-foreground leading-snug">
              <span className="font-medium text-foreground">{tpl.defaultPerPage} a page.</span>{" "}
              {tpl.fields.join(", ")}.
            </p>
          </div>
        </button>
      );
    })}
  </div>
);

export default PlayerSheetTemplatePicker;
