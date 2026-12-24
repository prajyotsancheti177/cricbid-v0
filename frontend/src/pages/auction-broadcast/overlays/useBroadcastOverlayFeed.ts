import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import apiConfig from "@/config/apiConfig";
import type { OverlayAuctionState } from "@/hooks/useOverlaySocket";
import { broadcastSounds } from "../broadcastSounds";

/**
 * Read-only feed for the Broadcast overlays.
 *
 * Opens its own viewer socket, as the classic overlays do, and joins the room
 * with no identity: an overlay can watch but never act. Unlike the classic
 * hook it hands back the socket itself, because the Broadcast director plays
 * moments from the one-off events (a bid, an undo, SOLD) rather than from
 * state snapshots, which repeat on every reconnect.
 *
 * Kept apart from hooks/useOverlaySocket.ts so the classic overlays are not
 * touched by anything here.
 */
export const useBroadcastOverlayFeed = (tournamentId: string | undefined) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [state, setState] = useState<OverlayAuctionState | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!tournamentId) return;
    const s = io(`${apiConfig.baseUrl}/auction`, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 20000,
    });
    const join = () => s.emit("auction:join", { tournamentId });

    s.on("connect", () => { setConnected(true); join(); });
    s.on("disconnect", () => setConnected(false));
    s.on("auction:state", (next: OverlayAuctionState) => setState(next));
    s.on("auction:viewerCount", (count: number) =>
      setState((prev) => (prev ? { ...prev, viewerCount: count } : prev)),
    );
    s.on("auction:ended", () => setState(null));
    setSocket(s);

    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
    };
  }, [tournamentId]);

  return { socket, state, connected };
};

/** Highest sale so far in this tournament, so a record sale can be called. */
export const fetchRecordBaseline = async (tournamentId: string): Promise<number> => {
  try {
    const res = await fetch(`${apiConfig.baseUrl}/api/player/overlay-stats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tournamentId }),
    });
    const body = await res.json();
    const top = body?.data?.topPlayers?.[0];
    return Number(top?.amtSold) || 0;
  } catch {
    return 0;
  }
};

/**
 * Query-string options an organiser can add to the OBS browser source URL.
 *   ?sound=1   play the Broadcast sounds through OBS (off by default, since
 *              most streams already carry the hall audio)
 *   ?motion=0  hold everything still; ?motion=1 forces motion on
 */
export const readOverlayOptions = (params: URLSearchParams, motionDefault: boolean) => {
  const motionParam = params.get("motion");
  return {
    sound: params.get("sound") === "1",
    motionOn: motionParam === "0" ? false : motionParam === "1" ? true : motionDefault,
  };
};

/**
 * Sound for an overlay. OBS's browser source allows audio without a gesture;
 * an ordinary browser tab stays silent until clicked, which is right for a
 * preview.
 */
export const useOverlaySound = (sound: boolean) => {
  useEffect(() => {
    broadcastSounds.enabled = sound;
    if (!sound) return;
    broadcastSounds.unlock();
    const unlock = () => broadcastSounds.unlock();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [sound]);
};
