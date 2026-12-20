const express = require('express');
const activityController = require('../controller/activityController');
const { authMiddleware, roleMiddleware } = require('../utils/authMiddleware');
const activityRouter = express.Router();

/**
 * Site-wide activity: every tournament's registrations, teams and sale prices
 * in one feed. That is the same blast radius as `/api/event/analytics`, so it
 * carries the same guard — being signed in is not enough, because every Google
 * sign-in creates a `player`.
 *
 * `requireTournamentAccess` is deliberately not mounted: these routes are not
 * scoped to a tournament, and boss/super_user is already the narrower check.
 */
const adminOnly = [authMiddleware, roleMiddleware(['boss', 'super_user'])];

activityRouter.get("/feed", adminOnly, activityController.getFeed);
activityRouter.get("/stats", adminOnly, activityController.getStats);
activityRouter.get("/summary", adminOnly, activityController.getSummary);

module.exports = activityRouter;
