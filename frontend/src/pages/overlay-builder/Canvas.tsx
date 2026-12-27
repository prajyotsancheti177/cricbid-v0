import { Component, memo, type ReactNode } from "react";
import { useGoogleFonts } from "../auction-themes/kit";
import { boxVars, googleFontsFor, isCardBase, resolveTheme, widgetTheme } from "./lib";
import { widgetDef } from "./widgets/registry";
import type { Layout, OverlayData, OverlayTheme, Widget } from "./types";
import "./canvas.css";

/** One widget that throws must not blank the whole overlay on stream. */
class Guard extends Component<{ children: ReactNode; editing: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return this.props.editing ? <div className="ow ow-skin-outline"><div className="ow-placeholder">This widget could not draw</div></div> : null;
    return this.props.children;
  }
}

export const WidgetView = memo(({ w, data, theme, editing }: { w: Widget; data: OverlayData; theme: OverlayTheme; editing: boolean }) => {
  const def = widgetDef(w.type);
  if (!def) return editing ? <div className="ow ow-skin-outline"><div className="ow-placeholder">Unknown widget “{w.type}”</div></div> : null;
  // Saved props can be sparse (older layouts, new settings): defaults fill in.
  const p = { ...def.props, ...(w.props || {}) };
  const t = widgetTheme(theme, p);
  const R = def.Render;
  return (
    <div className="ob-widget-inner" style={boxVars(w.w, w.h, t)}>
      <Guard editing={editing}>
        <R p={p} data={data} theme={t} w={w.w} h={w.h} editing={editing} />
      </Guard>
    </div>
  );
});
WidgetView.displayName = "WidgetView";

export const boxStyle = (w: Widget) => ({
  left: w.x,
  top: w.y,
  width: w.w,
  height: w.h,
  opacity: w.opacity,
  transform: w.rotation ? `rotate(${w.rotation}deg)` : undefined,
});

/**
 * A layout drawn at its own size (1920×1080 etc). The caller scales it to fit
 * with a CSS transform. Hidden widgets are skipped unless `showHidden`.
 */
export const Canvas = ({
  layout,
  data,
  editing = false,
  showHidden = false,
  children,
}: {
  layout: Pick<Layout, "width" | "height" | "theme" | "widgets">;
  data: OverlayData;
  editing?: boolean;
  showHidden?: boolean;
  children?: ReactNode;
}) => {
  const theme = resolveTheme(layout.theme);
  useGoogleFonts(googleFontsFor(layout.theme, layout.widgets));
  return (
    <div className={`ob-canvas ob-base-${theme.base || "classic"}${isCardBase(theme.base) ? " ob-base-card" : ""}`} style={{ width: layout.width, height: layout.height }}>
      {layout.widgets.map((w, i) =>
        w.hidden && !showHidden ? null : (
          <div key={w.id} className={`ob-box ${w.hidden ? "is-hidden" : ""}`} data-id={w.id} style={{ ...boxStyle(w), zIndex: i + 1 }}>
            <WidgetView w={w} data={data} theme={theme} editing={editing} />
          </div>
        ),
      )}
      {children}
    </div>
  );
};
