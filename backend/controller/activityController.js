const activityService = require("../services/activityService");
const { sendSuccess, sendError } = require("../utils");

/**
 * GET /api/activity/feed
 * Recent site activity, newest first.
 * Query: limit (1-200), before (ISO date, for paging), tournamentId
 */
const getFeed = async (req, res) => {
    try {
        const { limit, before, tournamentId } = req.query;
        const items = await activityService.getFeed({
            limit: limit ? Number(limit) : undefined,
            before: before || undefined,
            tournamentId: tournamentId || undefined,
        });
        return sendSuccess(res, 200, "Activity feed fetched", { items, count: items.length });
    } catch (error) {
        return sendError(res, 500, "Could not fetch the activity feed", error);
    }
};

/**
 * GET /api/activity/stats
 * Live auction money, team purses and registration counts.
 */
const getStats = async (req, res) => {
    try {
        const stats = await activityService.getStats();
        return sendSuccess(res, 200, "Activity stats fetched", stats);
    } catch (error) {
        return sendError(res, 500, "Could not fetch activity stats", error);
    }
};

/**
 * GET /api/activity/summary
 * Feed and stats together, so the phone does one round trip on a cold start
 * and on each background refresh.
 */
const getSummary = async (req, res) => {
    try {
        const [items, stats] = await Promise.all([
            activityService.getFeed({ limit: Number(req.query.limit) || 30 }),
            activityService.getStats(),
        ]);
        return sendSuccess(res, 200, "Activity summary fetched", { items, ...stats });
    } catch (error) {
        return sendError(res, 500, "Could not fetch the activity summary", error);
    }
};

module.exports = { getFeed, getStats, getSummary };
