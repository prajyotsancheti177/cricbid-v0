const overlayLayoutService = require("../services/overlayLayoutService");
const eventService = require("../services/eventService");
const { sendSuccess, sendError } = require("../utils");

const fail = (res, error, fallback) =>
    sendError(res, error.status || 500, error.status ? error.message : fallback, error);

// The actor is always the session's user (req.userId); a body userId is ignored.
const audit = (req, eventType, layout) => {
    eventService.trackEvent({
        userId: req.userId,
        tournamentId: req.body?.tournamentId,
        eventType,
        eventData: layout ? { layoutId: layout.id, name: layout.name } : { layoutId: req.body?.layoutId },
        sessionId: "server",
        page: "overlay-builder",
    }).catch(() => {});
};

/**
 * Tell any open OBS source for this tournament that a layout changed, so it
 * redraws without a refresh. The overlay also polls, so a missed push only
 * delays the change by a few seconds.
 */
const pushLayout = (req, layout) => {
    const io = req.app.get("io");
    if (!io || !layout) return;
    io.of("/auction").to(String(layout.tournamentId)).emit("overlay:custom_layout", {
        publicKey: layout.publicKey,
        updatedAt: layout.updatedAt,
    });
};

const list = async (req, res) => {
    try {
        return sendSuccess(res, 200, "Overlays", await overlayLayoutService.list(req.body.tournamentId));
    } catch (error) {
        return fail(res, error, "Failed to list overlays");
    }
};

const get = async (req, res) => {
    try {
        return sendSuccess(res, 200, "Overlay", await overlayLayoutService.get(req.body.tournamentId, req.body.layoutId));
    } catch (error) {
        return fail(res, error, "Failed to load overlay");
    }
};

const create = async (req, res) => {
    try {
        const { tournamentId, name, width, height, widgets, theme } = req.body || {};
        const layout = await overlayLayoutService.create({ tournamentId, name, width, height, widgets, theme, userId: req.userId });
        audit(req, "overlay_layout_created", layout);
        return sendSuccess(res, 201, "Overlay created", layout);
    } catch (error) {
        return fail(res, error, "Failed to create overlay");
    }
};

const update = async (req, res) => {
    try {
        const { tournamentId, layoutId, name, width, height, widgets, theme } = req.body || {};
        const layout = await overlayLayoutService.update({ tournamentId, layoutId, name, width, height, widgets, theme, userId: req.userId });
        pushLayout(req, layout);
        return sendSuccess(res, 200, "Overlay saved", layout);
    } catch (error) {
        return fail(res, error, "Failed to save overlay");
    }
};

const duplicate = async (req, res) => {
    try {
        const layout = await overlayLayoutService.duplicate({ ...req.body, userId: req.userId });
        audit(req, "overlay_layout_created", layout);
        return sendSuccess(res, 201, "Overlay duplicated", layout);
    } catch (error) {
        return fail(res, error, "Failed to duplicate overlay");
    }
};

const remove = async (req, res) => {
    try {
        await overlayLayoutService.remove({ tournamentId: req.body.tournamentId, layoutId: req.body.layoutId });
        audit(req, "overlay_layout_deleted");
        return sendSuccess(res, 200, "Overlay deleted", null);
    } catch (error) {
        return fail(res, error, "Failed to delete overlay");
    }
};

const rotateKey = async (req, res) => {
    try {
        const layout = await overlayLayoutService.rotateKey({ tournamentId: req.body.tournamentId, layoutId: req.body.layoutId, userId: req.userId });
        audit(req, "overlay_layout_link_reset", layout);
        return sendSuccess(res, 200, "New OBS link created", layout);
    } catch (error) {
        return fail(res, error, "Failed to reset the link");
    }
};

const upload = async (req, res) => {
    try {
        const file = req.file;
        if (!file) return sendError(res, 400, "No file received");
        const url = file.location || `/uploads/${file.filename}`;
        return sendSuccess(res, 201, "Uploaded", {
            url,
            kind: file.mimetype.startsWith("video/") ? "video" : "image",
            name: file.originalname,
            size: file.size,
        });
    } catch (error) {
        return fail(res, error, "Upload failed");
    }
};

// Public: what an OBS browser source renders, found by its random key.
const feed = async (req, res) => {
    try {
        return sendSuccess(res, 200, "Overlay feed", await overlayLayoutService.feed(req.body?.key));
    } catch (error) {
        return fail(res, error, "Failed to load overlay");
    }
};

module.exports = { list, get, create, update, duplicate, remove, rotateKey, upload, feed };
