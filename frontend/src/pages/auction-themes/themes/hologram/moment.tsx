import { useEffect, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import type { Moment, StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, useConfetti } from "../../kit";
import { ACCENT, AMBER, RED, pad, tc } from "./parts";

/**
 * SOLD / RECORD / UNSOLD as a full-frame takeover (Room and Fullscreen).
 * "room" sizes with the viewport; "stage" uses fixed px inside the 1920×1080 stage.
 */

type Size = "room" | "stage";

const SZ = {
  room: {
    title: "clamp(1.7rem, 5.2vw, 5.2rem)",
    name: "clamp(2rem, 5.6vw, 5.6rem)",
    amount: "clamp(2.6rem, 7.5vw, 7.5rem)",
    team: "clamp(1.3rem, 2.6vw, 2.6rem)",
    portrait: "clamp(84px, 12vw, 190px)",
    logo: "clamp(32px, 3.6vw, 56px)",
    burst: 1,
  },
  stage: { title: "92px", name: "104px", amount: "148px", team: "46px", portrait: "220px", logo: "64px", burst: 1.25 },
} as const;

export const useMomentConfetti = (model: StageModel, helpers: StageHelpers, settings: StageSettings, origin: { y: number }) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const team = helpers.teamColour(m.team);
    const colors = m.record ? [team, AMBER, "#fde68a", ACCENT, "#ffffff"] : [team, ACCENT, "#ffffff"];
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(() => fire({ particleCount: m.record ? 120 : 80, spread: 75, startVelocity: 48, origin: { x: 0.5, y: origin.y }, colors, shapes: ["square"], scalar: 0.8, ticks: 220 }), 380),
    );
    if (m.record) {
      timers.push(setTimeout(() => fire({ particleCount: 90, angle: 60, spread: 60, startVelocity: 60, origin: { x: 0, y: origin.y + 0.1 }, colors, shapes: ["square"], scalar: 0.8 }), 700));
      timers.push(setTimeout(() => fire({ particleCount: 90, angle: 120, spread: 60, startVelocity: 60, origin: { x: 1, y: origin.y + 0.1 }, colors, shapes: ["square"], scalar: 0.8 }), 820));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

const Brackets = ({ colour, unsold, motionOn }: { colour: string; unsold: boolean; motionOn: boolean }) => (
  <motion.span
    className="hl-lockbr"
    style={{ ...tc(colour), inset: 0 }}
    initial={motionOn ? { opacity: 0, scale: 1.45 } : false}
    animate={unsold ? { opacity: [0, 1, 0.3], scale: [1.45, 1, 1.06] } : { opacity: 1, scale: 1 }}
    transition={unsold ? { duration: 1.4, times: [0, 0.35, 1], ease: "easeOut" } : { type: "spring", stiffness: 380, damping: 22, delay: 0.12 }}
  >
    <i style={{ width: 44, height: 44 }} />
    <i style={{ width: 44, height: 44 }} />
    <i style={{ width: 44, height: 44 }} />
    <i style={{ width: 44, height: 44 }} />
  </motion.span>
);

const MomentBody = ({ m, model, helpers, settings, size }: { m: Moment; model: StageModel; helpers: StageHelpers; settings: StageSettings; size: Size }) => {
  const sold = m.kind === "sold";
  const record = sold && m.record;
  const team = sold ? m.team : null;
  const colour = sold ? helpers.teamColour(team) : "#64748b";
  const s = SZ[size];
  const shake = sold && settings.screenShake && settings.motionOn;
  const title = record ? "Record acquisition" : sold ? "Acquisition confirmed" : "No acquisition";
  const rings = record ? 5 : sold ? 3 : 0;
  const src = helpers.photoUrl(m.player);

  return (
    <>
      <div className="hl-moment-backdrop" style={tc(record ? AMBER : colour)} />
      {record && (
        <>
          <div className="hl-hazard top-0">
            <i />
          </div>
          <div className="hl-hazard bottom-0">
            <i />
          </div>
          <span className="hl-alarm-lamp hl-alarm" style={{ left: -90, top: -90 }} />
          <span className="hl-alarm-lamp hl-alarm" style={{ right: -90, top: -90, animationDelay: "0.6s" }} />
          <span className="hl-alarm-lamp hl-alarm" style={{ left: -90, bottom: -90, animationDelay: "0.6s" }} />
          <span className="hl-alarm-lamp hl-alarm" style={{ right: -90, bottom: -90 }} />
        </>
      )}
      {Array.from({ length: rings }).map((_, i) => (
        <motion.span
          key={i}
          className="hl-burst"
          data-thin={i % 2 === 1}
          style={tc(record && i % 2 === 1 ? AMBER : colour)}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 2.9 * s.burst], opacity: [0.95, 0] }}
          transition={{ duration: 1.5, delay: 0.25 + i * 0.13, ease: [0.1, 0.7, 0.3, 1] }}
        />
      ))}
      <motion.div
        className="hl-moment-card"
        style={tc(colour)}
        animate={shake ? { x: [0, -14, 11, -7, 4, 0], y: [0, 4, -3, 2, 0, 0] } : undefined}
        transition={{ duration: 0.45, delay: 0.3 }}
      >
        <Brackets colour={record ? RED : colour} unsold={!sold} motionOn={settings.motionOn} />
        <motion.div className="hl-label flex items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} style={{ fontSize: size === "stage" ? 15 : undefined, ...(sold ? {} : { ["--cc" as string]: "rgba(148,163,184,0.6)" }) }}>
          <span className="hl-ruler" />
          <span className="whitespace-nowrap">
            Txn {pad(model.lot)} // {sold ? "Asset transfer" : "Lot closed"} // Status <b>{sold ? "Locked" : "Void"}</b>
          </span>
          <span className="hl-ruler" style={{ transform: "scaleX(-1)" }} />
        </motion.div>

        {record && (
          <motion.div className="mt-4" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.3 }}>
            <span className="hl-alert" style={{ fontSize: size === "stage" ? 18 : "clamp(10px, 1.1vw, 16px)" }}>
              <AlertTriangle className="hl-alarm" size={size === "stage" ? 22 : 16} />
              New tournament high
              <AlertTriangle className="hl-alarm" size={size === "stage" ? 22 : 16} />
            </span>
          </motion.div>
        )}

        <div className="relative mx-auto mt-4 inline-block">
          <motion.h2
            className="hl-moment-title"
            style={{ fontSize: s.title, color: record ? "#fde68a" : undefined, ...(record ? tc(AMBER) : {}) }}
            initial={{ opacity: 0, scaleX: 1.35, scaleY: 0.6 }}
            animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.2, 0.9, 0.2, 1] }}
          >
            {title}
          </motion.h2>
          {!sold && (
            <motion.span className="hl-strike" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.75, duration: 0.45, ease: "easeOut" }} />
          )}
        </div>
        <motion.div
          className="mx-auto mt-4 h-[2px]"
          style={{ background: `linear-gradient(90deg, transparent, ${record ? AMBER : colour}, transparent)`, width: "70%" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.45, duration: 0.5 }}
        />

        <motion.div
          className="mt-6 flex items-center justify-center gap-[3%] text-left"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: sold ? 1 : 0.85, y: 0 }}
          transition={{ delay: 0.55, duration: 0.45 }}
        >
          <span className="relative flex-none" style={{ width: s.portrait, height: s.portrait }}>
            <svg viewBox="0 0 100 100" className="hl-ring-spin" aria-hidden>
              <circle cx="50" cy="50" r="48" fill="none" stroke={sold ? colour : "#64748b"} strokeWidth="0.8" strokeDasharray="14 4 2 4" opacity="0.85" />
              <circle cx="50" cy="50" r="44.5" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="0.5" />
            </svg>
            <span className="hl-moment-portrait" style={{ position: "absolute", inset: 0, ...(sold ? {} : { filter: "grayscale(1)" }) }}>
              <PlayerPhoto player={m.player} src={src} masked={helpers.masked(m.player)} initialsClassName="hl-initials hl-initials-sm" />
            </span>
          </span>
          <div className="min-w-0">
            <div className="hl-moment-name" style={{ fontSize: s.name, color: sold ? undefined : "#cbd5e1" }}>
              {m.player.name}
            </div>
            {sold ? (
              <div className="mt-3 flex items-center gap-3">
                <span className="hl-label" style={{ fontSize: size === "stage" ? 16 : undefined }}>
                  Assigned to
                </span>
                {team && <img src={helpers.teamLogo(team)} alt="" className="rounded-full object-cover" style={{ width: s.logo, height: s.logo, border: `2px solid ${colour}` }} />}
                <span className="hl-lock-name truncate" style={{ fontSize: s.team, ...tc(colour) }}>
                  {team?.name ?? "Team"}
                </span>
              </div>
            ) : (
              <div className="mt-3 hl-label" style={{ fontSize: size === "stage" ? 20 : "clamp(11px, 1.2vw, 18px)", color: "#94a3b8" }}>
                Returned to pool{m.player.basePrice ? <> // base {helpers.formatPts(m.player.basePrice)} Pts</> : null}
              </div>
            )}
          </div>
        </motion.div>

        {sold && (
          <motion.div
            className="mt-6 flex items-baseline justify-center gap-4"
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 18 }}
          >
            <span className="hl-moment-amount" style={{ fontSize: s.amount, ...(record ? tc(AMBER) : {}) }}>
              {helpers.formatPts(m.amount)}
            </span>
            <span className="hl-price-unit" style={{ fontSize: `calc(${s.amount} * 0.28)` }}>
              PTS
            </span>
          </motion.div>
        )}
      </motion.div>
    </>
  );
};

export const MomentOverlay = ({
  model,
  helpers,
  settings,
  size,
  bottomInset = 0,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  size: Size;
  bottomInset?: number;
}) => {
  const canvasRef = useMomentConfetti(model, helpers, settings, { y: 0.55 });
  const m = model.moment;
  const pos: CSSProperties["position"] = size === "room" ? "fixed" : "absolute";
  return (
    <>
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className="hl-moment"
            data-kind={m.kind}
            style={{ position: pos, left: 0, right: 0, top: 0, bottom: bottomInset, zIndex: 60 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02, transition: { duration: 0.35 } }}
            transition={{ duration: 0.25 }}
          >
            <MomentBody m={m} model={model} helpers={helpers} settings={settings} size={size} />
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none h-full w-full" style={{ position: pos, inset: 0, zIndex: 61 }} />
    </>
  );
};
