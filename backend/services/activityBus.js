/**
 * Live fan-out of activity events to the admin dashboard and the Android app.
 *
 * Domain events are tracked from services that have no `req`, so the usual
 * `req.app.get("io")` route is not available to them. This holds the one io
 * reference instead, set once at boot, and `eventService.trackEvent` publishes
 * into it right beside the existing `alertService.onEvent` call — a single hook
 * that catches every domain event regardless of which controller wrote it.
 *
 * Subscribers sit in the `activity` room, which is admin-only: see
 * `sockets/activitySocket.js`. Joining is what gets checked, so nothing here
 * needs to re-authorise on every publish.
 */

const activityService = require("./activityService");

let io = null;

/** Wire the Socket.io server in. Called once from server/index.js. */
const setIO = (instance) => {
    io = instance;
};

/**
 * Broadcast one stored event, if it is one the feed shows.
 *
 * Fire-and-forget by contract: this runs inside the event write path, so it
 * must never throw and never delay the write. A dashboard that misses one
 * update recovers on its next fetch; an auction that stalls does not.
 *
 * @param {Object} row - the created user_event row
 * @returns {void}
 */
const publish = (row) => {
    try {
        if (!io || !row) return;
        if (!activityService.FEED_EVENTS.includes(row.eventType)) return;

        const item = activityService.shape(row);
        if (item) io.to("activity").emit("activity:new", item);
    } catch (_) {
        // Deliberately silent: see above.
    }
};

module.exports = { setIO, publish };
