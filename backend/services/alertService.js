/**
 * Operational alerts by email.
 *
 * Built after an auction on 4 December 2026 sent 418 notifications and every
 * one failed with "Authentication Error" — an expired Meta token. Nothing
 * surfaced it: the failures were recorded in whatsapp_log and nowhere else, not
 * even the pm2 error log, so the host ran a whole auction believing players
 * were being told they had been sold.
 *
 * Alerts here are of two kinds, kept apart on purpose:
 *
 *   BREAKAGE  — something is wrong and someone must act. Emailed at once.
 *   AWARENESS — something normal but notable happened. Emailed if rare,
 *               collected into a daily digest if not.
 *
 * The split is the whole point. An inbox where a third of the mail is routine
 * is an inbox nobody opens, and then the next 418-failure auction goes unseen
 * again. Anything high-volume (bids, page views, every sold player) is
 * deliberately excluded — see NEVER_ALERT.
 *
 * Mail goes over plain SMTP, so it works with a Gmail app password, SES SMTP or
 * anything else. With no SMTP configured an alert is printed to stderr in full
 * rather than dropped: an unsent alert must still be findable.
 */

const nodemailer = require('nodemailer');
const prisma = require('../db/prisma');

const TO = process.env.ALERT_EMAIL_TO || 'prajyotsancheti177@gmail.com';
const FROM = process.env.ALERT_EMAIL_FROM || process.env.SMTP_USER || TO;

/** One alert per kind per half hour: 418 failures must not mean 418 emails. */
const COOLDOWN_MS = 30 * 60 * 1000;
const lastSent = new Map();

/** A run of WhatsApp failures with no success between them. Reset by a success. */
const FAILURE_RUN_ALERT_AT = 5;
let consecutiveFailures = 0;

const IST = { timeZone: 'Asia/Kolkata' };
const ist = (d) => new Date(d || Date.now()).toLocaleString('en-IN', IST);

const smtpConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const transport = () => nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

// ─── Sending ─────────────────────────────────────────────────────────────────

/**
 * Send one alert, at most once per `key` per cooldown window.
 * Never throws: an alert that fails must not take down what it was reporting on.
 */
const notify = async ({ key, subject, body, force = false }) => {
    const now = Date.now();
    if (!force && now - (lastSent.get(key) || 0) < COOLDOWN_MS) return false;
    lastSent.set(key, now);

    if (!smtpConfigured()) {
        console.error(
            `[alert] NOT SENT — no SMTP configured. Set SMTP_HOST/SMTP_USER/SMTP_PASS.\n` +
            `[alert] would have emailed ${TO}: ${subject}\n${body}`
        );
        return false;
    }
    try {
        await transport().sendMail({ from: FROM, to: TO, subject, text: body });
        console.log(`[alert] emailed ${TO}: ${subject}`);
        return true;
    } catch (err) {
        console.error(`[alert] send failed (${err.message}) for: ${subject}\n${body}`);
        return false;
    }
};

// ─── Daily digest ────────────────────────────────────────────────────────────

const digestLines = [];

/** Queue a line for the daily digest instead of mailing it now. */
const digest = (line) => {
    digestLines.push(`${ist()} — ${line}`);
    if (digestLines.length > 500) digestLines.shift();   // a digest, not a log file
};

/** Mail everything queued since the last flush. Called by the daily job. */
const flushDigest = async (extraSections = []) => {
    const sections = extraSections.filter(Boolean);
    if (digestLines.length === 0 && sections.length === 0) {
        console.log('[alert] digest empty, nothing to send');
        return false;
    }
    const body =
        (sections.length ? sections.join('\n\n') + '\n\n' : '') +
        (digestLines.length
            ? `Activity since the last digest (${digestLines.length} item${digestLines.length === 1 ? '' : 's'}):\n\n` +
              digestLines.join('\n') + '\n'
            : 'No notable activity since the last digest.\n');

    digestLines.length = 0;
    return notify({ key: 'daily-digest', force: true, subject: `CricBid daily digest — ${new Date().toLocaleDateString('en-IN', IST)}`, body });
};

// ─── Burst detection ─────────────────────────────────────────────────────────

const windows = new Map();

/** How many times `key` has been seen in the last `windowMs`, counting this one. */
const burstCount = (key, windowMs) => {
    const now = Date.now();
    const hits = (windows.get(key) || []).filter(t => now - t < windowMs);
    hits.push(now);
    windows.set(key, hits);
    return hits.length;
};

// ─── WhatsApp ────────────────────────────────────────────────────────────────

/** Meta's wording for a dead or wrong credential, across its several forms. */
const isAuthFailure = (msg) => /authentication error|oauthexception|malformed access token|cannot parse access token|session has expired|code 190/i
    .test(String(msg || ''));

const onWhatsappLog = async (row) => {
    try {
        if (!row) return;
        if (row.status === 'success') { consecutiveFailures = 0; return; }
        consecutiveFailures += 1;

        if (isAuthFailure(row.errorMessage)) {
            await notify({
                key: 'whatsapp-auth',
                subject: 'CricBid ALERT: WhatsApp is not sending — credential rejected',
                body:
                    `WhatsApp messages are failing because Meta is rejecting the access token.\n` +
                    `EVERY message will fail until the token is replaced.\n\n` +
                    `Error      : ${row.errorMessage}\n` +
                    `First seen : ${ist(row.timestamp)} IST\n` +
                    `Message    : ${row.messageType}${row.templateName ? ` (${row.templateName})` : ''}\n` +
                    `Tournament : ${row.tournamentName || row.tournamentId || 'unknown'}\n\n` +
                    `Fix: generate a permanent System User token in Meta Business Suite\n` +
                    `(whatsapp_business_messaging + whatsapp_business_management, no expiry),\n` +
                    `set META_API_KEY in backend/.env, then: pm2 restart server-sql\n\n` +
                    `Nothing is queued — failed messages are not retried automatically.\n`,
            });
            return;
        }
        if (consecutiveFailures >= FAILURE_RUN_ALERT_AT) {
            await notify({
                key: 'whatsapp-failures',
                subject: `CricBid ALERT: ${consecutiveFailures} WhatsApp messages failed in a row`,
                body:
                    `${consecutiveFailures} WhatsApp messages have failed with no success in between.\n\n` +
                    `Latest error : ${row.errorMessage || '(none recorded)'}\n` +
                    `At           : ${ist(row.timestamp)} IST\n` +
                    `Message      : ${row.messageType}\n` +
                    `Tournament   : ${row.tournamentName || row.tournamentId || 'unknown'}\n`,
            });
        }
    } catch (err) {
        console.error('[alert] onWhatsappLog failed:', err.message);
    }
};

// ─── Registration ────────────────────────────────────────────────────────────

const REGISTRATION_BURST_AT = 5;
const REGISTRATION_WINDOW_MS = 10 * 60 * 1000;

/**
 * Registration refusals matter in bulk, not one at a time: a single duplicate
 * name is a person mistyping, five in ten minutes is the form being broken for
 * everyone. 78 NETWORK refusals across 14 people in November went unnoticed
 * because nothing counted them.
 */
const onRegistrationError = async ({ errorId, code, message, tournamentId, name } = {}) => {
    try {
        const n = burstCount(`reg:${code}`, REGISTRATION_WINDOW_MS);
        if (n < REGISTRATION_BURST_AT) { digest(`registration refused (${code}) for ${name || 'unknown'} — ${errorId}`); return; }

        let tournamentName = tournamentId;
        try {
            const t = tournamentId && await prisma.tournament.findUnique({ where: { id: tournamentId }, select: { name: true } });
            if (t?.name) tournamentName = t.name.trim();
        } catch { /* a name is a nicety, not a reason to lose the alert */ }

        await notify({
            key: `registration-${code}`,
            subject: `CricBid ALERT: ${n} registrations refused in 10 minutes (${code})`,
            body:
                `${n} player or team registrations have been refused in the last 10 minutes,\n` +
                `all with the same cause. People are probably failing to register right now.\n\n` +
                `Code       : ${code}\n` +
                `Message    : ${message || '(none)'}\n` +
                `Tournament : ${tournamentName || 'unknown'}\n` +
                `Latest ref : ${errorId}\n` +
                `At         : ${ist()} IST\n\n` +
                `NETWORK means the upload never reached the server — usually three required\n` +
                `photos on a weak mobile connection. The form keeps what they typed, but\n` +
                `nothing is queued and nothing retries beyond three attempts.\n`,
        });
    } catch (err) {
        console.error('[alert] onRegistrationError failed:', err.message);
    }
};

// ─── Tracked events ──────────────────────────────────────────────────────────

/**
 * High-volume events that must never alert. Listed explicitly so adding a new
 * rule can never accidentally turn one of these on: one auction is 10,000 bids.
 */
const NEVER_ALERT = new Set([
    'page_view', 'tournament_view', 'players_view', 'teams_view',
    'auction_bid_placed', 'auction_bid_undone', 'auction_player_sold',
    'auction_player_unsold', 'auction_player_selected', 'login', 'logout',
    'player_created', 'player_updated', 'tournament_updated', 'team_created',
    'team_updated', 'sheets_sync_applied', 'sheets_sync_exported',
]);

/**
 * What to say about each event worth saying something about.
 *
 *   mail   — email immediately
 *   digest — collect for the daily digest
 *   minCount / burst — only mail when it is happening in bulk
 */
const EVENT_RULES = {
    // Security.
    auction_host_refused: {
        mode: 'mail', key: 'auction-host-refused',
        subject: () => 'CricBid ALERT: someone was refused control of a live auction',
        detail: (d) => `An account tried to take the auctioneer seat and was refused.\n\n` +
            `Role      : ${d.role || 'unknown'}\n` +
            `Reason    : ${d.reason || 'unknown'}\n` +
            `IP        : ${d.ipAddress || 'unknown'}\n` +
            `Socket    : ${d.socketId || 'unknown'}\n\n` +
            `A player-role account once conducted three results in a live auction this way.\n` +
            `If this was not someone you know, check who holds the seat now.`,
    },

    // Auction lifecycle.
    auction_started: {
        mode: 'mail', key: 'auction-started',
        subject: () => 'CricBid: an auction has started',
        detail: (d) => `Auction started.\n\nAuctioneer: ${d.auctioneerUserId || 'unknown'}`,
    },
    auction_ended: {
        mode: 'mail', key: 'auction-ended',
        subject: () => 'CricBid: an auction has ended',
        detail: (d) => `Auction ended.\n\nAuctioneer: ${d.auctioneerUserId || 'unknown'}`,
    },
    auction_host_claimed: {
        mode: 'mail', key: 'auction-host-claimed',
        subject: () => 'CricBid: auctioneer seat claimed',
        detail: (d) => `Someone took control of the auction.\n\n` +
            `Role     : ${d.role || 'unknown'}\n` +
            `IP       : ${d.ipAddress || 'unknown'}\n` +
            `Seat was already active: ${d.wasActive ? 'yes' : 'no'}`,
    },
    auction_room_deleted: {
        mode: 'mail', key: 'auction-room-deleted',
        subject: () => 'CricBid: an auction room was deleted',
        detail: (d) => `An auction room was deleted.\n\nRole: ${d.role || 'unknown'}\nIP: ${d.ipAddress || 'unknown'}`,
    },

    // Destructive.
    tournament_deleted: {
        mode: 'mail', key: 'tournament-deleted',
        subject: (d) => `CricBid ALERT: tournament deleted — ${d.tournamentName || d.tournamentId || 'unknown'}`,
        detail: (d) => `A TOURNAMENT HAS BEEN DELETED. This is very hard to undo.\n\n` +
            `Name: ${d.tournamentName || 'unknown'}\nId  : ${d.tournamentId || 'unknown'}`,
    },
    team_deleted: {
        mode: 'mail', key: 'team-deleted',
        subject: (d) => `CricBid: team deleted — ${d.teamName || 'unknown'}`,
        detail: (d) => `A team was deleted.\n\nName: ${d.teamName || 'unknown'}\nId  : ${d.teamId || 'unknown'}`,
    },
    tournament_created: {
        mode: 'mail', key: 'tournament-created',
        subject: (d) => `CricBid: new tournament — ${(d.tournamentName || '').slice(0, 60) || 'unnamed'}`,
        detail: (d) => `A tournament was created.\n\nName: ${d.tournamentName || 'unnamed'}\nHost: ${d.hostId || 'unknown'}`,
    },

    // Bulk edits: only worth mailing when they are actually bulk.
    players_payment_verified: {
        mode: 'mail', key: 'bulk-verified', minCount: 5,
        subject: (d) => `CricBid: ${d.count} players marked payment-verified at once`,
        detail: (d) => `${d.count} players were marked as payment-verified in a single action.\n\n` +
            `Verified players enter the auction, so this decides who can be bid on.\n` +
            `This can be undone from the player history if it was not intended.`,
    },
    players_payment_unverified: {
        mode: 'mail', key: 'bulk-unverified', minCount: 5,
        subject: (d) => `CricBid: ${d.count} players moved back to pending at once`,
        detail: (d) => `${d.count} players were moved back to payment-pending in a single action.\n\n` +
            `They will not enter the auction until verified again.`,
    },
    players_resequenced: {
        mode: 'mail', key: 'resequenced', minCount: 25,
        subject: (d) => `CricBid: auction order changed for ${d.changed} players`,
        detail: (d) => `Auction serial numbers were regenerated.\n\nChanged: ${d.changed} of ${d.total}`,
    },
    players_unsold_reset: {
        mode: 'mail', key: 'unsold-reset',
        subject: () => 'CricBid: unsold players were reset',
        detail: (d) => `Unsold players were reset for another round.\n\n${JSON.stringify(d)}`,
    },

    // One at a time is routine; ten in five minutes is someone clearing a list.
    player_deleted: {
        mode: 'burst', key: 'players-deleted', burstAt: 10, windowMs: 5 * 60 * 1000,
        subject: (d, n) => `CricBid ALERT: ${n} players deleted in 5 minutes`,
        detail: (d, n) => `${n} players have been deleted in the last five minutes.\n\n` +
            `Most recent: ${d.playerName || d.playerId || 'unknown'}\n\n` +
            `If this was not deliberate, stop now — deletions are not in the undo history.`,
        digestLine: (d) => `player deleted: ${d.playerName || d.playerId}`,
    },
};

/** Who did it, for the body. Only looked up for events that actually alert. */
const actorLabel = async (userId) => {
    if (!userId) return 'unknown (not signed in, or not recorded)';
    try {
        const u = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, role: true } });
        return u ? `${u.name} <${u.email}> [${u.role}]` : `unknown user id ${userId}`;
    } catch { return `user id ${userId}`; }
};

const tournamentLabel = async (tournamentId, data = {}) => {
    if (data.tournamentName) return data.tournamentName.trim();
    if (!tournamentId) return 'unknown';
    try {
        const t = await prisma.tournament.findUnique({ where: { id: tournamentId }, select: { name: true } });
        return t?.name?.trim() || tournamentId;
    } catch { return tournamentId; }
};

/**
 * Called for every tracked event. Must stay O(1) for the ones that never
 * alert — one auction produces ten thousand bids and this sees all of them.
 */
const onEvent = async (row) => {
    try {
        if (!row || !row.eventType) return;
        if (NEVER_ALERT.has(row.eventType)) return;

        const rule = EVENT_RULES[row.eventType];
        if (!rule) return;

        const data = (row.eventData && typeof row.eventData === 'object') ? row.eventData : {};

        // Bulk-only rules stay quiet for single edits, but still leave a trace.
        if (rule.minCount && Number(data.count ?? data.changed ?? 0) < rule.minCount) {
            digest(`${row.eventType} (${data.count ?? data.changed ?? '?'}) in ${await tournamentLabel(row.tournamentId, data)}`);
            return;
        }

        let n = 1;
        if (rule.mode === 'burst') {
            n = burstCount(`ev:${row.eventType}`, rule.windowMs);
            if (n < rule.burstAt) {
                digest(rule.digestLine ? rule.digestLine(data) : `${row.eventType}`);
                return;
            }
        }

        const [who, where] = await Promise.all([actorLabel(row.userId), tournamentLabel(row.tournamentId, data)]);
        const body =
            `${rule.detail(data, n)}\n\n` +
            `── context ──\n` +
            `Tournament : ${where}\n` +
            `By         : ${who}\n` +
            `At         : ${ist(row.timestamp)} IST\n`;

        if (rule.mode === 'digest') { digest(`${rule.subject(data, n)} — ${where}`); return; }
        await notify({ key: rule.key, subject: `${rule.subject(data, n)}`, body });
    } catch (err) {
        console.error('[alert] onEvent failed:', err.message);
    }
};

module.exports = {
    notify, digest, flushDigest,
    onWhatsappLog, onRegistrationError, onEvent,
    isAuthFailure, smtpConfigured, burstCount,
    EVENT_RULES, NEVER_ALERT,
};
