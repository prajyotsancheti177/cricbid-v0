const express = require('express');
const auctionRoomConfigController = require('../controller/auctionRoomConfigController');
const { authMiddleware, roleMiddleware } = require('../utils/authMiddleware');
const auctionRoomConfigRouter = express.Router();

// Public — the room and its overlays need to know which configuration to render,
// and viewers are often not signed in. Returns only that one tournament's choice.
auctionRoomConfigRouter.post("/resolve", auctionRoomConfigController.resolve);

// Boss only — choosing and editing configurations. Not super_user: this changes
// how live auctions behave across the site.
auctionRoomConfigRouter.post("/get", authMiddleware, roleMiddleware(['boss']), auctionRoomConfigController.getAll);
auctionRoomConfigRouter.post("/update", authMiddleware, roleMiddleware(['boss']), auctionRoomConfigController.update);

module.exports = auctionRoomConfigRouter;
