const crypto = require("crypto");
const prisma = require("../db/prisma");

/**
 * Custom OBS overlays from the overlay builder.
 *
 * A layout is a canvas (width x height) of positioned widgets. The builder
 * stores the widgets as an opaque JSON list; this service only checks their
 * shape and size, so new widget types need no backend change. OBS loads a
 * layout by `publicKey` (a random token) and gets the feed below, which holds
 * only what a broadcast shows: names, photos, prices, team purses. Never
 * contact details.
 */

const MAX_WIDGETS = 150;
const MAX_WIDGETS_BYTES = 256 * 1024;
const MAX_NAME = 80;
const SIZES = new Set(["1920x1080", "1280x720", "1080x1920", "2560x1440"]);

const newKey = () => crypto.randomBytes(16).toString("hex");

const fail = (status, message) => Object.assign(new Error(message), { status });

const cleanName = (name, fallback = "Untitled overlay") => {
    const s = typeof name === "string" ? name.trim().slice(0, MAX_NAME) : "";
    return s || fallback;
};

const num = (v, lo, hi) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    return Math.min(hi, Math.max(lo, n));
};

/** Keep the outer shape honest; widget props stay opaque. */
const cleanWidgets = (widgets) => {
    if (!Array.isArray(widgets)) throw fail(400, "widgets must be a list");
    if (widgets.length > MAX_WIDGETS) throw fail(400, `An overlay can hold at most ${MAX_WIDGETS} widgets`);
    const out = widgets.map((w) => {
        if (!w || typeof w !== "object") throw fail(400, "Each widget must be an object");
        if (typeof w.id !== "string" || !w.id || w.id.length > 64) throw fail(400, "Each widget needs an id");
        if (typeof w.type !== "string" || !/^[a-z0-9-]{1,40}$/.test(w.type)) throw fail(400, "Unknown widget type");
        const x = num(w.x, -10000, 10000), y = num(w.y, -10000, 10000);
        const wd = num(w.w, 4, 10000), ht = num(w.h, 4, 10000);
        if ([x, y, wd, ht].some((v) => v === null)) throw fail(400, "Each widget needs a position and size");
        return {
            id: w.id,
            type: w.type,
            name: typeof w.name === "string" ? w.name.slice(0, MAX_NAME) : undefined,
            x, y, w: wd, h: ht,
            rotation: num(w.rotation, -360, 360) || 0,
            opacity: num(w.opacity, 0, 1) ?? 1,
            hidden: !!w.hidden,
            locked: !!w.locked,
            props: w.props && typeof w.props === "object" && !Array.isArray(w.props) ? w.props : {},
        };
    });
    if (Buffer.byteLength(JSON.stringify(out)) > MAX_WIDGETS_BYTES) throw fail(400, "This overlay is too large to save");
    return out;
};

const cleanTheme = (theme) => {
    if (!theme || typeof theme !== "object" || Array.isArray(theme)) return null;
    if (Buffer.byteLength(JSON.stringify(theme)) > 4096) throw fail(400, "Theme is too large");
    return theme;
};

const toDto = (l) => ({
    id: l.id,
    tournamentId: l.tournamentId,
    name: l.name,
    publicKey: l.publicKey,
    width: l.width,
    height: l.height,
    theme: l.theme || null,
    widgets: Array.isArray(l.widgets) ? l.widgets : [],
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
});

const owned = async (tournamentId, layoutId) => {
    const l = await prisma.overlayLayout.findUnique({ where: { id: String(layoutId || "") } });
    // Same answer for "missing" and "another tournament's", so ids can't be probed.
    if (!l || l.tournamentId !== String(tournamentId)) throw fail(404, "Overlay not found");
    return l;
};

const list = async (tournamentId) => {
    const rows = await prisma.overlayLayout.findMany({
        where: { tournamentId: String(tournamentId) },
        orderBy: { updatedAt: "desc" },
    });
    return rows.map(toDto);
};

const get = async (tournamentId, layoutId) => toDto(await owned(tournamentId, layoutId));

const create = async ({ tournamentId, name, width, height, widgets, theme, userId }) => {
    const size = `${width || 1920}x${height || 1080}`;
    if (!SIZES.has(size)) throw fail(400, "Unsupported canvas size");
    const count = await prisma.overlayLayout.count({ where: { tournamentId: String(tournamentId) } });
    if (count >= 50) throw fail(400, "A tournament can have at most 50 overlays");
    const row = await prisma.overlayLayout.create({
        data: {
            tournamentId: String(tournamentId),
            name: cleanName(name),
            publicKey: newKey(),
            width: Number(width) || 1920,
            height: Number(height) || 1080,
            theme: cleanTheme(theme) ?? undefined,
            widgets: cleanWidgets(widgets || []),
            createdById: userId,
            updatedById: userId,
        },
    });
    return toDto(row);
};

const update = async ({ tournamentId, layoutId, name, width, height, widgets, theme, userId }) => {
    await owned(tournamentId, layoutId);
    const data = { updatedById: userId };
    if (name !== undefined) data.name = cleanName(name);
    if (widgets !== undefined) data.widgets = cleanWidgets(widgets);
    if (theme !== undefined) data.theme = cleanTheme(theme) ?? undefined;
    if (width !== undefined || height !== undefined) {
        const size = `${width}x${height}`;
        if (!SIZES.has(size)) throw fail(400, "Unsupported canvas size");
        data.width = Number(width);
        data.height = Number(height);
    }
    const row = await prisma.overlayLayout.update({ where: { id: String(layoutId) }, data });
    return toDto(row);
};

const duplicate = async ({ tournamentId, layoutId, userId }) => {
    const src = await owned(tournamentId, layoutId);
    return create({
        tournamentId,
        name: cleanName(`${src.name} copy`),
        width: src.width,
        height: src.height,
        widgets: src.widgets,
        theme: src.theme,
        userId,
    });
};

const remove = async ({ tournamentId, layoutId }) => {
    await owned(tournamentId, layoutId);
    await prisma.overlayLayout.delete({ where: { id: String(layoutId) } });
};

/** A new OBS link; the old one stops working at once. */
const rotateKey = async ({ tournamentId, layoutId, userId }) => {
    await owned(tournamentId, layoutId);
    const row = await prisma.overlayLayout.update({
        where: { id: String(layoutId) },
        data: { publicKey: newKey(), updatedById: userId },
    });
    return toDto(row);
};

const publicPlayer = (p, teamName) => ({
    id: p.id,
    name: p.name,
    photo: p.photo,
    gender: p.gender,
    skill: p.skill,
    playerCategory: p.playerCategory,
    amtSold: p.amtSold || 0,
    teamId: p.teamId,
    teamName: teamName || null,
});

/**
 * Everything an overlay shows besides the live bid, for the tournament behind
 * a public key: the layout, tournament name, counts, top and recent buys and
 * team purses with squads.
 */
const feed = async (publicKey) => {
    if (typeof publicKey !== "string" || !/^[a-f0-9]{32}$/.test(publicKey)) throw fail(404, "Overlay not found");
    const layout = await prisma.overlayLayout.findUnique({ where: { publicKey } });
    if (!layout) throw fail(404, "Overlay not found");
    const tournamentId = layout.tournamentId;

    const [tournament, teams, players, topups] = await Promise.all([
        prisma.tournament.findUnique({
            where: { id: tournamentId },
            select: { id: true, name: true, totalBudget: true, maxPlayersPerTeam: true, auctionDate: true, createdAt: true },
        }),
        prisma.team.findMany({ where: { touranmentId: tournamentId }, select: { id: true, name: true, logo: true } }),
        prisma.player.findMany({
            where: { touranmentId: tournamentId, paymentVerified: true },
            select: {
                id: true, name: true, photo: true, gender: true, skill: true, playerCategory: true,
                sold: true, auctionStatus: true, amtSold: true, teamId: true, updatedAt: true,
            },
        }),
        prisma.teamBudgetTopup.groupBy({ by: ["teamId"], where: { touranmentId: tournamentId }, _sum: { amount: true } }),
    ]);
    if (!tournament) throw fail(404, "Overlay not found");

    const teamName = Object.fromEntries(teams.map((t) => [t.id, t.name]));
    const topupBy = Object.fromEntries(topups.map((t) => [t.teamId, t._sum.amount || 0]));
    const sold = players.filter((p) => p.sold && p.teamId);
    const unsold = players.filter((p) => !p.sold && p.auctionStatus);
    const spent = sold.reduce((a, p) => a + (p.amtSold || 0), 0);

    const teamsOut = teams.map((t) => {
        const squad = sold.filter((p) => p.teamId === t.id).sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0));
        const totalSpent = squad.reduce((a, p) => a + (p.amtSold || 0), 0);
        return {
            id: t.id,
            name: t.name,
            logo: t.logo,
            totalSpent,
            remainingBudget: (tournament.totalBudget || 0) + (topupBy[t.id] || 0) - totalSpent,
            playersCount: squad.length,
            squad: squad.map((p) => publicPlayer(p, t.name)),
        };
    });

    return {
        layout: toDto(layout),
        tournament: {
            id: tournament.id,
            name: tournament.name,
            totalBudget: tournament.totalBudget || 0,
            maxPlayersPerTeam: tournament.maxPlayersPerTeam || null,
            auctionDate: tournament.auctionDate,
            createdAt: tournament.createdAt,
        },
        stats: {
            total: players.length,
            sold: sold.length,
            unsold: unsold.length,
            remaining: players.length - sold.length - unsold.length,
            spent,
        },
        topBuys: [...sold].sort((a, b) => (b.amtSold || 0) - (a.amtSold || 0)).slice(0, 10).map((p) => publicPlayer(p, teamName[p.teamId])),
        recentSales: [...sold].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 10).map((p) => publicPlayer(p, teamName[p.teamId])),
        teams: teamsOut,
    };
};

module.exports = { list, get, create, update, duplicate, remove, rotateKey, feed };
