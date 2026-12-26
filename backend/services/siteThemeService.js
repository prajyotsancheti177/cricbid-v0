const prisma = require("../db/prisma");
const { canViewTournament } = require("../utils/tournamentAccess");

// An auction counts as on only once the host has started it (the seat alone
// writes a row: a host opening the room was enough to show "live" for 12 h)
// and while it is still changing. A running room writes on every bid and
// call; one untouched for this long was left open, not paused.
const LIVE_IDLE_MS = 3 * 60 * 60 * 1000;
const MAX_IDS = 200;

/**
 * Per-tournament figures for the themed tournament list: how many players
 * registered, how many were sold and for how much, and whether an auction is
 * running now. Aggregates only, no player rows.
 *
 * Only tournaments the caller may view are answered; a private tournament the
 * caller cannot see is left out, exactly as the list itself leaves it out.
 */
const summarise = async (tournamentIds, viewer) => {
    const ids = [...new Set((Array.isArray(tournamentIds) ? tournamentIds : []).map(String))].slice(0, MAX_IDS);
    if (!ids.length) return {};

    const tournaments = await prisma.tournament.findMany({
        where: { id: { in: ids } },
        select: { id: true, isPrivate: true },
    });
    const visible = [];
    for (const t of tournaments) {
        if (!t.isPrivate || await canViewTournament(viewer.userId, viewer.role, t.id)) visible.push(t.id);
    }
    if (!visible.length) return {};

    const [groups, live] = await Promise.all([
        prisma.player.groupBy({
            by: ["touranmentId", "sold", "auctionStatus"],
            where: { touranmentId: { in: visible } },
            _count: { _all: true },
            _sum: { amtSold: true },
        }),
        prisma.auctionLiveState.findMany({
            where: { tournamentId: { in: visible } },
            select: { tournamentId: true, updatedAt: true, snapshot: true },
        }),
    ]);

    const out = {};
    for (const id of visible) {
        out[id] = { playerCount: 0, soldCount: 0, unsoldCount: 0, totalSpent: 0, live: false };
    }
    for (const g of groups) {
        const row = out[g.touranmentId];
        if (!row) continue;
        const n = g._count._all;
        row.playerCount += n;
        if (g.sold) {
            row.soldCount += n;
            row.totalSpent += g._sum.amtSold || 0;
        } else if (g.auctionStatus) {
            row.unsoldCount += n;
        }
    }
    const now = Date.now();
    for (const l of live) {
        const started = l.snapshot && typeof l.snapshot === "object" && l.snapshot.isActive === true;
        if (out[l.tournamentId] && started && now - new Date(l.updatedAt).getTime() < LIVE_IDLE_MS) out[l.tournamentId].live = true;
    }
    return out;
};

module.exports = { summarise };
