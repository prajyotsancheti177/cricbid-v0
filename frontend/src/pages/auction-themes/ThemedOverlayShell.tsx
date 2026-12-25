import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import apiConfig from "@/config/apiConfig";
import { useMaskingEligible } from "@/lib/privacyUtils";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";
import { useBroadcastDirector } from "../auction-broadcast/useBroadcastDirector";
import {
  fetchRecordBaseline,
  readOverlayOptions,
  useBroadcastOverlayFeed,
  useOverlaySound,
} from "../auction-broadcast/overlays/useBroadcastOverlayFeed";
import { useThemeModule } from "./registry";
import { buildStageModel, toStageSettings, useStageHelpers } from "./stage";

/**
 * A theme's OBS overlay for a real tournament: `variant` "fullscreen" fills
 * the frame, "stream" is the transparent YouTube / camera overlay. Watches
 * only; an overlay can never act on the auction.
 *
 * URL options: ?sound=1 plays the sounds through OBS; ?motion=0|1.
 */
const ThemedOverlayShell = ({
  themeId,
  variant,
  settings,
}: {
  themeId: string;
  variant: "fullscreen" | "stream";
  settings: BroadcastSettings;
}) => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const [params] = useSearchParams();
  const { sound, motionOn } = readOverlayOptions(params, settings.motionForViewers);
  useOverlaySound(sound);
  const maskingEligible = useMaskingEligible(tournamentId);
  const { module: theme } = useThemeModule(themeId);
  const { socket, state } = useBroadcastOverlayFeed(tournamentId);
  const [baseline, setBaseline] = useState(0);
  const [tournamentName, setTournamentName] = useState("Live auction");

  useEffect(() => {
    if (!tournamentId) return;
    fetchRecordBaseline(tournamentId).then(setBaseline);
    fetch(`${apiConfig.baseUrl}/api/tournament/detail`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tournamentId }),
    })
      .then((r) => r.json())
      .then((d) => { if (d?.data?.name) setTournamentName(d.data.name); })
      .catch(() => {});
  }, [tournamentId]);

  const teams = useMemo(() => state?.teams ?? [], [state?.teams]);
  const player = state?.currentPlayer ?? null;

  const director = useBroadcastDirector({
    socket,
    teams,
    currentPlayer: player,
    holdMs: settings.soldHoldMs,
    baselineRecord: baseline,
    recordEnabled: settings.recordSaleCelebration,
    bidSoundEnabled: sound && settings.bidSound,
  });

  const helpers = useStageHelpers({
    teams,
    leadingTeamId: state?.leadingTeam ?? null,
    currentBid: state?.currentBid ?? 0,
    openingBid: player?.basePrice ?? 0,
    bidIncrement: state?.bidPrice || 100,
    teamColours: settings.teamColours,
    maskingEligible,
  });
  const model = buildStageModel(state ? { ...state, teams } : null, director, {
    tournamentName,
    holdMs: settings.soldHoldMs,
    countdown: null,
    cricHeroes: null,
    notice: null,
  });

  const Component = variant === "fullscreen" ? theme?.Fullscreen : theme?.Stream;
  if (!Component) return null;
  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <Component model={model} helpers={helpers} settings={toStageSettings(settings, motionOn)} />
    </MotionConfig>
  );
};

export default ThemedOverlayShell;
