import { useEffect, useState, useCallback, useRef } from "react";
import { getSocket, disconnectSocket } from "@/lib/socket";
import { getSessionToken } from "@/lib/auth";
import { Player, Team } from "@/types/auction";
import { useToast } from "@/hooks/use-toast";

export interface AuctionState {
    tournamentId: string;
    isActive: boolean;
    auctionMode: 'category' | 'manual' | 'serial' | null;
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
    /** Summary of a preset random order, when the tournament uses one. */
    presetOrder?: { category?: string; total: number; position: number | null; drawnAt: string } | null;
}

export interface PresetOrderRow {
    /** Number within the category, or "Icon re-entry" in the Regular round. */
    position: number | string;
    serial?: number | null;
    name?: string | null;
    category?: string | null;
    role?: string | null;
    status?: string;
    team?: string;
    amount?: number | null;
    missing?: boolean;
}

export interface PresetOrderExport {
    success: boolean;
    message?: string;
    drawnAt?: string;
    category?: string;
    rows?: PresetOrderRow[];
}

export const useAuctionSocket = (tournamentId: string | undefined, userId: string | undefined) => {
    const [isConnected, setIsConnected] = useState(false);
    const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
    const [isAuctioneer, setIsAuctioneer] = useState(false);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const socketRef = useRef(getSocket());
    const { toast } = useToast();

    useEffect(() => {
        if (!tournamentId) return;

        const socket = socketRef.current;

        const joinRoom = () => {
            socket.emit("auction:join", { tournamentId, userId });
        };

        // Connect if not connected
        if (!socket.connected) {
            socket.connect();
        } else {
            // Socket was already connected (e.g. reused across page navigation)
            // — the "connect" event below won't fire again, so join now.
            joinRoom();
        }

        // Event listeners
        const onConnect = () => {
            setIsConnected(true);
            // Re-announce on every (re)connect, not just the first one. socket.io
            // reconnects (network blip, tab backgrounded, laptop sleep, etc.)
            // hand out a NEW socket.id — without re-joining, the server keeps
            // treating this browser as a stranger, and a host who was mid-auction
            // starts getting "Unauthorized: Only auctioneer can bid" on every
            // action until they reload. The server already re-links a
            // reconnecting socket.id to this userId's auctioneer status inside
            // its auction:join handler; it just needs to be told again.
            joinRoom();
        };
        const onDisconnect = () => setIsConnected(false);

        const onStateUpdate = (state: AuctionState) => {
            // Only ever show this tournament's auction. The socket is a
            // singleton shared across page navigation, so state for a room this
            // browser used to be in can still arrive; applying it made the
            // screen jump to whichever OTHER auction happened to sell a player.
            // The server now removes us from the old room, but this keeps a
            // stray event from repainting the room even so.
            if (state?.tournamentId && state.tournamentId !== tournamentId) return;
            setAuctionState(state);
        };

        const onViewerCount = (count: number) => {
            setAuctionState(prev => prev ? { ...prev, viewerCount: count } : null);
        };

        const onError = (error: string | { code?: string; message?: string; hostName?: string }) => {
            console.error("Auction socket error:", error);
            if (typeof error === 'object' && error.code === 'HOST_CONFLICT') {
                toast({
                    title: "Auction already in progress",
                    description: `Auction is already being hosted by ${error.hostName || 'another user'}. You are in viewer mode.`,
                    variant: "destructive"
                });
            } else if (typeof error === 'object' && error.code === 'UNAUTHORIZED') {
                toast({
                    title: "Unauthorized",
                    description: error.message || "You are not authorized to host this auction.",
                    variant: "destructive"
                });
            } else {
                toast({
                    title: "Auction Error",
                    description: typeof error === 'object' ? (error.message || JSON.stringify(error)) : error,
                    variant: "destructive"
                });
            }
        };

        const onRole = (role: string) => {
            if (role === 'auctioneer') {
                setIsAuctioneer(true);
            } else {
                setIsAuctioneer(false);
            }
        };

        // Specific event notifications
        const onPlayerSelected = (player: Player) => {
            // Optional: Could trigger specific UI effects
        };

        const onBidPlaced = (data: { teamName: string, amount: number }) => {
            // Optional: Could trigger toast or sound
        };

        const onSold = (data: { player: Player, team: Team, amount: number }) => {
            // Handled by state update mostly, but can trigger animation independently if needed
            // Note: Don't clear infoMessage here as auction:info may come after this event
        };

        const onInfo = (message: string) => {
            setInfoMessage(message);
        };

        const onPlayerSelectedClear = (player: Player) => {
            setInfoMessage(null); // Clear info message when a new player is selected
        };

        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("auction:state", onStateUpdate);
        socket.on("auction:viewerCount", onViewerCount);
        socket.on("auction:error", onError);
        socket.on("auction:role", onRole);
        socket.on("auction:playerSelected", onPlayerSelectedClear);
        socket.on("auction:bidPlaced", onBidPlaced);
        socket.on("auction:sold", onSold);
        socket.on("auction:info", onInfo);

        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("auction:state", onStateUpdate);
            socket.off("auction:viewerCount", onViewerCount);
            socket.off("auction:error", onError);
            socket.off("auction:role", onRole);
            socket.off("auction:playerSelected", onPlayerSelectedClear);
            socket.off("auction:bidPlaced", onBidPlaced);
            socket.off("auction:sold", onSold);
            socket.off("auction:info", onInfo);

            // Keep the connection — other pages reuse it — but stop being a
            // member of this auction's room, so leaving the page really does
            // stop its events arriving.
            socket.emit("auction:leave");
        };
    }, [tournamentId, userId, toast]);

    // Actions
    const startAuction = useCallback(() => {
        if (!tournamentId) return;
        // The server authorises on this token, not on a userId we send it, and it
        // re-reads the role from the database each time. Sent explicitly as well
        // as in the handshake so signing in after the socket opened still works.
        socketRef.current.emit("auction:start", { tournamentId, sessionToken: getSessionToken() });
    }, [tournamentId]);

    const selectPlayer = useCallback((playerId?: string, category?: string, orderMode?: 'random' | 'serial') => {
        if (!tournamentId) return;
        socketRef.current.emit("auction:selectPlayer", { tournamentId, playerId, category, orderMode });
    }, [tournamentId]);

    const placeBid = useCallback((teamId: string) => {
        if (!tournamentId) return;
        socketRef.current.emit("auction:bid", { tournamentId, teamId });
    }, [tournamentId]);

    const undoBid = useCallback(() => {
        if (!tournamentId) return;
        socketRef.current.emit("auction:undoBid", { tournamentId });
    }, [tournamentId]);

    const markSold = useCallback(() => {
        if (!tournamentId || !userId) return;
        socketRef.current.emit("auction:sold", { tournamentId, userId });
    }, [tournamentId, userId]);

    const markUnsold = useCallback(() => {
        if (!tournamentId || !userId) return;
        socketRef.current.emit("auction:unsold", { tournamentId, userId });
    }, [tournamentId, userId]);

    const resetMode = useCallback(() => {
        if (!tournamentId) return;
        socketRef.current.emit("auction:resetMode", { tournamentId });
    }, [tournamentId]);

    /** Host only: fetch the preset random order to download. */
    const exportPresetOrder = useCallback((): Promise<PresetOrderExport> => {
        if (!tournamentId) return Promise.resolve({ success: false, message: "No tournament" });
        return new Promise((resolve) => {
            const timer = setTimeout(() => resolve({ success: false, message: "Timed out, try again" }), 15000);
            socketRef.current.emit("auction:presetOrderExport", { tournamentId }, (res: PresetOrderExport) => {
                clearTimeout(timer);
                resolve(res || { success: false, message: "No response" });
            });
        });
    }, [tournamentId]);

    const updateSlabs = useCallback((bidIncrementSlabs: Array<{ minBid: number; maxBid: number | null; increment: number }>) => {
        if (!tournamentId) return;
        socketRef.current.emit("auction:updateSlabs", { tournamentId, bidIncrementSlabs });
    }, [tournamentId]);

    return {
        socket: socketRef.current,
        isConnected,
        auctionState,
        isAuctioneer,
        infoMessage,
        actions: {
            startAuction,
            selectPlayer,
            placeBid,
            undoBid,
            markSold,
            markUnsold,
            resetMode,
            updateSlabs,
            exportPresetOrder
        }
    };
};
