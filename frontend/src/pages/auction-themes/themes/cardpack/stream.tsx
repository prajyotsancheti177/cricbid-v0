import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, type Variants } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { Moment, OverlayProps, StageHelpers, StageModel, StageSettings } from "../../contract";
import { RollingNumber, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { CardFace, FlipCard, SealedPack, TIERS, tierOf, tierVars, type CardData } from "./Card";
import { FONTS, GOLD, cardFor, cx, inkOn, momentCard, pad2, useViewport } from "./shared";

/**
 * Stream: the transparent OBS / YouTube overlay drawn over a live camera.
 *
 * Landscape (1920×1080) keeps everything inside title-safe margins and above
 * the strip YouTube's controls cover: a corner bug top right, one lower-third
 * unit (card + name + leader + price) in a bottom corner, and a slim purse
 * strip in the other bottom corner. Portrait (1080×1920, vertical live) stacks
 * bug, strip and unit in the top third, clear of the chat and the action rail.
 *
 * URL options, read once: `side=left|right` (corner of the lower third,
 * default left) and `ticker=0` (hide the purse strip).
 */

export type Side = "left" | "right";

const readOptions = (): { side: Side; ticker: boolean } => {
  if (typeof window === "undefined") return { side: "left", ticker: true };
  const q = new URLSearchParams(window.location.search);
  return { side: q.get("side") === "right" ? "right" : "left", ticker: q.get("ticker") !== "0" };
};

const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;
const EASE_WIPE = [0.7, 0, 0.2, 1] as const;

const teamKey = (t: { _id?: string; id?: string; name?: string } | null | undefined) => (t ? String(t._id || t.id || t.name || "") : "");
const playerKeyOf = (p: Player) => String(p._id || p.id || p.name);

const codeOf = (name: string) => {
  const words = (name || "").replace(/[^A-Za-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join("") : words[0].slice(0, 3)).toUpperCase();
};

const nameFont = (name: string) => {
  const n = (name || "").length;
  return n <= 14 ? 58 : n <= 18 ? 52 : n <= 22 ? 46 : 40;
};
const teamFont = (name: string) => {
  const n = (name || "").length;
  return n <= 12 ? 36 : n <= 16 ? 32 : 28;
};
const priceFont = (text: string) => (text.length <= 5 ? 104 : text.length <= 7 ? 92 : 80);

const heatOf = (m: StageModel) => (m.currentBid > 0 && m.openingBid > 0 ? Math.max(0, Math.min(1, (m.currentBid / m.openingBid - 1) / 3)) : 0);

const colourVars = (colour: string, prefix = "--st-c"): CSSProperties =>
  ({ [prefix]: colour, [`${prefix}-rgb`]: rgb(colour), [`${prefix}-ink`]: inkOn(colour) }) as CSSProperties;

/* ── Build-on / wipe-off choreography (≤ 1 s in, ~0.4 s out) ──────────── */

const unitV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const wipeV: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.36, ease: EASE_WIPE } },
  exit: { scaleX: 0, transition: { duration: 0.3, ease: EASE_WIPE } },
};
const riseV: Variants = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: 0.34, ease: EASE_OUT } },
  exit: { y: "115%", transition: { duration: 0.2, ease: "easeIn" } },
};
const cellV: Variants = {
  hidden: { opacity: 0, x: -24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE_OUT } },
  exit: { opacity: 0, x: -16, transition: { duration: 0.16, ease: "easeIn" } },
};
const tagV: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } },
  exit: { opacity: 0, y: 10, transition: { duration: 0.15 } },
};
const cardExitV: Variants = {
  exit: { opacity: 0, y: 46, rotate: -7, transition: { duration: 0.3, ease: "easeIn" } },
};

/* ── Small pieces ─────────────────────────────────────────────────────── */

const Ring = ({ c }: { c: { secondsLeft: number; total: number } }) => {
  const r = 15;
  const len = 2 * Math.PI * r;
  const share = c.total > 0 ? Math.max(0, Math.min(1, c.secondsLeft / c.total)) : 0;
  return (
    <div className={cx("cp-st-ring", c.secondsLeft <= 5 && "cp-st-ring-low")}>
      <svg viewBox="0 0 36 36" aria-hidden>
        <circle cx="18" cy="18" r={r} className="cp-st-ring-track" />
        <circle cx="18" cy="18" r={r} className="cp-st-ring-arc" strokeDasharray={len} strokeDashoffset={len * (1 - share)} />
      </svg>
      <b>{c.secondsLeft}</b>
    </div>
  );
};

export const Bug = ({ model }: { model: StageModel }) => (
  <motion.div className="cp-st-bug" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE_OUT }}>
    <i className="cp-st-gem" />
    <div className="cp-st-bug-name">{model.tournamentName}</div>
    {model.lot > 0 && (
      <div className="cp-st-bug-cell">
        <span>Pack</span>
        <b>{pad2(model.lot)}</b>
      </div>
    )}
    {model.viewerCount !== null && (
      <div className="cp-st-bug-cell cp-st-bug-live">
        <i />
        <b>{model.viewerCount}</b>
        <span>in room</span>
      </div>
    )}
    {model.countdown && model.player && <Ring c={model.countdown} />}
  </motion.div>
);

const Stamp = ({ word, colour, delay }: { word: string; colour: string; delay: number }) => (
  <div className="cp-st-stamp-pos">
    <motion.div
      className="cp-st-stamp"
      style={colourVars(colour, "--st-s")}
      initial={{ scale: 2.4, opacity: 0, rotate: -24 }}
      animate={{ scale: 1, opacity: 1, rotate: -11 }}
      transition={{ delay, type: "spring", stiffness: 540, damping: 22 }}
    >
      {word}
    </motion.div>
  </div>
);

/** Gold foil title with a glint (own copy, own classes). */
const RecordTitle = ({ motionOn }: { motionOn: boolean }) => {
  const t = { delay: 0.9, duration: 1.1, repeat: Infinity, repeatDelay: 2.6, ease: [0.45, 0, 0.55, 1] as const };
  return (
    <motion.div className="cp-st-record" initial={{ opacity: 0, y: 26, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.42, type: "spring", stiffness: 300, damping: 20 }}>
      <span className="cp-st-record-word">Legendary pull</span>
      {motionOn && (
        <motion.span className="cp-st-record-win" initial={{ x: "-100%" }} animate={{ x: "560%" }} transition={t}>
          <motion.span className="cp-st-record-word cp-st-record-glint" initial={{ x: "18%" }} animate={{ x: "-100.8%" }} transition={t}>
            Legendary pull
          </motion.span>
        </motion.span>
      )}
    </motion.div>
  );
};

/* ── Recent bids: the last three, oldest to newest toward the price ──── */

export const Feed = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => {
  const items = model.feed.slice(0, 3).reverse();
  return (
    <motion.div className="cp-st-feed" variants={tagV}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((e, i) => {
          const colour = helpers.teamColour({ _id: e.teamId, name: e.teamName });
          const newest = i === items.length - 1;
          return (
            <motion.div
              key={e.key}
              layout
              className={cx("cp-st-chip", newest && "cp-st-chip-new")}
              style={colourVars(colour)}
              initial={{ opacity: 0, x: 22, scale: 0.85 }}
              animate={{ opacity: newest ? 1 : 0.78, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.18 } }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
            >
              <i />
              <span>{codeOf(e.teamName)}</span>
              <b>{helpers.formatPts(e.amount)}</b>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
};

/* ── The lower third ──────────────────────────────────────────────────── */

export type Mode =
  | { kind: "lot" }
  | { kind: "sold"; moment: Extract<Moment, { kind: "sold" }> }
  | { kind: "unsold"; moment: Extract<Moment, { kind: "unsold" }> };

/** Leader cell fill: the previous colour sits underneath while the new one wipes across. */
const LeadFill = ({ colour, fillKey }: { colour: string | null; fillKey: string }) => {
  const prev = useRef(colour);
  const under = prev.current;
  useEffect(() => {
    prev.current = colour;
  });
  return (
    <>
      <div className={cx("cp-st-fill", !under && "cp-st-fill-none")} style={under ? colourVars(under, "--st-f") : undefined} />
      <motion.div
        key={fillKey}
        className={cx("cp-st-fill", !colour && "cp-st-fill-none")}
        style={colour ? colourVars(colour, "--st-f") : undefined}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.32, ease: EASE_WIPE }}
      />
    </>
  );
};

export const Unit = ({
  mode,
  model,
  helpers,
  settings,
  card,
  side,
}: {
  mode: Mode;
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  card: CardData;
  side: Side;
}) => {
  const p = card.player;
  const lot = mode.kind === "lot";
  const sold = mode.kind === "sold" ? mode.moment : null;
  const record = !!sold?.record;
  const unsold = mode.kind === "unsold";

  const leader: Team | null = lot ? model.leadingTeam : sold ? sold.team : null;
  const leadColour = leader ? helpers.teamColour(leader) : null;
  const has = lot && model.currentBid > 0;
  const price = lot ? (has ? model.currentBid : model.openingBid) : sold ? sold.amount : (p.basePrice ?? 0);
  const priceText = helpers.formatPts(price);

  // Bid hit: the price punches on every pulse.
  const punch = useAnimationControls();
  const firstPulse = useRef(true);
  // A pulse left over from the previous lot must not flash on this one's arrival.
  const mountPulse = useRef(model.pulse?.key ?? null);
  const freshPulse = model.pulse && model.pulse.key !== mountPulse.current ? model.pulse : null;
  useEffect(() => {
    if (firstPulse.current) {
      firstPulse.current = false;
      return;
    }
    if (!lot || !model.pulse || !settings.motionOn) return;
    void punch.start({ scale: model.pulse.direction === "up" ? [1.13, 1] : [0.93, 1] }, { type: "spring", stiffness: 560, damping: 18 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);

  // SOLD jolt (screen shake, kept to the graphic: a camera feed must not shake).
  const jolt = useAnimationControls();
  const momentKey = mode.kind === "lot" ? null : mode.moment.key;
  useEffect(() => {
    if (!sold || !settings.motionOn || !settings.screenShake) return;
    void jolt.start({ x: [0, -9, 8, -6, 4, -2, 0], y: [0, 3, -3, 2, -1, 0, 0] }, { delay: 0.3, duration: 0.42 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentKey]);

  const tierColour = record ? GOLD : card.tier.glow;
  const style = {
    ...tierVars(card.tier),
    "--st-tier": tierColour,
    "--st-tier-rgb": rgb(tierColour),
    "--st-heat": lot ? heatOf(model) : 0,
    ...(sold ? colourVars(helpers.teamColour(sold.team), "--st-m") : colourVars("#71717a", "--st-m")),
  } as CSSProperties;

  const leaderName = leader?.name ?? "";
  const leadLabel = lot ? "Leading" : sold ? "Signed to" : "Result";
  const priceLabel = lot ? (has ? "Current bid" : "Base price") : sold ? (record ? "Record price" : "Sold for") : "Base price";
  const next = has ? model.currentBid + model.bidIncrement : null;

  return (
    <motion.div className={cx("cp-st-unit", `cp-st-side-${side}`, !lot && `cp-st-m-${mode.kind}`, record && "cp-st-m-record")} style={style} variants={unitV} initial="hidden" animate="show" exit="exit">
      <motion.div className="cp-st-jolt" animate={jolt}>
        {/* Card */}
        <div className="cp-st-cardslot">
          {lot ? (
            <motion.div className="cp-st-cardwrap" variants={cardExitV}>
              <FlipCard
                card={card}
                photo={helpers.photoUrl(p)}
                masked={helpers.masked(p)}
                motionOn={settings.motionOn}
                side={model.leadingTeam ? (side === "left" ? 0.6 : -0.6) : null}
                pulse={model.pulse}
                rays="none"
                leadColour={leadColour}
                heat={heatOf(model)}
                compact
              />
            </motion.div>
          ) : (
            <motion.div className="cp-st-cardwrap" variants={cardExitV}>
              {sold && (
                <motion.div
                  className={cx("cp-st-rays", record && "cp-st-rays-record")}
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25, duration: 0.6, ease: EASE_OUT }}
                >
                  <i />
                </motion.div>
              )}
              <motion.div
                className="cp-st-mcard"
                initial={{ scale: 1, y: 0, opacity: 1 }}
                animate={sold ? { scale: [1, 1.08, 1], rotate: [0, 0, -2.5] } : { y: [0, 0, 12], rotate: [0, 0, 2] }}
                transition={sold ? { duration: 0.5, delay: 0.26, times: [0, 0.35, 1] } : { duration: 1.6, times: [0, 0.4, 1] }}
              >
                <CardFace card={card} photo={helpers.photoUrl(p)} masked={helpers.masked(p)} grey={unsold} />
                <Stamp word={sold ? "Sold" : "Unsold"} colour={sold ? helpers.teamColour(sold.team) : "#8b8b96"} delay={0.28} />
              </motion.div>
            </motion.div>
          )}
        </div>

        {/* Name, leader, price */}
        <div className="cp-st-stack">
          {record && <RecordTitle motionOn={settings.motionOn} />}
          <div className="cp-st-above">
            <motion.div className="cp-st-tags" variants={tagV}>
              <AnimatePresence mode="wait" initial={false}>
                {lot ? (
                  <motion.div key="lot" className="cp-st-tagrow" exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}>
                    <span className="cp-st-tag cp-st-tag-tier">
                      <i />
                      {card.tier.label}
                    </span>
                    {p.skill && <span className="cp-st-tag">{p.skill}</span>}
                  </motion.div>
                ) : (
                  <motion.div key="result" className="cp-st-tagrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.25 }}>
                    <span className={cx("cp-st-tag", "cp-st-tag-result")}>{record ? "Record sale" : sold ? "Sold" : "Unsold"}</span>
                    {unsold && <span className="cp-st-tag">Back into the deck</span>}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
            {lot && settings.bidFeed && model.feed.length > 0 && <Feed model={model} helpers={helpers} />}
          </div>

          <div className="cp-st-bar">
            <motion.div className="cp-st-barbg" variants={wipeV} />
            <motion.div className="cp-st-foil" variants={wipeV} />
            <div className="cp-st-namerow">
              <motion.div className="cp-st-name" variants={riseV} style={{ fontSize: nameFont(p.name) }}>
                {p.name}
              </motion.div>
            </div>
            <div className="cp-st-deal">
              <motion.div className={cx("cp-st-lead", !leader && "cp-st-lead-none")} variants={cellV} style={leadColour ? colourVars(leadColour, "--st-l") : undefined}>
                <LeadFill colour={leadColour} fillKey={`${mode.kind}:${teamKey(leader)}`} />
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={`${mode.kind}:${teamKey(leader)}`}
                    className="cp-st-lead-in"
                    initial={{ y: 34, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -34, opacity: 0 }}
                    transition={{ duration: 0.24, ease: EASE_OUT }}
                  >
                    {leader ? (
                      <>
                        <img className="cp-st-lead-logo" src={helpers.teamLogo(leader)} alt="" />
                        <div className="cp-st-lead-txt">
                          <div className="cp-st-label">{leadLabel}</div>
                          <div className="cp-st-lead-name" style={{ fontSize: teamFont(leaderName) }}>
                            {leaderName}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="cp-st-lead-txt">
                        <div className="cp-st-label">{leadLabel}</div>
                        <div className="cp-st-lead-wait">{unsold ? "No bids" : "Awaiting first bid"}</div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              <motion.div className="cp-st-price" variants={cellV} style={leadColour ? colourVars(leadColour, "--st-l") : undefined}>
                {lot && freshPulse && settings.motionOn && (
                  <>
                    <motion.div
                      key={`f${freshPulse.key}`}
                      className="cp-st-hit"
                      style={{ background: freshPulse.direction === "up" && leadColour ? leadColour : "#64748b" }}
                      initial={{ opacity: 0.75 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.38, ease: "easeOut" }}
                    />
                    <motion.div key={`s${freshPulse.key}`} className="cp-st-shine" initial={{ x: "-120%" }} animate={{ x: "330%" }} transition={{ duration: 0.4, ease: [0.3, 0.6, 0.3, 1] }}>
                      <i />
                    </motion.div>
                  </>
                )}
                <div className="cp-st-label">
                  {priceLabel}
                  {next !== null && <em>Next {helpers.formatPts(next)}</em>}
                </div>
                {lot ? (
                  <motion.div className="cp-st-amount" animate={punch} style={{ fontSize: priceFont(priceText) }}>
                    <RollingNumber value={price} motionOn={settings.motionOn} className="cp-st-amount-num" />
                    <span className="cp-st-unit-pts">Pts</span>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`r${mode.moment.key}`}
                    className={cx("cp-st-amount", unsold && "cp-st-amount-dim")}
                    style={{ fontSize: priceFont(priceText) }}
                    initial={sold ? { scale: 1.7, opacity: 0 } : { opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={sold ? { delay: 0.34, type: "spring", stiffness: 420, damping: 19 } : { duration: 0.5 }}
                  >
                    <span className="cp-st-amount-num">{priceText}</span>
                    <span className="cp-st-unit-pts">Pts</span>
                  </motion.div>
                )}
              </motion.div>
            </div>

            {/* SOLD: a band in the buyer's colour sweeps through the whole bar. */}
            {sold && settings.motionOn && (
              <motion.div className="cp-st-sweep" initial={{ x: side === "left" ? "-105%" : "105%" }} animate={{ x: side === "left" ? "105%" : "-105%" }} transition={{ delay: 0.06, duration: record ? 0.7 : 0.56, ease: [0.55, 0, 0.3, 1] }}>
                <i />
              </motion.div>
            )}
            {unsold && <motion.div className="cp-st-greywash" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ── Between lots: a small sealed pack holding graphic ───────────────── */

export const Between = ({ model, side }: { model: StageModel; side: Side }) => (
  <motion.div className={cx("cp-st-unit", "cp-st-between", `cp-st-side-${side}`)} style={tierVars(TIERS.epic)} variants={unitV} initial="hidden" animate="show" exit="exit">
    <motion.div
      className="cp-st-packslot"
      initial={{ opacity: 0, y: 40, rotate: -8 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.25 } }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      <SealedPack tournament={model.tournamentName} />
    </motion.div>
    <div className="cp-st-nextbar">
      <motion.div className="cp-st-barbg" variants={wipeV} />
      <motion.div className="cp-st-foil" variants={wipeV} />
      <div className="cp-st-next-in">
        <motion.div className="cp-st-next-kicker" variants={tagV}>
          Next pack
        </motion.div>
        <div className="cp-st-namerow cp-st-next-row">
          <motion.div className="cp-st-next-title" variants={riseV}>
            {model.notice ?? "Next player coming up"}
          </motion.div>
        </div>
      </div>
    </div>
  </motion.div>
);

/* ── Team purse strip ─────────────────────────────────────────────────── */

const chunk = <T,>(a: T[], n: number) => {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
};

export const TeamStrip = ({
  model,
  helpers,
  settings,
  perPage,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  perPage: number;
}) => {
  const teams = model.teams;
  const pages = useMemo(() => chunk(teams, perPage), [teams, perPage]);
  const [tick, setTick] = useState(0);
  const m = model.moment;
  const buyerId = m && m.kind === "sold" ? teamKey(m.team) : "";
  const leaderId = teamKey(model.leadingTeam);

  useEffect(() => {
    if (pages.length <= 1 || buyerId) return;
    const t = setInterval(() => setTick((n) => n + 1), 6500);
    return () => clearInterval(t);
  }, [pages.length, buyerId]);

  if (!teams.length) return null;
  const buyerPage = buyerId ? pages.findIndex((pg) => pg.some((t) => teamKey(t) === buyerId)) : -1;
  const page = buyerPage >= 0 ? buyerPage : tick % pages.length;
  const shown = pages[page] ?? [];

  return (
    <motion.div className="cp-st-strip" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.45, ease: EASE_OUT }}>
      <div className="cp-st-strip-tab">
        <b>Purse</b>
        <span>left</span>
        {pages.length > 1 && (
          <div className="cp-st-dots">
            {pages.map((_, i) => (
              <i key={i} className={cx(i === page && "on")} />
            ))}
          </div>
        )}
      </div>
      <div className="cp-st-strip-row" style={{ gridTemplateColumns: `repeat(${perPage}, minmax(0, 1fr))` }}>
        {Array.from({ length: perPage }, (_, col) => {
          const t = shown[col];
          return (
            <div key={col} className="cp-st-slot">
              <AnimatePresence initial={false}>
                {t && (
                  <motion.div
                    key={teamKey(t)}
                    className="cp-st-slot-in"
                    initial={{ y: "105%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-105%" }}
                    transition={{ duration: 0.42, delay: col * 0.07, ease: EASE_WIPE }}
                  >
                    <TeamCell team={t} helpers={helpers} lead={teamKey(t) === leaderId} buy={teamKey(t) === buyerId ? (m as Extract<Moment, { kind: "sold" }>) : null} motionOn={settings.motionOn} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export const TeamCell = ({ team, helpers, lead, buy, motionOn }: { team: Team; helpers: StageHelpers; lead: boolean; buy: Extract<Moment, { kind: "sold" }> | null; motionOn: boolean }) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  return (
    <div className={cx("cp-st-team", lead && "cp-st-team-lead", buy && "cp-st-team-buy")} style={colourVars(colour)}>
      <i className="cp-st-team-edge" />
      <img className="cp-st-team-logo" src={helpers.teamLogo(team)} alt="" />
      <div className="cp-st-team-txt">
        <div className="cp-st-team-name">
          <span>{team.name}</span>
          {buy && (
            <motion.b
              key={buy.key}
              className="cp-st-team-delta"
              initial={motionOn ? { opacity: 0, x: 12, scale: 0.8 } : false}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ delay: 0.7, type: "spring", stiffness: 420, damping: 20 }}
            >
              −{helpers.formatPts(buy.amount)}
            </motion.b>
          )}
        </div>
        <div className="cp-st-team-nums">
          <b>{helpers.formatPts(team.remainingBudget ?? 0)}</b>
          <span>Pts</span>
          <em>{st.squadFull ? "Squad full" : `${st.slotsLeft} ${st.slotsLeft === 1 ? "slot" : "slots"}`}</em>
        </div>
      </div>
      <div className="cp-st-team-bar">
        <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
      </div>
    </div>
  );
};

/* ── Stream ───────────────────────────────────────────────────────────── */

export const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const [opts] = useState(readOptions);
  const vp = useViewport();
  const portrait = vp.h > vp.w;
  const W = portrait ? 1080 : 1920;
  const H = portrait ? 1920 : 1080;
  const s = Math.min(vp.w / W, vp.h / H);
  const side: Side = portrait ? "left" : opts.side;
  const { canvasRef, fire } = useConfetti();
  const p = model.player;
  const m = model.moment;
  const card = cardFor(model, helpers);

  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = m.record ? [GOLD, "#fff3c4", "#ffffff", "#e7b84e"] : [helpers.teamColour(m.team), "#ffffff", tierOf(m.player).glow];
    const right = side === "right";
    const origin = portrait ? { x: 0.14, y: 0.3 } : { x: right ? 0.9 : 0.1, y: 0.82 };
    const angle = portrait ? 60 : right ? 115 : 65;
    const timers = [setTimeout(() => fire({ particleCount: m.record ? 110 : 60, angle, spread: 52, startVelocity: m.record ? 58 : 48, origin, colors, ticks: 210, scalar: 1.1 }), 380)];
    if (m.record)
      timers.push(
        setTimeout(() => fire({ particleCount: 90, angle: portrait ? 80 : right ? 100 : 80, spread: 75, startVelocity: 62, origin: { x: portrait ? 0.5 : right ? 0.72 : 0.28, y: portrait ? 0.32 : 0.9 }, colors, ticks: 230 }), 760),
      );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);

  let unit: { key: string; node: ReactNode };
  if (m) {
    const mode: Mode = m.kind === "sold" ? { kind: "sold", moment: m } : { kind: "unsold", moment: m };
    unit = { key: `p:${playerKeyOf(m.player)}`, node: <Unit mode={mode} model={model} helpers={helpers} settings={settings} card={momentCard(m, model, helpers)} side={side} /> };
  } else if (p && card) {
    unit = { key: `p:${playerKeyOf(p)}`, node: <Unit mode={{ kind: "lot" }} model={model} helpers={helpers} settings={settings} card={card} side={side} /> };
  } else {
    unit = { key: "between", node: <Between model={model} side={side} /> };
  }

  return (
    <div className={cx("th-cardpack", "cp-stream", "cp-st", portrait ? "cp-st-portrait" : "cp-st-landscape", `cp-st-on-${side}`, !settings.motionOn && "cp-still")} style={{ fontSize: 16 }}>
      <div className="cp-st-stage" style={{ width: W, height: H, transform: `scale(${s})` }}>
        <Bug model={model} />
        <div className="cp-st-unitpos">
          <AnimatePresence mode="wait">
            <motion.div key={unit.key} className="cp-st-unitkey">
              {unit.node}
            </motion.div>
          </AnimatePresence>
        </div>
        {opts.ticker && (
          <div className="cp-st-strippos">
            <TeamStrip model={model} helpers={helpers} settings={settings} perPage={portrait ? 4 : 3} />
          </div>
        )}
        <canvas ref={canvasRef} className="cp-st-confetti" style={{ width: W, height: H }} />
      </div>
    </div>
  );
};
