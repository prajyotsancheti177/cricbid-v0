import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Moment, StageHelpers, StageModel, StageSettings } from "../../contract";
import { rgb, useConfetti } from "../../kit";
import { Chevrons, EASE, EASE_IN, GOLD, GOLD_HI, NAVY, Portrait, U, inkOn, lineSize, nameSize, pts } from "./ui";

type SoldMoment = Extract<Moment, { kind: "sold" }>;
type UnsoldMoment = Extract<Moment, { kind: "unsold" }>;

/** Confetti timed to the slam. Bursts stay under 150 particles. */
export const useMomentConfetti = (model: StageModel, helpers: StageHelpers, settings: StageSettings, mode: "full" | "lower") => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const c = helpers.teamColour(m.team);
    const colors = [c, GOLD, GOLD_HI, "#ffffff"];
    const ids: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => ids.push(setTimeout(fn, ms));
    if (mode === "full") {
      const base = m.record ? 950 : 480;
      at(base, () => fire({ particleCount: m.record ? 140 : 90, spread: 100, startVelocity: 52, origin: { x: 0.62, y: 0.5 }, colors, scalar: 1.05, ticks: 260 }));
      if (m.record) {
        at(base + 380, () => fire({ particleCount: 80, angle: 60, spread: 55, startVelocity: 72, origin: { x: 0, y: 0.9 }, colors, ticks: 280 }));
        at(base + 520, () => fire({ particleCount: 80, angle: 120, spread: 55, startVelocity: 72, origin: { x: 1, y: 0.9 }, colors, ticks: 280 }));
      }
    } else {
      const base = m.record ? 800 : 420;
      at(base, () => fire({ particleCount: m.record ? 110 : 60, angle: 70, spread: 50, startVelocity: 58, origin: { x: 0.08, y: 1 }, colors, ticks: 220 }));
      if (m.record) at(base + 200, () => fire({ particleCount: 110, angle: 110, spread: 50, startVelocity: 58, origin: { x: 0.92, y: 1 }, colors, ticks: 220 }));
    }
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

/* ── Full-frame takeover (Room + Fullscreen) ──────────────────────────── */

export const Takeover = ({ model, helpers, settings, row }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; row?: boolean }) => {
  const canvasRef = useMomentConfetti(model, helpers, settings, "full");
  const m = model.moment;
  return (
    <>
      <AnimatePresence>
        {m && (m.kind === "sold" ? <SoldCard key={m.key} m={m} helpers={helpers} settings={settings} row={row} /> : <UnsoldCard key={m.key} m={m} helpers={helpers} row={row} />)}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[62] h-full w-full" />
    </>
  );
};

const SoldCard = ({ m, helpers, settings, row }: { m: SoldMoment; helpers: StageHelpers; settings: StageSettings; row?: boolean }) => {
  const colour = helpers.teamColour(m.team);
  const rec = m.record;
  const d = rec ? 0.5 : 0;
  const shake = settings.screenShake && settings.motionOn;
  const layout = row ? "flex-row" : "flex-col md:flex-row";
  return (
    <motion.div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" exit={{ opacity: 0, transition: { duration: 0.4, ease: "easeIn" } }}>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        style={{ background: `radial-gradient(60% 70% at 64% 50%, rgba(${rgb(colour)},0.34), rgba(${rgb(colour)},0) 70%), linear-gradient(160deg, #081639, #020617)` }}
      />
      <div className="pt-pinstripe absolute inset-0" />

      {/* Diagonal team band with a gold edge-light, wiping in from the left */}
      <motion.div className="absolute" style={{ top: "-15%", bottom: "-15%", left: "34%", width: "90%", skewX: -14 }} initial={{ x: "-150%" }} animate={{ x: "0%" }} transition={{ duration: 0.7, delay: d + 0.02, ease: EASE }}>
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, rgba(${rgb(colour)},0.5) 0%, rgba(${rgb(colour)},0.16) 45%, rgba(${rgb(colour)},0) 85%)` }} />
        <div className="pt-gold-metal absolute inset-y-0 left-0" style={{ width: U(16) }} />
        <div className="absolute inset-y-0" style={{ left: U(34), width: U(5), background: "rgba(255,255,255,0.35)" }} />
      </motion.div>

      {rec && settings.motionOn && <div className="pt-sunburst absolute" style={{ left: "62%", top: "46%", width: U(2200), height: U(2200), marginLeft: U(-1100), marginTop: U(-1100) }} />}

      <motion.div
        className={`absolute inset-0 flex items-center justify-center ${layout}`}
        style={{ gap: U(70), padding: U(40) }}
        animate={shake ? { x: [0, -16, 13, -9, 6, -3, 0], y: [0, 6, -5, 3, -2, 0, 0] } : undefined}
        transition={{ duration: rec ? 0.6 : 0.45, delay: d + 0.42 }}
      >
        {/* Photo pushed in from the side behind a slanted mask */}
        <motion.div className="relative shrink-0" style={{ width: U(500), height: U(680), filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.55))" }} initial={{ x: U(-220), opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.75, delay: d + 0.12, ease: EASE }}>
          <div className="pt-gold-metal pt-photo-clip-m absolute inset-0" style={{ transform: `translateX(${U(18)})` }} />
          <div className="pt-photo-clip-m absolute inset-0 overflow-hidden" style={{ background: "#0a1a46" }}>
            <Portrait player={m.player} helpers={helpers} big={170} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(0deg, rgba(${rgb(colour)},0.55) 0%, rgba(${rgb(colour)},0) 40%)` }} />
          </div>
        </motion.div>

        <div className="relative flex min-w-0 flex-col items-start" style={{ maxWidth: U(1040) }}>
          {rec && (
            <div className="overflow-hidden" style={{ marginBottom: U(16) }}>
              <motion.div className="pt-gold-metal pt-par-m flex items-center" style={{ height: U(84), paddingLeft: U(40), paddingRight: U(46), gap: U(18), color: NAVY }} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.5, delay: d + 0.75, ease: EASE }}>
                <Chevrons n={3} size={U(40)} colour={NAVY} />
                <span className="pt-display" style={{ fontSize: U(62) }}>New record</span>
                <span className="pt-label" style={{ fontSize: U(17), letterSpacing: "0.16em", opacity: 0.8 }}>Highest sale of the auction</span>
              </motion.div>
            </div>
          )}

          {/* The SOLD lockup slams */}
          <motion.div
            className="pt-gold-metal pt-par-l relative origin-left overflow-hidden"
            style={{ paddingLeft: U(64), paddingRight: U(84), paddingTop: U(10), boxShadow: "0 0 0 1px rgba(255,240,180,0.5) inset" }}
            initial={{ scale: 1.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 520, damping: 26, mass: 1, delay: d + 0.3 }}
          >
            <span className="pt-display block" style={{ fontSize: U(250), color: NAVY, lineHeight: 0.98 }}>Sold</span>
            {settings.motionOn && <span className="pt-sweep pt-sweep-loop" style={{ ["--pt-delay" as string]: `${d + 0.55}s` }} />}
          </motion.div>

          <div className="overflow-hidden" style={{ marginTop: U(20), maxWidth: "100%" }}>
            <motion.div className="pt-display" style={{ fontSize: U(nameSize(m.player.name, 92, 1000), 26), overflowWrap: "anywhere" }} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.55, delay: d + 0.62, ease: EASE }}>
              {m.player.name}
            </motion.div>
          </div>

          <div className="flex flex-wrap items-stretch" style={{ marginTop: U(18), gap: U(14) }}>
            <div className="overflow-hidden">
              <motion.div
                className="pt-cr-m relative flex items-center"
                style={{ height: U(118), paddingLeft: U(16), paddingRight: U(60), gap: U(18), background: colour, color: inkOn(colour) }}
                initial={{ x: "-104%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.55, delay: d + 0.76, ease: EASE }}
              >
                {m.team && (
                  <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: U(84), height: U(84), boxShadow: "0 0 0 3px rgba(255,255,255,0.4)" }}>
                    <img src={helpers.teamLogo(m.team)} alt="" className="h-full w-full object-cover" />
                  </span>
                )}
                <span className="flex min-w-0 flex-col">
                  <span className="pt-label" style={{ fontSize: U(15), opacity: 0.8 }}>Sold to</span>
                  <span className="pt-display truncate" style={{ fontSize: U(50), lineHeight: 1.05, maxWidth: U(520) }}>{m.team?.name ?? "Team"}</span>
                </span>
              </motion.div>
            </div>
            <div className="overflow-hidden">
              <motion.div className="pt-navy-slab pt-par-m relative flex items-center overflow-hidden" style={{ height: U(118), paddingLeft: U(48), paddingRight: U(56), gap: U(14) }} initial={{ x: "-104%" }} animate={{ x: "0%" }} transition={{ duration: 0.55, delay: d + 0.86, ease: EASE }}>
                <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: U(3) }} />
                <span className="pt-label" style={{ fontSize: U(15), color: "rgba(255,255,255,0.6)" }}>For</span>
                <span className="pt-display pt-num pt-gold-text" style={{ fontSize: U(100), lineHeight: 1.05 }}>{pts(helpers, m.amount)}</span>
                <span className="pt-display" style={{ fontSize: U(36), color: GOLD }}>Pts</span>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Record: a full gold wipe crosses the frame before the lockup lands */}
      {rec && (
        <motion.div
          className="pt-gold-metal absolute"
          style={{ top: "-15%", bottom: "-15%", left: 0, width: "75%", skewX: -14 }}
          initial={{ x: "-150%" }}
          animate={{ x: "190%" }}
          transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="absolute inset-y-0 right-0" style={{ width: U(30), background: "rgba(255,255,255,0.7)" }} />
        </motion.div>
      )}
    </motion.div>
  );
};

const UnsoldCard = ({ m, helpers, row }: { m: UnsoldMoment; helpers: StageHelpers; row?: boolean }) => (
  <motion.div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} transition={{ duration: 0.4 }}>
    <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, rgba(15,23,42,0.985), rgba(2,6,23,0.99))" }} />
    <div className="pt-pinstripe absolute inset-0" />
    <div className={`absolute inset-0 flex items-center justify-center ${row ? "flex-row" : "flex-col md:flex-row"}`} style={{ gap: U(60), padding: U(40) }}>
      <motion.div className="relative shrink-0" style={{ width: U(380), height: U(520) }} initial={{ x: U(-60), opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7, ease: EASE }}>
        <div className="pt-photo-clip-s absolute inset-0" style={{ background: "#475569", transform: `translateX(${U(12)})` }} />
        <div className="pt-photo-clip-s absolute inset-0 overflow-hidden" style={{ background: "#1e293b", filter: "grayscale(1) brightness(0.8)" }}>
          <Portrait player={m.player} helpers={helpers} big={140} />
        </div>
      </motion.div>
      <div className="flex min-w-0 flex-col items-start" style={{ maxWidth: U(980) }}>
        <div className="overflow-hidden">
          <motion.div className="pt-par-l" style={{ background: "linear-gradient(180deg, #475569, #334155 55%, #1e293b)", paddingLeft: U(60), paddingRight: U(80), paddingTop: U(8) }} initial={{ x: "-104%" }} animate={{ x: "0%" }} transition={{ duration: 0.7, delay: 0.1, ease: EASE }}>
            <span className="pt-display block" style={{ fontSize: U(200), color: "#e2e8f0", lineHeight: 0.98 }}>Unsold</span>
          </motion.div>
        </div>
        <div className="overflow-hidden" style={{ marginTop: U(20), maxWidth: "100%" }}>
          <motion.div className="pt-display" style={{ fontSize: U(nameSize(m.player.name, 84, 960), 24), color: "#f1f5f9", overflowWrap: "anywhere" }} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.55, delay: 0.3, ease: EASE }}>
            {m.player.name}
          </motion.div>
        </div>
        <motion.div className="pt-label" style={{ marginTop: U(16), fontSize: U(24, 12), color: "#94a3b8", letterSpacing: "0.16em" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.4 }}>
          No bid · Returns to the auction pool
        </motion.div>
      </div>
    </div>
  </motion.div>
);

/* ── Lower-third result for the Stream overlay ────────────────────────── */

export const StreamSold = ({ m, helpers, settings }: { m: SoldMoment; helpers: StageHelpers; settings: StageSettings }) => {
  const colour = helpers.teamColour(m.team);
  const rec = m.record;
  const d = rec ? 0.45 : 0;
  const shake = settings.screenShake && settings.motionOn;
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0, x: 60, transition: { duration: 0.35, ease: EASE_IN } }}>
      {rec && (
        <div className="absolute overflow-hidden" style={{ left: 0, bottom: 222, height: 72 }}>
          <motion.div className="pt-gold-metal pt-cr-m flex h-full items-center" style={{ paddingLeft: 28, paddingRight: 60, gap: 16, color: NAVY }} initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.5, delay: d + 0.7, ease: EASE }}>
            <Chevrons n={3} size="34px" colour={NAVY} />
            <span className="pt-display" style={{ fontSize: 52 }}>New record</span>
            <span className="pt-label" style={{ fontSize: 17, letterSpacing: "0.16em", opacity: 0.8 }}>Highest sale of the auction</span>
          </motion.div>
        </div>
      )}
      <motion.div
        className="absolute inset-x-0 bottom-0 flex items-stretch"
        style={{ height: 210, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}
        animate={shake ? { x: [0, -10, 8, -5, 3, 0] } : undefined}
        transition={{ duration: 0.4, delay: d + 0.36 }}
      >
        <motion.div
          className="pt-gold-metal pt-cr-l relative z-[3] flex shrink-0 origin-left items-center overflow-hidden"
          style={{ paddingLeft: 44, paddingRight: 96 }}
          initial={{ scale: 1.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 26, delay: d + 0.22 }}
        >
          <span className="pt-display" style={{ fontSize: 172, color: NAVY, lineHeight: 1 }}>Sold</span>
          {settings.motionOn && <span className="pt-sweep pt-sweep-loop" style={{ ["--pt-delay" as string]: `${d + 0.5}s` }} />}
        </motion.div>
        <div className="relative z-[2] min-w-0 overflow-hidden" style={{ marginLeft: -56, maxWidth: 1360 }}>
          <motion.div className="pt-navy-slab pt-cr-l relative flex h-full flex-col justify-center" style={{ paddingLeft: 86, paddingRight: 120, gap: 12 }} initial={{ x: "-102%" }} animate={{ x: "0%" }} transition={{ duration: 0.6, delay: d + 0.36, ease: EASE }}>
            <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: 4 }} />
            <span className="pt-display truncate" style={{ fontSize: lineSize(m.player.name, 80, 980), lineHeight: 1 }}>{m.player.name}</span>
            <span className="flex items-center" style={{ gap: 16 }}>
              <span className="pt-cr-s flex items-center" style={{ height: 58, background: colour, color: inkOn(colour), paddingLeft: 10, paddingRight: 34, gap: 12 }}>
                {m.team && (
                  <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: 44, height: 44 }}>
                    <img src={helpers.teamLogo(m.team)} alt="" className="h-full w-full object-cover" />
                  </span>
                )}
                <span className="pt-label" style={{ fontSize: 14, opacity: 0.8 }}>To</span>
                <span className="pt-display truncate" style={{ fontSize: 34, maxWidth: 460 }}>{m.team?.name ?? "Team"}</span>
              </span>
              <span className="pt-label" style={{ fontSize: 15, color: "rgba(255,255,255,0.55)" }}>For</span>
              <span className="pt-display pt-num pt-gold-text" style={{ fontSize: 64, lineHeight: 1 }}>{pts(helpers, m.amount)}</span>
              <span className="pt-display" style={{ fontSize: 26, color: GOLD }}>Pts</span>
            </span>
          </motion.div>
        </div>
      </motion.div>
      {rec && (
        <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: 300 }}>
          <motion.div className="pt-gold-metal absolute inset-y-0" style={{ left: 0, width: "40%", skewX: -18 }} initial={{ x: "-130%" }} animate={{ x: "300%" }} transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }} />
        </div>
      )}
    </motion.div>
  );
};

export const StreamUnsold = ({ m }: { m: UnsoldMoment }) => (
  <motion.div className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
    <div className="absolute bottom-0 left-0 flex items-stretch" style={{ height: 150, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
      <div className="relative z-[2] shrink-0 overflow-hidden">
        <motion.div className="pt-cr-l flex h-full items-center" style={{ background: "linear-gradient(180deg, #475569, #334155 55%, #1e293b)", paddingLeft: 40, paddingRight: 84 }} initial={{ x: "-104%" }} animate={{ x: "0%" }} transition={{ duration: 0.6, ease: EASE }}>
          <span className="pt-display" style={{ fontSize: 112, color: "#e2e8f0", lineHeight: 1 }}>Unsold</span>
        </motion.div>
      </div>
      <div className="relative z-[1] min-w-0 overflow-hidden" style={{ marginLeft: -50, maxWidth: 1100 }}>
        <motion.div className="pt-cr-l relative flex h-full flex-col justify-center" style={{ background: "linear-gradient(180deg, rgba(30,41,59,0.96), rgba(15,23,42,0.96))", paddingLeft: 80, paddingRight: 110, gap: 8 }} initial={{ x: "-102%" }} animate={{ x: "0%" }} transition={{ duration: 0.6, delay: 0.12, ease: EASE }}>
          <span className="pt-display truncate" style={{ fontSize: lineSize(m.player.name, 60, 760), color: "#f1f5f9", lineHeight: 1 }}>{m.player.name}</span>
          <span className="pt-label" style={{ fontSize: 18, color: "#94a3b8", letterSpacing: "0.16em" }}>No bid · Returns to the auction pool</span>
        </motion.div>
      </div>
    </div>
  </motion.div>
);
