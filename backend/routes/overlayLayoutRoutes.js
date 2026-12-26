const express = require('express');
const overlayLayoutController = require('../controller/overlayLayoutController');
const { authMiddleware, roleMiddleware } = require('../utils/authMiddleware');
const { requireTournamentAccess } = require('../utils/tournamentAccess');
const { requireVisible } = require('../utils/requireVisible');
const { overlayMediaUpload } = require('../utils/overlayMediaUpload');
const { sendError } = require('../utils');

const overlayLayoutRouter = express.Router();

// Public: an OBS browser source loads its overlay by the layout's random key.
// The feed carries names, photos, prices and purses only, never contact data.
overlayLayoutRouter.post("/feed", overlayLayoutController.feed);

// Everything else is the builder: a host of this tournament, with the
// Overlay builder tab visible to their role. Every service call also checks
// that the layout belongs to the tournament named in the body.
const guard = [
    authMiddleware,
    roleMiddleware(['boss', 'super_user', 'tournament_host']),
    requireVisible("page.workspace.overlayBuilder"),
];

// The upload names its tournament in the query string, so access is checked
// before multer stores anything; multer errors (too large, wrong type) answer
// as JSON rather than Express's HTML page.
const receiveFile = (req, res, next) => {
    overlayMediaUpload.single("file")(req, res, (err) => {
        if (!err) return next();
        const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400);
        const message = err.code === 'LIMIT_FILE_SIZE' ? 'That file is over 60 MB' : (err.message || 'Upload failed');
        return sendError(res, status, message, err);
    });
};

overlayLayoutRouter.post("/list", ...guard, requireTournamentAccess, overlayLayoutController.list);
overlayLayoutRouter.post("/get", ...guard, requireTournamentAccess, overlayLayoutController.get);
overlayLayoutRouter.post("/create", ...guard, requireTournamentAccess, overlayLayoutController.create);
overlayLayoutRouter.post("/update", ...guard, requireTournamentAccess, overlayLayoutController.update);
overlayLayoutRouter.post("/duplicate", ...guard, requireTournamentAccess, overlayLayoutController.duplicate);
overlayLayoutRouter.post("/delete", ...guard, requireTournamentAccess, overlayLayoutController.remove);
overlayLayoutRouter.post("/rotate-key", ...guard, requireTournamentAccess, overlayLayoutController.rotateKey);
overlayLayoutRouter.post("/upload", ...guard, requireTournamentAccess, receiveFile, overlayLayoutController.upload);

module.exports = overlayLayoutRouter;
