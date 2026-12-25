import { Fragment, useEffect, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { BidPulse, StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, initials, rgb, useConfetti } from "../../kit";
import { ACCENT, EASE_OUT, EASE_SOFT, glowable, mix, nameScale, priceOf, readable } from "./util";
import type { SkyMode } from "./Sky";

type Base = { model: StageModel; helpers: StageHelpers; settings: StageSettings };

/** What the sky should be doing for this model. */
export const skyFor = (model: StageModel, helpers: StageHelpers): { tint: string | null; mode: SkyMode } => {
  const m = model.moment;
  if (m?.kind === "sold") return { tint: helpers.teamColour(m.team), mode: m.record ? "gold" : "bloom" };
  if (m?.kind === "unsold") return { tint: null, mode: "dim" };
  return { tint: model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null, mode: "calm" };
};

/* ── Small pieces ─────────────────────────────────────────────────────── */

export const Mark = ({ size = 34 }: { size?: number }) => (
  <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden>
    <span
      className="absolute inset-0 rounded-full"
      style={{
        background: `conic-gradient(from 210deg, rgba(94,234,212,0.95), rgba(139,92,246,0.9), rgba(244,114,182,0.85), rgba(94,234,212,0.95))`,
        filter: "blur(0.5px)",
      }}
    />
    <span className="absolute rounded-full" style={{ inset: size * 0.18, background: "#070a16", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)" }} />
    <span className="absolute rounded-full" style={{ inset: size * 0.36, background: "radial-gradient(circle at 35% 30%, #ecfeff, rgba(94,234,212,0.7) 60%, transparent)" }} />
  </span>
);

export const LiveDot = () => <span className="aur-live-dot inline-block h-1.5 w-1.5 rounded-full" style={{ background: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }} />;

export const Countdown = ({ countdown, size = 40 }: { countdown: StageModel["countdown"]; size?: number }) => {
  if (!countdown) return null;
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const frac = countdown.total > 0 ? Math.max(0, Math.min(1, countdown.secondsLeft / countdown.total)) : 0;
  const urgent = countdown.secondsLeft <= 5;
  const stroke = urgent ? "#fda4af" : ACCENT;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} title={`${countdown.secondsLeft} seconds left`}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={2} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="aur-num font-semibold" style={{ fontSize: size * 0.34, color: urgent ? "#fecdd3" : "var(--aur-ink)" }}>
        {countdown.secondsLeft}
      </span>
    </span>
  );
};

/** Initials on a quiet aurora, for players without a photo. */
const Monogram = ({ name, fontSize }: { name: string; fontSize: number | string }) => (
  <div className="absolute inset-0 flex items-center justify-center overflow-hidden" style={{ background: "#0a0f22" }}>
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(70% 55% at 25% 20%, rgba(94,234,212,0.35), transparent 70%), radial-gradient(70% 60% at 85% 85%, rgba(139,92,246,0.45), transparent 70%), radial-gradient(50% 40% at 70% 30%, rgba(244,114,182,0.18), transparent 70%)",
      }}
    />
    <div className="absolute rounded-full border border-white/15" style={{ width: "62%", aspectRatio: "1" }} />
    <div className="absolute rounded-full border border-white/[0.07]" style={{ width: "82%", aspectRatio: "1" }} />
    <span className="aur-display relative font-extralight uppercase tracking-[0.06em] text-white/90" style={{ fontSize }}>
      {initials(name)}
    </span>
  </div>
);

/**
 * The player's photo. On arrival a pre-blurred copy sits on top and fades out,
 * so the face "comes into focus" without ever animating a blur.
 */
export const PhotoReveal = ({ player, helpers, motionOn, monogramSize }: { player: Player; helpers: StageHelpers; motionOn: boolean; monogramSize: number | string }) => {
  const src = helpers.photoUrl(player);
  const masked = helpers.masked(player);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: "inherit" }}>
      {src ? <PlayerPhoto player={player} src={src} masked={masked} /> : <Monogram name={player.name} fontSize={monogramSize} />}
      {src && !masked && motionOn && (
        <motion.img
          src={src}
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-top"
          style={{ filter: "blur(22px) saturate(120%)", scale: 1.12 }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 0.35, duration: 1.3, ease: "easeOut" }}
        />
      )}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(4,6,13,0) 55%, rgba(4,6,13,0.55) 100%)" }} />
      <div className="absolute inset-0" style={{ borderRadius: "inherit", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.25)" }} />
    </div>
  );
};

/** A soft light ripple across the glass on every bid, plus a sheen. */
export const BidLight = ({ pulse, colour, motionOn, origin = ["30%", "42%"] }: { pulse: BidPulse | null; colour: string; motionOn: boolean; origin?: [string, string] }) => {
  if (!pulse || !motionOn) return null;
  const up = pulse.direction === "up";
  const c = rgb(up ? glowable(colour) : "#94a3b8");
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: "inherit" }}>
      <motion.div
        key={`f${pulse.key}`}
        className="absolute inset-0"
        style={{ background: `radial-gradient(70% 80% at ${origin[0]} ${origin[1]}, rgba(${c},${up ? 0.34 : 0.18}), transparent 72%)` }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 1.3, ease: "easeOut" }}
      />
      <motion.div
        key={`r${pulse.key}`}
        className="aur-ripple"
        style={{
          left: origin[0],
          top: origin[1],
          width: "170%",
          aspectRatio: "1",
          marginLeft: "-85%",
          marginTop: "-85%",
          background: `radial-gradient(circle, rgba(${c},0) 40%, rgba(${c},0.42) 47%, rgba(255,255,255,0.32) 49%, rgba(${c},0.12) 52%, rgba(${c},0) 58%)`,
        }}
        initial={{ scale: 0.12, opacity: 1 }}
        animate={{ scale: 1.15, opacity: 0 }}
        transition={{ duration: 1.15, ease: [0.2, 0.7, 0.3, 1] }}
      />
      {up && (
        <motion.div key={`s${pulse.key}`} className="aur-sheen" initial={{ x: "-120%" }} animate={{ x: "320%" }} transition={{ duration: 0.85, ease: [0.3, 0.6, 0.3, 1] }} />
      )}
    </div>
  );
};

/** The price, rolling digit by digit, with a small lift on each bid. */
export const PriceFigure = ({ model, settings, fontSize, ptsSize }: Omit<Base, "helpers"> & { fontSize: string | number; ptsSize: string | number }) => {
  const controls = useAnimationControls();
  const pk = model.pulse?.key;
  useEffect(() => {
    if (!model.pulse || !settings.motionOn) return;
    controls.start({ scale: [model.pulse.direction === "up" ? 1.05 : 0.97, 1], transition: { duration: 0.38, ease: EASE_OUT } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pk]);
  return (
    <motion.div animate={controls} className="flex origin-left items-baseline gap-[0.18em]" style={{ fontSize }}>
      <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="aur-num font-semibold leading-[0.95] tracking-[-0.035em] text-white" />
      <span className="aur-display font-light text-[color:var(--aur-ink-3)]" style={{ fontSize: ptsSize }}>
        Pts
      </span>
    </motion.div>
  );
};

/** Who is leading. Slides when the leader changes. */
export const LeaderLine = ({ model, helpers, height, logo, nameSize }: Omit<Base, "settings"> & { height: number; logo: number; nameSize: string | number }) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <div className="relative overflow-hidden" style={{ height }}>
      <AnimatePresence initial={false}>
        <motion.div
          key={leader?._id ?? "none"}
          className="absolute inset-0 flex items-center gap-3"
          initial={{ y: "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-70%", opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        >
          {leader ? (
            <>
              <span className="relative shrink-0 rounded-full p-[2px]" style={{ background: `linear-gradient(140deg, ${readable(colour)}, rgba(255,255,255,0.15))` }}>
                <img src={helpers.teamLogo(leader)} alt="" className="rounded-full bg-[#0a0e1c] object-cover" style={{ width: logo, height: logo }} />
              </span>
              <span className="min-w-0">
                <span className="aur-eyebrow block" style={{ color: readable(colour), opacity: 0.85 }}>
                  Leading
                </span>
                <span className="aur-display block truncate font-semibold leading-tight" style={{ fontSize: nameSize }}>
                  {leader.name}
                </span>
              </span>
            </>
          ) : (
            <span className="aur-display font-light text-[color:var(--aur-ink-2)]" style={{ fontSize: nameSize }}>
              Awaiting the first bid
            </span>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

/** A glow line along the top edge of a panel in the leader's colour. */
export const EdgeGlow = ({ colour }: { colour: string | null }) => (
  <AnimatePresence initial={false}>
    <motion.div
      key={colour ?? "none"}
      className="pointer-events-none absolute inset-x-10 top-0 h-px"
      style={{ background: `linear-gradient(90deg, transparent, ${colour ? readable(colour) : "rgba(255,255,255,0.35)"}, transparent)` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.9 }}
    />
  </AnimatePresence>
);

export const Feed = ({ model, helpers, rows, size = "md" }: Omit<Base, "settings"> & { rows: number; size?: "md" | "lg" }) => {
  const items = model.feed.slice(0, rows);
  const lg = size === "lg";
  return (
    <ul className="flex flex-col gap-1.5">
      <AnimatePresence initial={false}>
        {items.map((b, i) => {
          const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
          return (
            <motion.li
              key={b.key}
              layout="position"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.1), y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="flex items-center gap-3 rounded-xl px-3"
              style={{
                height: lg ? 46 : 38,
                background: i === 0 ? `linear-gradient(90deg, rgba(${rgb(glowable(c))},0.18), rgba(255,255,255,0.03))` : "transparent",
              }}
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: readable(c), boxShadow: i === 0 ? `0 0 10px ${readable(c)}` : undefined }} />
              <span className={`min-w-0 flex-1 truncate font-semibold ${lg ? "text-[17px]" : "text-sm"}`}>{b.teamName}</span>
              <span className={`aur-num font-semibold ${lg ? "text-[19px]" : "text-[15px]"}`}>{helpers.formatPts(b.amount)}</span>
            </motion.li>
          );
        })}
      </AnimatePresence>
      {!items.length && <li className="px-3 text-sm text-[color:var(--aur-ink-3)]">Bids will appear here.</li>}
    </ul>
  );
};

/* ── Team tile ────────────────────────────────────────────────────────── */

export const statusText = (helpers: StageHelpers, team: Team) => {
  const st = helpers.teamStatus(team);
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const label = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  return { st, warn: warn && !st.leading, label };
};

export const TeamTile = ({ team, helpers, isHost, onBid, size = "md" }: { team: Team; helpers: StageHelpers; isHost: boolean; onBid?: () => void; size?: "md" | "lg" }) => {
  const { st, warn, label } = statusText(helpers, team);
  const colour = helpers.teamColour(team);
  const lg = size === "lg";
  const cls = `aur-tile ${st.leading ? "is-leading" : ""} ${isHost && warn ? "is-warn" : ""}`;
  const style = { ["--c" as string]: rgb(glowable(colour)) } as CSSProperties;
  const body = (
    <>
      <div className="flex min-w-0 items-center gap-2.5">
        <img src={helpers.teamLogo(team)} alt="" className="shrink-0 rounded-full bg-[#0a0e1c] object-cover" style={{ width: lg ? 34 : 30, height: lg ? 34 : 30, boxShadow: `0 0 0 1.5px ${readable(colour)}` }} />
        <span className={`min-w-0 flex-1 truncate font-bold ${lg ? "text-[15px]" : "text-[13px]"}`}>{team.name}</span>
        {st.leading && !isHost && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: readable(colour), boxShadow: `0 0 10px ${readable(colour)}` }} title="Leading" />}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`aur-num font-semibold leading-none ${lg ? "text-[24px]" : "text-[17px]"}`}>{helpers.formatPts(team.remainingBudget ?? 0)}</span>
        <span className={`font-semibold text-[color:var(--aur-ink-3)] ${lg ? "text-xs" : "text-[10px]"}`}>Pts</span>
        <span className={`ml-auto whitespace-nowrap font-semibold text-[color:var(--aur-ink-2)] ${lg ? "text-sm" : "text-[11px]"}`}>
          {st.slotsLeft} {st.slotsLeft === 1 ? "slot" : "slots"}
        </span>
      </div>
      <div className="aur-bar">
        <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})`, background: `linear-gradient(90deg, ${mix(readable(colour), "#ffffff", 0.1)}, ${readable(colour)})` }} />
      </div>
      {isHost && (
        <div
          className="-mx-1 mt-0.5 flex h-7 items-center justify-center rounded-lg text-[12px] font-bold"
          style={
            st.leading
              ? { background: `rgba(${rgb(glowable(colour))},0.22)`, color: readable(colour) }
              : warn
                ? { background: "rgba(253,164,175,0.1)", color: "#fda4af" }
                : { background: "rgba(255,255,255,0.08)", color: "var(--aur-ink)" }
          }
        >
          {label}
        </div>
      )}
    </>
  );
  if (isHost) {
    return (
      <button type="button" className={cls} style={style} onClick={onBid} aria-label={`${team.name}: ${label}`}>
        {body}
      </button>
    );
  }
  return (
    <div className={cls} style={style}>
      {body}
    </div>
  );
};

/* ── Player details ───────────────────────────────────────────────────── */

export const Chips = ({ model, player, big = false }: { model: StageModel; player: Player; big?: boolean }) => {
  const items = [
    model.serial !== null ? `No. ${model.serial}` : null,
    player.playerCategory ? `Category ${player.playerCategory}` : null,
    player.skill || null,
    player.age ? `${player.age} yrs` : null,
  ].filter(Boolean) as string[];
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className="aur-chip" style={big ? { height: 36, padding: "0 16px", fontSize: 15 } : undefined}>
          {t}
        </span>
      ))}
    </div>
  );
};

export const StatsRow = ({ model, big = false }: { model: StageModel; big?: boolean }) => {
  const s = model.cricHeroes;
  if (!s) return null;
  const cells: [string, string][] = [
    ["Matches", s.matches != null ? String(s.matches) : "–"],
    ["Runs", s.runs != null ? s.runs.toLocaleString("en-IN") : "–"],
    ["Wickets", s.wickets != null ? String(s.wickets) : "–"],
    ["Strike rate", s.strikeRate != null ? s.strikeRate.toFixed(1) : "–"],
  ];
  return (
    <div className="grid grid-cols-4 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10">
      {cells.map(([k, v]) => (
        <div key={k} className={`bg-[#0b1024]/70 ${big ? "px-5 py-4" : "px-3 py-2.5"}`}>
          <div className={`aur-num font-semibold leading-none ${big ? "text-[34px]" : "text-[clamp(17px,1.5vw,26px)]"}`}>{v}</div>
          <div className="aur-eyebrow mt-1.5" style={{ fontSize: big ? 11 : 9.5, letterSpacing: "0.18em" }}>
            {k}
          </div>
        </div>
      ))}
    </div>
  );
};

/** Base price, bid count and how far the price has climbed. */
export const LotSummary = ({ model, helpers, big = false }: Omit<Base, "settings"> & { big?: boolean }) => {
  const rise = model.currentBid > 0 && model.openingBid > 0 ? Math.round((model.currentBid / model.openingBid - 1) * 100) : null;
  const cells: [string, string, string][] = [
    ["Base price", helpers.formatPts(model.openingBid), "Pts"],
    ["Bids", String(model.feed.length), ""],
    ["Above base", rise === null ? "–" : `+${rise}`, rise === null ? "" : "%"],
  ];
  return (
    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10">
      {cells.map(([k, v, u]) => (
        <div key={k} className={`bg-[#0b1024]/70 ${big ? "px-5 py-4" : "px-3 py-2.5 lg:px-4 lg:py-3"}`}>
          <div className="flex items-baseline gap-1">
            <span className={`aur-num font-semibold leading-none ${big ? "text-[34px]" : "text-[clamp(17px,1.5vw,28px)]"}`}>{v}</span>
            {u && <span className={`font-semibold text-[color:var(--aur-ink-3)] ${big ? "text-sm" : "text-[11px]"}`}>{u}</span>}
          </div>
          <div className="aur-eyebrow mt-1.5" style={{ fontSize: big ? 11 : 9.5, letterSpacing: "0.18em" }}>
            {k}
          </div>
        </div>
      ))}
    </div>
  );
};

/** The player's name, words rising one after another. */
export const PlayerName = ({ name, fontSize, delay = 0.45, className = "" }: { name: string; fontSize: string; delay?: number; className?: string }) => {
  const words = name.split(/\s+/).filter(Boolean);
  return (
    <h1 className={`aur-display font-semibold leading-[1.02] tracking-[-0.025em] [overflow-wrap:anywhere] ${className}`} style={{ fontSize: `calc(${fontSize} * ${nameScale(name)})` }}>
      {words.map((w, i) => (
        <Fragment key={`${w}${i}`}>
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span className="inline-block" initial={{ y: "105%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: delay + i * 0.09, duration: 0.8, ease: EASE_OUT }}>
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </h1>
  );
};

export const Rise = ({ delay, children, className, y = 14 }: { delay: number; children: ReactNode; className?: string; y?: number }) => (
  <motion.div className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.7, ease: EASE_SOFT }}>
    {children}
  </motion.div>
);

/* ── SOLD / UNSOLD ────────────────────────────────────────────────────── */

const useMomentConfetti = (model: StageModel, helpers: StageHelpers, settings: StageSettings, origin: { x: number; y: number }) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const c = glowable(helpers.teamColour(m.team));
    const colors = m.record ? ["#fde68a", "#fbbf24", "#fff7d6", "#ffffff", "#f59e0b"] : [c, mix(c, "#ffffff", 0.5), "#ffffff", ACCENT];
    const fine = { shapes: ["circle"], scalar: 0.55, gravity: 0.5, decay: 0.935, ticks: 340, colors };
    const timers = [
      setTimeout(() => fire({ ...fine, particleCount: m.record ? 70 : 90, spread: 120, startVelocity: 30, origin }), 420),
    ];
    if (m.record) {
      timers.push(
        setTimeout(() => {
          fire({ ...fine, particleCount: 40, angle: 60, spread: 55, startVelocity: 48, origin: { x: 0, y: 0.75 } });
          fire({ ...fine, particleCount: 40, angle: 120, spread: 55, startVelocity: 48, origin: { x: 1, y: 0.75 } });
        }, 700),
      );
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

/**
 * The SOLD / UNSOLD title card for the Room and Fullscreen. The sky itself
 * blooms in the buyer's colour (or turns gold); this draws the veil, the
 * centre bloom and the words.
 */
export const MomentLayer = ({ model, helpers, settings, contained = false }: Base & { contained?: boolean }) => {
  const m = model.moment;
  const canvasRef = useMomentConfetti(model, helpers, settings, { x: 0.5, y: 0.58 });
  const pos = contained ? "absolute" : "fixed";
  const sold = m?.kind === "sold";
  const colour = sold && m ? glowable(helpers.teamColour(m.team)) : "#94a3b8";
  const record = sold && m?.kind === "sold" && m.record;
  const bloom = record ? "251,191,36" : rgb(colour);
  const sz = contained
    ? { title: "230px", name: "68px", team: "36px", logo: 64, eyebrow: 15, amount: "40px", gap: 28 }
    : { title: "clamp(84px, 14vw, 250px)", name: "clamp(28px, 4.2vw, 76px)", team: "clamp(18px, 2vw, 38px)", logo: 52, eyebrow: 12, amount: "clamp(20px, 2.3vw, 42px)", gap: 20 };
  return (
    <>
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className={`${pos} inset-0 z-[60] flex items-center justify-center overflow-hidden px-6`}
            style={{ pointerEvents: "none" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="absolute inset-0" style={{ background: sold ? "rgba(3,5,12,0.42)" : "rgba(3,5,12,0.55)" }} />
            {sold && (
              <motion.div
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{ width: "150vmax", height: "150vmax", marginLeft: "-75vmax", marginTop: "-75vmax", background: `radial-gradient(circle, rgba(${bloom},0.5) 0%, rgba(${bloom},0.18) 22%, rgba(${bloom},0) 45%)` }}
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.8, ease: EASE_OUT }}
              />
            )}
            <motion.div
              className="relative flex w-full max-w-[1500px] flex-col items-center text-center"
              animate={sold && settings.screenShake && settings.motionOn ? { x: [0, -5, 4, -2, 1, 0] } : undefined}
              transition={{ duration: 0.5, delay: 0.55 }}
            >
              {record && (
                <motion.div className="mb-2 flex items-center gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.8, ease: EASE_OUT }}>
                  <span className="h-px w-16" style={{ background: "linear-gradient(90deg, transparent, #fde68a)" }} />
                  <span className="aur-eyebrow aur-gold-text" style={{ fontSize: sz.eyebrow + 2, letterSpacing: "0.4em" }}>
                    Record sale
                  </span>
                  <span className="h-px w-16" style={{ background: "linear-gradient(90deg, #fde68a, transparent)" }} />
                </motion.div>
              )}
              {sold && !record && (
                <motion.div className="aur-eyebrow mb-1" style={{ fontSize: sz.eyebrow, color: "rgba(236,242,255,0.7)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.8 }}>
                  Lot closed
                </motion.div>
              )}
              <motion.div
                className={`aur-display font-extralight uppercase leading-[0.9] ${record ? "aur-gold-text" : ""}`}
                style={{
                  fontSize: m.kind === "sold" ? sz.title : `calc(${sz.title} * 0.62)`,
                  letterSpacing: "0.16em",
                  marginRight: "-0.16em",
                  color: record ? undefined : sold ? "#ffffff" : "rgba(226,232,255,0.72)",
                  textShadow: sold && !record ? `0 0 60px rgba(${rgb(colour)},0.55)` : undefined,
                }}
                initial={{ opacity: 0, y: 30, scale: 1.06 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.3, duration: 1.2, ease: EASE_OUT }}
              >
                {sold ? "Sold" : "Unsold"}
              </motion.div>
              <motion.div
                className="my-[0.6em] h-px w-[min(72%,880px)]"
                style={{ background: `linear-gradient(90deg, transparent, ${record ? "#fde68a" : sold ? readable(colour) : "rgba(255,255,255,0.4)"}, transparent)`, fontSize: sz.team }}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.55, duration: 1.1, ease: EASE_OUT }}
              />
              <motion.div
                className="aur-display max-w-full font-semibold leading-[1.05] tracking-[-0.02em] [overflow-wrap:anywhere]"
                style={{ fontSize: `calc(${sz.name} * ${nameScale(m.player.name) > 0.8 ? 1 : 0.85})` }}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.9, ease: EASE_OUT }}
              >
                {m.player.name}
              </motion.div>
              {m.kind === "sold" ? (
                <motion.div
                  className="mt-[0.7em] flex max-w-full flex-wrap items-center justify-center"
                  style={{ fontSize: sz.team, gap: sz.gap }}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.95, duration: 0.9, ease: EASE_OUT }}
                >
                  {m.team && (
                    <span className="flex min-w-0 items-center gap-3">
                      <img src={helpers.teamLogo(m.team)} alt="" className="shrink-0 rounded-full bg-[#0a0e1c] object-cover" style={{ width: sz.logo, height: sz.logo, boxShadow: `0 0 0 2px ${readable(colour)}, 0 0 30px rgba(${rgb(colour)},0.5)` }} />
                      <span className="aur-display truncate font-semibold" style={{ color: readable(colour) }}>
                        {m.team.name}
                      </span>
                    </span>
                  )}
                  <span
                    className="aur-glass flex items-baseline gap-2 px-[0.8em] py-[0.3em]"
                    style={{ borderRadius: 999, borderColor: record ? "rgba(253,230,138,0.5)" : undefined }}
                  >
                    <span className={`aur-num font-semibold ${record ? "aur-gold-text" : ""}`} style={{ fontSize: sz.amount }}>
                      {helpers.formatPts(m.amount)}
                    </span>
                    <span className="aur-display font-light text-[color:var(--aur-ink-2)]">Pts</span>
                  </span>
                </motion.div>
              ) : (
                <motion.div className="mt-[0.6em] text-[color:var(--aur-ink-2)]" style={{ fontSize: `calc(${sz.team} * 0.8)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.95, duration: 0.9 }}>
                  Not sold this round
                  {m.player.basePrice ? ` · Base price ${helpers.formatPts(m.player.basePrice)} Pts` : ""}
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className={`pointer-events-none ${pos} inset-0 z-[61] h-full w-full`} />
    </>
  );
};

export { useMomentConfetti };
