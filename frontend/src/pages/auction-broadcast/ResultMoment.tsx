import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";
import type { Moment } from "./useBroadcastDirector";

/**
 * SOLD / UNSOLD for the Broadcast room, staged as one timeline:
 *
 *   0.00  backdrop in, team-colour glow
 *   0.05  white impact flash (150 ms) and the stamp slams in on a spring
 *   0.15  confetti in the buyer's colours; a short shake as the stamp lands
 *   0.30  photo slides in, then name, "to <team>", then the price
 *   0.90  RECORD SALE ribbon, only when this beat the tournament's best
 *   ...   a thin bar fills for the hold, so the room can see when it moves on
 *
 * Only transform and opacity animate. No backdrop blur and no animated
 * shadows: the room runs on whatever laptop drives the projector.
 *
 * pointer-events-none throughout, so the auctioneer can keep working —
 * select the next player, say — while the result is still on screen.
 */

interface Props {
  moment: Moment | null;
  motionOn: boolean;
  holdMs: number;
  teamColour: (team: { name?: string; _id?: string } | null) => string;
  confettiOn: boolean;
  shakeOn: boolean;
  masked: (player: Moment["player"]) => boolean;
}

// canvas-confetti ships no types and the project has no @types for it; this is
// the slice of its API used here.
type ConfettiOptions = Record<string, unknown>;
type Shooter = ((opts: ConfettiOptions) => unknown) & { reset: () => void };

const STAMP_SPRING = { type: "spring" as const, damping: 12, stiffness: 200, mass: 0.8 };

const hexToRgb = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

export const ResultMoment = ({ moment, motionOn, holdMs, teamColour, confettiOn, shakeOn, masked }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shooter = useRef<Shooter | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    shooter.current = confetti.create(canvasRef.current, { resize: true, useWorker: true }) as Shooter;
    return () => { shooter.current?.reset(); shooter.current = null; };
  }, []);

  // Confetti for a sale: one burst from the centre, plus side cannons for a record.
  useEffect(() => {
    if (!moment || moment.kind !== "sold" || !motionOn || !confettiOn || !shooter.current) return;
    const colour = teamColour(moment.team);
    const colors = [colour, "#ffffff", "#facc15"];
    const fire = shooter.current;
    const timers = [
      setTimeout(() => fire({ particleCount: moment.record ? 140 : 90, spread: 80, startVelocity: 45, origin: { y: 0.55 }, colors, scalar: 1.1 }), 150),
    ];
    if (moment.record) {
      timers.push(
        setTimeout(() => fire({ particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors }), 400),
        setTimeout(() => fire({ particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors }), 650),
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [moment, motionOn, confettiOn, teamColour]);

  const sold = moment?.kind === "sold";
  const colour = moment && moment.kind === "sold" ? teamColour(moment.team) : "#64748b";
  const rgb = hexToRgb(colour);

  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[60] h-full w-full" aria-hidden />
      <AnimatePresence>
        {moment && (
          <motion.div
            key={moment.key}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="assertive"
          >
            {/* Backdrop: solid, with a static team-colour glow. Only its opacity animates. */}
            <div className="absolute inset-0 bg-slate-950/90" />
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at center, rgba(${rgb}, ${sold ? 0.34 : 0.16}) 0%, transparent 62%)`,
              }}
            />
            {motionOn && (
              <motion.div
                className="absolute inset-0 bg-white"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, sold ? 0.7 : 0.35, 0] }}
                transition={{ duration: 0.2, delay: 0.05, times: [0, 0.3, 1] }}
              />
            )}

            <motion.div
              className="relative flex w-full max-w-3xl flex-col items-center text-center"
              animate={motionOn && shakeOn ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : undefined}
              transition={{ duration: 0.35, delay: 0.15 }}
            >
              {/* Stamp */}
              <motion.div
                initial={motionOn ? { scale: 2.4, rotate: -22, opacity: 0 } : { opacity: 0 }}
                animate={{ scale: 1, rotate: -8, opacity: 1 }}
                transition={motionOn ? { ...STAMP_SPRING, delay: 0.05 } : { duration: 0.15 }}
                className={cn(
                  "mb-6 rounded-2xl border-[6px] px-8 py-2 text-6xl font-black uppercase tracking-tight sm:text-8xl",
                  sold ? "text-white" : "text-slate-200",
                )}
                style={{ borderColor: sold ? colour : "#ef4444", color: sold ? "#fff" : "#fecaca", background: sold ? `rgba(${rgb},0.22)` : "rgba(239,68,68,0.14)" }}
              >
                {sold ? "Sold" : "Unsold"}
              </motion.div>

              <div className="flex flex-col items-center gap-5 sm:flex-row sm:text-left">
                {moment.player.photo && (
                  <motion.div
                    initial={motionOn ? { x: -60, opacity: 0 } : { opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.3, ease: [0.2, 0.9, 0.3, 1] }}
                    className="h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 sm:h-36 sm:w-36"
                    style={{ borderColor: sold ? colour : "#475569" }}
                  >
                    <img
                      src={getDriveThumbnail(moment.player.photo)}
                      alt=""
                      className={cn("h-full w-full object-cover", !sold && "grayscale", masked(moment.player) && "blur-md scale-110")}
                    />
                  </motion.div>
                )}
                <div>
                  <motion.h2
                    initial={motionOn ? { y: 24, opacity: 0 } : { opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.38, ease: [0.2, 0.9, 0.3, 1] }}
                    className="text-3xl font-black text-white sm:text-5xl"
                  >
                    {moment.player.name}
                  </motion.h2>
                  {moment.kind === "sold" ? (
                    <>
                      <motion.div
                        initial={motionOn ? { y: 16, opacity: 0 } : { opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.35, delay: 0.5 }}
                        className="mt-2 flex items-center justify-center gap-2 text-lg text-white/80 sm:justify-start sm:text-2xl"
                      >
                        <span>to</span>
                        {moment.team?.logo && (
                          <img src={getDriveThumbnail(moment.team.logo)} alt="" className="h-8 w-8 rounded-full object-cover" />
                        )}
                        <span className="font-bold" style={{ color: colour }}>{moment.team?.name || "—"}</span>
                      </motion.div>
                      <motion.p
                        initial={motionOn ? { scale: 0.6, opacity: 0 } : { opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={motionOn ? { type: "spring", damping: 14, stiffness: 260, delay: 0.62 } : { duration: 0.15 }}
                        className="mt-3 text-5xl font-black tabular-nums text-yellow-300 sm:text-7xl"
                      >
                        {moment.amount.toLocaleString("en-IN")} <span className="text-2xl sm:text-3xl">Pts</span>
                      </motion.p>
                    </>
                  ) : (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3, delay: 0.5 }}
                      className="mt-2 text-lg text-white/70 sm:text-2xl"
                    >
                      Not sold this round
                    </motion.p>
                  )}
                </div>
              </div>

              {moment.kind === "sold" && moment.record && (
                <motion.div
                  initial={motionOn ? { scaleX: 0, opacity: 0 } : { opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.9, ease: [0.2, 0.9, 0.3, 1] }}
                  className="mt-6 rounded-full bg-yellow-400 px-6 py-1.5 text-sm font-black uppercase tracking-[0.25em] text-slate-950"
                >
                  Record sale
                </motion.div>
              )}

              {/* Hold bar: how long until the room moves on. */}
              <div className="mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full origin-left rounded-full"
                  style={{ background: sold ? colour : "#ef4444" }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: holdMs / 1000, ease: "linear" }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
