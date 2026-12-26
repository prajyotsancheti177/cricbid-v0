import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTransparentPage } from "../auction-themes/kit";
import { Canvas } from "./Canvas";
import { useLiveOverlay } from "./data";

/**
 * /overlay/custom/:key: a layout from the overlay builder, for an OBS Browser
 * source. Transparent, no chrome, drawn at the layout's own size (set the
 * source to the same width and height). Redraws when the host saves.
 */
const CustomOverlay = () => {
  const { key } = useParams<{ key: string }>();
  useTransparentPage();
  const { layout, data, error } = useLiveOverlay(key);
  // OBS sizes the page to the layout, so this is 1 there; in a normal tab the
  // whole canvas is shrunk to fit rather than cropped.
  const [win, setWin] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setWin({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // On stream an error must not paint anything; say so only to someone
  // opening the link in a normal browser tab.
  if (error && !layout) {
    return (
      <div style={{ position: "fixed", left: 16, bottom: 16, font: "13px system-ui", color: "#fff", background: "rgba(0,0,0,0.6)", padding: "6px 10px", borderRadius: 6 }}>
        {error}
      </div>
    );
  }
  if (!layout || !data) return null;
  const scale = Math.min(1, win.w / layout.width, win.h / layout.height);
  return (
    <div style={{ position: "fixed", left: 0, top: 0, width: layout.width, height: layout.height, overflow: "hidden", transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }}>
      <Canvas layout={layout} data={data} />
    </div>
  );
};

export default CustomOverlay;
