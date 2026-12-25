import type { ComponentType } from "react";
import type { Player, Team } from "@/types/auction";
import type { CricHeroesStat } from "@/hooks/useCricHeroesStats";
import type { BidPulse, FeedEntry, Moment } from "../auction-broadcast/useBroadcastDirector";

/**
 * The contract every auction theme is built against.
 *
 * A theme is presentation only. It never opens a socket, never calls the API
 * and never decides anything about the auction. The shell (ThemedAuctionShell
 * for the real room, ThemedOverlayShell for OBS overlays, ThemePreview for the
 * demo) owns the connection, the host actions, the dialogs, the sounds and the
 * timing of SOLD / UNSOLD, and hands the theme a ready-made `StageModel`.
 *
 * A theme exports three components:
 *   Room        the auction room everyone opens in a browser (viewer and host)
 *   Fullscreen  a 1920×1080 OBS browser source that fills the frame
 *   Stream      a 1920×1080 OBS / YouTube overlay with a TRANSPARENT
 *               background, drawn over a camera feed (lower third, corners)
 */

export type { BidPulse, FeedEntry, Moment };

export interface StageModel {
  tournamentName: string;
  /** The player on the block, or null between lots. */
  player: Player | null;
  /** Changes exactly when a new player comes up; use it as a React key. */
  playerKey: string | null;
  /** Serial number printed for owners, when the player has one. */
  serial: number | null;
  /** Lot counter for this session (1, 2, 3…). 0 when unknown. */
  lot: number;
  /** Current highest bid. 0 means no bid yet; show `openingBid` instead. */
  currentBid: number;
  /** What the first bid will be: the player's base price. */
  openingBid: number;
  /** The next raise, in points. */
  bidIncrement: number;
  leadingTeam: Team | null;
  teams: Team[];
  /** Bids on this lot, newest first, max 30. Cleared when the lot ends. */
  feed: FeedEntry[];
  /** Changes on every bid (direction "up") and every undo ("down"). Key a flash on `pulse.key`. */
  pulse: BidPulse | null;
  /**
   * The SOLD / UNSOLD result currently on screen, or null. Appears when the
   * auctioneer calls it and disappears by itself after `holdMs`. `moment.key`
   * changes per result; animate on it. `moment.record` = beat the tournament's
   * best price so far.
   */
  moment: Moment | null;
  holdMs: number;
  /** Category being auctioned ("All" or a name), or null. */
  category: string | null;
  viewerCount: number | null;
  /** Display-only countdown for the current player, when the tournament uses one. */
  countdown: { secondsLeft: number; total: number } | null;
  /** CricHeroes career numbers for the current player, when linked. */
  cricHeroes: CricHeroesStat | null;
  /** A notice from the server between lots, e.g. "No players left in this category". */
  notice: string | null;
}

export interface TeamBidStatus {
  /** The price this team would bid if the auctioneer clicked it now. */
  nextBid: number;
  leading: boolean;
  /** Squad full, or purse/bid cap below nextBid. Advisory: the server does not block it. */
  squadFull: boolean;
  overPurse: boolean;
  overMaxBid: boolean;
  slotsLeft: number;
  /** remainingBudget / starting purse, 0..1, for purse bars. */
  purseShare: number;
}

export interface StageHelpers {
  /** The team's colour (or the theme accent when team colours are off). Always a #rrggbb hex. */
  teamColour: (team: { name?: string; _id?: string } | null) => string;
  /** True when this player's photo must be blurred (privacy setting). Blur it: `filter: blur(24px)` + scale(1.1). */
  masked: (player: Player) => boolean;
  /** Photo URL for a player, or null when there is none (draw initials then). */
  photoUrl: (player: Player) => string | null;
  /** Logo URL for a team; always returns something (falls back to an initials avatar). */
  teamLogo: (team: Team) => string;
  teamStatus: (team: Team) => TeamBidStatus;
  /** "12,500" — Indian digit grouping, no unit. Themes add " Pts". */
  formatPts: (n: number) => string;
}

export interface StageSettings {
  /** Animations allowed. When false, render the final state with no motion (MotionConfig already set). */
  motionOn: boolean;
  confetti: boolean;
  screenShake: boolean;
  /** Give a record sale a bigger moment. (moment.record is already false when this is off.) */
  recordSaleCelebration: boolean;
  teamColours: boolean;
  bidFeed: boolean;
}

export interface RoomProps {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  host: {
    /** This screen is the auctioneer's: team tiles must be clickable to bid. */
    isHost: boolean;
    /** Place a bid for a team (host only; no-op otherwise). */
    bid: (teamId: string) => void;
    /**
     * The shell draws its host control dock fixed at the bottom of the screen
     * when isHost. Keep this many pixels clear at the bottom (pad your layout).
     */
    dockHeight: number;
  };
}

export interface OverlayProps {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
}

export interface ThemeModule {
  Room: ComponentType<RoomProps>;
  Fullscreen: ComponentType<OverlayProps>;
  Stream: ComponentType<OverlayProps>;
}
