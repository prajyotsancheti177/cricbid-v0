/**
 * Daily infrastructure check, delivered as one digest email.
 *
 * These are slow-moving facts — disk, database size, certificate expiry — and
 * none of them is worth its own email. They go out together once a day, with
 * the day's queued activity lines, so there is exactly one routine email to
 * read and anything urgent arrives separately.
 *
 * The thresholds are deliberately dull. The point is to notice the week before
 * the disk fills, not to page anyone.
 */

const cron = require("node-cron");
const fs = require("fs");
const { execFile } = require("child_process");
const tls = require("tls");
const prisma = require("../db/prisma");
const alertService = require("../services/alertService");
const config = require("../config");

const DISK_WARN_PCT = 80;
const SHEETS_STALE_DAYS = 30;
const CERT_WARN_DAYS = 14;

const run = (cmd, args) => new Promise((resolve) => {
    execFile(cmd, args, { timeout: 10000 }, (err, stdout) => resolve(err ? '' : String(stdout)));
});

/** Disk use of the root filesystem. */
async function checkDisk() {
    const out = await run('df', ['-P', '/']);
    const line = out.split('\n')[1] || '';
    const m = line.split(/\s+/);
    const pct = Number(String(m[4] || '').replace('%', ''));
    if (!pct) return { line: 'disk      : could not read df', urgent: false };
    return {
        line: `disk      : ${pct}% used of ${m[1] ? (Number(m[1]) / 1048576).toFixed(1) + ' GB' : 'unknown'}`,
        urgent: pct >= DISK_WARN_PCT,
        urgentText: `Disk is ${pct}% full — above the ${DISK_WARN_PCT}% threshold. Uploads and Postgres both write here.`,
    };
}

/** Database size, and the biggest tables. user_event was 285 MB of 424 MB once. */
async function checkDatabase() {
    try {
        // Cast every system column to text: pg_class.relname is of type `name`,
        // which the Prisma driver adapter cannot deserialize, and pg_database_size
        // is a bigint that would not survive JSON.
        const [size] = await prisma.$queryRawUnsafe(`SELECT pg_size_pretty(pg_database_size(current_database()))::text AS pretty`);
        const top = await prisma.$queryRawUnsafe(`
            SELECT c.relname::text AS relname, pg_size_pretty(pg_total_relation_size(c.oid))::text AS pretty
            FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind = 'r'
            ORDER BY pg_total_relation_size(c.oid) DESC LIMIT 3`);
        return {
            line: `database  : ${size.pretty} (largest: ${top.map(t => `${t.relname} ${t.pretty}`).join(', ')})`,
            urgent: false,
        };
    } catch (err) {
        return { line: `database  : SIZE CHECK FAILED — ${err.message}`, urgent: true, urgentText: `Could not read database size: ${err.message}` };
    }
}

/** A plain connectivity check, so a dead database is reported rather than inferred. */
async function checkDatabaseReachable() {
    try {
        await prisma.$queryRawUnsafe('SELECT 1');
        return { line: 'db connect: ok', urgent: false };
    } catch (err) {
        return {
            line: `db connect: FAILED — ${err.message}`,
            urgent: true,
            urgentText: `The backend cannot reach Postgres: ${err.message}\nNothing on the site will work until this is fixed.`,
        };
    }
}

/** Ubuntu writes this file when a restart is needed for applied updates. */
async function checkRebootRequired() {
    const needed = fs.existsSync('/var/run/reboot-required');
    return { line: `reboot    : ${needed ? 'REQUIRED (pending kernel/security updates)' : 'not needed'}`, urgent: false };
}

/** Google Sheets sync has shown no event since September — stale or unused. */
async function checkSheetsSync() {
    try {
        const last = await prisma.userEvent.findFirst({
            where: { eventType: { in: ['sheets_sync_applied', 'sheets_sync_exported'] } },
            orderBy: { timestamp: 'desc' }, select: { timestamp: true },
        });
        if (!last) return { line: 'sheets    : no sync ever recorded', urgent: false };
        const days = Math.floor((Date.now() - last.timestamp.getTime()) / 86400000);
        return { line: `sheets    : last sync ${days} days ago (${last.timestamp.toISOString().slice(0, 10)})${days > SHEETS_STALE_DAYS ? ' — stale' : ''}`, urgent: false };
    } catch (err) {
        return { line: `sheets    : check failed — ${err.message}`, urgent: false };
    }
}

/** TLS certificate expiry for the public host. */
function checkCertificate(host = new URL(config.appUrl).hostname) {
    return new Promise((resolve) => {
        const socket = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => {
            const cert = socket.getPeerCertificate();
            socket.end();
            if (!cert || !cert.valid_to) return resolve({ line: 'ssl       : could not read certificate', urgent: false });
            const days = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
            resolve({
                line: `ssl       : ${days} days left (expires ${new Date(cert.valid_to).toISOString().slice(0, 10)})`,
                urgent: days <= CERT_WARN_DAYS,
                urgentText: `The TLS certificate for ${host} expires in ${days} days. Renewal is normally automatic — check certbot.`,
            });
        });
        socket.on('error', (e) => resolve({ line: `ssl       : check failed — ${e.message}`, urgent: false }));
        socket.on('timeout', () => { socket.destroy(); resolve({ line: 'ssl       : check timed out', urgent: false }); });
    });
}

/**
 * Run every check, mail anything urgent on its own, and send the digest.
 */
async function runChecks() {
    const results = await Promise.all([
        checkDatabaseReachable(),
        checkDisk(),
        checkDatabase(),
        checkRebootRequired(),
        checkSheetsSync(),
        checkCertificate(),
    ]);

    for (const r of results) console.log(`[infraHealth] ${r.line}`);

    const urgent = results.filter(r => r.urgent);
    for (const u of urgent) {
        await alertService.notify({
            key: `infra-${u.line.split(':')[0].trim()}`,
            subject: `CricBid ALERT: ${u.line.split(':')[0].trim()} needs attention`,
            body: `${u.urgentText}\n\nAll checks at ${new Date().toISOString()}:\n\n${results.map(r => '  ' + r.line).join('\n')}\n`,
        });
    }

    await alertService.flushDigest([
        `Server and database, checked ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST:\n\n` +
        results.map(r => '  ' + r.line).join('\n') +
        (urgent.length ? `\n\n${urgent.length} of these needed attention and were emailed separately.` : '\n\nNothing needs attention.'),
    ]);

    return results;
}

/** Daily at 08:35 IST (03:05 UTC), just after the WhatsApp token check. */
function scheduleInfraHealth() {
    cron.schedule("5 3 * * *", async () => {
        console.log('[infraHealth] running daily checks...');
        try { await runChecks(); } catch (err) { console.error('[infraHealth] threw:', err.message); }
    });
    console.log('[infraHealth] daily infrastructure digest scheduled (03:05 UTC)');
}

module.exports = { runChecks, scheduleInfraHealth, checkDisk, checkCertificate, checkSheetsSync };
