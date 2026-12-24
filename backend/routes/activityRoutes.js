const express = require('express');
const activityController = require('../controller/activityController');
const { authMiddleware, roleMiddleware } = require('../utils/authMiddleware');
const { hasDashboardToken } = require('../utils/dashboardAuth');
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

/**
 * `/summary` has a second reader: the V27 wall dashboard, a machine with no
 * session. It presents DASHBOARD_TOKEN instead and may read this one route —
 * not /feed, not /stats. Unconfigured or wrong token falls through via
 * next('route') to the ordinary admin guard below, so the token can only ever
 * add a reader, never remove the session check.
 */
activityRouter.get("/summary", (req, res, next) => {
    if (!hasDashboardToken(req)) return next('route');
    return activityController.getSummary(req, res);
});
activityRouter.get("/summary", adminOnly, activityController.getSummary);

module.exports = activityRouter;
