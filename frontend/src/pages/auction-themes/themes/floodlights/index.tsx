import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, type Variants } from "framer-motion";
import type { Team } from "@/types/auction";
import type { Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { DotMatrix } from "./led";
import "./floodlights.css";

/**
 * FLOODLIGHTS — a night match under the lights.
 *
 * Near-black stadium sky, four cold-white floodlight pylons whose beams fan
 * down through a little haze, and a giant LED scoreboard as the main surface.
 * Prices and results are drawn as real dot-matrix LEDs (./led.tsx), the
 * perimeter advertising boards run the bids as a ticker, and team colours
 * light the boards.
 *
 *   reveal   the scoreboard powers on panel by panel, a scan line sweeps it
 *   bid      the LED price re-draws with a flicker, the board flashes in the
 *            leader's colour, the leader band wipes on
 *   SOLD     every floodlight flares, SOLD lights up in giant LEDs
 *   record   stadium light show: tinted beams sweep across the sky
 */

const ICE = "#7dd3fc";
const AMBER = "#fbbf24";

type TC = (t: { name?: string; _id?: string } | null) => string;
interface Ctx {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  tc: TC;
}
type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ── Small utilities ───────────────────────────────────────────────────── */

const rgbArr = (hex: string) => rgb(hex).split(",").map((n) => Number(n.trim()));
const lum = (hex: string) => {
  const [r, g, b] = rgbArr(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const mixWhite = (hex: string, t: number) => {
  const [r, g, b] = rgbArr(hex);
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};
/** A team colour bright enough to read as lit LEDs on black. */
const lit = (hex: string) => mixWhite(hex, lum(hex) < 0.35 ? 0.5 : 0.18);
/** Text colour on a team-coloured band. */
const ink = (hex: string) => (lum(hex) > 0.62 ? "#04070c" : "#ffffff");
const cls = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const teamKey = (t: Team) => String(t._id ?? t.id ?? t.name);

const useFonts = () => {
  useGoogleFonts(["Saira+Condensed:wght@500;600;700;800;900"]);
  useGoogleFonts(["Doto:wght@700;900"]);
};

const useTc = (helpers: StageHelpers, settings: StageSettings): TC =>
  useCallback((t) => (settings.teamColours ? helpers.teamColour(t) : ICE), [helpers, settings.teamColours]);

const useViewport = () => {
  const read = () => ({ w: typeof window === "undefined" ? 1920 : window.innerWidth, h: typeof window === "undefined" ? 1080 : window.innerHeight });
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
};

/** A pixel-stable 1920×1080 frame, scaled to fit (contain) or fill (cover). */
const Frame1080 = ({ children, mode = "contain", anchor = "center" }: { children: ReactNode; mode?: "contain" | "cover"; anchor?: "center" | "top" }) => {
  const { w, h } = useViewport();
  const s = mode === "contain" ? Math.min(w / 1920, h / 1080) : Math.max(w / 1920, h / 1080);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: anchor === "top" ? 0 : "50%",
        width: 1920,
        height: 1080,
        overflow: "hidden",
        transformOrigin: anchor === "top" ? "50% 0" : "50% 50%",
        transform: anchor === "top" ? `translateX(-50%) scale(${s})` : `translate(-50%, -50%) scale(${s})`,
      }}
    >
      {children}
    </div>
  );
};

/* ── Choreography ──────────────────────────────────────────────────────── */

const screenV: Variants = {
  off: {},
  on: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
  out: { opacity: 0, transition: { duration: 0.18 } },
};
/** A panel "powering on": blank, strike, brown-out, steady. */
const panelV: Variants = {
  off: { opacity: 0 },
  on: { opacity: [0, 1, 0.22, 1], transition: { duration: 0.5, times: [0, 0.22, 0.48, 1] } },
};

const Panel = ({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) => (
  <motion.div variants={panelV} className={cls("fl-panel", className)} style={style}>
    {children}
  </motion.div>
);

const Scan = ({ on }: { on: boolean }) =>
  on ? (
    <motion.div
      className="fl-scan"
      initial={{ y: "-100%", opacity: 0 }}
      animate={{ y: "600%", opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.05, ease: [0.4, 0, 0.6, 1] }}
    />
  ) : null;

const Flash = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings, tc } = ctx;
  if (!model.pulse || !settings.motionOn) return null;
  const up = model.pulse.direction === "up";
  return (
    <motion.div
      key={model.pulse.key}
      className="fl-flash"
      style={{ background: up ? `radial-gradient(ellipse 80% 90% at 55% 70%, ${tc(model.leadingTeam)}, transparent 75%)` : "rgba(100,116,139,0.6)" }}
      initial={{ opacity: up ? 0.55 : 0.35 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    />
  );
};

/* ── Sky: pylons, beams, haze, stands ──────────────────────────────────── */

const PYLONS = [
  { x: 92, y: 120, rot: -34, tilt: -12, s: 1, d: 0 },
  { x: 330, y: 44, rot: -18, tilt: -6, s: 0.78, d: 2.6 },
  { x: 1590, y: 44, rot: 18, tilt: 6, s: 0.78, d: 1.3 },
  { x: 1828, y: 120, rot: 34, tilt: 12, s: 1, d: 3.9 },
];

const mastPath = (x: number, y: number, s: number) => {
  const top = y + 52 * s;
  const at = (yy: number, side: -1 | 1) => {
    const t = (yy - top) / (1080 - top);
    return x + side * (14 * s + t * 26);
  };
  let d = `M${at(top, -1)} ${top}L${at(1080, -1)} 1080M${at(top, 1)} ${top}L${at(1080, 1)} 1080`;
  let side: -1 | 1 = -1;
  for (let yy = top; yy < 1080; yy += 44) {
    const ny = Math.min(1080, yy + 44);
    d += `M${at(yy, side)} ${yy}L${at(ny, side === -1 ? 1 : -1)} ${ny}`;
    side = side === -1 ? 1 : -1;
  }
  return d;
};

const Sky = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings, tc } = ctx;
  const m = model.moment;
  return (
    <div className="fl-sky">
      <div className="fl-stars" />
      <div className="fl-haze" />
      {/* ambient beams */}
      {PYLONS.map((p, i) => (
        <div
          key={`b${i}`}
          className="fl-beam fl-beam--amb"
          style={{ left: p.x, top: p.y, "--rot": `${p.rot}deg`, animationDelay: `-${p.d}s`, opacity: 0.85 } as Vars}
        />
      ))}
      <svg className="absolute inset-0" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden>
        <defs>
          <linearGradient id="fl-stand-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a1220" />
            <stop offset="0.35" stopColor="#050912" />
            <stop offset="1" stopColor="#02040a" />
          </linearGradient>
          <pattern id="fl-crowd" width="7" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(200,225,255,0.07)" />
            <circle cx="5.5" cy="5" r="0.9" fill="rgba(200,225,255,0.045)" />
          </pattern>
        </defs>
        {PYLONS.map((p, i) => (
          <path key={`m${i}`} d={mastPath(p.x, p.y, p.s)} stroke="#151d2c" strokeWidth={3 * p.s} fill="none" />
        ))}
        <path d="M0 600 L300 690 Q960 748 1620 690 L1920 600 L1920 1080 L0 1080Z" fill="url(#fl-stand-g)" />
        <path d="M0 600 L300 690 Q960 748 1620 690 L1920 600 L1920 1080 L0 1080Z" fill="url(#fl-crowd)" />
        <path d="M0 600 L300 690 Q960 748 1620 690 L1920 600" stroke="rgba(125,211,252,0.32)" strokeWidth="2" fill="none" />
        <path d="M0 760 L330 826 Q960 866 1590 826 L1920 760" stroke="rgba(125,211,252,0.1)" strokeWidth="2" fill="none" />
      </svg>
      <div className="fl-grass" />
      {PYLONS.map((p, i) => (
        <div key={`h${i}`}>
          <div className="fl-halo" style={{ left: p.x, top: p.y, transform: `scale(${p.s})` }} />
          <div className="fl-head" style={{ left: p.x, top: p.y, transform: `rotate(${p.tilt}deg) scale(${p.s})` }} />
        </div>
      ))}
      <AnimatePresence>
        {m && m.kind === "sold" && (
          <motion.div
            key={`f${m.key}`}
            className="absolute inset-0"
            initial={{ opacity: settings.motionOn ? 0 : 0.75 }}
            animate={settings.motionOn ? { opacity: [0, 1, 0.45, 1, 0.75] } : { opacity: 0.75 }}
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            transition={{ duration: 1.3, times: [0, 0.08, 0.16, 0.26, 1] }}
          >
            <div className="fl-wash" />
            {PYLONS.map((p, i) => (
              <div
                key={`fb${i}`}
                className={cls("fl-beam fl-beam--flare", m.record && "fl-beam--sweep", i % 2 === 1 && "fl-beam--rev")}
                style={{ left: p.x, top: p.y, "--rot": `${p.rot}deg` } as Vars}
              />
            ))}
            {m.record &&
              PYLONS.map((p, i) => (
                <div
                  key={`tb${i}`}
                  className={cls("fl-beam fl-beam--tint fl-beam--sweep", i % 2 === 0 && "fl-beam--rev")}
                  style={{ left: p.x, top: p.y, "--rot": `${p.rot * 0.4}deg`, "--tint": i % 2 ? lit(tc(m.team)) : AMBER, animationDelay: `-${i * 0.7}s` } as Vars}
                />
              ))}
            {PYLONS.map((p, i) => (
              <div key={`fh${i}`} className="fl-halo fl-halo--flare" style={{ left: p.x, top: p.y, transform: `scale(${p.s})` }} />
            ))}
          </motion.div>
        )}
        {m && m.kind === "unsold" && (
          <motion.div key={`d${m.key}`} className="fl-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} />
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── Scoreboard pieces ─────────────────────────────────────────────────── */

const Countdown = ({ ctx, height = "2.4em" }: { ctx: Ctx; height?: string }) => {
  const c = ctx.model.countdown;
  if (!c) return null;
  const s = Math.max(0, c.secondsLeft);
  const colour = s <= 5 ? "#f87171" : s <= 10 ? AMBER : ICE;
  return (
    <div className="flex items-center gap-[0.7em]">
      <span className="fl-label" style={{ color: "rgba(186,230,253,0.6)" }}>
        Clock
      </span>
      <DotMatrix text={`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`} color={colour} dense={false} style={{ height }} />
    </div>
  );
};

const TopBar = ({ ctx, mode }: { ctx: Ctx; mode: "lot" | "between" | "result" }) => {
  const { model } = ctx;
  return (
    <>
      <div className="fl-live">
        <i />
        <span className="fl-label">{mode === "result" ? "Result" : "Live"}</span>
      </div>
      <div className="fl-top-title">{model.tournamentName}</div>
      {model.lot > 0 && <span className="fl-chip">Lot {String(model.lot).padStart(2, "0")}</span>}
      {model.category && model.category !== "All" && <span className="fl-chip">{model.category}</span>}
      {model.viewerCount !== null && <span className="fl-label fl-tnum" style={{ color: "rgba(186,230,253,0.6)" }}>{model.viewerCount} watching</span>}
      {mode === "lot" && <Countdown ctx={ctx} />}
    </>
  );
};

const PriceDots = ({ ctx, height }: { ctx: Ctx; height: string }) => {
  const { model, helpers, settings, tc } = ctx;
  const price = model.currentBid > 0 ? model.currentBid : model.openingBid;
  const txt = helpers.formatPts(price);
  const glow = model.leadingTeam ? lit(tc(model.leadingTeam)) : ICE;
  return (
    <motion.div
      key={`${txt}|${model.pulse?.key ?? 0}`}
      className="min-w-0"
      style={{ transformOrigin: "0% 50%", maxWidth: "100%" }}
      initial={settings.motionOn ? { opacity: 0, scaleY: 0.12 } : false}
      animate={{ opacity: [0, 1, 0.5, 1], scaleY: 1 }}
      transition={{ duration: 0.32, times: [0, 0.3, 0.55, 1], scaleY: { duration: 0.16, ease: "easeOut" } }}
    >
      <DotMatrix text={txt} color="#f3fbff" glow={glow} style={{ width: "auto", maxWidth: "100%", height }} />
    </motion.div>
  );
};

const LeaderBand = ({ ctx, height }: { ctx: Ctx; height?: string }) => {
  const { model, settings, tc, helpers } = ctx;
  const t = model.leadingTeam;
  const c = t ? tc(t) : ICE;
  return (
    <div className="fl-leader" style={height ? { height } : undefined}>
      <AnimatePresence initial={false}>
        {t ? (
          <motion.div key={teamKey(t)} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <motion.div
              className="fl-leader-fill"
              style={{ background: `linear-gradient(90deg, ${c}, ${c} 70%, rgba(${rgb(c)},0.75))` }}
              initial={settings.motionOn ? { scaleX: 0 } : false}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
            />
            <motion.div
              className="fl-leader-body"
              style={{ color: ink(c) }}
              initial={settings.motionOn ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, delay: 0.14 }}
            >
              <img src={helpers.teamLogo(t)} alt="" className="fl-leader-logo" />
              <div className="fl-leader-name">{t.name}</div>
              <div className="fl-leader-tag">Leading</div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div key="none" className="fl-leader-body" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="fl-await">
              Awaiting first bid
              <span className="fl-dots">
                <i />
                <i />
                <i />
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Feed = ({ ctx, rows = 7 }: { ctx: Ctx; rows?: number }) => {
  const { model, helpers, settings, tc } = ctx;
  if (!settings.bidFeed) {
    const next = model.currentBid > 0 ? model.currentBid + model.bidIncrement : model.openingBid;
    return (
      <>
        <div className="fl-label">Next bid</div>
        <div className="flex flex-1 flex-col justify-center gap-[1.2em]">
          <DotMatrix text={helpers.formatPts(next)} color={ICE} style={{ width: "100%", height: "5em" }} />
          <div className="fl-label" style={{ color: "rgba(186,230,253,0.6)" }}>
            Raise +{helpers.formatPts(model.bidIncrement)} Pts
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="fl-label">Bid log</span>
        <span className="fl-label fl-tnum" style={{ color: "rgba(186,230,253,0.5)" }}>
          {model.feed.length} {model.feed.length === 1 ? "bid" : "bids"}
        </span>
      </div>
      {model.feed.length === 0 ? (
        <div className="fl-empty">No bids yet</div>
      ) : (
        <ul>
          <AnimatePresence initial={false}>
            {model.feed.slice(0, rows).map((b, i) => {
              const c = tc({ name: b.teamName, _id: b.teamId });
              return (
                <motion.li
                  key={b.key}
                  className={i === 0 ? "is-top" : undefined}
                  initial={settings.motionOn ? { opacity: 0, x: -14 } : false}
                  animate={{ opacity: i === 0 ? 1 : Math.max(0.42, 0.9 - i * 0.08), x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  <span className="pip" style={{ background: c, boxShadow: `0 0 8px ${c}` }} />
                  <span className="tm" style={{ color: i === 0 ? lit(c) : undefined }}>
                    {b.teamName}
                  </span>
                  <span className="amt fl-led">{helpers.formatPts(b.amount)}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
};

const statCells = (ctx: Ctx) => {
  const { model, helpers } = ctx;
  const p = model.player;
  const ch = model.cricHeroes;
  const cells: { l: string; v: string }[] = [
    { l: "Base price", v: `${helpers.formatPts(model.openingBid)}` },
    { l: "Next raise", v: `+${helpers.formatPts(model.bidIncrement)}` },
  ];
  if (ch) {
    if (ch.matches !== null) cells.push({ l: "Matches", v: String(ch.matches) });
    if (ch.runs !== null) cells.push({ l: "Runs", v: helpers.formatPts(ch.runs) });
    if (ch.wickets !== null) cells.push({ l: "Wickets", v: String(ch.wickets) });
    if (ch.strikeRate !== null) cells.push({ l: "Strike rate", v: ch.strikeRate.toFixed(1) });
    if (ch.highestScore) cells.push({ l: "Best", v: ch.highestScore });
  } else {
    if (p?.age) cells.push({ l: "Age", v: String(p.age) });
    cells.push({ l: "Bids", v: String(model.feed.length) });
    cells.push({ l: "Teams", v: String(model.teams.length) });
  }
  return cells.slice(0, 7);
};

/* ── Scoreboard screens ────────────────────────────────────────────────── */

const LotScreen = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player!;
  const chips = [p.skill, p.playerCategory && p.playerCategory !== model.category ? `Cat ${p.playerCategory}` : null].filter(Boolean) as string[];
  return (
    <motion.div className="fl-lot relative" variants={screenV} initial={settings.motionOn ? "off" : false} animate="on" exit="out">
      <Panel className="fl-a-top fl-top">
        <TopBar ctx={ctx} mode="lot" />
      </Panel>
      <Panel className="fl-a-photo fl-photo">
        <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="fl-initials" />
        <div className="fl-photo-tint" />
        <div className="fl-photo-tag">
          {model.serial !== null ? <span className="fl-chip fl-chip--solid">No. {model.serial}</span> : <span />}
          {p.age ? <span className="fl-label" style={{ color: "#e0f2fe" }}>Age {p.age}</span> : null}
        </div>
      </Panel>
      <Panel className="fl-a-id fl-id">
        {chips.length > 0 && (
          <div className="fl-chips">
            {chips.map((c) => (
              <span key={c} className="fl-chip">
                {c}
              </span>
            ))}
          </div>
        )}
        <div className="fl-name" style={{ "--nlen": Math.max(8, p.name.length) } as Vars}>
          {p.name}
        </div>
      </Panel>
      <Panel className="fl-a-price fl-price">
        <div className="flex items-baseline justify-between gap-[1em]">
          <span className="fl-label">{model.currentBid > 0 ? "Current bid" : "Opening at"}</span>
          {model.currentBid > 0 && (
            <span className="fl-label fl-tnum" style={{ color: "rgba(186,230,253,0.55)" }}>
              Next +{helpers.formatPts(model.bidIncrement)}
            </span>
          )}
        </div>
        <div className="fl-price-row">
          <PriceDots ctx={ctx} height="10.6em" />
          <span className="fl-pts">Pts</span>
        </div>
        <LeaderBand ctx={ctx} />
      </Panel>
      <Panel className="fl-a-feed fl-feed">
        <Feed ctx={ctx} />
      </Panel>
      <motion.div className="fl-a-stats fl-stats" variants={panelV}>
        {statCells(ctx).map((c) => (
          <div key={c.l} className="fl-panel fl-stat">
            <b>{c.v}</b>
            <span>{c.l}</span>
          </div>
        ))}
      </motion.div>
      <Flash ctx={ctx} />
      <Scan on={settings.motionOn} />
    </motion.div>
  );
};

const BetweenScreen = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings, tc } = ctx;
  return (
    <motion.div className="fl-scr relative" variants={screenV} initial={settings.motionOn ? "off" : false} animate="on" exit="out">
      <Panel className="fl-top">
        <TopBar ctx={ctx} mode="between" />
      </Panel>
      <div className="fl-between-body">
        <Panel className="fl-next">
          <span className="fl-label">Stand by</span>
          <div className="flex flex-col gap-[1.2em]">
            <DotMatrix text="NEXT" color="#f3fbff" glow={ICE} style={{ height: "8.4em", width: "100%" }} />
            <DotMatrix text="PLAYER" color="#f3fbff" glow={ICE} style={{ height: "8.4em", width: "100%" }} />
          </div>
          {model.notice ? (
            <div className="fl-notice">{model.notice}</div>
          ) : (
            <div className="fl-await">
              Coming up on the block
              <span className="fl-dots">
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
        </Panel>
        <Panel className="fl-table">
          <div className="row head">
            <span />
            <span className="fl-label">Purse table</span>
            <span className="h">Pts left</span>
            <span className="h">Slots</span>
          </div>
          {model.teams.slice(0, 10).map((t) => {
            const c = tc(t);
            const st = helpers.teamStatus(t);
            return (
              <div key={teamKey(t)} className="row">
                <span className="pip h-[2.2em] w-[0.55em] rounded-[1px]" style={{ background: c, boxShadow: `0 0 8px ${c}` }} />
                <span className="tm">{t.name}</span>
                <span className="v fl-led">{helpers.formatPts(t.remainingBudget ?? 0)}</span>
                <span className="v fl-led">{st.slotsLeft}</span>
              </div>
            );
          })}
        </Panel>
      </div>
      <Scan on={settings.motionOn} />
    </motion.div>
  );
};

const MomentScreen = ({ ctx, m }: { ctx: Ctx; m: Moment }) => {
  const { model, helpers, settings, tc } = ctx;
  const sold = m.kind === "sold";
  const c = sold ? tc(m.team) : "#94a3b8";
  const record = sold && m.record;
  const p = m.player;
  return (
    <motion.div className="fl-scr relative" variants={screenV} initial={settings.motionOn ? "off" : false} animate="on" exit="out">
      {record ? (
        <Panel className="fl-record">
          <DotMatrix text="NEW RECORD" color={AMBER} dense={false} style={{ height: "2.6em" }} />
          <span className="fl-label" style={{ color: "#fde68a" }}>
            Highest price of the auction
          </span>
          <span className="flex-1" />
          <span className="fl-label" style={{ color: "#fde68a" }}>
            {model.tournamentName}
          </span>
        </Panel>
      ) : (
        <Panel className="fl-top">
          <TopBar ctx={ctx} mode="result" />
        </Panel>
      )}
      <div className="fl-moment-body">
        <Panel className="fl-photo fl-moment-photo">
          <div className="h-full w-full" style={sold ? undefined : { filter: "grayscale(1) brightness(0.7)" }}>
            <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="fl-initials" />
          </div>
          <div className="fl-photo-tint" />
          {sold && <div className="absolute inset-x-0 bottom-0 z-[3] h-[0.6em]" style={{ background: c, boxShadow: `0 0 1.4em ${c}` }} />}
        </Panel>
        <Panel className="fl-moment-main">
          <motion.div
            initial={settings.motionOn ? (sold ? { opacity: 0, scale: 1.45 } : { opacity: 0 }) : false}
            animate={sold ? { opacity: [0, 1, 0.3, 1], scale: 1 } : { opacity: 1 }}
            transition={sold ? { delay: 0.3, duration: 0.5, times: [0, 0.3, 0.5, 1], scale: { delay: 0.3, type: "spring", stiffness: 260, damping: 18 } } : { delay: 0.3, duration: 0.8 }}
            style={{ transformOrigin: "0% 50%" }}
          >
            <DotMatrix
              text={sold ? "SOLD" : "UNSOLD"}
              color={sold ? lit(c) : "#8b9bb0"}
              glow={sold ? c : null}
              off={sold ? `rgba(${rgb(c)},0.09)` : "rgba(148,163,184,0.07)"}
              style={{ height: sold ? "17em" : "12em", width: "100%" }}
            />
          </motion.div>
          <div className="fl-name" style={{ fontSize: `clamp(3.6em, calc(100em / ${Math.max(10, p.name.length)}), 6.4em)`, color: sold ? "#fff" : "#cbd5e1" }}>
            {p.name}
          </div>
          {sold ? (
            <div className="fl-sold-row">
              <motion.div
                className="fl-teamband"
                style={{ background: `linear-gradient(90deg, ${c}, rgba(${rgb(c)},0.78))`, color: ink(c), transformOrigin: "0 50%" }}
                initial={settings.motionOn ? { scaleX: 0 } : false}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.55, duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {m.team && <img src={helpers.teamLogo(m.team)} alt="" className="fl-leader-logo" style={{ width: "4.6em", height: "4.6em" }} />}
                <div className="min-w-0 flex-1">
                  <div className="fl-leader-tag" style={{ fontSize: "1.3em" }}>
                    Sold to
                  </div>
                  <div className="fl-leader-name">{m.team?.name ?? "—"}</div>
                </div>
              </motion.div>
              <div className="fl-amount">
                <DotMatrix text={helpers.formatPts(m.amount)} color={record ? "#fff7db" : "#f3fbff"} glow={record ? AMBER : lit(c)} style={{ height: "7.4em" }} />
                <span className="fl-pts" style={{ padding: 0 }}>
                  Pts
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-[1em]">
              <div className="fl-await" style={{ color: "#94a3b8" }}>
                No bids. Not sold this round.
              </div>
              <div className="fl-label" style={{ color: "#94a3b8" }}>
                Base price {helpers.formatPts(p.basePrice ?? 0)} Pts
              </div>
            </div>
          )}
        </Panel>
      </div>
      <Scan on={settings.motionOn && sold} />
    </motion.div>
  );
};

/** The scoreboard: steel housing + LED screen. Size it with `--u` on an ancestor (1000u wide). */
const Board = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings } = ctx;
  const m = model.moment;
  const controls = useAnimationControls();
  useEffect(() => {
    if (m && m.kind === "sold" && settings.screenShake && settings.motionOn) {
      controls.start({ x: [0, -14, 11, -7, 4, 0], y: [0, 4, -3, 2, 0, 0], transition: { duration: 0.5, delay: 0.36 } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return (
    <motion.div className="fl-board" animate={controls}>
      <div className="fl-frame">
        <div className="fl-screen fl-mesh">
          <AnimatePresence mode="wait">
            {m ? (
              <MomentScreen key={`m${m.key}`} ctx={ctx} m={m} />
            ) : model.player ? (
              <LotScreen key={`p${model.playerKey}`} ctx={ctx} />
            ) : (
              <BetweenScreen key="between" ctx={ctx} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

/* ── Perimeter boards ──────────────────────────────────────────────────── */

const tickerItems = (ctx: Ctx) => {
  const { model, helpers, tc } = ctx;
  const m = model.moment;
  const f = helpers.formatPts;
  if (m) {
    if (m.kind === "sold") {
      const c = lit(tc(m.team));
      return [
        { t: m.record ? "New record" : "Sold", c: m.record ? AMBER : c },
        { t: `${m.player.name} to ${m.team?.name ?? ""}`, c: "#f3fbff" },
        { t: `${f(m.amount)} Pts`, c },
      ];
    }
    return [
      { t: "Unsold", c: "#94a3b8" },
      { t: m.player.name, c: "#cbd5e1" },
      { t: model.tournamentName, c: ICE },
    ];
  }
  const p = model.player;
  if (p) {
    if (model.feed.length) {
      return [
        ...model.feed.slice(0, 8).map((b) => ({ t: `${b.teamName} ${f(b.amount)} Pts`, c: lit(tc({ name: b.teamName, _id: b.teamId })) })),
        { t: `${p.name}${p.skill ? ` · ${p.skill}` : ""}`, c: "#f3fbff" },
      ];
    }
    return [
      { t: `On the block: ${p.name}`, c: "#f3fbff" },
      { t: `Opening at ${f(model.openingBid)} Pts`, c: ICE },
      ...(p.skill ? [{ t: p.skill, c: ICE }] : []),
      { t: model.tournamentName, c: "#f3fbff" },
    ];
  }
  return [
    { t: model.tournamentName, c: "#f3fbff" },
    { t: "Live player auction", c: ICE },
    ...model.teams.map((t) => ({ t: `${t.name} ${f(t.remainingBudget ?? 0)} Pts left`, c: lit(tc(t)) })),
  ];
};

const Ticker = ({ ctx, height }: { ctx: Ctx; height: number }) => {
  const { model, helpers, settings, tc } = ctx;
  const items = tickerItems(ctx);
  const reps = Math.max(2, Math.ceil(10 / Math.max(1, items.length)));
  const seq = Array.from({ length: reps }).flatMap(() => items);
  const leader = model.leadingTeam;
  const m = model.moment;
  let fixed: { label: string; value: string; bg: string } | null = null;
  if (m && m.kind === "sold") fixed = { label: "Sold", value: `${helpers.formatPts(m.amount)} Pts`, bg: tc(m.team) };
  else if (model.player) fixed = { label: leader ? leader.name : "Opening", value: `${helpers.formatPts(model.currentBid > 0 ? model.currentBid : model.openingBid)} Pts`, bg: leader ? tc(leader) : "#0c1a2a" };
  return (
    <div className="fl-ticker fl-mesh" style={{ "--th": `${height}px`, "--dur": `${Math.max(30, seq.length * 4)}s` } as Vars}>
      {fixed && (
        <motion.div
          key={`${fixed.label}|${model.pulse?.key ?? 0}|${m?.key ?? 0}`}
          className="fl-ticker-fixed"
          style={{ background: fixed.bg, color: ink(fixed.bg) }}
          initial={settings.motionOn ? { opacity: 0.3 } : false}
          animate={{ opacity: [0.3, 1, 0.6, 1] }}
          transition={{ duration: 0.35 }}
        >
          <span style={{ maxWidth: height * 5, overflow: "hidden", textOverflow: "ellipsis", opacity: 0.85 }}>{fixed.label}</span>
          <span className="fl-tnum">{fixed.value}</span>
        </motion.div>
      )}
      <div className="fl-ticker-win">
        <div className="fl-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex" aria-hidden={k === 1}>
              {seq.map((it, i) => (
                <span key={i} className="fl-tick" style={{ color: it.c }}>
                  {it.t}
                  <i className="sep" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── Team panels ───────────────────────────────────────────────────────── */

const TeamPanel = ({ ctx, team, variant, host }: { ctx: Ctx; team: Team; variant: "row" | "card"; host?: RoomProps["host"] }) => {
  const { model, helpers, settings, tc } = ctx;
  const st = helpers.teamStatus(team);
  const c = tc(team);
  const warn = !st.leading && (st.squadFull || st.overPurse || st.overMaxBid);
  const isHost = !!host?.isHost;
  const status = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  const segs = 14;
  const on = Math.max(0, Math.min(segs, Math.round(st.purseShare * segs)));
  const style = { "--tc": c, "--tcr": rgb(c), "--tink": ink(c) } as Vars;
  const inner = (
    <>
      {st.leading && <div className="fl-team-glow" />}
      {st.leading && model.pulse && settings.motionOn && (
        <motion.div key={model.pulse.key} className="fl-team-glow" style={{ background: c }} initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      )}
      <div className="fl-team-strip" />
      {variant === "row" ? (
        <>
          <img src={helpers.teamLogo(team)} alt="" className="fl-team-logo relative" />
          <div className="relative min-w-0">
            <div className="fl-team-name">{team.name}</div>
            <div className="fl-team-sub mt-1">
              {st.slotsLeft} {st.slotsLeft === 1 ? "slot" : "slots"} left
            </div>
          </div>
          <div className="fl-team-right relative text-right">
            <div className="fl-team-purse fl-led">{helpers.formatPts(team.remainingBudget ?? 0)}</div>
            {isHost || st.leading ? (
              <span className={cls("fl-status mt-1 inline-block", st.leading && "is-lead", warn && "is-warn")}>{isHost ? status : "Leading"}</span>
            ) : (
              <div className="fl-team-sub mt-1">Pts left</div>
            )}
          </div>
          <div className="fl-segs relative">
            {Array.from({ length: segs }).map((_, i) => (
              <i key={i} className={i < on ? "on" : undefined} />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="relative flex min-w-0 items-center gap-2.5">
            <img src={helpers.teamLogo(team)} alt="" className="fl-team-logo" style={{ width: 30, height: 30 }} />
            <div className="fl-team-name" style={{ fontSize: 17 }}>
              {team.name}
            </div>
          </div>
          <div className="relative flex items-end justify-between gap-2">
            <div className="fl-team-purse fl-led" style={{ fontSize: 28 }}>
              {helpers.formatPts(team.remainingBudget ?? 0)}
            </div>
            {st.leading ? <span className="fl-status is-lead">Leading</span> : <span className="fl-team-sub">{st.slotsLeft} slots</span>}
          </div>
          <div className="fl-segs relative">
            {Array.from({ length: segs }).map((_, i) => (
              <i key={i} className={i < on ? "on" : undefined} />
            ))}
          </div>
        </>
      )}
    </>
  );
  const className = cls("fl-team", variant === "row" ? "fl-team--row" : "fl-team--card", st.leading && "is-lead", isHost && warn && "is-warn");
  if (isHost && host) {
    return (
      <button type="button" className={className} style={style} onClick={() => host.bid(String(team._id ?? team.id ?? ""))} aria-label={`Bid for ${team.name}: ${status}`}>
        {inner}
      </button>
    );
  }
  return (
    <div className={className} style={style}>
      {inner}
    </div>
  );
};

/* ── Confetti: twin cannons from the boundary ──────────────────────────── */

const Confetti = ({ ctx, fixed }: { ctx: Ctx; fixed?: boolean }) => {
  const { canvasRef, fire } = useConfetti();
  const { model, settings, tc } = ctx;
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const c = tc(m.team);
    const colors = [c, lit(c), "#ffffff", ICE, ...(m.record ? [AMBER, AMBER] : [])];
    const base = { colors, ticks: 260, scalar: 1.05, gravity: 0.9 };
    const timers = [
      setTimeout(() => {
        fire({ ...base, particleCount: m.record ? 110 : 70, angle: 58, spread: 52, startVelocity: 64, origin: { x: 0, y: 0.98 } });
        fire({ ...base, particleCount: m.record ? 110 : 70, angle: 122, spread: 52, startVelocity: 64, origin: { x: 1, y: 0.98 } });
      }, 420),
    ];
    if (m.record) timers.push(setTimeout(() => fire({ ...base, particleCount: 140, spread: 120, startVelocity: 46, origin: { x: 0.5, y: 0.3 } }), 1150));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return <canvas ref={canvasRef} className={cls("pointer-events-none inset-0 z-[60] h-full w-full", fixed ? "fixed" : "absolute")} />;
};

/* ── Room ──────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useFonts();
  const tc = useTc(helpers, settings);
  const ctx: Ctx = { model, helpers, settings, tc };
  return (
    <div
      className={cls("th-floodlights fl-room fixed inset-0 overflow-y-auto overflow-x-hidden", settings.motionOn && "fl-motion")}
      style={{ paddingBottom: host.dockHeight, "--dock": `${host.dockHeight}px` } as Vars}
    >
      <div className="fl-room-sky">
        <Frame1080 mode="cover" anchor="top">
          <Sky ctx={ctx} />
        </Frame1080>
      </div>
      <div className="fl-room-wrap">
        <main className="fl-room-main">
          <div className="fl-boardcol">
            <Board ctx={ctx} />
            <Ticker ctx={ctx} height={50} />
          </div>
        </main>
        <aside className="fl-side">
          <div className="fl-side-head">
            <span className="fl-label" style={{ fontSize: 14 }}>
              Teams · purse left
            </span>
            <span className="fl-label" style={{ fontSize: 12, color: "rgba(186,230,253,0.55)" }}>
              {host.isHost ? "Tap a team to bid" : `${model.teams.length} teams`}
            </span>
          </div>
          <div className="fl-side-list">
            {model.teams.map((t) => (
              <TeamPanel key={teamKey(t)} ctx={ctx} team={t} variant="row" host={host} />
            ))}
          </div>
        </aside>
      </div>
      <Confetti ctx={ctx} fixed />
    </div>
  );
};

/* ── Fullscreen (1920×1080) ────────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useFonts();
  const tc = useTc(helpers, settings);
  const ctx: Ctx = { model, helpers, settings, tc };
  const teams = model.teams.slice(0, 10);
  return (
    <div className={cls("th-floodlights fl-full fixed inset-0 overflow-hidden", settings.motionOn && "fl-motion")} style={{ background: "#000" }}>
      <Frame1080>
        <Sky ctx={ctx} />
        <div className="absolute" style={{ left: 250, top: 98, "--u": "1.42px" } as Vars}>
          <Board ctx={ctx} />
        </div>
        <div className="absolute grid" style={{ left: 96, right: 96, top: 824, height: 112, gap: 12, gridTemplateColumns: `repeat(${Math.max(1, teams.length)}, minmax(0, 1fr))` }}>
          {teams.map((t) => (
            <TeamPanel key={teamKey(t)} ctx={ctx} team={t} variant="card" />
          ))}
        </div>
        <div className="absolute inset-x-0" style={{ top: 954 }}>
          <Ticker ctx={ctx} height={66} />
        </div>
        <Confetti ctx={ctx} />
      </Frame1080>
    </div>
  );
};

/* ── Stream (1920×1080, transparent) ───────────────────────────────────── */

const BUG_BOTTOM = 46 + 26;

const bugV: Variants = {
  off: { opacity: 0, x: -50 },
  on: { opacity: 1, x: 0, transition: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1], staggerChildren: 0.08, delayChildren: 0.14 } },
  out: { opacity: 0, x: -50, transition: { duration: 0.22 } },
};

const LotBug = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player!;
  const meta = [model.lot > 0 ? `Lot ${String(model.lot).padStart(2, "0")}` : null, p.skill, p.playerCategory ? `Cat ${p.playerCategory}` : null].filter(Boolean) as string[];
  return (
    <motion.div
      className="fl-bug"
      style={{ left: 48, bottom: BUG_BOTTOM, width: 1240, height: 184, gridTemplateColumns: "184px minmax(0,1fr) 400px", fontSize: 10 }}
      variants={bugV}
      initial={settings.motionOn ? "off" : false}
      animate="on"
      exit="out"
    >
      <motion.div variants={panelV} className="fl-bug-screen fl-photo">
        <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="fl-initials" />
        <div className="fl-photo-tint" />
      </motion.div>
      <motion.div variants={panelV} className="fl-bug-screen fl-mesh flex min-w-0 flex-col justify-between" style={{ padding: "16px 22px 16px", borderLeft: "1px solid rgba(125,211,252,0.14)" }}>
        <div className="flex items-center gap-2" style={{ fontSize: 10 }}>
          {meta.map((x) => (
            <span key={x} className="fl-chip">
              {x}
            </span>
          ))}
        </div>
        <div className="fl-name" style={{ fontSize: `clamp(34px, calc(980px / ${Math.max(12, p.name.length)}), 58px)`, WebkitLineClamp: 1, whiteSpace: "nowrap", textOverflow: "ellipsis", display: "block" }}>
          {p.name}
        </div>
        <LeaderBand ctx={ctx} height="44px" />
      </motion.div>
      <motion.div variants={panelV} className="fl-bug-screen fl-mesh flex flex-col justify-between" style={{ padding: "16px 22px 18px", borderLeft: "1px solid rgba(125,211,252,0.14)" }}>
        <div className="flex items-center justify-between">
          <span className="fl-label" style={{ fontSize: 14 }}>
            {model.currentBid > 0 ? "Current bid" : "Opening at"}
          </span>
          <Countdown ctx={ctx} height="22px" />
        </div>
        <div className="flex items-end gap-3">
          <PriceDots ctx={ctx} height="84px" />
          <span className="fl-pts" style={{ fontSize: 22 }}>
            Pts
          </span>
        </div>
        <Flash ctx={ctx} />
      </motion.div>
    </motion.div>
  );
};

const ResultBug = ({ ctx, m }: { ctx: Ctx; m: Moment }) => {
  const { helpers, settings, tc } = ctx;
  const sold = m.kind === "sold";
  const c = sold ? tc(m.team) : "#94a3b8";
  const record = sold && m.record;
  const p = m.player;
  const shake = sold && settings.screenShake && settings.motionOn;
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      initial={false}
      animate={shake ? { x: [0, -12, 9, -5, 2, 0] } : { x: 0 }}
      transition={{ duration: 0.5, delay: 0.42 }}
      exit={{ opacity: 0, transition: { duration: 0.22 } }}
    >
    <motion.div
      className="fl-bug"
      style={{ left: 48, bottom: BUG_BOTTOM, width: 1320, height: 236, gridTemplateColumns: "200px 470px minmax(0,1fr)", fontSize: 10, boxShadow: sold ? `0 0 0 1px rgba(${rgb(c)},0.6), 0 0 0 4px rgba(3,5,9,0.9), 0 18px 50px rgba(0,0,0,0.55), 0 0 36px rgba(${rgb(c)},0.28)` : undefined }}
      variants={bugV}
      initial={settings.motionOn ? "off" : false}
      animate="on"
      exit="out"
    >
      <motion.div variants={panelV} className="fl-bug-screen fl-photo">
        <div className="h-full w-full" style={sold ? undefined : { filter: "grayscale(1) brightness(0.7)" }}>
          <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="fl-initials" />
        </div>
        <div className="fl-photo-tint" />
        {sold && <div className="absolute inset-x-0 bottom-0 z-[3] h-[6px]" style={{ background: c }} />}
      </motion.div>
      <motion.div variants={panelV} className="fl-bug-screen fl-mesh flex flex-col justify-center gap-3" style={{ padding: "18px 26px", borderLeft: "1px solid rgba(125,211,252,0.14)" }}>
        {record ? (
          <DotMatrix text="NEW RECORD" color={AMBER} dense={false} style={{ height: 22 }} />
        ) : (
          <span className="fl-label" style={{ fontSize: 14 }}>
            Lot result
          </span>
        )}
        <motion.div
          initial={settings.motionOn ? (sold ? { opacity: 0, scale: 1.4 } : { opacity: 0 }) : false}
          animate={sold ? { opacity: [0, 1, 0.3, 1], scale: 1 } : { opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5, times: [0, 0.3, 0.5, 1], scale: { delay: 0.3, type: "spring", stiffness: 260, damping: 18 } }}
          style={{ transformOrigin: "0% 50%" }}
        >
          <DotMatrix text={sold ? "SOLD" : "UNSOLD"} color={sold ? lit(c) : "#8b9bb0"} glow={sold ? c : null} off={sold ? `rgba(${rgb(c)},0.09)` : "rgba(148,163,184,0.07)"} style={{ height: sold ? 130 : 96, width: "100%" }} />
        </motion.div>
      </motion.div>
      <motion.div variants={panelV} className="fl-bug-screen fl-mesh flex min-w-0 flex-col justify-between" style={{ padding: "20px 24px", borderLeft: "1px solid rgba(125,211,252,0.14)" }}>
        <div className="fl-name" style={{ fontSize: `clamp(32px, calc(860px / ${Math.max(12, p.name.length)}), 54px)`, color: sold ? "#fff" : "#cbd5e1" }}>
          {p.name}
        </div>
        {sold ? (
          <>
            <div className="fl-teamband" style={{ height: 54, flex: "none", fontSize: 10, background: `linear-gradient(90deg, ${c}, rgba(${rgb(c)},0.78))`, color: ink(c) }}>
              {m.team && <img src={helpers.teamLogo(m.team)} alt="" className="fl-leader-logo" style={{ width: 38, height: 38 }} />}
              <div className="fl-leader-name" style={{ fontSize: 28 }}>
                {m.team?.name}
              </div>
            </div>
            <div className="flex items-end gap-3">
              <DotMatrix text={helpers.formatPts(m.amount)} color="#f3fbff" glow={record ? AMBER : lit(c)} style={{ height: 52 }} />
              <span className="fl-pts" style={{ fontSize: 20, padding: 0 }}>
                Pts
              </span>
            </div>
          </>
        ) : (
          <div className="fl-await" style={{ fontSize: 22, color: "#94a3b8" }}>
            No bids. Not sold this round.
          </div>
        )}
      </motion.div>
    </motion.div>
    </motion.div>
  );
};

const BetweenBug = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings } = ctx;
  return (
    <motion.div
      className="fl-bug"
      style={{ left: 48, bottom: BUG_BOTTOM, width: 720, height: 120, gridTemplateColumns: "minmax(0,1fr)", fontSize: 10 }}
      variants={bugV}
      initial={settings.motionOn ? "off" : false}
      animate="on"
      exit="out"
    >
      <motion.div variants={panelV} className="fl-bug-screen fl-mesh flex items-center gap-6" style={{ padding: "0 26px" }}>
        <DotMatrix text="NEXT PLAYER" color="#f3fbff" glow={ICE} dense={false} style={{ height: 40 }} />
        <div className="min-w-0 flex-1">
          <div className="fl-label" style={{ fontSize: 13 }}>
            Stand by
          </div>
          <div className="mt-1 truncate" style={{ fontSize: 22, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: model.notice ? "#fde68a" : "#e0f2fe" }}>
            {model.notice ?? model.tournamentName}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

/** Corner floodlights that only appear for a result. */
const StreamFlare = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings, tc } = ctx;
  const m = model.moment;
  const heads = [
    { x: 70, y: 56, rot: -28, tilt: -12 },
    { x: 1850, y: 56, rot: 28, tilt: 12 },
  ];
  return (
    <AnimatePresence>
      {m && m.kind === "sold" && (
        <motion.div
          key={`sf${m.key}`}
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: settings.motionOn ? 0 : 0.7 }}
          animate={settings.motionOn ? { opacity: [0, 1, 0.4, 1, 0.7] } : { opacity: 0.7 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          transition={{ duration: 1.2, times: [0, 0.1, 0.18, 0.28, 1] }}
        >
          {heads.map((h, i) => (
            <div
              key={`b${i}`}
              className={cls("fl-beam fl-beam--flare", m.record && "fl-beam--sweep", i === 1 && "fl-beam--rev")}
              style={{ left: h.x, top: h.y, "--rot": `${h.rot}deg`, opacity: 0.32 } as Vars}
            />
          ))}
          {m.record &&
            heads.map((h, i) => (
              <div
                key={`t${i}`}
                className={cls("fl-beam fl-beam--tint fl-beam--sweep", i === 0 && "fl-beam--rev")}
                style={{ left: h.x, top: h.y, "--rot": `${h.rot * 0.5}deg`, "--tint": i ? lit(tc(m.team)) : AMBER, opacity: 0.3 } as Vars}
              />
            ))}
          {heads.map((h, i) => (
            <div key={`h${i}`}>
              <div className="fl-halo" style={{ left: h.x, top: h.y, transform: "scale(0.8)" }} />
              <div className="fl-head" style={{ left: h.x, top: h.y, transform: `rotate(${h.tilt}deg) scale(0.72)` }} />
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useFonts();
  const tc = useTc(helpers, settings);
  const ctx: Ctx = { model, helpers, settings, tc };
  const m = model.moment;
  return (
    <div className={cls("th-floodlights fl-stream fixed inset-0 overflow-hidden", settings.motionOn && "fl-motion")}>
      <Frame1080>
        <StreamFlare ctx={ctx} />
        {/* top-left bug */}
        <div className="fl-bug" style={{ left: 48, top: 40, height: 50, display: "flex", alignItems: "center", gap: 14, padding: "0 18px", fontSize: 10, maxWidth: 820 }}>
          <span className="fl-live">
            <i />
            <span className="fl-label" style={{ fontSize: 14 }}>
              Live auction
            </span>
          </span>
          <span className="truncate" style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            {model.tournamentName}
          </span>
          {model.viewerCount !== null && (
            <span className="fl-label fl-tnum" style={{ fontSize: 13, color: "rgba(186,230,253,0.6)" }}>
              {model.viewerCount} watching
            </span>
          )}
        </div>
        <AnimatePresence mode="wait">
          {m ? <ResultBug key={`r${m.key}`} ctx={ctx} m={m} /> : model.player ? <LotBug key={`p${model.playerKey}`} ctx={ctx} /> : <BetweenBug key="between" ctx={ctx} />}
        </AnimatePresence>
        <div className="absolute inset-x-0 bottom-0">
          <Ticker ctx={ctx} height={46} />
        </div>
        <Confetti ctx={ctx} />
      </Frame1080>
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
