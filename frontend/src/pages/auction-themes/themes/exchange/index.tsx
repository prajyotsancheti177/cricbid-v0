import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { FeedEntry, Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { PriceChart, type ChartPoint } from "./chart";
import "./exchange.css";

/**
 * EXCHANGE — the player as a stock on a trading terminal.
 *
 * The lot is a security with a ticker symbol, the bid ladder is its intraday
 * price chart, teams are portfolios. A bid is an uptick (the new step draws
 * on the chart, the quote flashes green); an undo is a red downtick; SOLD is
 * a trade confirmation ("ORDER FILLED"); a record sale is an all-time high
 * that breaks the dashed ATH line; UNSOLD is a quiet "NO FILL".
 */

const FONTS = ["JetBrains+Mono:wght@400;500;600;700;800", "IBM+Plex+Sans:wght@400;500;600;700", "IBM+Plex+Sans+Condensed:wght@600;700"];
const GREEN = "#22c55e";
const DIM = "#8494a0";
const EASE = [0.2, 0.8, 0.2, 1] as const;

type Mem = ReturnType<typeof useLotMemory>;

/* ── Small helpers ────────────────────────────────────────────────────── */

const pid = (p: Player) => String(p._id ?? p.id ?? p.name);
const tid = (t: Team) => String(t._id ?? t.id ?? t.name);

const letters = (s: string) =>
  (s || "")
    .toUpperCase()
    .replace(/[^A-Z\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);

/** "Aarav Kulkarni" → "AKUL", "Arjun Venkataraman-Iyer" → "AVEN". */
const tickerOf = (name: string) => {
  const w = letters(name);
  if (!w.length) return "LOT";
  if (w.length === 1) return w[0].slice(0, 4);
  return (w[0][0] + w[1].slice(0, 3)).slice(0, 4);
};

/** "Mumbai Mavericks" → "MUMM". */
const teamCode = (name: string) => {
  const w = letters(name);
  if (!w.length) return "TEAM";
  if (w.length === 1) return w[0].slice(0, 4);
  return w[0].slice(0, 3) + w[1][0];
};

const lum = (hex: string) => {
  const [r, g, b] = rgb(hex)
    .split(",")
    .map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const mixWhite = (hex: string, t: number) => {
  const [r, g, b] = rgb(hex).split(",").map(Number);
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `#${[m(r), m(g), m(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
};
/** Team colours on near-black: lift dark ones so text and strokes stay legible. */
const readable = (hex: string) => {
  const l = lum(hex);
  if (l < 0.08) return mixWhite(hex, 0.5);
  if (l < 0.18) return mixWhite(hex, 0.3);
  return hex;
};

const pctText = (price: number, base: number) => {
  if (!base || price <= 0) return null;
  const v = ((price - base) / base) * 100;
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
};

const feedColour = (helpers: StageHelpers, b: FeedEntry) => readable(helpers.teamColour({ name: b.teamName, _id: b.teamId }));

const buildPoints = (opening: number, feed: FeedEntry[], helpers: StageHelpers): ChartPoint[] => [
  { value: opening, colour: DIM },
  ...[...feed].reverse().map((b) => ({ value: b.amount, colour: feedColour(helpers, b) })),
];

/** Remembers the last lot's ladder (the server clears `feed` at SOLD) and the last fill. */
const useLotMemory = (model: StageModel, helpers: StageHelpers) => {
  const lastLot = useRef<{ id: string; opening: number; feed: FeedEntry[] } | null>(null);
  const lastFill = useRef<{ ticker: string; amount: number; team: string; colour: string } | null>(null);
  useEffect(() => {
    if (model.player) lastLot.current = { id: pid(model.player), opening: model.openingBid, feed: model.feed };
  }, [model.player, model.openingBid, model.feed]);
  const m = model.moment;
  useEffect(() => {
    if (m && m.kind === "sold" && m.team) {
      lastFill.current = { ticker: tickerOf(m.player.name), amount: m.amount, team: m.team.name, colour: readable(helpers.teamColour(m.team)) };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return { lastLot, lastFill };
};

const momentPoints = (m: Moment, mem: Mem, helpers: StageHelpers): ChartPoint[] => {
  const base = m.player.basePrice ?? 0;
  const lot = mem.lastLot.current;
  const colour = m.kind === "sold" ? readable(helpers.teamColour(m.team)) : DIM;
  if (lot && lot.id === pid(m.player) && lot.feed.length) {
    const pts = buildPoints(lot.opening, lot.feed, helpers);
    if (m.kind === "sold" && pts[pts.length - 1].value !== m.amount) pts.push({ value: m.amount, colour });
    return pts;
  }
  if (m.kind === "sold") return [{ value: base || m.amount, colour: DIM }, { value: m.amount, colour }];
  return [{ value: base, colour: DIM }];
};

/** Scale a fixed 1920×1080 stage to the window. */
const useFit = () => {
  const calc = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
};

const Stage = ({ children, className, style }: { children: ReactNode; className: string; style?: CSSProperties }) => {
  const s = useFit();
  return (
    <div className={className} style={style}>
      <div className="ex-stage" style={{ transform: `translate(-50%, -50%) scale(${s})` }}>
        {children}
      </div>
    </div>
  );
};

/** Confetti for SOLD / RECORD. `scope` limits stream overlays to record sales only. */
const useMomentConfetti = (model: StageModel, helpers: StageHelpers, settings: StageSettings, recordOnly = false) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    if (recordOnly && !m.record) return;
    const colors = [readable(helpers.teamColour(m.team)), GREEN, "#ffffff"];
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (m.record) {
      const gold = ["#f5a524", "#fde68a", ...colors];
      timers.push(setTimeout(() => fire({ particleCount: 110, angle: 62, spread: 60, startVelocity: 62, origin: { x: 0, y: 0.95 }, colors: gold, shapes: ["square"], scalar: 1.1 }), 900));
      timers.push(setTimeout(() => fire({ particleCount: 110, angle: 118, spread: 60, startVelocity: 62, origin: { x: 1, y: 0.95 }, colors: gold, shapes: ["square"], scalar: 1.1 }), 980));
    } else {
      timers.push(setTimeout(() => fire({ particleCount: 70, spread: 70, startVelocity: 42, origin: { y: 0.7 }, colors, shapes: ["square"] }), 600));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

/* ── Terminal pieces ──────────────────────────────────────────────────── */

const Ticker = ({ text, motionOn, className = "ex-ticker", style }: { text: string; motionOn: boolean; className?: string; style?: CSSProperties }) => (
  <span className={className} style={style} aria-label={text}>
    {text.split("").map((c, i) => (
      <motion.span
        key={`${text}${i}`}
        initial={motionOn ? { opacity: 0, y: 6 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 + i * 0.07, duration: 0.18 }}
        aria-hidden="true"
      >
        {c}
      </motion.span>
    ))}
  </span>
);

const Header = ({ model }: { model: StageModel }) => {
  const live = !!model.player;
  return (
    <div className="ex-head">
      <span className="ex-logo">CB&nbsp;EXCH</span>
      <span className="ex-tour">{model.tournamentName}</span>
      <span className="ex-hsep" />
      <span className="hidden sm:inline">
        AUCTION <b>TERMINAL</b>
      </span>
      <span className="sp" />
      {model.category && (
        <span className="hidden md:inline">
          CAT <b>{model.category}</b>
        </span>
      )}
      {model.lot > 0 && (
        <span className="hidden sm:inline">
          LOT <b>{String(model.lot).padStart(2, "0")}</b>
        </span>
      )}
      {model.viewerCount !== null && (
        <span className="hidden md:inline">
          <b>{model.viewerCount}</b> WATCHING
        </span>
      )}
      {model.countdown && live && <span className="ex-cdtxt">T-{model.countdown.secondsLeft}s</span>}
      <span className={`ex-live ${live ? "" : "is-paused"}`}>
        <span className="ex-dot" />
        {live ? "LIVE" : model.moment ? "SETTLING" : "PAUSED"}
      </span>
    </div>
  );
};

const TapeItems = ({ model, helpers, mem }: { model: StageModel; helpers: StageHelpers; mem: Mem }) => {
  const fill = mem.lastFill.current;
  return (
    <>
      {fill && (
        <span className="ex-tape-item">
          <span style={{ color: "#f5a524", fontWeight: 800 }}>LAST FILL</span>
          <b>{fill.ticker}</b>
          <b>{helpers.formatPts(fill.amount)}</b>
          <span style={{ color: fill.colour }}>{teamCode(fill.team)}</span>
        </span>
      )}
      {model.teams.map((t) => {
        const st = helpers.teamStatus(t);
        const c = readable(helpers.teamColour(t));
        const leading = model.leadingTeam && tid(model.leadingTeam) === tid(t);
        return (
          <span key={tid(t)} className="ex-tape-item">
            <span className="c" style={{ color: c }}>
              {teamCode(t.name)}
            </span>
            <b>{helpers.formatPts(t.remainingBudget ?? 0)}</b>
            <span className={st.purseShare >= 0.5 ? "up" : "dn"}>{st.purseShare >= 0.5 ? "\u25B2" : "\u25BC"}</span>
            <span>{st.slotsLeft} SL</span>
            {leading && <span className="up">BID</span>}
          </span>
        );
      })}
    </>
  );
};

const Tape = ({ model, helpers, mem }: { model: StageModel; helpers: StageHelpers; mem: Mem }) => (
  <div className="ex-tape" aria-hidden="true">
    <div className="ex-tape-track">
      <TapeItems model={model} helpers={helpers} mem={mem} />
      <TapeItems model={model} helpers={helpers} mem={mem} />
    </div>
    <div className="ex-tape-fade" />
  </div>
);

const Quote = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const leader = model.leadingTeam;
  const colour = readable(helpers.teamColour(leader));
  const has = model.currentBid > 0;
  const price = has ? model.currentBid : model.openingBid;
  const chg = pctText(model.currentBid, model.openingBid);
  const abs = model.currentBid - model.openingBid;
  const pulse = model.pulse;
  const delta = model.feed.length >= 2 ? model.feed[0].amount - model.feed[1].amount : 0;
  return (
    <div className="ex-quote">
      <div className="ex-qlabel">
        {has ? (
          <>
            <b>LAST</b> &middot; BID PRICE
          </>
        ) : (
          <>
            <b>OPEN</b> &middot; BASE PRICE
          </>
        )}
      </div>
      <div className="ex-pricebox">
        {pulse && settings.motionOn && (
          <span key={`f${pulse.key}`} className="ex-flash" style={{ background: pulse.direction === "up" ? GREEN : "#ef4444" }} />
        )}
        {pulse && settings.motionOn && (
          <span key={`b${pulse.key}`} className={`ex-badge ${pulse.direction === "down" ? "is-down" : ""}`}>
            {pulse.direction === "down" ? "\u25BC UNDO" : delta > 0 ? `\u25B2 +${helpers.formatPts(delta)}` : "\u25B2 BID"}
          </span>
        )}
        <span key={pulse && settings.motionOn ? `k${pulse.key}` : "k"} className={`ex-price ${pulse && settings.motionOn ? "ex-kick" : ""}`}>
          <RollingNumber value={price} motionOn={settings.motionOn} />
          <small>PTS</small>
        </span>
      </div>
      <div className="ex-chg">
        {has && chg ? (
          <>
            <span className={abs > 0 ? "up" : "flat"}>
              {abs > 0 ? "\u25B2" : "\u25A0"} {chg}
            </span>
            <span className="abs">
              {abs >= 0 ? "+" : ""}
              {helpers.formatPts(abs)}
            </span>
          </>
        ) : (
          <span className="flat">NO BIDS &middot; +{helpers.formatPts(model.bidIncrement)} TICK</span>
        )}
      </div>
      <div className="ex-bidrow">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={leader ? tid(leader) : "none"}
            className="flex min-w-0 items-center gap-[10px]"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.18 }}
          >
            {leader ? (
              <>
                <span className="lbl">BID</span>
                <span className="chip" style={{ background: colour }} />
                <span className="nm" style={{ color: colour }}>
                  {leader.name}
                </span>
              </>
            ) : (
              <span className="none">Awaiting first bid</span>
            )}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};

const SecurityPanel = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const mo = settings.motionOn;
  const ch = model.cricHeroes;
  const cd = model.countdown;
  return (
    <section className="ex-panel">
      <div className="ex-ph">
        <b>1)</b> Security <span style={{ color: "#e9eff3" }}>{tickerOf(p.name)}</span> &lt;EQUITY&gt;
        <span className="r">
          {model.serial !== null && (
            <>
              SERIAL <b>#{model.serial}</b>&nbsp;&nbsp;
            </>
          )}
          INCR <b>{helpers.formatPts(model.bidIncrement)}</b>
        </span>
      </div>
      <div className="ex-sec">
        <motion.div
          className="ex-photo"
          initial={mo ? { opacity: 0, scale: 0.92 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="ex-initials text-[clamp(36px,4vw,80px)]" />
        </motion.div>
        <div className="min-w-0">
          <div className="ex-tickrow">
            <Ticker text={tickerOf(p.name)} motionOn={mo} />
            {model.lot > 0 && (
              <span className="ex-tag">
                LOT <b>{String(model.lot).padStart(2, "0")}</b>
              </span>
            )}
            {p.playerCategory && (
              <span className="ex-tag">
                CAT <b>{p.playerCategory}</b>
              </span>
            )}
          </div>
          <div style={{ overflow: "hidden" }}>
            <motion.h1
              className="ex-name"
              initial={mo ? { y: "105%" } : false}
              animate={{ y: 0 }}
              transition={{ delay: 0.18, duration: 0.6, ease: EASE }}
            >
              {p.name}
            </motion.h1>
          </div>
          <motion.div className="ex-meta" initial={mo ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.4 }}>
            {p.skill && (
              <span>
                <b>{p.skill}</b>
              </span>
            )}
            {p.age ? (
              <span>
                AGE <b>{p.age}</b>
              </span>
            ) : null}
            <span>
              BASE <b>{helpers.formatPts(model.openingBid)}</b>
            </span>
            {ch && (
              <>
                <span>
                  M <b>{ch.matches ?? "\u2013"}</b>
                </span>
                <span>
                  R <b>{ch.runs ?? "\u2013"}</b>
                </span>
                <span>
                  W <b>{ch.wickets ?? "\u2013"}</b>
                </span>
                {ch.strikeRate !== null && (
                  <span>
                    SR <b>{ch.strikeRate}</b>
                  </span>
                )}
              </>
            )}
          </motion.div>
        </div>
        <motion.div
          initial={mo ? { opacity: 0, x: 24 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.32, duration: 0.5, ease: EASE }}
          style={{ display: "flex", alignSelf: "stretch" }}
        >
          <Quote model={model} helpers={helpers} settings={settings} />
        </motion.div>
      </div>
      {cd && (
        <div className="ex-cd">
          <i style={{ transform: `scaleX(${cd.total ? Math.max(0, Math.min(1, cd.secondsLeft / cd.total)) : 0})` }} />
        </div>
      )}
    </section>
  );
};

const BetweenPanel = ({ model, mem, helpers }: { model: StageModel; mem: Mem; helpers: StageHelpers }) => {
  const fill = mem.lastFill.current;
  return (
    <section className="ex-panel">
      <div className="ex-ph">
        <b>1)</b> Security <span style={{ color: "#e9eff3" }}>----</span> &lt;EQUITY&gt;
        <span className="r">{model.tournamentName}</span>
      </div>
      <div className="ex-sec" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
        <div className="min-w-0">
          <div className="ex-tickrow">
            <span className="ex-ticker is-muted">----</span>
            <span className="ex-tag">
              MARKET <b style={{ color: "#f5a524" }}>PAUSED</b>
            </span>
          </div>
          <motion.div className="ex-paused" style={{ marginTop: 12 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            Next lot loading
          </motion.div>
          {model.notice ? (
            <div className="ex-notice">
              <span style={{ fontWeight: 800 }}>NOTICE</span> {model.notice}
            </div>
          ) : (
            <div className="ex-meta">
              <span>
                <b>{model.teams.length}</b> PORTFOLIOS ACTIVE
              </span>
              {model.category && (
                <span>
                  CATEGORY <b>{model.category}</b>
                </span>
              )}
            </div>
          )}
        </div>
        {fill && (
          <div className="ex-quote">
            <div className="ex-qlabel">
              <b>LAST FILL</b> &middot; {fill.ticker}
            </div>
            <div className="ex-pricebox">
              <span className="ex-price" style={{ fontSize: "calc(var(--ex-price) * 0.62)" }}>
                {helpers.formatPts(fill.amount)}
                <small>PTS</small>
              </span>
            </div>
            <div className="ex-bidrow">
              <span className="lbl">BUYER</span>
              <span className="nm" style={{ color: fill.colour }}>
                {fill.team}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const ChartPanel = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const points = buildPoints(model.openingBid, model.feed, helpers);
  const leaderColour = model.leadingTeam ? readable(helpers.teamColour(model.leadingTeam)) : GREEN;
  const vals = points.slice(1).map((x) => x.value);
  return (
    <section className="ex-panel ex-chartpanel">
      <div className="ex-ph">
        <b>2)</b> Intraday &middot; {tickerOf(p.name)} &middot; bid ladder
        <span className="r">
          {vals.length ? (
            <>
              HI <b>{helpers.formatPts(Math.max(...vals))}</b>&nbsp;&nbsp;LO <b>{helpers.formatPts(Math.min(...vals))}</b>&nbsp;&nbsp;
            </>
          ) : null}
          BIDS <b>{model.feed.length}</b>
        </span>
      </div>
      <div className="ex-chartwrap">
        <PriceChart
          points={points}
          colour={leaderColour}
          revealKey={model.playerKey}
          pulseKey={model.pulse?.key ?? null}
          pulseDir={model.pulse?.direction ?? null}
          format={helpers.formatPts}
          minSlots={8}
        />
        {model.currentBid === 0 && <div className="ex-chart-empty">Pre-open &middot; awaiting first bid</div>}
      </div>
    </section>
  );
};

const SummaryPanel = ({ model, helpers, mem }: { model: StageModel; helpers: StageHelpers; mem: Mem }) => {
  const turnover = model.teams.reduce((s, t) => s + (t.totalSpent ?? 0), 0);
  const players = model.teams.reduce((s, t) => s + (t.playersCount ?? 0), 0);
  const purse = model.teams.reduce((s, t) => s + (t.remainingBudget ?? 0), 0);
  const sorted = [...model.teams].sort((a, b) => (b.totalSpent ?? 0) - (a.totalSpent ?? 0));
  const top = Math.max(1, ...sorted.map((t) => t.totalSpent ?? 0));
  const fill = mem.lastFill.current;
  return (
    <section className="ex-panel ex-chartpanel">
      <div className="ex-ph">
        <b>2)</b> Session summary &middot; turnover by portfolio
        <span className="r">
          PLAYERS <b>{players}</b>
        </span>
      </div>
      <div className="ex-sum">
        <div className="ex-kpis">
          <div className="ex-kpi">
            <span className="k">Session turnover</span>
            <span className="v ex-mono">
              {helpers.formatPts(turnover)} <small>PTS</small>
            </span>
          </div>
          <div className="ex-kpi">
            <span className="k">Purse remaining</span>
            <span className="v ex-mono">
              {helpers.formatPts(purse)} <small>PTS</small>
            </span>
          </div>
          <div className="ex-kpi">
            <span className="k">Avg per player</span>
            <span className="v ex-mono">
              {helpers.formatPts(players ? Math.round(turnover / players) : 0)} <small>PTS</small>
            </span>
          </div>
          <div className="ex-kpi">
            <span className="k">Last fill</span>
            {fill ? (
              <span className="v sm">
                <span className="ex-mono" style={{ fontWeight: 800 }}>
                  {fill.ticker} {helpers.formatPts(fill.amount)}
                </span>{" "}
                <span style={{ color: fill.colour }}>{fill.team}</span>
              </span>
            ) : (
              <span className="v sm" style={{ color: "#52626e" }}>
                No trades yet
              </span>
            )}
          </div>
        </div>
        <div className="ex-turn">
          {sorted.map((t) => {
            const c = readable(helpers.teamColour(t));
            const s = (t.totalSpent ?? 0) / top;
            return (
              <div key={tid(t)} className="ex-turn-row">
                <span style={{ color: c, fontWeight: 800 }}>{teamCode(t.name)}</span>
                <span className="bar">
                  <i style={{ background: `linear-gradient(90deg, rgba(${rgb(c)},0.35), ${c})`, ["--s" as string]: String(s) }} />
                </span>
                <span className="rt">{helpers.formatPts(t.totalSpent ?? 0)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const OrderBook = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => {
  const byTeam = new Map<string, { id: string; name: string; n: number; best: number }>();
  model.feed.forEach((b) => {
    const e = byTeam.get(b.teamId) ?? { id: b.teamId, name: b.teamName, n: 0, best: 0 };
    e.n += 1;
    e.best = Math.max(e.best, b.amount);
    byTeam.set(b.teamId, e);
  });
  const rows = [...byTeam.values()].sort((a, b) => b.best - a.best);
  const top = rows[0]?.best || 1;
  const leadId = model.leadingTeam ? tid(model.leadingTeam) : null;
  return (
    <section className="ex-panel">
      <div className="ex-ph">
        <b>3)</b> Order book
        <span className="r">
          DEPTH <b>{rows.length}</b>
        </span>
      </div>
      <div className="ex-cols ex-ob">
        <span>#</span>
        <span />
        <span>Bidder</span>
        <span style={{ textAlign: "right" }}>Qty</span>
        <span style={{ textAlign: "right" }}>Best</span>
      </div>
      <div className="ex-list">
        {rows.length === 0 ? (
          <div className="ex-empty">
            <span>No orders on the book</span>
            {model.player && (
              <b className="ex-mono">
                OPEN {helpers.formatPts(model.openingBid)} PTS
              </b>
            )}
          </div>
        ) : (
          rows.slice(0, 8).map((r, i) => {
            const c = feedColour(helpers, { key: 0, teamId: r.id, teamName: r.name, amount: 0 });
            const lead = r.id === leadId;
            return (
              <div key={r.id} className={`ex-ob-row ${lead ? "is-lead" : ""}`}>
                <span className="ex-depth" style={{ background: `linear-gradient(270deg, rgba(${rgb(c)},0.24), rgba(${rgb(c)},0.04))`, transform: `scaleX(${r.best / top})` }} />
                <span className="rk">{i + 1}</span>
                <span className="chip" style={{ background: c }} />
                <span className="nm" style={{ color: lead ? "#f4f8fa" : undefined }}>
                  {r.name}
                </span>
                <span className="n">{r.n}</span>
                <span className="px">{helpers.formatPts(r.best)}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

const TimeSales = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => {
  const feed = model.feed;
  return (
    <section className="ex-panel">
      <div className="ex-ph">
        <b>4)</b> Time &amp; sales
        <span className="r">
          PRINTS <b>{feed.length}</b>
        </span>
      </div>
      <div className="ex-cols ex-ts">
        <span>Seq</span>
        <span>Sym</span>
        <span>Team</span>
        <span style={{ textAlign: "right" }}>Price</span>
        <span style={{ textAlign: "right" }}>Chg</span>
      </div>
      <div className="ex-list">
        {feed.length === 0 ? (
          <div className="ex-empty">
            <span>{model.player ? "No prints yet" : "Market closed"}</span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {feed.slice(0, 12).map((b, i) => {
              const prev = feed[i + 1]?.amount ?? model.openingBid;
              const d = b.amount - prev;
              const c = feedColour(helpers, b);
              return (
                <motion.div
                  key={b.key}
                  className={`ex-ts-row ${i === 0 ? "is-new" : ""}`}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  <span className="sq">{feed.length - i}</span>
                  <span className="cd" style={{ color: c }}>
                    {teamCode(b.teamName)}
                  </span>
                  <span className="nm">{b.teamName}</span>
                  <span className="px">{helpers.formatPts(b.amount)}</span>
                  <span className={`dl ${d > 0 ? "up" : "flat"}`}>{d > 0 ? `+${helpers.formatPts(d)}` : "\u2014"}</span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
};

const Spark = ({ share, colour }: { share: number; colour: string }) => {
  const n = 12;
  const lit = Math.round(Math.max(0, Math.min(1, share)) * n);
  return (
    <span className="ex-spark" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ height: `${35 + (i / (n - 1)) * 65}%`, background: i < lit ? colour : undefined, opacity: i < lit ? 0.5 + (i / n) * 0.5 : undefined }} />
      ))}
    </span>
  );
};

const Portfolios = ({ model, helpers, host }: { model: StageModel; helpers: StageHelpers; host?: RoomProps["host"] }) => {
  const isHost = !!host?.isHost;
  const half = Math.ceil(model.teams.length / 2);
  const cols = [model.teams.slice(0, half), model.teams.slice(half)].filter((c) => c.length);
  const lastLabel = isHost && model.player ? "Order" : "Max bid";
  return (
    <section className="ex-panel ex-port">
      <div className="ex-ph">
        <b>5)</b> Portfolios
        <span className="r">
          {isHost && model.player ? (
            <>
              CLICK A ROW TO <b>BID</b>
            </>
          ) : (
            <>
              PURSE &middot; SLOTS &middot; <b>MAX BID</b>
            </>
          )}
        </span>
      </div>
      <div className="ex-port-grid">
        {cols.map((col, ci) => (
          <div key={ci} className="ex-port-col">
            <div className="ex-pt-head">
              <span />
              <span>Portfolio</span>
              <span className="rt">Purse</span>
              <span className="sp">Share</span>
              <span className="rt">Slots</span>
              <span className="rt">{lastLabel}</span>
            </div>
            {col.map((t) => {
              const st = helpers.teamStatus(t);
              const c = readable(helpers.teamColour(t));
              const blocked = st.squadFull || st.overPurse || st.overMaxBid;
              const showOrder = isHost && !!model.player;
              const label = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
              const cls = `ex-pt-row ${st.leading ? "is-lead" : ""} ${showOrder && blocked && !st.leading ? "is-blocked" : ""}`;
              const style = { ["--lc" as string]: rgb(c) } as CSSProperties;
              const inner = (
                <>
                  <img className="logo" src={helpers.teamLogo(t)} alt="" />
                  <span className="nm" style={{ color: st.leading ? c : undefined }}>
                    {t.name}
                  </span>
                  <span className="rt">{helpers.formatPts(t.remainingBudget ?? 0)}</span>
                  <Spark share={st.purseShare} colour={c} />
                  <span className="rt dim">{st.slotsLeft}</span>
                  {showOrder ? (
                    <span className={`ex-st ${st.leading ? "lead" : blocked ? "warn" : "bid"}`}>{label}</span>
                  ) : st.leading ? (
                    <span className="ex-st lead">Leading</span>
                  ) : (
                    <span className="ex-st plain">{helpers.formatPts(Math.max(0, t.maxBiddableAmount ?? t.remainingBudget ?? 0))}</span>
                  )}
                </>
              );
              return isHost ? (
                <button key={tid(t)} type="button" className={cls} style={style} onClick={() => host!.bid(String(t._id ?? t.id))} aria-label={`${t.name}: ${label}`}>
                  {inner}
                </button>
              ) : (
                <div key={tid(t)} className={cls} style={style}>
                  {inner}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
};

const Footer = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => (
  <div className="ex-foot">
    <span>
      <span className="ex-key">STATUS</span>
      <b>{model.player ? "TRADING" : model.moment ? "SETTLING" : "PRE-OPEN"}</b>
    </span>
    {model.player && (
      <span>
        <span className="ex-key">NEXT</span>
        <b>{helpers.formatPts(model.currentBid > 0 ? model.currentBid + model.bidIncrement : model.openingBid)}</b> PTS
      </span>
    )}
    {model.player && (
      <span>
        <span className="ex-key">TICK</span>+{helpers.formatPts(model.bidIncrement)}
      </span>
    )}
    <span className="hidden xl:inline">
      <span className="ex-key">UNIT</span>POINTS (PTS)
    </span>
  </div>
);

const Terminal = ({ model, helpers, settings, mem, host, variant }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; mem: Mem; host?: RoomProps["host"]; variant: "room" | "full" }) => {
  const side = settings.bidFeed;
  return (
    <div className={`ex-term ${variant === "full" ? "is-full" : "is-room"}`}>
      <Header model={model} />
      <Tape model={model} helpers={helpers} mem={mem} />
      <div className={`ex-main ${side ? "" : "no-side"}`}>
        <div className="ex-left">
          <AnimatePresence mode="wait">
            <motion.div
              key={model.playerKey ?? "between"}
              className="flex min-h-0 flex-1 flex-col gap-[inherit]"
              style={{ gap: variant === "full" ? 10 : 8 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              transition={{ duration: 0.3 }}
            >
              {model.player ? (
                <>
                  <SecurityPanel model={model} helpers={helpers} settings={settings} />
                  <ChartPanel model={model} helpers={helpers} settings={settings} />
                </>
              ) : (
                <>
                  <BetweenPanel model={model} mem={mem} helpers={helpers} />
                  <SummaryPanel model={model} helpers={helpers} mem={mem} />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {side && (
          <div className="ex-right">
            <OrderBook model={model} helpers={helpers} />
            <TimeSales model={model} helpers={helpers} />
          </div>
        )}
      </div>
      <Portfolios model={model} helpers={helpers} host={host} />
      {variant === "room" ? <Footer model={model} helpers={helpers} /> : <div style={{ height: 8 }} />}
    </div>
  );
};

/* ── Trade ticket: SOLD / RECORD / UNSOLD ─────────────────────────────── */

const TradeTicket = ({ model, helpers, settings, mem, inStage }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; mem: Mem; inStage?: boolean }) => {
  const m = model.moment;
  const mo = settings.motionOn;
  return (
    <AnimatePresence>
      {m && (
        <motion.div
          key={m.key}
          className={`ex-mo ${inStage ? "in-stage" : ""}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          transition={{ duration: 0.25 }}
        >
          <div className="ex-mo-bg" />
          {m.kind === "sold" && (
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(60% 55% at 50% 55%, rgba(${rgb(readable(helpers.teamColour(m.team)))},${m.record ? 0.26 : 0.18}), transparent 70%)` }}
            />
          )}
          <TicketBody m={m} model={model} helpers={helpers} settings={settings} mem={mem} mo={mo} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const TicketBody = ({ m, model, helpers, settings, mem, mo }: { m: Moment; model: StageModel; helpers: StageHelpers; settings: StageSettings; mem: Mem; mo: boolean }) => {
  const sold = m.kind === "sold";
  const team = sold ? m.team : null;
  const colour = sold ? readable(helpers.teamColour(team)) : "#6b7780";
  const points = momentPoints(m, mem, helpers);
  const base = m.player.basePrice ?? points[0]?.value ?? 0;
  const amount = sold ? m.amount : base;
  const record = sold && m.record;
  const bids = Math.max(0, points.length - 1);
  const prevTop = points.length > 2 ? points[points.length - 2].value : base;
  const ath = record ? prevTop + (amount - prevTop) * 0.45 : null;
  const tk = tickerOf(m.player.name);
  const shake = sold && settings.screenShake && mo;
  return (
    <motion.div
      className="ex-mo-wrap"
      initial={mo ? { y: 40, opacity: 0 } : false}
      animate={shake ? { y: 0, opacity: 1, x: [0, 0, -14, 11, -7, 4, 0] } : { y: 0, opacity: 1 }}
      exit={{ y: 24, opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.45, ease: EASE, x: { duration: 0.5, delay: 0.55, times: [0, 0.01, 0.2, 0.4, 0.6, 0.8, 1] } }}
    >
      {record && (
        <motion.div className="ex-ath" initial={mo ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} transition={{ delay: 0.75, duration: 0.45, ease: EASE }}>
          <motion.span initial={mo ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 1.05 }}>
            &#9650; ALL-TIME HIGH
          </motion.span>
          <motion.span className="sub" initial={mo ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
            NEW RECORD SALE
          </motion.span>
          <span className="chev" />
        </motion.div>
      )}
      <div className={`ex-tk ${sold ? "" : "is-unsold"}`}>
        <div className="ex-tk-head">
          <span className="sq" />
          {sold ? "ORDER FILLED" : "ORDER EXPIRED"}
          <span className="hidden sm:inline">{sold ? "\u00B7 TRADE CONFIRMATION" : "\u00B7 NO FILL"}</span>
          <span className="r">
            {model.lot > 0 ? `LOT ${String(model.lot).padStart(2, "0")} \u00B7 ` : ""}
            {tk}
          </span>
        </div>
        <div className="ex-tk-body">
          <div className="ex-tk-l">
            <motion.div
              className="ex-tk-word"
              style={sold ? { color: "#f4f8fa" } : { color: "#7d8a93", fontSize: "0.62em", whiteSpace: "nowrap" }}
              initial={mo ? { opacity: 0, x: -30 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.45, ease: EASE }}
            >
              {sold ? "Sold" : "No fill"}
              {sold && (
                <span className="tick" style={{ background: GREEN }}>
                  {tk}
                </span>
              )}
            </motion.div>
            <div className="ex-tk-player">{m.player.name}</div>
            <div className="ex-tk-rows">
              {sold ? (
                <>
                  <div className="ex-tk-row">
                    <span className="k">Fill price</span>
                    <span className="ex-tk-fill">
                      {helpers.formatPts(amount)}
                      <small> PTS</small>
                    </span>
                  </div>
                  <div className="ex-tk-row">
                    <span className="k">Buyer</span>
                    <span className="ex-tk-buyer" style={{ color: colour }}>
                      {team && <img src={helpers.teamLogo(team)} alt="" />}
                      <span>{team?.name ?? "\u2014"}</span>
                    </span>
                  </div>
                  <div className="ex-tk-row">
                    <span className="k">Vs base</span>
                    <span className="ex-tk-stats">
                      <span className="up">
                        &#9650; {pctText(amount, base) ?? "+0.0%"}
                      </span>
                      <span>BASE {helpers.formatPts(base)}</span>
                      {bids > 0 && points.length > 2 && <span>{bids} BIDS</span>}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="ex-tk-row">
                    <span className="k">Status</span>
                    <span className="ex-tk-stats" style={{ color: "#aab6be" }}>
                      UNSOLD &middot; NO BUYER THIS ROUND
                    </span>
                  </div>
                  <div className="ex-tk-row">
                    <span className="k">Base price</span>
                    <span className="ex-tk-fill" style={{ color: "#8a969e", fontSize: "clamp(36px, 3.8vw, 72px)" }}>
                      {helpers.formatPts(base)}
                      <small> PTS</small>
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="ex-tk-r">
            {sold ? (
              <motion.div
                className="ex-stamp"
                style={{ color: colour }}
                initial={mo ? { scale: 2.6, rotate: -18, opacity: 0 } : { rotate: -8 }}
                animate={{ scale: 1, rotate: -8, opacity: 1 }}
                transition={{ delay: 0.5, type: "spring", damping: 13, stiffness: 260 }}
              >
                FILLED
              </motion.div>
            ) : (
              <motion.div className="ex-stamp is-quiet" initial={mo ? { opacity: 0, rotate: -6 } : { rotate: -6 }} animate={{ opacity: 1, rotate: -6 }} transition={{ delay: 0.4, duration: 0.5 }}>
                UNSOLD
              </motion.div>
            )}
            <div className="ex-ph" style={{ borderTop: 0 }}>
              <b>&gt;</b> {tk} &middot; lot chart
              <span className="r">{sold ? (record ? <b style={{ color: "#f5a524" }}>NEW HIGH</b> : "CLOSED") : "NO TRADES"}</span>
            </div>
            <div className="ex-chartwrap">
              <PriceChart
                points={points}
                colour={colour}
                revealKey={`t${m.key}`}
                pulseKey={null}
                pulseDir={null}
                format={helpers.formatPts}
                axis={false}
                tag={false}
                minSlots={Math.max(4, points.length - 1)}
                ath={ath}
              />
              {!sold && <div className="ex-chart-empty">No bids &middot; order expired</div>}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const mem = useLotMemory(model, helpers);
  const canvasRef = useMomentConfetti(model, helpers, settings);
  return (
    <div className={`th-exchange ex-room ex-bgfx ${settings.motionOn ? "" : "ex-still"}`} style={{ paddingBottom: host.dockHeight }}>
      <Terminal model={model} helpers={helpers} settings={settings} mem={mem} host={host} variant="room" />
      <TradeTicket model={model} helpers={helpers} settings={settings} mem={mem} />
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[61] h-full w-full" />
    </div>
  );
};

/* ── Fullscreen (1920×1080 stage) ─────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const mem = useLotMemory(model, helpers);
  const canvasRef = useMomentConfetti(model, helpers, settings);
  return (
    <Stage className={`th-exchange ex-stage-root ${settings.motionOn ? "" : "ex-still"}`} style={{ background: "#020304" }}>
      <div className="ex-bgfx absolute inset-0">
        <Terminal model={model} helpers={helpers} settings={settings} mem={mem} variant="full" />
      </div>
      <TradeTicket model={model} helpers={helpers} settings={settings} mem={mem} inStage />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[61]" width={1920} height={1080} style={{ width: 1920, height: 1080 }} />
    </Stage>
  );
};

/* ── Stream (transparent, over camera) ────────────────────────────────── */

const StreamQuote = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const leader = model.leadingTeam;
  const colour = readable(helpers.teamColour(leader));
  const has = model.currentBid > 0;
  const chg = pctText(model.currentBid, model.openingBid);
  const abs = model.currentBid - model.openingBid;
  const pulse = model.pulse;
  return (
    <div className="ex-lb-q">
      {pulse && settings.motionOn && <span key={`f${pulse.key}`} className="ex-flash" style={{ inset: 0, background: pulse.direction === "up" ? GREEN : "#ef4444" }} />}
      {pulse && settings.motionOn && (
        <span key={`b${pulse.key}`} className={`ex-badge ${pulse.direction === "down" ? "is-down" : ""}`}>
          {pulse.direction === "down" ? "\u25BC UNDO" : "\u25B2 UPTICK"}
        </span>
      )}
      <span key={pulse && settings.motionOn ? `k${pulse.key}` : "k"} className={`ex-price ${pulse && settings.motionOn ? "ex-kick" : ""}`}>
        <RollingNumber value={has ? model.currentBid : model.openingBid} motionOn={settings.motionOn} />
        <small>PTS</small>
      </span>
      <div className="row">
        {has && chg ? (
          <span className={abs > 0 ? "up" : "flat"}>
            {abs > 0 ? "\u25B2" : "\u25A0"} {chg}
          </span>
        ) : (
          <span className="flat">OPENING &middot; BASE</span>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={leader ? tid(leader) : "none"} className="ld" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.18 }}>
            {leader ? (
              <>
                <i style={{ background: colour }} />
                <span style={{ color: colour }}>{leader.name}</span>
              </>
            ) : (
              <span style={{ color: "#8494a0", fontFamily: "var(--mono)", fontSize: 15, letterSpacing: "0.12em" }}>NO BIDS</span>
            )}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const mem = useLotMemory(model, helpers);
  const canvasRef = useMomentConfetti(model, helpers, settings, true);
  const p = model.player;
  const m = model.moment;
  const mo = settings.motionOn;
  const slide = { initial: mo ? { y: 60, opacity: 0 } : false, animate: { y: 0, opacity: 1 }, exit: { y: 60, opacity: 0, transition: { duration: 0.3 } }, transition: { duration: 0.45, ease: EASE } } as const;
  return (
    <Stage className={`th-exchange ex-stage-root ${mo ? "" : "ex-still"}`}>
      {/* corner bug */}
      <div className="ex-bug" style={{ left: 48 }}>
        <span className="lg">CB EXCH</span>
        <span className={`ex-live ${p ? "" : "is-paused"}`}>
          <span className="ex-dot" />
          {p ? "LIVE" : "PAUSED"}
        </span>
        <span className="tn">{model.tournamentName}</span>
      </div>
      {(model.lot > 0 || model.viewerCount !== null || model.countdown) && (
        <div className="ex-bug" style={{ right: 48 }}>
          {model.lot > 0 && (
            <span>
              LOT <b>{String(model.lot).padStart(2, "0")}</b>
            </span>
          )}
          {model.viewerCount !== null && (
            <span>
              <b>{model.viewerCount}</b> WATCHING
            </span>
          )}
          {model.countdown && p && <span className="ex-cdtxt">T-{model.countdown.secondsLeft}s</span>}
        </div>
      )}

      <div className="ex-lb">
        <AnimatePresence mode="wait">
          {m ? (
            <motion.div key={`m${m.key}`} {...slide}>
              <StreamFill m={m} helpers={helpers} settings={settings} />
            </motion.div>
          ) : p ? (
            <motion.div key={`p${model.playerKey}`} {...slide} className="ex-lb-box">
              <div className="ex-lb-main">
                <div className="ex-lb-sym">
                  <Ticker text={tickerOf(p.name)} motionOn={mo} />
                  <span className="sub">
                    {model.lot > 0 ? `LOT ${String(model.lot).padStart(2, "0")}` : "LIVE LOT"}
                    {p.playerCategory ? ` \u00B7 CAT ${p.playerCategory}` : ""}
                  </span>
                </div>
                <div className="ex-lb-id">
                  <div style={{ overflow: "hidden" }}>
                    <motion.div className={`ex-lb-name ${p.name.length > 18 ? "is-long" : ""}`} initial={mo ? { y: "105%" } : false} animate={{ y: 0 }} transition={{ delay: 0.2, duration: 0.55, ease: EASE }}>
                      {p.name}
                    </motion.div>
                  </div>
                  <div className="ex-lb-meta">
                    {p.skill && (
                      <>
                        <b>{p.skill}</b> &middot;{" "}
                      </>
                    )}
                    BASE <b>{helpers.formatPts(model.openingBid)}</b> &middot; TICK <b>+{helpers.formatPts(model.bidIncrement)}</b>
                    {model.cricHeroes && (
                      <>
                        {" "}
                        &middot; M <b>{model.cricHeroes.matches ?? "\u2013"}</b> R <b>{model.cricHeroes.runs ?? "\u2013"}</b> W <b>{model.cricHeroes.wickets ?? "\u2013"}</b>
                      </>
                    )}
                  </div>
                </div>
                <div className="ex-lb-chart">
                  <div>
                    <PriceChart
                      points={buildPoints(model.openingBid, model.feed, helpers)}
                      colour={model.leadingTeam ? readable(helpers.teamColour(model.leadingTeam)) : GREEN}
                      revealKey={model.playerKey}
                      pulseKey={model.pulse?.key ?? null}
                      pulseDir={model.pulse?.direction ?? null}
                      format={helpers.formatPts}
                      axis={false}
                      tag={false}
                      compact
                      minSlots={8}
                    />
                  </div>
                </div>
                <StreamQuote model={model} helpers={helpers} settings={settings} />
              </div>
              <div className="ex-tape">
                <div className="ex-tape-track">
                  <TapeItems model={model} helpers={helpers} mem={mem} />
                  <TapeItems model={model} helpers={helpers} mem={mem} />
                </div>
                <div className="ex-tape-fade" />
              </div>
            </motion.div>
          ) : (
            <motion.div key="between" {...slide} className="ex-lb-box">
              <div className="ex-lb-between">
                <span className="big">Next lot loading</span>
                <span>
                  MARKET <b style={{ color: "#f5a524" }}>PAUSED</b>
                </span>
                {model.notice ? (
                  <span className="nt">{model.notice}</span>
                ) : mem.lastFill.current ? (
                  <span>
                    LAST FILL <b>{mem.lastFill.current.ticker}</b> <b>{helpers.formatPts(mem.lastFill.current.amount)}</b> PTS &middot;{" "}
                    <span style={{ color: mem.lastFill.current.colour }}>{mem.lastFill.current.team}</span>
                  </span>
                ) : null}
              </div>
              <div className="ex-tape">
                <div className="ex-tape-track">
                  <TapeItems model={model} helpers={helpers} mem={mem} />
                  <TapeItems model={model} helpers={helpers} mem={mem} />
                </div>
                <div className="ex-tape-fade" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" width={1920} height={1080} style={{ width: 1920, height: 1080 }} />
    </Stage>
  );
};

const StreamFill = ({ m, helpers, settings }: { m: Moment; helpers: StageHelpers; settings: StageSettings }) => {
  const mo = settings.motionOn;
  const sold = m.kind === "sold";
  const team = sold ? m.team : null;
  const colour = sold ? readable(helpers.teamColour(team)) : "#3a454d";
  const base = m.player.basePrice ?? 0;
  const amount = sold ? m.amount : base;
  const record = sold && m.record;
  const shake = sold && settings.screenShake && mo;
  return (
    <motion.div animate={shake ? { x: [0, -9, 7, -4, 2, 0] } : undefined} transition={{ duration: 0.45, delay: 0.5 }}>
      {record && (
        <motion.div className="ex-lb-tab" initial={mo ? { y: 30, opacity: 0 } : false} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7, duration: 0.4, ease: EASE }}>
          &#9650; ALL-TIME HIGH <span style={{ fontSize: 15, opacity: 0.75, letterSpacing: "0.2em" }}>NEW RECORD SALE</span>
        </motion.div>
      )}
      <div className={`ex-lb-box ${sold ? "" : "is-unsold"}`}>
        <div className="ex-lb-fill">
          <motion.div
            className="ex-lb-word"
            style={{ background: sold ? colour : "#1f272e", color: sold ? (lum(colour) > 0.35 ? "#04090c" : "#ffffff") : "#aab6be" }}
            initial={mo ? { scaleX: 0 } : false}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <motion.span className="s" initial={mo ? { opacity: 0 } : false} animate={{ opacity: 0.8 }} transition={{ delay: 0.3 }}>
              {sold ? "ORDER FILLED" : "ORDER EXPIRED"}
            </motion.span>
            <motion.span className="w" initial={mo ? { scale: 1.6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: "spring", damping: 14, stiffness: 260 }} style={{ transformOrigin: "left center", fontSize: sold ? undefined : 62 }}>
              {sold ? "Sold" : "No fill"}
            </motion.span>
          </motion.div>
          <div className="ex-lb-id">
            <div className={`ex-lb-name ${m.player.name.length > 18 ? "is-long" : ""}`}>{m.player.name}</div>
            {sold ? (
              <div className="ex-lb-buyer" style={{ color: colour }}>
                <span style={{ color: "#8494a0", font: "700 15px var(--mono)", letterSpacing: "0.16em" }}>BUYER</span>
                {team && <img src={helpers.teamLogo(team)} alt="" />}
                <span>{team?.name}</span>
              </div>
            ) : (
              <div className="ex-lb-meta">
                UNSOLD &middot; NO BUYER THIS ROUND &middot; {tickerOf(m.player.name)}
              </div>
            )}
          </div>
          <div className="ex-lb-fq">
            <span className="ex-tk-fill" style={sold ? undefined : { color: "#8a969e", fontSize: 64 }}>
              {helpers.formatPts(amount)}
              <small> PTS</small>
            </span>
            <span className="st">
              {sold ? (
                <>
                  FILL &middot; <span className="up">&#9650; {pctText(amount, base) ?? "+0.0%"}</span> VS BASE {helpers.formatPts(base)}
                </>
              ) : (
                <>BASE PRICE &middot; NO BIDS</>
              )}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
