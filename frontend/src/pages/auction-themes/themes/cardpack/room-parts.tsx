import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Team } from "@/types/auction";
import type { Moment, RoomProps, StageHelpers, StageModel, StageSettings } from "../../contract";
import { RollingNumber, rgb } from "../../kit";
import { CardBack, CardFace, buildCard, tierVars, TIERS, type Tier } from "./Card";
import { cx, priceOf, teamVars } from "./shared";

/** Room parts: the price plate, the bid race, the binder sleeves, the deck and this session's pulls. */

/* ── Price plate ──────────────────────────────────────────────────────── */

export const Plate = ({ model, helpers, settings, tier, heat }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; tier: Tier; heat: number }) => {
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
    const up = model.pulse.direction === "up";
    // The bid token lands on the price at ~200 ms; the punch meets it.
    void punch.start(up ? { scale: [1, 1.13, 1], y: [0, -6, 0] } : { scale: [1, 0.93, 1], y: [0, 8, 0] }, { duration: up ? 0.36 : 0.3, times: [0, 0.3, 1], ease: "easeOut", delay: up ? 0.17 : 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const next = has ? model.currentBid + model.bidIncrement : model.openingBid;
  const st = leader ? helpers.teamStatus(leader) : null;
  return (
    <div className={cx("cp-plate", !leader && "cp-plate-open")} style={{ ...tierVars(tier), "--cp-lead": colour, "--cp-lead-rgb": rgb(colour), "--cp-heat": heat } as CSSProperties}>
      <div className="cp-plate-heat" aria-hidden />
      {model.pulse && settings.motionOn && (
        <>
          <motion.div
            key={`f${model.pulse.key}`}
            className="cp-plate-flash"
            style={{ background: model.pulse.direction === "up" ? colour : "#64748b" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.55, 0] }}
            transition={{ duration: 0.6, times: [0, 0.3, 1], delay: model.pulse.direction === "up" ? 0.12 : 0 }}
          />
          <motion.div
            key={`s${model.pulse.key}`}
            className="cp-plate-shine"
            initial={{ x: "-140%" }}
            animate={{ x: "520%" }}
            transition={{ duration: 0.55, delay: 0.15, ease: [0.3, 0.6, 0.3, 1] }}
          >
            <i />
          </motion.div>
        </>
      )}
      <div className="cp-plate-price">
        <div className="cp-label">{has ? "Current bid" : "Opening at"}</div>
        <motion.div className="cp-amount" animate={punch} data-cp-price="">
          <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="cp-amount-num" />
          <span className="cp-amount-unit">Pts</span>
        </motion.div>
        <div className="cp-next">
          {has ? (
            <>
              Next bid <b>{helpers.formatPts(next)}</b> Pts
            </>
          ) : (
            "Base price · the first bid takes it"
          )}
        </div>
      </div>
      <div className={cx("cp-plate-lead", !leader && "cp-plate-lead-empty")}>
        {leader && settings.motionOn && (
          <motion.span
            key={`w${String(leader._id)}`}
            className="cp-lead-wipe"
            initial={{ scaleX: 0, opacity: 0.95 }}
            animate={{ scaleX: 1, opacity: 0 }}
            transition={{ scaleX: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }, opacity: { delay: 0.22, duration: 0.5 } }}
          />
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            className="cp-lead-in"
            initial={{ y: "70%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-70%", opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {leader && st ? (
              <>
                <img className="cp-lead-logo" src={helpers.teamLogo(leader)} alt="" />
                <div className="cp-lead-text">
                  <div className="cp-label cp-lead-k">Leading</div>
                  <div className="cp-lead-name">{leader.name}</div>
                  <div className="cp-lead-sub">
                    Purse {helpers.formatPts(leader.remainingBudget ?? 0)} · {st.slotsLeft} slot{st.slotsLeft === 1 ? "" : "s"} left
                  </div>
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

/* ── Bid race: this lot's bids climbing, and who can still go higher ──── */

export const Race = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const has = model.currentBid > 0;
  const next = has ? model.currentBid + model.bidIncrement : model.openingBid;
  const top = Math.max(model.currentBid, model.openingBid, 1);
  const floor = model.openingBid > 0 ? model.openingBid * 0.5 : 0;
  const width = (a: number) => Math.max(0.08, Math.min(1, (a - floor) / Math.max(1, top - floor)));
  const all = model.teams.map((t) => ({ t, st: helpers.teamStatus(t) }));
  const rivals = all.filter((x) => !x.st.leading);
  const able = rivals.filter((x) => !x.st.squadFull && !x.st.overPurse && !x.st.overMaxBid);
  const n = model.feed.length;
  return (
    <div className={cx("cp-race", !settings.bidFeed && "cp-race-solo")}>
      {settings.bidFeed && (
        <div className="cp-ladder">
          <div className="cp-race-head">
            <span className="cp-label">Bid race</span>
            <span className="cp-race-count">{n === 0 ? "No bids yet" : `${n}${n >= 30 ? "+" : ""} bid${n === 1 ? "" : "s"}`}</span>
          </div>
          <div className="cp-ladder-rows">
            {n === 0 ? (
              <div className="cp-ladder-empty">
                <span>Waiting for the first paddle</span>
                <em>Each bid climbs onto this ladder, newest on top</em>
              </div>
            ) : (
              <AnimatePresence initial={false} mode="popLayout">
                {model.feed.slice(0, 6).map((b, i) => {
                  const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
                  return (
                    <motion.div
                      layout={settings.motionOn ? "position" : false}
                      key={b.key}
                      className={cx("cp-rung", i === 0 && "cp-rung-top")}
                      style={{ ...teamVars(c), opacity: i === 0 ? 1 : Math.max(0.3, 0.82 - i * 0.12) }}
                      initial={{ opacity: 0, y: -18 }}
                      animate={{ opacity: i === 0 ? 1 : Math.max(0.3, 0.82 - i * 0.12), y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      <span className="cp-rung-bar">
                        <motion.i
                          initial={i === 0 && settings.motionOn ? { scaleX: width(b.amount) * 0.6 } : false}
                          animate={{ scaleX: width(b.amount) }}
                          transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                        />
                      </span>
                      <i className="cp-rung-gem" />
                      <span className="cp-rung-name">{b.teamName}</span>
                      <span className="cp-rung-amt">{helpers.formatPts(b.amount)}</span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </div>
      )}
      <div className="cp-reach">
        <div className="cp-reach-head">
          <span className="cp-label">{has ? "Next bid" : "Can open"}</span>
          <span className="cp-reach-sub">
            {has ? (
              <>
                <b>{able.length}</b> of {rivals.length} rivals can bid it
              </>
            ) : (
              `at ${helpers.formatPts(next)} Pts`
            )}
          </span>
        </div>
        <div className="cp-reach-v">
          {has ? (
            <>
              <RollingNumber value={next} motionOn={settings.motionOn} className="cp-reach-num" />
              <span>Pts</span>
              <em className="cp-reach-step">+{helpers.formatPts(model.bidIncrement)} a raise</em>
            </>
          ) : (
            <>
              <span className="cp-reach-num">{able.length}</span>
              <span>of {rivals.length} teams</span>
            </>
          )}
        </div>
        <div className="cp-reach-foot">
        <div className="cp-reach-logos">
          {all.map(({ t, st }) => {
            const out = !st.leading && (st.squadFull || st.overPurse || st.overMaxBid);
            const why = st.leading ? "leading" : st.squadFull ? "squad full" : st.overPurse ? "over purse" : st.overMaxBid ? "over max bid" : "can bid";
            return (
              <span key={String(t._id)} className={cx("cp-reach-logo", out && "cp-out", st.leading && "cp-lead")} style={teamVars(helpers.teamColour(t))} title={`${t.name}: ${why}`}>
                <img src={helpers.teamLogo(t)} alt={`${t.name}: ${why}`} />
              </span>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
};

/* ── Binder sleeves ───────────────────────────────────────────────────── */

/** A sale landing in a sleeve: when (ms after the result), for how much, and whether it was a record. */
export interface Catch {
  key: number;
  at: number;
  amount: number;
  gold: boolean;
}

type Shown = { purse: number; slots: number; share: number };

export const Sleeve = ({
  team,
  helpers,
  settings,
  pulse,
  host,
  caught,
  dim,
  lotOpen,
}: {
  team: Team;
  helpers: StageHelpers;
  settings: StageSettings;
  pulse: StageModel["pulse"];
  host?: RoomProps["host"];
  caught: Catch | null;
  dim: boolean;
  /** A player is on the block (otherwise there is nothing to bid on). */
  lotOpen: boolean;
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const live: Shown = { purse: team.remainingBudget ?? 0, slots: st.slotsLeft, share: st.purseShare };

  // While a sold card is in the air, keep showing the purse from before the
  // sale; it rolls down when the card lands. Only values this screen actually
  // saw are held, so nothing here is invented.
  const free = useRef<Shown>(live);
  const hold = useRef<{ key: number; v: Shown } | null>(null);
  const [released, setReleased] = useState<number | null>(null);
  const catchKey = caught?.key ?? null;
  if (catchKey === null) free.current = live;
  else if (hold.current?.key !== catchKey) hold.current = { key: catchKey, v: free.current };
  useEffect(() => {
    if (catchKey === null || !caught) return;
    const t = setTimeout(() => setReleased(catchKey), settings.motionOn ? caught.at : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catchKey]);
  const holding = catchKey !== null && settings.motionOn && released !== catchKey && hold.current?.key === catchKey;
  const shown = holding && hold.current ? hold.current.v : live;

  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const status = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : null;
  const isHost = !!host?.isHost;
  const bump = useAnimationControls();
  useEffect(() => {
    if (catchKey === null || !caught || !settings.motionOn) return;
    void bump.start({ scale: [1, 1.08, 0.97, 1], y: [0, -10, 2, 0] }, { delay: caught.at / 1000, duration: 0.55, times: [0, 0.3, 0.7, 1] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catchKey]);
  const delay = (caught?.at ?? 0) / 1000;
  const pulseUp = st.leading && pulse && pulse.direction === "up" && settings.motionOn;

  const inner = (
    <>
      <span className="cp-sleeve-band" />
      <span className="cp-sleeve-glow" />
      <span className="cp-sleeve-sheen" />
      {pulseUp && pulse && (
        <>
          <motion.span key={`f${pulse.key}`} className="cp-sleeve-flash" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
          <motion.span key={`r${pulse.key}`} className="cp-sleeve-ring" initial={{ opacity: 1, scaleX: 0.9, scaleY: 0.8 }} animate={{ opacity: 0, scaleX: 1.06, scaleY: 1.3 }} transition={{ duration: 0.45, ease: "easeOut" }} />
        </>
      )}
      {caught && settings.motionOn && (
        <>
          <motion.span key={`c${caught.key}`} className="cp-sleeve-flash cp-sleeve-catch" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.3] }} transition={{ delay, duration: 1.1, times: [0, 0.12, 1] }} />
        </>
      )}
      <span className="cp-sleeve-r1">
        <img className="cp-sleeve-logo" src={helpers.teamLogo(team)} alt="" />
        <span className="cp-sleeve-name">{team.name}</span>
      </span>
      <span className="cp-sleeve-r2">
        <RollingNumber value={shown.purse} motionOn={settings.motionOn} className="cp-sleeve-purse" />
        <span className="cp-sleeve-unit">Pts left</span>
        <span className="cp-sleeve-slots">
          <RollingNumber value={shown.slots} motionOn={settings.motionOn} className="cp-sleeve-slotn" /> slot{shown.slots === 1 ? "" : "s"}
        </span>
      </span>
      <span className="cp-sleeve-bar">
        <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, shown.share))})` }} />
      </span>
      {isHost && (
        <span className={cx("cp-sleeve-act", lotOpen && warn && !st.leading && "cp-bad", st.leading && "cp-good", !lotOpen && "cp-idle")}>
          {!lotOpen ? (
            <em>Waiting for player</em>
          ) : (
            status ?? (
            <>
              <em>Bid</em>
              <b>{helpers.formatPts(st.nextBid)}</b>
            </>
            )
          )}
        </span>
      )}
    </>
  );
  const className = cx(
    "cp-sleeve",
    st.leading && "cp-lead",
    caught && "cp-bought",
    caught?.gold && "cp-bought-gold",
    isHost && "cp-hostable",
    isHost && lotOpen && warn && !st.leading && "cp-warn",
  );
  const label = `${team.name}: ${status ?? `bid ${helpers.formatPts(st.nextBid)} Pts`}`;
  return (
    <motion.div className={cx("cp-sleeve-slot", dim && "cp-dimmed")} animate={bump}>
      {st.leading && <span className="cp-sleeve-tag">Leading</span>}
      {caught && settings.motionOn && (
        <motion.span
          key={`d${caught.key}`}
          className={cx("cp-sleeve-delta", caught.gold && "cp-gold")}
          style={teamVars(colour)}
          initial={{ opacity: 0, y: 14, scale: 0.7 }}
          animate={{ opacity: [0, 1, 1, 0], y: [14, 0, -3, -10], scale: [0.7, 1.08, 1, 1] }}
          transition={{ delay: delay + 0.06, duration: 2.2, times: [0, 0.1, 0.8, 1] }}
        >
          −{helpers.formatPts(caught.amount)} Pts
        </motion.span>
      )}
      {isHost && host ? (
        <button type="button" data-cp-team={String(team._id)} className={className} style={teamVars(colour)} onClick={() => host.bid(String(team._id))} aria-label={label}>
          {inner}
        </button>
      ) : (
        <div data-cp-team={String(team._id)} className={className} style={teamVars(colour)}>
          {inner}
        </div>
      )}
    </motion.div>
  );
};

/* ── The deck (unsold cards go back here) ─────────────────────────────── */

export const Deck = ({ catchKey, at, motionOn, back }: { catchKey: number | null; at: number; motionOn: boolean; back: number }) => (
  <div className="cp-deck" aria-hidden>
    <div className="cp-deck-in">
      <div className="cp-deck-label">
        <b>The deck</b>
        <span>{back > 0 ? `${back} back this session` : "Unsold cards go back"}</span>
      </div>
      <motion.div
        className="cp-deck-stack"
        data-cp-deck=""
        key={catchKey ?? "rest"}
        animate={catchKey !== null && motionOn ? { y: [0, 0, 5, 0], scale: [1, 1, 0.95, 1] } : undefined}
        transition={{ delay: at / 1000, duration: 0.45, times: [0, 0.05, 0.4, 1] }}
      >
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
          <motion.div className="cp-deck-catch" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0] }} transition={{ delay: at / 1000, duration: 0.9 }} />
        )}
      </motion.div>
    </div>
  </div>
);

/* ── This session's pulls, for the holding screen ─────────────────────── */

const FAN = [-4, 2.5, -1.5, 3.5];

export const Pulls = ({ pulls, model, helpers, size }: { pulls: Moment[]; model: StageModel; helpers: StageHelpers; size: "full" | "small" | "line" }) => {
  if (!pulls.length) return null;
  const sold = pulls.filter((p): p is Extract<Moment, { kind: "sold" }> => p.kind === "sold");
  const top = sold.reduce<Extract<Moment, { kind: "sold" }> | null>((b, p) => (!b || p.amount > b.amount ? p : b), null);
  const shown = size === "line" ? [] : pulls.slice(0, 4);
  return (
    <div className={cx("cp-pulls", `cp-pulls-${size}`)}>
      <div className="cp-pulls-head">
        <span className="cp-label">Last pulls · this session</span>
        {top && (
          <span className="cp-pulls-top">
            Top buy so far <b>{top.player.name}</b> · {helpers.formatPts(top.amount)} Pts
          </span>
        )}
      </div>
      {shown.length > 0 && (
      <div className="cp-pulls-row">
        {shown.map((p, i) => {
          const isSold = p.kind === "sold";
          const team = isSold ? p.team : null;
          const card = buildCard(p.player, {
            serial: p.player.auctionSerialNumber ?? null,
            lot: 0,
            cricHeroes: null,
            tournament: model.tournamentName,
            fmt: helpers.formatPts,
            tier: isSold && p.record ? TIERS.legendary : undefined,
          });
          const c = isSold ? helpers.teamColour(team) : "#71717a";
          return (
            <motion.div
              key={p.key}
              className={cx("cp-pull", !isSold && "cp-pull-unsold", top && top.key === p.key && "cp-pull-top")}
              style={teamVars(c)}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.08, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="cp-pull-card" style={{ transform: `rotate(${FAN[i % FAN.length]}deg)` }}>
                <CardFace card={card} photo={helpers.photoUrl(p.player)} masked={helpers.masked(p.player)} grey={!isSold} />
                {top && top.key === p.key && <span className="cp-pull-ribbon">Top buy</span>}
              </div>
              <div className="cp-pull-cap">
                <span className="cp-pull-name">{p.player.name}</span>
                {isSold ? (
                  <span className="cp-pull-deal">
                    <i />
                    <span className="cp-pull-team">{team?.name ?? "Sold"}</span>
                    <b>{helpers.formatPts(p.amount)}</b>
                  </span>
                ) : (
                  <span className="cp-pull-deal cp-pull-back">Back to the deck</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
      )}
    </div>
  );
};

