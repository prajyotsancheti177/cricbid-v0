import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { get, hasToken } from "../lib/api";
import { getActivitySocket, disconnectActivitySocket } from "../lib/socket";
import type { FeedItem } from "../lib/notifications";

export interface PurseRow {
    teamId: string;
    team: string | null;
    budget: number;
    spent: number;
    remaining: number;
    bought: number;
    slotsLeft: number;
}

export interface Anomaly {
    kind: "over_budget" | "over_squad";
    team: string | null;
    teamId: string;
    by: number;
    limit?: number;
}

export interface ActivitySummary {
    items: FeedItem[];
    scope: "live" | "recent";
    live: {
        tournamentId: string;
        tournamentName: string | null;
        currentPlayer: string | null;
        currentBid: number | null;
        currentBidTeam: string | null;
    }[];
    auction: {
        totalSpend: number;
        soldCount: number;
        unsoldCount: number;
        avgPrice: number;
        topSale: { player: string | null; price: number; team: string | null; tournament: string | null } | null;
    };
    purse: { teams: PurseRow[]; biggestSpender: PurseRow | null; anomalies: Anomaly[] };
    registrations: {
        today: number;
        last7Days: number;
        publicFormToday: number;
        manualToday: number;
        awaitingPaymentVerification: number;
    };
}

const MAX_ITEMS = 150;

/**
 * The activity dashboard's data.
 *
 * Live by socket while the app is open, refetched whenever the app comes back
 * to the foreground — a phone that has been in a pocket for an hour has a
 * socket that reconnected at best and figures that are certainly stale.
 */
export const useActivity = () => {
    const [data, setData] = useState<ActivitySummary | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [live, setLive] = useState(false);
    const seen = useRef<Set<string>>(new Set());

    const load = useCallback(async (mode: "initial" | "pull" | "quiet" = "quiet") => {
        if (!hasToken()) {
            setIsLoading(false);
            return;
        }
        if (mode === "initial") setIsLoading(true);
        if (mode === "pull") setRefreshing(true);
        try {
            const summary = await get<ActivitySummary>("/activity/summary", { limit: 40 });
            seen.current = new Set((summary.items || []).map((i) => i.id));
            setData(summary);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load activity");
        } finally {
            setIsLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load("initial");

        const socket = getActivitySocket();
        const join = () => socket.emit("activity:join", {});

        socket.on("connect", join);
        socket.on("activity:joined", () => setLive(true));
        socket.on("activity:denied", () => setLive(false));
        socket.on("disconnect", () => setLive(false));
        socket.on("activity:new", (item: FeedItem) => {
            if (!item?.id || seen.current.has(item.id)) return;
            seen.current.add(item.id);
            setData((prev) => (prev ? { ...prev, items: [item, ...prev.items].slice(0, MAX_ITEMS) } : prev));
            // A sale moves every money total; the server is the authority on those.
            if (item.type === "auction_player_sold") load();
        });

        if (!socket.connected) socket.connect();
        else join();

        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                load();
                if (!socket.connected) socket.connect();
                else join();
            }
        });

        return () => {
            sub.remove();
            disconnectActivitySocket();
        };
    }, [load]);

    return {
        data,
        isLoading,
        refreshing,
        error,
        live,
        refresh: () => load("pull"),
    };
};
