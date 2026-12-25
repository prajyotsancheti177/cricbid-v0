import { useEffect, type CSSProperties } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import type { Moment, StageHelpers, StageModel, StageSettings } from "../../contract";
import { useConfetti } from "../../kit";
import { ACCENT, Caption, DrawRule, EASE, EASE_IN, GridLines, INK, MaskText, PAPER, Rise, fitSize, pad2, splitName, u, um } from "./parts";

/**
 * SOLD / RECORD / UNSOLD as full sheets, sized in stage units (--u) so the
 * same composition serves the 1920 stage (--u: 1px) and the room (--u scaled
 * to the window). `narrow` restacks the details for a phone.
 */

type SoldMoment = Extract<Moment, { kind: "sold" }>;
type UnsoldMoment = Extract<Moment, { kind: "unsold" }>;

interface SheetProps {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  narrow?: boolean;
}

const sheetV: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.14 } },
  gone: { y: "-100%", transition: { duration: 0.55, ease: EASE_IN, delay: 0.12 } },
};

/** Confetti as paper chips: squares only, in the sheet's own colours. */
export const useMomentConfetti = (m: Moment | null, helpers: StageHelpers, settings: StageSettings, origin: { x: number; y: number }, light = false) => {
  const { canvasRef, fire } = useConfetti();
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const team = helpers.teamColour(m.team);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const base = { shapes: ["square"], scalar: 1.15, ticks: 260, gravity: 0.9, drift: 0 };
    if (light) {
      // Over a camera: one modest burst from the lower third, never a blizzard.
      timers.push(setTimeout(() => fire({ ...base, particleCount: m.record ? 60 : 36, spread: 55, startVelocity: 38, origin, colors: [ACCENT, INK, PAPER, team] }), 520));
    } else if (m.record) {
      const colors = [INK, PAPER, team];
      timers.push(setTimeout(() => fire({ ...base, particleCount: 75, angle: 60, spread: 60, startVelocity: 62, origin: { x: 0, y: 0.75 }, colors }), 700));
      timers.push(setTimeout(() => fire({ ...base, particleCount: 75, angle: 120, spread: 60, startVelocity: 62, origin: { x: 1, y: 0.75 }, colors }), 760));
    } else {
      timers.push(setTimeout(() => fire({ ...base, particleCount: 70, spread: 75, startVelocity: 44, origin, colors: [ACCENT, INK, team] }), 520));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

const shakeStyle = (settings: StageSettings, m: SoldMoment): CSSProperties | undefined =>
  settings.motionOn && settings.screenShake ? { animation: `editorial-shake ${m.record ? 0.55 : 0.42}s cubic-bezier(.36,.07,.19,.97) ${m.record ? 0.95 : 0.6}s both` } : undefined;

export const MomentSheet = ({ model, helpers, settings, narrow }: SheetProps) => {
  const m = model.moment;
  return (
    <AnimatePresence>
      {m &&
        (m.kind === "sold" ? (
          m.record ? (
            <RecordSheet key={m.key} m={m} model={model} helpers={helpers} settings={settings} narrow={narrow} />
          ) : (
            <SoldSheet key={m.key} m={m} model={model} helpers={helpers} settings={settings} narrow={narrow} />
          )
        ) : (
          <UnsoldSheet key={m.key} m={m} model={model} helpers={helpers} settings={settings} narrow={narrow} />
        ))}
    </AnimatePresence>
  );
};

/* ── Pieces ───────────────────────────────────────────────────────────── */

const TopRow = ({ label, lot, nColour, colour }: { label: string; lot: number; nColour?: string; colour?: string }) => (
  <div style={{ color: colour }}>
    <div className="flex items-baseline justify-between" style={{ fontSize: um(15, 10) }}>
      <Rise delay={0.05}>
        <Caption n="06" label={label} nColour={nColour} />
      </Rise>
      <Rise delay={0.1}>
        <span className="ed-mono ed-num">{lot > 0 ? `Lot ${pad2(lot)}` : "Live auction"}</span>
      </Rise>
    </div>
    <DrawRule className="ed-rule" delay={0.05} style={{ marginTop: um(12, 8), height: um(3, 2), background: colour ?? INK }} />
  </div>
);

const Details = ({ m, helpers, narrow, nColour, delay }: { m: SoldMoment; helpers: StageHelpers; narrow?: boolean; nColour?: string; delay: number }) => {
  const { first, last } = splitName(m.player.name);
  const lastSize = fitSize(last, 720, 118, 40);
  const teamColour = helpers.teamColour(m.team);
  return (
    <div
      className="grid items-end"
      style={{ gridTemplateColumns: "repeat(12, minmax(0, 1fr))", columnGap: u(24), rowGap: um(18, 14), marginTop: um(24, 14) }}
    >
      <div className="min-w-0" style={{ gridColumn: narrow ? "1 / -1" : "1 / span 5" }}>
        <Rise delay={delay} block>
          <Caption n="01" label="Player" nColour={nColour} style={{ fontSize: um(14, 10) }} />
        </Rise>
        {first && (
          <div className="ed-sub truncate" style={{ fontSize: um(44, 18), marginTop: um(10, 6) }}>
            <MaskText text={first} delay={delay + 0.05} />
          </div>
        )}
        <div className="ed-display whitespace-nowrap" style={{ fontSize: um(lastSize, narrow ? 34 : 18) }}>
          <MaskText text={last} by="letter" delay={delay + 0.1} stagger={0.025} />
        </div>
      </div>
      <div className="min-w-0" style={{ gridColumn: narrow ? "1 / -1" : "6 / span 3" }}>
        <Rise delay={delay + 0.1} block>
          <Caption n="02" label="To" nColour={nColour} style={{ fontSize: um(14, 10) }} />
        </Rise>
        <Rise delay={delay + 0.16} block style={{ marginTop: um(12, 6) }}>
          <span className="flex items-start" style={{ gap: um(14, 8) }}>
            <i className="mt-[0.12em] inline-block shrink-0" style={{ width: um(30, 14), height: um(30, 14), background: teamColour, boxShadow: `0 0 0 1px rgba(13,13,13,.25)` }} />
            <span className="line-clamp-2 font-extrabold leading-[0.98]" style={{ fontSize: um(46, 22), fontStretch: "84%", letterSpacing: "-0.02em" }}>
              {m.team?.name ?? "—"}
            </span>
          </span>
        </Rise>
      </div>
      <div className="min-w-0" style={{ gridColumn: narrow ? "1 / -1" : "9 / span 4", textAlign: narrow ? "left" : "right" }}>
        <Rise delay={delay + 0.18} block>
          <Caption n="03" label="For" nColour={nColour} className={narrow ? "" : "justify-end"} style={{ fontSize: um(14, 10) }} />
        </Rise>
        <div className="ed-display ed-num whitespace-nowrap" style={{ fontSize: um(150, 60), marginTop: um(6, 4) }}>
          <Rise delay={delay + 0.22}>{helpers.formatPts(m.amount)}</Rise>
          <Rise delay={delay + 0.3}>
            <span className="ed-mono" style={{ fontSize: um(28, 13), letterSpacing: "0.04em", marginLeft: um(12, 6), color: nColour ?? ACCENT }}>
              Pts
            </span>
          </Rise>
        </div>
      </div>
    </div>
  );
};

/* ── SOLD ─────────────────────────────────────────────────────────────── */

const SoldSheet = ({ m, model, helpers, settings, narrow }: SheetProps & { m: SoldMoment }) => (
  <motion.div className="ed-paper absolute inset-0 overflow-hidden" variants={sheetV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
    <GridLines style={{ inset: `0 ${u(56)}`, columnGap: u(24) }} />
    <div className="relative flex h-full flex-col" style={{ padding: `${um(44, 16)} ${um(56, 16)} ${um(56, 18)}`, ...shakeStyle(settings, m) }}>
      <TopRow label="Sold" lot={model.lot} />
      <div className="flex min-h-0 flex-1 items-center">
        <div className="ed-display whitespace-nowrap" style={{ fontSize: u(fitSize("SOLD", narrow ? 1680 : 1770, 840)), color: ACCENT, lineHeight: 0.76, marginLeft: u(-14) }}>
          <MaskText text="SOLD" by="letter" delay={0.12} stagger={0.07} />
        </div>
      </div>
      <DrawRule className="ed-rule" delay={0.5} style={{ height: um(6, 3) }} />
      <Details m={m} helpers={helpers} narrow={narrow} delay={0.55} />
    </div>
  </motion.div>
);

/* ── RECORD: orange flood, RECORD set vertically ──────────────────────── */

const RecordSheet = ({ m, model, helpers, settings, narrow }: SheetProps & { m: SoldMoment }) => (
  <motion.div className="ed-paper absolute inset-0 overflow-hidden" variants={sheetV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
    <motion.div
      className="absolute inset-0"
      style={{ background: ACCENT, transformOrigin: "50% 100%" }}
      variants={{ hidden: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 0.6, ease: EASE } }, gone: {} }}
    />
    <GridLines style={{ inset: `0 ${u(56)}`, columnGap: u(24), opacity: 0.6 }} />
    <div className="relative flex h-full" style={{ padding: `${um(44, 16)} ${um(56, 16)} ${um(56, 18)}`, ...shakeStyle(settings, m) }}>
      {!narrow && (
        <div className="relative flex shrink-0 items-center justify-center" style={{ width: u(250), marginRight: u(40), marginLeft: u(-12) }}>
          <div className="ed-vertical ed-display whitespace-nowrap" style={{ fontSize: u(262), lineHeight: 0.78, letterSpacing: "-0.03em", color: INK }}>
            <MaskText text="RECORD" by="letter" delay={0.45} stagger={0.05} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopRow label="New tournament record" lot={model.lot} nColour={PAPER} />
        {narrow && (
          <div className="ed-display" style={{ fontSize: um(150, 92), marginTop: um(20, 12), color: INK }}>
            <MaskText text="RECORD" by="letter" delay={0.45} stagger={0.05} />
          </div>
        )}
        <div className="flex min-h-0 flex-1 items-center">
          <div className="ed-display whitespace-nowrap" style={{ fontSize: u(fitSize("SOLD", narrow ? 1680 : 1480, 840)), color: PAPER, lineHeight: 0.76, marginLeft: u(-12) }}>
            <MaskText text="SOLD" by="letter" delay={0.62} stagger={0.07} />
          </div>
        </div>
        <DrawRule className="ed-rule" delay={0.9} style={{ height: um(6, 3) }} />
        <Details m={m} helpers={helpers} narrow={narrow} nColour={PAPER} delay={0.95} />
      </div>
    </div>
  </motion.div>
);

/* ── UNSOLD: the name, struck through. Quiet. ─────────────────────────── */

const UnsoldSheet = ({ m, model, helpers, settings, narrow }: SheetProps & { m: UnsoldMoment }) => {
  const { first, last } = splitName(m.player.name);
  const size = fitSize(last, 1720, 420, 60);
  const base = m.player.basePrice ?? 0;
  return (
    <motion.div className="ed-paper absolute inset-0 overflow-hidden" variants={sheetV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      <GridLines style={{ inset: `0 ${u(56)}`, columnGap: u(24) }} />
      <div className="relative flex h-full flex-col" style={{ padding: `${um(44, 16)} ${um(56, 16)} ${um(56, 18)}` }}>
        <TopRow label="Unsold" lot={model.lot} />
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          {first && (
            <div className="ed-sub" style={{ fontSize: um(64, 22), color: "var(--ed-mute)", marginBottom: um(14, 8) }}>
              <MaskText text={first} delay={0.15} />
            </div>
          )}
          <div className="relative self-start">
            <div className="ed-display whitespace-nowrap" style={{ fontSize: um(size, narrow ? 40 : 30), color: "rgba(13,13,13,.42)" }}>
              <MaskText text={last} by="letter" delay={0.2} stagger={0.03} />
            </div>
            <DrawRule className="absolute inset-x-0" delay={0.75} style={{ top: "44%", height: um(Math.max(10, size * 0.075), 4), background: INK, marginLeft: u(-20), marginRight: u(-20) }} />
          </div>
        </div>
        <div className="ed-hairline" />
        <div className="flex flex-wrap items-baseline justify-between" style={{ marginTop: um(18, 10), rowGap: 8, columnGap: 24 }}>
          <Rise delay={0.5}>
            <span className="ed-sub" style={{ fontSize: um(40, 18) }}>
              Not sold this round
            </span>
          </Rise>
          {base > 0 && (
            <Rise delay={0.55}>
              <span className="ed-mono ed-num" style={{ fontSize: um(15, 10), color: "var(--ed-mute)" }}>
                Opened at {helpers.formatPts(base)} Pts
              </span>
            </Rise>
          )}
        </div>
      </div>
    </motion.div>
  );
};

