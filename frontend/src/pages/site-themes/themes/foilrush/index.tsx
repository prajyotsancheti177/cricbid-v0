import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Player } from "@/types/auction";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import { Emblem, posOf, tierOf, tierVars, type Tier } from "../../../auction-themes/themes/foilrush/Card";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import "./foilrush-site.css";
import Register from "./register";

/**
 * FOIL RUSH — the public pages as a trading-card collection.
 *
 * Velvet stage, spotlight and the auction room's rarity tiers (Icon =
 * Legendary gold, A = Epic purple, B = Rare blue, C = Common silver).
 * Tournaments are sealed booster packs (one whose auction is on glows gold), players are foil trading cards that flip in from their backs and
 * tilt under the pointer, teams are ring binders whose pockets fill as the
 * squad grows, and a player's details open as a pulled card with a SOLD stamp
 * in the buyer's colour.
 */

const FONTS = ["Teko:wght@400;500;600;700", "Barlow+Condensed:wght@500;600;700;800", "Barlow:wght@400;500;600;700"];
const EASE_OUT: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
const EASE_FLIP: [number, number, number, number] = [0.3, 1.35, 0.45, 1];

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10) / 255);
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.6 ? "#14061f" : "#ffffff";
};
const teamVars = (colour: string): CSSProperties =>
  ({ "--fr-c": colour, "--fr-c-rgb": rgb(colour), "--fr-c-ink": inkOn(colour) }) as CSSProperties;

const hash = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const RATING: Record<Tier["id"], number> = { legendary: 89, epic: 83, rare: 77, common: 70 };
const ratingOf = (p: SitePlayer, t: Tier) => RATING[t.id] + (hash(p.name) % 5);
const catLabel = (c: string) => (c.length <= 2 ? `Cat ${c}` : c);
/** Categories with a name: real tournaments can carry a blank one. */
const namedCats = (t: SiteTournament) => t.playerCategories.filter((c) => c && c.trim());
/** Only the first cards get an entrance; the rest of a long list just appears. */
const STAGGER = 24;
const catTier = (cat: string, base: number) => tierOf({ playerCategory: cat, basePrice: base } as unknown as Player);
const nameSize = (name: string) => {
  const n = name.length;
  return n <= 12 ? "2.3em" : n <= 16 ? "1.95em" : n <= 20 ? "1.7em" : "1.55em";
};

const STATUS: Record<TournamentStatus, { label: string; word: string; ray: string }> = {
  live: { label: "Auction on now", word: "Opening", ray: "#f5c451" },
  upcoming: { label: "Upcoming", word: "Sealed", ray: "#c084fc" },
  completed: { label: "Completed", word: "Complete", ray: "#cbd5e1" },
};
const rayVars = (status: TournamentStatus) => ({ "--frs-ray": rgb(STATUS[status].ray) }) as CSSProperties;

/* ── Small pieces ─────────────────────────────────────────────────────── */

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const StatusChip = ({ status }: { status: TournamentStatus }) => (
  <span className={cx("frs-status", `is-${status}`)}>
    <i className="frs-livedot" aria-hidden />
    {STATUS[status].label}
  </span>
);

const SectionHead = ({ title, note, action }: { title: string; note?: string; action?: ReactNode }) => (
  <div className="frs-sechead">
    <h2 className="frs-h2">
      <i className="frs-gem" aria-hidden />
      {title}
    </h2>
    {note && <span className="frs-secnote">{note}</span>}
    <span className="frs-secrule" aria-hidden />
    {action}
  </div>
);

const PageTitle = ({ eyebrow, title, sub, motionOn }: { eyebrow: string; title: string; sub?: string; motionOn: boolean }) => (
  <motion.header
    className="frs-title"
    initial={motionOn ? { opacity: 0, y: 18 } : false}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: EASE_OUT }}
  >
    <div className="frs-eyebrow">{eyebrow}</div>
    <h1 className="frs-h1">{title}</h1>
    {sub && <p className="frs-sub">{sub}</p>}
  </motion.header>
);

const Plate = ({ items, cols, style }: { items: { k: string; v: ReactNode }[]; cols?: number; style?: CSSProperties }) => (
  <dl className={cx("frs-plate", items.length === 5 && "is-five")} style={{ ...style, ...({ "--cols": cols ?? items.length } as CSSProperties) }}>
    {items.map((it) => (
      <div key={it.k}>
        <dt>{it.k}</dt>
        <dd>{it.v}</dd>
      </div>
    ))}
  </dl>
);

const Pts = ({ n, helpers }: { n: number; helpers: SiteHelpers }) => (
  <>
    {helpers.formatPts(n)}
    <small>Pts</small>
  </>
);

const Progress = ({ label, value, of, motionOn }: { label: string; value: number; of: number; motionOn: boolean }) => {
  const p = of > 0 ? Math.min(1, value / of) : 0;
  return (
    <div className="frs-prog">
      <div className="frs-prog-top">
        <span>{label}</span>
        <span>
          <b>{value}</b> / {of}
        </span>
      </div>
      <div className="frs-prog-track" role="img" aria-label={`${value} of ${of}`}>
        <motion.div
          className="frs-prog-fill"
          initial={motionOn ? { scaleX: 0 } : false}
          animate={{ scaleX: p }}
          transition={{ delay: 0.3, duration: 0.9, ease: EASE_OUT }}
        />
      </div>
    </div>
  );
};

const CatChips = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => (
  <div className="frs-cats">
    {namedCats(t).map((c) => {
      const base = t.categoryBasePrices[c] ?? 0;
      return (
        <span key={c} className="frs-cat" style={tierVars(catTier(c, base))}>
          <i className="frs-gem" aria-hidden />
          {catLabel(c)}
          <small>· {helpers.formatPts(base)} Pts</small>
        </span>
      );
    })}
  </div>
);

const Crest = ({ team, helpers, size }: { team: SiteTeam; helpers: SiteHelpers; size: number }) => (
  <span className="frs-crest" style={{ ...teamVars(helpers.teamColour(team)), width: size, height: size, fontSize: size * 0.3 }} aria-hidden>
    <i className="frs-crest-gem" />
    <b>{team.short}</b>
  </span>
);

const Pockets = ({ n, max, big }: { n: number; max: number; big?: boolean }) => (
  <div className={cx("frs-pockets", big && "is-big")} role="img" aria-label={`${n} of ${max} squad slots filled`}>
    {Array.from({ length: max }, (_, i) => (
      <i key={i} className={i < n ? "is-on" : undefined} />
    ))}
  </div>
);

/* ── Sealed pack ──────────────────────────────────────────────────────── */

const crimp = (() => {
  const teeth = 16;
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const x = ((i / (teeth * 2)) * 100).toFixed(2);
    top.push(`${x}% ${i % 2 ? "2.2%" : "0%"}`);
    bot.unshift(`${x}% ${i % 2 ? "97.8%" : "100%"}`);
  }
  return `polygon(${[...top, ...bot].join(",")})`;
})();

const Pack = ({ t, float }: { t: SiteTournament; float?: boolean }) => (
  <div className="frs-packbox" aria-hidden>
    <div className={cx("frs-packfloat", float && "is-float")}>
      <div className={cx("frs-pack", `is-${t.status}`)} style={{ clipPath: crimp, WebkitClipPath: crimp }}>
        <div className="frs-pack-crimp is-t" />
        <div className="frs-pack-crimp is-b" />
        <div className="frs-pack-swirl" />
        <Emblem className="frs-pack-emblem" />
        <div className="frs-pack-band">
          <span>{STATUS[t.status].word}</span>
        </div>
        <div className="frs-pack-name">{t.name}</div>
        <div className="frs-pack-small">{t.playerCount} cards inside</div>
        <div className="frs-foil frs-foil-auto">
          <div className="frs-foil-band" />
        </div>
        <div className="frs-gloss" />
      </div>
    </div>
  </div>
);

const Rays = () => (
  <>
    <div className="frs-rays" aria-hidden>
      <div className="frs-rays-spin" />
    </div>
    <div className="frs-floor" aria-hidden />
  </>
);

/* ── Trading card ─────────────────────────────────────────────────────── */

const CardBack = () => (
  <div className="frs-card frs-back">
    <div className="frs-card-in frs-back-in">
      <div className="frs-back-lattice" />
      <div className="frs-back-ring" />
      <Emblem className="frs-back-emblem" />
      <div className="frs-back-word">CricBid</div>
      <div className="frs-gloss" />
    </div>
  </div>
);

const CardFace = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => {
  const tier = tierOf(p);
  const photo = helpers.photoUrl(p);
  const sold = p.state === "sold";
  const sub = joinParts([p.skill, p.playerCategory && catLabel(p.playerCategory)]);
  return (
    <div className={cx("frs-card", `frs-t-${tier.id}`, p.state === "unsold" && "is-unsold")} style={tierVars(tier)}>
      <div className="frs-card-in">
        <div className="frs-card-burst" />
        <div className="frs-card-pattern" />
        <div className={cx("frs-cphoto", !photo && "is-empty")}>
          {!photo && <Emblem className="frs-cphoto-mark" />}
          <PlayerPhoto player={p} src={photo} masked={false} initialsClassName="frs-initials" />
        </div>
        <div className="frs-ratecol" aria-hidden>
          <b className="frs-rating">{ratingOf(p, tier)}</b>
          <span className="frs-pos">{posOf(p.skill)}</span>
          <i className="frs-raterule" />
          <i className="frs-gem" />
        </div>
        <span className="frs-serial">
          <span className="frs-sr">Serial </span>#{p.auctionSerialNumber}
        </span>
        <div className="frs-namebar">
          <div className="frs-cname" style={{ fontSize: nameSize(p.name) }}>
            {p.name}
          </div>
          <i className="frs-namerule" aria-hidden />
          {sub && <div className="frs-csub">{sub}</div>}
        </div>
        <div className={cx("frs-band", `is-${p.state}`)} style={sold ? teamVars(helpers.teamColour(p.teamName)) : undefined}>
          {sold ? (
            <>
              <span className="frs-band-k">{p.teamName}</span>
              <span className="frs-band-v">
                <b>{helpers.formatPts(p.amtSold ?? 0)}</b> Pts
              </span>
            </>
          ) : (
            <>
              <span className="frs-band-k">{STATE_LABEL[p.state]}</span>
              <span className="frs-band-v">
                Base <b>{helpers.formatPts(p.basePrice)}</b> Pts
              </span>
            </>
          )}
        </div>
        <div className="frs-foil">
          <div className="frs-foil-band" />
        </div>
        <div className="frs-gloss" />
      </div>
    </div>
  );
};

/** The card starts face-down and flips to its face. */
const FlipIn = ({ children, motionOn, delay }: { children: ReactNode; motionOn: boolean; delay: number }) => (
  <div className="frs-flip">
    <motion.div
      className="frs-flipper"
      initial={motionOn ? { rotateY: 180 } : false}
      animate={{ rotateY: 0 }}
      transition={{ delay, duration: 0.65, ease: EASE_FLIP }}
    >
      <div className="frs-side">{children}</div>
      <div className="frs-side frs-side-back" aria-hidden>
        <CardBack />
      </div>
    </motion.div>
  </div>
);

/** Pointer tilt + foil follow, written straight to CSS variables (no re-render). */
const tiltHandlers = (on: boolean) =>
  on
    ? {
        onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
          if (e.pointerType !== "mouse") return;
          const el = e.currentTarget;
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          el.style.setProperty("--rx", `${((0.5 - y) * 14).toFixed(2)}deg`);
          el.style.setProperty("--ry", `${((x - 0.5) * 16).toFixed(2)}deg`);
          el.style.setProperty("--mx", x.toFixed(3));
          el.style.setProperty("--my", y.toFixed(3));
        },
        onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
          const el = e.currentTarget;
          el.style.removeProperty("--rx");
          el.style.removeProperty("--ry");
          el.style.removeProperty("--mx");
          el.style.removeProperty("--my");
        },
      }
    : {};

const PlayerCard = ({ p, helpers, motionOn, i }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  // Only the first STAGGER cards deal in and flip; a 300-card registry just appears.
  const intro = motionOn && i < STAGGER;
  return (
    <motion.div
      className="frs-cell"
      initial={intro ? { opacity: 0, y: -160, x: ((i % 5) - 2) * -40, rotate: ((i % 7) - 3) * 7, scale: 0.7 } : false}
      animate={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
      transition={{ delay: Math.min(i, STAGGER) * 0.05, type: "spring", stiffness: 210, damping: 20, mass: 0.8 }}
    >
      <button type="button" className="frs-cardbtn" onClick={() => helpers.openPlayer(p)} {...tiltHandlers(motionOn)}>
        <div className="frs-tilt">
          <div className="frs-cardbox">
            {intro ? (
              <FlipIn motionOn delay={0.15 + i * 0.045}>
                <CardFace p={p} helpers={helpers} />
              </FlipIn>
            ) : (
              <CardFace p={p} helpers={helpers} />
            )}
          </div>
        </div>
      </button>
    </motion.div>
  );
};

/* ── Player panel ─────────────────────────────────────────────────────── */

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const close = () => helpers.openPlayer(null);
  const tier = p ? tierOf(p) : null;
  const sold = p?.state === "sold";
  const meta = p ? joinParts([p.skill, p.age ? `${p.age} yrs` : null, p.city]) : "";
  // Batting and bowling pair up; form takes a full row. Missing ones are left out.
  const pair = p
    ? [
        { k: "Batting", v: p.battingStyle, wide: false },
        { k: "Bowling", v: p.bowlingStyle, wide: false },
      ].filter((f) => f.v)
    : [];
  const facts = p?.form ? [...pair, { k: "Form", v: p.form, wide: true }] : pair;
  return (
    <AnimatePresence>
      {p && tier && (
        <motion.div
          key="frs-overlay"
          className="frs-overlay"
          style={tierVars(tier)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={close}
        >
          <div className="frs-overlay-rays" aria-hidden>
            <motion.div
              style={{ position: "absolute", inset: 0 }}
              initial={motionOn ? { scale: 0.3, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.7, ease: "easeOut" }}
            >
              <div className="frs-rays-spin" />
            </motion.div>
          </div>
          <motion.div
            key={p._id}
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player card`}
            className="frs-panel"
            style={sold ? teamVars(helpers.teamColour(p.teamName)) : undefined}
            onClick={(e) => e.stopPropagation()}
            initial={motionOn ? { opacity: 0, y: 36, scale: 0.96 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, transition: { duration: 0.18 } }}
            transition={{ duration: 0.38, ease: EASE_OUT }}
          >
            <button ref={closeRef} type="button" className="frs-close" onClick={close} aria-label="Close player card">
              <CloseIcon />
            </button>
            <div className="frs-panel-card">
              <div className="frs-cardbox">
                <FlipIn motionOn={motionOn} delay={0.2}>
                  <CardFace p={p} helpers={helpers} />
                </FlipIn>
              </div>
            </div>
            <div className="frs-panel-info">
              <div className="frs-chips">
                <span className="frs-chip frs-chip-tier">
                  <i className="frs-gem" aria-hidden />
                  {tier.label}
                </span>
                <span className="frs-chip">No. {p.auctionSerialNumber}</span>
                {p.playerCategory && <span className="frs-chip">{catLabel(p.playerCategory)}</span>}
              </div>
              <h2 className="frs-pname">{p.name}</h2>
              {meta && <p className="frs-pmeta">{meta}</p>}
              {facts.length > 0 && (
                <dl className="frs-pgrid">
                  {facts.map((f, i) => (
                    <div key={f.k} className={f.wide || (i === facts.length - 1 && i % 2 === 0) ? "is-wide" : undefined}>
                      <dt>{f.k}</dt>
                      <dd>{f.v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className={cx("frs-outcome", `is-${p.state}`)}>
                <motion.div
                  className="frs-stamp"
                  initial={motionOn ? { scale: 1.9, opacity: 0, rotate: -6 } : { rotate: -6 }}
                  animate={{ scale: 1, opacity: 1, rotate: -6 }}
                  transition={{ delay: 0.8, type: "spring", stiffness: 420, damping: 17 }}
                >
                  <span className="frs-stamp-word">{sold ? "Sold" : p.state === "unsold" ? "Unsold" : "Yet to bid"}</span>
                  {sold && <span className="frs-stamp-team">{p.teamName}</span>}
                </motion.div>
                <div>
                  <span className="frs-k">{sold ? "Winning bid" : "Base price"}</span>
                  <span className="frs-outcome-num">
                    {helpers.formatPts(sold ? (p.amtSold ?? 0) : p.basePrice)}
                    <small>Pts</small>
                  </span>
                  <div className="frs-outcome-line">
                    {sold
                      ? `Sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts`
                      : p.state === "unsold"
                        ? "Went unsold at auction"
                        : "Not called yet — waiting in the deck"}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ── Shell ────────────────────────────────────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";
const NAV: [NavKey, string][] = [
  ["tournaments", "Tournaments"],
  ["players", "Players"],
  ["teams", "Teams"],
];

const Shell = ({ props, active, children }: { props: PageProps; active: NavKey; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn } = props;
  return (
    <div className={cx("ths-foilrush", !motionOn && "frs-still")}>
      <div className="frs-bg" aria-hidden>
        <div className="frs-curtains" />
        <div className="frs-spot" />
        <div className="frs-vignette" />
      </div>
      <header className="frs-head">
        <div className="frs-wrap frs-head-in">
          <button type="button" className="frs-brand" onClick={helpers.go.tournaments} aria-label="CricBid home: all tournaments">
            <span className="frs-brand-gem" aria-hidden />
            <span className="frs-brand-text">
              <span className="frs-brand-name">CricBid</span>
              <span className="frs-brand-sub">Card collection</span>
            </span>
          </button>
          <nav className="frs-nav" aria-label="Main">
            {NAV.map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={cx("frs-navbtn", active === k && "is-on")}
                aria-current={active === k ? "page" : undefined}
                onClick={() => helpers.go[k]()}
              >
                <i className="frs-navgem" aria-hidden />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="frs-wrap frs-main">{children}</main>
      <PlayerPanel {...props} />
    </div>
  );
};

const Empty = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="frs-empty">
    <Emblem />
    <h3>{title}</h3>
    <p>{text}</p>
    {action}
  </div>
);

/* ── Tournaments ──────────────────────────────────────────────────────── */

/** What a host's auction button says for a tournament in this state. */
const hostLabel = (status: TournamentStatus) =>
  status === "live" ? "Open auction room" : status === "completed" ? "Auction room" : "Start auction";

/**
 * Auctions running right now, pinned above the list. Drawn only when one is
 * actually on (the server counts an auction as on while it is started and
 * still taking bids), so most of the time there is nothing here at all.
 */
const OnNow = ({ list, helpers, motionOn }: { list: SiteTournament[]; helpers: SiteHelpers; motionOn: boolean }) => (
  <section className="frs-onnow" aria-label="Auctions happening now">
    {list.map((t, i) => {
      const host = helpers.auction?.canHost(t._id) ?? false;
      return (
        <motion.div
          key={t._id}
          className="frs-onnow-row"
          initial={motionOn ? { opacity: 0, y: 14 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + i * 0.06, duration: 0.4, ease: EASE_OUT }}
        >
          <span className="frs-onnow-tag">
            <i className="frs-livedot" aria-hidden />
            Auction on now
          </span>
          <button type="button" className="frs-onnow-name" onClick={() => helpers.go.tournament(t._id)}>
            {t.name}
          </button>
          <span className="frs-onnow-meta">
            <b>{t.soldCount}</b> of {t.playerCount} sold · <b>{helpers.formatPts(t.totalSpent)}</b> Pts spent
          </span>
          <span className="frs-onnow-ctas">
            {helpers.auction && (
              <button type="button" className="frs-btn frs-btn-gold frs-btn-sm" onClick={() => helpers.auction!.open(t._id)}>
                {host ? "Open auction room" : "Watch live"} <span aria-hidden>→</span>
              </button>
            )}
            <button type="button" className="frs-btn frs-btn-ghost frs-btn-sm" onClick={() => helpers.go.tournament(t._id)}>
              Players &amp; teams
            </button>
          </span>
        </motion.div>
      );
    })}
  </section>
);

const SetTile = ({ t, helpers, motionOn, i }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  const host = helpers.auction?.canHost(t._id) ?? false;
  return (
    <motion.article
      className={cx("frs-set", host && "has-host")}
      style={rayVars(t.status)}
      initial={motionOn ? { opacity: 0, y: 70, rotateX: 28, rotateZ: i % 2 ? 3 : -3, scale: 0.9 } : false}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, rotateZ: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ delay: 0.08 + (i % 3) * 0.09, duration: 0.7, ease: EASE_OUT }}
    >
      <button type="button" className="frs-set-btn" onClick={() => helpers.go.tournament(t._id)}>
        <div className="frs-set-pack">
          <Pack t={t} />
        </div>
        <div className="frs-set-info">
          <div className="frs-set-top">
            <StatusChip status={t.status} />
            <span className="frs-set-date">{helpers.formatDate(t.auctionDate)}</span>
          </div>
          <h3 className="frs-set-name">{t.name}</h3>
          {joinParts([t.city, t.hostName]) && <div className="frs-set-where">{joinParts([t.city, t.hostName])}</div>}
        </div>
        <div className="frs-set-foot">
          <dl className="frs-set-stats">
            <div>
              <dt>Teams</dt>
              <dd>{t.noOfTeams}</dd>
            </div>
            <div>
              <dt>Budget</dt>
              <dd>
                {helpers.formatPts(t.totalBudget)}
                <small>Pts</small>
              </dd>
            </div>
            <div>
              <dt>Squad</dt>
              <dd>
                {t.minPlayersPerTeam}–{t.maxPlayersPerTeam}
              </dd>
            </div>
          </dl>
          <CatChips t={t} helpers={helpers} />
          <Progress label={t.soldCount === 0 ? "Registered · none sold yet" : "Sold / registered"} value={t.soldCount} of={t.playerCount} motionOn={motionOn} />
        </div>
      </button>
      {host && (
        <div className="frs-set-host">
          <span>You manage this tournament</span>
          <button
            type="button"
            className={cx("frs-btn frs-btn-sm", t.status === "completed" ? "frs-btn-ghost" : "frs-btn-gold")}
            onClick={() => helpers.auction!.open(t._id)}
          >
            {hostLabel(t.status)} <span aria-hidden>→</span>
          </button>
        </div>
      )}
    </motion.article>
  );
};

type ListTab = "upcoming" | "completed";
const dateOf = (t: SiteTournament) => (t.auctionDate ? new Date(t.auctionDate).getTime() : NaN);

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const onNow = data.tournaments.filter((t) => t.status === "live");
  // An auction that is on also stays in Upcoming: it is not finished yet.
  const upcoming = useMemo(
    () =>
      data.tournaments
        .filter((t) => t.status !== "completed")
        .sort((x, y) => {
          const a = dateOf(x);
          const b = dateOf(y);
          if (Number.isNaN(a) && Number.isNaN(b)) return y.createdAt.localeCompare(x.createdAt);
          if (Number.isNaN(a)) return 1;
          if (Number.isNaN(b)) return -1;
          return a - b;
        }),
    [data.tournaments],
  );
  const completed = useMemo(
    () =>
      data.tournaments
        .filter((t) => t.status === "completed")
        .sort((x, y) => (dateOf(y) || 0) - (dateOf(x) || 0)),
    [data.tournaments],
  );
  const [tab, setTab] = useState<ListTab>(upcoming.length || !completed.length ? "upcoming" : "completed");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = (tab === "upcoming" ? upcoming : completed).filter(
    (t) => !q || t.name.toLowerCase().includes(q) || t.city.toLowerCase().includes(q),
  );
  const TABS: [ListTab, string, number][] = [
    ["upcoming", "Upcoming", upcoming.length],
    ["completed", "Completed", completed.length],
  ];
  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        eyebrow={`${data.tournaments.length} tournaments`}
        title="Tournaments"
        sub="Pick a tournament to see its players, its teams and who bought whom."
        motionOn={motionOn}
      />
      {onNow.length > 0 && <OnNow list={onNow} helpers={helpers} motionOn={motionOn} />}
      <div className="frs-controls frs-tcontrols">
        <div className="frs-tabs frs-ttabs" role="tablist" aria-label="Which tournaments">
          {TABS.map(([k, label, n]) => (
            <button
              key={k}
              type="button"
              role="tab"
              id={`frs-ttab-${k}`}
              aria-selected={tab === k}
              aria-controls="frs-tlist"
              className={cx("frs-tab", tab === k && "is-on")}
              onClick={() => setTab(k)}
            >
              <span>{label}</span>
              <b>{n}</b>
            </button>
          ))}
        </div>
        <label className="frs-search">
          <span className="frs-sr">Search tournaments</span>
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a tournament by name or city"
            aria-label="Find a tournament by name or city"
          />
        </label>
      </div>
      <section id="frs-tlist" role="tabpanel" aria-labelledby={`frs-ttab-${tab}`} className="frs-sec">
        {shown.length ? (
          <div className="frs-sets">
            {shown.map((t, i) => (
              <SetTile key={`${tab}-${t._id}`} t={t} helpers={helpers} motionOn={motionOn} i={i} />
            ))}
          </div>
        ) : (
          <Empty
            title={q ? "No tournament by that name" : tab === "upcoming" ? "No upcoming auctions" : "No completed auctions yet"}
            text={q ? "Check the spelling, or look in the other tab." : tab === "upcoming" ? "Every tournament here has finished its auction." : "Finished auctions will be listed here."}
            action={
              q ? (
                <button type="button" className="frs-btn frs-btn-ghost" onClick={() => setQuery("")}>
                  Clear search
                </button>
              ) : undefined
            }
          />
        )}
      </section>
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

const TeamSleeve = ({ team, helpers, motionOn, i }: { team: SiteTeam; helpers: SiteHelpers; motionOn: boolean; i: number }) => (
  <motion.div
    initial={motionOn ? { opacity: 0, x: i % 2 ? 60 : -60, rotateY: i % 2 ? -24 : 24, scale: 0.92 } : false}
    whileInView={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
    viewport={{ once: true, margin: "0px 0px -6% 0px" }}
    transition={{ delay: (i % 4) * 0.07, duration: 0.6, ease: EASE_OUT }}
    style={{ transformPerspective: 900 }}
  >
    <button type="button" className="frs-sleeve" style={teamVars(helpers.teamColour(team))} onClick={() => helpers.go.team(team._id)}>
      <span className="frs-sheen" aria-hidden />
      <span className="frs-sleeve-r1">
        <Crest team={team} helpers={helpers} size={40} />
        <span className="frs-sleeve-name">{team.name}</span>
      </span>
      <span className="frs-sleeve-r2">
        <span>Spent</span>
        <span>
          <b>{helpers.formatPts(team.totalSpent)}</b> Pts
        </span>
      </span>
      <Pockets n={team.players.length} max={team.maxPlayersPerTeam} />
    </button>
  </motion.div>
);

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const topBuys = [...data.players]
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 5);
  // Hosts get the auction room here, as on the classic page; everyone else
  // only while the auction is on, to watch it.
  const host = helpers.auction?.canHost(t._id) ?? false;
  const auctionCta = !helpers.auction ? null : host ? hostLabel(t.status) : t.status === "live" ? "Watch the auction live" : null;
  return (
    <Shell props={props} active="tournaments">
      <button type="button" className="frs-back" onClick={helpers.go.tournaments}>
        <span aria-hidden>←</span> All tournaments
      </button>
      <section className="frs-thero" style={rayVars(t.status)}>
        <motion.div
          className="frs-stage frs-thero-stage"
          initial={motionOn ? { opacity: 0, scale: 0.9 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          <Rays />
          <Pack t={t} float />
        </motion.div>
        <motion.div
          className="frs-thero-info"
          initial={motionOn ? { opacity: 0, y: 20 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5, ease: EASE_OUT }}
        >
          <div className="frs-chips">
            <StatusChip status={t.status} />
            {t.city && <span className="frs-chip">{t.city}</span>}
          </div>
          <h1 className="frs-tname">{t.name}</h1>
          <dl className="frs-facts">
            <div>
              <dt>Auction date</dt>
              <dd>{helpers.formatDate(t.auctionDate)}</dd>
            </div>
            {t.hostName && (
              <div>
                <dt>Hosted by</dt>
                <dd>{t.hostName}</dd>
              </div>
            )}
            {t.venue && (
              <div>
                <dt>Venue</dt>
                <dd>{t.venue}</dd>
              </div>
            )}
            {t.city && (
              <div>
                <dt>City</dt>
                <dd>{t.city}</dd>
              </div>
            )}
          </dl>
          <Plate
            cols={5}
            items={[
              { k: "Teams", v: t.noOfTeams },
              { k: "Budget / team", v: <Pts n={t.totalBudget} helpers={helpers} /> },
              { k: "Players / team", v: `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}` },
              { k: "Sold / reg.", v: `${t.soldCount} / ${t.playerCount}` },
              { k: "Total spent", v: <Pts n={t.totalSpent} helpers={helpers} /> },
            ]}
          />
          <Progress label="Cards pulled" value={t.soldCount} of={t.playerCount} motionOn={motionOn} />
          <div className="frs-ctas">
            {auctionCta && (
              <button type="button" className="frs-btn frs-btn-gold" onClick={() => helpers.auction!.open(t._id)}>
                {auctionCta} <span aria-hidden>→</span>
              </button>
            )}
            <button type="button" className={cx("frs-btn", auctionCta ? "frs-btn-ghost" : "frs-btn-gold")} onClick={helpers.go.players}>
              Player binder {!auctionCta && <span aria-hidden>→</span>}
            </button>
            <button type="button" className="frs-btn frs-btn-ghost" onClick={helpers.go.teams}>
              Team binders
            </button>
          </div>
        </motion.div>
      </section>

      <section className="frs-sec" aria-label="Categories and base prices">
        <SectionHead title="Rarity table" note="Category · base price" />
        <div className="frs-rarity-grid">
          {namedCats(t).map((c, i) => {
            const base = t.categoryBasePrices[c] ?? 0;
            const tier = catTier(c, base);
            const n = data.players.filter((p) => p.playerCategory === c).length;
            return (
              <motion.div
                key={c}
                className="frs-rarity"
                style={tierVars(tier)}
                initial={motionOn ? { opacity: 0, rotateY: 70 } : false}
                animate={{ opacity: 1, rotateY: 0 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.55, ease: EASE_FLIP }}
              >
                <div className="frs-rarity-in">
                  <div className="frs-rarity-tier">
                    <i className="frs-gem" aria-hidden />
                    {tier.label}
                  </div>
                  <div className="frs-rarity-cat">{catLabel(c)}</div>
                  <div className="frs-rarity-price">
                    {helpers.formatPts(base)}
                    <small>Pts base</small>
                  </div>
                  <div className="frs-rarity-count">{n} cards in this set</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {topBuys.length > 0 && (
        <section className="frs-sec" aria-label="Top buys">
          <SectionHead
            title="Top pulls"
            note="Biggest buys so far"
            action={
              <button type="button" className="frs-link" onClick={helpers.go.players}>
                All players <span aria-hidden>→</span>
              </button>
            }
          />
          <div className="frs-pulls">
            {topBuys.map((p, i) => (
              <div key={p._id} className="frs-pull">
                <div className="frs-pull-rank">#{i + 1} pull</div>
                <PlayerCard p={p} helpers={helpers} motionOn={motionOn} i={i} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="frs-sec" aria-label="Teams">
        <SectionHead
          title="Team binders"
          note={`${data.teams.length} teams`}
          action={
            <button type="button" className="frs-link" onClick={helpers.go.teams}>
              All teams <span aria-hidden>→</span>
            </button>
          }
        />
        <div className="frs-sleeves">
          {data.teams.map((team, i) => (
            <TeamSleeve key={team._id} team={team} helpers={helpers} motionOn={motionOn} i={i} />
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const STATES = ["all", "sold", "unsold", "remaining"] as const;

const Players = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const f = usePlayerFilters(data.players);
  const t = data.tournament;
  const clear = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell props={props} active="players">
      <PageTitle eyebrow={t.name} title="Player binder" sub={`${data.players.length} cards in the set. Tap any card to turn it over.`} motionOn={motionOn} />
      <div className="frs-controls">
        <label className="frs-search">
          <span className="frs-sr">Search players</span>
          <SearchIcon />
          <input
            type="search"
            value={f.query}
            onChange={(e) => f.setQuery(e.target.value)}
            placeholder="Search name, skill, city, team or serial no."
            aria-label="Search players by name, skill, city, team or serial number"
          />
        </label>
        <div className="frs-filter-row" role="group" aria-label="Category">
          <span className="frs-filter-label">Rarity</span>
          <button type="button" className={cx("frs-gemchip", f.category === "all" && "is-on")} aria-pressed={f.category === "all"} onClick={() => f.setCategory("all")}>
            All
          </button>
          {namedCats(t).map((c) => {
            const tier = catTier(c, t.categoryBasePrices[c] ?? 0);
            return (
              <button
                key={c}
                type="button"
                className={cx("frs-gemchip", f.category === c && "is-on")}
                style={tierVars(tier)}
                aria-pressed={f.category === c}
                onClick={() => f.setCategory(c)}
              >
                <i className="frs-gem" aria-hidden />
                {catLabel(c)}
              </button>
            );
          })}
        </div>
        <div className="frs-tabs" role="group" aria-label="Auction state">
          {STATES.map((s) => (
            <button key={s} type="button" className={cx("frs-tab", f.state === s && "is-on")} aria-pressed={f.state === s} onClick={() => f.setState(s)}>
              <span>{s === "all" ? "All" : STATE_LABEL[s]}</span>
              <b>{f.counts[s]}</b>
            </button>
          ))}
        </div>
      </div>
      {f.filtered.length ? (
        <>
          <p className="frs-count" aria-live="polite">
            Showing <b>{f.filtered.length}</b> of {data.players.length} cards
          </p>
          <div className={cx("frs-grid", f.filtered.length > 48 && "is-long")}>
            {f.filtered.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} i={i} />
            ))}
          </div>
        </>
      ) : (
        <Empty
          title="No cards match"
          text="Nothing in this binder fits that search and filter. Try another name, or clear the filters."
          action={
            <button type="button" className="frs-btn frs-btn-ghost" onClick={clear}>
              Clear filters
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const Binder = ({ team, helpers, motionOn, i }: { team: SiteTeam; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  const top = team.topBuy;
  const tier = top ? tierOf(top) : null;
  return (
    <motion.div
      initial={motionOn ? { opacity: 0, y: 24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + Math.min(i, 12) * 0.06, duration: 0.45, ease: EASE_OUT }}
    >
      <button type="button" className="frs-binder" style={teamVars(helpers.teamColour(team))} onClick={() => helpers.go.team(team._id)}>
        <span className="frs-sheen" aria-hidden />
        <span className="frs-rings" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="frs-binder-top">
          <Crest team={team} helpers={helpers} size={54} />
          <span className="frs-binder-id">
            <span className="frs-binder-name" style={{ display: "block" }}>
              {team.name}
            </span>
            <span className="frs-binder-owner" style={{ display: "block" }}>
              {team.owner.name ? `Owner · ${team.owner.name}` : "Owner TBA"}
            </span>
          </span>
        </span>
        <span className="frs-binder-money">
          <span>
            <span className="frs-k">Purse left</span>
            <span className="frs-big">
              {helpers.formatPts(team.remainingBudget)}
              <small>Pts</small>
            </span>
          </span>
          <span>
            <span className="frs-k" style={{ textAlign: "right" }}>
              Spent
            </span>
            <span className="frs-mid">
              {helpers.formatPts(team.totalSpent)}
              <small>Pts</small>
            </span>
          </span>
        </span>
        <span className="frs-squadline">
          <span className="frs-k">Squad</span>
          <span>
            <b>{team.players.length}</b> <span className="frs-k" style={{ display: "inline" }}>/ {team.maxPlayersPerTeam}</span>
          </span>
        </span>
        <Pockets n={team.players.length} max={team.maxPlayersPerTeam} />
        <span className="frs-topbuy">
          {top && tier ? (
            <>
              <span className="frs-avatar" style={tierVars(tier)}>
                <PlayerPhoto player={top} src={helpers.photoUrl(top)} masked={false} initialsClassName="frs-avatar-ini" />
              </span>
              <span className="frs-topbuy-text">
                <span className="frs-k">Top pull</span>
                <span className="frs-topbuy-name" style={{ display: "block" }}>
                  {top.name}
                </span>
              </span>
              <span className="frs-topbuy-price">{helpers.formatPts(top.amtSold ?? 0)}</span>
            </>
          ) : (
            <span className="frs-topbuy-none">No pulls yet — the binder is empty</span>
          )}
        </span>
      </button>
    </motion.div>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell props={props} active="teams">
      <PageTitle eyebrow={data.tournament.name} title="Team binders" sub={`${data.teams.length} teams, each filling a binder of ${data.tournament.maxPlayersPerTeam} pockets.`} motionOn={motionOn} />
      <div className="frs-controls frs-teamsearch">
        <label className="frs-search">
          <span className="frs-sr">Search teams</span>
          <SearchIcon />
          <input
            type="search"
            value={s.query}
            onChange={(e) => s.setQuery(e.target.value)}
            placeholder="Search teams, owners or players"
            aria-label="Search teams, owners or players"
          />
        </label>
      </div>
      {s.filtered.length ? (
        <div className="frs-binders">
          {s.filtered.map((team, i) => (
            <Binder key={team._id} team={team} helpers={helpers} motionOn={motionOn} i={i} />
          ))}
        </div>
      ) : (
        <Empty
          title="No binders match"
          text="No team, owner or player fits that search."
          action={
            <button type="button" className="frs-btn frs-btn-ghost" onClick={() => s.setQuery("")}>
              Clear search
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams">
      <button type="button" className="frs-back" onClick={helpers.go.teams}>
        <span aria-hidden>←</span> Back to teams
      </button>
      <motion.section
        className="frs-teamhero"
        style={teamVars(helpers.teamColour(t))}
        initial={motionOn ? { opacity: 0, y: 22 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      >
        <div className="frs-teamhero-rays" aria-hidden>
          <div className="frs-rays-spin" />
        </div>
        <motion.div
          initial={motionOn ? { rotate: -90, scale: 0.4, opacity: 0 } : false}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 220, damping: 14 }}
        >
          <Crest team={t} helpers={helpers} size={120} />
        </motion.div>
        <div className="frs-teamhero-info">
          <div className="frs-eyebrow">Team binder · {data.tournament.name}</div>
          <h1 className="frs-teamname">{t.name}</h1>
          <dl className="frs-owner">
            <div>
              <dt>Owner</dt>
              <dd>{t.owner.name || "TBA"}</dd>
            </div>
            {t.owner.mobile && (
              <div>
                <dt>Mobile</dt>
                <dd>{t.owner.mobile}</dd>
              </div>
            )}
            {t.owner.email && (
              <div>
                <dt>Email</dt>
                <dd>{t.owner.email}</dd>
              </div>
            )}
          </dl>
        </div>
      </motion.section>

      <div className="frs-teamstats" style={teamVars(helpers.teamColour(t))}>
        <Plate
          items={[
            { k: "Spent", v: <Pts n={t.totalSpent} helpers={helpers} /> },
            { k: "Purse left", v: <Pts n={t.remainingBudget} helpers={helpers} /> },
            { k: "Squad", v: `${t.players.length} / ${t.maxPlayersPerTeam}` },
            { k: "Slots open", v: open },
          ]}
        />
        <Pockets n={t.players.length} max={t.maxPlayersPerTeam} big />
        <span className="frs-sr">{Math.round(squadFill(t) * 100)}% of the squad filled</span>
      </div>

      <section className="frs-sec" aria-label="Squad">
        <SectionHead title="The squad" note={t.players.length ? `${t.players.length} cards · by price` : "No cards yet"} />
        {t.players.length ? (
          <div className="frs-grid">
            {t.players.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} i={i} />
            ))}
          </div>
        ) : (
          <Empty title="An empty binder" text="This team hasn't pulled a card yet. Players appear here as soon as they're bought." />
        )}
      </section>

      {open > 0 && (
        <section className="frs-sec" aria-label="Open slots">
          <SectionHead title="Open pockets" note={`${open} slots to fill`} />
          <div className="frs-slots" aria-hidden>
            {Array.from({ length: open }, (_, i) => (
              <div key={i} className="frs-slot">
                <Emblem />
              </div>
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
