import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, RollingNumber, initials, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import "./trailer.css";

/**
 * TRAILER — the auction cut as a movie trailer.
 *
 * Letterbox bars, a teal-and-orange grade, film grain, anamorphic flares, and
 * title cards: each player arrives behind an intertitle ("This season…"), the
 * price is the centred hero figure with a slow push-in, every bid is a cut
 * with a flash and a flare boom, SOLD is a full title card with the buying
 * team "now starring", a record gets its own epic card first, and UNSOLD is a
 * fade to black: "To be continued".
 */

/* ── Tokens ───────────────────────────────────────────────────────────── */

const AMBER = "#f59e0b";
const GOLD = "#ffd27a";
const INK = "#010405";
const DISPLAY = '"Bebas Neue", "Oswald", Impact, "Arial Narrow Bold", "Arial Narrow", sans-serif';
const TITLE = '"Cinzel", "Trajan Pro", "Times New Roman", Georgia, serif';
const BODY = '"Oswald", "Arial Narrow", "Roboto Condensed", ui-sans-serif, system-ui, sans-serif';
const FONTS = ["Bebas+Neue", "Cinzel:wght@400;600;700", "Oswald:wght@300;400;500;600"];
const EASE = [0.16, 1, 0.3, 1] as const;
/** When the intertitle cuts away and the name slams in (seconds). */
const CUT = 0.62;
/** How long the record card holds before the SOLD card plays. */
const RECORD_INTRO = 1.15;

const INTERTITLES = ["This season…", "One player…", "Every team is watching…", "And now…"];

const GRAIN_URL = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

/** A length that scales like a 1920×1080 reference frame. */
type U = (px: number) => string;
const stageU: U = (n) => `${n}px`;
/** Smallest a scaled length may get: a third for display type, never under 12px for small print. */
const floorPx = (n: number) => Math.max(Math.round(n * 0.36), Math.min(n, 12));
/** Viewport-relative, for full-window title cards in the Room. */
const roomU: U = (n) => `clamp(${floorPx(n)}px, min(${(n / 19.2).toFixed(3)}vw, ${(n / 10.8).toFixed(3)}vh), ${Math.round(n * 1.25)}px)`;
/** Relative to the Room's frame (a size container on desktop, the viewport on phones): reference 1920×860. */
const frameU: U = (n) => `clamp(${floorPx(n)}px, min(${(n / 19.2).toFixed(3)}cqw, ${(n / 8.6).toFixed(3)}cqh), ${Math.round(n * 1.25)}px)`;

const leaderColour = (model: StageModel, helpers: StageHelpers) => (model.leadingTeam ? helpers.teamColour(model.leadingTeam) : AMBER);

/** Mix a hex toward white (t = 0..1), for team colours used as text on black. */
const lift = (hex: string, t = 0.35) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => parseInt(v, 10));
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
};

const nameFit = (name: string, base = 11) => Math.max(0.5, Math.min(1, base / Math.max(1, (name || "").length)));

/** Tracked type needs a matching left pad so it looks centred. */
const tracked = (em: number): CSSProperties => ({ letterSpacing: `${em}em`, paddingLeft: `${em}em` });

const enter = (mo: boolean, delay: number, from: { x?: number; y?: number; scale?: number } = {}, duration = 0.45) =>
  mo
    ? { initial: { opacity: 0, ...from }, animate: { opacity: 1, x: 0, y: 0, scale: 1 }, transition: { delay, duration, ease: EASE } }
    : { initial: false as const, animate: { opacity: 1, x: 0, y: 0, scale: 1 } };

const kickerOf = (model: StageModel, p: Player) =>
  [model.lot ? `Lot ${model.lot}` : null, p.playerCategory ? `Category ${p.playerCategory}` : null, model.serial !== null ? `No. ${model.serial}` : null]
    .filter(Boolean)
    .join("  ·  ");

const statsOf = (model: StageModel, helpers: StageHelpers) => {
  const parts: string[] = [`Base ${helpers.formatPts(model.openingBid)} Pts`];
  const c = model.cricHeroes;
  if (c) {
    if (c.matches != null) parts.push(`${c.matches} matches`);
    if (c.runs != null) parts.push(`${c.runs} runs`);
    if (c.wickets != null) parts.push(`${c.wickets} wickets`);
  }
  return parts.join("   ·   ");
};

/* ── Texture ──────────────────────────────────────────────────────────── */

const Grain = ({ motionOn, opacity }: { motionOn: boolean; opacity?: number }) => (
  <div aria-hidden className={`tr-grain ${motionOn ? "tr-grain--live" : ""}`} style={{ backgroundImage: GRAIN_URL, opacity }} />
);

/** An anamorphic streak: a hairline core, a soft horizontal bloom and a hot spot. */
const Streak = ({ top, colour, motionOn, slow, strength = 1 }: { top: string | number; colour: string; motionOn: boolean; slow?: boolean; strength?: number }) => {
  const c = rgb(colour);
  return (
    <div aria-hidden className={`pointer-events-none absolute ${motionOn ? (slow ? "tr-drift-slow" : "tr-drift") : ""}`} style={{ top, left: "-15%", right: "-15%", height: 0, opacity: strength }}>
      <div
        className="absolute inset-x-0"
        style={{
          top: -1,
          height: 2,
          background: `linear-gradient(90deg, transparent 0%, rgba(${c},0) 12%, rgba(${c},0.5) 40%, rgba(255,244,225,0.95) 50%, rgba(${c},0.5) 60%, rgba(${c},0) 88%, transparent 100%)`,
        }}
      />
      <div className="absolute" style={{ left: "22%", right: "22%", top: -16, height: 32, background: `radial-gradient(50% 50% at 50% 50%, rgba(${c},0.32), transparent 72%)` }} />
      <div className="absolute" style={{ left: "50%", top: -46, width: 92, height: 92, marginLeft: -46, background: `radial-gradient(circle, rgba(255,250,240,0.75), rgba(${c},0.25) 32%, transparent 66%)` }} />
    </div>
  );
};

/** The graded frame between the letterbox bars. */
const Backdrop = ({ colour, glowKey, motionOn, glowAt = "60% 52%" }: { colour: string; glowKey: string; motionOn: boolean; glowAt?: string }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute inset-0" style={{ background: "radial-gradient(120% 95% at 50% 42%, #0b2c33 0%, #06191e 46%, #020a0c 100%)" }} />
    <div className="absolute inset-0" style={{ background: "radial-gradient(60% 80% at 4% 30%, rgba(20,120,128,0.28), transparent 70%)" }} />
    <div
      className={`absolute inset-0 ${motionOn ? "tr-breathe" : ""}`}
      style={{ background: `radial-gradient(52% 70% at ${glowAt}, rgba(255,138,61,0.26), rgba(255,138,61,0.07) 48%, transparent 72%)` }}
    />
    <AnimatePresence initial={false}>
      <motion.div
        key={glowKey}
        className="absolute inset-0"
        style={{ background: `radial-gradient(38% 52% at ${glowAt}, rgba(${rgb(colour)},0.24), transparent 72%)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.7 }}
      />
    </AnimatePresence>
    <div className="absolute inset-0" style={{ background: "radial-gradient(130% 100% at 50% 50%, transparent 52%, rgba(0,0,0,0.72) 100%)" }} />
    <Grain motionOn={motionOn} />
  </div>
);

/* ── Player pieces ────────────────────────────────────────────────────── */

const PosterPhoto = ({ player, helpers, settings, stage }: { player: Player; helpers: StageHelpers; settings: StageSettings; stage?: boolean }) => {
  const src = helpers.photoUrl(player);
  return (
    <motion.div className={`tr-poster relative h-full w-full overflow-hidden ${stage ? "tr-poster--stage" : ""}`} {...enter(settings.motionOn, CUT, { scale: 1.08 }, 1.3)}>
      {src ? (
        <div className="absolute inset-0" style={{ filter: "contrast(1.08) saturate(0.82)" }}>
          <PlayerPhoto player={player} src={src} masked={helpers.masked(player)} />
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: "radial-gradient(70% 60% at 50% 40%, rgba(255,160,80,0.14), transparent 70%)" }}>
          <span style={{ fontFamily: DISPLAY, fontSize: "min(42vh, 26vw)", lineHeight: 1, color: "rgba(255,236,210,0.09)", letterSpacing: "0.04em" }}>{initials(player.name)}</span>
        </div>
      )}
      <div className="absolute inset-0" style={{ background: "linear-gradient(200deg, rgba(255,150,60,0.42) 0%, rgba(255,150,60,0) 46%, rgba(0,96,106,0.5) 100%)", mixBlendMode: "soft-light" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(2,9,11,0.96) 0%, rgba(2,9,11,0) 42%)" }} />
    </motion.div>
  );
};

/** Name, kicker, role: the trailer's title lock-up. */
const TitleStack = ({ model, helpers, settings, u }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; u: U }) => {
  const p = model.player as Player;
  const mo = settings.motionOn;
  const fit = nameFit(p.name);
  return (
    <div className="flex w-full flex-col items-center text-center">
      <motion.div {...enter(mo, CUT + 0.18, { y: 8 })} className="max-w-full truncate uppercase" style={{ fontFamily: TITLE, fontSize: u(19), color: "rgba(255,214,160,0.85)", ...tracked(0.42) }}>
        {kickerOf(model, p) || "On the block"}
      </motion.div>
      <motion.h1
        initial={mo ? { opacity: 0, scale: 1.45 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: CUT, duration: 0.34, ease: EASE }}
        className="tr-name max-w-full uppercase"
        style={{ fontFamily: DISPLAY, fontWeight: 400, fontSize: `calc(${u(164)} * ${fit})`, lineHeight: 0.9, letterSpacing: "0.025em", marginTop: u(10), color: "#fbf4e8", textShadow: "0 6px 48px rgba(0,0,0,0.65)" }}
      >
        {p.name}
      </motion.h1>
      {p.skill && (
        <motion.div {...enter(mo, CUT + 0.26, { y: 10 })} className="max-w-full truncate uppercase" style={{ fontFamily: TITLE, fontWeight: 400, fontSize: u(28), color: "rgba(236,244,244,0.82)", marginTop: u(14), ...tracked(0.5) }}>
          {p.skill}
        </motion.div>
      )}
      <motion.div {...enter(mo, CUT + 0.34)} className="max-w-full truncate uppercase" style={{ fontFamily: BODY, fontWeight: 400, fontSize: u(17), color: "rgba(255,255,255,0.5)", marginTop: u(12), ...tracked(0.22) }}>
        {statsOf(model, helpers)}
      </motion.div>
    </div>
  );
};

/** The hero figure: price with a slow push-in, a punch and a flare boom per bid. */
const PriceFigure = ({ model, helpers, settings, u }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; u: U }) => {
  const mo = settings.motionOn;
  const leader = model.leadingTeam;
  const colour = leaderColour(model, helpers);
  const pulse = model.pulse;
  const controls = useAnimationControls();
  useEffect(() => {
    if (!pulse || !mo) return;
    if (pulse.direction === "up") void controls.start({ scale: [1.17, 0.985, 1], opacity: 1, transition: { duration: 0.38, times: [0, 0.55, 1], ease: "easeOut" } });
    else void controls.start({ scale: [0.93, 1], opacity: [0.5, 1], transition: { duration: 0.35 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const price = model.currentBid > 0 ? model.currentBid : model.openingBid;
  return (
    <motion.div {...enter(mo, CUT + 0.4, { y: 14 })} className="relative flex w-full flex-col items-center">
      <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(19), color: "rgba(255,255,255,0.6)", ...tracked(0.45) }}>
        {model.currentBid > 0 ? "Current bid" : "Opening at"}
      </div>
      <div className="relative flex w-full justify-center">
        {pulse && mo && pulse.direction === "up" && (
          <motion.div
            key={`boom-${pulse.key}`}
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2"
            style={{ width: u(1500), height: u(6), translateX: "-50%", translateY: "-50%", background: `linear-gradient(90deg, transparent, rgba(${rgb(colour)},0.9) 35%, #fff8ec 50%, rgba(${rgb(colour)},0.9) 65%, transparent)`, boxShadow: `0 0 40px rgba(${rgb(colour)},0.7)` }}
            initial={{ scaleX: 0.08, opacity: 1 }}
            animate={{ scaleX: 1.15, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
          />
        )}
        <div className={mo ? "tr-pushin" : ""}>
          <motion.div animate={controls} className="flex items-baseline justify-center" style={{ gap: u(16) }}>
            <RollingNumber
              value={price}
              motionOn={mo}
              className="tr-num"
              style={{ fontFamily: DISPLAY, fontSize: u(236), margin: "-0.2em 0 -0.24em", letterSpacing: "0.01em", color: "#fff6e6", textShadow: `0 0 60px rgba(${rgb(colour)},0.35), 0 8px 40px rgba(0,0,0,0.6)` }}
            />
            <span style={{ fontFamily: TITLE, fontWeight: 600, fontSize: u(34), color: lift(AMBER, 0.15), letterSpacing: "0.2em" }}>PTS</span>
          </motion.div>
        </div>
      </div>
      <div className="pointer-events-none relative h-0 w-full">
        <div className="absolute" style={{ left: "-45%", right: "-45%", top: u(6) }}>
          <Streak top={0} colour={model.leadingTeam ? lift(colour, 0.3) : "#5fd3e0"} motionOn={mo} slow strength={0.55} />
        </div>
      </div>
      <div className="relative w-full overflow-hidden" style={{ height: u(64), marginTop: u(14) }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            className="absolute inset-0 flex items-center justify-center"
            style={{ gap: u(16) }}
            initial={mo ? { y: "90%", opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            exit={mo ? { y: "-90%", opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            {leader ? (
              <>
                <span className="shrink-0 uppercase" style={{ fontFamily: TITLE, fontSize: u(17), color: "rgba(255,255,255,0.55)", letterSpacing: "0.4em" }}>
                  Led by
                </span>
                <img src={helpers.teamLogo(leader)} alt="" className="shrink-0 rounded-full object-cover" style={{ width: u(44), height: u(44), boxShadow: `0 0 0 2px ${colour}, 0 0 22px rgba(${rgb(colour)},0.6)` }} />
                <span className="min-w-0 truncate uppercase" style={{ fontFamily: BODY, fontWeight: 600, fontSize: u(38), letterSpacing: "0.06em", color: "#fff", borderBottom: `3px solid ${colour}`, lineHeight: 1.15 }}>
                  {leader.name}
                </span>
              </>
            ) : (
              <span className="uppercase" style={{ fontFamily: TITLE, fontSize: u(19), color: "rgba(255,255,255,0.42)", ...tracked(0.4) }}>
                Awaiting the first bid
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

/** End-credits style bid list. */
const CreditsFeed = ({ model, helpers, u, max = 8 }: { model: StageModel; helpers: StageHelpers; u: U; max?: number }) => (
  <div className="flex w-full flex-col">
    <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(16), color: lift(AMBER, 0.2), letterSpacing: "0.42em" }}>
      The bidding
    </div>
    <div className="mt-2 h-px w-full" style={{ background: "linear-gradient(90deg, rgba(245,158,11,0.6), transparent)" }} />
    {model.feed.length === 0 ? (
      <div className="mt-4 uppercase" style={{ fontFamily: BODY, fontSize: u(15), color: "rgba(255,255,255,0.35)", letterSpacing: "0.2em" }}>
        No bids yet
      </div>
    ) : (
      <ul className="mt-3 flex flex-col" style={{ gap: u(10) }}>
        <AnimatePresence initial={false}>
          {model.feed.slice(0, max).map((b, i) => {
            const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
            return (
              <motion.li
                key={b.key}
                className="flex items-baseline"
                style={{ gap: u(10) }}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: i === 0 ? 1 : Math.max(0.28, 0.8 - i * 0.08), y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <span className="shrink-0 self-center rounded-full" style={{ width: u(8), height: u(8), background: c, boxShadow: i === 0 ? `0 0 10px ${c}` : undefined }} />
                <span className="min-w-0 truncate uppercase" style={{ fontFamily: BODY, fontWeight: i === 0 ? 500 : 400, fontSize: u(16), letterSpacing: "0.1em" }}>
                  {b.teamName}
                </span>
                <span className="min-w-[1rem] flex-1 border-b border-dotted border-white/20" />
                <span className="tr-num shrink-0" style={{ fontFamily: DISPLAY, fontSize: u(i === 0 ? 30 : 24), color: i === 0 ? "#fff6e6" : undefined }}>
                  {helpers.formatPts(b.amount)}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    )}
  </div>
);

/** The intertitle that precedes each player, then the cut and the flash. */
const Intertitle = ({ model, settings, u }: { model: StageModel; settings: StageSettings; u: U }) => {
  if (!settings.motionOn) return null;
  const text = INTERTITLES[Math.abs(model.lot || 0) % INTERTITLES.length];
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        style={{ background: INK }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: CUT, duration: 0.05 }}
      >
        <motion.div
          className="uppercase"
          style={{ fontFamily: TITLE, fontWeight: 400, fontSize: u(46), color: "#efe6d6", ...tracked(0.4) }}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1.02 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          {text}
        </motion.div>
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30"
        style={{ background: "radial-gradient(80% 80% at 50% 50%, #fff8ec, rgba(255,200,140,0.6) 60%, rgba(255,160,90,0.3))" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.6, 0] }}
        transition={{ delay: CUT, duration: 0.4, times: [0, 0.12, 1] }}
      />
    </>
  );
};

/** The cut on every bid: a quick exposure flash in the leader's colour. */
const BidFlash = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const pulse = model.pulse;
  if (!pulse || !settings.motionOn || !model.player) return null;
  const up = pulse.direction === "up";
  const c = rgb(up ? leaderColour(model, helpers) : "#64748b");
  return (
    <motion.div
      key={`flash-${pulse.key}`}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20"
      style={{ background: up ? `radial-gradient(70% 75% at 58% 55%, rgba(255,248,236,0.55), rgba(${c},0.4) 40%, rgba(${c},0.08) 80%)` : `rgba(${c},0.35)` }}
      initial={{ opacity: up ? 0.7 : 0.5 }}
      animate={{ opacity: 0 }}
      transition={{ duration: up ? 0.3 : 0.45, ease: "easeOut" }}
    />
  );
};

/** Between lots: the film's title card. */
const BetweenCard = ({ model, settings, u }: { model: StageModel; settings: StageSettings; u: U }) => {
  const mo = settings.motionOn;
  return (
    <motion.div
      key="between"
      className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-16 text-center"
      initial={mo ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.8 }}
    >
      <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(18), color: lift(AMBER, 0.15), ...tracked(0.55) }}>
        {model.lot > 0 ? `End of lot ${model.lot}` : "Now showing"}
      </div>
      <h2 className="tr-name mt-5 max-w-[90%] uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: u(78), lineHeight: 1.1, color: "#f4ece0", ...tracked(0.16) }}>
        {model.tournamentName}
      </h2>
      <div className="relative my-8 h-px" style={{ width: u(760), maxWidth: "80%", background: "linear-gradient(90deg, transparent, rgba(255,190,120,0.8), #fff6e6, rgba(255,190,120,0.8), transparent)", boxShadow: "0 0 24px rgba(255,160,80,0.6)" }} />
      <div className="tr-name max-w-[85%] uppercase" style={{ fontFamily: DISPLAY, fontSize: u(70), lineHeight: 1, color: "rgba(255,255,255,0.92)", letterSpacing: "0.06em" }}>
        {model.notice ?? "The next player takes the stage"}
      </div>
      <div className="mt-5 uppercase" style={{ fontFamily: BODY, fontSize: u(18), color: "rgba(255,255,255,0.5)", ...tracked(0.32) }}>
        {model.lot > 0 ? `Lot ${model.lot + 1} coming up` : "Stay with us"}
      </div>
    </motion.div>
  );
};

/* ── Teams: the billing block ─────────────────────────────────────────── */

const TeamTile = ({
  team,
  helpers,
  isHost,
  onBid,
  big,
}: {
  team: Team;
  helpers: StageHelpers;
  isHost: boolean;
  onBid?: () => void;
  big?: boolean;
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const status = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  const body = (
    <>
      {st.leading && (
        <>
          <motion.div layoutId={big ? "tr-lead-stage" : "tr-lead-room"} className="absolute inset-x-0 top-0 h-[3px]" style={{ background: colour, boxShadow: `0 0 18px 2px rgba(${rgb(colour)},0.8)` }} transition={{ duration: 0.3, ease: EASE }} />
          <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(to bottom, rgba(${rgb(colour)},0.24), rgba(${rgb(colour)},0.04) 80%)` }} />
        </>
      )}
      <div className="relative flex min-w-0 items-center gap-2">
        <img src={helpers.teamLogo(team)} alt="" className="shrink-0 rounded-full object-cover" style={{ width: big ? 34 : 26, height: big ? 34 : 26, boxShadow: `0 0 0 1.5px ${colour}` }} />
        <span className={`min-w-0 truncate uppercase ${big ? "" : "text-[12px] tracking-[0.03em] 2xl:text-[13px] 2xl:tracking-[0.08em]"}`} style={{ fontFamily: BODY, fontWeight: 500, fontSize: big ? 15 : undefined, letterSpacing: big ? "0.06em" : undefined, color: st.leading ? "#fff" : "rgba(255,255,255,0.82)" }}>
          {team.name}
        </span>
      </div>
      <div className="relative flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate" title="Purse left">
          <span className="tr-num" style={{ fontFamily: DISPLAY, fontSize: big ? 38 : 26, lineHeight: 1, color: "#fbf4e8" }}>
            {helpers.formatPts(team.remainingBudget ?? 0)}
          </span>
          <span className="ml-1 uppercase" style={{ fontFamily: BODY, fontSize: big ? 12 : 10, letterSpacing: "0.14em", color: "rgba(255,255,255,0.45)" }}>
            Pts
          </span>
        </span>
        <span className="shrink-0 uppercase" style={{ fontFamily: BODY, fontSize: big ? 13 : 11, letterSpacing: "0.14em", color: "rgba(255,255,255,0.55)" }}>
          {st.slotsLeft} {st.slotsLeft === 1 ? "slot" : "slots"}
        </span>
      </div>
      <div className="relative h-[2px] w-full overflow-hidden bg-white/10">
        <div className="h-full w-full origin-left" style={{ background: colour, transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})`, transition: "transform 600ms ease" }} />
      </div>
      {isHost && (
        <div className="relative uppercase" style={{ fontFamily: BODY, fontWeight: 600, fontSize: 12, letterSpacing: "0.16em", color: st.leading ? lift(colour, 0.45) : warn ? "#f87171" : lift(AMBER, 0.1) }}>
          {status}
        </div>
      )}
    </>
  );
  const cls = `tr-tile relative flex min-w-0 flex-col gap-1.5 overflow-hidden border-l border-white/[0.08] text-left ${big ? "px-6 py-5" : "px-4 py-3"}`;
  if (isHost) {
    return (
      <button type="button" onClick={onBid} className={cls} style={{ opacity: warn && !st.leading ? 0.6 : 1 }} aria-label={`${team.name}: ${status}`}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
};

/* ── SOLD / UNSOLD title cards ────────────────────────────────────────── */

const FlareSweep = ({ delay, colour, top = "50%", reverse, u }: { delay: number; colour: string; top?: string; reverse?: boolean; u: U }) => {
  const c = rgb(colour);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute left-0 z-20"
      style={{ top, width: "72%", height: 0 }}
      initial={{ x: reverse ? "150%" : "-110%" }}
      animate={{ x: reverse ? "-110%" : "150%" }}
      transition={{ delay, duration: 1.15, ease: [0.45, 0, 0.2, 1] }}
    >
      <div className="absolute inset-x-0" style={{ top: -2, height: 4, background: `linear-gradient(90deg, transparent, rgba(${c},0.6) 30%, #fffaf0 50%, rgba(${c},0.6) 70%, transparent)` }} />
      <div className="absolute" style={{ left: "8%", right: "8%", top: -36, height: 72, background: `radial-gradient(50% 50% at 50% 50%, rgba(${c},0.45), transparent 72%)` }} />
      <div className="absolute rounded-full" style={{ left: "50%", top: `calc(${u(260)} / -2)`, width: u(260), height: u(260), marginLeft: `calc(${u(260)} / -2)`, background: `radial-gradient(circle, rgba(255,255,255,0.9), rgba(${c},0.35) 28%, transparent 66%)` }} />
    </motion.div>
  );
};

/** The black card with letterbox bars and a graded middle. */
const CardGround = ({ colour, strength, motionOn }: { colour: string; strength: number; motionOn: boolean }) => (
  <div aria-hidden className="absolute inset-x-0 overflow-hidden" style={{ top: "11%", bottom: "11%" }}>
    <div className="absolute inset-0" style={{ background: "radial-gradient(110% 90% at 50% 50%, #08232a 0%, #031014 55%, #010405 100%)" }} />
    <div className="absolute inset-0" style={{ background: `radial-gradient(48% 62% at 50% 50%, rgba(${rgb(colour)},${0.3 * strength}), transparent 72%)` }} />
    <div className="absolute inset-0" style={{ background: `radial-gradient(70% 50% at 50% 46%, rgba(255,140,60,${0.14 * strength}), transparent 70%)` }} />
    <Grain motionOn={motionOn} opacity={0.18} />
  </div>
);

const SoldCard = ({ m, helpers, settings, u }: { m: Extract<Moment, { kind: "sold" }>; helpers: StageHelpers; settings: StageSettings; u: U }) => {
  const mo = settings.motionOn;
  const colour = m.team ? helpers.teamColour(m.team) : AMBER;
  const rec = m.record;
  const t0 = rec && mo ? RECORD_INTRO : 0;
  const shake = mo && settings.screenShake;
  return (
    <>
      <CardGround colour={rec ? GOLD : colour} strength={rec ? 1.4 : 1} motionOn={mo} />

      {/* Record: the epic card that plays first. */}
      {rec && mo && (
        <motion.div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{ duration: RECORD_INTRO, times: [0, 0.2, 0.82, 1] }}
        >
          <motion.div initial={{ scale: 0.94 }} animate={{ scale: 1.05 }} transition={{ duration: RECORD_INTRO, ease: "linear" }} className="flex flex-col items-center">
            <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(26), color: "rgba(255,255,255,0.6)", ...tracked(0.6) }}>
              A
            </div>
            <div className="uppercase" style={{ fontFamily: TITLE, fontWeight: 700, fontSize: u(88), lineHeight: 1.1, ...tracked(0.14), backgroundImage: `linear-gradient(180deg, #fff8e6 10%, ${GOLD} 55%, #c98a1a 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
              Record-breaking
            </div>
            <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(40), color: "#efe2c6", marginTop: u(6), ...tracked(0.6) }}>
              Signing
            </div>
          </motion.div>
        </motion.div>
      )}
      {rec && mo && <FlareSweep delay={0.08} colour={GOLD} top="50%" reverse u={u} />}

      {mo && <FlareSweep delay={t0 + 0.08} colour={rec ? GOLD : colour} top="43%" u={u} />}
      {mo && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20"
          style={{ background: `radial-gradient(70% 70% at 50% 45%, #fffaf0, rgba(${rgb(rec ? GOLD : colour)},0.6) 50%, rgba(0,0,0,0) 90%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.75, 0] }}
          transition={{ delay: t0 + 0.18, duration: 0.5, times: [0, 0.1, 1] }}
        />
      )}

      <motion.div
        className="absolute inset-x-0 z-10 flex flex-col items-center justify-center px-[5%] text-center"
        style={{ top: "11%", bottom: "11%" }}
        animate={shake ? { x: [0, -16, 12, -8, 5, -2, 0] } : undefined}
        transition={{ delay: t0 + 0.2, duration: 0.5 }}
      >
        {rec && (
          <motion.div {...enter(mo, t0 + 1.0, { y: -8 })} className="uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: u(22), color: GOLD, marginBottom: u(14), ...tracked(0.5) }}>
            A record-breaking signing
          </motion.div>
        )}
        <motion.div {...enter(mo, t0 + 0.45, { y: 10 })} className="tr-name max-w-full uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: `calc(${u(40)} * ${nameFit(m.player.name, 18)})`, color: "#efe6d6", ...tracked(0.28) }}>
          {m.player.name}
        </motion.div>
        <motion.div
          initial={mo ? { opacity: 0, scale: 1.7 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: t0 + 0.16, duration: 0.34, ease: EASE }}
          className="uppercase"
          style={{
            fontFamily: DISPLAY,
            fontSize: u(rec ? 340 : 320),
            lineHeight: 0.86,
            marginTop: u(8),
            ...tracked(0.08),
            backgroundImage: rec ? `linear-gradient(180deg, #fffaf0 8%, ${GOLD} 52%, #b8761a 100%)` : `linear-gradient(180deg, #ffffff 10%, #f3ead9 55%, ${lift(colour, 0.55)} 100%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            filter: `drop-shadow(0 0 40px rgba(${rgb(rec ? GOLD : colour)},0.45))`,
          }}
        >
          Sold
        </motion.div>
        <motion.div {...enter(mo, t0 + 0.6, { y: 10 })} className="flex items-baseline justify-center" style={{ gap: u(18), marginTop: u(4) }}>
          <span className="uppercase" style={{ fontFamily: TITLE, fontSize: u(24), color: "rgba(255,255,255,0.6)", letterSpacing: "0.4em" }}>
            For
          </span>
          <span className="tr-num" style={{ fontFamily: DISPLAY, fontSize: u(112), lineHeight: 1, color: rec ? GOLD : lift(AMBER, 0.12) }}>
            {helpers.formatPts(m.amount)}
          </span>
          <span style={{ fontFamily: TITLE, fontWeight: 600, fontSize: u(28), color: rec ? GOLD : lift(AMBER, 0.12), letterSpacing: "0.2em" }}>PTS</span>
        </motion.div>
        {m.team && (
          <motion.div {...enter(mo, t0 + 0.85, { y: 12 })} className="flex max-w-full flex-col items-center" style={{ marginTop: u(22) }}>
            <div className="uppercase" style={{ fontFamily: TITLE, fontSize: u(20), color: "rgba(255,255,255,0.55)", ...tracked(0.5) }}>
              Now starring for
            </div>
            <div className="flex max-w-full items-center justify-center" style={{ gap: u(20), marginTop: u(10) }}>
              <img src={helpers.teamLogo(m.team)} alt="" className="shrink-0 rounded-full object-cover" style={{ width: u(78), height: u(78), boxShadow: `0 0 0 3px ${colour}, 0 0 36px rgba(${rgb(colour)},0.7)` }} />
              <span className="tr-name min-w-0 uppercase" style={{ fontFamily: DISPLAY, fontSize: u(92), lineHeight: 1, color: "#fff", letterSpacing: "0.05em", textShadow: `0 0 40px rgba(${rgb(colour)},0.6)` }}>
                {m.team.name}
              </span>
            </div>
            <div style={{ width: u(520), maxWidth: "70%", height: 3, marginTop: u(8), background: `linear-gradient(90deg, transparent, ${colour}, transparent)` }} />
          </motion.div>
        )}
      </motion.div>
    </>
  );
};

const UnsoldCard = ({ m, settings, u }: { m: Extract<Moment, { kind: "unsold" }>; settings: StageSettings; u: U }) => {
  const mo = settings.motionOn;
  return (
    <>
      <CardGround colour="#1f4f55" strength={0.6} motionOn={mo} />
      <div className="absolute inset-x-0 z-10 flex flex-col items-center justify-center px-[6%] text-center" style={{ top: "11%", bottom: "11%" }}>
        <motion.div {...enter(mo, 0.7, { scale: 0.98 }, 1.3)} className="uppercase" style={{ fontFamily: TITLE, fontWeight: 400, fontSize: u(78), lineHeight: 1.15, color: "#e8e0d2", ...tracked(0.3) }}>
          To be continued
        </motion.div>
        <motion.div
          initial={mo ? { scaleX: 0, opacity: 0 } : false}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ delay: 1.0, duration: 1.4, ease: EASE }}
          style={{ width: u(620), maxWidth: "80%", height: 1, marginTop: u(26), background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)" }}
        />
        <motion.div {...enter(mo, 1.25, {}, 1)} className="tr-name max-w-full uppercase" style={{ fontFamily: BODY, fontWeight: 400, fontSize: u(26), color: "rgba(255,255,255,0.55)", marginTop: u(22), ...tracked(0.3) }}>
          {m.player.name} · Unsold
        </motion.div>
      </div>
    </>
  );
};

/** SOLD embers (confetti, styled as sparks). */
const useEmbers = (model: StageModel, helpers: StageHelpers, settings: StageSettings, band = false) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colour = m.team ? helpers.teamColour(m.team) : AMBER;
    const colors = m.record ? [GOLD, "#ffb347", "#fff1c9", "#ffffff"] : [colour, lift(colour, 0.5), "#ffb347", "#ffe2a8"];
    const base = { spread: 70, startVelocity: 42, gravity: 0.55, decay: 0.92, ticks: 260, scalar: 0.6, shapes: ["circle"], colors };
    const delay = (m.record ? RECORD_INTRO : 0) * 1000 + 220;
    const timers = band
      ? [setTimeout(() => fire({ ...base, particleCount: m.record ? 90 : 60, spread: 80, startVelocity: 26, origin: { x: 0.14, y: 0.9 } }), 240)]
      : [setTimeout(() => fire({ ...base, particleCount: m.record ? 120 : 80, spread: 110, origin: { x: 0.5, y: 0.52 } }), delay)];
    if (m.record && !band) {
      timers.push(setTimeout(() => fire({ ...base, particleCount: 70, angle: 60, origin: { x: 0, y: 0.8 } }), delay + 250));
      timers.push(setTimeout(() => fire({ ...base, particleCount: 70, angle: 120, origin: { x: 1, y: 0.8 } }), delay + 250));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

const TitleCard = ({ model, helpers, settings, u, style }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; u: U; style: CSSProperties }) => {
  const canvasRef = useEmbers(model, helpers, settings);
  const m = model.moment;
  return (
    <>
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className="pointer-events-none z-[60] overflow-hidden"
            style={{ ...style, background: INK }}
            initial={settings.motionOn ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45 } }}
            transition={{ duration: m.kind === "sold" ? 0.14 : 0.9 }}
          >
            {m.kind === "sold" ? <SoldCard m={m} helpers={helpers} settings={settings} u={u} /> : <UnsoldCard m={m} settings={settings} u={u} />}
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[62] h-full w-full" />
    </>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Countdown = ({ cd, big }: { cd: { secondsLeft: number; total: number }; big?: boolean }) => {
  const s = Math.max(0, Math.round(cd.secondsLeft));
  const urgent = s <= 5;
  return (
    <span className="tr-num" style={{ fontFamily: DISPLAY, fontSize: big ? 44 : 26, lineHeight: 1, color: urgent ? "#f87171" : "#fbf4e8", letterSpacing: "0.04em" }}>
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
};

const CountdownLine = ({ cd }: { cd: { secondsLeft: number; total: number } }) => {
  const frac = cd.total > 0 ? Math.max(0, Math.min(1, cd.secondsLeft / cd.total)) : 0;
  return (
    <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
      <div className="h-full w-full origin-left" style={{ transform: `scaleX(${frac})`, background: cd.secondsLeft <= 5 ? "#ef4444" : AMBER, transition: "transform 1s linear" }} />
    </div>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const p = model.player;
  const mo = settings.motionOn;
  const colour = leaderColour(model, helpers);
  const info = [model.lot ? `Lot ${model.lot}` : null, model.category && model.category !== "All" ? model.category : null].filter(Boolean).join("  ·  ");
  const cols = model.teams.length <= 8 ? Math.max(1, model.teams.length) : Math.ceil(model.teams.length / 2);
  return (
    <div className="th-trailer tr-scroll fixed inset-0 overflow-y-auto overflow-x-hidden bg-black text-white" style={{ fontFamily: BODY, paddingBottom: host.dockHeight }}>
      <div className="flex min-h-full flex-col lg:h-full">
        {/* Top letterbox bar */}
        <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-4 bg-black px-4 sm:px-8 lg:h-16">
          <div className="flex min-w-0 items-center gap-3">
            <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" style={{ boxShadow: "0 0 10px rgba(239,68,68,0.8)" }} />
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-[0.3em] text-white/80">Live</span>
            <span className="min-w-0 truncate text-[11px] uppercase tracking-[0.25em] text-white/45 md:hidden" style={{ fontFamily: TITLE }}>
              {model.tournamentName}
            </span>
            {info && <span className="hidden truncate text-[11px] uppercase tracking-[0.25em] text-white/45 md:inline">{info}</span>}
          </div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden max-w-[46%] -translate-x-1/2 -translate-y-1/2 truncate uppercase md:block" style={{ fontFamily: TITLE, fontSize: 15, color: "#efe6d6", ...tracked(0.38) }}>
            {model.tournamentName}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {model.viewerCount !== null && (
              <span className="text-[11px] uppercase tracking-[0.25em] text-white/50">
                <span className="tr-num text-white/80">{model.viewerCount.toLocaleString("en-IN")}</span> watching
              </span>
            )}
            {model.countdown && <Countdown cd={model.countdown} />}
          </div>
          {model.countdown && <CountdownLine cd={model.countdown} />}
        </header>

        {/* The frame */}
        <section className="relative flex flex-1 overflow-hidden lg:min-h-0 lg:[container-type:size]">
          <Backdrop colour={colour} glowKey={model.leadingTeam?._id ?? "none"} motionOn={mo} glowAt={settings.bidFeed ? "52% 54%" : "60% 54%"} />
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div
                key={model.playerKey ?? "p"}
                className={`relative z-10 grid w-full grid-cols-1 ${settings.bidFeed ? "lg:grid-cols-[minmax(0,30%)_minmax(0,1fr)_minmax(15rem,19%)]" : "lg:grid-cols-[minmax(0,34%)_minmax(0,1fr)]"}`}
                exit={mo ? { opacity: 0, transition: { duration: 0.3 } } : undefined}
              >
                <div className="relative h-[36vh] min-h-[240px] lg:h-auto">
                  <PosterPhoto player={p} helpers={helpers} settings={settings} />
                </div>
                <div className="relative flex flex-col items-center justify-center gap-[3cqh] px-5 py-8 lg:px-6 lg:py-4">
                  <TitleStack model={model} helpers={helpers} settings={settings} u={frameU} />
                  <PriceFigure model={model} helpers={helpers} settings={settings} u={frameU} />
                </div>
                {settings.bidFeed && (
                  <div className="relative flex items-center px-6 pb-8 lg:py-8 lg:pl-2 lg:pr-8">
                    <CreditsFeed model={model} helpers={helpers} u={frameU} />
                  </div>
                )}
                <Intertitle model={model} settings={settings} u={frameU} />
              </motion.div>
            ) : (
              <BetweenCard key="between" model={model} settings={settings} u={frameU} />
            )}
          </AnimatePresence>
          <BidFlash model={model} helpers={helpers} settings={settings} />
        </section>

        {/* Bottom letterbox bar: the billing block */}
        <footer className="relative z-20 shrink-0 bg-black">
          <div
            className="grid grid-cols-2 border-t border-white/[0.06] sm:grid-cols-4 xl:grid-cols-[repeat(var(--tr-cols),minmax(0,1fr))]"
            style={{ ["--tr-cols" as string]: cols } as CSSProperties}
          >
            {model.teams.map((t) => (
              <TeamTile key={String(t._id)} team={t} helpers={helpers} isHost={host.isHost} onBid={() => host.bid(String(t._id))} />
            ))}
          </div>
          <div className="flex h-14 items-center pl-4 pr-[340px] sm:pl-8">
            <span className="truncate uppercase" style={{ fontFamily: TITLE, fontSize: 10.5, color: "rgba(255,255,255,0.34)", letterSpacing: "0.32em" }}>
              {model.tournamentName} · {model.teams.length} teams · all figures in Pts
            </span>
          </div>
        </footer>
      </div>
      <TitleCard model={model} helpers={helpers} settings={settings} u={roomU} style={{ position: "fixed", left: 0, right: 0, top: 0, bottom: host.dockHeight }} />
    </div>
  );
};

/* ── 1920×1080 stage shared by Fullscreen and Stream ──────────────────── */

const fitScale = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));

const Stage = ({ children, transparent }: { children: ReactNode; transparent?: boolean }) => {
  const [scale, setScale] = useState(fitScale);
  useEffect(() => {
    const on = () => setScale(fitScale());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div className={`th-trailer fixed inset-0 overflow-hidden text-white ${transparent ? "" : "bg-black"}`} style={{ fontFamily: BODY }}>
      <div className="absolute left-1/2 top-1/2" style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
};

/* ── Fullscreen ───────────────────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const p = model.player;
  const mo = settings.motionOn;
  const colour = leaderColour(model, helpers);
  const info = [model.lot ? `Lot ${model.lot}` : null, model.category && model.category !== "All" ? model.category : null].filter(Boolean).join("  ·  ");
  const n = model.teams.length;
  const cols = n <= 8 ? Math.max(1, n) : Math.ceil(n / 2);
  return (
    <Stage>
      <div className="absolute inset-0 flex flex-col bg-black">
        <header className="relative flex h-[118px] shrink-0 items-center justify-between px-16">
          <div className="flex min-w-0 items-center gap-4" style={{ width: 440 }}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" style={{ boxShadow: "0 0 12px rgba(239,68,68,0.8)" }} />
            <span className="uppercase" style={{ fontSize: 15, letterSpacing: "0.3em", color: "rgba(255,255,255,0.8)" }}>
              Live
            </span>
            {info && (
              <span className="truncate uppercase" style={{ fontSize: 15, letterSpacing: "0.26em", color: "rgba(255,255,255,0.45)" }}>
                {info}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 truncate text-center uppercase" style={{ fontFamily: TITLE, fontSize: 22, color: "#efe6d6", ...tracked(0.34) }}>
            {model.tournamentName}
          </div>
          <div className="flex items-center justify-end gap-6" style={{ width: 440 }}>
            {model.viewerCount !== null && (
              <span className="uppercase" style={{ fontSize: 15, letterSpacing: "0.26em", color: "rgba(255,255,255,0.5)" }}>
                <span className="tr-num" style={{ color: "rgba(255,255,255,0.85)" }}>
                  {model.viewerCount.toLocaleString("en-IN")}
                </span>{" "}
                watching
              </span>
            )}
            {model.countdown && <Countdown cd={model.countdown} big />}
          </div>
          {model.countdown && <CountdownLine cd={model.countdown} />}
        </header>

        <section className="relative h-[802px] shrink-0 overflow-hidden">
          <Backdrop colour={colour} glowKey={model.leadingTeam?._id ?? "none"} motionOn={mo} glowAt={settings.bidFeed ? "52% 54%" : "62% 54%"} />
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div
                key={model.playerKey ?? "p"}
                className="relative z-10 grid h-full w-full"
                style={{ gridTemplateColumns: settings.bidFeed ? "600px minmax(0,1fr) 380px" : "680px minmax(0,1fr)" }}
                exit={mo ? { opacity: 0, transition: { duration: 0.3 } } : undefined}
              >
                <div className="relative h-full">
                  <PosterPhoto player={p} helpers={helpers} settings={settings} stage />
                </div>
                <div className="flex flex-col items-center justify-center gap-10 px-6">
                  <TitleStack model={model} helpers={helpers} settings={settings} u={stageU} />
                  <PriceFigure model={model} helpers={helpers} settings={settings} u={stageU} />
                </div>
                {settings.bidFeed && (
                  <div className="flex items-center py-16 pl-4 pr-16">
                    <CreditsFeed model={model} helpers={helpers} u={stageU} max={9} />
                  </div>
                )}
                <Intertitle model={model} settings={settings} u={stageU} />
              </motion.div>
            ) : (
              <div key="between" className="relative z-10 flex h-full w-full items-center justify-center">
                <BetweenCard model={model} settings={settings} u={stageU} />
              </div>
            )}
          </AnimatePresence>
          <BidFlash model={model} helpers={helpers} settings={settings} />
        </section>

        <footer className="grid min-h-0 flex-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {model.teams.map((t) => (
            <TeamTile key={String(t._id)} team={t} helpers={helpers} isHost={false} big={n <= 8} />
          ))}
        </footer>
      </div>
      <TitleCard model={model} helpers={helpers} settings={settings} u={stageU} style={{ position: "absolute", inset: 0 }} />
    </Stage>
  );
};

/* ── Stream (transparent, over the camera) ────────────────────────────── */

const BAND_BG = "linear-gradient(180deg, rgba(1,6,8,0.86) 0%, rgba(1,6,8,0.93) 100%)";

const StreamLower = ({ model, helpers, settings }: OverlayProps) => {
  const p = model.player as Player;
  const mo = settings.motionOn;
  const leader = model.leadingTeam;
  const colour = leaderColour(model, helpers);
  const pulse = model.pulse;
  const controls = useAnimationControls();
  useEffect(() => {
    if (!pulse || !mo) return;
    if (pulse.direction === "up") void controls.start({ scale: [1.15, 0.99, 1], transition: { duration: 0.36, times: [0, 0.55, 1] } });
    else void controls.start({ scale: [0.94, 1], opacity: [0.5, 1], transition: { duration: 0.35 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const price = model.currentBid > 0 ? model.currentBid : model.openingBid;
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 h-[150px]"
      style={{ transformOrigin: "50% 100%" }}
      initial={mo ? { scaleY: 0, opacity: 0 } : false}
      animate={{ scaleY: 1, opacity: 1 }}
      exit={mo ? { y: 170, opacity: 0, transition: { duration: 0.3 } } : { opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div className="absolute inset-0 overflow-hidden" style={{ background: BAND_BG }}>
        <div className="absolute inset-0" style={{ background: `radial-gradient(40% 140% at 72% 100%, rgba(${rgb(colour)},0.22), transparent 70%)` }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(30% 160% at 8% 100%, rgba(20,120,128,0.25), transparent 70%)" }} />
        <Grain motionOn={mo} opacity={0.12} />
        {pulse && mo && (
          <motion.div
            key={`sflash-${pulse.key}`}
            className="absolute inset-0"
            style={{ background: pulse.direction === "up" ? `radial-gradient(50% 140% at 75% 50%, rgba(255,248,236,0.5), rgba(${rgb(colour)},0.35) 45%, transparent 90%)` : "rgba(100,116,139,0.3)" }}
            initial={{ opacity: 0.8 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.32 }}
          />
        )}
      </div>
      {/* Flare along the top edge */}
      <div className="absolute inset-x-0 top-0 h-0">
        <Streak top={0} colour={leader ? colour : AMBER} motionOn={mo} strength={0.9} />
        {pulse && mo && pulse.direction === "up" && (
          <motion.div
            key={`sboom-${pulse.key}`}
            className="absolute left-[72%] top-0"
            style={{ width: 1400, height: 5, translateX: "-50%", translateY: "-50%", background: `linear-gradient(90deg, transparent, rgba(${rgb(colour)},0.95) 35%, #fff8ec 50%, rgba(${rgb(colour)},0.95) 65%, transparent)`, boxShadow: `0 0 30px rgba(${rgb(colour)},0.8)` }}
            initial={{ scaleX: 0.1, opacity: 1 }}
            animate={{ scaleX: 1.2, opacity: 0 }}
            transition={{ duration: 0.55 }}
          />
        )}
      </div>

      <motion.div className="relative flex h-full items-center gap-8 px-[96px]" {...enter(mo, 0.25)}>
        <div className="relative h-[112px] w-[112px] shrink-0 overflow-hidden" style={{ boxShadow: "0 0 0 1px rgba(255,255,255,0.18)" }}>
          {helpers.photoUrl(p) ? (
            <div className="absolute inset-0" style={{ filter: "contrast(1.08) saturate(0.82)" }}>
              <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} />
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center" style={{ fontFamily: DISPLAY, fontSize: 56, color: "rgba(255,236,210,0.35)", background: "radial-gradient(circle at 50% 40%, rgba(255,160,80,0.18), transparent 70%)" }}>
              {initials(p.name)}
            </div>
          )}
          <div className="absolute inset-0" style={{ background: "linear-gradient(200deg, rgba(255,150,60,0.4), rgba(0,96,106,0.45))", mixBlendMode: "soft-light" }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate uppercase" style={{ fontFamily: TITLE, fontSize: 15, color: "rgba(255,214,160,0.9)", letterSpacing: "0.4em" }}>
            {kickerOf(model, p) || "On the block"}
          </div>
          <div className="truncate uppercase" style={{ fontFamily: DISPLAY, fontSize: 78 * nameFit(p.name, 18), lineHeight: 1, color: "#fbf4e8", letterSpacing: "0.03em" }}>
            {p.name}
          </div>
          {p.skill && (
            <div className="truncate uppercase" style={{ fontFamily: TITLE, fontSize: 16, color: "rgba(236,244,244,0.75)", letterSpacing: "0.45em" }}>
              {p.skill}
            </div>
          )}
        </div>
        <div className="h-[84px] w-px shrink-0" style={{ background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.3), transparent)" }} />
        <div className="flex shrink-0 items-center gap-6">
          <div className="flex flex-col items-end gap-2">
            <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 14, color: "rgba(255,255,255,0.6)", letterSpacing: "0.4em" }}>
              {model.currentBid > 0 ? "Current bid" : "Opening at"}
            </span>
            <div className="relative h-[34px] w-[360px] overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={leader?._id ?? "none"}
                  className="absolute inset-0 flex items-center justify-end gap-3"
                  initial={mo ? { y: 30, opacity: 0 } : false}
                  animate={{ y: 0, opacity: 1 }}
                  exit={mo ? { y: -30, opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {leader ? (
                    <>
                      <img src={helpers.teamLogo(leader)} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px ${colour}` }} />
                      <span className="min-w-0 truncate uppercase" style={{ fontWeight: 600, fontSize: 22, letterSpacing: "0.06em", borderBottom: `3px solid ${colour}`, lineHeight: 1.2 }}>
                        {leader.name}
                      </span>
                    </>
                  ) : (
                    <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 14, color: "rgba(255,255,255,0.4)", letterSpacing: "0.32em" }}>
                      Awaiting the first bid
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <motion.div animate={controls} className="flex items-baseline gap-2" style={{ transformOrigin: "100% 60%" }}>
            <RollingNumber value={price} motionOn={mo} className="tr-num" style={{ fontFamily: DISPLAY, fontSize: 108, margin: "-0.2em 0 -0.24em", color: "#fff6e6", textShadow: `0 0 40px rgba(${rgb(colour)},0.4)` }} />
            <span style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 22, color: lift(AMBER, 0.15), letterSpacing: "0.18em" }}>PTS</span>
          </motion.div>
          {model.countdown && (
            <div className="ml-2 flex flex-col items-center border-l border-white/15 pl-6">
              <span className="uppercase" style={{ fontSize: 11, letterSpacing: "0.3em", color: "rgba(255,255,255,0.5)" }}>
                Clock
              </span>
              <Countdown cd={model.countdown} big />
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const StreamSold = ({ m, helpers, settings }: { m: Extract<Moment, { kind: "sold" }>; helpers: StageHelpers; settings: StageSettings }) => {
  const mo = settings.motionOn;
  const colour = m.team ? helpers.teamColour(m.team) : AMBER;
  const rec = m.record;
  const flare = rec ? GOLD : colour;
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 h-[200px]"
      style={{ transformOrigin: "50% 100%" }}
      initial={mo ? { scaleY: 0, opacity: 0 } : false}
      animate={{ scaleY: 1, opacity: 1 }}
      exit={mo ? { y: 220, opacity: 0, transition: { duration: 0.35 } } : { opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      {rec && (
        <div className="absolute inset-x-0 bottom-full flex justify-center">
        <motion.div className="relative flex h-[58px] items-center px-14" style={{ background: "rgba(1,6,8,0.9)" }} {...enter(mo, 0.7, { y: 20 })}>
          <span className="whitespace-nowrap uppercase" style={{ fontFamily: TITLE, fontWeight: 700, fontSize: 26, color: GOLD, ...tracked(0.42) }}>
            A record-breaking signing
          </span>
          <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
        </motion.div>
        </div>
      )}
      <div className="absolute inset-0 overflow-hidden" style={{ background: BAND_BG }}>
        <div className="absolute inset-0" style={{ background: `radial-gradient(45% 150% at 22% 60%, rgba(${rgb(flare)},0.3), transparent 70%)` }} />
        <Grain motionOn={mo} opacity={0.12} />
        {mo && <FlareSweep delay={0.12} colour={flare} top="50%" u={stageU} />}
        {mo && (
          <motion.div
            className="absolute inset-0"
            style={{ background: `radial-gradient(40% 140% at 20% 50%, #fffaf0, rgba(${rgb(flare)},0.5) 50%, transparent 90%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.7, 0] }}
            transition={{ delay: 0.2, duration: 0.5, times: [0, 0.1, 1] }}
          />
        )}
      </div>
      <div className="absolute inset-x-0 top-0 h-0">
        <Streak top={0} colour={flare} motionOn={mo} strength={1} />
      </div>
      <div className="relative flex h-full items-center gap-10 px-[96px]">
        <motion.div
          initial={mo ? { opacity: 0, scale: 1.6 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.18, duration: 0.32, ease: EASE }}
          className="shrink-0 uppercase"
          style={{
            fontFamily: DISPLAY,
            fontSize: 176,
            lineHeight: 0.8,
            letterSpacing: "0.06em",
            paddingTop: 14,
            backgroundImage: rec ? `linear-gradient(180deg, #fffaf0 8%, ${GOLD} 52%, #b8761a 100%)` : `linear-gradient(180deg, #ffffff 10%, #f3ead9 55%, ${lift(colour, 0.55)} 100%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Sold
        </motion.div>
        <div className="h-[120px] w-px shrink-0" style={{ background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.3), transparent)" }} />
        <motion.div className="min-w-0 flex-1" {...enter(mo, 0.45, { y: 10 })}>
          <div className="truncate uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 36 * nameFit(m.player.name, 20), color: "#efe6d6", letterSpacing: "0.2em" }}>
            {m.player.name}
          </div>
          {m.team && (
            <>
              <div className="mt-2 uppercase" style={{ fontFamily: TITLE, fontSize: 14, color: "rgba(255,255,255,0.55)", letterSpacing: "0.45em" }}>
                Now starring for
              </div>
              <div className="mt-1 flex min-w-0 items-center gap-4">
                <img src={helpers.teamLogo(m.team)} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px ${colour}, 0 0 20px rgba(${rgb(colour)},0.6)` }} />
                <span className="min-w-0 truncate uppercase" style={{ fontFamily: DISPLAY, fontSize: 60, lineHeight: 1, letterSpacing: "0.05em", borderBottom: `3px solid ${colour}` }}>
                  {m.team.name}
                </span>
              </div>
            </>
          )}
        </motion.div>
        <motion.div className="flex shrink-0 items-baseline gap-3" {...enter(mo, 0.6, { y: 10 })}>
          <span className="uppercase" style={{ fontFamily: TITLE, fontSize: 18, color: "rgba(255,255,255,0.55)", letterSpacing: "0.35em" }}>
            For
          </span>
          <span className="tr-num" style={{ fontFamily: DISPLAY, fontSize: 112, lineHeight: 0.9, color: rec ? GOLD : lift(AMBER, 0.12) }}>
            {helpers.formatPts(m.amount)}
          </span>
          <span style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 22, color: rec ? GOLD : lift(AMBER, 0.12), letterSpacing: "0.18em" }}>PTS</span>
        </motion.div>
      </div>
    </motion.div>
  );
};

const StreamUnsold = ({ m, settings }: { m: Extract<Moment, { kind: "unsold" }>; settings: StageSettings }) => {
  const mo = settings.motionOn;
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 flex h-[150px] flex-col items-center justify-center overflow-hidden"
      style={{ background: "rgba(1,4,5,0.94)" }}
      initial={mo ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
      transition={{ duration: 0.9 }}
    >
      <Grain motionOn={mo} opacity={0.12} />
      <motion.div {...enter(mo, 0.6, {}, 1.2)} className="relative uppercase" style={{ fontFamily: TITLE, fontSize: 52, color: "#e8e0d2", ...tracked(0.3) }}>
        To be continued
      </motion.div>
      <motion.div {...enter(mo, 1.1, {}, 1)} className="relative mt-2 max-w-[80%] truncate uppercase" style={{ fontSize: 18, color: "rgba(255,255,255,0.55)", ...tracked(0.3) }}>
        {m.player.name} · Unsold
      </motion.div>
    </motion.div>
  );
};

const StreamBetween = ({ model, settings }: { model: StageModel; settings: StageSettings }) => {
  const mo = settings.motionOn;
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 h-[92px] overflow-hidden"
      style={{ background: BAND_BG }}
      initial={mo ? { opacity: 0, y: 40 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={mo ? { opacity: 0, y: 92, transition: { duration: 0.3 } } : { opacity: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <Grain motionOn={mo} opacity={0.1} />
      <div className="absolute inset-x-0 top-0 h-0">
        <Streak top={0} colour={AMBER} motionOn={mo} strength={0.7} />
      </div>
      <div className="relative flex h-full items-center justify-between gap-10 px-[96px]">
        <span className="min-w-0 truncate uppercase" style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 24, color: "#efe6d6", letterSpacing: "0.32em" }}>
          {model.tournamentName}
        </span>
        <span className="flex min-w-0 items-baseline gap-5">
          {model.lot > 0 && (
            <span className="shrink-0 uppercase" style={{ fontFamily: TITLE, fontSize: 15, color: lift(AMBER, 0.15), letterSpacing: "0.4em" }}>
              Lot {model.lot + 1}
            </span>
          )}
          <span className="min-w-0 truncate uppercase" style={{ fontFamily: DISPLAY, fontSize: 44, letterSpacing: "0.06em" }}>
            {model.notice ?? "Next player coming up"}
          </span>
        </span>
      </div>
    </motion.div>
  );
};

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const canvasRef = useEmbers(model, helpers, settings, true);
  const m = model.moment;
  const p = model.player;
  return (
    <Stage transparent>
      {/* Corner bug */}
      <div className="absolute left-16 top-12 flex items-center gap-4 px-5 py-2.5" style={{ background: "rgba(1,6,8,0.62)" }}>
        <span className="h-2 w-2 rounded-full bg-red-500" style={{ boxShadow: "0 0 10px rgba(239,68,68,0.8)" }} />
        <span className="uppercase" style={{ fontSize: 13, letterSpacing: "0.3em", color: "rgba(255,255,255,0.85)" }}>
          Live
        </span>
        <span className="h-4 w-px bg-white/25" />
        <span className="max-w-[560px] truncate uppercase" style={{ fontFamily: TITLE, fontSize: 15, color: "#efe6d6", letterSpacing: "0.32em" }}>
          {model.tournamentName}
        </span>
      </div>
      <AnimatePresence mode="wait">
        {m ? (
          m.kind === "sold" ? (
            <StreamSold key={`m${m.key}`} m={m} helpers={helpers} settings={settings} />
          ) : (
            <StreamUnsold key={`m${m.key}`} m={m} settings={settings} />
          )
        ) : p ? (
          <StreamLower key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
        ) : (
          <StreamBetween key="between" model={model} settings={settings} />
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />
    </Stage>
  );
};

const theme = { Room, Fullscreen, Stream } satisfies ThemeModule;
export default theme;
