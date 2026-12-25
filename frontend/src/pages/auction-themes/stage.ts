import { useMemo } from "react";
import type { Player, Team } from "@/types/auction";
import { getTeamColor } from "@/lib/overlayUtils";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { shouldMaskPlayer } from "@/lib/privacyUtils";
import type { StageHelpers, StageModel, StageSettings } from "./contract";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";

/** Neutral accent used when team colours are switched off. */
export const NEUTRAL_ACCENT = "#a78bfa";

const initialsAvatar = (name: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || "?")}&backgroundType=gradientLinear&fontSize=38&fontWeight=700`;

export const formatPts = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

interface HelperInput {
  teams: Team[];
  leadingTeamId: string | null;
  currentBid: number;
  openingBid: number;
  bidIncrement: number;
  teamColours: boolean;
  maskingEligible: boolean;
}

export const useStageHelpers = ({
  teams,
  leadingTeamId,
  currentBid,
  openingBid,
  bidIncrement,
  teamColours,
  maskingEligible,
}: HelperInput): StageHelpers =>
  useMemo(() => {
    const fullPurse = Math.max(1, ...teams.map((t) => (t.remainingBudget ?? 0) + (t.totalSpent ?? 0)));
    const nextBid = leadingTeamId ? currentBid + bidIncrement : Math.max(currentBid, openingBid);
    return {
      teamColour: (team) => (teamColours && team ? getTeamColor(team.name || team._id || "") : NEUTRAL_ACCENT),
      masked: (player: Player) => shouldMaskPlayer(player, maskingEligible),
      photoUrl: (player: Player) => (player.photo ? getDriveThumbnail(player.photo as string) : null),
      teamLogo: (team: Team) => (team.logo ? getDriveThumbnail(team.logo) : initialsAvatar(team.name)),
      teamStatus: (team: Team) => {
        const remaining = team.remainingBudget ?? 0;
        const slotsLeft = (team.maxPlayersPerTeam ?? 0) - (team.playersCount ?? 0);
        return {
          nextBid,
          leading: !!leadingTeamId && String(team._id) === String(leadingTeamId),
          squadFull: (team.maxPlayersPerTeam ?? 0) > 0 && slotsLeft <= 0,
          overPurse: remaining < nextBid,
          overMaxBid: (team.maxBiddableAmount ?? Infinity) < nextBid,
          slotsLeft,
          purseShare: Math.max(0, Math.min(1, remaining / fullPurse)),
        };
      },
      formatPts,
    };
  }, [teams, leadingTeamId, currentBid, openingBid, bidIncrement, teamColours, maskingEligible]);

export const toStageSettings = (s: BroadcastSettings, motionOn: boolean): StageSettings => ({
  motionOn,
  confetti: s.confetti,
  screenShake: s.screenShake,
  recordSaleCelebration: s.recordSaleCelebration,
  teamColours: s.teamColours,
  bidFeed: s.bidFeed,
});

/** The raw room state both the real socket and the demo produce. */
export interface RawRoomState {
  currentPlayer: Player | null;
  currentBid: number;
  leadingTeam: string | null;
  teams: Team[];
  bidPrice: number;
  playerNumber: number;
  selectedCategory: string | null;
  viewerCount?: number;
}

export const buildStageModel = (
  raw: RawRoomState | null,
  director: { feed: StageModel["feed"]; pulse: StageModel["pulse"]; moment: StageModel["moment"] },
  extra: {
    tournamentName: string;
    holdMs: number;
    countdown: StageModel["countdown"];
    cricHeroes: StageModel["cricHeroes"];
    notice: string | null;
  },
): StageModel => {
  const player = raw?.currentPlayer ?? null;
  const teams = raw?.teams ?? [];
  const leadingTeam = teams.find((t) => String(t._id) === String(raw?.leadingTeam)) ?? null;
  return {
    tournamentName: extra.tournamentName,
    player,
    playerKey: player ? String(player._id || player.id || player.name) : null,
    serial: player?.auctionSerialNumber ?? null,
    lot: raw?.playerNumber ?? 0,
    currentBid: raw?.currentBid ?? 0,
    openingBid: player?.basePrice ?? 0,
    bidIncrement: raw?.bidPrice || 100,
    leadingTeam,
    teams,
    feed: director.feed,
    pulse: director.pulse,
    moment: director.moment,
    holdMs: extra.holdMs,
    category: raw?.selectedCategory ?? null,
    viewerCount: typeof raw?.viewerCount === "number" ? raw.viewerCount : null,
    countdown: extra.countdown,
    cricHeroes: extra.cricHeroes,
    notice: extra.notice,
  };
};
