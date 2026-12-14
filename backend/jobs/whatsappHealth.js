/**
 * Daily WhatsApp credential check.
 *
 * The reactive alert in alertService only fires once messages are already
 * failing — which, for a sold-player notification, means an auction is running
 * and the damage is being done live. Meta tokens lapse quietly, so this asks
 * once a day whether the credential still works and mails if it does not.
 *
 * On 4 December 2026 the token had been dead since late November. This job
 * would have said so on the first morning after it lapsed, with no auction in
 * progress and plenty of time to replace it.
 */

const cron = require("node-cron");
const whatsappService = require("../services/whatsappService");
const alertService = require("../services/alertService");

async function checkWhatsappCredential({ quiet = false } = {}) {
    const res = await whatsappService.checkCredentials();

    if (res.ok) {
        if (!quiet) console.log(`[whatsappHealth] credential OK (${res.name || 'unnamed'} / ${res.phone || 'no number'})`);
        return res;
    }

    console.error(`[whatsappHealth] credential FAILING: ${res.error} (status ${res.status}, code ${res.code})`);
    await alertService.notify({
        key: 'whatsapp-token',
        subject: 'CricBid ALERT: WhatsApp token is not working',
        body:
            `The daily check could not authenticate with Meta. WhatsApp messages\n` +
            `will fail for every player and team until this is fixed.\n\n` +
            `Error  : ${res.error}\n` +
            `Status : ${res.status}\n` +
            `Code   : ${res.code}\n` +
            `Checked: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST\n\n` +
            `Fix: generate a permanent System User token in Meta Business Suite\n` +
            `(whatsapp_business_messaging + whatsapp_business_management, no expiry),\n` +
            `set META_API_KEY in backend/.env, then: pm2 restart server-sql\n\n` +
            `No auction is necessarily running right now — this is the early warning.\n`,
    });
    return res;
}

/** Check once at startup, so a bad token is caught on deploy rather than a day later. */
async function runOnce() {
    try {
        await checkWhatsappCredential();
    } catch (err) {
        console.error('[whatsappHealth] check threw:', err.message);
    }
}

/** Daily at 08:30 IST (03:00 UTC) — before a weekend auction day gets going. */
function scheduleWhatsappHealth() {
    cron.schedule("0 3 * * *", async () => {
        console.log("[whatsappHealth] running scheduled credential check...");
        try {
            await checkWhatsappCredential();
        } catch (err) {
            console.error('[whatsappHealth] scheduled check threw:', err.message);
        }
    });
    console.log("[whatsappHealth] daily credential check scheduled (03:00 UTC)");
}

module.exports = { checkWhatsappCredential, runOnce, scheduleWhatsappHealth };
