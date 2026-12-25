import pushkarPhoto from "@/assets/demo-player-pushkar.jpg";
import type { PlayerState, SiteData, SitePlayer, SiteTeam, SiteTournament } from "../contract";

/**
 * Made-up data for reviewing site themes: six tournaments, and for the
 * featured one eight teams and forty players part-way through its auction.
 * Every name and number is invented. Every player uses the photo the public
 * /demo page already bundles, except two left without one so the initials
 * fallback shows; one has a deliberately long name.
 */

const CATEGORIES = ["Icon", "A", "B", "C"];
const BASE: Record<string, number> = { Icon: 1000, A: 500, B: 300, C: 200 };
const BUDGET = 10000;
const SQUAD_MAX = 15;

const TEAMS: { name: string; short: string; owner: string }[] = [
  { name: "Mumbai Mavericks", short: "MM", owner: "Rahul Mehta" },
  { name: "Pune Panthers", short: "PP", owner: "Sneha Kulkarni" },
  { name: "Nagpur Knights", short: "NK", owner: "Amit Deshpande" },
  { name: "Delhi Dynamos", short: "DD", owner: "Karan Malhotra" },
  { name: "Chennai Chargers", short: "CC", owner: "Priya Raman" },
  { name: "Kolkata Kings", short: "KK", owner: "Sourav Banerjee" },
  { name: "Jaipur Jaguars", short: "JJ", owner: "Vikram Rathore" },
  { name: "Hyderabad Hawks", short: "HH", owner: "Farhan Ali" },
];

// name, skill, category, age, city, state, team index (sold only), price (sold only)
type Row = [string, string, string, number, string, PlayerState, number?, number?];
const ROWS: Row[] = [
  ["Rohan Deshmukh", "All-rounder", "Icon", 27, "Nagpur", "sold", 2, 2400],
  ["Aarav Kulkarni", "Batsman", "A", 23, "Pune", "sold", 2, 700],
  ["Siddharth Rao", "Fast bowler", "A", 25, "Mumbai", "sold", 0, 1150],
  ["Kabir Shaikh", "Wicket-keeper", "B", 21, "Nashik", "unsold"],
  ["Vihaan Joshi", "Spin bowler", "B", 30, "Aurangabad", "sold", 1, 450],
  ["Arjun Venkataraman-Iyer", "Batsman", "Icon", 29, "Chennai", "sold", 4, 3100],
  ["Dev Patil", "All-rounder", "C", 19, "Kolhapur", "remaining"],
  ["Ishaan Bhosale", "Batsman", "A", 24, "Pune", "sold", 1, 900],
  ["Yash Thakur", "Fast bowler", "B", 26, "Amravati", "sold", 3, 600],
  ["Neel Chavan", "Wicket-keeper", "A", 28, "Mumbai", "sold", 0, 800],
  ["Om Gaikwad", "Spin bowler", "C", 22, "Satara", "unsold"],
  ["Parth Sawant", "All-rounder", "B", 25, "Thane", "sold", 5, 550],
  ["Reyansh Jadhav", "Batsman", "C", 20, "Solapur", "remaining"],
  ["Tanay Mane", "Fast bowler", "A", 27, "Nagpur", "sold", 2, 1000],
  ["Aditya Pawar", "Batsman", "Icon", 31, "Mumbai", "sold", 3, 2700],
  ["Krish Naidu", "All-rounder", "A", 26, "Hyderabad", "sold", 7, 1300],
  ["Varun Iyer", "Spin bowler", "B", 29, "Chennai", "sold", 4, 400],
  ["Harsh Shinde", "Batsman", "B", 23, "Pune", "remaining"],
  ["Pranav Kadam", "Wicket-keeper", "C", 21, "Nagpur", "sold", 2, 250],
  ["Sahil Khan", "Fast bowler", "A", 24, "Jaipur", "sold", 6, 950],
  ["Ayaan Qureshi", "All-rounder", "Icon", 28, "Hyderabad", "sold", 7, 2200],
  ["Rudra Mishra", "Batsman", "B", 22, "Kolkata", "sold", 5, 650],
  ["Kunal Bose", "Spin bowler", "A", 30, "Kolkata", "sold", 5, 750],
  ["Manav Shetty", "Fast bowler", "C", 20, "Mangalore", "unsold"],
  ["Atharva Lokhande", "All-rounder", "B", 24, "Nashik", "remaining"],
  ["Shaurya Rathod", "Batsman", "Icon", 26, "Jaipur", "sold", 6, 1900],
  ["Aniket More", "Wicket-keeper", "B", 27, "Thane", "sold", 1, 500],
  ["Gaurav Sinha", "Fast bowler", "B", 25, "Delhi", "sold", 3, 700],
  ["Nikhil Verma", "Batsman", "A", 29, "Delhi", "sold", 3, 850],
  ["Rishi Menon", "Spin bowler", "C", 23, "Kochi", "remaining"],
  ["Abhay Pande", "All-rounder", "A", 26, "Nagpur", "unsold"],
  ["Laksh Agarwal", "Batsman", "C", 19, "Jaipur", "sold", 6, 300],
  ["Vedant Joshi", "Fast bowler", "Icon", 27, "Pune", "sold", 1, 2000],
  ["Darsh Mehta", "Wicket-keeper", "A", 25, "Mumbai", "remaining"],
  ["Hrithik Salunkhe", "Spin bowler", "B", 22, "Sangli", "sold", 0, 350],
  ["Chirag Desai", "Batsman", "B", 28, "Surat", "remaining"],
  ["Mihir Gokhale", "All-rounder", "C", 21, "Pune", "unsold"],
  ["Soham Wagh", "Fast bowler", "C", 20, "Nashik", "remaining"],
  ["Tejas Phadke", "Batsman", "A", 30, "Nagpur", "remaining"],
  ["Advait Kale", "Spin bowler", "Icon", 32, "Mumbai", "remaining"],
];

const NO_PHOTO = new Set(["Kabir Shaikh", "Om Gaikwad"]);
const BATTING = ["Right-hand bat", "Left-hand bat"];
const BOWLING: Record<string, string> = {
  "Fast bowler": "Right-arm fast",
  "Spin bowler": "Right-arm off-break",
  "All-rounder": "Right-arm medium",
  Batsman: "Right-arm off-break (part-time)",
  "Wicket-keeper": "Does not bowl",
};
const FORM: Record<string, (i: number) => string> = {
  Batsman: (i) => `${312 + i * 17} runs · SR ${128 + (i % 9) * 4}`,
  "Wicket-keeper": (i) => `${188 + i * 11} runs · ${9 + (i % 7)} dismissals`,
  "All-rounder": (i) => `${201 + i * 9} runs · ${8 + (i % 6)} wkts`,
  "Fast bowler": (i) => `${11 + (i % 8)} wkts · Econ ${(6.4 + (i % 5) * 0.3).toFixed(1)}`,
  "Spin bowler": (i) => `${9 + (i % 7)} wkts · Econ ${(5.9 + (i % 4) * 0.3).toFixed(1)}`,
};

const players: SitePlayer[] = ROWS.map(([name, skill, cat, age, city, state, team, price], i) => {
  const t = state === "sold" && team !== undefined ? TEAMS[team] : null;
  return {
    _id: `site-p${i + 1}`,
    name,
    skill,
    playerCategory: cat,
    basePrice: BASE[cat],
    auctionSerialNumber: i + 1,
    age,
    city,
    state,
    sold: state === "sold",
    auctionStatus: state !== "remaining",
    photo: NO_PHOTO.has(name) ? undefined : pushkarPhoto,
    battingStyle: BATTING[i % 3 === 2 ? 1 : 0],
    bowlingStyle: BOWLING[skill],
    form: FORM[skill](i),
    ...(t ? { teamId: `site-team-${team! + 1}`, teamName: t.name, amtSold: price } : {}),
  };
});

const teams: SiteTeam[] = TEAMS.map((t, i) => {
  const squad = players.filter((p) => p.teamId === `site-team-${i + 1}`).sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0));
  const spent = squad.reduce((s, p) => s + (p.amtSold ?? 0), 0);
  const slug = t.name.toLowerCase().split(" ")[0];
  return {
    _id: `site-team-${i + 1}`,
    name: t.name,
    short: t.short,
    owner: { name: t.owner, email: `${slug}.owner@example.com`, mobile: `98${String(23456781 + i * 1111111).slice(0, 8)}` },
    players: squad,
    playersCount: squad.length,
    totalSpent: spent,
    remainingBudget: BUDGET - spent,
    maxPlayersPerTeam: SQUAD_MAX,
    topBuy: squad[0] ?? null,
  };
});

const soldCount = players.filter((p) => p.state === "sold").length;
const totalSpent = teams.reduce((s, t) => s + t.totalSpent, 0);

const featured: SiteTournament = {
  _id: "site-t1",
  name: "Maharashtra Premier League 2026",
  auctionDate: "2027-01-18T10:30:00+05:30",
  createdAt: "2026-11-02T09:00:00+05:30",
  status: "live",
  venue: "Hotel Centre Point, Ramdaspeth",
  city: "Nagpur",
  hostName: "MPL Organising Committee",
  totalBudget: BUDGET,
  noOfTeams: TEAMS.length,
  minPlayersPerTeam: 11,
  maxPlayersPerTeam: SQUAD_MAX,
  playerCategories: CATEGORIES,
  categoryBasePrices: BASE,
  playerCount: players.length,
  soldCount,
  totalSpent,
};

const others: SiteTournament[] = [
  { _id: "site-t2", name: "Pune Corporate Cup", auctionDate: "2027-02-06T18:00:00+05:30", createdAt: "2026-12-01T09:00:00+05:30", status: "upcoming", venue: "Balewadi Club House", city: "Pune", hostName: "Pune Corporate Sports", totalBudget: 8000, noOfTeams: 6, minPlayersPerTeam: 11, maxPlayersPerTeam: 14, playerCategories: ["A", "B", "C"], categoryBasePrices: { A: 400, B: 250, C: 150 }, playerCount: 96, soldCount: 0, totalSpent: 0 },
  { _id: "site-t3", name: "Nagpur Night T20", auctionDate: "2026-12-14T19:00:00+05:30", createdAt: "2026-10-20T09:00:00+05:30", status: "completed", venue: "VCA Civil Lines", city: "Nagpur", hostName: "Night Cricket Nagpur", totalBudget: 12000, noOfTeams: 10, minPlayersPerTeam: 12, maxPlayersPerTeam: 16, playerCategories: ["Icon", "A", "B", "C"], categoryBasePrices: { Icon: 1200, A: 600, B: 350, C: 200 }, playerCount: 158, soldCount: 141, totalSpent: 103400 },
  { _id: "site-t4", name: "Vidarbha Champions Trophy", auctionDate: "2027-03-01T11:00:00+05:30", createdAt: "2026-12-10T09:00:00+05:30", status: "upcoming", venue: "Amravati Sports Complex", city: "Amravati", hostName: "Vidarbha Cricket Forum", totalBudget: 6000, noOfTeams: 8, minPlayersPerTeam: 11, maxPlayersPerTeam: 13, playerCategories: ["A", "B"], categoryBasePrices: { A: 300, B: 150 }, playerCount: 74, soldCount: 0, totalSpent: 0 },
  { _id: "site-t5", name: "Konkan Coastal League", auctionDate: "2026-11-23T16:00:00+05:30", createdAt: "2026-09-30T09:00:00+05:30", status: "completed", venue: "Ratnagiri Gymkhana", city: "Ratnagiri", hostName: "Konkan Sports Trust", totalBudget: 9000, noOfTeams: 6, minPlayersPerTeam: 11, maxPlayersPerTeam: 15, playerCategories: ["Icon", "A", "B"], categoryBasePrices: { Icon: 900, A: 450, B: 250 }, playerCount: 88, soldCount: 84, totalSpent: 51200 },
  { _id: "site-t6", name: "Marathwada Super Sixes", auctionDate: "2027-02-20T17:30:00+05:30", createdAt: "2026-12-18T09:00:00+05:30", status: "upcoming", venue: "Garware Stadium Hall", city: "Aurangabad", hostName: "Marathwada Cricket Club", totalBudget: 5000, noOfTeams: 4, minPlayersPerTeam: 8, maxPlayersPerTeam: 10, playerCategories: ["A", "B", "C"], categoryBasePrices: { A: 300, B: 200, C: 100 }, playerCount: 42, soldCount: 0, totalSpent: 0 },
];

export const SITE_DEMO: SiteData = {
  tournaments: [featured, ...others],
  tournament: featured,
  players,
  teams,
  team: teams[2],
};
