import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import NumberFlow from "@number-flow/react";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";
import { CricHeroesStats } from "@/components/player/CricHeroesStats";
import type { CricHeroesStat } from "@/hooks/useCricHeroesStats";
import type { Player, Team } from "@/types/auction";
import type { BidPulse } from "./useBroadcastDirector";

/**
 * The player on the block and the live price.
 *
 * Reveal: each new player enters as a unit keyed on their id — a light sweep
 * crosses the card, the photo rises out of a slight zoom, then name, role and
 * base price stagger in. The previous player leaves first ("wait"), so two
 * players never share the stage.
 *
 * Price: rolling digits (NumberFlow) that roll up on a raise and down on an
 * undo. A raise flashes the price panel in the leading team's colour; an undo
 * flashes it grey. The flash is an opacity layer, keyed per bid, so it
 * restarts cleanly on every bid without re-rendering anything else.
 */

interface Props {
  player: Player | null;
  currentBid: number;
  leadingTeam: Team | null;
  leaderColour: string;
  pulse: BidPulse | null;
  masked: boolean;
  motionOn: boolean;
  cricHeroes?: CricHeroesStat;
  serial?: number;
}

const EASE_OUT = [0.2, 0.9, 0.3, 1] as const;

export const PlayerStage = memo(({ player, currentBid, leadingTeam, leaderColour, pulse, masked, motionOn, cricHeroes, serial }: Props) => {
  const enter = (delay: number, y = 18) =>
    motionOn
      ? { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay, ease: EASE_OUT } }
      : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } };

  const basePrice = player?.basePrice ?? 0;
  const showBid = currentBid > 0;

  return (
    <div className="relative h-full min-h-[22rem] overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80">
      <AnimatePresence mode="wait" initial={false}>
        {player ? (
          <motion.div
            key={player._id || player.name}
            className="grid h-full grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            {/* Photo */}
            <motion.div
              className="relative h-64 overflow-hidden md:h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.3 }}
            >
              {player.photo ? (
                <motion.img
                  src={getDriveThumbnail(player.photo)}
                  alt={player.name}
                  className={cn("h-full w-full object-cover object-top", masked && "blur-xl scale-110")}
                  initial={motionOn ? { scale: 1.12 } : false}
                  animate={{ scale: masked ? 1.1 : 1 }}
                  transition={{ duration: 0.9, ease: EASE_OUT }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-7xl font-black text-white/20">
                  {player.name?.slice(0, 1)}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-slate-900" />
              {motionOn && (
                <motion.div
                  className="absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  initial={{ x: "0%" }}
                  animate={{ x: "400%" }}
                  transition={{ duration: 0.9, delay: 0.15, ease: "easeInOut" }}
                />
              )}
            </motion.div>

            {/* Details */}
            <div className="relative flex flex-col justify-between gap-4 p-5 md:p-8">
              <div>
                <motion.div {...enter(0.15)} className="flex flex-wrap items-center gap-2">
                  {serial != null && (
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold tracking-wider text-white/70">#{serial}</span>
                  )}
                  {player.playerCategory && (
                    <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                      {player.playerCategory}
                    </span>
                  )}
                  {player.skill && (
                    <span className="rounded-md bg-sky-400/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-sky-300">{player.skill}</span>
                  )}
                </motion.div>
                <motion.h1 {...enter(0.22, 24)} className="mt-3 text-3xl font-black leading-tight text-white md:text-5xl">
                  {player.name}
                </motion.h1>
                <motion.p {...enter(0.3)} className="mt-1 text-sm text-white/60 md:text-base">
                  Base price <span className="font-bold text-white/90">{basePrice.toLocaleString("en-IN")} Pts</span>
                </motion.p>
                {cricHeroes && (
                  <motion.div {...enter(0.38)}>
                    <CricHeroesStats stat={cricHeroes} variant="band" className="mt-3 hidden sm:block" />
                  </motion.div>
                )}
              </div>

              {/* Price panel */}
              <motion.div
                {...enter(0.42)}
                className="relative overflow-hidden rounded-2xl border p-4 md:p-5"
                style={{ borderColor: showBid ? `${leaderColour}66` : "rgba(255,255,255,0.1)", background: "rgba(2,6,23,0.6)" }}
              >
                {pulse && motionOn && (
                  <motion.div
                    key={pulse.key}
                    className="pointer-events-none absolute inset-0"
                    style={{ background: pulse.direction === "up" ? leaderColour : "#94a3b8" }}
                    initial={{ opacity: 0.45 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                  />
                )}
                <div className="relative text-xs font-bold uppercase tracking-[0.2em] text-white/50">
                  {showBid ? "Current bid" : "Opening at"}
                </div>
                <div className="relative mt-1 flex items-baseline gap-2">
                  <motion.span
                    key={pulse?.key ?? "steady"}
                    initial={motionOn && pulse ? { scale: pulse.direction === "up" ? 0.9 : 1.04 } : false}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 11, stiffness: 320 }}
                    className="inline-block origin-left text-5xl font-black tabular-nums md:text-7xl"
                    style={{ color: showBid ? leaderColour : "#fff" }}
                  >
                    <NumberFlow
                      value={showBid ? currentBid : basePrice}
                      animated={motionOn}
                      locales="en-IN"
                      trend={0}
                      format={{ useGrouping: true }}
                    />
                  </motion.span>
                  <span className="text-xl font-bold text-white/60">Pts</span>
                </div>
                <div className="relative mt-3 flex h-9 items-center gap-2">
                  <AnimatePresence mode="wait" initial={false}>
                    {leadingTeam ? (
                      <motion.div
                        key={leadingTeam._id}
                        className="flex items-center gap-2"
                        initial={motionOn ? { opacity: 0, x: 16 } : { opacity: 0 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={motionOn ? { opacity: 0, x: -16, transition: { duration: 0.12 } } : { opacity: 0 }}
                        transition={{ duration: 0.22, ease: EASE_OUT }}
                      >
                        {leadingTeam.logo && (
                          <img src={getDriveThumbnail(leadingTeam.logo)} alt="" className="h-9 w-9 rounded-full border-2 object-cover" style={{ borderColor: leaderColour }} />
                        )}
                        <span className="text-sm font-bold uppercase tracking-wider text-white/50">Leading</span>
                        <span className="truncate text-lg font-black" style={{ color: leaderColour }}>{leadingTeam.name}</span>
                      </motion.div>
                    ) : (
                      <motion.span key="none" className="text-sm text-white/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        Waiting for the first bid
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            className="flex h-full min-h-[22rem] items-center justify-center p-10 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div>
              <div className="mx-auto mb-4 h-16 w-16 rounded-full border-2 border-dashed border-white/20" />
              <p className="text-xl font-bold text-white/60">Next player coming up</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

PlayerStage.displayName = "PlayerStage";
