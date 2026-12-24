import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";
import { getTeamColor } from "@/lib/overlayUtils";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { shouldMaskPlayer, useMaskingEligible } from "@/lib/privacyUtils";
import { useBroadcastDirector } from "../useBroadcastDirector";
import { PlayerStage } from "../PlayerStage";
import { ResultMoment } from "../ResultMoment";
import { BidFeed } from "../BidFeed";
import { fetchRecordBaseline, readOverlayOptions, useBroadcastOverlayFeed, useOverlaySound } from "./useBroadcastOverlayFeed";

/**
 * Broadcast look for /overlay/:tournamentId/fullscreen.
 *
 * A full 1920×1080 frame for a hall screen or a stream with no camera: the
 * same stage, price and SOLD moment as the Broadcast room, with the bid feed
 * and every team's purse beside it. It only watches; nothing here can act on
 * the auction.
 *
 * There is no countdown ring. The room's ring is a display on the
 * auctioneer's own screen, not a shared clock, so an overlay drawing its own
 * would disagree with what the auctioneer sees.
 */

const fallbackLogo = (name: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=334155&fontSize=40`;

interface Props {
  settings: BroadcastSettings;
}

const BroadcastFullscreenOverlay = ({ settings }: Props) => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const [params] = useSearchParams();
  const { sound, motionOn } = readOverlayOptions(params, settings.motionForViewers);
  useOverlaySound(sound);
  const maskingEligible = useMaskingEligible(tournamentId);
  const { socket, state, connected } = useBroadcastOverlayFeed(tournamentId);
  const [baseline, setBaseline] = useState(0);

  useEffect(() => {
    if (tournamentId) fetchRecordBaseline(tournamentId).then(setBaseline);
  }, [tournamentId]);

  const teams = useMemo(() => state?.teams ?? [], [state?.teams]);
  const player = state?.currentPlayer ?? null;
  const leading = teams.find((t) => String(t._id) === String(state?.leadingTeam)) ?? null;

  const teamColour = useCallback(
    (team: { name?: string; _id?: string } | null) =>
      settings.teamColours && team ? getTeamColor(team.name || team._id || "") : "#a78bfa",
    [settings.teamColours],
  );
  const masked = useCallback((p: Player) => shouldMaskPlayer(p, maskingEligible), [maskingEligible]);

  const director = useBroadcastDirector({
    socket,
    teams,
    currentPlayer: player,
    holdMs: settings.soldHoldMs,
    baselineRecord: baseline,
    recordEnabled: settings.recordSaleCelebration,
    bidSoundEnabled: sound && settings.bidSound,
  });

  const leaderColour = teamColour(leading);

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <div className="fixed inset-0 overflow-hidden bg-[#070b17] text-white">
        <motion.div
          className="pointer-events-none absolute inset-0"
          animate={{ opacity: leading && settings.teamColours ? 1 : 0 }}
          transition={{ duration: 0.6 }}
          style={{ background: `radial-gradient(ellipse at 30% 40%, ${leaderColour}26, transparent 60%)` }}
        />

        <div className="relative flex h-full flex-col gap-6 p-10">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
              </span>
              <span className="text-lg font-bold uppercase tracking-[0.3em] text-white/70">Live auction</span>
              {state?.selectedCategory && state.selectedCategory !== "All" && (
                <span className="rounded-md bg-amber-400/15 px-3 py-1 text-sm font-bold uppercase tracking-wider text-amber-300">
                  {state.selectedCategory}
                </span>
              )}
            </div>
            <div className="text-base font-semibold text-white/40">
              {!connected ? "Reconnecting…" : state?.viewerCount ? `${state.viewerCount} watching` : ""}
            </div>
          </header>

          {player ? (
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_400px] gap-6">
              <PlayerStage
                player={player}
                currentBid={state?.currentBid ?? 0}
                leadingTeam={leading}
                leaderColour={leaderColour}
                pulse={director.pulse}
                masked={masked(player)}
                motionOn={motionOn}
                serial={player.auctionSerialNumber ?? undefined}
              />
              <div className="flex min-h-0 flex-col gap-6">
                {settings.bidFeed && (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <BidFeed feed={director.feed} teamColour={teamColour} motionOn={motionOn} />
                  </div>
                )}
                <PurseList teams={teams} leadingId={leading?._id ?? null} teamColour={teamColour} grow={!settings.bidFeed} />
              </div>
            </div>
          ) : (
            <Waiting connected={connected} hasState={!!state} />
          )}
        </div>

        <ResultMoment
          moment={director.moment}
          motionOn={motionOn}
          holdMs={settings.soldHoldMs}
          teamColour={teamColour}
          confettiOn={settings.confetti}
          shakeOn={settings.screenShake}
          masked={masked}
        />
      </div>
    </MotionConfig>
  );
};

const PurseList = ({
  teams,
  leadingId,
  teamColour,
  grow,
}: {
  teams: Team[];
  leadingId: string | null;
  teamColour: (t: Team | null) => string;
  grow: boolean;
}) => (
  <div className={`min-h-0 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 p-5 ${grow ? "flex-1" : ""}`}>
    <div className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-white/50">Purse left</div>
    <ul className="space-y-2">
      {teams.map((t) => {
        const lead = String(t._id) === String(leadingId);
        const colour = teamColour(t);
        return (
          <li
            key={t._id}
            className="relative flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2"
            style={{ background: lead ? `${colour}26` : "rgba(255,255,255,0.03)" }}
          >
            <img
              src={getDriveThumbnail(t.logo) || fallbackLogo(t.name)}
              alt=""
              className="h-8 w-8 shrink-0 rounded-full object-cover"
              onError={(e) => { e.currentTarget.src = fallbackLogo(t.name); }}
            />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t.name}</span>
            <span className="text-xs text-white/50">
              {t.playersCount ?? 0}/{t.maxPlayersPerTeam ?? 0}
            </span>
            <span className="w-20 text-right text-sm font-black tabular-nums text-amber-300">
              {(t.remainingBudget ?? 0).toLocaleString("en-IN")}
            </span>
          </li>
        );
      })}
    </ul>
  </div>
);

const Waiting = ({ connected, hasState }: { connected: boolean; hasState: boolean }) => (
  <div className="flex flex-1 items-center justify-center">
    <AnimatePresence mode="wait">
      <motion.div
        key={hasState ? "between" : "idle"}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="text-center"
      >
        <div className="text-5xl font-black tracking-tight text-white/90">
          {hasState ? "Next player coming up" : "Auction will begin shortly"}
        </div>
        <div className="mt-3 text-lg text-white/40">{connected ? "Stay tuned" : "Connecting…"}</div>
      </motion.div>
    </AnimatePresence>
  </div>
);

export default BroadcastFullscreenOverlay;
