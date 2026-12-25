import type { SiteData, SitePlayer, SiteTeam, SiteTournament, TournamentStatus } from "../contract";

/**
 * Real API responses → the theme contract (../contract.ts).
 *
 * Pure functions, no fetching. The privacy rules live here, so no theme can
 * get them wrong:
 *   - a player's mobile, email and address never reach a theme;
 *   - a team owner's email and mobile reach it only when the viewer manages
 *     the tournament (the classic public team page shows the owner's name
 *     alone);
 *   - with "show registered players" off, a public viewer gets only the sold
 *     players, who are public through the team pages anyway.
 * Photo masking for female players is applied in helpers.photoUrl
 * (ThemedSitePage), not here, so the gender stays on the player.
 */

export interface ApiTournament {
  _id: string;
  name?: string | null;
  auctionDate?: string | null;
  createdAt?: string | null;
  totalBudget?: number | null;
  noOfTeams?: number | null;
  minPlayersPerTeam?: number | null;
  maxPlayersPerTeam?: number | null;
  playerCategories?: string[] | null;
  categoryBasePrices?: Record<string, number> | null;
  features?: Record<string, unknown> | null;
}

export interface ApiPlayer {
  _id: string;
  name?: string | null;
  age?: number | null;
  gender?: string | null;
  photo?: string | null;
  skill?: string | null;
  touranmentId?: string | null;
  teamId?: string | { _id?: string } | null;
  sold?: boolean | null;
  auctionStatus?: boolean | null;
  amtSold?: number | null;
  basePrice?: number | null;
  playerCategory?: string | null;
  auctionSerialNumber?: number | null;
  [key: string]: unknown;
}

export interface ApiTeam {
  _id: string;
  name?: string | null;
  logo?: string | null;
  owner?: { name?: string | null; email?: string | null; mobile?: string | number | null } | null;
  players?: ApiPlayer[];
  totalSpent?: number | null;
  remainingBudget?: number | null;
  maxPlayersPerTeam?: number | null;
}

/** What /api/site-theme/summary returns per tournament. */
export interface TournamentFigures {
  playerCount: number;
  soldCount: number;
  unsoldCount: number;
  totalSpent: number;
  live: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const playerStateOf = (p: Pick<ApiPlayer, "sold" | "auctionStatus">): SitePlayer["state"] =>
  p.sold ? "sold" : p.auctionStatus ? "unsold" : "remaining";

/** True unless the tournament switched the feature off (missing means on, as in the workspace). */
export const featureOn = (t: ApiTournament | null | undefined, key: string) =>
  (t?.features as Record<string, unknown> | undefined)?.[key] !== false;

/** "NK" from "Nagpur Knights", "MUM" from "Mumbai". */
export const shortOf = (name: string) => {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "—";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((w) => w[0]).join("").toUpperCase();
};

const teamIdOf = (p: ApiPlayer): string | undefined => {
  const t = p.teamId;
  if (!t) return undefined;
  return typeof t === "object" ? (t._id ? String(t._id) : undefined) : String(t);
};

const statusOf = (t: ApiTournament, f: TournamentFigures): TournamentStatus => {
  if (f.live) return "live";
  const remaining = Math.max(0, f.playerCount - f.soldCount - f.unsoldCount);
  const auctionPast = t.auctionDate ? Date.now() - new Date(t.auctionDate).getTime() > DAY_MS : false;
  if (f.soldCount > 0 && (remaining === 0 || auctionPast)) return "completed";
  return "upcoming";
};

const ZERO: TournamentFigures = { playerCount: 0, soldCount: 0, unsoldCount: 0, totalSpent: 0, live: false };

export const toSiteTournament = (t: ApiTournament, figures?: TournamentFigures | null): SiteTournament => {
  const f = figures || ZERO;
  const prices = (t.categoryBasePrices && typeof t.categoryBasePrices === "object" ? t.categoryBasePrices : {}) as Record<string, number>;
  const categories = t.playerCategories?.length ? t.playerCategories : Object.keys(prices);
  return {
    _id: String(t._id),
    name: t.name?.trim() || "Untitled tournament",
    auctionDate: t.auctionDate || "",
    createdAt: t.createdAt || "",
    status: statusOf(t, f),
    venue: "",
    city: "",
    hostName: "",
    totalBudget: t.totalBudget || 0,
    noOfTeams: t.noOfTeams || 0,
    minPlayersPerTeam: t.minPlayersPerTeam || 0,
    maxPlayersPerTeam: t.maxPlayersPerTeam || 0,
    playerCategories: categories,
    categoryBasePrices: prices,
    playerCount: f.playerCount,
    soldCount: f.soldCount,
    totalSpent: f.totalSpent,
  };
};

/** Figures for one tournament from its full player list, plus the live flag from the summary. */
export const figuresFromPlayers = (players: ApiPlayer[], live: boolean): TournamentFigures => {
  const out = { ...ZERO, live };
  for (const p of players) {
    out.playerCount += 1;
    if (p.sold) {
      out.soldCount += 1;
      out.totalSpent += p.amtSold || 0;
    } else if (p.auctionStatus) out.unsoldCount += 1;
  }
  return out;
};

export const toSitePlayer = (
  p: ApiPlayer,
  teamNames: Map<string, string>,
  prices: Record<string, number>,
): SitePlayer => {
  const state = playerStateOf(p);
  const teamId = teamIdOf(p);
  const category = p.playerCategory?.trim() || "";
  const basePrice = p.basePrice || (category ? prices[category] : 0) || 0;
  return {
    // Only what a public page may show. Never spread the API row: it carries
    // mobile, email, address and custom registration answers.
    _id: String(p._id),
    name: p.name?.trim() || "Unnamed player",
    gender: p.gender || undefined,
    photo: p.photo || undefined,
    touranmentId: p.touranmentId || undefined,
    sold: Boolean(p.sold),
    auctionStatus: Boolean(p.auctionStatus),
    state,
    skill: p.skill?.trim() || "",
    playerCategory: category,
    basePrice,
    auctionSerialNumber: p.auctionSerialNumber || 0,
    age: p.age && p.age > 0 ? p.age : undefined,
    city: "",
    battingStyle: "",
    bowlingStyle: "",
    form: "",
    ...(state === "sold"
      ? { teamId, teamName: teamId ? teamNames.get(teamId) : undefined, amtSold: p.amtSold || 0 }
      : {}),
  };
};

export const toSiteTeam = (
  team: ApiTeam,
  playersById: Map<string, SitePlayer>,
  tournament: SiteTournament,
  showContacts: boolean,
): SiteTeam => {
  const name = team.name?.trim() || "Unnamed team";
  const squad = (team.players || [])
    .map((p) => playersById.get(String(p._id)))
    .filter((p): p is SitePlayer => Boolean(p))
    .sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0));
  const totalSpent = team.totalSpent ?? squad.reduce((s, p) => s + (p.amtSold || 0), 0);
  return {
    _id: String(team._id),
    name,
    short: shortOf(name),
    logo: team.logo || undefined,
    owner: {
      name: team.owner?.name?.trim() || "",
      email: showContacts ? team.owner?.email?.trim() || "" : "",
      mobile: showContacts && team.owner?.mobile ? String(team.owner.mobile) : "",
    },
    players: squad,
    playersCount: squad.length,
    totalSpent,
    remainingBudget: team.remainingBudget ?? tournament.totalBudget - totalSpent,
    maxPlayersPerTeam: tournament.maxPlayersPerTeam || team.maxPlayersPerTeam || 0,
    topBuy: squad[0] ?? null,
  };
};

const placeholderTeam = (t: SiteTournament): SiteTeam => ({
  _id: "",
  name: "No teams yet",
  short: "—",
  owner: { name: "", email: "", mobile: "" },
  players: [],
  playersCount: 0,
  totalSpent: 0,
  remainingBudget: t.totalBudget,
  maxPlayersPerTeam: t.maxPlayersPerTeam,
  topBuy: null,
});

export const placeholderTournament = (): SiteTournament => toSiteTournament({ _id: "", name: "No tournaments yet" });

/** Everything the API gave for one page, before privacy and shaping. */
export interface RawSiteData {
  /** The tournament list (list page only; otherwise just the one tournament). */
  tournaments: ApiTournament[];
  figures: Record<string, TournamentFigures>;
  /** The tournament the page is about (the featured one on the list page). */
  tournament: ApiTournament | null;
  players: ApiPlayer[];
  teams: ApiTeam[];
  /** The team the team page shows. */
  teamId?: string;
}

export interface Viewer {
  /** The viewer manages the page's tournament (host, grant, or admin). */
  manages: boolean;
}

export const buildSiteData = (raw: RawSiteData, viewer: Viewer): SiteData => {
  const t = raw.tournament;
  const prices = (t?.categoryBasePrices || {}) as Record<string, number>;
  const showAll = viewer.manages || featureOn(t, "showRegisteredPlayers");
  const visibleRaw = showAll ? raw.players : raw.players.filter((p) => p.sold);

  const teamNames = new Map(raw.teams.map((tm) => [String(tm._id), tm.name?.trim() || "Unnamed team"]));
  const players = visibleRaw
    .map((p) => toSitePlayer(p, teamNames, prices))
    .sort((a, b) => (a.auctionSerialNumber || 1e9) - (b.auctionSerialNumber || 1e9) || a.name.localeCompare(b.name));
  const playersById = new Map(players.map((p) => [p._id, p]));
  // Squad members the player list doesn't carry (shouldn't happen) still show.
  for (const tm of raw.teams) {
    for (const p of tm.players || []) {
      if (!playersById.has(String(p._id)) && p.sold) playersById.set(String(p._id), toSitePlayer(p, teamNames, prices));
    }
  }

  const tournament = t
    ? toSiteTournament(t, raw.figures[String(t._id)] || figuresFromPlayers(raw.players, false))
    : placeholderTournament();

  const tournaments = raw.tournaments.length
    ? raw.tournaments.map((x) => (t && String(x._id) === String(t._id) ? tournament : toSiteTournament(x, raw.figures[String(x._id)])))
    : [tournament];

  const teams = raw.teams
    .map((tm) => toSiteTeam(tm, playersById, tournament, viewer.manages))
    .sort((a, b) => a.name.localeCompare(b.name));
  const team = teams.find((tm) => tm._id === raw.teamId) || teams[0] || placeholderTeam(tournament);

  return { tournaments, tournament, players, teams, team };
};

/** The tournament the list page features: live first, then the next auction, then the newest. */
export const pickFeatured = (list: ApiTournament[], figures: Record<string, TournamentFigures>): ApiTournament | null => {
  if (!list.length) return null;
  const live = list.find((t) => figures[String(t._id)]?.live);
  if (live) return live;
  const now = Date.now();
  const upcoming = list
    .filter((t) => t.auctionDate && new Date(t.auctionDate).getTime() >= now - DAY_MS)
    .sort((a, b) => new Date(a.auctionDate!).getTime() - new Date(b.auctionDate!).getTime());
  return upcoming[0] || list[0];
};
