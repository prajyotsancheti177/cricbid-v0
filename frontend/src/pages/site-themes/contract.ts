import type { FC } from "react";
import type { Player, Team } from "@/types/auction";

/**
 * The contract between the site-page previews and a theme.
 *
 * A site theme draws five public pages: the tournament list, one tournament,
 * the player registry, the team list and one team. It gets ready data and
 * helpers and owns everything visual: header, layout, cards, motion. It never
 * fetches and never touches the router: links go through `helpers.go`, a
 * player's details through `helpers.openPlayer`.
 *
 * Each site theme shares its id, name and look with the auction-room theme of
 * the same id (src/pages/auction-themes/themes/<id>/), so one pick can carry
 * a tournament from its listing to its auction room.
 */

export type SitePage = "tournaments" | "tournament" | "players" | "teams" | "team";
export const SITE_PAGES: SitePage[] = ["tournaments", "tournament", "players", "teams", "team"];
export const PAGE_LABEL: Record<SitePage, string> = {
  tournaments: "Tournaments",
  tournament: "Tournament",
  players: "Players",
  teams: "Teams",
  team: "Team",
};

export type TournamentStatus = "upcoming" | "live" | "completed";

export interface SiteTournament {
  _id: string;
  name: string;
  /** ISO date of the auction, or "" when not set: print through helpers.formatDate (gives "Date TBA"). */
  auctionDate: string;
  createdAt: string;
  status: TournamentStatus;
  /** May be "" on real tournaments: print through placeOf() from ../kit. */
  venue: string;
  /** May be "" on real tournaments. */
  city: string;
  /** "" on real tournaments (host names are not published): hide it, with its label, when empty. */
  hostName: string;
  totalBudget: number;
  noOfTeams: number;
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
  playerCategories: string[];
  /** Base price per category, in Pts. */
  categoryBasePrices: Record<string, number>;
  playerCount: number;
  soldCount: number;
  /** Total Pts spent so far (0 before the auction). */
  totalSpent: number;
}

/** Where a player stands: bought, passed over, or not yet called. */
export type PlayerState = "sold" | "unsold" | "remaining";

export interface SitePlayer extends Player {
  _id: string;
  name: string;
  state: PlayerState;
  /** May be "" on real players. Same for playerCategory. */
  skill: string;
  playerCategory: string;
  basePrice: number;
  auctionSerialNumber: number;
  /** Missing on many real players. */
  age?: number;
  /** "" on real players (only the demo has it). Same for the two styles. */
  city: string;
  battingStyle: string;
  bowlingStyle: string;
  /** Set when sold. */
  teamId?: string;
  teamName?: string;
  amtSold?: number;
  /** A short line of form, for detail panels ("412 runs · SR 148"). "" when unknown. */
  form: string;
}

export interface SiteTeam extends Team {
  _id: string;
  name: string;
  /** Two- or three-letter code ("NK"). */
  short: string;
  /** email and mobile are "" unless the viewer manages the tournament: hide them when empty. */
  owner: { name: string; email: string; mobile: string };
  players: SitePlayer[];
  totalSpent: number;
  remainingBudget: number;
  maxPlayersPerTeam: number;
  /** The biggest purchase, or null with an empty squad. */
  topBuy: SitePlayer | null;
}

export interface SiteData {
  /** Every tournament, for the list page. */
  tournaments: SiteTournament[];
  /** The tournament the other four pages belong to. */
  tournament: SiteTournament;
  players: SitePlayer[];
  teams: SiteTeam[];
  /** The team the team page shows. */
  team: SiteTeam;
}

export interface SiteHelpers {
  formatPts: (n: number) => string;
  /** "14 Feb 2027", or "Date TBA" for "". */
  formatDate: (iso: string) => string;
  /** The team's colour (hex), from its name. */
  teamColour: (team: { name: string } | string | null | undefined) => string;
  /** The photo URL, or null to draw initials. */
  photoUrl: (p: Player) => string | null;
  initials: (name: string) => string;
  /** In-preview navigation. Use these for every link and button. */
  go: {
    tournaments: () => void;
    tournament: (id?: string) => void;
    players: () => void;
    teams: () => void;
    team: (id?: string) => void;
  };
  /** Open (or, with null, close) a player's detail panel. */
  openPlayer: (p: SitePlayer | null) => void;
}

export interface PageProps {
  data: SiteData;
  helpers: SiteHelpers;
  /** The player whose detail panel is open, or null. Every page must render it. */
  selectedPlayer: SitePlayer | null;
  /** False when the viewer prefers reduced motion or ?motion=0. */
  motionOn: boolean;
}

export interface SiteThemeModule {
  Tournaments: FC<PageProps>;
  Tournament: FC<PageProps>;
  Players: FC<PageProps>;
  Teams: FC<PageProps>;
  Team: FC<PageProps>;
}
