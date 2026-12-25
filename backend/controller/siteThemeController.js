const auctionRoomConfigService = require("../services/auctionRoomConfigService");
const siteThemeService = require("../services/siteThemeService");
const { resolveOptionalUser } = require("../utils/tournamentAccess");
const { sendSuccess, sendError } = require("../utils");

// Public: which page theme the tournament pages should render. Without a
// tournamentId it answers for the tournament list (the site-wide default).
const resolve = async (req, res) => {
    try {
        const { tournamentId } = req.body || {};
        const data = await auctionRoomConfigService.resolvePageTheme(tournamentId);
        return sendSuccess(res, 200, "Page theme resolved", data);
    } catch (error) {
        // The client falls back to the classic pages on any failure.
        return sendError(res, 500, "Failed to resolve page theme", error);
    }
};

// Public: aggregate figures for the tournament list.
const summary = async (req, res) => {
    try {
        const viewer = await resolveOptionalUser(req);
        const data = await siteThemeService.summarise(req.body?.tournamentIds, viewer);
        return sendSuccess(res, 200, "Tournament summary", data);
    } catch (error) {
        return sendError(res, 500, "Failed to summarise tournaments", error);
    }
};

module.exports = { resolve, summary };
