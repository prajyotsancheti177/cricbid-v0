import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Team } from "@/types/auction";
import type { FeedEntry } from "./useBroadcastDirector";

/**
 * This player's bids, newest first. A new bid drops in at the top and the rest
 * slide down (layout animation, transform only); an undone bid leaves from the
 * top. Only bids seen since this screen opened are listed.
 */

interface Props {
  feed: FeedEntry[];
  teamColour: (team: Pick<Team, "name" | "_id"> | null) => string;
  motionOn: boolean;
}

export const BidFeed = memo(({ feed, teamColour, motionOn }: Props) => (
  <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/10 bg-slate-900/80 p-4">
    <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/50">Bids</div>
    {feed.length === 0 ? (
      <p className="py-4 text-sm text-white/40">No bids yet on this player.</p>
    ) : (
      <ul className="min-h-0 flex-1 space-y-1.5 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          {feed.slice(0, 8).map((entry, i) => {
            const colour = teamColour({ name: entry.teamName, _id: entry.teamId });
            return (
              <motion.li
                key={entry.key}
                layout={motionOn ? "position" : false}
                initial={motionOn ? { opacity: 0, y: -14 } : { opacity: 0 }}
                animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 1 - i * 0.12), y: 0 }}
                exit={motionOn ? { opacity: 0, x: 30 } : { opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.2, 0.9, 0.3, 1] }}
                className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-1.5"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colour }} />
                  <span className="truncate text-sm font-semibold text-white">{entry.teamName}</span>
                </span>
                <span className="text-sm font-black tabular-nums" style={{ color: i === 0 ? colour : "rgba(255,255,255,0.7)" }}>
                  {entry.amount.toLocaleString("en-IN")}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    )}
  </div>
));

BidFeed.displayName = "BidFeed";
