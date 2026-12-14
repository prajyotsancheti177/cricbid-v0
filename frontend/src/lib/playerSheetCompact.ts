/**
 * Template 2 — "Compact grid".
 *
 * A dense player sheet in the CricBid house theme. Where template 1
 * ("Showcase cards") carries 12 large cards on a dark maroon page, this one
 * carries 45 slim rows in the site's own violet-on-near-black palette, and
 * shows only the five fields someone holding the paper actually uses: serial
 * number, name, phone, skill, photo.
 *
 * The point is paper. One A4 sheet holds the squad plus room to spare, so a
 * team never spills onto a second page and the unsold list stops being ten.
 *
 * Both marks are on every page: the tournament's own logo leads the header,
 * and the CricBid trophy signs the footer.
 *
 * Everything here has to survive html2canvas, which is a subset of CSS:
 * linear/radial gradients, box-shadow and text-shadow render; clip-path,
 * filter and backdrop-filter do not. The angular, lit look is therefore built
 * from gradients and borders, never from clip-path.
 */

import type { RawPlayer } from "./exportPlayerCardsPdf";
import cricbidLogoUrl from "@/assets/logo.webp";

export const COMPACT_STYLE_ID = "pcs-player-sheet-compact-style";

/**
 * How tightly the rows pack. The skill and phone share one line in both, so
 * the difference is column count and type size, not information.
 *
 *  - "comfortable" 3 columns x 17 rows = 51 a page
 *  - "dense"       4 columns x 20 rows = 80 a page
 *  - "portrait"    4 columns, taller card, photo more than twice the area
 *
 * Every count is measured, not estimated, and the header and footer are
 * fixed-height so they hold whether or not a section has a crest.
 *
 * photoW/photoH are the photo box in CSS px. The exporter reads them to crop
 * each picture to that exact shape before html2canvas sees it, so they are
 * the one source of truth for the aspect — change them here only.
 */
export type CompactDensity = "comfortable" | "dense" | "portrait";

export const COMPACT_DENSITY: Record<CompactDensity, {
  cols: number; rows: number; perPage: number; label: string; photoW: number; photoH: number;
}> = {
  comfortable: { cols: 3, rows: 17, perPage: 51, photoW: 38, photoH: 46, label: "Comfortable — 3 across, 51 a page" },
  dense:       { cols: 4, rows: 20, perPage: 80, photoW: 31, photoH: 38, label: "Dense — 4 across, 80 a page" },
  portrait:    { cols: 4, rows: 15, perPage: 60, photoW: 44, photoH: 54, label: "Large photos — 4 across, 60 a page" },
};

/**
 * Shrink any name that does not fit its box, by measurement.
 *
 * needsSmallName() guesses from the characters, and a guess cannot model the
 * real constraint: the serial's float narrows the first line, so
 * "Dr. Dnyaneshwar Bankar" — 22 characters, longest word 11, well under every
 * threshold — still needed three lines and lost one. The heuristic stays as a
 * cheap first pass; this runs after layout and fixes what it got wrong.
 *
 * Both the exporter and the preview call it through prepareSheet(), so they
 * cannot disagree. Returns how many names had to be demoted.
 */
export function fitNames(root: HTMLElement): number {
  const TIERS = ["", "is-long", "is-longer"];
  let demoted = 0;
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(".name"))) {
    let tier = el.classList.contains("is-longer") ? 2 : el.classList.contains("is-long") ? 1 : 0;
    while (tier < TIERS.length - 1 && el.scrollHeight > el.clientHeight + 0.5) {
      el.classList.remove("is-long", "is-longer");
      tier += 1;
      el.classList.add(TIERS[tier]);
      demoted += 1;
    }
  }
  return demoted;
}

/**
 * Size step for the tournament title, from its length.
 *
 * The title line is 742 - 156 = 586px wide (the page less symmetric padding
 * for the crest). Uppercase bold Trebuchet averages about 0.62em a character,
 * so the thresholds are the character counts at which each size stops fitting
 * on one line, with a margin. Measured, not guessed — see the harness check
 * that asserts no title overflows its box.
 */
export function tournamentSizeClass(name: string): string {
  const n = (name || "").trim().length;
  if (n <= 26) return "t-xl";   // 21px
  if (n <= 36) return "t-lg";   // 18px
  if (n <= 48) return "t-md";   // 15px
  if (n <= 62) return "t-sm";   // 13px
  return "t-xs";                // 11px
}

/** The photo box's aspect, for the exporter's crop. */
export const densityPhotoAspect = (d: CompactDensity) =>
  COMPACT_DENSITY[d].photoW / COMPACT_DENSITY[d].photoH;

/** Cards on one page before it grows taller than A4, at the default density. */
export const COMPACT_CARDS_PER_PAGE = COMPACT_DENSITY.dense.perPage;

/** Matches the darkest stop of --pcs-bg; html2canvas needs it as a literal. */
export const COMPACT_PAGE_BG = "#0f0e15";

const PAGE_WIDTH_PX = 794; // A4 @ 96dpi
const PAGE_MIN_HEIGHT_PX = 1123;

/** Injects the compact-sheet CSS (scoped under .pcs-root) once per document. */
export function ensureCompactStylesInjected() {
  if (document.getElementById(COMPACT_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = COMPACT_STYLE_ID;
  style.textContent = `
  .pcs-root{
    /* The site's own tokens (frontend/src/index.css), resolved to hex because
       html2canvas reads computed values and these must not depend on the app
       being mounted. Every colour in this sheet comes from here. */
    --pcs-bg-0:#0f0e15;          /* --background  240 20% 7%  */
    --pcs-bg-1:#141320;          /* --gradient-dark end       */
    --pcs-surface:#16161d;       /* --card        240 15% 10% */
    --pcs-surface-2:#1a1826;
    --pcs-border:#2e2e38;        /* --border      240 10% 20% */
    --pcs-primary:#6b26d9;       /* --primary     263 70% 50% */
    --pcs-primary-glow:#9767e4;  /* --primary-glow 263 70% 65% */
    --pcs-secondary:#ff8c1a;     /* --secondary   30 100% 55% */
    --pcs-ink:#fafafa;           /* --foreground  0 0% 98%    */
    --pcs-ink-soft:#c3c6d4;
    --pcs-ink-faint:#8f93a8;     /* --muted-foreground        */
    --pcs-body:'Trebuchet MS', 'Verdana', sans-serif;

    font-family:var(--pcs-body);
    color:var(--pcs-ink);
  }
  /* ------------------------------------------------------------------
     html2canvas baseline repair. Not cosmetic — without it every glyph in
     the exported PDF is drawn several pixels too low, and anything in a box
     with overflow:hidden (the names, the tournament title, the section name,
     the skill) gets its bottom sliced off.

     html2canvas measures a font's baseline by putting a 1x1 image next to a
     sample string and reading img.offsetTop minus span.offsetTop
     (html2canvas.js:6589). That only works while the image is inline.
     Tailwind's preflight ships img,svg,video,canvas,... as display:block,
     which drops the probe onto its own line, so the measured baseline comes
     out far too large and every subsequent fillText is offset by it.

     Found by binary search over the app's 1673 built CSS rules against a
     rasterised probe; that one rule flips it on its own. Restoring the
     default for just that image is enough, and it cannot affect the app's
     own pictures because the selector matches only html2canvas's probe.
     ------------------------------------------------------------------ */
  img[src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"],
  img[width="1"][height="1"][style*="vertical-align"]{
    display:inline !important;
  }

  .pcs-root .page{
    width:${PAGE_WIDTH_PX}px;
    min-height:${PAGE_MIN_HEIGHT_PX}px;
    /* --gradient-dark, lit from the corners the way the app's surfaces are. */
    background:
      radial-gradient(ellipse at top right, rgba(107,38,217,0.28) 0%, transparent 55%),
      radial-gradient(ellipse at bottom left, rgba(255,140,26,0.10) 0%, transparent 55%),
      linear-gradient(180deg, var(--pcs-bg-0) 0%, var(--pcs-bg-1) 100%);
    padding:18px 26px 20px;
    position:relative;
    overflow:hidden;
    box-sizing:border-box;
  }

  /* ---- header ---------------------------------------------------------- */
  /* The tournament is the headline and it is centred on the page, so the
     crest and the range chip both come out of the flow and the title block
     gets symmetric side padding — otherwise "centred" would mean centred in
     whatever the crest left over, which reads as crooked.
     Still a fixed height, for the same reason as before: the rows-per-page
     count must not depend on whether a section happens to have a crest, or
     the same squad prints on one sheet for one team and two for the next.
     51 -> 55 here is paid for out of the rule's margin below (9 -> 6) and
     this block's own (2 -> 1), so the header stack is still exactly 64px and
     every density keeps its row count. */
  .pcs-root .sheet-head{
    position:relative;
    display:block;
    text-align:center;
    padding:0 78px 7px;
    margin-bottom:1px;
    min-width:0;
    height:55px;
    box-sizing:border-box;
  }
  .pcs-root .brand-logo{
    position:absolute;
    left:0;
    top:4px;
    height:40px;
    min-width:40px;
    max-width:68px;
    flex-shrink:0;
    border-radius:7px;
    overflow:hidden;
    /* White, like the partner plate. Club crests are overwhelmingly dark
       artwork, often on transparency, and on the page's own surface colour
       they disappear — the first render of a real team showed a near-black
       square. A light plate makes every crest legible regardless. */
    background:#ffffff;
    border:1px solid var(--pcs-primary);
    box-shadow:0 0 12px rgba(107,38,217,0.45);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:3px;
    box-sizing:border-box;
  }
  /* Sized by aspect, not by object-fit: html2canvas 1.4.1 ignores object-fit
     entirely, so a logo told to fill the box would print stretched. Letting
     the image keep its own width at a fixed height means the box it occupies
     is already the right shape and nothing has to be fitted. */
  .pcs-root .brand-logo img{
    height:100%;
    width:auto;
    max-width:100%;
    display:block;
  }
  .pcs-root .head-left{
    min-width:0;
  }
  /* Sized from the title's own length rather than one size for all: the
     tournament names in this database run from 12 to 60 characters, and a
     size that keeps the longest on one line would waste most of the width on
     the shortest. Set by tournamentSizeClass(), so it is deterministic and
     the exporter and the preview cannot disagree. */
  .pcs-root .tournament-name{
    font-weight:800;
    line-height:1.14;
    letter-spacing:0.6px;
    text-transform:uppercase;
    color:var(--pcs-ink);
    text-shadow:0 0 16px rgba(151,103,228,0.5);
    overflow:hidden;
    white-space:nowrap;
    text-overflow:ellipsis;
    min-width:0;
  }
  .pcs-root .tournament-name.t-xl{ font-size:21px; }
  .pcs-root .tournament-name.t-lg{ font-size:18px; }
  .pcs-root .tournament-name.t-md{ font-size:15px; }
  .pcs-root .tournament-name.t-sm{ font-size:13px; }
  .pcs-root .tournament-name.t-xs{ font-size:11px; letter-spacing:0.3px; }

  /* The section and the range sit together under the title, as two separate
     elements with space between them — not joined into one meta string. */
  .pcs-root .head-sub{
    display:flex;
    align-items:center;
    justify-content:center;
    gap:10px;
    margin-top:4px;
    min-width:0;
  }
  .pcs-root .team-name{
    font-size:11px;
    font-weight:700;
    line-height:13px;
    letter-spacing:1.3px;
    text-transform:uppercase;
    color:var(--pcs-primary-glow);
    overflow:hidden;
    white-space:nowrap;
    text-overflow:ellipsis;
    min-width:0;
  }
  .pcs-root .head-right{
    flex-shrink:0;
    font-size:8.5px;
    font-weight:700;
    line-height:11px;
    letter-spacing:0.6px;
    text-transform:uppercase;
    color:var(--pcs-ink-soft);
    background:var(--pcs-surface);
    border:1px solid var(--pcs-border);
    border-radius:20px;
    padding:2px 9px;
    white-space:nowrap;
    font-variant-numeric:tabular-nums;
  }
  /* The lit rule the app puts under its section heads. */
  .pcs-root .head-rule{
    height:2px;
    margin-bottom:6px;
    background:linear-gradient(90deg, var(--pcs-primary) 0%, var(--pcs-primary-glow) 22%, var(--pcs-secondary) 48%, rgba(46,46,56,0.9) 78%, transparent 100%);
  }

  /* ---- grid ------------------------------------------------------------
     Two densities. Only the column count and the type scale differ; both
     carry the same five fields, and in both the skill and the phone share one
     line so the row uses its full width instead of leaving the right third
     empty. The sizes are written out per density rather than driven by var()
     so nothing depends on html2canvas resolving custom properties in
     grid-template-columns. */
  .pcs-root .grid{
    display:grid;
    /* minmax(0, 1fr): a long name must not widen its track. */
    grid-template-columns:repeat(3, minmax(0, 1fr));
    gap:5px 8px;
  }
  .pcs-root .page.is-dense .grid{
    grid-template-columns:repeat(4, minmax(0, 1fr));
    gap:4px 6px;
  }
  .pcs-root .page.is-portrait .grid{
    grid-template-columns:repeat(4, minmax(0, 1fr));
    gap:5px 6px;
  }
  .pcs-root .row{
    display:flex;
    align-items:center;
    gap:7px;
    height:54px;
    box-sizing:border-box;
    /* 3px, not 4: the row is 54px border-box with a 1px border each side, so
       4px of padding leaves a 44px content box for a 46px photo and silently
       shaved 2px off the bottom of every picture. */
    padding:3px 7px 3px 4px;
    border:1px solid var(--pcs-border);
    border-left:2px solid var(--pcs-primary);
    border-radius:4px;
    background:linear-gradient(135deg, var(--pcs-surface) 0%, var(--pcs-surface-2) 100%);
    overflow:hidden;
    min-width:0;
  }
  .pcs-root .page.is-dense .row{
    height:46px;
    gap:5px;
    padding:3px 5px 3px 3px;
    border-radius:3px;
  }
  /* Four across like dense, but the card is tall enough to carry a photo of
     more than twice the area — the face, not just a thumbnail. */
  /* The serial moves onto the photo here, so the row has to be a positioning
     context. That buys back the whole 17px gutter plus its gap — 22px of the
     card's 181px, which goes to the name and phone. */
  .pcs-root .page.is-portrait .row{
    height:62px;
    gap:6px;
    padding:3px 6px 3px 4px;
    border-radius:3px;
    position:relative;
  }

  /* Orange is the sheet's second accent (it already anchors the header rule),
     and here it means exactly one thing: the lot number. Violet stays with
     structure — the edge bar, the crest frame — so the two never compete for
     the same job. Dark ink on the chip, not white: white on #ff8c1a is about
     2.3:1 and would be the one unreadable element on the page. */
  .pcs-root .serial{
    width:20px;
    flex-shrink:0;
    align-self:flex-start;
    text-align:center;
    font-size:10px;
    font-weight:800;
    line-height:15px;
    color:#1a1105;
    background:linear-gradient(135deg, #e8780a 0%, var(--pcs-secondary) 100%);
    border-radius:3px;
    font-variant-numeric:tabular-nums;
    box-shadow:0 0 8px rgba(255,140,26,0.45);
  }
  .pcs-root .page.is-dense .serial{
    width:17px;
    font-size:8.5px;
    line-height:13px;
    border-radius:2px;
  }
  /* Top-right of the card, not on the photo and not in a gutter.
     Three things improve at once: the photograph is left alone, the number
     no longer shares a corner with the violet edge bar, and because
     every card puts it at the same right edge the serials form a column the
     eye can run down — which is how a lot number actually gets found.
     A plain figure rather than a filled chip: at 60 to a page the chips read
     as 60 stickers, and the number needs no emphasis to be findable once it
     is the only thing in that corner. */
  .pcs-root .page.is-portrait .serial{
    position:absolute;
    right:6px;
    top:5px;
    left:auto;
    z-index:2;
    width:auto;
    min-width:0;
    padding:0;
    text-align:right;
    background:none;
    border-radius:0;
    box-shadow:none;
    color:var(--pcs-secondary);
    font-size:9.5px;
    font-weight:800;
    line-height:12px;
    letter-spacing:0.3px;
    text-shadow:0 0 6px rgba(255,140,26,0.45);
  }
  .pcs-root .serial-num{
    display:inline-block;
    position:relative;
    /* Set from what this browser actually rasterises; see
       calibrateBadgeText() in exportPlayerCardsPdf.ts. */
    top:var(--pcg-num-shift, 0px);
  }

  .pcs-root .photo{
    width:38px;
    height:46px;
    flex-shrink:0;
    border-radius:3px;
    overflow:hidden;
    background:var(--pcs-bg-1);
    border:1px solid #3c3450;
    display:flex;
    align-items:center;
    justify-content:center;
    box-sizing:border-box;
  }
  .pcs-root .page.is-dense .photo{
    width:31px;
    height:38px;
    border-radius:2px;
  }
  .pcs-root .page.is-portrait .photo{
    width:44px;
    height:54px;
    border-radius:3px;
  }
  /* A bordered empty box reads as a photo that failed to load. Tinting the
     fill and softening the edge makes "no photo on file" look chosen. */
  .pcs-root .page.is-portrait .photo.is-empty{
    background:rgba(107,38,217,0.13);
    border-color:rgba(107,38,217,0.3);
  }
  .pcs-root .photo img{
    width:100%;
    height:100%;
    /* object-fit is ignored by html2canvas 1.4.1, so the crop is done when the
       photo is converted to base64 (see cropToBox in exportPlayerCardsPdf).
       These two rules only matter for the on-screen preview. */
    object-fit:cover;
    object-position:top;
  }
  .pcs-root .photo-initials{
    font-size:11px;
    font-weight:800;
    color:var(--pcs-primary-glow);
    letter-spacing:0.3px;
  }
  /* Quieter than the serial it sits beside: a missing photo is an absence,
     not something to draw the eye. */
  .pcs-root .page.is-portrait .photo-initials{ color:#8d7bb8; }
  .pcs-root .page.is-dense .photo-initials{ font-size:9px; }
  .pcs-root .page.is-portrait .photo-initials{ font-size:13px; }

  .pcs-root .fields{
    flex:1;
    min-width:0;
    display:flex;
    flex-direction:column;
    justify-content:center;
    gap:2px;
  }
  .pcs-root .page.is-portrait .fields{ gap:3px; }
  .pcs-root .name{
    font-size:11px;
    font-weight:700;
    line-height:13px;
    letter-spacing:0.2px;
    text-transform:uppercase;
    color:var(--pcs-ink);
    /* Two lines at most; the row height is fixed so a third would spill.
       The clamp carries 2px over two exact line boxes on purpose. At exactly
       2 x line-height there is no tolerance at all, and a half-pixel of font
       rounding on another machine slices the descenders off line two — which
       is precisely what shipped. The row has the vertical room to spare. */
    max-height:28px;
    overflow:hidden;
    overflow-wrap:break-word;
    word-break:break-word;
    min-width:0;
  }
  .pcs-root .page.is-dense .name{
    font-size:9.5px;
    line-height:11px;
    letter-spacing:0.1px;
    max-height:24px;
  }
  .pcs-root .page.is-portrait .name{
    font-size:11px;
    line-height:13px;
    letter-spacing:0.15px;
    max-height:28px;
  }
  /* Keeps the first line clear of the serial without taxing the second.
     padding-right would inset every line, costing a wrapped name about three
     characters it has no reason to lose; a float one line-height tall indents
     line 1 only and lets the rest run the full width. html2canvas reads laid
     out positions from the DOM, so the float is honoured in the raster. */
  .pcs-root .page.is-portrait .name::before{
    content:"";
    float:right;
    width:19px;
    height:13px;
  }
  .pcs-root .page.is-portrait .name.is-long::before{ height:11px; }
  /* A step down for names that will not fit two lines at full size.
     The constraint is long words, not total length: a 15-character surname
     claims a whole line on its own, so three of them need three lines and the
     third would be silently dropped. Smaller type fits two per line. Set by
     needsSmallName() rather than measured, so it is deterministic. */
  .pcs-root .name.is-long{
    font-size:9px;
    line-height:11px;
    letter-spacing:0;
    max-height:24px;
  }
  .pcs-root .page.is-dense .name.is-long{
    font-size:8px;
    line-height:9.5px;
    max-height:21px;
  }
  /* Three lines at this size, not two: the tall card has the room (33 + 3 +
     13 = 49 against 54), and a name that has been demoted here is one the
     two-line box could not hold. */
  .pcs-root .page.is-portrait .name.is-long{
    font-size:9px;
    line-height:11px;
    max-height:35px;
  }
  /* Last resort, reached only by fitNames() when even the small tier clips.
     Nothing below this, so these boxes hold three lines with slack. */
  .pcs-root .name.is-longer{
    font-size:8px;
    line-height:9.5px;
    letter-spacing:0;
    max-height:30px;
  }
  .pcs-root .page.is-dense .name.is-longer{
    font-size:7px;
    line-height:8.5px;
    max-height:27px;
  }
  .pcs-root .page.is-portrait .name.is-longer{
    font-size:8px;
    line-height:9.5px;
    max-height:30px;
  }
  .pcs-root .page.is-portrait .name.is-longer::before{ height:9.5px; }

  /* Skill and phone on one line, pushed to opposite edges. Aligned columns,
     not a joined string: the phone sits in the same place in every row, so
     the eye runs straight down it. */
  .pcs-root .meta{
    display:flex;
    align-items:baseline;
    justify-content:space-between;
    gap:6px;
    min-width:0;
  }
  .pcs-root .skill{
    font-size:9px;
    line-height:12px;
    color:var(--pcs-primary-glow);
    overflow:hidden;
    white-space:nowrap;
    text-overflow:ellipsis;
    min-width:0;
  }
  .pcs-root .page.is-dense .skill{ font-size:8px; line-height:10px; }
  /* The phone still sits directly under the name, but on a line it shares
     with the skill pushed to the right edge. Stacking all three left-aligned
     left roughly the right 40% of the card empty while the lines themselves
     stayed short; spanning the full width is what actually fills the card.
     Skill drops to the faint ink: it was the most saturated thing on the
     card while being the least useful field on it, and violet now means
     exactly one thing here, the serial. */
  .pcs-root .page.is-portrait .meta{
    flex-direction:row;
    align-items:baseline;
    justify-content:space-between;
    gap:6px;
    min-width:0;
  }
  /* Markup order is skill then phone, which the other densities want. Here
     the phone has to lead, sitting under the name where the eye lands next. */
  .pcs-root .page.is-portrait .phone{ order:1; }
  .pcs-root .page.is-portrait .skill{ order:2; text-align:right; }
  .pcs-root .page.is-portrait .skill{
    font-size:8.5px;
    line-height:12px;
    color:var(--pcs-ink-faint);
  }
  .pcs-root .phone{
    font-size:10px;
    line-height:12px;
    font-weight:700;
    color:var(--pcs-ink-soft);
    font-variant-numeric:tabular-nums;
    letter-spacing:0.2px;
    white-space:nowrap;
    flex-shrink:0;
  }
  .pcs-root .page.is-dense .phone{ font-size:8.5px; line-height:10px; letter-spacing:0; }
  /* Name and phone were both 700 and both near-white, so the card had two
     competing first lines and no entry point. The name keeps the weight and
     the pure white; the phone steps down to 600 and the soft ink — still the
     clearest figures on the card, no longer fighting the name for the eye. */
  .pcs-root .page.is-portrait .phone{
    font-size:10.5px;
    line-height:13px;
    font-weight:600;
    letter-spacing:0.3px;
    color:var(--pcs-ink-soft);
  }

  /* ---- footer ----------------------------------------------------------
     The auction-partner lockup. The logo is dark artwork on transparency, so
     it needs the same white plate the navbar gives it, or it would vanish
     into the page. */
  .pcs-root .sheet-foot{
    position:absolute;
    left:26px;
    right:26px;
    bottom:7px;
    border-top:1px solid var(--pcs-border);
    padding-top:5px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    /* Fixed for the same reason as the header: the partner plate is taller
       than the bare label, and a footer that changes height would change how
       many rows fit on the page. */
    height:26px;
    box-sizing:border-box;
  }
  .pcs-root .partner{
    display:flex;
    align-items:center;
    gap:7px;
    flex-shrink:0;
    min-width:0;
  }
  .pcs-root .partner-label{
    font-size:7px;
    font-weight:700;
    letter-spacing:1.1px;
    text-transform:uppercase;
    color:var(--pcs-ink-faint);
    line-height:9px;
    white-space:nowrap;
  }
  .pcs-root .partner-plate{
    background:#ffffff;
    border-radius:3px;
    padding:2px 5px;
    display:flex;
    align-items:center;
    box-shadow:0 0 10px rgba(151,103,228,0.25);
  }
  /* Sized by aspect, never by object-fit, which html2canvas ignores. */
  .pcs-root .partner-plate img{
    height:15px;
    width:auto;
    display:block;
  }
  .pcs-root .foot-right{
    font-size:8px;
    color:var(--pcs-ink-faint);
    letter-spacing:0.4px;
    overflow:hidden;
    text-overflow:ellipsis;
    white-space:nowrap;
    min-width:0;
    text-align:right;
  }
  `;
  document.head.appendChild(style);
}

/**
 * The Vardhaman CricBid logo, cropped to its artwork and flattened onto white.
 *
 * The source asset is 1024x565 with the artwork occupying roughly the middle
 * third on a transparent background — which is why the navbar scales it 2.1x
 * inside a white box. Two things make that approach unusable in an export:
 * html2canvas ignores object-fit, and dark artwork on transparency disappears
 * against this page. So the crop is done here, once, on a canvas: find the
 * alpha bounding box, draw that region onto white, hand back a data URI with
 * the right aspect baked in and nothing left to fit.
 *
 * Detected rather than hard-coded, so replacing the asset does not silently
 * leave the crop pointing at the wrong rectangle. Resolves to "" on failure,
 * and the footer then prints the wordmark alone.
 */
let partnerMarkPromise: Promise<string> | null = null;

export function getPartnerMark(): Promise<string> {
  if (partnerMarkPromise) return partnerMarkPromise;
  partnerMarkPromise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const { naturalWidth: w, naturalHeight: h } = img;
        const probe = document.createElement("canvas");
        probe.width = w; probe.height = h;
        const pctx = probe.getContext("2d");
        if (!pctx) return resolve("");
        pctx.drawImage(img, 0, 0);
        const data = pctx.getImageData(0, 0, w, h).data;

        let x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 12) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
          }
        }
        // Fully opaque asset (no transparency to measure): use it whole.
        if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }

        const pad = Math.round((y1 - y0) * 0.08);
        const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
        const out = document.createElement("canvas");
        out.width = cw + pad * 2;
        out.height = ch + pad * 2;
        const octx = out.getContext("2d");
        if (!octx) return resolve("");
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(img, x0, y0, cw, ch, pad, pad, cw, ch);
        resolve(out.toDataURL("image/png"));
      } catch {
        resolve("");
      }
    };
    img.onerror = () => resolve("");
    img.src = cricbidLogoUrl;
  });
  return partnerMarkPromise;
}

function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function initials(name: string): string {
  const words = (name || "?").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
}

/**
 * Groups a 10-digit Indian mobile as "98765 43210".
 *
 * Anything that is not 10 digits is printed as stored — a landline, an
 * extension or a number with a country code is still correct, and guessing at
 * its shape would be worse than leaving it alone.
 */
function formatPhone(raw: unknown): string {
  if (raw === null || raw === undefined || raw === "") return "—";
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  if (digits.length === 12 && digits.startsWith("91")) {
    const n = digits.slice(2);
    return `+91 ${n.slice(0, 5)} ${n.slice(5)}`;
  }
  return String(raw);
}

/**
 * Whether a name needs the smaller type to survive in two lines.
 *
 * Judged on the longest word as well as the total, because wrapping cannot
 * break a word: ~168px of row at 11px bold holds one 15-character word per
 * line, so "Lakshminarayan Venkataraghavan Chandrasekharan" wants three lines
 * and would lose one. At 9px two such words share a line.
 */
function needsSmallName(name: string): boolean {
  const trimmed = (name || "").trim();
  if (trimmed.length > 30) return true;
  return trimmed.split(/\s+/).some((w) => w.length > 12);
}

function buildCompactRow(player: RawPlayer, index: number): string {
  const rawName = player.name || "Unknown player";
  const name = escapeHtml(rawName);
  const nameClass = needsSmallName(rawName) ? "name is-long" : "name";
  const skill = player.skill ? escapeHtml(player.skill) : "&nbsp;";
  const phone = escapeHtml(formatPhone(player.mobile));
  const serial = player.auctionSerialNumber != null
    ? escapeHtml(player.auctionSerialNumber)
    : index + 1;

  const photoHtml = player.photo
    ? `<img src="${escapeHtml(player.photo)}" alt="" crossorigin="anonymous" loading="eager">`
    : `<span class="photo-initials">${escapeHtml(initials(player.name || ""))}</span>`;

  return `
  <div class="row">
    <div class="serial"><span class="serial-num">${serial}</span></div>
    <div class="photo${player.photo ? "" : " is-empty"}">${photoHtml}</div>
    <div class="fields">
      <div class="${nameClass}">${name}</div>
      <div class="meta">
        <span class="skill">${skill}</span>
        <span class="phone">${phone}</span>
      </div>
    </div>
  </div>`;
}

export interface CompactPageOptions {
  startIndex: number;
  totalCount: number;
  tournamentName: string;
  sectionName: string;
  rangeNoun?: string;
  /**
   * The crest shown in the header. For a team section this is the team's own
   * logo, which 264 of 280 teams in production actually have — unlike
   * Tournament.features.brandLogo, which no tournament has ever set.
   */
  sectionLogo?: string | null;
  /** The Vardhaman CricBid lockup from getPartnerMark(). */
  partnerMark?: string | null;
  density?: CompactDensity;
}

export function buildCompactPage(players: RawPlayer[], o: CompactPageOptions): string {
  const {
    startIndex, totalCount, tournamentName, sectionName,
    rangeNoun = "Players", sectionLogo, partnerMark, density = "dense",
  } = o;

  const rangeStart = startIndex + 1;
  const rangeEnd = startIndex + players.length;
  const rowsHtml = players.map((p, i) => buildCompactRow(p, startIndex + i)).join("");

  // No crest for this section: drop the box rather than print an empty violet
  // square on all ten sheets.
  const logoHtml = sectionLogo
    ? `<div class="brand-logo"><img src="${escapeHtml(sectionLogo)}" alt="" crossorigin="anonymous" loading="eager"></div>`
    : "";

  // The plate is the logo's own; with no logo the label still names the
  // partner, so the credit never disappears entirely.
  const partnerHtml = partnerMark
    ? `<div class="partner">
         <span class="partner-label">Auction Partner</span>
         <span class="partner-plate"><img src="${escapeHtml(partnerMark)}" alt="Vardhaman CricBid"></span>
       </div>`
    : `<div class="partner"><span class="partner-label">Auction Partner &nbsp;·&nbsp; Vardhaman CricBid</span></div>`;

  return `
  <div class="page${density === "comfortable" ? "" : ` is-${density}`}">
    <div class="sheet-head">
      ${logoHtml}
      <div class="head-left">
        <div class="tournament-name ${tournamentSizeClass(tournamentName)}">${escapeHtml(tournamentName)}</div>
        <div class="head-sub">
          <span class="team-name">${escapeHtml(sectionName)}</span>
          <span class="head-right">${escapeHtml(rangeNoun)} ${rangeStart}&ndash;${rangeEnd} of ${totalCount}</span>
        </div>
      </div>
    </div>
    <div class="head-rule"></div>
    <div class="grid">
      ${rowsHtml}
    </div>
    <div class="sheet-foot">
      ${partnerHtml}
      <div class="foot-right">${escapeHtml(sectionName)} &nbsp;·&nbsp; ${escapeHtml(tournamentName)}</div>
    </div>
  </div>`;
}
