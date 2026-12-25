import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import type { Player } from "@/types/auction";
import { cn } from "@/lib/utils";
import { frameFace, useFaceBox } from "./faceFocus";

/**
 * Small building blocks any theme may use. All optional; a theme can draw
 * everything itself.
 */

/** A number that rolls digit by digit when it changes (Indian grouping). */
export const RollingNumber = ({
  value,
  motionOn,
  className,
  style,
}: {
  value: number;
  motionOn: boolean;
  className?: string;
  style?: CSSProperties;
}) => (
  <span className={className} style={style}>
    <NumberFlow value={Math.round(value || 0)} animated={motionOn} locales="en-IN" />
  </span>
);

/**
 * A player's photo with the privacy blur applied, or their initials when
 * there is no photo. Fills its parent: give the parent a size.
 *
 * When the face would be small in this frame (a full-length shot in a circle
 * or thumbnail), the photo zooms in on it; see faceFocus.ts. Until the face
 * is found, or when it cannot be, the photo is the usual cover crop.
 */
export const PlayerPhoto = ({
  player,
  src,
  masked,
  className,
  imgClassName,
  initialsClassName,
}: {
  player: Player;
  src: string | null;
  masked: boolean;
  className?: string;
  imgClassName?: string;
  initialsClassName?: string;
}) => {
  const face = useFaceBox(src);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [frame, setFrame] = useState<{ w: number; h: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [natural, setNatural] = useState<{ src: string; w: number; h: number } | null>(null);
  const readNatural = useCallback(() => {
    const img = imgRef.current;
    if (img && src && img.complete && img.naturalWidth > 0) {
      const next = { src, w: img.naturalWidth, h: img.naturalHeight };
      setNatural((n) => (n && n.src === next.src && n.w === next.w && n.h === next.h ? n : next));
    }
  }, [src]);
  useLayoutEffect(readNatural, [readNatural, face]);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el || !face) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setFrame((f) => (f && f.w === w && f.h === h ? f : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [face]);

  const framed = face && frame && natural && natural.src === src ? frameFace(frame.w, frame.h, natural.w, natural.h, face) : null;
  const blur: CSSProperties | undefined = masked ? { filter: "blur(24px)", transform: "scale(1.15)" } : undefined;

  return (
    <div ref={frameRef} className={cn("relative h-full w-full overflow-hidden", className)}>
      {src ? (
        <img
          src={src}
          alt={player.name}
          draggable={false}
          ref={imgRef}
          onLoad={readNatural}
          className={cn("h-full w-full object-cover object-top", imgClassName)}
          style={framed || blur ? { ...framed, ...blur } : undefined}
        />
      ) : (
        <div className={cn("flex h-full w-full items-center justify-center font-black uppercase opacity-40", initialsClassName)}>
          {initials(player.name)}
        </div>
      )}
    </div>
  );
};

export const initials = (name: string) =>
  (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

type ConfettiOptions = Record<string, unknown>;
type Shooter = ((opts: ConfettiOptions) => unknown) & { reset: () => void };

/**
 * A full-frame confetti canvas. Render `<canvas ref={canvasRef} />` positioned
 * absolutely over your stage (pointer-events-none), then call `fire({...})`
 * with canvas-confetti options (particleCount, spread, origin, colors, angle,
 * startVelocity, ticks, shapes, scalar). Keep particleCount ≤ 150 per burst:
 * venue laptops are slow.
 */
export const useConfetti = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shooter = useRef<Shooter | null>(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    shooter.current = confetti.create(canvasRef.current, { resize: true, useWorker: true }) as unknown as Shooter;
    return () => {
      shooter.current?.reset();
      shooter.current = null;
    };
  }, []);
  const fire = useCallback((opts: ConfettiOptions) => {
    shooter.current?.(opts);
  }, []);
  return { canvasRef, fire };
};

const loadedFonts = new Set<string>();

/**
 * Load Google Fonts by their css2 family spec, e.g.
 *   useGoogleFonts(["Bebas+Neue", "Inter:wght@400;700;900"])
 * Always give a system fallback in your font-family stack; the stream must
 * look right even before (or without) the font arriving.
 */
export const useGoogleFonts = (families: string[]) => {
  const key = families.join("|");
  useEffect(() => {
    if (!families.length || loadedFonts.has(key)) return;
    loadedFonts.add(key);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join("&")}&display=swap`;
    document.head.appendChild(link);
    // Left in place on unmount: other components of the same theme reuse it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
};

/**
 * Make the page background transparent, for a Stream overlay composited over
 * a camera in OBS. Call it at the top of your Stream component.
 */
export const useTransparentPage = () => {
  useEffect(() => {
    document.body.classList.add("overlay-mode");
    return () => document.body.classList.remove("overlay-mode");
  }, []);
};

/** "#rrggbb" → "r, g, b", for rgba(...) strings. */
export const rgb = (hex: string) => {
  const h = (hex || "#000000").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};
