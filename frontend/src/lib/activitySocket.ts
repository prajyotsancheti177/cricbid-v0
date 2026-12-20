import { io, Socket } from "socket.io-client";
import apiConfig from "@/config/apiConfig";
import { getSessionToken } from "@/lib/auth";

/**
 * Socket for the admin activity feed.
 *
 * Separate from `lib/socket.ts` on purpose: that one is bound to the `/auction`
 * namespace, and the `activity` room lives on the default namespace alongside
 * the scoring rooms. One connection per namespace is the price of that, and
 * only admins ever open this page.
 *
 * The server checks the session token on `activity:join` and refuses anything
 * that is not boss/super_user, so a missing or stale token here fails closed
 * rather than leaking a site-wide feed.
 */

let socket: Socket | null = null;

export const getActivitySocket = (): Socket => {
    if (!socket) {
        socket = io(apiConfig.baseUrl, {
            autoConnect: false,
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 500,
            reconnectionDelayMax: 5000,
            timeout: 20000,
            auth: { token: getSessionToken() },
        });
    }
    // The token can arrive after the socket was created, so refresh on hand-out.
    socket.auth = { token: getSessionToken() };
    return socket;
};

export const disconnectActivitySocket = () => {
    if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
    }
};
