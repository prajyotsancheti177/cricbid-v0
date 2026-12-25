const prisma = require("../db/prisma");
const eventService = require("./eventService");

/**
 * Auction room configurations.
 *
 * A configuration decides which auction room a tournament gets and how that
 * room behaves. Two exist:
 *
 *   classic    the room as it has always been. It has no settings and is
 *              never edited here; choosing it renders the untouched page.
 *   broadcast  the newer, motion-led room. Its settings are edited by the
 *              boss on /site-settings.
 *
 * Which one a tournament gets: its own assignment if it has one, otherwise
 * the site-wide default, otherwise classic.
 *
 * Storage: row 2 of `site_settings`. Row 1 holds the public site settings and
 * is returned whole to anonymous callers by /api/site-settings/get, which
 * would leak the tournament assignments and let a super_user write them
 * through /site-settings/update. A separate row keeps this boss-only without
 * a migration and without touching the site-settings service.
 */
const ROW_ID = 2;

// classic and broadcast are built in; the cinematic themes come from the
// catalogue the frontend also reads, so adding a theme there is enough.
const THEME_IDS = require("../../shared/auction-room-themes.json").themes.map((t) => t.id);
const CONFIG_IDS = ["classic", "broadcast", ...THEME_IDS];

/**
 * Page themes: how the public tournament pages look (/tournaments,
 * /tournament/:id, /players, /teams, /team/:id).
 *
 *   classic  the pages as they have always been.
 *   match    the theme of the tournament's auction room, when that room is
 *            one of the cinematic themes; classic otherwise.
 *   <theme>  that theme, whatever the auction room is.
 *
 * Same resolution as rooms: the tournament's own choice, else the site-wide
 * default, else classic. The tournament list belongs to no tournament and
 * uses the default.
 */
const PAGE_THEME_IDS = ["classic", "match", ...THEME_IDS];

/** Every broadcast setting, its default, and how a submitted value is checked. */
const BROADCAST_SCHEMA = {
    // Viewers get motion without having to find a switch. The auctioneer can
    // still turn it off for their own screen.
    motionForViewers: { type: "boolean", default: true },
    // How long the SOLD / UNSOLD sequence stays up before the room moves on.
    soldHoldMs: { type: "number", default: 3500, min: 2000, max: 8000 },
    confetti: { type: "boolean", default: true },
    screenShake: { type: "boolean", default: true },
    // A sale that beats the tournament's highest price so far gets the full
    // treatment; ordinary sales get the lighter one.
    recordSaleCelebration: { type: "boolean", default: true },
    bidSound: { type: "boolean", default: true },
    timerTicks: { type: "boolean", default: true },
    // Tint the leading team's tile, the price and the SOLD card in the
    // team's own colour.
    teamColours: { type: "boolean", default: true },
    // Running feed of the bids on the current player, shown to everyone.
    bidFeed: { type: "boolean", default: true },
};

const broadcastDefaults = () =>
    Object.fromEntries(Object.entries(BROADCAST_SCHEMA).map(([k, s]) => [k, s.default]));

const EMPTY = () => ({
    defaultConfig: "classic",
    tournaments: {},
    broadcast: broadcastDefaults(),
    pages: { defaultTheme: "classic", tournaments: {} },
});

const readPages = (stored) => {
    const pages = stored && typeof stored === "object" ? stored : {};
    return {
        defaultTheme: PAGE_THEME_IDS.includes(pages.defaultTheme) ? pages.defaultTheme : "classic",
        tournaments: pages.tournaments && typeof pages.tournaments === "object" ? pages.tournaments : {},
    };
};

const readRaw = async () => {
    const row = await prisma.siteSettings.findUnique({ where: { id: ROW_ID } });
    const stored = (row && row.settings) || {};
    const base = EMPTY();
    return {
        defaultConfig: CONFIG_IDS.includes(stored.defaultConfig) ? stored.defaultConfig : base.defaultConfig,
        tournaments: stored.tournaments && typeof stored.tournaments === "object" ? stored.tournaments : {},
        // Merged over defaults, so a setting added later needs no backfill.
        broadcast: { ...base.broadcast, ...(stored.broadcast || {}) },
        pages: readPages(stored.pages),
        updatedAt: row ? row.updatedAt : null,
    };
};

/** The configuration one tournament's room should use. Public: viewers and overlays need it. */
const resolveForTournament = async (tournamentId) => {
    const all = await readRaw();
    const assigned = tournamentId ? all.tournaments[String(tournamentId)] : undefined;
    const configId = CONFIG_IDS.includes(assigned) ? assigned : all.defaultConfig;
    return {
        configId,
        // Broadcast and every theme share the one set of motion settings.
        settings: configId === "classic" ? {} : all.broadcast,
    };
};

/**
 * The page theme for a tournament's public pages, or for the tournament list
 * when no tournament is given. Public. Always a theme id or "classic".
 */
const resolvePageTheme = async (tournamentId) => {
    const all = await readRaw();
    const id = tournamentId ? String(tournamentId) : null;
    const assigned = id ? all.pages.tournaments[id] : undefined;
    const choice = PAGE_THEME_IDS.includes(assigned) ? assigned : all.pages.defaultTheme;
    if (choice !== "match") return { themeId: choice };
    const roomAssigned = id ? all.tournaments[id] : undefined;
    const room = CONFIG_IDS.includes(roomAssigned) ? roomAssigned : all.defaultConfig;
    return { themeId: THEME_IDS.includes(room) ? room : "classic" };
};

/** Everything, for the boss's editor. */
const getAll = async () => {
    const all = await readRaw();
    // Every tournament, private ones included: the boss assigns rooms for all
    // of them, and this response only ever reaches the boss.
    const tournaments = await prisma.tournament.findMany({
        select: { id: true, name: true, isPrivate: true, auctionDate: true, createdAt: true },
        orderBy: { createdAt: "desc" },
    });
    return {
        ...all,
        configIds: CONFIG_IDS,
        pageThemeIds: PAGE_THEME_IDS,
        broadcastDefaults: broadcastDefaults(),
        tournamentList: tournaments.map((t) => ({
            id: t.id,
            name: t.name || "(unnamed)",
            isPrivate: t.isPrivate,
            auctionDate: t.auctionDate,
        })),
    };
};

const fail = (message) => {
    const err = new Error(message);
    err.statusCode = 400;
    throw err;
};

const sanitiseBroadcast = (input) => {
    if (!input || typeof input !== "object") fail("broadcast settings must be an object");
    const out = {};
    for (const [key, value] of Object.entries(input)) {
        const spec = BROADCAST_SCHEMA[key];
        if (!spec) fail(`Unknown broadcast setting: ${key}`);
        if (spec.type === "boolean") {
            if (typeof value !== "boolean") fail(`${key} must be true or false`);
            out[key] = value;
        } else if (spec.type === "number") {
            const n = Number(value);
            if (!Number.isFinite(n) || n < spec.min || n > spec.max) {
                fail(`${key} must be between ${spec.min} and ${spec.max}`);
            }
            out[key] = Math.round(n);
        }
    }
    return out;
};

/**
 * Apply a patch from the boss. The route already restricts this to the boss
 * role; actorId comes from the session, never from the body.
 *
 * patch.defaultConfig   "classic" | "broadcast"
 * patch.tournaments     { [tournamentId]: "classic" | "broadcast" | null }  null removes the override
 * patch.broadcast       partial broadcast settings
 * patch.pages           { defaultTheme?, tournaments?: { [id]: pageThemeId | null } }
 */
const update = async (patch, actorId) => {
    if (!patch || typeof patch !== "object") fail("Nothing to update");
    const current = await readRaw();
    const next = {
        defaultConfig: current.defaultConfig,
        tournaments: { ...current.tournaments },
        broadcast: { ...current.broadcast },
        pages: { defaultTheme: current.pages.defaultTheme, tournaments: { ...current.pages.tournaments } },
    };

    if (patch.defaultConfig !== undefined) {
        if (!CONFIG_IDS.includes(patch.defaultConfig)) fail("Unknown configuration");
        next.defaultConfig = patch.defaultConfig;
    }

    if (patch.tournaments !== undefined) {
        if (!patch.tournaments || typeof patch.tournaments !== "object") fail("tournaments must be an object");
        const ids = Object.keys(patch.tournaments);
        if (ids.length) {
            const found = await prisma.tournament.findMany({ where: { id: { in: ids } }, select: { id: true } });
            const known = new Set(found.map((t) => t.id));
            for (const id of ids) {
                const value = patch.tournaments[id];
                if (value === null) { delete next.tournaments[id]; continue; }
                if (!known.has(id)) fail(`Unknown tournament: ${id}`);
                if (!CONFIG_IDS.includes(value)) fail("Unknown configuration");
                next.tournaments[id] = value;
            }
        }
    }

    if (patch.broadcast !== undefined) {
        Object.assign(next.broadcast, sanitiseBroadcast(patch.broadcast));
    }

    if (patch.pages !== undefined) {
        const pages = patch.pages;
        if (!pages || typeof pages !== "object") fail("pages must be an object");
        if (pages.defaultTheme !== undefined) {
            if (!PAGE_THEME_IDS.includes(pages.defaultTheme)) fail("Unknown page theme");
            next.pages.defaultTheme = pages.defaultTheme;
        }
        if (pages.tournaments !== undefined) {
            if (!pages.tournaments || typeof pages.tournaments !== "object") fail("pages.tournaments must be an object");
            const ids = Object.keys(pages.tournaments);
            if (ids.length) {
                const found = await prisma.tournament.findMany({ where: { id: { in: ids } }, select: { id: true } });
                const known = new Set(found.map((t) => t.id));
                for (const id of ids) {
                    const value = pages.tournaments[id];
                    if (value === null) { delete next.pages.tournaments[id]; continue; }
                    if (!known.has(id)) fail(`Unknown tournament: ${id}`);
                    if (!PAGE_THEME_IDS.includes(value)) fail("Unknown page theme");
                    next.pages.tournaments[id] = value;
                }
            }
        }
    }

    await prisma.siteSettings.upsert({
        where: { id: ROW_ID },
        update: { settings: next },
        create: { id: ROW_ID, settings: next },
    });

    // Durable record of who changed what (pm2 logs rotate).
    eventService.trackEvent({
        userId: actorId,
        eventType: "auction_room_config_changed",
        page: "/site-settings",
        eventData: {
            defaultConfig: patch.defaultConfig,
            tournaments: patch.tournaments,
            broadcast: patch.broadcast,
            pages: patch.pages,
        },
    }).catch(() => {});

    return getAll();
};

module.exports = { resolveForTournament, resolvePageTheme, getAll, update, CONFIG_IDS, PAGE_THEME_IDS, BROADCAST_SCHEMA };
