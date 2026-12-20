import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "../lib/socket";
import { AuctionState, BidSlab, Player, Team } from "../types";

export type AuctionResult =
  | { kind: "sold"; playerName: string; teamName: string; amount: number }
  | { kind: "unsold"; playerName: string };

export const useAuctionSocket = (tournamentId: string, userId: string | undefined) => {
  const socket = useRef(getSocket()).current;
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [state, setState] = useState<AuctionState | null>(null);
  const [isAuctioneer, setIsAuctioneer] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState<string | null>(null);
  const [result, setResult] = useState<AuctionResult | null>(null);
  const stateRef = useRef<AuctionState | null>(null);
  stateRef.current = state;

  useEffect(() => {
    const join = () => socket.emit("auction:join", { tournamentId, userId });

    // Re-join on every (re)connect: a reconnect gets a new socket id, and the
    // server only re-links the auctioneer role when told again.
    const onConnect = () => { setIsConnected(true); join(); };
    const onDisconnect = () => setIsConnected(false);
    const onState = (s: AuctionState) => setState(s);
    const onViewers = (count: number) => setState(p => (p ? { ...p, viewerCount: count } : p));
    const onRole = (role: string) => setIsAuctioneer(role === "auctioneer");
    const onInfo = (msg: string) => setInfo(msg);
    const onSelected = () => setInfo(null);
    const onEnded = (msg: string) => setEnded(msg || "Auction room closed");
    const onError = (e: string | { code?: string; message?: string; hostName?: string }) => {
      if (typeof e === "object" && e?.code === "HOST_CONFLICT") {
        setError(`Already being hosted by ${e.hostName || "another user"}. You are watching.`);
      } else {
        setError(typeof e === "object" ? e?.message || "Something went wrong" : String(e));
      }
    };
    const onSold = (d: { player?: Player; team?: Team; amount?: number }) => {
      const s = stateRef.current;
      setResult({
        kind: "sold",
        playerName: d.player?.name || s?.currentPlayer?.name || "",
        teamName: d.team?.name || s?.teams.find(t => t._id === s?.leadingTeam)?.name || "",
        amount: d.amount ?? s?.currentBid ?? 0,
      });
    };
    const onUnsold = (d: { player?: Player }) =>
      setResult({ kind: "unsold", playerName: d?.player?.name || stateRef.current?.currentPlayer?.name || "" });

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("auction:state", onState);
    socket.on("auction:viewerCount", onViewers);
    socket.on("auction:role", onRole);
    socket.on("auction:info", onInfo);
    socket.on("auction:playerSelected", onSelected);
    socket.on("auction:ended", onEnded);
    socket.on("auction:error", onError);
    socket.on("auction:sold", onSold);
    socket.on("auction:unsold", onUnsold);

    if (socket.connected) join();
    else socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("auction:state", onState);
      socket.off("auction:viewerCount", onViewers);
      socket.off("auction:role", onRole);
      socket.off("auction:info", onInfo);
      socket.off("auction:playerSelected", onSelected);
      socket.off("auction:ended", onEnded);
      socket.off("auction:error", onError);
      socket.off("auction:sold", onSold);
      socket.off("auction:unsold", onUnsold);
    };
  }, [socket, tournamentId, userId]);

  const emit = useCallback((event: string, payload: object = {}) => {
    socket.emit(event, { tournamentId, ...payload });
  }, [socket, tournamentId]);

  const actions = {
    start: () => emit("auction:start", { userId }),
    selectPlayer: (playerId?: string, category?: string, orderMode?: "random" | "serial") =>
      emit("auction:selectPlayer", { playerId, category, orderMode }),
    bid: (teamId: string) => emit("auction:bid", { teamId }),
    undoBid: () => emit("auction:undoBid"),
    sold: () => emit("auction:sold", { userId }),
    unsold: () => emit("auction:unsold", { userId }),
    resetMode: () => emit("auction:resetMode"),
    updateSlabs: (bidIncrementSlabs: BidSlab[]) => emit("auction:updateSlabs", { bidIncrementSlabs }),
    closeRoom: () => emit("auction:delete", { userId }),
  };

  return {
    isConnected, state, isAuctioneer, info, error, ended, result, actions,
    clearError: () => setError(null),
    clearResult: () => setResult(null),
    clearInfo: () => setInfo(null),
  };
};
