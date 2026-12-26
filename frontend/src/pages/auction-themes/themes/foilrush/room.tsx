import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Team } from "@/types/auction";
import type { Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings } from "../../contract";
import { rgb, useConfetti, useGoogleFonts } from "../../kit";
import { CardBack, CardFace, Emblem, FlipCard, SealedPack, TIERS, tierOf, tierVars, type CardData } from "./Card";
import { Countdown, FONTS, GOLD, LegendWord, cardFor, cx, inkOn, momentCard, nameSize, pad2, useElementSize, useViewport } from "./shared";
import { Deck, Plate, Pulls, Race, Sleeve, type Catch } from "./room-parts";

/** Room (browser auction room) and Fullscreen (1920×1080 OBS full frame). Both draw the same Stage. */

/** 0..1, how hot the bidding is (the formula every Card Pack view shares). */
const heatOf = (m: StageModel) => (m.currentBid > 0 && m.openingBid > 0 ? Math.max(0, Math.min(1, (m.currentBid / m.openingBid - 1) / 3)) : 0);

/** The SOLD / UNSOLD beat timings, squeezed when the shell holds a result for less than 3.5 s. */
const beats = (holdMs: number) => {
  const k = Math.max(0.55, Math.min(1, holdMs / 3500));
  const flyAt = 1350 * k;
  const flyDur = 700 * Math.max(0.75, k);
  return { k, flyAt, flyDur, land: flyAt + flyDur * 0.9 };
};

/* ── Header ───────────────────────────────────────────────────────────── */

const Header = ({ model }: { model: StageModel }) => (
  <header className="fr-head">
    <div className="fr-brand">
      <Emblem className="fr-brand-mark" />
      <div className="fr-brand-text">
        <div className="fr-brand-name">{model.tournamentName}</div>
        <div className="fr-brand-sub">Player pack opening</div>
      </div>
    </div>
    <div className="fr-head-r">
      {model.lot > 0 && (
        <div className="fr-hchip">
          <span>Pack</span>
          <b>{pad2(model.lot)}</b>
        </div>
      )}
      {model.category && (
        <div className="fr-hchip">
          <span>Set</span>
          <b className="fr-hchip-word">{model.category}</b>
        </div>
      )}
      {model.viewerCount !== null && (
        <div className="fr-hchip fr-hchip-live">
          <i className="fr-live" />
          <b>{model.viewerCount}</b>
          <span>watching</span>
        </div>
      )}
      {model.countdown && <Countdown c={model.countdown} />}
    </div>
  </header>
);

/* ── Info column ──────────────────────────────────────────────────────── */

const item = {
  hidden: { opacity: 0, x: 40 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] as const } },
};

const PlayerInfo = ({ model, helpers, settings, card, phone, space }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; card: CardData; phone: boolean; space: number }) => {
  const p = card.player;
  const cat = (p.playerCategory || "").trim();
  // Short screens (a laptop with the host dock) drop the race panel rather than squeeze it.
  const tight = !phone && space > 0 && space < 27;
  const race = phone || space === 0 || space >= 31;
  return (
    <motion.div
      className={cx("fr-info", tight && "fr-tight")}
      style={tierVars(card.tier)}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
      variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.85 } } }}
    >
      <motion.div variants={item} className="fr-chips">
        <span className="fr-chip fr-chip-tier">
          <i className="fr-gem" />
          {card.tier.label}
        </span>
        {cat && cat.toLowerCase() !== "all" && <span className="fr-chip">Category {cat}</span>}
        {model.serial !== null && <span className="fr-chip">No. {model.serial}</span>}
      </motion.div>
      <motion.h1 variants={item} className="fr-name" style={{ fontSize: nameSize(p.name, phone ? 0.62 : tight ? 0.7 : 0.9) }}>
        {p.name}
      </motion.h1>
      <motion.div variants={item} className="fr-meta">
        {[p.skill, p.age ? `${p.age} yrs` : null, `Base ${helpers.formatPts(model.openingBid)} Pts`].filter(Boolean).join("   ·   ")}
      </motion.div>
      <motion.div variants={item} className="fr-plate-row">
        <Plate model={model} helpers={helpers} settings={settings} tier={card.tier} heat={heatOf(model)} />
      </motion.div>
      {race && (
        <motion.div variants={item} className="fr-race-row">
          <Race model={model} helpers={helpers} settings={settings} />
        </motion.div>
      )}
    </motion.div>
  );
};

const BetweenInfo = ({ model, helpers, phone, pulls, space }: { model: StageModel; helpers: StageHelpers; phone: boolean; pulls: Moment[]; space: number }) => {
  const signed = model.teams.reduce((a, t) => a + (t.playersCount ?? 0), 0);
  const spent = model.teams.reduce((a, t) => a + (t.totalSpent ?? 0), 0);
  const deep = model.teams.reduce<Team | null>((best, t) => (!best || (t.remainingBudget ?? 0) > (best.remainingBudget ?? 0) ? t : best), null);
  const title = model.notice ?? "Next player coming up";
  return (
    <motion.div
      className="fr-info fr-info-between"
      style={tierVars(TIERS.epic)}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5, delay: 0.15 }}
    >
      <div className="fr-chips">
        <span className="fr-chip fr-chip-tier">
          <i className="fr-gem" />
          {model.notice ? "Notice" : "Next pack"}
        </span>
        {model.category && model.category.toLowerCase() !== "all" && <span className="fr-chip">Set {model.category}</span>}
      </div>
      <h1 className="fr-name" style={{ fontSize: nameSize(title, (phone ? 0.62 : 1) * (model.notice ? 0.72 : 0.86)) }}>
        {title}
      </h1>
      <div className="fr-meta">The auctioneer is drawing the next card · {model.tournamentName}</div>
      <div className="fr-tally">
        <div>
          <span className="fr-label">Cards signed</span>
          <b>{signed}</b>
        </div>
        <div>
          <span className="fr-label">Pts spent</span>
          <b>{helpers.formatPts(spent)}</b>
        </div>
        {deep && (
          <div className="fr-tally-wide" style={{ "--fr-c": helpers.teamColour(deep) } as CSSProperties}>
            <span className="fr-label">Deepest purse</span>
            <b>{helpers.formatPts(deep.remainingBudget ?? 0)}</b>
            <em>{deep.name}</em>
          </div>
        )}
      </div>
      <Pulls pulls={pulls} model={model} helpers={helpers} size={phone || space >= 38 ? "full" : space >= 31 ? "small" : "line"} />
    </motion.div>
  );
};

/* ── The bid token: a light that flies from the leader's sleeve to the price ── */

interface Flight {
  key: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  colour: string;
}

const BidFlight = ({ f }: { f: Flight }) => {
  const dx = f.x1 - f.x0;
  const dy = f.y1 - f.y0;
  const len = Math.hypot(dx, dy);
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <div className="fr-flight" style={{ left: f.x0, top: f.y0, "--fr-c": f.colour, "--fr-c-rgb": rgb(f.colour) } as CSSProperties}>
      <div className="fr-trail" style={{ width: len, transform: `rotate(${ang}deg)` }}>
        <motion.i initial={{ scaleX: 0, opacity: 0.9 }} animate={{ scaleX: 1, opacity: [0.9, 0.9, 0] }} transition={{ scaleX: { duration: 0.22, ease: [0.5, 0, 0.2, 1] }, opacity: { duration: 0.5, times: [0, 0.45, 1] } }} />
      </div>
      <motion.span
        className="fr-token"
        initial={{ x: 0, y: 0, scale: 0.4, opacity: 0, rotate: 45 }}
        animate={{ x: dx, y: dy, scale: [0.4, 1.3, 0.7], opacity: [0, 1, 1, 0], rotate: 45 }}
        transition={{ duration: 0.22, ease: [0.5, 0, 0.2, 1], opacity: { duration: 0.3, times: [0, 0.15, 0.75, 1] } }}
      />
      <motion.span
        className="fr-impact"
        style={{ left: dx, top: dy }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1.9], opacity: [0.95, 0] }}
        transition={{ delay: 0.19, duration: 0.42, ease: "easeOut" }}
      />
    </div>
  );
};

/* ── The SOLD / UNSOLD moment ─────────────────────────────────────────── */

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
  const stampColour = record ? GOLD : colour;
  const card = momentCard(moment, model, helpers);
  const cardRef = useRef<HTMLDivElement>(null);
  const [fly, setFly] = useState<{ x: number; y: number } | null>(null);
  const unsoldCtl = useAnimationControls();
  const b = beats(model.holdMs);

  const target = () => {
    const root = rootRef.current;
    const from = cardRef.current?.getBoundingClientRect();
    const sel = sold && team ? `[data-fr-team="${CSS.escape(String(team._id))}"]` : "[data-fr-deck]";
    const to = root?.querySelector(sel)?.getBoundingClientRect();
    if (!root || !from || !to || to.width === 0) return null;
    const s = root.getBoundingClientRect().width / (root.offsetWidth || 1) || 1;
    return { x: (to.left + to.width / 2 - (from.left + from.width / 2)) / s, y: (to.top + to.height / 2 - (from.top + from.height / 2)) / s };
  };

  useEffect(() => {
    if (!settings.motionOn) return;
    if (sold) {
      if (phone) return;
      const t = setTimeout(() => setFly(target()), b.flyAt);
      return () => clearTimeout(t);
    }
    // Unsold: the grey card turns face down, then slides back into the deck.
    let live = true;
    const run = async () => {
      await unsoldCtl.start({ rotateY: 180 }, { delay: b.flyAt / 1000, duration: 0.45, ease: [0.4, 0, 0.2, 1] });
      const to = phone ? null : target();
      if (!live) return;
      if (to) await unsoldCtl.start({ x: to.x, y: to.y, scale: 0.15, rotate: -8 }, { duration: b.flyDur / 1000, ease: [0.55, 0, 0.75, 0.35] });
      if (live) void unsoldCtl.start({ opacity: 0 }, { duration: 0.15 });
    };
    void run();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment.key]);

  const rayRgb = record ? rgb(GOLD) : sold ? rgb(colour) : "120,120,130";
  const stamp = (
    <div className="fr-stamp-pos">
      <motion.div
        className="fr-stamp"
        style={{ "--fr-stamp": stampColour, "--fr-stamp-ink": inkOn(stampColour) } as CSSProperties}
        initial={{ scale: sold ? 2.8 : 1.6, opacity: 0, rotate: -26 }}
        animate={{ scale: 1, opacity: 1, rotate: sold ? -12 : -7 }}
        transition={{ delay: sold ? 0.34 : 0.4, type: "spring", stiffness: sold ? 560 : 300, damping: sold ? 22 : 26 }}
      >
        <div className="fr-stamp-word">{sold ? "Sold" : "Unsold"}</div>
        <div className="fr-stamp-team">{sold ? team?.name ?? "" : "Back to the deck"}</div>
      </motion.div>
    </div>
  );
  return (
    <motion.div
      className={cx("fr-moment", `fr-moment-${moment.kind}`, record && "fr-moment-record")}
      style={{ "--fr-m": colour, "--fr-m-rgb": rgb(colour), "--fr-ray": rayRgb } as CSSProperties}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      <div className="fr-stagecol">
        <div className="fr-mcard-wrap" style={{ fontSize: cardFs }}>
          {sold && (
            <motion.div className={cx("fr-rays", record && "fr-rays-record")} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, duration: 0.6 }}>
              <div className="fr-rays-spin" />
              {record && <div className="fr-rays-spin fr-rays-counter" />}
            </motion.div>
          )}
          <div className="fr-floorglow" />
          {sold ? (
            <motion.div
              ref={cardRef}
              className="fr-mcard"
              initial={{ scale: 0.84, y: 40, rotate: 0 }}
              animate={{ scale: record ? 1.04 : 1, y: 0, rotate: -2.5 }}
              transition={{ type: "spring", stiffness: 210, damping: 18 }}
            >
              <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} />
              {stamp}
              {settings.motionOn && (
                <div className="fr-sparks">
                  {SPARKS.map((s, i) => (
                    <motion.span
                      key={i}
                      className="fr-spark"
                      style={{ background: i % 3 === 0 ? "#fff" : record ? GOLD : colour }}
                      initial={{ x: 0, y: 0, scale: 0, rotate: 45, opacity: 1 }}
                      animate={{ x: `${s.x}em`, y: `${s.y}em`, scale: [0, s.s, 0], rotate: 45, opacity: [1, 1, 0] }}
                      transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div ref={cardRef} className="fr-mcard fr-uflip-wrap" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
              {settings.motionOn && !phone && (
                <motion.div className="fr-uslot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: (b.flyAt + 450) / 1000 + 0.15, duration: 0.5 }}>
                  <span>Returned to the deck</span>
                </motion.div>
              )}
              <motion.div className="fr-uflip" animate={unsoldCtl}>
                <div className="fr-uside">
                  <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} grey />
                  {stamp}
                </div>
                <div className="fr-uside fr-uside-back">
                  <CardBack />
                </div>
              </motion.div>
            </motion.div>
          )}
          {fly && (
            <motion.div
              className="fr-ghost"
              initial={{ x: 0, y: 0, scale: 0.9, opacity: 0, rotate: -2 }}
              animate={{ x: fly.x, y: fly.y, scale: 0.12, opacity: [0, 1, 1, 0], rotate: 10 }}
              transition={{ duration: b.flyDur / 1000, ease: [0.55, 0, 0.75, 0.35], opacity: { duration: b.flyDur / 1000, times: [0, 0.1, 0.88, 1] } }}
            >
              <CardFace card={card} photo={helpers.photoUrl(moment.player)} masked={helpers.masked(moment.player)} />
            </motion.div>
          )}
        </div>
      </div>
      <div className="fr-mtext">
        {record && (
          <motion.div className="fr-legend" initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.5, duration: 0.5, ease: [0.2, 0.9, 0.3, 1.2] }}>
            <LegendWord motionOn={settings.motionOn} />
          </motion.div>
        )}
        <motion.div className="fr-kicker" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55, duration: 0.4 }}>
          {record ? "Record sale · the highest price of this auction" : sold ? `Sold${model.lot ? ` · Pack ${pad2(model.lot)}` : ""}` : "Unsold · no bids"}
        </motion.div>
        <motion.div className="fr-mname" style={{ fontSize: nameSize(moment.player.name, phone ? 0.5 : 0.82) }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.62, duration: 0.4 }}>
          {moment.player.name}
        </motion.div>
        {sold ? (
          <>
            <motion.div className="fr-signed" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.72, duration: 0.4 }}>
              {team && <img src={helpers.teamLogo(team)} alt="" />}
              <div className="fr-signed-text">
                <div className="fr-label">Signed to</div>
                <div className="fr-signed-team">{team?.name ?? "—"}</div>
              </div>
            </motion.div>
            <motion.div className="fr-mprice" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.82, type: "spring", stiffness: 380, damping: 20 }}>
              <span className="fr-mprice-num">{helpers.formatPts(moment.amount)}</span>
              <span className="fr-mprice-unit">Pts</span>
            </motion.div>
          </>
        ) : (
          <motion.div className="fr-unsold-line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75, duration: 0.5 }}>
            No bids at {helpers.formatPts(moment.player.basePrice ?? 0)} Pts. The card goes back into the deck.
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

/** Record sale: a gold frame closes round the screen and a band of light crosses it once. */
const RecordFlourish = ({ motionOn }: { motionOn: boolean }) => (
  <motion.div className="fr-record-fx" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} transition={{ delay: 0.3, duration: 0.4 }}>
    <motion.div className="fr-record-frame" initial={{ scale: motionOn ? 1.04 : 1 }} animate={{ scale: 1 }} transition={{ delay: 0.3, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }} />
    {motionOn && (
      <motion.div className="fr-record-sweep" initial={{ x: "-60vw" }} animate={{ x: "160vw" }} transition={{ delay: 0.42, duration: 1.15, ease: [0.45, 0, 0.3, 1] }}>
        <i />
      </motion.div>
    )}
  </motion.div>
);

/** Drifting foil motes: fixed pseudo-random layout so renders stay stable. */
const MOTES: CSSProperties[] = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${(r(1) * 100).toFixed(1)}%`,
    top: `${(r(2) * 100).toFixed(1)}%`,
    width: `${(0.18 + r(3) * 0.4).toFixed(2)}em`,
    height: `${(0.18 + r(3) * 0.4).toFixed(2)}em`,
    animationDelay: `${(-r(4) * 14).toFixed(2)}s`,
    animationDuration: `${(9 + r(5) * 10).toFixed(2)}s`,
    ["--fr-hue" as string]: `${Math.round(r(6) * 360)}deg`,
  } as CSSProperties;
});

/** The result takeover: shockwave rings + SOLD slam, LEGENDARY PULL on a record, cracked glass on unsold. */
const Slam = ({ moment, colour, motionOn }: { moment: Moment; colour: string; motionOn: boolean }) => {
  const sold = moment.kind === "sold";
  const record = sold && moment.record;
  return (
    <motion.div
      className={cx("fr-slam", sold ? "fr-slam-sold" : "fr-slam-unsold", record && "fr-slam-record")}
      style={{ "--fr-s": colour, "--fr-s-rgb": rgb(colour) } as CSSProperties}
      aria-hidden
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      {sold ? (
        <>
          <motion.div className="fr-slam-flash" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.85, 0] }} transition={{ delay: 0.36, duration: 0.55, times: [0, 0.12, 1] }} />
          {motionOn &&
            [0, 1, 2].map((k) => (
              <motion.i
                key={k}
                className="fr-shock"
                initial={{ scale: 0.05, opacity: 0.9 }}
                animate={{ scale: 3.2 + k * 0.6, opacity: 0 }}
                transition={{ delay: 0.38 + k * 0.11, duration: 0.95, ease: [0.1, 0.7, 0.25, 1] }}
              />
            ))}
          <motion.div
            className="fr-slam-word"
            initial={{ scale: motionOn ? 4.2 : 1, opacity: 0, rotate: motionOn ? -14 : -6 }}
            animate={{ scale: [motionOn ? 4.2 : 1, 0.92, 1], opacity: [0, 1, 1, 0], rotate: -6 }}
            transition={{ delay: 0.3, duration: 1.5, times: [0, 0.14, 0.24, 1], ease: "easeOut" }}
          >
            {record ? "Legendary" : "Sold"}
          </motion.div>
          {record && (
            <motion.div
              className="fr-legend"
              initial={{ opacity: 0, scaleX: 0.2, y: 30 }}
              animate={{ opacity: [0, 1, 1, 0], scaleX: [0.2, 1.08, 1, 1], y: 0 }}
              transition={{ delay: 0.55, duration: 2.2, times: [0, 0.14, 0.24, 1], ease: [0.2, 0.8, 0.2, 1] }}
            >
              <span>Legendary pull</span>
              <em>Record price of the auction</em>
            </motion.div>
          )}
        </>
      ) : (
        <>
          <motion.div className="fr-crack" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: [0, 1, 1, 0], scale: 1 }} transition={{ delay: 0.32, duration: 1.8, times: [0, 0.08, 0.7, 1] }}>
            <svg viewBox="0 0 400 400" preserveAspectRatio="none">
              <path d="M200 200 L40 30 M200 200 L330 10 M200 200 L392 170 M200 200 L360 380 M200 200 L170 398 M200 200 L10 300 M200 200 L0 140 M120 115 L90 170 M270 110 L300 70 M300 240 L350 230 M150 270 L110 290" />
            </svg>
          </motion.div>
          <motion.div
            className="fr-slam-word fr-slam-word-unsold"
            initial={{ opacity: 0, scale: 1.4 }}
            animate={{ opacity: [0, 1, 1, 0], scale: 1, x: motionOn ? [0, -10, 8, -4, 0] : 0 }}
            transition={{ delay: 0.3, duration: 1.4, times: [0, 0.12, 0.7, 1] }}
          >
            Unsold
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

/* ── The stage (Room and Fullscreen share it) ─────────────────────────── */

const Stage = ({ mode, model, helpers, settings, host }: { mode: "room" | "full"; model: StageModel; helpers: StageHelpers; settings: StageSettings; host?: RoomProps["host"] }) => {
  const vp = useViewport();
  const phone = mode === "room" && vp.w < 768;
  const rootFs = mode === "full" ? 16 : Math.max(12, Math.min(22, Math.min(vp.w * 0.0078, vp.h * 0.014)));
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const [infoRef, info] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement>(null);
  const shake = useAnimationControls();
  const { canvasRef, fire } = useConfetti();

  const p = model.player;
  const m = model.moment;
  const card = cardFor(model, helpers);
  const b = beats(model.holdMs);

  const cardFs = phone ? Math.min(20, (vp.w * 0.62) / 20) : Math.max(7, Math.min(stage.w / 21.5, (stage.h - 8) / 29.4));

  // Binder columns: one row when the sleeves fit at 12em, otherwise balanced rows.
  // The room keeps a column on the right for the deck, clear of the shell's control pill.
  const n = model.teams.length || 1;
  const width = mode === "full" ? 1920 : vp.w;
  const deckW = phone ? 0 : mode === "full" ? 12.2 : 15.4;
  const availW = width - rootFs * (mode === "full" ? 6 : 4.8) - rootFs * deckW;
  const perRow = Math.max(1, Math.floor(availW / (rootFs * 12)));
  const rows = Math.ceil(n / perRow);
  const cols = phone ? 2 : Math.ceil(n / rows);

  const leaderIdx = model.leadingTeam ? model.teams.findIndex((t) => String(t._id) === String(model.leadingTeam?._id)) : -1;
  const side = leaderIdx < 0 ? null : cols > 1 ? ((leaderIdx % cols) / (cols - 1)) * 2 - 1 : 0;
  const leadColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null;

  // What this screen has seen called this session (client memory only).
  const [pulls, setPulls] = useState<Moment[]>([]);
  useEffect(() => {
    if (!m) return;
    setPulls((list) => (list.some((x) => x.key === m.key) ? list : [m, ...list].slice(0, 12)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  const backCount = pulls.filter((x) => x.kind === "unsold").length;

  // Every raise: a light flies from the leader's sleeve to the price.
  const [flight, setFlight] = useState<Flight | null>(null);
  const firstPulse = useRef(true);
  useEffect(() => {
    if (firstPulse.current) {
      firstPulse.current = false;
      return;
    }
    const pulse = model.pulse;
    const lead = model.leadingTeam;
    if (!pulse || pulse.direction !== "up" || !lead || !settings.motionOn || phone) return;
    const root = rootRef.current;
    const from = root?.querySelector(`[data-fr-team="${CSS.escape(String(lead._id))}"]`)?.getBoundingClientRect();
    const to = root?.querySelector("[data-fr-price]")?.getBoundingClientRect();
    if (!root || !from || !to || from.width === 0 || to.width === 0) return;
    const r = root.getBoundingClientRect();
    const s = r.width / (root.offsetWidth || 1) || 1;
    setFlight({
      key: pulse.key,
      x0: (from.left + from.width / 2 - r.left) / s,
      y0: (from.top + from.height * 0.35 - r.top) / s,
      x1: (to.left + Math.min(to.width * 0.3, 140 * s) - r.left) / s,
      y1: (to.top + to.height * 0.45 - r.top) / s,
      colour: helpers.teamColour(lead),
    });
    if (settings.screenShake) void shake.start({ x: [0, -4, 3, -2, 0], y: [0, 2, -1, 0] }, { delay: 0.18, duration: 0.28 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);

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
  const caught: Catch | null = m && m.kind === "sold" ? { key: m.key, at: b.land, amount: m.amount, gold: m.record } : null;
  const momentRgb = m && m.kind === "sold" ? rgb(m.record ? GOLD : helpers.teamColour(m.team)) : "60,60,70";

  return (
    <div
      ref={rootRef}
      className={cx("th-foilrush", mode === "room" ? "fr-room" : "fr-full", phone && "fr-phone", !settings.motionOn && "fr-still")}
      style={{ fontSize: rootFs, paddingBottom: host?.dockHeight ?? 0 }}
    >
      <div className="fr-bg" />
      <div className="fr-beams" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="fr-motes" aria-hidden>
        {MOTES.map((d, i) => (
          <i key={i} style={d} />
        ))}
      </div>
      <div className="fr-curtains" />
      <div className="fr-vignette" />
      <motion.div className="fr-shell" animate={shake}>
        <Header model={model} />
        <div className="fr-main">
          <div className="fr-stagecol" ref={stageRef}>
            <div className="fr-spot" />
            <div className="fr-card-slot" style={{ fontSize: cardFs }}>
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
                    leadColour={leadColour}
                    heat={heatOf(model)}
                  />
                ) : !m ? (
                  <motion.div
                    key="pack"
                    className="fr-packwrap"
                    style={{ "--fr-ray": rgb(TIERS.epic.glow) } as CSSProperties}
                    initial={{ opacity: 0, y: 40, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.12, transition: { duration: 0.25 } }}
                    transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <div className="fr-rays fr-rays-dim">
                      <div className="fr-rays-spin" />
                    </div>
                    <div className="fr-floorglow" />
                    <SealedPack tournament={model.tournamentName} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
          <div className="fr-infocol" ref={infoRef}>
            <AnimatePresence mode="wait">
              {p && card ? (
                <PlayerInfo key={model.playerKey ?? p.name} model={model} helpers={helpers} settings={settings} card={card} phone={phone} space={info.h / rootFs} />
              ) : !m ? (
                <BetweenInfo key="between" model={model} helpers={helpers} phone={phone} pulls={pulls} space={info.h / rootFs} />
              ) : null}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {m && <MomentStage key={m.key} moment={m} model={model} helpers={helpers} settings={settings} cardFs={cardFs} rootRef={rootRef} phone={phone} />}
          </AnimatePresence>
        </div>
        <section className={cx("fr-binder", !!m && "fr-binder-moment")} style={{ zIndex: m && !phone ? 60 : undefined }}>
          <div className="fr-binder-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, fontSize: rows > 2 ? "0.86em" : undefined }}>
            {model.teams.map((t) => (
              <Sleeve
                key={String(t._id)}
                team={t}
                helpers={helpers}
                settings={settings}
                pulse={model.pulse}
                host={host}
                caught={soldTeamId === String(t._id) ? caught : null}
                dim={!!m && soldTeamId !== String(t._id)}
                lotOpen={!!p}
              />
            ))}
          </div>
          {!phone && <Deck catchKey={m && m.kind === "unsold" ? m.key : null} at={b.flyAt + b.flyDur * 0.95} motionOn={settings.motionOn} back={backCount} />}
        </section>
        <AnimatePresence>
          {m && (
            <motion.div
              key="dim"
              className="fr-dim"
              style={{ "--fr-m-rgb": momentRgb } as CSSProperties}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
              transition={{ duration: 0.3 }}
            />
          )}
        </AnimatePresence>
      </motion.div>
      <AnimatePresence>{m && m.kind === "sold" && m.record && <RecordFlourish key={`rec${m.key}`} motionOn={settings.motionOn} />}</AnimatePresence>
      <AnimatePresence>{m && <Slam key={`slam${m.key}`} moment={m} colour={m.kind === "sold" ? (m.record ? GOLD : helpers.teamColour(m.team)) : "#8b8b99"} motionOn={settings.motionOn} />}</AnimatePresence>
      <div className="fr-flights" aria-hidden>
        {flight && settings.motionOn && <BidFlight key={flight.key} f={flight} />}
      </div>
      <canvas ref={canvasRef} className="fr-confetti" />
    </div>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

export const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  return <Stage mode="room" model={model} helpers={helpers} settings={settings} host={host} />;
};

/* ── Fullscreen (fixed 1920×1080 stage, scaled to fit) ────────────────── */

export const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const vp = useViewport();
  const s = Math.min(vp.w / 1920, vp.h / 1080);
  return (
    <div className="th-foilrush-frame" style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#050208" }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})` }}>
        <Stage mode="full" model={model} helpers={helpers} settings={settings} />
      </div>
    </div>
  );
};
