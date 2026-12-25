import { useEffect } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import type { Moment, StageHelpers, StageModel, StageSettings } from "../../contract";
import { useConfetti } from "../../kit";
import { Chevrons, DraftCard, EASE_OUT, EASE_SNAP, LIME, LIME_RGB, RoleHex, Sparks, cssVars, ink, roleOf, shade, splitName } from "./parts";

type SoldMoment = Extract<Moment, { kind: "sold" }>;
type UnsoldMoment = Extract<Moment, { kind: "unsold" }>;

/** em-based font size for a line of uppercase Russo One that must fit `widthEm`. */
const fitEm = (text: string, maxEm: number, widthEm: number, k = 0.74) => Math.min(maxEm, widthEm / Math.max(1, (text || "").length * k));

/* ── SOLD / RECORD ────────────────────────────────────────────────────── */

const SoldSplash = ({ m, helpers, settings, compact, base, lot }: { m: SoldMoment; helpers: StageHelpers; settings: StageSettings; compact: boolean; base: number; lot: number }) => {
  const colour = helpers.teamColour(m.team);
  const fg = ink(colour);
  const mo = settings.motionOn;
  const record = m.record;
  const role = roleOf(m.player.skill);
  const [first, last] = splitName(m.player.name);
  const teamName = m.team?.name ?? "";
  const slabClip = compact ? "polygon(0 0,100% 0,100% 82%,0 100%)" : "polygon(0 0,100% 0,80% 100%,0 100%)";
  const edgeClip = compact ? "polygon(0 calc(100% - 0.5em),100% calc(82% - 0.5em),100% 82%,0 100%)" : "polygon(calc(100% - 0.55em) 0,100% 0,80% 100%,calc(80% - 0.55em) 100%)";
  const rightW = compact ? 34 : 34;

  return (
    <motion.div className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} transition={{ duration: 0.2 }}>
      <div className="absolute inset-0" style={{ background: "rgba(6,8,10,0.975)" }} />
      <div className="ar-hexgrid absolute inset-0" />

      {/* Record: screen-wide energy burst */}
      {record && mo && (
        <>
          <motion.div className="absolute inset-0" style={{ background: LIME }} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.7, delay: 0.32 }} />
          <motion.div
            className="absolute inset-x-0 top-1/2"
            style={{ height: "0.7em", marginTop: "-0.35em", background: `linear-gradient(90deg, transparent, ${LIME} 20%, #fff 50%, ${LIME} 80%, transparent)`, boxShadow: `0 0 40px rgba(${LIME_RGB},0.9)` }}
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
            transition={{ duration: 1, delay: 0.3, times: [0, 0.4, 1] }}
          />
        </>
      )}

      {/* Team slab */}
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: compact ? "100%" : "56%", height: compact ? "44%" : "100%" }}
        initial={mo ? (compact ? { y: "-105%" } : { x: "-105%" }) : false}
        animate={{ x: 0, y: 0 }}
        transition={{ duration: 0.55, ease: EASE_SNAP, delay: 0.05 }}
      >
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: slabClip, background: `linear-gradient(135deg, ${colour} 0%, ${shade(colour, 0.5)} 100%)` }}>
          <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(-60deg, rgba(255,255,255,0.07) 0 2px, transparent 2px 28px)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(80% 90% at 20% 50%, rgba(255,255,255,0.16), transparent 60%)" }} />
          {m.team && (
            <img src={helpers.teamLogo(m.team)} alt="" className="ar-hex absolute object-cover opacity-[0.13]" style={{ width: "34em", height: "30em", left: "-6em", bottom: compact ? "-12em" : "-6em" }} />
          )}
          <div
            className="absolute flex flex-col"
            style={compact ? { left: "1.6em", right: "1.6em", top: "1.6em", gap: "0.6em", color: fg } : { left: "4.5em", top: "50%", transform: "translateY(-50%)", width: "29em", gap: "0.9em", color: fg }}
          >
            <motion.div className="ar-label" style={{ fontSize: "1.1em", opacity: 0.75 }} initial={mo ? { opacity: 0, x: -20 } : false} animate={{ opacity: 0.75, x: 0 }} transition={{ delay: 0.4, duration: 0.4 }}>
              Picked by
            </motion.div>
            {m.team && (
              <motion.div initial={mo ? { scale: 0.6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.35 }} style={{ transformOrigin: "left center" }}>
                <div className="ar-hex p-[0.25em]" style={{ width: compact ? "5em" : "8em", height: compact ? "4.4em" : "7.1em", background: fg === "#ffffff" ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.85)" }}>
                  <img src={helpers.teamLogo(m.team)} alt="" className="ar-hex h-full w-full bg-black/40 object-cover" />
                </div>
              </motion.div>
            )}
            <motion.div
              className="ar-display uppercase"
              style={{ fontSize: `${fitEm(teamName, compact ? 3.4 : 5, compact ? 34 : 29)}em`, lineHeight: 0.95 }}
              initial={mo ? { opacity: 0, y: 30 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.45, ease: EASE_OUT }}
            >
              {teamName}
            </motion.div>
            {m.team && (
              <motion.div className="ar-label flex flex-wrap" style={{ fontSize: "0.95em", gap: "1.4em", opacity: 0.8 }} initial={mo ? { opacity: 0 } : false} animate={{ opacity: 0.8 }} transition={{ delay: 0.7 }}>
                <span>
                  Purse left <span className="ar-num" style={{ fontSize: "1.5em", letterSpacing: 0 }}>{helpers.formatPts(m.team.remainingBudget ?? 0)}</span>
                </span>
                {m.team.playersCount !== undefined && (
                  <span>
                    Squad <span className="ar-num" style={{ fontSize: "1.5em", letterSpacing: 0 }}>{m.team.playersCount}{m.team.maxPlayersPerTeam ? `/${m.team.maxPlayersPerTeam}` : ""}</span>
                  </span>
                )}
              </motion.div>
            )}
          </div>
        </div>
        <div className="absolute inset-0" style={{ clipPath: edgeClip, background: LIME }} />
      </motion.div>

      {/* Player card on the seam */}
      {!compact && (
        <div className="absolute" style={{ left: "47%", top: "50%" }}>
          {record && mo && (
            <>
              {[0, 0.18].map((d) => (
                <motion.div
                  key={d}
                  className="absolute rounded-full"
                  style={{ width: "12em", height: "12em", left: "-6em", top: "-6em", border: `0.35em solid ${LIME}` }}
                  initial={{ scale: 0.3, opacity: 1 }}
                  animate={{ scale: 6, opacity: 0 }}
                  transition={{ duration: 1.2, delay: 0.32 + d, ease: [0.1, 0.7, 0.3, 1] }}
                />
              ))}
            </>
          )}
          {mo && <Sparks colour={record ? LIME : colour} radius={base * (record ? 30 : 22)} count={record ? 30 : 22} thick={Math.max(2, base * 0.16)} />}
          <motion.div
            className="absolute"
            style={{ width: "17em", height: "21.5em", left: "-8.5em", top: "-10.75em" }}
            initial={mo ? { scale: 1.5, opacity: 0, rotate: -10 } : false}
            animate={{ scale: 1, opacity: 1, rotate: -3 }}
            transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.22 }}
          >
            <DraftCard player={m.player} helpers={helpers} edge={record ? LIME : colour} lot={lot} serial={m.player.auctionSerialNumber ?? null} motionOn={false} />
          </motion.div>
        </div>
      )}

      {/* Result text */}
      <div
        className="absolute flex flex-col justify-center"
        style={compact ? { left: "1.6em", right: "1.6em", top: "46%", bottom: "1.5em", gap: "0.5em" } : { left: "58%", right: "3em", top: 0, bottom: 0, gap: "0.8em" }}
      >
        <motion.div className="flex items-center" style={{ gap: "0.8em" }} initial={mo ? { opacity: 0, x: 30 } : false} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, duration: 0.4 }}>
          <RoleHex role={role.key} size={base * 2.4} />
          <span className="ar-label text-white/60" style={{ fontSize: "1em" }}>
            {lot ? `Pick ${String(lot).padStart(2, "0")} · ` : ""}
            {role.label}
          </span>
        </motion.div>

        <div className="relative" style={{ lineHeight: 0.88 }}>
          {mo && (
            <motion.div
              className="ar-display pointer-events-none absolute left-0 top-0 uppercase"
              style={{ fontSize: record ? "6.6em" : "7.6em", color: "transparent", WebkitTextStroke: `2px ${LIME}`, transformOrigin: "left center" }}
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: [1, 1.35], opacity: [0.9, 0] }}
              transition={{ duration: 0.6, delay: 0.42 }}
            >
              {record ? "Record" : "Picked"}
            </motion.div>
          )}
          <motion.div
            className="ar-display uppercase"
            style={{ transformOrigin: "left center" }}
            initial={mo ? { scale: 2.1, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.3 }}
          >
            <div style={{ fontSize: record ? "6.6em" : "7.6em", color: LIME, textShadow: `0 0 40px rgba(${LIME_RGB},0.35)` }}>{record ? "Record" : "Picked"}</div>
            {record && <div style={{ fontSize: "6.6em", color: "#ffffff" }}>Pick</div>}
          </motion.div>
        </div>

        <motion.div initial={mo ? { opacity: 0, y: 24 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.45, ease: EASE_OUT }} style={{ marginTop: "0.4em" }}>
          {first && (
            <div className="ar-display uppercase text-white/65" style={{ fontSize: "1.7em", lineHeight: 1.1 }}>
              {first}
            </div>
          )}
          <div className="ar-display uppercase text-white" style={{ fontSize: `${fitEm(last, 3.8, rightW)}em`, lineHeight: 1.02 }}>
            {last}
          </div>
        </motion.div>

        <motion.div className="flex items-baseline" style={{ gap: "0.5em" }} initial={mo ? { opacity: 0, x: 40 } : false} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6, duration: 0.4, ease: EASE_SNAP }}>
          <span className="ar-label text-white/50" style={{ fontSize: "1em" }}>
            For
          </span>
          <span className="ar-num text-white" style={{ fontSize: compact ? "4.6em" : "6.2em", lineHeight: 0.9 }}>
            {helpers.formatPts(m.amount)}
          </span>
          <span className="ar-display" style={{ fontSize: "1.8em", color: LIME }}>
            PTS
          </span>
        </motion.div>

        <motion.div className="flex flex-wrap items-center" style={{ gap: "0.8em", marginTop: "0.3em" }} initial={mo ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}>
          <div className="ar-slant ar-label flex items-center text-black" style={{ background: LIME, fontSize: "1.05em", padding: "0.55em 1.6em", gap: "0.7em", ...cssVars({ "--s": "0.7em" }) }}>
            Locked in
          </div>
          <Chevrons style={{ width: "6em", height: "1.4em" }} size={base * 1.1} />
          {record && (
            <span className="ar-label" style={{ fontSize: "0.95em", color: LIME }}>
              Highest price this auction
            </span>
          )}
        </motion.div>
      </div>

      {/* Record banner strip along the top */}
      {record && (
        <motion.div
          className="absolute inset-x-0 flex items-center overflow-hidden"
          style={{ top: compact ? "auto" : "2.6em", bottom: compact ? "0" : "auto", height: "2.8em", background: LIME, color: "#0a0c0f" }}
          initial={mo ? { x: "100%" } : false}
          animate={{ x: 0 }}
          transition={{ duration: 0.5, delay: 0.45, ease: EASE_SNAP }}
        >
          <div className="ar-display flex shrink-0 items-center whitespace-nowrap uppercase" style={{ fontSize: "1.25em", gap: "1.6em", paddingLeft: "2em" }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="flex items-center" style={{ gap: "1.6em" }}>
                Record pick <span style={{ opacity: 0.45 }}>{"///"}</span>
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

/* ── UNSOLD ──────────────────────────────────────────────────────────── */

const UnsoldSplash = ({ m, helpers, settings, compact, lot }: { m: UnsoldMoment; helpers: StageHelpers; settings: StageSettings; compact: boolean; lot: number }) => {
  const mo = settings.motionOn;
  const [first, last] = splitName(m.player.name);
  return (
    <motion.div className="absolute inset-0 flex items-center justify-center overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} transition={{ duration: 0.35 }}>
      <div className="absolute inset-0" style={{ background: "rgba(6,8,10,0.975)" }} />
      <div className="ar-scanlines absolute inset-0" />
      <div className="relative flex flex-col items-center" style={{ gap: "1.4em" }}>
        <div className="relative" style={{ width: compact ? "13em" : "15em", height: compact ? "16.5em" : "19em" }}>
          <motion.div className="absolute inset-0" initial={mo ? { opacity: 0, scale: 0.96 } : false} animate={{ opacity: 0.8, scale: 1 }} transition={{ duration: 0.5 }}>
            <DraftCard player={m.player} helpers={helpers} edge="#475569" lot={lot} serial={m.player.auctionSerialNumber ?? null} motionOn={false} grey />
            <div className="ar-chamfer absolute inset-0" style={{ background: "repeating-linear-gradient(45deg, rgba(148,163,184,0.12) 0 2px, transparent 2px 12px)", ...cssVars({ "--c": "20px" }) }} />
          </motion.div>
          <motion.div
            className="absolute left-1/2 top-1/2 flex items-center justify-center"
            style={{ width: compact ? "26em" : "34em", marginLeft: compact ? "-13em" : "-17em", marginTop: "-2.6em", height: "5.2em", rotate: -7 }}
            initial={mo ? { x: 90, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.25, ease: EASE_OUT }}
          >
            <div className="ar-slant absolute inset-0" style={{ background: "#1a1e24", ...cssVars({ "--s": "1.4em" }) }} />
            <div className="absolute inset-x-[1.4em] top-0 h-[0.22em]" style={{ background: "#64748b" }} />
            <div className="absolute inset-x-[1.4em] bottom-0 h-[0.22em]" style={{ background: "#64748b" }} />
            <span className="ar-display relative uppercase" style={{ fontSize: "3.6em", color: "#cbd5e1", letterSpacing: "0.06em" }}>
              Unsold
            </span>
          </motion.div>
        </div>
        <motion.div className="text-center" initial={mo ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.4 }}>
          {first && (
            <div className="ar-display uppercase text-white/45" style={{ fontSize: "1.4em" }}>
              {first}
            </div>
          )}
          <div className="ar-display uppercase text-white/85" style={{ fontSize: `${fitEm(last, 3, compact ? 34 : 50)}em`, lineHeight: 1.05 }}>
            {last}
          </div>
          <div className="ar-label mt-[0.6em] text-white/40" style={{ fontSize: "0.95em" }}>
            Not picked this round
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

/* ── The moment layer ────────────────────────────────────────────────── */

export const ResultSplash = ({ model, helpers, settings, base, compact }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; base: number; compact: boolean }) => {
  const m = model.moment;
  const { canvasRef, fire } = useConfetti();
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (settings.confetti) {
      const colors = [helpers.teamColour(m.team), LIME, "#ffffff"];
      timers.push(
        setTimeout(() => {
          const n = m.record ? 75 : 50;
          fire({ particleCount: n, angle: 60, spread: 60, origin: { x: 0, y: 0.8 }, startVelocity: 62, ticks: 230, colors, shapes: ["square"], scalar: 1.05 });
          fire({ particleCount: n, angle: 120, spread: 60, origin: { x: 1, y: 0.8 }, startVelocity: 62, ticks: 230, colors, shapes: ["square"], scalar: 1.05 });
        }, 380),
      );
      if (m.record) timers.push(setTimeout(() => fire({ particleCount: 120, spread: 160, origin: { x: 0.5, y: 0.45 }, startVelocity: 48, ticks: 260, colors, shapes: ["square"] }), 900));
    }
    if (settings.screenShake && scope.current) {
      const k = m.record ? 1.8 : 1;
      animate(scope.current, { x: [0, -12 * k, 10 * k, -6 * k, 3 * k, 0], y: [0, 6 * k, -4 * k, 2 * k, 0] }, { duration: 0.5, delay: 0.32 });
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);

  return (
    <div className="pointer-events-none absolute inset-0 z-[60]" style={{ fontSize: base }}>
      <div ref={scope} className="absolute inset-0">
        <AnimatePresence>
          {m &&
            (m.kind === "sold" ? (
              <SoldSplash key={m.key} m={m} helpers={helpers} settings={settings} compact={compact} base={base} lot={model.lot} />
            ) : (
              <UnsoldSplash key={m.key} m={m} helpers={helpers} settings={settings} compact={compact} lot={model.lot} />
            ))}
        </AnimatePresence>
      </div>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
};
