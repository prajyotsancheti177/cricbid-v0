import { useMemo } from "react";
import type { Player, Team } from "@/types/auction";
import type { Moment, StageHelpers, StageModel, StageSettings } from "../../../auction-themes/contract";
import { initials, isMasked, playerPhoto, safeUrl, teamColor } from "../../lib";
import type { OEvent, OPlayer, OTeam, OverlayData } from "../../types";
import { useMoment } from "../common";

/**
 * Adapter from the builder's overlay data to the theme contract, so the Card
 * theme's real components (written against StageModel / StageHelpers) can be
 * dropped into builder widgets unchanged.
 */

export const toPlayer = (p: OPlayer): Player => ({
  _id: p.id,
  id: p.id,
  name: p.name,
  photo: p.photo || undefined,
  gender: p.gender || undefined,
  skill: p.skill || undefined,
  playerCategory: p.playerCategory || undefined,
  basePrice: p.basePrice || 0,
  amtSold: p.amtSold || 0,
  auctionSerialNumber: p.serial ?? undefined,
  teamId: p.teamId || undefined,
  teamName: p.teamName || undefined,
});

export const toTeam = (t: OTeam): Team => ({
  _id: t.id,
  id: t.id,
  name: t.name,
  logo: t.logo || undefined,
  remainingBudget: t.remainingBudget,
  totalSpent: t.totalSpent,
  playersCount: t.playersCount,
  maxPlayersPerTeam: t.maxPlayers ?? undefined,
});

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A drawn initials badge in the team's colour: no third-party avatar service on stream. */
const initialsLogo = (name: string, colour: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colour}"/><stop offset="1" stop-color="#14061f"/></linearGradient></defs><rect width="100" height="100" rx="50" fill="url(#g)"/><text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="40" fill="#fff">${xml(initials(name))}</text></svg>`,
  )}`;

const formatPts = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

/** Helpers for the card components, from overlay data. */
export const useCardHelpers = (data: OverlayData): StageHelpers =>
  useMemo(() => {
    const byKey = new Map<string, OTeam>();
    for (const t of data.teams) {
      byKey.set(t.id, t);
      byKey.set(t.name, t);
    }
    const colourOf = (team: { name?: string; _id?: string } | null) => {
      if (!team) return "#a78bfa";
      const t = (team._id && byKey.get(team._id)) || (team.name && byKey.get(team.name));
      return t?.color || teamColor(team.name || team._id || "");
    };
    const fullPurse = Math.max(1, ...data.teams.map((t) => t.remainingBudget + t.totalSpent));
    const { bid, leadingTeamId, nextIncrement, player } = data.live;
    const nextBid = leadingTeamId ? bid + nextIncrement : Math.max(bid, player?.basePrice || 0);
    return {
      teamColour: colourOf,
      masked: (p: Player) => isMasked({ id: String(p._id || p.name), name: p.name, gender: p.gender }, data.maskFemale),
      photoUrl: (p: Player) => playerPhoto({ id: String(p._id || p.name), name: p.name, photo: p.photo }),
      teamLogo: (t: Team) => safeUrl(t.logo) || initialsLogo(t.name, colourOf(t)),
      teamStatus: (t: Team) => {
        const remaining = t.remainingBudget ?? 0;
        const max = t.maxPlayersPerTeam ?? 0;
        const slotsLeft = max - (t.playersCount ?? 0);
        return {
          nextBid,
          leading: !!leadingTeamId && String(t._id) === leadingTeamId,
          squadFull: max > 0 && slotsLeft <= 0,
          overPurse: remaining < nextBid,
          overMaxBid: false,
          slotsLeft: Math.max(0, slotsLeft),
          purseShare: Math.max(0, Math.min(1, remaining / fullPurse)),
        };
      },
      formatPts,
    };
  }, [data.teams, data.live, data.maskFemale]);

const toMoment = (e: OEvent): Moment =>
  e.kind === "sold"
    ? { key: e.at, kind: "sold", player: toPlayer(e.player), team: e.team ? toTeam(e.team) : null, amount: e.amount || 0, record: !!e.record }
    : { key: e.at, kind: "unsold", player: toPlayer(e.player) };

/** The stage model for the card components. A SOLD / UNSOLD result shows for `holdSeconds`. */
export const useCardModel = (data: OverlayData, holdSeconds: number): StageModel => {
  const showing = useMoment(data.event, holdSeconds);
  return useMemo(() => {
    const live = data.live;
    const player = live.player ? toPlayer(live.player) : null;
    const teams = data.teams.map(toTeam);
    const leadingTeam = teams.find((t) => t._id === live.leadingTeamId) || null;
    const nameOf = new Map(data.teams.map((t) => [t.id, t.name]));
    // Highest bid first is newest first: bids only ever go up within a lot.
    const feed = Object.entries(live.teamBids || {})
      .filter(([, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([teamId, amount]) => ({ key: amount, teamId, teamName: nameOf.get(teamId) || "", amount }));
    return {
      tournamentName: data.tournament?.name || "",
      player,
      playerKey: player ? String(player._id) : null,
      serial: live.player?.serial ?? null,
      lot: live.playerNumber || 0,
      currentBid: live.bid || 0,
      openingBid: live.player?.basePrice || 0,
      bidIncrement: live.nextIncrement || 100,
      leadingTeam,
      teams,
      feed,
      pulse: live.lastBidAt ? { key: live.lastBidAt, direction: "up" } : null,
      moment: showing && data.event ? toMoment(data.event) : null,
      holdMs: holdSeconds * 1000,
      category: null,
      viewerCount: live.viewers > 0 ? live.viewers : null,
      countdown: null,
      cricHeroes: null,
      notice: null,
    };
  }, [data, showing, holdSeconds]);
};

export const cardSettings = (o: { shake?: boolean; feed?: boolean } = {}): StageSettings => ({
  motionOn: !(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  confetti: false,
  screenShake: o.shake ?? true,
  recordSaleCelebration: true,
  teamColours: true,
  bidFeed: o.feed ?? true,
});
