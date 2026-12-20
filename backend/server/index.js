const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const db = require("../db/index.js");
const app = express();
const config = require("../config/index.js");
const cors = require("cors");
const router = require("../routes/index.js");

// Create HTTP server wrapper for Socket.io
const server = http.createServer(app);

// Initialize Socket.io with CORS
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for development
    methods: ["GET", "POST"]
  }
});

// Trust proxy to get real client IP when behind Nginx/Load Balancer
app.set('trust proxy', true);

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

app.use("/api", router);
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Expose io to controllers (scoringController uses req.app.get("io"))
app.set("io", io);

// Import and initialize auction socket handlers
const initAuctionSockets = require("../sockets/auctionSocket");
initAuctionSockets(io);

// Scoring live-update rooms (scoring:<matchId>)
const initScoringSockets = require("../sockets/scoringSocket");
initScoringSockets(io);

// Live site activity for the admin dashboard and the Android app. The room
// is admin-only and checks that on join; activityBus publishes into it from
// eventService, which has no req of its own.
const initActivitySockets = require("../sockets/activitySocket");
initActivitySockets(io);
require("../services/activityBus").setIO(io);

// Import and initialize ip_geo_cache TTL cleanup job
const { runOnce: runGeoCleanupOnce, scheduleGeoCleanup } = require("../jobs/geoCleanup");

// Daily CricHeroes stats enrichment (06:00) — no-op unless enabled in .env
const { scheduleCricHeroesSync } = require("../jobs/cricHeroesSync");
const { runOnce: runWhatsappHealthOnce, scheduleWhatsappHealth } = require("../jobs/whatsappHealth");
const { scheduleInfraHealth } = require("../jobs/infraHealth");
const alertService = require("../services/alertService");

// Use server.listen instead of app.listen for Socket.io
server.listen(config.port, async () => {
  console.log(`Server listening on port ${config.port}`);
  console.log("Socket.io initialized for real-time auction");

  // Bring back any auction that was mid-lot when this process last stopped, so
  // a restart, deploy or crash does not lose the player on the block.
  try {
    const auctionStateManager = require("../services/auctionStateManager");
    await auctionStateManager.restoreFromDatabase();
  } catch (err) {
    console.error("[auction] restore on boot failed:", err.message);
    // Live auction state lives in memory; if it cannot be restored, the lot on
    // the block at the last stop is gone and nobody would otherwise know.
    alertService.notify({
      key: 'auction-restore-failed',
      subject: 'CricBid ALERT: auction state could not be restored on boot',
      body:
        `The backend restarted but failed to restore saved auction state.\n\n` +
        `Error: ${err.message}\n` +
        `At   : ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST\n\n` +
        `Any auction that was mid-lot has lost the player on the block and the\n` +
        `current bid. Check the auction room before resuming.\n`,
    }).catch(() => {});
  }

  // Sample the live active-user count once a minute for the counter's sparkline
  require("../services/presenceService").startHistorySampling();

  // Run a one-time cleanup to clear any backlog, then schedule the daily job
  await runGeoCleanupOnce();
  scheduleGeoCleanup();

  // Pull CricHeroes profiles/stats for registered players once a day. Not run
  // at startup — it is hundreds of outbound calls and a restart loop would
  // repeat them.
  scheduleCricHeroesSync();

  // Catch a lapsed WhatsApp token at boot, then once a day after that.
  runWhatsappHealthOnce();
  scheduleWhatsappHealth();
  scheduleInfraHealth();

  // A restart is worth knowing about: live auction state is held in memory and
  // does not survive one, and the auctioneer seat empties on every boot.
  alertService.notify({
    key: 'backend-restarted',
    subject: 'CricBid: backend restarted',
    body:
      `The CricBid backend has started.\n\n` +
      `At  : ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST\n` +
      `Port: ${config.port}\n\n` +
      `In-memory auction state was cleared and the auctioneer seat is now empty.\n` +
      `If an auction was running, whoever was conducting it must claim the seat again.\n`,
  }).catch(() => {});
});

