import { useCallback, useEffect, useRef, useState } from "react";
import apiConfig from "@/config/apiConfig";
import { authHeaders } from "@/lib/auth";
import { getActivitySocket, disconnectActivitySocket } from "@/lib/activitySocket";

export interface ActivityItem {
    id: string;
    at: string;
    type: string;
    title: string;
    detail: string;
    amount: number | null;
    tournamentId: string | null;
    tournamentName: string | null;
    severity: "info" | "milestone" | "breakage";
}

export interface PurseRow {
    teamId: string;
    team: string | null;
    tournamentId: string | null;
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
    tournamentId: string | null;
}

export interface ActivityStats {
    scope: "live" | "recent";
    live: {
        tournamentId: string;
        tournamentName: string | null;
        updatedAt: string;
        currentPlayer: string | null;
        currentBid: number | null;
        currentBidTeam: string | null;
    }[];
    auction: {
        totalSpend: number;
        soldCount: number;
        unsoldCount: number;
        avgPrice: number;
        topSale: { player: string | null; price: number; team: string | null; tournament: string | null; category: string | null } | null;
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

/** Keep the feed from growing without bound over a long-lived auction. */
const MAX_ITEMS = 200;

/**
 * Activity feed and money figures, fetched once then kept current by socket.
 *
 * The socket only carries new feed items, so the figures are re-fetched on a
 * slow timer as well — a sale changes both the feed and every money total, and
 * recomputing those on the client from one event would drift from the server.
 */
export const useActivityData = () => {
    const [items, setItems] = useState<ActivityItem[]>([]);
    const [stats, setStats] = useState<ActivityStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [live, setLive] = useState(false);
    const seen = useRef<Set<string>>(new Set());

    const load = useCallback(async (showSpinner = false) => {
        if (showSpinner) setIsLoading(true);
        try {
            const res = await fetch(`${apiConfig.baseUrl}/api/activity/summary?limit=60`, {
                headers: authHeaders(),
            });
            const json = await res.json();
            if (!res.ok || json?.success === false) throw new Error(json?.message || `Request failed (${res.status})`);

            const { items: feed, ...rest } = json.data;
            seen.current = new Set((feed as ActivityItem[]).map((i) => i.id));
            setItems(feed);
            setStats(rest as ActivityStats);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load activity");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        load(true);

        const socket = getActivitySocket();
        const onNew = (item: ActivityItem) => {
            if (!item?.id || seen.current.has(item.id)) return;
            seen.current.add(item.id);
            setItems((prev) => [item, ...prev].slice(0, MAX_ITEMS));
            // A sale moves every money total, so pull fresh figures.
            if (item.type === "auction_player_sold") load();
        };

        socket.on("connect", () => socket.emit("activity:join", {}));
        socket.on("activity:joined", () => setLive(true));
        socket.on("activity:denied", () => setLive(false));
        socket.on("disconnect", () => setLive(false));
        socket.on("activity:new", onNew);
        if (!socket.connected) socket.connect();
        else socket.emit("activity:join", {});

        // Figures that no event announces — registrations arrive over HTTP, not
        // through this socket — would otherwise sit stale on an open dashboard.
        const timer = window.setInterval(() => load(), 60_000);

        return () => {
            window.clearInterval(timer);
            disconnectActivitySocket();
        };
    }, [load]);

    return { items, stats, isLoading, error, live, refresh: () => load(true) };
};
