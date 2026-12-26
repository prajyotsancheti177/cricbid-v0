const express = require('express');
const router = express.Router();

// Import all route modules
const userRouter = require('./userRoutes');
const tournamentRouter = require('./tournamentRoutes');
const teamRouter = require('./teamRoutes');
const playerRouter = require('./playerRoutes');
const playerProfileRouter = require('./playerProfileRoutes');
const auctionRouter = require('./auctionRoutes');
const whatsappRouter = require('./whatsappRoutes');
const eventRouter = require('./eventRoutes');
const auctionLogRouter = require('./auctionLogRoutes');
const backupRouter = require('./backupRoutes');
const matchRouter   = require('./matchRoutes');
const scoringRouter = require('./scoringRoutes');
const bookingRouter = require('./bookingRoutes');
const siteSettingsRouter = require('./siteSettingsRoutes');
const agentRequestRouter = require('./agentRequestRoutes');
const cricHeroesRouter = require('./cricHeroesRoutes');
const plannerRouter = require('./plannerRoutes');
const playerCardRouter = require('./playerCardRoutes');
const visibilityRouter = require('./visibilityRoutes');
const activityRouter = require('./activityRoutes');
const auctionRoomConfigRouter = require('./auctionRoomConfigRoutes');
const siteThemeRouter = require('./siteThemeRoutes');
const overlayLayoutRouter = require('./overlayLayoutRoutes');

// Mount routes with their base paths
router.use("/user", userRouter);
router.use("/tournament", tournamentRouter);
router.use("/team", teamRouter);
router.use("/player", playerRouter);
router.use("/player-profile", playerProfileRouter);
router.use("/auction", auctionRouter);
router.use("/whatsapp", whatsappRouter);
router.use("/event", eventRouter);
router.use("/auction-log", auctionLogRouter);
router.use("/backup", backupRouter);
router.use("/match", matchRouter);
router.use("/scoring", scoringRouter);
router.use("/booking", bookingRouter);
router.use("/site-settings", siteSettingsRouter);
router.use("/agent-request", agentRequestRouter);
router.use("/cricheroes", cricHeroesRouter);
router.use("/planner", plannerRouter);
router.use("/player-card", playerCardRouter);
router.use("/visibility", visibilityRouter);
router.use("/activity", activityRouter);
router.use("/auction-room-config", auctionRoomConfigRouter);
router.use("/site-theme", siteThemeRouter);
router.use("/overlay-layout", overlayLayoutRouter);

module.exports = router;
