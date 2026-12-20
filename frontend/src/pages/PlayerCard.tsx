import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, ChevronDown, Copy, Download, Loader2, Play, Share2, SlidersHorizontal } from "lucide-react";
import { toBlob as toBlobPng, toPng } from "html-to-image";
import apiConfig from "@/config/apiConfig";
import cricbidLogo from "@/assets/logo.webp";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * The public, shareable player card.
 *
 * Reached from the sold WhatsApp message, posted to an Instagram story or a
 * WhatsApp status. Two controls: a theme, and which blocks appear.
 *
 * Why the card is drawn at a fixed pixel size and scaled with a transform:
 * html2canvas rasterises the live DOM, so the exported PNG is only predictable
 * if the node has the exact dimensions we intend. The card renders at 540px
 * wide and exports at scale 2, giving the 1080px width every platform wants.
 */

const STORY = { w: 540, h: 960 };
const SQUARE = { w: 540, h: 540 };

interface CardStats {
  totalMatches: number | null;
  totalRuns: number | null;
  totalWickets: number | null;
  battingStrikeRate: number | null;
  battingAverage: number | null;
  highestScore: string | null;
  catches: number | null;
}

interface CardData {
  shareCode: string;
  player: {
    name: string | null;
    photo: string | null;
    skill: string | null;
    category: string | null;
    lot: number | null;
    sold: boolean;
    amtSold: number | null;
  };
  team: { name: string | null; logo: string | null } | null;
  tournament: { id: string; name: string | null; logo: string | null; streamUrl: string | null } | null;
  stats: CardStats | null;
}

type Composition = "stamp" | "centre" | "board";

interface Theme {
  key: string;
  name: string;
  composition: Composition;
  ground: string;
  rays: string;
  glow: string;
  ink: string;
  muted: string;
  panel: string;
  accent: string;
  onAccent: string;
  line: string;
  price: string;
  stamp: "red" | "neon" | "none";
  italic: boolean;
  /** Where the coloured wash sits. */
  glowPos: "top" | "bottom";
  /** Rounded square rather than a circle. */
  photoRound: boolean;
  /** Hairline box around the name. */
  nameBox: boolean;
}

// One theme for now. The other four compositions are still in this file and
// still work — only the picker is gone, so bringing one back is a THEMES entry
// rather than a rewrite.
const THEMES: Theme[] = [
  {
    key: "cricbid", name: "CricBid", composition: "stamp",
    ground: "#0b0613",
    rays: "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 1px, transparent 1px 15px)",
    glow: "radial-gradient(ellipse at 50% 100%, rgba(124,58,237,0.55) 0%, rgba(124,58,237,0.14) 48%, rgba(124,58,237,0) 74%)",
    ink: "#ffffff", muted: "#a78bfa", panel: "#160b26",
    accent: "#7c3aed", onAccent: "#ffffff", line: "#3b2152", price: "#ff9d3d",
    stamp: "red", italic: false,
    glowPos: "bottom", photoRound: false, nameBox: true,
  },
];

const BLOCKS = [
  { key: "photo", label: "My photo" },
  { key: "result", label: "What I sold for" },
  { key: "category", label: "Category and role" },
  { key: "tournament", label: "Tournament name" },
  { key: "stats", label: "CricHeroes stats" },
] as const;

type BlockKey = (typeof BLOCKS)[number]["key"];

const money = (n: number | null | undefined) =>
  typeof n === "number" ? n.toLocaleString("en-IN") : "";

const initials = (name: string | null) =>
  (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Two lines where the name allows it, so the display type can run large. */
// The card's display face, bundled with this lazy page only. Without it the
// name falls back to a much wider font and long surnames run off the card.
// Self-hosted rather than Google Fonts: the PNG export inlines fonts by
// reading stylesheets, and a cross-origin stylesheet cannot be read.
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/700-italic.css";
import { SITE_DOMAIN } from "@/config/siteConfig";

/**
 * Shrink the name for long words so it always fits its box. `fits` is how many
 * characters of the longest line the box holds at the base size.
 */
const fitName = (base: number, fits: number, lines: string[]) => {
  const longest = Math.max(...lines.filter(Boolean).map((l) => l.length), 1);
  return longest <= fits ? base : Math.max(28, Math.floor((base * fits) / longest));
};

const nameLines = (name: string | null) => {
  const parts = (name || "Player").trim().split(/\s+/);
  if (parts.length === 1) return [parts[0]];
  const first = parts.slice(0, Math.max(1, parts.length - 1)).join(" ");
  return [first, parts[parts.length - 1]];
};

const PlayerCard = () => {
  const { code } = useParams<{ code: string }>();
  const [card, setCard] = useState<CardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Square only: the shape choice was removed. The story layout code stays
  // in place behind this flag in case it is wanted back.
  const square = true;
  const [busy, setBusy] = useState(false);
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [show, setShow] = useState<Record<BlockKey, boolean>>({
    photo: true, result: true, category: true, tournament: true, stats: false,
  });
  const artRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(`${apiConfig.baseUrl}/api/player-card?code=${encodeURIComponent(code || "")}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json?.success === false) throw new Error(json?.message || "No card found for that link");
        if (!live) return;
        setCard(json.data as CardData);
        // Stats are off unless this player actually has them — most do not.
        if ((json.data as CardData).stats) setShow((s) => ({ ...s, stats: true }));
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "Could not open this card");
      }
    })();
    return () => { live = false; };
  }, [code]);

  const theme = THEMES[0];
  const size = square ? SQUARE : STORY;
  const shortUrl = card ? `${SITE_DOMAIN}/c/${card.shareCode}` : "";
  const fullUrl = card ? `${window.location.origin}/c/${card.shareCode}` : "";

  /** Rasterise the card at 2x, which is 1080px wide — the size every app wants. */
  const toBlob = useCallback(async (): Promise<Blob | null> => {
    if (!artRef.current) return null;
    // The export must use the condensed face, or long names clip in the PNG.
    try { await document.fonts.ready; } catch { /* older browsers: export anyway */ }
    // html-to-image, not html2canvas: it hands the cloned DOM to the browser
    // (SVG foreignObject), so text is laid out by the same engine that drew
    // the screen. html2canvas re-implements text placement and drifted on
    // Android — names spilled out of their box and labels sat low.
    // Only the art node is cloned, so the on-screen scale() wrapper is not
    // inherited; images come from our own /api/player-card/image proxy.
    const opts = {
      width: size.w,
      height: size.h,
      pixelRatio: 2,
      cacheBust: true,
      // The photo and both logos share one URL and differ only by query
      // string; without this the library caches them as one image.
      includeQueryParams: true,
      style: { transform: "none", borderRadius: "0", margin: "0" },
    };
    // Safari/WebKit sometimes paints images into the SVG only on a second
    // pass; the first render warms them up.
    await toPng(artRef.current, opts).catch(() => null);
    return toBlobPng(artRef.current, opts);
  }, [size.w, size.h]);

  const fileName = `${(card?.player.name || "player").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-cricbid.png`;

  const download = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const shareCard = async () => {
    setBusy(true);
    try {
      const blob = await toBlob();
      if (!blob) throw new Error("Could not make the image");
      const file = new File([blob], fileName, { type: "image/png" });

      // The link cannot be attached to an Instagram story by us, so put it on
      // the clipboard first — then it is a paste into the link sticker.
      try { await navigator.clipboard.writeText(fullUrl); } catch { /* not fatal */ }

      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], text: `${card?.player.name} · ${shortUrl}` });
      } else {
        download(blob);
        toast.success("Card saved. The link is on your clipboard too.");
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      toast.error("Could not share that — try Save image instead.");
    } finally {
      setBusy(false);
    }
  };

  const saveImage = async () => {
    setBusy(true);
    try {
      const blob = await toBlob();
      if (!blob) throw new Error("no blob");
      download(blob);
    } catch {
      toast.error("Could not save the image. Open this link in Chrome and try again.");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy — long-press the link instead");
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f0f16] px-6 text-center text-white">
        <div>
          <p className="text-lg font-semibold">This card could not be opened</p>
          <p className="mt-2 text-sm text-white/60">{error}</p>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f0f16] text-white">
        <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
      </div>
    );
  }

  const img = (which: "photo" | "teamLogo" | "tournamentLogo") =>
    `${apiConfig.baseUrl}/api/player-card/image?code=${encodeURIComponent(card.shareCode)}&which=${which}`;

  const p = card.player;
  const [lineA, lineB] = nameLines(p.name);
  const display = theme.italic ? "italic" : "normal";
  const roleBits = [p.category, p.skill].filter(Boolean).join(" · ");
  const showResult = show.result && p.sold;
  const statFigures = card.stats
    ? [
        { label: "Matches", value: card.stats.totalMatches },
        { label: "Runs", value: card.stats.totalRuns },
        { label: "Wickets", value: card.stats.totalWickets },
      ].filter((s) => typeof s.value === "number")
    : [];

  // ── the card itself ───────────────────────────────────────────────────────
  const photoBox = (round: boolean, px: number) => (
    <div
      style={{
        width: px, height: round ? px : Math.round(px * 1.24), borderRadius: round ? "50%" : 16,
        border: `5px solid ${theme.accent}`, background: theme.panel,
        display: "grid", placeItems: "center", overflow: "hidden", flexShrink: 0,
      }}
    >
      {p.photo ? (
        <img
          src={img("photo")}
          alt={p.name || "Player"}
          crossOrigin="anonymous"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <span style={{ fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: px * 0.4, fontWeight: 700, color: theme.accent }}>
          {initials(p.name)}
        </span>
      )}
    </div>
  );

  const stampMark = theme.stamp === "none" || !p.sold ? null : theme.stamp === "neon" ? (
    <p style={{
      margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: 46,
      lineHeight: 1, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase",
      color: "#ffffff", textShadow: `0 0 10px ${theme.accent}, 0 0 26px ${theme.accent}`,
    }}>Sold</p>
  ) : (
    // A rubber auction stamp: double red border, slightly worn, tilted.
    <div style={{ transform: "rotate(-14deg)", display: "inline-block", opacity: 0.94 }}>
      <div style={{
        border: "5px solid #ef233c", borderRadius: 12, padding: 4,
        background: "rgba(20,4,8,0.55)",
        boxShadow: "0 0 0 2px rgba(239,35,60,0.25), 0 8px 30px rgba(239,35,60,0.35)",
      }}>
        <div style={{ border: "2px solid #ef233c", borderRadius: 7, padding: "5px 18px 3px", textAlign: "center" }}>
          <p style={{
            margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif",
            fontSize: 74, lineHeight: 0.9, fontWeight: 700, letterSpacing: "0.08em",
            color: "#ef233c", textTransform: "uppercase",
            textShadow: "0 0 18px rgba(239,35,60,0.45)",
          }}>Sold</p>
        </div>
      </div>
    </div>
  );

  const footer = (
    <div style={{
      height: 60, flexShrink: 0, background: theme.composition === "board" ? theme.accent : "#0f0f16",
      borderTop: `2px solid ${theme.composition === "board" ? theme.accent : theme.accent}`,
      display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px",
    }}>
      <p style={{ margin: 0, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12, fontWeight: 600, color: theme.composition === "board" ? "#c4b5fd" : "#a78bfa" }}>
        {shortUrl}
      </p>
      {/* The logo file carries a lot of empty margin, so at a height that fits
          a footer strip the wordmark is unreadable. `cover` on a wide box crops
          to the artwork itself. It is dark on white, hence the plate. */}
      <div style={{ background: "#ffffff", borderRadius: 7, padding: "3px 7px", display: "flex", alignItems: "center" }}>
        <img
          src={cricbidLogo}
          alt="Vardhaman CricBid"
          style={{ width: 168, height: 40, objectFit: "cover", objectPosition: "center", display: "block" }}
        />
      </div>
    </div>
  );

  // The artboard was drawn with "Jain Unity Cup 2026". Real names run much
  // longer, and at the design's 30px a three-line title pushed the result row
  // behind the footer — so the title gives way, never the result.
  const tournamentName = card.tournament?.name || "";
  const tournamentSize = tournamentName.length > 44 ? 21 : tournamentName.length > 28 ? 25 : 30;

  const tournamentRow = show.tournament && card.tournament && (
    <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
      {card.tournament.logo && (
        <img src={img("tournamentLogo")} alt="" crossOrigin="anonymous"
          style={{ width: 50, height: 50, borderRadius: 10, background: "#fff", objectFit: "contain", flexShrink: 0 }} />
      )}
      <p data-export-unclip style={{
        margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontStyle: display,
        // Line height above 1: html2canvas draws this face a little high, and
        // with a tighter box plus overflow:hidden the export lost the tops of
        // the letters.
        fontSize: tournamentSize, lineHeight: 1.12, fontWeight: 700, textTransform: "uppercase",
        color: theme.accent, maxHeight: tournamentSize * 1.12 * 2, overflow: "hidden",
      }}>{tournamentName}</p>
    </div>
  );

  const resultRow = showResult && (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        {card.team?.logo && (
          // Logos arrive in every shape. Fill a framed square (cover) so a
          // tall or padded file reads as a badge, not a sliver on white.
          <div style={{
            width: 72, height: 72, borderRadius: 16, overflow: "hidden", flexShrink: 0,
            border: `2px solid ${theme.accent}`, background: theme.panel,
            boxShadow: `0 0 18px ${theme.accent}66`,
          }}>
            <img src={img("teamLogo")} alt="" crossOrigin="anonymous"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: theme.muted }}>Sold to</p>
          <p style={{
            margin: "3px 0 0", fontFamily: "'Barlow Condensed', Inter, sans-serif", fontStyle: display,
            fontSize: 30, lineHeight: 0.92, fontWeight: 700, textTransform: "uppercase",
          }}>{card.team?.name}</p>
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <p style={{ margin: 0, fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: theme.muted }}>Points</p>
        <p style={{
          margin: "1px 0 0", fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: 62,
          lineHeight: 0.86, fontWeight: 700, color: theme.price, fontVariantNumeric: "tabular-nums",
        }}>{money(p.amtSold)}</p>
      </div>
    </div>
  );

  const statsRow = show.stats && statFigures.length > 0 && (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${statFigures.length}, minmax(0, 1fr))`, gap: 10 }}>
      {statFigures.map((s) => (
        <div key={s.label} style={{ background: theme.panel, borderRadius: 12, padding: "11px 13px" }}>
          <p style={{ margin: 0, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted }}>{s.label}</p>
          <p style={{ margin: "3px 0 0", fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: 32, lineHeight: 1, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{s.value}</p>
        </div>
      ))}
    </div>
  );

  const notSoldRow = show.result && !p.sold && (
    <div style={{ border: `1px solid ${theme.line}`, borderRadius: 12, padding: "12px 15px" }}>
      <p style={{ margin: 0, fontSize: 10, fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: theme.muted }}>
        Registered{p.lot ? ` · lot ${p.lot}` : ""}
      </p>
      <p style={{ margin: "4px 0 0", fontSize: 17, fontWeight: 700 }}>Going into the auction</p>
    </div>
  );

  const art = (
    <div
      ref={artRef}
      style={{
        width: size.w, height: size.h, boxSizing: "border-box", position: "relative",
        overflow: "hidden", background: theme.ground, color: theme.ink,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      {/* Stadium backdrop: floodlight beams from the top corners, a violet
          wash behind the photo, and a large faint cricket ball low left. */}
      <div style={{
        position: "absolute", inset: 0,
        background: [
          "conic-gradient(from 155deg at 0% 0%, transparent 0deg, rgba(167,139,250,0.16) 8deg, transparent 18deg, transparent 26deg, rgba(167,139,250,0.10) 32deg, transparent 40deg)",
          "conic-gradient(from 165deg at 100% 0%, transparent 0deg, rgba(167,139,250,0.10) 8deg, transparent 16deg, transparent 24deg, rgba(167,139,250,0.14) 30deg, transparent 38deg)",
          "radial-gradient(circle at 82% 30%, rgba(124,58,237,0.35) 0%, rgba(124,58,237,0) 45%)",
          "linear-gradient(160deg, #150a26 0%, #0b0613 55%, #12061a 100%)",
        ].join(", "),
      }} />
      <svg width="360" height="360" viewBox="0 0 100 100" style={{ position: "absolute", left: -120, bottom: -40, opacity: 0.09 }}>
        <circle cx="50" cy="50" r="46" fill="none" stroke="#c4b5fd" strokeWidth="2.2" />
        <path d="M30 8 C 44 30, 44 70, 30 92" fill="none" stroke="#c4b5fd" strokeWidth="1.6" strokeDasharray="3 2.4" />
        <path d="M70 8 C 56 30, 56 70, 70 92" fill="none" stroke="#c4b5fd" strokeWidth="1.6" strokeDasharray="3 2.4" />
      </svg>
      {theme.rays !== "none" && <div style={{ position: "absolute", inset: 0, background: theme.rays }} />}
      {theme.glow !== "none" && (
        <div style={theme.glowPos === "bottom"
          ? { position: "absolute", left: "-15%", bottom: "-30%", width: "130%", height: "80%", background: theme.glow }
          : { position: "absolute", left: "-10%", top: "-32%", width: "120%", height: "86%", background: theme.glow }} />
      )}
      {theme.rays !== "none" && (
        <div style={{
          position: "absolute", left: 0, right: 0, bottom: 0, height: "46%",
          background: `linear-gradient(to top, ${theme.ground} 32%, ${theme.ground}b8 70%, transparent)`,
        }} />
      )}

      <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column" }}>
        {theme.composition === "board" ? (
          <>
            <div style={{ background: theme.accent, padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexShrink: 0 }}>
              <p style={{ margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: 25, fontWeight: 700, textTransform: "uppercase", color: theme.onAccent }}>
                {show.tournament ? card.tournament?.name : "Player card"}
              </p>
              {p.lot && <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.onAccent, opacity: 0.75 }}>Lot {p.lot}</p>}
            </div>
            <div style={{ flex: 1, minHeight: 0, padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
                {show.photo && photoBox(false, square ? 190 : 210)}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h1 style={{ margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontSize: fitName(square ? 58 : 54, 10, [lineA, lineB]), lineHeight: 0.86, fontWeight: 700, textTransform: "uppercase" }}>
                    {lineA}{lineB && <><br />{lineB}</>}
                  </h1>
                  {show.category && roleBits && (
                    <p style={{ margin: "10px 0 0", fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.muted }}>{roleBits}</p>
                  )}
                </div>
              </div>
              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
                {statsRow}
                {resultRow}
                {notSoldRow}
              </div>
            </div>
          </>
        ) : theme.composition === "centre" ? (
          <div style={{ flex: 1, minHeight: 0, padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            {tournamentRow}
            {show.photo && photoBox(true, square ? 168 : 250)}
            <h1 style={{
              margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontStyle: display,
              fontSize: fitName(square ? 48 : 58, 16, [lineA, lineB]), lineHeight: 0.88, fontWeight: 700, textTransform: "uppercase",
              textAlign: "center", textShadow: "0 2px 14px rgba(0,0,0,0.75)",
            }}>
              {lineA}{lineB && <><br />{lineB}</>}
            </h1>
            {show.category && roleBits && (
              <span style={{ padding: "5px 13px", borderRadius: 999, background: theme.accent, color: theme.onAccent, fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase" }}>{roleBits}</span>
            )}
            <div style={{ marginTop: "auto", width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
              {statsRow}
              {square ? (
                // Stamp and result share a row, as the artboard has them.
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {stampMark && <div style={{ flexShrink: 0 }}>{stampMark}</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>{resultRow}{notSoldRow}</div>
                </div>
              ) : (
                <>
                  {stampMark && (
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 84 }}>{stampMark}</div>
                  )}
                  {resultRow}
                  {notSoldRow}
                </>
              )}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
            {tournamentRow}
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h1 style={{
                  margin: 0, fontFamily: "'Barlow Condensed', Inter, sans-serif", fontStyle: display,
                  fontSize: fitName(58, show.photo ? 9 : 16, [lineA, lineB]), lineHeight: 0.86, fontWeight: 700, textTransform: "uppercase",
                  textShadow: "0 3px 16px rgba(0,0,0,0.8)",
                  ...(theme.nameBox
                    ? { border: `1px solid ${theme.accent}`, borderRadius: 4, padding: "8px 12px 10px" }
                    : {}),
                }}>
                  {lineA}{lineB && <><br />{lineB}</>}
                </h1>
                {show.category && roleBits && (
                  <span style={{ display: "inline-block", marginTop: 11, padding: "5px 11px", borderRadius: 4, background: "rgba(0,0,0,0.5)", border: `1px solid ${theme.line}`, fontSize: 10, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: theme.accent }}>
                    {roleBits}{p.lot && !square ? ` · Lot ${p.lot}` : ""}
                  </span>
                )}
              </div>
              {show.photo && photoBox(theme.photoRound, square ? 178 : 212)}
            </div>
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ height: 1, background: theme.line }} />
              {statsRow}
              {resultRow}
              {notSoldRow}
            </div>
            {/* The stamp is slammed across the card, over the photo's corner,
                rather than taking a row of its own. */}
            {stampMark && (
              <div style={{ position: "absolute", right: 52, top: 246, zIndex: 3, pointerEvents: "none" }}>
                {stampMark}
              </div>
            )}
          </div>
        )}
        {footer}
      </div>
    </div>
  );

  // Fit the fixed-size art into whatever width the phone gives us.
  const scale = Math.min(1, 330 / size.w);

  const available = BLOCKS.filter((b) => !(b.key === "stats" && !card.stats));
  const shownCount = available.filter((b) => show[b.key]).length;

  return (
    <div
      className="min-h-screen text-white"
      style={{ background: "radial-gradient(120% 60% at 50% 0%, #1d1630 0%, #0f0f16 55%)" }}
    >
      <div className="mx-auto max-w-md px-4 pb-10 pt-6">
        <header className="text-center">
          {card.tournament?.name && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-300/70">
              {card.tournament.name}
            </p>
          )}
          <h1 className="mt-1 text-lg font-bold leading-tight">{p.name}</h1>
          <p className="mt-0.5 text-xs text-white/50">
            {p.sold ? "Your card is ready to share" : "Your player card"}
          </p>
        </header>

        {/* The card, scaled for display. The export uses the unscaled node. */}
        <div className="mt-5 flex justify-center">
          <div style={{ width: size.w * scale, height: size.h * scale }}>
            {/* The wrapper needs the art's own size: it clips, and a narrower
                box would cut the card off rather than scale it. */}
            <div style={{
              width: size.w, height: size.h,
              transform: `scale(${scale})`, transformOrigin: "top left",
              borderRadius: 14, overflow: "hidden",
              boxShadow: "0 0 0 1px rgba(255,255,255,0.06), 0 18px 50px -10px rgba(124,58,237,0.35), 0 10px 30px rgba(0,0,0,0.55)",
            }}>
              {art}
            </div>
          </div>
        </div>

        {/* Actions sit right under the card: sharing is why people are here. */}
        <div className="mt-6 flex flex-col gap-2">
          <Button
            type="button"
            onClick={shareCard}
            disabled={busy}
            className="h-12 w-full rounded-xl bg-violet-600 text-[15px] font-bold transition-transform duration-150 ease-out active:scale-[0.98] hover:bg-violet-500"
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
            Share my card
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={saveImage} disabled={busy}
              className="h-11 flex-1 rounded-xl border-white/15 text-[13px] transition-transform duration-150 ease-out active:scale-[0.97]">
              <Download className="mr-1.5 h-3.5 w-3.5" /> Save image
            </Button>
            <Button type="button" variant="outline" onClick={copyLink}
              className="h-11 flex-1 rounded-xl border-white/15 text-[13px] transition-transform duration-150 ease-out active:scale-[0.97]">
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy link
            </Button>
          </div>

          {/* What to show: tucked away, most people share the default. */}
          <div className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
            <button
              type="button"
              onClick={() => setCustomiseOpen((o) => !o)}
              aria-expanded={customiseOpen}
              aria-controls="card-customise"
              className="flex min-h-12 w-full items-center gap-3 px-3.5 text-left transition-colors duration-150 ease-out hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400"
            >
              <SlidersHorizontal className="h-4 w-4 text-violet-300" />
              <span className="flex-1 text-sm font-semibold">What to show</span>
              <span className="text-[12px] text-white/45">{shownCount} of {available.length}</span>
              <ChevronDown
                className={`h-4 w-4 text-white/50 transition-transform duration-200 ease-out ${customiseOpen ? "rotate-180" : ""}`}
              />
            </button>
            <div
              id="card-customise"
              className="grid transition-[grid-template-rows] duration-200 ease-out"
              style={{ gridTemplateRows: customiseOpen ? "1fr" : "0fr" }}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="flex flex-col border-t border-white/10 py-1">
                  {BLOCKS.map((b) => {
                    const disabled = b.key === "stats" && !card.stats;
                    const on = show[b.key] && !disabled;
                    return (
                      <button
                        key={b.key}
                        type="button"
                        role="switch"
                        disabled={disabled}
                        tabIndex={customiseOpen ? 0 : -1}
                        onClick={() => setShow((s) => ({ ...s, [b.key]: !s[b.key] }))}
                        aria-checked={on}
                        className="flex min-h-11 items-center gap-3 px-3.5 text-left transition-colors duration-150 ease-out hover:bg-white/[0.03] disabled:opacity-40 disabled:hover:bg-transparent"
                      >
                        <span
                          className="grid h-5 w-5 flex-shrink-0 place-items-center rounded-md border transition-colors duration-150"
                          style={{ background: on ? "#7c3aed" : "transparent", borderColor: on ? "#7c3aed" : "#3b3b4d" }}
                        >
                          {on && <Check className="h-3 w-3" />}
                        </span>
                        <span className="flex-1 text-[13px] font-medium text-white/90">{b.label}</span>
                        {disabled && <span className="text-[11px] text-white/40">not linked</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          {card.tournament?.streamUrl && (
            <a
              href={card.tournament.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 text-[13px] font-semibold text-white/80 transition-colors duration-150 ease-out hover:border-white/30 hover:text-white"
            >
              <Play className="h-3.5 w-3.5" /> Watch the auction
            </a>
          )}
          <p className="mt-1 text-center text-[11px] leading-relaxed text-white/40">
            Posting to an Instagram story? The link is copied for you — add a Link sticker and paste it.
            If saving does nothing, open this page in Chrome.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PlayerCard;
