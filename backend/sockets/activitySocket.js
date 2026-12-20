/**
 * The `activity` room on the default namespace: live site activity for admins.
 *
 * The lesson from `auctionSocket` applies here — that namespace has no
 * middleware, so a handler that trusted a payload `userId` once let a
 * player-role account conduct live auction results. This room therefore
 * resolves the session token itself and checks the role read from the
 * database, and it fails closed: no token, bad token, or any role outside
 * boss/super_user simply does not join.
 *
 * The feed carries player names, owner names and every sale price across all
 * tournaments, which is exactly the site-wide view that `eventRoutes` already
 * restricts to boss/super_user. Matching that here is the point.
 */

const { resolveOptionalUser } = require("../utils/tournamentAccess");

const ADMIN_ROLES = ["boss", "super_user"];

function initActivitySockets(io) {
    io.on("connection", (socket) => {
        socket.on("activity:join", async (payload) => {
            const token = (payload && payload.sessionToken) || socket.handshake.auth?.token;
            if (!token) return socket.emit("activity:denied", { reason: "NO_SESSION" });

            let who = { userId: null, role: null };
            try {
                who = await resolveOptionalUser({ headers: { "x-session-token": token } });
            } catch (_) {
                return socket.emit("activity:denied", { reason: "SESSION_INVALID" });
            }

            if (!who.userId || !ADMIN_ROLES.includes(String(who.role))) {
                return socket.emit("activity:denied", { reason: "NOT_ADMIN" });
            }

            socket.join("activity");
            socket.emit("activity:joined", { role: who.role });
        });

        socket.on("activity:leave", () => {
            socket.leave("activity");
        });
    });
}

module.exports = initActivitySockets;
