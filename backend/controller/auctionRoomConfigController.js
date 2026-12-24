const auctionRoomConfigService = require("../services/auctionRoomConfigService");
const { sendSuccess, sendError } = require("../utils");

// Public: every viewer, auctioneer and overlay of a room asks which room to render.
const resolve = async (req, res) => {
    try {
        const { tournamentId } = req.body || {};
        const data = await auctionRoomConfigService.resolveForTournament(tournamentId);
        return sendSuccess(res, 200, "Auction room configuration resolved", data);
    } catch (error) {
        // Never strand a room: on any failure the client falls back to classic.
        return sendError(res, 500, "Failed to resolve auction room configuration", error);
    }
};

const getAll = async (req, res) => {
    try {
        const data = await auctionRoomConfigService.getAll();
        return sendSuccess(res, 200, "Auction room configurations fetched", data);
    } catch (error) {
        return sendError(res, 500, "Failed to fetch auction room configurations", error);
    }
};

const update = async (req, res) => {
    try {
        // The actor is the session's user; a body userId is ignored.
        const { userId: _ignored, ...patch } = req.body || {};
        const data = await auctionRoomConfigService.update(patch, req.userId);
        return sendSuccess(res, 200, "Auction room configuration saved", data);
    } catch (error) {
        return sendError(res, error.statusCode || 500, error.message || "Failed to save", error);
    }
};

module.exports = { resolve, getAll, update };
