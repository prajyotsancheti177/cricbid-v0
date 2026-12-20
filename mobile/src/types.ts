export interface Player {
  _id: string;
  name: string;
  age?: number | null;
  gender?: string | null;
  photo?: string | null;
  skill?: string | null;
  touranmentId?: string;
  teamId?: string | null;
  sold?: boolean;
  auctionStatus?: boolean;
  paymentVerified?: boolean;
  basePrice?: number | null;
  amtSold?: number | null;
  playerCategory?: string | null;
  auctionSerialNumber?: number | null;
}

export interface Team {
  _id: string;
  name: string;
  logo?: string | null;
  owner?: { name?: string | null; email?: string | null; mobile?: string | null };
  players?: Player[];
  totalSpent?: number;
  remainingBudget?: number;
  maxPlayersPerTeam?: number;
  playersCount?: number;
  maxBiddableAmount?: number;
  tournament?: { _id: string; name: string; totalBudget: number; maxPlayersPerTeam?: number };
}

export interface Tournament {
  _id: string;
  name: string;
  tournamentHostId?: string | { _id: string; name?: string; email?: string };
  noOfTeams?: number;
  maxPlayersPerTeam?: number;
  minPlayersPerTeam?: number;
  totalBudget?: number;
  playerCategories?: string[];
  auctionDate?: string | null;
  createdAt?: string;
  bidIncrementSlabs?: BidSlab[];
  features?: Record<string, unknown> & { countdownEnabled?: boolean; countdownSeconds?: number };
}

export interface BidSlab {
  minBid: number;
  maxBid: number | null;
  increment: number;
}

export interface User {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
}

export interface AuctionState {
  tournamentId: string;
  isActive: boolean;
  auctionMode: "category" | "manual" | "serial" | null;
  selectedCategory: string | null;
  currentPlayer: Player | null;
  currentBid: number;
  leadingTeam: string | null;
  teamBids: Record<string, number>;
  teams: Team[];
  playerNumber: number;
  bidPrice: number;
  hasAuctioneer: boolean;
  viewerCount: number;
}

export interface ActiveAuction {
  tournamentId: string;
  tournamentName: string;
  viewerCount: number;
  hasAuctioneer: boolean;
  hostId?: string | null;
}
