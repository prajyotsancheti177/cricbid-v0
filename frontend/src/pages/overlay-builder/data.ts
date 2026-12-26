import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import apiConfig from "@/config/apiConfig";
import { useMaskingEligible } from "@/lib/privacyUtils";
import type { Player, Team } from "@/types/auction";
import pushkarPhoto from "@/assets/demo-player-pushkar.jpg";
import { teamColor } from "./lib";
import type { Layout, OEvent, OPlayer, OTeam, OverlayData } from "./types";

/* ── Demo data: what the builder shows when no auction is running ───────── */

const DEMO_TEAMS = [
  "Mumbai Mavericks", "Pune Panthers", "Nagpur Knights", "Delhi Dynamos",
  "Chennai Chargers", "Kolkata Kings", "Jaipur Jaguars", "Hyderabad Hawks",
];
const DEMO_PLAYERS: [string, string, string, number][] = [
  ["Rohan Deshmukh", "All-rounder", "Icon", 1000],
  ["Aarav Kulkarni", "Batsman", "A", 500],
  ["Siddharth Rao", "Fast bowler", "A", 500],
  ["Kabir Shaikh", "Wicket-keeper", "B", 300],
  ["Vihaan Joshi", "Spin bowler", "B", 300],
  ["Arjun Iyer", "Batsman", "Icon", 1000],
  ["Dev Patil", "All-rounder", "C", 200],
  ["Ishaan Mehta", "Fast bowler", "B", 300],
  ["Kunal Bhosale", "Batsman", "C", 200],
  ["Yash Thakur", "All-rounder", "A", 500],
];

const demoPlayer = (i: number): OPlayer => {
  const [name, skill, cat, base] = DEMO_PLAYERS[i % DEMO_PLAYERS.length];
  return { id: `demo-p${i}`, name, skill, playerCategory: cat, basePrice: base, photo: pushkarPhoto, serial: 14 + i };
};

export const makeDemoData = (tournamentName = "Premier Cricket League"): OverlayData => {
  const prices = [2200, 1800, 1500, 1200, 950, 800, 700, 600, 450, 400];
  const sales = prices.map((amt, i) => {
    const team = DEMO_TEAMS[i % DEMO_TEAMS.length];
    return { ...demoPlayer(i + 1), amtSold: amt, teamId: `demo-t${i % DEMO_TEAMS.length}`, teamName: team };
  });
  const teams: OTeam[] = DEMO_TEAMS.map((name, i) => {
    const squad = sales.filter((s) => s.teamId === `demo-t${i}`);
    const spent = [3200, 4100, 2600, 5300, 1900, 4700, 3600, 2200][i];
    return {
      id: `demo-t${i}`, name, logo: null, color: teamColor(name),
      totalSpent: spent, remainingBudget: 10000 - spent,
      playersCount: [6, 7, 5, 8, 4, 7, 6, 5][i], maxPlayers: 15, squad,
    };
  });
  return {
    tournament: { id: "demo", name: tournamentName },
    connected: true,
    live: {
      isActive: true,
      player: demoPlayer(0),
      bid: 1400,
      leadingTeamId: "demo-t1",
      teamBids: { "demo-t1": 1400, "demo-t3": 1300, "demo-t0": 1200, "demo-t5": 1000 },
      nextIncrement: 100,
      viewers: 1284,
      playerNumber: 14,
      lastBidAt: Date.now(),
    },
    teams,
    stats: { total: 160, sold: 48, unsold: 9, remaining: 103, spent: 27600 },
    topBuys: [...sales].sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0)),
    recentSales: sales.slice().reverse(),
    event: null,
    maskFemale: false,
    demo: true,
  };
};

/** The builder's "Simulate" buttons: move the demo auction one step. */
export const demoStep = (d: OverlayData, step: "bid" | "sold" | "record" | "unsold" | "next"): OverlayData => {
  const live = d.live;
  if (step === "bid") {
    const order = d.teams.map((t) => t.id);
    const at = order.indexOf(live.leadingTeamId || "");
    const next = order[(at + 1 + Math.floor(Math.random() * 3)) % order.length];
    const bid = (live.bid || live.player?.basePrice || 0) + (live.bid ? live.nextIncrement : 0);
    return { ...d, event: null, live: { ...live, bid, leadingTeamId: next, teamBids: { ...live.teamBids, [next]: bid }, lastBidAt: Date.now() } };
  }
  if ((step === "sold" || step === "record") && live.player) {
    const team = d.teams.find((t) => t.id === live.leadingTeamId) || d.teams[0];
    const amount = step === "record" ? Math.max(live.bid, (d.topBuys[0]?.amtSold || 0) + 300) : live.bid || live.player.basePrice || 0;
    const sale = { ...live.player, amtSold: amount, teamId: team.id, teamName: team.name };
    const ev: OEvent = { kind: "sold", player: sale, team, amount, record: step === "record", at: Date.now() };
    return {
      ...d,
      event: ev,
      recentSales: [sale, ...d.recentSales].slice(0, 10),
      topBuys: [...d.topBuys, sale].sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0)).slice(0, 10),
      stats: { ...d.stats, sold: d.stats.sold + 1, remaining: Math.max(0, d.stats.remaining - 1), spent: d.stats.spent + amount },
      teams: d.teams.map((t) => t.id === team.id
        ? { ...t, totalSpent: t.totalSpent + amount, remainingBudget: t.remainingBudget - amount, playersCount: t.playersCount + 1, squad: [sale, ...t.squad] }
        : t),
    };
  }
  if (step === "unsold" && live.player) {
    return { ...d, event: { kind: "unsold", player: live.player, at: Date.now() }, stats: { ...d.stats, unsold: d.stats.unsold + 1, remaining: Math.max(0, d.stats.remaining - 1) } };
  }
  if (step === "next") {
    const n = live.playerNumber + 1;
    return { ...d, event: null, live: { ...live, player: demoPlayer(n - 14), bid: 0, leadingTeamId: null, teamBids: {}, playerNumber: n, lastBidAt: 0 } };
  }
  return d;
};

/* ── Live data: the feed endpoint plus the /auction socket ──────────────── */

interface FeedResponse {
  layout: Layout;
  tournament: { id: string; name: string; createdAt?: string };
  stats: OverlayData["stats"];
  topBuys: OPlayer[];
  recentSales: OPlayer[];
  teams: Omit<OTeam, "color">[];
}

interface SocketState {
  isActive: boolean;
  currentPlayer: (Player & { _id?: string }) | null;
  currentBid: number;
  leadingTeam: string | null;
  teamBids: Record<string, number>;
  teams: Team[];
  playerNumber: number;
  bidPrice: number;
  viewerCount: number;
}

const toPlayer = (p: Player | null | undefined, serial?: number): OPlayer | null =>
  p ? {
    id: String(p._id || p.id || p.name),
    name: p.name,
    photo: p.photo || null,
    gender: p.gender || null,
    skill: p.skill || null,
    playerCategory: p.playerCategory || null,
    basePrice: p.basePrice || 0,
    amtSold: p.amtSold || 0,
    teamId: p.teamId || null,
    teamName: p.teamName || null,
    serial: p.auctionSerialNumber ?? serial ?? null,
  } : null;

export const fetchFeed = async (key: string): Promise<FeedResponse> => {
  const res = await fetch(`${apiConfig.baseUrl}/api/overlay-layout/feed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw Object.assign(new Error(body?.message || "Overlay not found"), { status: res.status });
  return body.data as FeedResponse;
};

/**
 * Everything a custom overlay shows, kept live.
 *
 * The feed (by the layout's public key) brings the layout, team logos, squads
 * and sale lists; the /auction socket brings the bid as it happens. Sales and
 * the "layout saved" push refetch the feed; it is also polled, so an overlay
 * whose socket can't join the room (a private tournament) still catches up.
 */
export const useLiveOverlay = (key: string | undefined, opts: { pollMs?: number } = {}) => {
  const pollMs = opts.pollMs ?? 15000;
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sock, setSock] = useState<SocketState | null>(null);
  const [connected, setConnected] = useState(false);
  const [event, setEvent] = useState<OEvent | null>(null);
  const [lastBidAt, setLastBidAt] = useState(0);
  const tournamentId = feed?.tournament.id;
  const maskFemale = useMaskingEligible(tournamentId);
  const feedRef = useRef(feed);
  feedRef.current = feed;

  const refresh = useCallback(async () => {
    if (!key) return;
    try {
      const f = await fetchFeed(key);
      setFeed(f);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [key]);

  useEffect(() => {
    refresh();
    const t = window.setInterval(refresh, pollMs);
    return () => window.clearInterval(t);
  }, [refresh, pollMs]);

  useEffect(() => {
    if (!tournamentId || !key) return;
    const socket: Socket = io(`${apiConfig.baseUrl}/auction`, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });
    const join = () => socket.emit("auction:join", { tournamentId });
    socket.on("connect", () => { setConnected(true); join(); });
    socket.on("disconnect", () => setConnected(false));
    socket.on("auction:state", (s: SocketState) => setSock(s));
    socket.on("auction:viewerCount", (n: number) => setSock((s) => (s ? { ...s, viewerCount: n } : s)));
    socket.on("auction:bidPlaced", () => setLastBidAt(Date.now()));
    socket.on("auction:playerSelected", () => setEvent(null));
    socket.on("auction:ended", () => setSock(null));
    socket.on("auction:sold", (d: { player: Player; team: Team; amount: number }) => {
      const top = feedRef.current?.topBuys?.[0]?.amtSold || 0;
      const team = d.team ? { id: String(d.team._id || d.team.id), name: d.team.name, logo: d.team.logo || null } : null;
      setEvent({
        kind: "sold",
        player: toPlayer(d.player)!,
        team: team ? { ...team, color: teamColor(team.name || team.id), remainingBudget: 0, totalSpent: 0, playersCount: 0, squad: [] } : null,
        amount: d.amount,
        record: d.amount > top && top > 0,
        at: Date.now(),
      });
      window.setTimeout(refresh, 1200);
    });
    socket.on("auction:unsold", (d: { player: Player }) => {
      setEvent({ kind: "unsold", player: toPlayer(d.player)!, at: Date.now() });
      window.setTimeout(refresh, 1200);
    });
    socket.on("overlay:custom_layout", (m: { publicKey?: string }) => {
      if (m?.publicKey === key) refresh();
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [tournamentId, key, refresh]);

  const data = useMemo<OverlayData | null>(() => {
    if (!feed) return null;
    const liveTeams = new Map((sock?.teams || []).map((t) => [String(t._id || t.id), t]));
    const teams: OTeam[] = feed.teams.map((t) => {
      const lt = liveTeams.get(t.id);
      return {
        ...t,
        color: teamColor(t.name || t.id),
        remainingBudget: lt?.remainingBudget ?? t.remainingBudget,
        totalSpent: lt?.totalSpent ?? t.totalSpent,
        playersCount: lt?.playersCount ?? t.playersCount,
        maxPlayers: lt?.maxPlayersPerTeam ?? null,
      };
    });
    const player = toPlayer(sock?.currentPlayer, sock?.playerNumber);
    const bid = sock?.currentBid || 0;
    const ev = event && event.team ? { ...event, team: teams.find((t) => t.id === event.team!.id) || event.team } : event;
    return {
      tournament: { id: feed.tournament.id, name: feed.tournament.name || "" },
      connected,
      live: {
        isActive: !!sock?.isActive,
        player,
        bid,
        leadingTeamId: sock?.leadingTeam || null,
        teamBids: sock?.teamBids || {},
        nextIncrement: bid ? sock?.bidPrice || 0 : 0,
        viewers: sock?.viewerCount || 0,
        playerNumber: sock?.playerNumber || 0,
        lastBidAt,
      },
      teams,
      stats: feed.stats,
      topBuys: feed.topBuys,
      recentSales: feed.recentSales,
      event: ev,
      maskFemale,
      demo: false,
    };
  }, [feed, sock, connected, event, lastBidAt, maskFemale]);

  return { layout: feed?.layout || null, data, error, refresh };
};
