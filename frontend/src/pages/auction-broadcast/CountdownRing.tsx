import { memo, useEffect, useRef } from "react";
import { broadcastSounds } from "./broadcastSounds";

/**
 * Countdown ring for the Broadcast room.
 *
 * Colour follows the phase rather than a single red-at-the-end switch:
 * green while bidding is open, amber for "going once", red for "going twice",
 * so the room reads the urgency from across a hall. Ticks speed up near zero —
 * once a second, then every 750/500/300 ms in the last 10/5/3 seconds.
 *
 * The ring is a stroke-dashoffset on an SVG circle, updated once a second with
 * a linear 1 s transition, so it sweeps smoothly without per-frame React work.
 * Display only, like the classic timer: reaching zero does not sell or pass.
 */

interface Props {
  secondsLeft: number;
  total: number;
  ticks: boolean;
}

const R = 44;
const C = 2 * Math.PI * R;

const phaseOf = (left: number, total: number) => {
  if (left <= 0) return { label: "TIME", color: "#ef4444" };
  const frac = left / total;
  if (frac > 0.5) return { label: "BIDDING", color: "#22c55e" };
  if (frac > 0.25) return { label: "GOING ONCE", color: "#f59e0b" };
  return { label: "GOING TWICE", color: "#ef4444" };
};

export const CountdownRing = memo(({ secondsLeft, total, ticks }: Props) => {
  const phase = phaseOf(secondsLeft, total);
  const progress = Math.max(0, Math.min(1, secondsLeft / Math.max(1, total)));
  // One interval per speed band, not per second: re-arming every second would
  // double up ticks at each second boundary. The interval restarts only when
  // the band changes.
  const running = ticks && secondsLeft > 0;
  const every = secondsLeft <= 3 ? 300 : secondsLeft <= 5 ? 500 : secondsLeft <= 10 ? 750 : 1000;
  const urgent = secondsLeft <= 5;
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    broadcastSounds.tick(urgent);
    tickTimer.current = setInterval(() => broadcastSounds.tick(urgent), every);
    return () => { if (tickTimer.current) clearInterval(tickTimer.current); };
  }, [running, every, urgent]);

  const display = secondsLeft >= 60
    ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
    : String(Math.max(0, secondsLeft));

  return (
    <div className="relative h-28 w-28 shrink-0" role="timer" aria-label={`${secondsLeft} seconds left`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke={phase.color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - progress)}
          style={{ transition: "stroke-dashoffset 1s linear, stroke 300ms ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          key={secondsLeft <= 5 ? secondsLeft : "steady"}
          className="text-3xl font-black tabular-nums text-white"
          style={{ color: secondsLeft <= 5 ? phase.color : undefined }}
        >
          {display}
        </span>
        <span className="mt-0.5 text-[9px] font-bold tracking-[0.18em]" style={{ color: phase.color }}>
          {phase.label}
        </span>
      </div>
    </div>
  );
});

CountdownRing.displayName = "CountdownRing";
