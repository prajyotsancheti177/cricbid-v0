import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { rgb } from "../../kit";
import { glowable } from "./util";

export type SkyMode = "calm" | "bloom" | "gold" | "dim";

/**
 * The aurora behind everything. Static-blurred colour masses drift on long
 * transform loops; the leading team's colour is a separate layer crossfaded
 * in by opacity, so the blur is never recomputed.
 */
export const AuroraSky = ({
  tint,
  mode,
  motionOn,
  className = "",
  style,
}: {
  tint: string | null;
  mode: SkyMode;
  motionOn: boolean;
  className?: string;
  style?: CSSProperties;
}) => {
  const tintOpacity = mode === "bloom" ? 1 : mode === "dim" ? 0 : 0.75;
  return (
    <div className={`aur-sky ${motionOn ? "" : "aur-still"} ${className}`} style={style} aria-hidden>
      <div className="aur-base" />
      <div className="aur-stars" />
      <div className="aur-stars aur-stars-2" />
      <div className="aur-blob aur-blob-a" />
      <div className="aur-blob aur-blob-b" />
      <div className="aur-blob aur-blob-c" />
      <div className="aur-blob aur-blob-d" />
      <div className="aur-curtain-wrap">
        <div className="aur-curtain" />
      </div>
      <div className="aur-tint-wrap">
        <AnimatePresence initial={false}>
          {tint && (
            <motion.div
              key={tint}
              className="aur-tint"
              style={{ ["--t" as string]: rgb(glowable(tint)) } as CSSProperties}
              initial={{ opacity: 0 }}
              animate={{ opacity: tintOpacity }}
              exit={{ opacity: 0 }}
              transition={{ duration: mode === "bloom" ? 1.1 : 1.8, ease: "easeInOut" }}
            />
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {mode === "gold" && (
          <motion.div
            key="gold"
            className="aur-gold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
          />
        )}
        {mode === "dim" && (
          <motion.div
            key="dim"
            className="aur-dim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
        )}
      </AnimatePresence>
      <div className="aur-grain" />
      <div className="aur-vignette" />
    </div>
  );
};
