import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { Player, Team } from "@/types/auction";
import { broadcastSounds } from "./broadcastSounds";

/**
 * The Broadcast room's "director": turns raw socket events into the moments
 * the screen plays — a bid landing, a bid taken back, a new player, SOLD,
 * UNSOLD, the room closing — and decides how long each stays up.
 *
 * Why a layer at all: `auction:state` says what is true now, not what just
 * happened, and arrives again on every reconnect. Animating from state replays
 * SOLD on a reconnect and misses an undo. Animating from the one-off events,
 * deduplicated and timed here, plays each moment exactly once.
 *
 * Listeners are attached once per socket. Everything that changes per bid is
 * read through refs, so a bid does not tear down and re-add the listeners.
 */

export interface FeedEntry {
  key: number;
  teamId: string;
  teamName: string;
  amount: number;
}

export type Moment =
  | { key: number; kind: "sold"; player: Player; team: Team | null; amount: number; record: boolean }
  | { key: number; kind: "unsold"; player: Player };

export interface BidPulse {
  key: number;
  direction: "up" | "down";
}

interface Options {
  socket: Socket | null;
  teams: Team[];
  currentPlayer: Player | null;
  holdMs: number;
  /** Highest sale price in this tournament before the room opened. */
  baselineRecord: number;
  recordEnabled: boolean;
  bidSoundEnabled: boolean;
}

export const useBroadcastDirector = ({
  socket,
  teams,
  currentPlayer,
  holdMs,
  baselineRecord,
  recordEnabled,
  bidSoundEnabled,
}: Options) => {
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [pulse, setPulse] = useState<BidPulse | null>(null);
  const [ended, setEnded] = useState<string | null>(null);

  const seq = useRef(0);
  const teamsRef = useRef(teams);
  const playerRef = useRef(currentPlayer);
  const feedLen = useRef(0);
  const record = useRef(0);
  const lastResult = useRef<{ id: string; at: number } | null>(null);
  const opts = useRef({ holdMs, recordEnabled, bidSoundEnabled });

  teamsRef.current = teams;
  playerRef.current = currentPlayer;
  opts.current = { holdMs, recordEnabled, bidSoundEnabled };
  if (baselineRecord > record.current) record.current = baselineRecord;

  useEffect(() => {
    if (!socket) return;

    const show = (m: Moment) => setMoment(m);

    // A result for the same player inside its own hold window is a duplicate
    // (a retried emit, or two tabs of the same host), never a second sale.
    const isDuplicate = (playerId: string) => {
      const last = lastResult.current;
      const now = Date.now();
      if (last && last.id === playerId && now - last.at < opts.current.holdMs + 1000) return true;
      lastResult.current = { id: playerId, at: now };
      return false;
    };

    // The lot is over: its bids leave the feed with it.
    const clearFeed = () => {
      setFeed([]);
      feedLen.current = 0;
    };

    const onBid = (data: { teamId: string; teamName?: string; amount: number }) => {
      const teamName = data.teamName || teamsRef.current.find((t) => t._id === data.teamId)?.name || "";
      const entry = { key: ++seq.current, teamId: data.teamId, teamName, amount: data.amount };
      setFeed((f) => {
        const next = [entry, ...f].slice(0, 30);
        feedLen.current = next.length;
        return next;
      });
      setPulse({ key: entry.key, direction: "up" });
      if (opts.current.bidSoundEnabled) broadcastSounds.bid(feedLen.current);
    };

    const onUndo = () => {
      setFeed((f) => {
        const next = f.slice(1);
        feedLen.current = next.length;
        return next;
      });
      setPulse({ key: ++seq.current, direction: "down" });
      if (opts.current.bidSoundEnabled) broadcastSounds.undo();
    };

    const onSelected = () => {
      clearFeed();
      broadcastSounds.reveal();
    };

    const onSold = (data: { player: Player; team: Team; amount: number }) => {
      const player = data.player || playerRef.current;
      if (!player) return;
      if (isDuplicate(String(player._id || player.name))) return;
      const amount = Number(data.amount) || 0;
      const isRecord = opts.current.recordEnabled && record.current > 0 && amount > record.current;
      if (amount > record.current) record.current = amount;
      const team = data.team || null;
      show({ key: ++seq.current, kind: "sold", player, team, amount, record: isRecord });
      clearFeed();
      broadcastSounds.sold(isRecord);
    };

    const onUnsold = (data: { player?: Player }) => {
      const player = data?.player || playerRef.current;
      if (!player) return;
      if (isDuplicate(String(player._id || player.name))) return;
      show({ key: ++seq.current, kind: "unsold", player });
      clearFeed();
      broadcastSounds.unsold();
    };

    const onEnded = (message: string) => setEnded(typeof message === "string" ? message : "Auction closed");

    socket.on("auction:bidPlaced", onBid);
    socket.on("auction:undoBid", onUndo);
    socket.on("auction:playerSelected", onSelected);
    socket.on("auction:sold", onSold);
    socket.on("auction:unsold", onUnsold);
    socket.on("auction:ended", onEnded);
    return () => {
      socket.off("auction:bidPlaced", onBid);
      socket.off("auction:undoBid", onUndo);
      socket.off("auction:playerSelected", onSelected);
      socket.off("auction:sold", onSold);
      socket.off("auction:unsold", onUnsold);
      socket.off("auction:ended", onEnded);
    };
  }, [socket]);

  // Each moment takes itself down after the hold. Owned by the moment, not by
  // the listener effect above, so nothing that re-runs that effect can leave a
  // result stuck on screen; a newer moment simply replaces the timer.
  useEffect(() => {
    if (!moment) return;
    const t = setTimeout(() => setMoment((m) => (m && m.key === moment.key ? null : m)), opts.current.holdMs);
    return () => clearTimeout(t);
  }, [moment]);

  return { feed, moment, pulse, ended, dismissMoment: () => setMoment(null) };
};
