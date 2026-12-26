import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { motion } from "framer-motion";
import type { Moment, StageHelpers, StageModel } from "../../contract";
import { rgb } from "../../kit";
import { TIERS, buildCard } from "./Card";

/** Shared by room.tsx and stream.tsx. Treat as frozen while the theme is being reworked in parallel: copy a helper into your own file rather than changing it here. */

export const FONTS = ["Teko:wght@400;500;600;700", "Barlow+Condensed:wght@500;600;700;800", "Barlow:wght@400;500;600;700"];
export const GOLD = "#f5c451";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const pad2 = (n: number) => String(n).padStart(2, "0");
export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/** Dark or light ink for text sitting on a colour. */
export const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10) / 255);
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.62 ? "#14061f" : "#ffffff";
};

export const teamVars = (colour: string): CSSProperties =>
  ({ "--cp-c": colour, "--cp-c-rgb": rgb(colour), "--cp-c-ink": inkOn(colour) }) as CSSProperties;


/* ── Small hooks ──────────────────────────────────────────────────────── */

export const useViewport = () => {
  const read = () => ({ w: typeof window === "undefined" ? 1920 : window.innerWidth, h: typeof window === "undefined" ? 1080 : window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
};

export const useElementSize = <T extends HTMLElement>(): [RefObject<T>, { w: number; h: number }] => {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setSize((s) => (Math.abs(s.w - r.width) < 1 && Math.abs(s.h - r.height) < 1 ? s : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
};

export const cardFor = (model: StageModel, helpers: StageHelpers) =>
  model.player
    ? buildCard(model.player, { serial: model.serial, lot: model.lot, cricHeroes: model.cricHeroes, tournament: model.tournamentName, fmt: helpers.formatPts })
    : null;

export const momentCard = (m: Moment, model: StageModel, helpers: StageHelpers) =>
  buildCard(m.player, {
    serial: m.player.auctionSerialNumber ?? null,
    lot: model.lot,
    cricHeroes: null,
    tournament: model.tournamentName,
    fmt: helpers.formatPts,
    tier: m.kind === "sold" && m.record ? TIERS.legendary : undefined,
  });

export const nameSize = (name: string, scale = 1) => {
  const n = (name || "").length;
  return `${(n <= 12 ? 6.2 : n <= 16 ? 5.4 : n <= 22 ? 4.5 : 3.7) * scale}em`;
};

export const Countdown = ({ c }: { c: { secondsLeft: number; total: number } }) => {
  const r = 15;
  const len = 2 * Math.PI * r;
  const share = c.total > 0 ? Math.max(0, Math.min(1, c.secondsLeft / c.total)) : 0;
  const low = c.secondsLeft <= 5;
  return (
    <div className={cx("cp-count", low && "cp-count-low")}>
      <svg viewBox="0 0 36 36" aria-hidden>
        <circle cx="18" cy="18" r={r} className="cp-count-track" />
        <circle cx="18" cy="18" r={r} className="cp-count-arc" strokeDasharray={len} strokeDashoffset={len * (1 - share)} />
      </svg>
      <b>{c.secondsLeft}</b>
    </div>
  );
};

/** Gold foil title with a glint: a narrow window slides right while the bright copy inside slides left, so only the letters shine. */
export const LegendWord = ({ motionOn }: { motionOn: boolean }) => {
  const t = { delay: 1.0, duration: 1.1, repeat: Infinity, repeatDelay: 2.4, ease: [0.45, 0, 0.55, 1] as const };
  return (
    <>
      <span className="cp-legend-word">Legendary pull</span>
      {motionOn && (
        <motion.span className="cp-legend-win" initial={{ x: "-100%" }} animate={{ x: "560%" }} transition={t}>
          <motion.span className="cp-legend-word cp-legend-glint" initial={{ x: "18%" }} animate={{ x: "-100.8%" }} transition={t}>
            Legendary pull
          </motion.span>
        </motion.span>
      )}
    </>
  );
};
