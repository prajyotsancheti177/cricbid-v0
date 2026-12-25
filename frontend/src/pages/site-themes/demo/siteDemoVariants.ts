import type { SiteData, SitePlayer, SiteTeam, SiteTournament } from "../contract";
import { SITE_DEMO } from "./siteDemo";

/**
 * Stress versions of the demo data, for checking a theme against what real
 * tournaments look like (/site-themes/<id>/<page>?data=sparse|big).
 *
 *   sparse  what the real API gives: no venue or city, no player city or
 *           batting/bowling style or form, some players without age, skill or
 *           category, owners without contact details (and two without a name),
 *           one tournament without an auction date, one team with no players.
 *   big     a large event: 16 teams, 300 players, a long tournament name.
 */

const sparsePlayer = (p: SitePlayer, i: number): SitePlayer => ({
  ...p,
  city: "",
  battingStyle: "",
  bowlingStyle: "",
  form: "",
  age: i % 3 === 0 ? undefined : p.age,
  skill: i % 7 === 3 ? "" : p.skill,
  playerCategory: i % 11 === 5 ? "" : p.playerCategory,
});

const sparseTournament = (t: SiteTournament, i: number): SiteTournament => ({
  ...t,
  venue: "",
  city: "",
  hostName: "",
  auctionDate: i === 3 ? "" : t.auctionDate,
});

const makeSparse = (): SiteData => {
  const players = SITE_DEMO.players.map(sparsePlayer);
  const byId = new Map(players.map((p) => [p._id, p]));
  const teams: SiteTeam[] = SITE_DEMO.teams.map((t, i) => {
    const squad = i === 7 ? [] : t.players.map((p) => byId.get(p._id)!);
    const spent = squad.reduce((s, p) => s + (p.amtSold ?? 0), 0);
    return {
      ...t,
      owner: { name: i === 1 || i === 5 ? "" : t.owner.name, email: "", mobile: "" },
      players: squad,
      playersCount: squad.length,
      totalSpent: spent,
      remainingBudget: t.totalSpent + t.remainingBudget - spent,
      topBuy: squad[0] ?? null,
    };
  });
  // The empty team's former players are unsold here, so totals still add up.
  const emptied = new Set(SITE_DEMO.teams[7].players.map((p) => p._id));
  const fixed = players.map((p) =>
    emptied.has(p._id) ? { ...p, state: "unsold" as const, sold: false, teamId: undefined, teamName: undefined, amtSold: undefined } : p,
  );
  const fixedById = new Map(fixed.map((p) => [p._id, p]));
  const teams2 = teams.map((t) => ({ ...t, players: t.players.map((p) => fixedById.get(p._id)!), topBuy: t.topBuy ? fixedById.get(t.topBuy._id)! : null }));
  const tournaments = SITE_DEMO.tournaments.map(sparseTournament);
  const sold = fixed.filter((p) => p.state === "sold");
  const tournament = { ...tournaments[0], soldCount: sold.length, totalSpent: sold.reduce((s, p) => s + (p.amtSold ?? 0), 0) };
  tournaments[0] = tournament;
  return { tournaments, tournament, players: fixed, teams: teams2, team: teams2[2] };
};

const FIRST = ["Aarav", "Vihaan", "Reyansh", "Ayaan", "Krish", "Ishaan", "Shaurya", "Atharva", "Advik", "Kabir", "Rudra", "Arjun", "Sai", "Omkar", "Tejas", "Yash", "Pranav", "Soham", "Harsh", "Nikhil"];
const LAST = ["Patil", "Deshmukh", "Kulkarni", "Joshi", "Pawar", "Jadhav", "Shinde", "More", "Gaikwad", "Chavan", "Kale", "Bhosale", "Naik", "Rao", "Iyer", "Menon", "Khan", "Shaikh", "Verma", "Venkataraman-Iyer"];
const SKILLS = ["Batsman", "Fast bowler", "Spin bowler", "All-rounder", "Wicket-keeper"];
const TEAM_NAMES = ["Mumbai Mavericks", "Pune Panthers", "Nagpur Knights", "Delhi Dynamos", "Chennai Chargers", "Kolkata Kings", "Jaipur Jaguars", "Hyderabad Hawks", "Lucknow Lions", "Indore Indians", "Surat Strikers", "Nashik Nawabs", "Goa Gladiators", "Bhopal Bulls", "Ranchi Rhinos", "Kolhapur Royal Challengers Club"];

const makeBig = (): SiteData => {
  const photo = SITE_DEMO.players[0].photo;
  const cats = ["Icon", "A", "B", "C"];
  const base: Record<string, number> = { Icon: 1000, A: 500, B: 300, C: 200 };
  const players: SitePlayer[] = Array.from({ length: 300 }, (_, i) => {
    const cat = cats[i % 4];
    const state = i < 190 ? "sold" : i < 230 ? "unsold" : "remaining";
    const team = i % 16;
    const price = base[cat] + ((i * 37) % 9) * 100;
    return {
      _id: `big-p${i + 1}`,
      name: `${FIRST[i % 20]} ${LAST[(i * 7) % 20]}`,
      skill: SKILLS[i % 5],
      playerCategory: cat,
      basePrice: base[cat],
      auctionSerialNumber: i + 1,
      age: 18 + (i % 17),
      city: "",
      battingStyle: "",
      bowlingStyle: "",
      form: "",
      state,
      sold: state === "sold",
      auctionStatus: state !== "remaining",
      photo: i % 9 === 4 ? undefined : photo,
      ...(state === "sold" ? { teamId: `big-team-${team + 1}`, teamName: TEAM_NAMES[team], amtSold: price } : {}),
    } as SitePlayer;
  });
  const teams: SiteTeam[] = TEAM_NAMES.map((name, i) => {
    const squad = players.filter((p) => p.teamId === `big-team-${i + 1}`).sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0));
    const spent = squad.reduce((s, p) => s + (p.amtSold ?? 0), 0);
    return {
      _id: `big-team-${i + 1}`,
      name,
      short: name.split(" ").map((w) => w[0]).join("").slice(0, 3).toUpperCase(),
      owner: { name: `Owner ${i + 1}`, email: "", mobile: "" },
      players: squad,
      playersCount: squad.length,
      totalSpent: spent,
      remainingBudget: 15000 - spent,
      maxPlayersPerTeam: 18,
      topBuy: squad[0] ?? null,
    };
  });
  const sold = players.filter((p) => p.state === "sold");
  const tournament: SiteTournament = {
    ...SITE_DEMO.tournament,
    _id: "big-t1",
    name: "Shree Ganesh Mandal Inter-Society Premier Cricket League Season 4 — 2026",
    venue: "",
    city: "",
    noOfTeams: 16,
    totalBudget: 15000,
    maxPlayersPerTeam: 18,
    playerCount: players.length,
    soldCount: sold.length,
    totalSpent: sold.reduce((s, p) => s + (p.amtSold ?? 0), 0),
  };
  const others = SITE_DEMO.tournaments.slice(1).flatMap((t, k) => [t, { ...t, _id: `${t._id}-b${k}`, name: `${t.name} (Women's)`, venue: "", city: "" }]);
  return { tournaments: [tournament, ...others], tournament, players, teams, team: teams[15] };
};

export const SITE_DEMO_SPARSE: SiteData = makeSparse();
export const SITE_DEMO_BIG: SiteData = makeBig();
