import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Team } from "@/types/auction";
import type { Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { RollingNumber, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { CardBack, CardFace, FlipCard, SealedPack, TIERS, buildCard, tierOf, tierVars, type CardData, type Tier } from "./Card";
import "./cardpack.css";

/**
 * CARD PACK — the auction as a trading-card pack opening.
 *
 * A velvet stage under a spotlight. Every player is a premium card with a
 * rarity tier (Icon = Legendary gold, A = Epic purple, B = Rare blue,
 * C = Common silver). A new player is a pack pull: the card back drops in,
 * shakes, light rays burst and it flips to its face. Bids tilt the card
 * toward the leading team's sleeve and shine the price plate. SOLD stamps the
 * card in the buyer's colour and sends it flying into their binder sleeve; a
 * record sale is a LEGENDARY PULL. Unsold cards go grey and back to the deck.
 */

const FONTS = ["Teko:wght@400;500;600;700", "Barlow+Condensed:wght@500;600;700;800", "Barlow:wght@400;500;600;700"];
const GOLD = "#f5c451";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const pad2 = (n: number) => String(n).padStart(2, "0");
const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/** Dark or light ink for text sitting on a colour. */
const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10) / 255);
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.62 ? "#14061f" : "#ffffff";
};

const teamVars = (colour: string): CSSProperties =>
  ({ "--cp-c": colour, "--cp-c-rgb": rgb(colour), "--cp-c-ink": inkOn(colour) }) as CSSProperties;

/* ── Small hooks ──────────────────────────────────────────────────────── */

const useViewport = () => {
  const read = () => ({ w: typeof window === "undefined" ? 1920 : window.innerWidth, h: typeof window === "undefined" ? 1080 : window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
};

const useElementSize = <T extends HTMLElement>(): [RefObject<T>, { w: number; h: number }] => {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setSize((s) => (Math.abs(s.w - r.width) < 1 && Math.abs(s.h - r.height) < 1 ? s : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
};

const cardFor = (model: StageModel, helpers: StageHelpers) =>
  model.player
    ? buildCard(model.player, { serial: model.serial, lot: model.lot, cricHeroes: model.cricHeroes, tournament: model.tournamentName, fmt: helpers.formatPts })
    : null;

const momentCard = (m: Moment, model: StageModel, helpers: StageHelpers) =>
  buildCard(m.player, {
    serial: m.player.auctionSerialNumber ?? null,
    lot: model.lot,
    cricHeroes: null,
    tournament: model.tournamentName,
    fmt: helpers.formatPts,
    tier: m.kind === "sold" && m.record ? TIERS.legendary : undefined,
  });

const nameSize = (name: string, scale = 1) => {
  const n = (name || "").length;
  return `${(n <= 12 ? 6.2 : n <= 16 ? 5.4 : n <= 22 ? 4.5 : 3.7) * scale}em`;
};

/* ── Header ───────────────────────────────────────────────────────────── */

const Countdown = ({ c }: { c: { secondsLeft: number; total: number } }) => {
  const r = 15;
  const len = 2 * Math.PI * r;
  const share = c.total > 0 ? Math.max(0, Math.min(1, c.secondsLeft / c.total)) : 0;
  const low = c.secondsLeft <= 5;
  return (
    <div className={cx("cp-count", low && "cp-count-low")}>
      <svg viewBox="0 0 36 36" aria-hidden>
        <circle cx="18" cy="18" r={r} className="cp-count-track" />
        <circle cx="18" cy="18" r={r} className="cp-count-arc" strokeDasharray={len} strokeDashoffset={len * (1 - share)} />
      </svg>
      <b>{c.secondsLeft}</b>
    </div>
  );
};

const Header = ({ model }: { model: StageModel }) => (
  <header className="cp-head">
    <div className="cp-brand">
      <div className="cp-brand-gem" />
      <div className="cp-brand-text">
        <div className="cp-brand-name">{model.tournamentName}</div>
        <div className="cp-brand-sub">Player pack opening</div>
      </div>
    </div>
    <div className="cp-head-r">
      {model.lot > 0 && (
        <div className="cp-hchip">
          <span>Pack</span>
          <b>{pad2(model.lot)}</b>
        </div>
      )}
      {model.category && (
        <div className="cp-hchip">
          <span>Set</span>
          <b className="cp-hchip-word">{model.category}</b>
        </div>
      )}
      {model.viewerCount !== null && (
        <div className="cp-hchip">
          <i className="cp-live" />
          <b>{model.viewerCount}</b>
          <span>watching</span>
        </div>
      )}
      {model.countdown && <Countdown c={model.countdown} />}
    </div>
  </header>
);

/* ── Price plate + feed ───────────────────────────────────────────────── */

const Plate = ({ model, helpers, settings, tier, compact }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; tier: Tier; compact?: boolean }) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const has = model.currentBid > 0;
  const punch = useAnimationControls();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!model.pulse || !settings.motionOn) return;
    void punch.start({ scale: model.pulse.direction === "up" ? [1.1, 1] : [0.94, 1] }, { type: "spring", stiffness: 520, damping: 17 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const next = has ? model.currentBid + model.bidIncrement : model.openingBid;
  return (
    <div className={cx("cp-plate", compact && "cp-plate-compact")} style={{ ...tierVars(tier), "--cp-lead": colour, "--cp-lead-rgb": rgb(colour) } as CSSProperties}>
      {model.pulse && settings.motionOn && (
        <>
          <motion.div
            key={`f${model.pulse.key}`}
            className="cp-plate-flash"
            style={{ background: model.pulse.direction === "up" ? colour : "#64748b" }}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          />
          <motion.div
            key={`s${model.pulse.key}`}
            className="cp-plate-shine"
            initial={{ x: "-140%" }}
            animate={{ x: "420%" }}
            transition={{ duration: 0.62, ease: [0.3, 0.6, 0.3, 1] }}
          >
            <i />
          </motion.div>
        </>
      )}
      <div className="cp-plate-price">
        <div className="cp-label">{has ? "Current bid" : "Opening at"}</div>
        <motion.div className="cp-amount" animate={punch}>
          <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="cp-amount-num" />
          <span className="cp-amount-unit">Pts</span>
        </motion.div>
        <div className="cp-next">{has ? `Next bid ${helpers.formatPts(next)} Pts` : "Base price · the first bid takes it"}</div>
      </div>
      <div className={cx("cp-plate-lead", !leader && "cp-plate-lead-empty")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            className="cp-lead-in"
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -28, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {leader ? (
              <>
                <img className="cp-lead-logo" src={helpers.teamLogo(leader)} alt="" />
                <div className="cp-lead-text">
                  <div className="cp-label">Leading</div>
                  <div className="cp-lead-name">{leader.name}</div>
                </div>
              </>
            ) : (
              <div className="cp-lead-text">
                <div className="cp-label">Leading</div>
                <div className="cp-lead-none">Awaiting first bid</div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const Feed = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => (
  <div className="cp-feed">
    <span className="cp-label cp-feed-k">Bid log</span>
    <div className={cx("cp-feed-row", model.feed.length > 1 && "cp-feed-fade")}>
      {model.feed.length === 0 ? (
        <span className="cp-feed-empty">No bids on this card yet</span>
      ) : (
        <AnimatePresence initial={false}>
          {model.feed.slice(0, 4).map((b, i) => {
            const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
            return (
              <motion.div
                layout
                key={b.key}
                className={cx("cp-fchip", i === 0 && "cp-fchip-new")}
                style={teamVars(c)}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.8 - i * 0.15), x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <i />
                <span className="cp-fname">{b.teamName}</span>
                <span className="cp-famt">{helpers.formatPts(b.amount)}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      )}
    </div>
  </div>
);

/* ── Info column ──────────────────────────────────────────────────────── */

const item = {
  hidden: { opacity: 0, x: 40 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] as const } },
};

const PlayerInfo = ({ model, helpers, settings, card, phone }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; card: CardData; phone: boolean }) => {
  const p = card.player;
  const cat = (p.playerCategory || "").trim();
  return (
    <motion.div
      className="cp-info"
      style={tierVars(card.tier)}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
      variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.85 } } }}
    >
      <motion.div variants={item} className="cp-chips">
        <span className="cp-chip cp-chip-tier">
          <i className="cp-gem" />
          {card.tier.label}
        </span>
        {cat && cat.toLowerCase() !== "all" && <span className="cp-chip">Category {cat}</span>}
        {model.serial !== null && <span className="cp-chip">No. {model.serial}</span>}
      </motion.div>
      <motion.h1 variants={item} className="cp-name" style={{ fontSize: nameSize(p.name, phone ? 0.62 : 1) }}>
        {p.name}
      </motion.h1>
      <motion.div variants={item} className="cp-meta">
        {[p.skill, p.age ? `${p.age} yrs` : null, `Base ${helpers.formatPts(model.openingBid)} Pts`].filter(Boolean).join("   ·   ")}
      </motion.div>
      <motion.div variants={item}>
        <Plate model={model} helpers={helpers} settings={settings} tier={card.tier} />
      </motion.div>
      {settings.bidFeed && (
        <motion.div variants={item}>
          <Feed model={model} helpers={helpers} />
        </motion.div>
      )}
    </motion.div>
  );
};

const BetweenInfo = ({ model, helpers, phone }: { model: StageModel; helpers: StageHelpers; phone: boolean }) => {
  const signed = model.teams.reduce((a, t) => a + (t.playersCount ?? 0), 0);
  const spent = model.teams.reduce((a, t) => a + (t.totalSpent ?? 0), 0);
  const deep = model.teams.reduce<Team | null>((best, t) => (!best || (t.remainingBudget ?? 0) > (best.remainingBudget ?? 0) ? t : best), null);
  const title = model.notice ?? "Next player coming up";
  return (
    <motion.div
      className="cp-info"
      style={tierVars(TIERS.epic)}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5, delay: 0.15 }}
    >
      <div className="cp-chips">
        <span className="cp-chip cp-chip-tier">
          <i className="cp-gem" />
          Next pack
        </span>
      </div>
      <h1 className="cp-name" style={{ fontSize: nameSize(title, (phone ? 0.62 : 1) * (model.notice ? 0.75 : 0.9)) }}>
        {title}
      </h1>
      <div className="cp-meta">{model.tournamentName}</div>
      <div className="cp-tally">
        <div>
          <span className="cp-label">Cards signed</span>
          <b>{signed}</b>
        </div>
        <div>
          <span className="cp-label">Pts spent</span>
          <b>{helpers.formatPts(spent)}</b>
        </div>
        {deep && (
          <div className="cp-tally-wide">
            <span className="cp-label">Deepest purse</span>
            <b>{helpers.formatPts(deep.remainingBudget ?? 0)}</b>
            <em>{deep.name}</em>
          </div>
        )}
      </div>
    </motion.div>
  );
};

/* ── Binder: team sleeves + the deck ──────────────────────────────────── */

const Sleeve = ({
  team,
  model,
  helpers,
  settings,
  host,
  catchKey,
}: {
  team: Team;
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  host?: RoomProps["host"];
  catchKey: number | null;
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const status = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  const isHost = !!host?.isHost;
  const inner = (
    <>
      <span className="cp-sleeve-band" />
      <span className="cp-sleeve-sheen" />
      {st.leading && model.pulse && settings.motionOn && (
        <motion.span key={model.pulse.key} className="cp-sleeve-flash" initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 0.65 }} />
      )}
      {catchKey !== null && settings.motionOn && (
        <>
          <motion.span key={`c${catchKey}`} className="cp-sleeve-flash" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.35] }} transition={{ delay: 2.0, duration: 1.2 }} />
          <motion.span
            key={`p${catchKey}`}
            className="cp-sleeve-plus"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: [0, 1, 1, 0], y: [10, 0, -6, -14] }}
            transition={{ delay: 2.0, duration: 2.2, times: [0, 0.15, 0.75, 1] }}
          >
            +1 card
          </motion.span>
        </>
      )}
      <span className="cp-sleeve-r1">
        <img className="cp-sleeve-logo" src={helpers.teamLogo(team)} alt="" />
        <span className="cp-sleeve-name">{team.name}</span>
        {st.leading && <span className="cp-sleeve-tag">Lead</span>}
      </span>
      <span className="cp-sleeve-r2">
        <span className="cp-sleeve-purse">{helpers.formatPts(team.remainingBudget ?? 0)}</span>
        <span className="cp-sleeve-unit">Pts left</span>
        <span className="cp-sleeve-slots">
          {st.slotsLeft} slot{st.slotsLeft === 1 ? "" : "s"}
        </span>
      </span>
      <span className="cp-sleeve-bar">
        <i style={{ transform: `scaleX(${st.purseShare})` }} />
      </span>
      {isHost && <span className={cx("cp-sleeve-status", warn && !st.leading && "cp-bad", st.leading && "cp-good")}>{status}</span>}
    </>
  );
  const className = cx("cp-sleeve", st.leading && "cp-lead", catchKey !== null && "cp-bought", isHost && "cp-hostable", isHost && warn && !st.leading && "cp-warn");
  if (isHost && host) {
    return (
      <button
        type="button"
        data-cp-team={String(team._id)}
        className={className}
        style={teamVars(colour)}
        onClick={() => host.bid(String(team._id))}
        aria-label={`${team.name}: ${status}`}
      >
        {inner}
      </button>
    );
  }
  return (
    <div data-cp-team={String(team._id)} className={className} style={teamVars(colour)}>
      {inner}
    </div>
  );
};

const Deck = ({ catchKey, motionOn }: { catchKey: number | null; motionOn: boolean }) => (
  <div className="cp-deck" data-cp-deck="" aria-hidden>
    <div className="cp-deck-stack">
      <div className="cp-deck-c cp-deck-c1">
        <CardBack />
      </div>
      <div className="cp-deck-c cp-deck-c2">
        <CardBack />
      </div>
      <div className="cp-deck-c cp-deck-c3">
        <CardBack />
      </div>
      {catchKey !== null && motionOn && (
        <motion.div key={catchKey} className="cp-deck-catch" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0] }} transition={{ delay: 2.0, duration: 1 }} />
      )}
    </div>
    <div className="cp-deck-label">
      <b>The deck</b>
      <span>Unsold cards go back</span>
    </div>
  </div>
);

/* ── The SOLD / UNSOLD moment ─────────────────────────────────────────── */

/** Gold foil title with a glint: a narrow window slides right while the bright copy inside slides left, so only the letters shine. */
const LegendWord = ({ motionOn }: { motionOn: boolean }) => {
  const t = { delay: 1.0, duration: 1.1, repeat: Infinity, repeatDelay: 2.4, ease: [0.45, 0, 0.55, 1] as const };
  return (
    <>
      <span className="cp-legend-word">Legendary pull</span>
      {motionOn && (
        <motion.span className="cp-legend-win" initial={{ x: "-100%" }} animate={{ x: "560%" }} transition={t}>
          <motion.span className="cp-legend-word cp-legend-glint" initial={{ x: "18%" }} animate={{ x: "-100.8%" }} transition={t}>
            Legendary pull
          </motion.span>
        </motion.span>
      )}
    </>
  );
};

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
  const r = 13 + (i % 3) * 4;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, s: 0.6 + (i % 3) * 0.35 };
});

const MomentStage = ({
  moment,
  model,
  helpers,
  settings,
  cardFs,
  rootRef,
  phone,
}: {
  moment: Moment;
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  cardFs: number;
  rootRef: RefObject<HTMLDivElement>;
  phone: boolean;
}) => {
  const sold = moment.kind === "sold";
  const record = sold && moment.record;
  const team = sold ? moment.team : null;
  const colour = sold ? helpers.teamColour(team) : "#71717a";
  const card = momentCard(moment, model, helpers);
  const cardRef = useRef<HTMLDivElement>(null);
  const [fly, setFly] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!settings.motionOn || phone) return;
    const t = setTimeout(() => {
      const root = rootRef.current;
      const from = cardRef.current?.getBoundingClientRect();
      const sel = sold && team ? `[data-cp-team="${CSS.escape(String(team._id))}"]` : "[data-cp-deck]";
      const to = root?.querySelector(sel)?.getBoundingClientRect();
      if (!root || !from || !to) return;
      const s = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
      setFly({ x: (to.left + to.width / 2 - (from.left + from.width / 2)) / s, y: (to.top + to.height / 2 - (from.top + from.height / 2)) / s });
    }, 1350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment.key]);

  const rayRgb = record ? rgb(GOLD) : sold ? rgb(colour) : "120,120,130";
  return (
    <motion.div
      className={cx("cp-moment", `cp-moment-${moment.kind}`, record && "cp-moment-record")}
      style={{ "--cp-m": colour, "--cp-m-rgb": rgb(colour), "--cp-ray": rayRgb } as CSSProperties}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      <div className="cp-stagecol">
        <div className="cp-mcard-wrap" style={{ fontSize: cardFs }}>
          {sold && (
            <motion.div className={cx("cp-rays", record && "cp-rays-record")} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, duration: 0.6 }}>
              <div className="cp-rays-spin" />
              {record && <div className="cp-rays-spin cp-rays-counter" />}
            </motion.div>
          )}
          <div className="cp-floorglow" />
          <motion.div
            ref={cardRef}
            className="cp-mcard"
            initial={sold ? { scale: 0.84, y: 40, rotate: 0 } : { scale: 1, y: 0, rotate: 0 }}
            animate={sold ? { scale: 1, y: 0, rotate: -2.5 } : { scale: [1, 1, 0.9], y: [0, 0, 26], rotate: [0, 0, -4], opacity: [1, 1, 0.55] }}
            transition={sold ? { type: "spring", stiffness: 210, damping: 18 } : { duration: 2.2, times: [0, 0.6, 1], ease: "easeInOut" }}
          >
            <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} grey={!sold} />
            <div className="cp-stamp-pos">
              <motion.div
                className="cp-stamp"
                style={{ "--cp-stamp": colour, "--cp-stamp-ink": inkOn(colour) } as CSSProperties}
                initial={{ scale: sold ? 2.8 : 1.6, opacity: 0, rotate: -26 }}
                animate={{ scale: 1, opacity: 1, rotate: sold ? -12 : -7 }}
                transition={{ delay: sold ? 0.34 : 0.4, type: "spring", stiffness: sold ? 560 : 300, damping: sold ? 22 : 26 }}
              >
                <div className="cp-stamp-word">{sold ? "Sold" : "Unsold"}</div>
                <div className="cp-stamp-team">{sold ? team?.name ?? "" : "Back to the deck"}</div>
              </motion.div>
            </div>
            {sold && settings.motionOn && (
              <div className="cp-sparks">
                {SPARKS.map((s, i) => (
                  <motion.span
                    key={i}
                    className="cp-spark"
                    style={{ background: i % 3 === 0 ? "#fff" : record ? GOLD : colour }}
                    initial={{ x: 0, y: 0, scale: 0, rotate: 45, opacity: 1 }}
                    animate={{ x: `${s.x}em`, y: `${s.y}em`, scale: [0, s.s, 0], rotate: 45, opacity: [1, 1, 0] }}
                    transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
                  />
                ))}
              </div>
            )}
          </motion.div>
          {fly && (
            <motion.div
              className="cp-ghost"
              initial={{ x: 0, y: 0, scale: 0.9, opacity: 0, rotate: -2 }}
              animate={{ x: fly.x, y: fly.y, scale: 0.14, opacity: [0, 1, 1, 0], rotate: sold ? 10 : -14 }}
              transition={{ duration: 0.7, ease: [0.55, 0, 0.75, 0.35], opacity: { duration: 0.7, times: [0, 0.1, 0.85, 1] } }}
            >
              {sold ? <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} /> : <CardBack />}
            </motion.div>
          )}
        </div>
      </div>
      <div className="cp-mtext">
        {record && (
          <motion.div className="cp-legend" initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.5, duration: 0.5, ease: [0.2, 0.9, 0.3, 1.2] }}>
            <LegendWord motionOn={settings.motionOn} />
          </motion.div>
        )}
        <motion.div className="cp-kicker" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55, duration: 0.4 }}>
          {record ? "Record sale · the highest price of this auction" : sold ? `Sold${model.lot ? ` · Pack ${pad2(model.lot)}` : ""}` : "Unsold"}
        </motion.div>
        <motion.div className="cp-mname" style={{ fontSize: nameSize(moment.player.name, phone ? 0.5 : 0.82) }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.62, duration: 0.4 }}>
          {moment.player.name}
        </motion.div>
        {sold ? (
          <>
            <motion.div className="cp-signed" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.72, duration: 0.4 }}>
              {team && <img src={helpers.teamLogo(team)} alt="" />}
              <div className="cp-signed-text">
                <div className="cp-label">Signed to</div>
                <div className="cp-signed-team">{team?.name ?? "—"}</div>
              </div>
            </motion.div>
            <motion.div className="cp-mprice" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.82, type: "spring", stiffness: 380, damping: 20 }}>
              <span className="cp-mprice-num">{helpers.formatPts(moment.amount)}</span>
              <span className="cp-mprice-unit">Pts</span>
            </motion.div>
          </>
        ) : (
          <motion.div className="cp-unsold-line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75, duration: 0.5 }}>
            No bids at {helpers.formatPts(moment.player.basePrice ?? 0)} Pts. The card goes back into the deck.
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

/* ── The stage (Room and Fullscreen share it) ─────────────────────────── */

const Stage = ({ mode, model, helpers, settings, host }: { mode: "room" | "full"; model: StageModel; helpers: StageHelpers; settings: StageSettings; host?: RoomProps["host"] }) => {
  const vp = useViewport();
  const phone = mode === "room" && vp.w < 768;
  const rootFs = mode === "full" ? 16 : Math.max(12, Math.min(22, Math.min(vp.w * 0.0078, vp.h * 0.014)));
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const shake = useAnimationControls();
  const { canvasRef, fire } = useConfetti();

  const p = model.player;
  const m = model.moment;
  const card = cardFor(model, helpers);

  const cardFs = phone ? Math.min(20, (vp.w * 0.62) / 20) : Math.max(7, Math.min(stage.w / 21.5, (stage.h - 8) / 29.4));

  // Binder columns: one row when the sleeves fit at 12em, otherwise balanced rows.
  const n = model.teams.length || 1;
  const width = mode === "full" ? 1920 : vp.w;
  const availW = width - rootFs * (mode === "full" ? 6 : 4.8) - (phone ? 0 : rootFs * 12.2);
  const perRow = Math.max(1, Math.floor(availW / (rootFs * 12)));
  const rows = Math.ceil(n / perRow);
  const cols = phone ? 2 : Math.ceil(n / rows);

  const leaderIdx = model.leadingTeam ? model.teams.findIndex((t) => String(t._id) === String(model.leadingTeam?._id)) : -1;
  const side = leaderIdx < 0 ? null : cols > 1 ? ((leaderIdx % cols) / (cols - 1)) * 2 - 1 : 0;

  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (settings.screenShake) {
      void shake.start({ x: m.record ? [0, -18, 15, -11, 8, -4, 2, 0] : [0, -12, 10, -6, 4, 0] }, { delay: 0.4, duration: m.record ? 0.6 : 0.42 });
    }
    if (settings.confetti) {
      const root = rootRef.current?.getBoundingClientRect();
      const col = stageRef.current?.getBoundingClientRect();
      const origin = root && col ? { x: (col.left + col.width / 2 - root.left) / root.width, y: (col.top + col.height * 0.42 - root.top) / root.height } : { x: 0.3, y: 0.45 };
      const colors = m.record ? [GOLD, "#fff3c4", "#ffffff", "#b07d22"] : [helpers.teamColour(m.team), "#ffffff", tierOf(m.player).glow];
      timers.push(setTimeout(() => fire({ particleCount: m.record ? 130 : 90, spread: 78, startVelocity: 44, origin, colors, scalar: 1.05, ticks: 220 }), 420));
      if (m.record) {
        timers.push(setTimeout(() => fire({ particleCount: 110, angle: 62, spread: 58, startVelocity: 62, origin: { x: 0, y: 0.85 }, colors, ticks: 260 }), 800));
        timers.push(setTimeout(() => fire({ particleCount: 110, angle: 118, spread: 58, startVelocity: 62, origin: { x: 1, y: 0.85 }, colors, ticks: 260 }), 950));
      }
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);

  const soldTeamId = m && m.kind === "sold" && m.team ? String(m.team._id) : null;
  const momentRgb = m && m.kind === "sold" ? rgb(m.record ? GOLD : helpers.teamColour(m.team)) : "60,60,70";

  return (
    <div
      ref={rootRef}
      className={cx("th-cardpack", mode === "room" ? "cp-room" : "cp-full", phone && "cp-phone", !settings.motionOn && "cp-still")}
      style={{ fontSize: rootFs, paddingBottom: host?.dockHeight ?? 0 }}
    >
      <div className="cp-bg" />
      <div className="cp-curtains" />
      <div className="cp-vignette" />
      <motion.div className="cp-shell" animate={shake}>
        <Header model={model} />
        <div className="cp-main">
          <div className="cp-stagecol" ref={stageRef}>
            <div className="cp-spot" />
            <div className="cp-card-slot" style={{ fontSize: cardFs }}>
              <AnimatePresence mode="wait">
                {p && card ? (
                  <FlipCard
                    key={model.playerKey ?? p._id ?? p.name}
                    card={card}
                    photo={helpers.photoUrl(p)}
                    masked={helpers.masked(p)}
                    motionOn={settings.motionOn}
                    side={side}
                    pulse={model.pulse}
                  />
                ) : !m ? (
                  <motion.div
                    key="pack"
                    className="cp-packwrap"
                    style={{ "--cp-ray": rgb(TIERS.epic.glow) } as CSSProperties}
                    initial={{ opacity: 0, y: 40, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.12, transition: { duration: 0.25 } }}
                    transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <div className="cp-rays cp-rays-dim">
                      <div className="cp-rays-spin" />
                    </div>
                    <div className="cp-floorglow" />
                    <SealedPack tournament={model.tournamentName} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
          <div className="cp-infocol">
            <AnimatePresence mode="wait">
              {p && card ? (
                <PlayerInfo key={model.playerKey ?? p.name} model={model} helpers={helpers} settings={settings} card={card} phone={phone} />
              ) : !m ? (
                <BetweenInfo key="between" model={model} helpers={helpers} phone={phone} />
              ) : null}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {m && <MomentStage key={m.key} moment={m} model={model} helpers={helpers} settings={settings} cardFs={cardFs} rootRef={rootRef} phone={phone} />}
          </AnimatePresence>
        </div>
        <section className="cp-binder" style={{ zIndex: m && !phone ? 60 : undefined }}>
          <div className="cp-binder-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, fontSize: rows > 2 ? "0.86em" : undefined }}>
            {model.teams.map((t) => (
              <Sleeve key={String(t._id)} team={t} model={model} helpers={helpers} settings={settings} host={host} catchKey={soldTeamId === String(t._id) && m ? m.key : null} />
            ))}
          </div>
          {!phone && <Deck catchKey={m && m.kind === "unsold" ? m.key : null} motionOn={settings.motionOn} />}
        </section>
        <AnimatePresence>
          {m && (
            <motion.div
              key="dim"
              className="cp-dim"
              style={{ "--cp-m-rgb": momentRgb } as CSSProperties}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
              transition={{ duration: 0.3 }}
            />
          )}
        </AnimatePresence>
      </motion.div>
      <canvas ref={canvasRef} className="cp-confetti" />
    </div>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  return <Stage mode="room" model={model} helpers={helpers} settings={settings} host={host} />;
};

/* ── Fullscreen (fixed 1920×1080 stage, scaled to fit) ────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const vp = useViewport();
  const s = Math.min(vp.w / 1920, vp.h / 1080);
  return (
    <div className="th-cardpack-frame" style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#050208" }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})` }}>
        <Stage mode="full" model={model} helpers={helpers} settings={settings} />
      </div>
    </div>
  );
};

/* ── Stream (transparent, lower-left card + price plate) ──────────────── */

const StreamPlate = ({ model, helpers, settings, card }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; card: CardData }) => {
  const p = card.player;
  return (
    <motion.div
      className="cp-splate"
      style={tierVars(card.tier)}
      initial={{ opacity: 0, x: -60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
      transition={{ delay: 0.9, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="cp-splate-top">
        <div className="cp-chips">
          <span className="cp-chip cp-chip-tier">
            <i className="cp-gem" />
            {card.tier.label}
          </span>
          {p.skill && <span className="cp-chip">{p.skill}</span>}
          {model.serial !== null && <span className="cp-chip">No. {model.serial}</span>}
        </div>
        <div className="cp-splate-name">{p.name}</div>
      </div>
      <Plate model={model} helpers={helpers} settings={settings} tier={card.tier} compact />
    </motion.div>
  );
};

const StreamMoment = ({ moment, model, helpers, settings }: { moment: Moment; model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const sold = moment.kind === "sold";
  const record = sold && moment.record;
  const team = sold ? moment.team : null;
  const colour = sold ? helpers.teamColour(team) : "#71717a";
  const card = momentCard(moment, model, helpers);
  return (
    <motion.div
      className={cx("cp-s-lot", `cp-moment-${moment.kind}`, record && "cp-moment-record")}
      style={{ "--cp-m": colour, "--cp-m-rgb": rgb(colour), "--cp-ray": record ? rgb(GOLD) : rgb(colour) } as CSSProperties}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.3 } }}
    >
      <div className="cp-s-card">
        {sold && (
          <motion.div className={cx("cp-rays", "cp-rays-stream", record && "cp-rays-record")} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, duration: 0.6 }}>
            <div className="cp-rays-spin" />
          </motion.div>
        )}
        <motion.div
          className="cp-mcard"
          initial={{ y: 0, scale: 1 }}
          animate={sold ? { scale: [1, 1.06, 1], rotate: -2 } : { y: [0, 0, 18], opacity: [1, 1, 0.7] }}
          transition={sold ? { duration: 0.5, delay: 0.3 } : { duration: 2, times: [0, 0.6, 1] }}
        >
          <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} grey={!sold} />
          <div className="cp-stamp-pos">
            <motion.div
              className="cp-stamp"
              style={{ "--cp-stamp": colour, "--cp-stamp-ink": inkOn(colour) } as CSSProperties}
              initial={{ scale: 2.6, opacity: 0, rotate: -26 }}
              animate={{ scale: 1, opacity: 1, rotate: sold ? -12 : -7 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 520, damping: 22 }}
            >
              <div className="cp-stamp-word">{sold ? "Sold" : "Unsold"}</div>
            </motion.div>
          </div>
        </motion.div>
      </div>
      <div className="cp-s-col">
        {record && (
          <motion.div className="cp-legend cp-legend-s" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.45 }}>
            <LegendWord motionOn={settings.motionOn} />
          </motion.div>
        )}
        <motion.div className="cp-splate cp-sresult" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35, duration: 0.4 }}>
          <div className="cp-sresult-band" />
          <div className="cp-sresult-body">
            <div className="cp-kicker">{record ? "Record sale" : sold ? "Sold" : "Unsold"}</div>
            <div className="cp-splate-name">{moment.player.name}</div>
            {sold ? (
              <div className="cp-sresult-row">
                {team && <img src={helpers.teamLogo(team)} alt="" />}
                <div className="cp-sresult-team">
                  <div className="cp-label">Signed to</div>
                  <div className="cp-signed-team">{team?.name ?? "—"}</div>
                </div>
                <div className="cp-mprice">
                  <span className="cp-mprice-num">{helpers.formatPts(moment.amount)}</span>
                  <span className="cp-mprice-unit">Pts</span>
                </div>
              </div>
            ) : (
              <div className="cp-unsold-line">No bids at {helpers.formatPts(moment.player.basePrice ?? 0)} Pts. Back into the deck.</div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const vp = useViewport();
  const s = Math.min(vp.w / 1920, vp.h / 1080);
  const { canvasRef, fire } = useConfetti();
  const p = model.player;
  const m = model.moment;
  const card = cardFor(model, helpers);

  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = m.record ? [GOLD, "#fff3c4", "#ffffff"] : [helpers.teamColour(m.team), "#ffffff", tierOf(m.player).glow];
    const timers = [setTimeout(() => fire({ particleCount: m.record ? 110 : 60, angle: 65, spread: 55, startVelocity: 48, origin: { x: 0.1, y: 0.8 }, colors, ticks: 200 }), 400)];
    if (m.record) timers.push(setTimeout(() => fire({ particleCount: 90, angle: 75, spread: 70, startVelocity: 55, origin: { x: 0.3, y: 0.95 }, colors, ticks: 220 }), 750));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);

  return (
    <div className={cx("th-cardpack", "cp-stream", !settings.motionOn && "cp-still")} style={{ fontSize: 16 }}>
      <div className="cp-s-stage" style={{ transform: `scale(${s})` }}>
        <div className="cp-bug">
          <div className="cp-brand-gem" />
          <div className="cp-bug-name">{model.tournamentName}</div>
          {model.lot > 0 && (
            <div className="cp-hchip">
              <span>Pack</span>
              <b>{pad2(model.lot)}</b>
            </div>
          )}
          {model.countdown && p && <Countdown c={model.countdown} />}
        </div>
        <AnimatePresence mode="wait">
          {m ? (
            <StreamMoment key={`m${m.key}`} moment={m} model={model} helpers={helpers} settings={settings} />
          ) : p && card ? (
            <motion.div key={model.playerKey ?? p.name} className="cp-s-lot" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <div className="cp-s-card">
                <FlipCard card={card} photo={helpers.photoUrl(p)} masked={helpers.masked(p)} motionOn={settings.motionOn} side={model.leadingTeam ? 0.7 : null} pulse={model.pulse} rays={settings.motionOn ? "burst" : "none"} />
              </div>
              <StreamPlate model={model} helpers={helpers} settings={settings} card={card} />
            </motion.div>
          ) : (
            <motion.div key="between" className="cp-s-lot cp-s-between" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <div className="cp-s-pack">
                <SealedPack tournament={model.tournamentName} />
              </div>
              <div className="cp-splate cp-s-next" style={tierVars(TIERS.epic)}>
                <div className="cp-kicker">Next pack</div>
                <div className="cp-splate-name">{model.notice ?? "Next player coming up"}</div>
                <div className="cp-meta">{model.tournamentName}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <canvas ref={canvasRef} className="cp-confetti" />
      </div>
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
