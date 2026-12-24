import { memo } from "react";
import { motion } from "framer-motion";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";
import type { Team } from "@/types/auction";

/**
 * Every team's purse and slots, with the leader lit in its own colour.
 *
 * For the auctioneer each tile is also the bid button (the same action as the
 * classic room's team grid), showing what a bid from that team would be. A
 * team past its purse, its max-biddable figure or its squad size is marked
 * red. As in the classic room this is advice only — the server still accepts
 * the bid.
 *
 * The leader's highlight is a separate layer whose opacity and scale animate;
 * the tile itself never animates its border or shadow.
 */

interface Props {
  teams: Team[];
  leadingTeam: string | null;
  currentBid: number;
  bidPrice: number;
  /** The player's base price: what the first bid will be when nobody leads yet. */
  openingBid: number;
  teamColour: (team: Team | null) => string;
  canBid: boolean;
  onBid: (teamId: string) => void;
  motionOn: boolean;
}

const fallbackLogo = (name: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundType=gradientLinear&fontSize=36&fontWeight=600`;

export const TeamBoard = memo(({ teams, leadingTeam, currentBid, bidPrice, openingBid, teamColour, canBid, onBid, motionOn }: Props) => {
  const nextBid = leadingTeam === null ? Math.max(currentBid, openingBid) : currentBid + bidPrice;
  const budgets = teams.map((t) => (t.remainingBudget ?? 0) + (t.totalSpent ?? 0));
  const fullPurse = Math.max(1, ...budgets);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {teams.map((team) => {
        const colour = teamColour(team);
        const leading = leadingTeam === team._id;
        const slots = (team.maxPlayersPerTeam ?? 0) - (team.playersCount ?? 0);
        const remaining = team.remainingBudget ?? 0;
        const warn = canBid && (slots <= 0 || remaining < nextBid || (team.maxBiddableAmount ?? Infinity) < nextBid);
        const purseShare = Math.max(0, Math.min(1, remaining / fullPurse));
        const Tag = canBid ? motion.button : motion.div;

        return (
          <Tag
            key={team._id}
            type={canBid ? "button" : undefined}
            onClick={canBid ? () => onBid(team._id as string) : undefined}
            whileTap={canBid && motionOn ? { scale: 0.95 } : undefined}
            animate={motionOn ? { scale: leading ? 1.03 : 1 } : undefined}
            transition={{ type: "spring", damping: 18, stiffness: 300 }}
            className={cn(
              "relative overflow-hidden rounded-xl border bg-slate-900/80 p-3 text-left",
              warn ? "border-red-500/70" : "border-white/10",
              canBid && "cursor-pointer hover:border-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white",
            )}
          >
            {/* Leader highlight: its own layer, only opacity animates. */}
            <motion.div
              className="pointer-events-none absolute inset-0 rounded-xl"
              style={{ background: `linear-gradient(135deg, ${colour}55, ${colour}10)`, boxShadow: `inset 0 0 0 2px ${colour}` }}
              initial={false}
              animate={{ opacity: leading ? 1 : 0 }}
              transition={{ duration: motionOn ? 0.25 : 0 }}
            />
            <div className="relative flex items-center gap-2">
              <img
                src={getDriveThumbnail(team.logo) || fallbackLogo(team.name)}
                alt=""
                className="h-9 w-9 shrink-0 rounded-full object-cover"
                onError={(e) => { e.currentTarget.src = fallbackLogo(team.name); }}
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{team.name}</div>
                <div className="text-[11px] text-white/50">
                  {slots} slot{slots === 1 ? "" : "s"} left
                </div>
              </div>
            </div>
            <div className="relative mt-2 flex items-baseline justify-between gap-2">
              <span className="text-base font-black tabular-nums text-white">{remaining.toLocaleString("en-IN")}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Purse</span>
            </div>
            <div className="relative mt-1 h-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full origin-left rounded-full"
                style={{ background: colour }}
                initial={false}
                animate={{ scaleX: purseShare }}
                transition={{ duration: motionOn ? 0.6 : 0, ease: [0.2, 0.9, 0.3, 1] }}
              />
            </div>
            {canBid && (
              <div className={cn("relative mt-2 text-[11px] font-bold", warn ? "text-red-400" : "text-white/60")}>
                {warn
                  ? slots <= 0 ? "Squad full" : remaining < nextBid ? "Over purse" : "Over max bid"
                  : leading ? "Leading" : `Bid ${nextBid.toLocaleString("en-IN")}`}
              </div>
            )}
          </Tag>
        );
      })}
    </div>
  );
});

TeamBoard.displayName = "TeamBoard";
