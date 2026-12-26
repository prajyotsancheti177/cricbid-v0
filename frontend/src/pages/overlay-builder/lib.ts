import type { CSSProperties } from "react";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { shouldMaskPlayer } from "@/lib/privacyUtils";
import type { OPlayer, OverlayTheme, Props, Widget } from "./types";

export const DEFAULT_THEME: OverlayTheme = {
  accent: "#f5b301",
  accent2: "#ff4fd8",
  panel: "rgba(10, 12, 28, 0.86)",
  text: "#ffffff",
  muted: "rgba(255, 255, 255, 0.66)",
  font: "Albert Sans",
  display: "Saira Condensed",
  radius: 14,
};

/** Fonts offered in the builder. The first three ship with the app. */
export const FONTS: { value: string; label: string; google?: string }[] = [
  { value: "Saira Condensed", label: "Saira Condensed" },
  { value: "Albert Sans", label: "Albert Sans" },
  { value: "JetBrains Mono", label: "JetBrains Mono" },
  { value: "Bebas Neue", label: "Bebas Neue", google: "Bebas+Neue" },
  { value: "Oswald", label: "Oswald", google: "Oswald:wght@400;600;700" },
  { value: "Teko", label: "Teko", google: "Teko:wght@400;600;700" },
  { value: "Anton", label: "Anton", google: "Anton" },
  { value: "Montserrat", label: "Montserrat", google: "Montserrat:wght@500;700;900" },
  { value: "Poppins", label: "Poppins", google: "Poppins:wght@500;700;900" },
  { value: "Barlow Condensed", label: "Barlow Condensed", google: "Barlow+Condensed:wght@500;700;900" },
  { value: "Russo One", label: "Russo One", google: "Russo+One" },
  { value: "Playfair Display", label: "Playfair Display", google: "Playfair+Display:wght@600;800" },
];

export const FONT_OPTIONS = [{ value: "", label: "Layout font" }, ...FONTS.map((f) => ({ value: f.value, label: f.label }))];

/** Google font specs a layout needs, from its theme and every widget's font props. */
export const googleFontsFor = (theme: Partial<OverlayTheme> | null, widgets: Widget[]) => {
  const used = new Set<string>();
  if (theme?.font) used.add(theme.font);
  if (theme?.display) used.add(theme.display);
  for (const w of widgets) {
    const f = w.props?.font;
    if (typeof f === "string" && f) used.add(f);
  }
  return FONTS.filter((f) => f.google && used.has(f.value)).map((f) => f.google as string);
};

export const fontStack = (f: string) => `"${f}", "Albert Sans", system-ui, sans-serif`;

export const resolveTheme = (t: Partial<OverlayTheme> | null | undefined): OverlayTheme => ({
  ...DEFAULT_THEME,
  ...(t || {}),
});

/** A widget's own colour/font overrides on top of the layout theme. */
export const widgetTheme = (theme: OverlayTheme, p: Props): OverlayTheme => ({
  ...theme,
  accent: str(p.accent) || theme.accent,
  accent2: str(p.accent2) || theme.accent2,
  panel: str(p.panel) || theme.panel,
  text: str(p.textColor) || theme.text,
  font: str(p.font) || theme.font,
  display: str(p.font) || theme.display,
  radius: typeof p.radius === "number" ? p.radius : theme.radius,
});

export const str = (v: unknown) => (typeof v === "string" ? v : "");
export const numv = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
export const bool = (v: unknown, d = false) => (typeof v === "boolean" ? v : d);

/**
 * Only plain http(s) and same-site paths may be used as a media source. Layout
 * JSON is written by hosts and read by every OBS that loads it, so a
 * `javascript:` or `data:text/html` URL must never reach an attribute.
 */
export const safeUrl = (u: unknown): string | null => {
  if (typeof u !== "string" || !u.trim()) return null;
  const s = u.trim();
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const url = new URL(s);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
};

/** A YouTube watch/short/embed URL → the video id, else null. */
export const youTubeId = (u: unknown): string | null => {
  const s = safeUrl(u);
  if (!s) return null;
  try {
    const url = new URL(s);
    const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else {
        const m = url.pathname.match(/^\/(embed|shorts|live)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
};

export const playerPhoto = (p: OPlayer | null | undefined): string | null => {
  if (!p?.photo) return null;
  const u = getDriveThumbnail(p.photo);
  return safeUrl(u) ?? (u.startsWith("data:image/") ? u : null);
};

export const isMasked = (p: OPlayer | null | undefined, maskFemale: boolean) =>
  !!p && shouldMaskPlayer({ gender: p.gender ?? null }, maskFemale);

export const money = (n: number, suffix = "Pts") => `${Math.round(n || 0).toLocaleString("en-IN")}${suffix ? ` ${suffix}` : ""}`;

const TEAM_COLORS = ["#6366f1", "#ec4899", "#f97316", "#22c55e", "#3b82f6", "#a855f7", "#14b8a6", "#ef4444", "#eab308", "#06b6d4", "#8b5cf6", "#f43f5e"];
export const teamColor = (key: string) => {
  let h = 0;
  for (let i = 0; i < (key || "").length; i++) h = key.charCodeAt(i) + ((h << 5) - h);
  return TEAM_COLORS[Math.abs(h) % TEAM_COLORS.length];
};

export const initials = (name: string) =>
  (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/** CSS variables every widget box gets: its size, for calc()-based type. */
export const boxVars = (w: number, h: number, t: OverlayTheme): CSSProperties =>
  ({
    "--w": `${w}px`,
    "--h": `${h}px`,
    "--accent": t.accent,
    "--accent2": t.accent2,
    "--panel": t.panel,
    "--text": t.text,
    "--muted": t.muted,
    "--radius": `${t.radius}px`,
    "--font": fontStack(t.font),
    "--display": fontStack(t.display),
  }) as CSSProperties;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** A fresh copy of an object made only of JSON values. */
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
