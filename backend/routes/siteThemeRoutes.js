const express = require('express');
const siteThemeController = require('../controller/siteThemeController');
const siteThemeRouter = express.Router();

// Both public: the tournament pages they serve are public and mostly viewed
// signed out. Choosing a theme is boss-only, through
// /api/auction-room-config/update (the `pages` field).
siteThemeRouter.post("/resolve", siteThemeController.resolve);
siteThemeRouter.post("/summary", siteThemeController.summary);

module.exports = siteThemeRouter;
