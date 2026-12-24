const crypto = require('crypto');

/**
 * Authentication for the wall dashboard.
 *
 * The V27 wall display is a machine with no session: it polls one read-only
 * endpoint every 60s from the Mac on the LAN. Rather than park a 90-day
 * human session token on a wall-mounted phone, it presents a shared secret
 * that is scoped to reading the activity summary and nothing else.
 *
 * Same shape as runnerAuth.js, and fails closed the same way: with no
 * DASHBOARD_TOKEN configured, hasDashboardToken() is always false, so
 * deploying this opens no unauthenticated door.
 */

/** Constant-time compare, so a wrong token cannot be found a byte at a time. */
const sameSecret = (a, b) => {
    const left = Buffer.from(String(a || ''), 'utf8');
    const right = Buffer.from(String(b || ''), 'utf8');
    if (left.length !== right.length || left.length === 0) return false;
    return crypto.timingSafeEqual(left, right);
};

/**
 * True only when a correct token is presented AND one is configured.
 * Returns a boolean rather than acting as middleware, because the caller
 * falls back to the normal admin session guard when this is false.
 */
const hasDashboardToken = (req) => {
    const expected = process.env.DASHBOARD_TOKEN;
    if (!expected) return false;
    return sameSecret(req.headers['x-dashboard-token'], expected);
};

module.exports = { hasDashboardToken };
