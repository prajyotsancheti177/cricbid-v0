import { useEffect, useState } from "react";
import { rgb } from "../../kit";
import type { StageModel } from "../../contract";

export const ACCENT = "#5eead4";
export const GOLD = "#fbbf24";
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_SOFT = [0.22, 0.9, 0.3, 1] as const;

export const FONTS = ["Sora:wght@200;300;400;600;700", "Manrope:wght@400;500;600;700;800"];

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

const channels = (hex: string) => rgb(hex).split(",").map((v) => Number(v.trim()));

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");

export const mix = (a: string, b: string, t: number) => {
  const ca = channels(a);
  const cb = channels(b);
  return `#${ca.map((c, i) => toHex(c + (cb[i] - c) * t)).join("")}`;
};

/** A team colour made legible as text on the night sky. */
export const readable = (hex: string) => {
  const l = luminance(hex);
  if (l < 0.08) return mix(hex, "#ffffff", 0.6);
  if (l < 0.2) return mix(hex, "#ffffff", 0.4);
  if (l < 0.35) return mix(hex, "#ffffff", 0.2);
  return hex;
};

/** A team colour bright enough to glow in the sky (very dark colours wash out). */
export const glowable = (hex: string) => (luminance(hex) < 0.06 ? mix(hex, "#ffffff", 0.3) : hex);

/** Font size for a player name so long names stay on two lines at most. */
export const nameScale = (name: string) => {
  const n = (name || "").length;
  if (n > 22) return 0.7;
  if (n > 17) return 0.8;
  if (n > 13) return 0.9;
  return 1;
};

/** Scale a fixed 1920×1080 stage to fit the window, letterboxed. */
export const useStageScale = (w = 1920, h = 1080) => {
  const calc = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / w, window.innerHeight / h));
  const [s, setS] = useState(calc);
  useEffect(() => {
    const onResize = () => setS(calc());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return s;
};
