import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import confetti from "canvas-confetti";
import type { Player, Team } from "@/types/auction";
import type { StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb, useConfetti } from "../../kit";
import { ArchOutline, Diya, Divider, Finial, GOLD, GOLD_SOFT, MAGENTA, MARIGOLD, Mandala, MehndiCorner, Petal, Rosette, SAFFRON, useArchClip } from "./ornaments";

/* ── Colour helpers ────────────────────────────────────────────────────── */

const channels = (hex: string) => rgb(hex).split(",").map((v) => Number(v.trim()));
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const mix = (hex: string, to: string, t: number) => {
  const a = channels(hex);
  const b = channels(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
/** A version of a team colour that reads on the maroon ground. */
export const glow = (hex: string) => (luminance(hex) < 0.42 ? mix(hex, "#ffffff", 0.42) : hex);
/** Text colour to put on a fill of this colour. */
export const inkOn = (hex: string) => (luminance(hex) > 0.62 ? "#2a0614" : "#fff8ea");

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

export const nameScale = (name: string) => {
  const n = (name || "").length;
  return n <= 14 ? 1 : n <= 18 ? 0.88 : n <= 23 ? 0.76 : 0.66;
};

const PETAL_COLOURS = [MARIGOLD, SAFFRON, MAGENTA, "#fb923c", GOLD_SOFT];

/* ── Fixed 1920×1080 stage, scaled to fit ──────────────────────────────── */

export const Stage1080 = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => {
  const calc = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        width: 1920,
        height: 1080,
        left: "50%",
        top: "50%",
        transform: `translate(-50%, -50%) scale(${s})`,
        transformOrigin: "50% 50%",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ── Arch portrait with an unfolding mandala ───────────────────────────── */

export const ArchPortrait = ({
  player,
  helpers,
  motionOn,
  mandala = true,
  className,
  style,
  initialsSize = "5em",
  accent,
}: {
  player: Player;
  helpers: StageHelpers;
  motionOn: boolean;
  mandala?: boolean;
  className?: string;
  style?: CSSProperties;
  initialsSize?: string;
  accent?: string;
}) => {
  const { def, clip } = useArchClip();
  return (
    <div className={`relative ${className ?? ""}`} style={style}>
      {def}
      {mandala && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-[44%]"
          style={{ width: "205%", aspectRatio: "1", x: "-50%", y: "-50%" }}
          initial={{ scale: 0.25, rotate: -140, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 1.15, ease: [0.16, 0.84, 0.3, 1] }}
        >
          <div className={`h-full w-full ${motionOn ? "ut-spin" : ""}`}>
            <Mandala className="h-full w-full" style={{ opacity: 0.42 }} />
          </div>
        </motion.div>
      )}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0, y: 34, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.18, ease: [0.2, 0.8, 0.25, 1] }}
      >
        {/* outer offset outline */}
        <ArchOutline className="absolute" style={{ inset: "-4.5%", width: "109%", height: "106%" }} color={GOLD} width={1} />
        <ArchOutline className="absolute" style={{ inset: "-8%", width: "116%", height: "110%" }} color={GOLD} width={1.2} dashed />
        <div className="absolute inset-0" style={{ clipPath: clip, WebkitClipPath: clip }}>
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 80% 60% at 50% 30%, ${accent ? `rgba(${rgb(accent)},0.5)` : "rgba(219,39,119,0.45)"}, transparent 70%), linear-gradient(180deg, #5a1230, #23081f)`,
            }}
          />
          <div className="absolute inset-0" style={{ fontSize: initialsSize }}>
            <PlayerPhoto
              player={player}
              src={helpers.photoUrl(player)}
              masked={helpers.masked(player)}
              initialsClassName="ut-display !font-normal !opacity-90 text-[#f6d58b] pt-[0.3em]"
            />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ background: "linear-gradient(0deg, rgba(30,5,18,0.85), transparent)" }} />
        </div>
        <ArchOutline className="absolute inset-0 h-full w-full" color={GOLD_SOFT} width={2.2} />
        <Finial className="absolute left-1/2" style={{ width: "9%", top: "-13%", transform: "translateX(-50%)" }} />
        {/* sill */}
        <div className="absolute left-[-9%] right-[-9%] bottom-[-3.5%] h-[3.5%]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD} 12%, ${GOLD_SOFT} 50%, ${GOLD} 88%, transparent)` }} />
        <div className="absolute left-[-4%] right-[-4%] bottom-[-6.5%] h-[1.4%]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD} 20%, ${GOLD} 80%, transparent)`, opacity: 0.6 }} />
      </motion.div>
    </div>
  );
};

/* ── Bid hit: marigold petals and a shockwave ──────────────────────────── */

const PetalBurst = ({ colour }: { colour: string }) => (
  <div className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
    <motion.div
      className="absolute rounded-full"
      style={{ width: "10em", height: "10em", left: "-5em", top: "-5em", border: `2px solid ${colour}` }}
      initial={{ scale: 0.4, opacity: 0.9 }}
      animate={{ scale: 2.3, opacity: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    />
    {Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
      const d = 9 + (i % 3) * 2.6;
      const deg = (a * 180) / Math.PI;
      return (
        <motion.div
          key={i}
          className="absolute"
          style={{ width: "1.5em", height: "1.1em", left: "-0.75em", top: "-0.55em" }}
          initial={{ x: 0, y: 0, rotate: deg, scale: 0.3, opacity: 1 }}
          animate={{ x: `${Math.cos(a) * d}em`, y: `${Math.sin(a) * d * 0.62}em`, rotate: deg + 120, scale: 1, opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.1, 0.7, 0.3, 1] }}
        >
          <Petal color={i % 4 === 0 ? colour : PETAL_COLOURS[i % PETAL_COLOURS.length]} className="h-full w-full" />
        </motion.div>
      );
    })}
  </div>
);

/* ── Leader plate: a ribbon in the leading team's colour ───────────────── */

export const LeaderPlate = ({ team, helpers, idleText = "Awaiting the first bid" }: { team: Team | null; helpers: StageHelpers; idleText?: string }) => {
  const c = team ? helpers.teamColour(team) : "#000000";
  return (
    <div className="relative h-[3.1em] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        {team ? (
          <motion.div
            key={team._id ?? team.name}
            className="ut-cart absolute inset-y-0 left-0 flex max-w-full items-center gap-[0.6em] pl-[0.5em] pr-[1.8em]"
            style={{ ["--ut-notch" as string]: "0.9em", background: `linear-gradient(90deg, ${c}, ${mix(c, "#2a0614", 0.35)})`, color: inkOn(c) }}
            initial={{ x: "-40%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "30%", opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span className="ml-[0.5em] flex h-[2.3em] w-[2.3em] flex-none items-center justify-center overflow-hidden rounded-full bg-[#fff3dc]" style={{ boxShadow: `0 0 0 2px ${GOLD}` }}>
              <img src={helpers.teamLogo(team)} alt="" className="h-full w-full object-cover" />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.62em] font-semibold uppercase leading-none tracking-[0.22em] opacity-80">Leading</span>
              <span className="block truncate text-[1.15em] font-semibold leading-tight">{team.name}</span>
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="none"
            className="absolute inset-y-0 left-0 flex items-center gap-[0.6em] text-[1em] italic text-[#f6d58b]/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Rosette className="h-[1.3em] w-[1.3em] opacity-70" />
            {idleText}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── The price, inside an ornate cartouche, with the dhol-beat pulse ───── */

export const PriceCartouche = ({
  model,
  helpers,
  settings,
  priceSize = "6em",
  showLeader = true,
  className,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  priceSize?: string;
  showLeader?: boolean;
  className?: string;
}) => {
  const leader = model.leadingTeam;
  const colour = glow(helpers.teamColour(leader));
  const controls = useAnimationControls();
  const pulse = model.pulse;
  useEffect(() => {
    if (!pulse || !settings.motionOn) return;
    if (pulse.direction === "up") {
      controls.start({ scale: [1, 1.13, 0.965, 1.045, 1], transition: { duration: 0.42, times: [0, 0.2, 0.45, 0.7, 1], ease: "easeOut" } });
    } else {
      controls.start({ scale: [1, 0.93, 1], y: [0, 6, 0], transition: { duration: 0.35 } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const bidding = model.currentBid > 0;
  return (
    <div className={`relative ${className ?? ""}`}>
      <div className="ut-cart relative p-[2px]" style={{ ["--ut-notch" as string]: "2.2em", background: `linear-gradient(90deg, ${GOLD}, ${GOLD_SOFT} 50%, ${GOLD})` }}>
        <div
          className="ut-cart relative overflow-hidden"
          style={{ ["--ut-notch" as string]: "2.15em", background: "radial-gradient(ellipse 70% 120% at 50% 0%, #6a1636, #2c0819 70%)" }}
        >
          <div className="ut-cart pointer-events-none absolute inset-[0.45em] border border-[#e8b64c]/40" style={{ ["--ut-notch" as string]: "1.85em" }}>
            <div className="ut-cart absolute inset-0" style={{ ["--ut-notch" as string]: "1.85em", boxShadow: "inset 0 0 0 1px rgba(232,182,76,0.35)" }} />
          </div>
          {pulse && settings.motionOn && pulse.direction === "up" && (
            <motion.div
              key={`f${pulse.key}`}
              className="pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(ellipse 60% 90% at 50% 55%, rgba(${rgb(colour)},0.55), transparent 70%)` }}
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            />
          )}
          <div className="relative flex flex-col items-center px-[3em] pb-[0.9em] pt-[0.85em] text-center">
            <div className="flex items-center gap-[0.6em] text-[0.78em] font-semibold uppercase tracking-[0.32em] text-[#f6d58b]/85">
              <span className="h-px w-[2.2em] bg-[#e8b64c]/60" />
              {bidding ? "Current bid" : "Opening at"}
              <span className="h-px w-[2.2em] bg-[#e8b64c]/60" />
            </div>
            <motion.div animate={controls} className="flex items-baseline justify-center gap-[0.25em] leading-none">
              <RollingNumber
                value={priceOf(model)}
                motionOn={settings.motionOn}
                className="ut-display ut-num"
                style={{
                  fontSize: priceSize,
                  lineHeight: 1.05,
                  color: bidding ? "#ffe3a3" : "rgba(255,243,220,0.82)",
                  textShadow: bidding ? `0 0 0.35em rgba(${rgb(colour)},0.55), 0 0.04em 0 #7a3a06` : "none",
                }}
              />
              <span className="ut-display text-[1.9em] text-[#e8b64c]">Pts</span>
            </motion.div>
          </div>
        </div>
      </div>
      <Rosette className="absolute left-0 top-1/2 h-[2.4em] w-[2.4em] -translate-x-1/2 -translate-y-1/2" />
      <Rosette className="absolute right-0 top-1/2 h-[2.4em] w-[2.4em] -translate-y-1/2 translate-x-1/2" />
      {pulse && settings.motionOn && pulse.direction === "up" && <PetalBurst key={`b${pulse.key}`} colour={colour} />}
      {showLeader && (
        <div className="mt-[0.9em]">
          <LeaderPlate team={leader} helpers={helpers} />
        </div>
      )}
    </div>
  );
};

/* ── Player heading: chips, name, base price ───────────────────────────── */

export const PlayerChips = ({ model, player }: { model: StageModel; player: Player }) => (
  <div className="flex flex-wrap items-center gap-[0.5em]">
    {model.serial !== null && <span className="ut-chip">No. {model.serial}</span>}
    {player.playerCategory && <span className="ut-chip">{player.playerCategory}</span>}
    {player.skill && <span className="ut-chip">{player.skill}</span>}
    {player.age ? <span className="ut-chip">{player.age} yrs</span> : null}
  </div>
);

export const StatRow = ({ model }: { model: StageModel }) => {
  const s = model.cricHeroes;
  if (!s) return null;
  const items: [string, string | number | null][] = [
    ["Matches", s.matches],
    ["Runs", s.runs],
    ["Wickets", s.wickets],
    ["Strike rate", s.strikeRate !== null ? Math.round(s.strikeRate) : null],
  ];
  return (
    <div className="flex flex-wrap gap-x-[1.6em] gap-y-[0.4em]">
      {items
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => (
          <div key={k} className="flex flex-col">
            <span className="ut-display ut-num text-[1.6em] leading-none text-[#ffe3a3]">{v}</span>
            <span className="text-[0.68em] font-semibold uppercase tracking-[0.2em] text-[#f6d58b]/60">{k}</span>
          </div>
        ))}
    </div>
  );
};

/* ── Team tile (room) ──────────────────────────────────────────────────── */

export const statusText = (helpers: StageHelpers, team: Team) => {
  const st = helpers.teamStatus(team);
  if (st.leading) return { text: "Leading", warn: false, st };
  if (st.squadFull) return { text: "Squad full", warn: true, st };
  if (st.overPurse) return { text: "Over purse", warn: true, st };
  if (st.overMaxBid) return { text: "Over max bid", warn: true, st };
  return { text: `Bid ${helpers.formatPts(st.nextBid)}`, warn: false, st };
};

export const TeamTile = ({ team, helpers, isHost, onBid, compact = false }: { team: Team; helpers: StageHelpers; isHost: boolean; onBid: () => void; compact?: boolean }) => {
  const { text, warn, st } = statusText(helpers, team);
  const c = helpers.teamColour(team);
  const g = glow(c);
  const max = team.maxPlayersPerTeam ?? 0;
  const count = team.playersCount ?? 0;
  const body = (
    <>
      <MehndiCorner className="pointer-events-none absolute right-1 top-1 h-7 w-7 rotate-90 opacity-50" />
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-full bg-[#fff3dc]" style={{ boxShadow: `0 0 0 2px ${st.leading ? g : "rgba(232,182,76,0.6)"}` }}>
          <img src={helpers.teamLogo(team)} alt="" className="h-full w-full object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.95rem] font-semibold leading-tight text-[#fff3dc]">{team.name}</div>
          <div className="ut-num truncate text-[0.74rem] text-[#f6d58b]/65">
            {compact ? `${st.slotsLeft} slots left` : `${count}${max ? `/${max}` : ""} players · ${st.slotsLeft} slots left`}
          </div>
        </div>
      </div>
      <div className={`mt-2 flex items-baseline justify-between gap-2 ${compact ? "" : "sm:mt-2.5"}`}>
        <span className="ut-num text-[1.05rem] font-semibold text-[#ffe3a3]">
          {helpers.formatPts(team.remainingBudget ?? 0)} <span className="text-[0.7rem] font-medium text-[#f6d58b]/60">Pts left</span>
        </span>
        {(isHost || st.leading) && (
          <span
            className="ut-num truncate rounded-full px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.08em]"
            style={
              st.leading
                ? { background: c, color: inkOn(c) }
                : warn
                  ? { color: "#fda4af", border: "1px solid rgba(253,164,175,0.45)" }
                  : { color: "#fff3dc", border: "1px solid rgba(232,182,76,0.45)" }
            }
          >
            {text}
          </span>
        )}
      </div>
      <div className="ut-bar mt-2">
        <span style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, st.purseShare))})`, background: `linear-gradient(90deg, ${MARIGOLD}, ${g})` }} />
      </div>
    </>
  );
  const style = { ["--tc" as string]: g, ["--tc-rgb" as string]: rgb(g) } as CSSProperties;
  const muted = isHost && warn;
  return isHost ? (
    <button type="button" onClick={onBid} className="ut-tile p-3" data-leading={st.leading} data-muted={muted} style={style} aria-label={`Bid for ${team.name}: ${text}`}>
      {body}
    </button>
  ) : (
    <div className="ut-tile p-3" data-leading={st.leading} style={style}>
      {body}
    </div>
  );
};

/* ── Bid feed ──────────────────────────────────────────────────────────── */

export const BidFeed = ({ model, helpers, max = 7 }: { model: StageModel; helpers: StageHelpers; max?: number }) => (
  <div className="ut-panel rounded-2xl p-4">
    <MehndiCorner className="pointer-events-none absolute left-1.5 top-1.5 h-8 w-8 opacity-60" />
    <MehndiCorner className="pointer-events-none absolute bottom-1.5 right-1.5 h-8 w-8 rotate-180 opacity-60" />
    <div className="ut-display text-center text-[1.35rem] text-[#f6d58b]">Bids</div>
    <Divider className="mx-auto mb-3 mt-1 h-3 w-40" />
    {model.feed.length === 0 ? (
      <div className="py-6 text-center text-sm italic text-[#fff3dc]/50">The first bid opens the lot</div>
    ) : (
      <ul className="space-y-1.5">
        <AnimatePresence initial={false}>
          {model.feed.slice(0, max).map((b, i) => {
            const c = glow(helpers.teamColour({ name: b.teamName, _id: b.teamId }));
            return (
              <motion.li
                key={b.key}
                layout="position"
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.9 - i * 0.1), x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 ${i === 0 ? "bg-[#e8b64c]/10 py-2" : "py-1"}`}
              >
                <span className="h-2.5 w-2.5 flex-none rotate-45 rounded-[2px]" style={{ background: c }} />
                <span className={`min-w-0 flex-1 truncate ${i === 0 ? "font-semibold text-[#fff3dc]" : "text-[#fff3dc]/80"} text-sm`}>{b.teamName}</span>
                <span className={`ut-num ${i === 0 ? "ut-display text-lg text-[#ffe3a3]" : "text-sm font-semibold text-[#f6d58b]/80"}`}>{helpers.formatPts(b.amount)}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    )}
  </div>
);

/* ── Countdown ring ────────────────────────────────────────────────────── */

export const CountdownRing = ({ countdown, size = 44 }: { countdown: { secondsLeft: number; total: number }; size?: number }) => {
  const frac = countdown.total > 0 ? Math.max(0, Math.min(1, countdown.secondsLeft / countdown.total)) : 0;
  const r = 18;
  const circ = 2 * Math.PI * r;
  const low = countdown.secondsLeft <= 5;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }} aria-label={`${countdown.secondsLeft} seconds left`}>
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r={r} fill="rgba(30,6,18,0.6)" stroke="rgba(232,182,76,0.25)" strokeWidth="3" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={low ? MAGENTA : SAFFRON} strokeWidth="3" strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} strokeLinecap="round" />
      </svg>
      <span className="ut-num absolute inset-0 flex items-center justify-center text-[0.8rem] font-semibold" style={{ color: low ? "#fda4af" : "#fff3dc", fontSize: size * 0.32 }}>
        {countdown.secondsLeft}
      </span>
    </div>
  );
};

/* ── Celebrations: fireworks and petal shower ──────────────────────────── */

type Fire = (o: Record<string, unknown>) => void;
let petalShape: unknown = null;
const getPetal = () => {
  if (petalShape) return petalShape;
  try {
    const shaper = (confetti as unknown as { shapeFromPath?: (o: { path: string }) => unknown }).shapeFromPath;
    if (shaper) petalShape = shaper({ path: "M0 0 C4 -7 13 -8 22 0 C13 8 4 7 0 0 Z" });
  } catch {
    petalShape = null;
  }
  return petalShape;
};

const firework = (fire: Fire, x: number, y: number, colors: string[], count = 55, power = 26) =>
  fire({ particleCount: count, spread: 360, startVelocity: power, gravity: 0.65, decay: 0.915, ticks: 120, scalar: 0.85, origin: { x, y }, colors, shapes: ["circle"] });

const petals = (fire: Fire, x: number, count = 60) => {
  const p = getPetal();
  fire({
    particleCount: count,
    angle: 270,
    spread: 110,
    startVelocity: 9,
    gravity: 0.42,
    drift: 0,
    decay: 0.94,
    ticks: 380,
    scalar: 1.5,
    origin: { x, y: -0.06 },
    colors: [MARIGOLD, SAFFRON, "#fb923c", MAGENTA],
    shapes: p ? [p] : ["circle"],
    flat: false,
  });
};

export const useCelebration = (model: StageModel, helpers: StageHelpers, settings: StageSettings, scale: "full" | "lite" = "full") => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const team = glow(helpers.teamColour(m.team));
    const colors = [MARIGOLD, SAFFRON, MAGENTA, GOLD_SOFT, "#ffffff", team];
    const ts: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => ts.push(setTimeout(fn, ms));
    const lite = scale === "lite";
    at(120, () => petals(fire, 0.28, lite ? 35 : 60));
    at(260, () => petals(fire, 0.72, lite ? 35 : 60));
    at(380, () => firework(fire, 0.2, 0.3, colors, lite ? 40 : 60));
    at(760, () => firework(fire, 0.8, 0.26, colors, lite ? 40 : 60));
    if (m.record) {
      at(1150, () => firework(fire, 0.5, 0.18, [GOLD, GOLD_SOFT, SAFFRON, "#ffffff"], lite ? 70 : 110, 32));
      at(1500, () => firework(fire, 0.12, 0.48, colors, lite ? 40 : 60));
      at(1800, () => firework(fire, 0.88, 0.46, colors, lite ? 40 : 60));
      at(2100, () => petals(fire, 0.5, lite ? 50 : 90));
      at(2500, () => firework(fire, 0.35, 0.22, colors, lite ? 50 : 80, 30));
      at(2750, () => firework(fire, 0.65, 0.22, colors, lite ? 50 : 80, 30));
      at(3200, () => firework(fire, 0.5, 0.3, [GOLD, GOLD_SOFT, "#ffffff", MARIGOLD], lite ? 90 : 150, 38));
    }
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

/* ── SOLD / UNSOLD title card (room and fullscreen) ────────────────────── */

export const MomentCard = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const m = model.moment;
  if (!m) return null;
  const sold = m.kind === "sold";
  const team = sold ? m.team : null;
  const tc = sold ? helpers.teamColour(team) : "#6b6480";
  const tg = glow(tc);
  const record = sold && m.record;
  const shake = settings.screenShake && settings.motionOn && sold;
  return (
    <motion.div
      key={m.key}
      className="absolute inset-0 flex items-center justify-center overflow-hidden"
      style={{
        background: sold
          ? `radial-gradient(ellipse 60% 55% at 50% 46%, rgba(${rgb(tc)},0.34), transparent 70%), radial-gradient(ellipse at 50% 50%, rgba(58,10,28,0.97), rgba(16,4,12,0.985) 75%)`
          : "radial-gradient(ellipse at 50% 45%, rgba(30,24,52,0.97), rgba(8,6,16,0.985) 75%)",
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
      transition={{ duration: 0.35 }}
    >
      {record && (
        <div className="pointer-events-none absolute left-1/2 top-[46%] h-[160em] w-[160em] -translate-x-1/2 -translate-y-1/2">
          <div className={`ut-rays h-full w-full ${settings.motionOn ? "ut-spin-slow" : ""}`} />
        </div>
      )}
      {sold && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-[44%]"
          style={{ width: record ? "64em" : "54em", height: record ? "64em" : "54em", x: "-50%", y: "-50%" }}
          initial={{ scale: 0.2, rotate: -160, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 1.3, ease: [0.16, 0.84, 0.3, 1] }}
        >
          <div className={`h-full w-full ${settings.motionOn ? "ut-spin-rev" : ""}`}>
            <Mandala className="h-full w-full" style={{ opacity: 0.5 }} bloom={tg} />
          </div>
        </motion.div>
      )}

      <motion.div
        className="relative flex flex-col items-center px-[1.5em] text-center"
        animate={shake ? { x: [0, -14, 11, -7, 4, 0], y: [0, 4, -3, 2, 0, 0] } : undefined}
        transition={{ duration: 0.45, delay: 0.42 }}
      >
        {record && (
          <motion.div
            className="mb-[2.2em] flex flex-col items-center"
            initial={{ y: -30, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ delay: 0.9, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span className="ut-display text-[1.7em] leading-none text-[#f9a8d4]" lang="hi">
              ऐतिहासिक
            </span>
            <div
              className="ut-cart mt-[0.35em] px-[2.4em] py-[0.35em]"
              style={{ ["--ut-notch" as string]: "1.1em", background: `linear-gradient(90deg, ${MAGENTA}, #9d174d 50%, ${MAGENTA})`, boxShadow: "none" }}
            >
              <span className="ut-display text-[2.2em] uppercase tracking-[0.18em] text-[#fff3dc]">Record sale</span>
            </div>
          </motion.div>
        )}

        {sold ? (
          <motion.div
            className="relative"
            style={{ width: "12.5em", height: "15.5em" }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
          >
            <ArchPortrait player={m.player} helpers={helpers} motionOn={settings.motionOn} mandala={false} className="h-full w-full" initialsSize="4em" accent={tc} />
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Diya lit={false} size="8.5em" />
          </motion.div>
        )}

        {/* the cartouche */}
        <motion.div
          className="relative z-10"
          style={{ marginTop: sold ? "-2.2em" : "0.8em" }}
          initial={sold ? { scale: 1.9, opacity: 0, rotate: -4 } : { opacity: 0, y: 12 }}
          animate={sold ? { scale: 1, opacity: 1, rotate: 0 } : { opacity: 1, y: 0 }}
          transition={sold ? { type: "spring", damping: 13, stiffness: 230, delay: 0.3 } : { duration: 0.7, delay: 0.25 }}
        >
          <div
            className="ut-cart p-[3px]"
            style={{ ["--ut-notch" as string]: "2.6em", background: sold ? `linear-gradient(90deg, ${GOLD}, ${GOLD_SOFT} 50%, ${GOLD})` : "rgba(200,194,220,0.35)" }}
          >
            <div
              className="ut-cart relative px-[3.6em] py-[0.25em]"
              style={{
                ["--ut-notch" as string]: "2.5em",
                background: sold ? `radial-gradient(ellipse 80% 140% at 50% 0%, ${mix(tc, "#4a0c22", 0.45)}, #2a0716 75%)` : "linear-gradient(180deg, #2a2440, #17132a)",
              }}
            >
              <div className="ut-cart pointer-events-none absolute inset-[0.4em]" style={{ ["--ut-notch" as string]: "2.2em", boxShadow: `inset 0 0 0 1px ${sold ? "rgba(246,213,139,0.5)" : "rgba(200,194,220,0.25)"}` }} />
              <span className={`ut-display relative block text-[5.6em] uppercase leading-[1.15] tracking-[0.08em] ${sold ? "text-[#ffe3a3]" : "text-[#d9d3e8]/80"}`} style={sold ? { textShadow: "0 0.04em 0 #7a3a06, 0 0 0.4em rgba(249,115,22,0.45)" } : undefined}>
                {sold ? "Sold" : "Unsold"}
              </span>
            </div>
          </div>
          {sold && (
            <>
              <Rosette className="absolute left-0 top-1/2 h-[3em] w-[3em] -translate-x-1/2 -translate-y-1/2" />
              <Rosette className="absolute right-0 top-1/2 h-[3em] w-[3em] -translate-y-1/2 translate-x-1/2" />
            </>
          )}
        </motion.div>

        <motion.div
          className="ut-display ut-balance mt-[0.45em] max-w-[16em] text-[2.9em] leading-[1.08] text-[#fff3dc]"
          style={{ fontSize: `${3.4 * nameScale(m.player.name)}em`, opacity: sold ? 1 : 0.85 }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: sold ? 1 : 0.85, y: 0 }}
          transition={{ delay: sold ? 0.55 : 0.4, duration: 0.45 }}
        >
          {m.player.name}
        </motion.div>

        {sold ? (
          <motion.div
            className="mt-[0.7em] flex flex-wrap items-center justify-center gap-x-[0.8em] gap-y-[0.5em]"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.45 }}
          >
            <span className="text-[1.15em] italic text-[#f6d58b]/75">to</span>
            {team && (
              <span className="ut-cart flex items-center gap-[0.55em] py-[0.35em] pl-[0.5em] pr-[1.6em]" style={{ ["--ut-notch" as string]: "0.9em", background: `linear-gradient(90deg, ${tc}, ${mix(tc, "#2a0614", 0.35)})`, color: inkOn(tc) }}>
                <span className="ml-[0.5em] flex h-[2.1em] w-[2.1em] flex-none overflow-hidden rounded-full bg-[#fff3dc]" style={{ boxShadow: `0 0 0 2px ${GOLD}` }}>
                  <img src={helpers.teamLogo(team)} alt="" className="h-full w-full object-cover" />
                </span>
                <span className="max-w-[14em] truncate text-[1.35em] font-semibold">{team.name}</span>
              </span>
            )}
            <span className="text-[1.15em] italic text-[#f6d58b]/75">for</span>
            <span className="ut-display ut-num text-[3.3em] leading-none text-[#ffe3a3]" style={{ textShadow: "0 0 0.4em rgba(249,115,22,0.45)" }}>
              {helpers.formatPts(m.amount)} <span className="text-[0.55em] text-[#e8b64c]">Pts</span>
            </span>
          </motion.div>
        ) : (
          <motion.div className="mt-[0.5em] text-[1.15em] text-[#d9d3e8]/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            Not sold this round
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
};

export { ArchOutline, Diya, Divider, Mandala, MehndiCorner, Rosette };
