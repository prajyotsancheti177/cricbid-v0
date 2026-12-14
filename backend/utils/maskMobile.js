const { canManageAnything } = require('./tournamentAccess');

/**
 * Hides players' phone numbers from anyone who is not a host or admin.
 *
 * Done here rather than in the browser because the player and team endpoints
 * are public: a number hidden only on screen is still in the response.
 *
 * The viewer's role comes from `req.viewerRole`, which requireTournamentVisible
 * reads from the session. Signed out, expired or missing all count as "may not
 * see", so a route that forgets the guard hides numbers instead of leaking them.
 */

/**
 * "9876543221" -> "98••••••21". Only the last ten digits count, so a "+91"
 * prefix is not what shows as the first two. Four digits or fewer are hidden
 * completely.
 */
const maskMobile = (mobile) => {
    if (mobile === null || mobile === undefined || mobile === '') return mobile;
    const digits = String(mobile).replace(/\D/g, '').slice(-10);
    if (digits.length <= 4) return '•'.repeat(digits.length || 1);
    return digits.slice(0, 2) + '•'.repeat(digits.length - 4) + digits.slice(-2);
};

/** One serialized player, or a list of them, as this request may see it. */
const playersForViewer = (req, players) => {
    if (!players || canManageAnything(req.viewerRole)) return players;
    const hide = (p) => (p ? { ...p, mobile: maskMobile(p.mobile) } : p);
    return Array.isArray(players) ? players.map(hide) : hide(players);
};

/**
 * For the live auction feed, which is broadcast to the whole room at once and
 * so cannot vary by viewer. No auction screen or overlay shows a phone number,
 * so it is left out altogether. These copy: the auction keeps the full record
 * in memory, which the WhatsApp messages need.
 */
const playerWithoutPhone = (player) => {
    if (!player || typeof player !== 'object') return player;
    const { mobile, ...rest } = player;
    return rest;
};

const teamWithoutPhones = (team) => {
    if (!team || typeof team !== 'object') return team;
    const out = { ...team };
    if (team.owner && typeof team.owner === 'object') {
        const { mobile, ...owner } = team.owner;
        out.owner = owner;
    }
    if (Array.isArray(team.players)) out.players = team.players.map(playerWithoutPhone);
    return out;
};

module.exports = { maskMobile, playersForViewer, playerWithoutPhone, teamWithoutPhones };
