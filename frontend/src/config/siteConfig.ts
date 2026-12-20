/**
 * The site's own hostnames, in one place.
 *
 * Before the move to cric-bid.com these strings were written out in 46 files
 * and 154 places, so changing the domain meant finding every one of them. The
 * canonical tags, the share links in WhatsApp messages, the PDF footers and the
 * legal pages all have to agree, and any that disagree are a bug nobody notices
 * until a link is already in someone's hand.
 *
 * Anything that needs the site's address imports it from here. The API base is
 * the one value that also takes an environment override, because it already
 * had one (VITE_API_URL) and dev builds depend on pointing it elsewhere.
 */

/** Bare hostname, no scheme. For display — PDF footers, short share codes. */
export const SITE_DOMAIN = "cric-bid.com";

/** Canonical origin. www 301s here, so this is what every tag must say. */
export const SITE_ORIGIN = `https://${SITE_DOMAIN}`;

/** The scoring app, served from its own subdomain off the same box. */
export const SCORING_ORIGIN = `https://scoring.${SITE_DOMAIN}`;
