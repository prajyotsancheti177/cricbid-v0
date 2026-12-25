import { useEffect, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Moment } from "../../contract";
import { PlayerPhoto, rgb, useConfetti } from "../../kit";
import { EASE, EASE_OUT, RED, fitEm, type Ctx } from "./parts";

/**
 * SOLD / UNSOLD as a news sting.
 *   sold    BREAKING NEWS — red bars wipe across, the headline slams in
 *   record  RECORD-BREAKING — a second red wave and a RECORD SALE stamp
 *   unsold  DEVELOPING — grey, slower, no celebration
 * The shell removes the moment after holdMs; this only animates in and out.
 */

const tagsOf = (m: Moment) => [m.player.skill, m.player.playerCategory ? `Cat. ${m.player.playerCategory}` : null].filter(Boolean) as string[];

const useStingConfetti = ({ model, helpers, settings }: Ctx, origin: "top" | "bottom") => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = [helpers.teamColour(m.team), "#ffffff", RED];
    const base = { colors, shapes: ["square"], scalar: 0.85, ticks: 260, gravity: 0.9, drift: 0 };
    const timers: ReturnType<typeof setTimeout>[] = [];
    const burst = (n: number) => {
      if (origin === "top") {
        fire({ ...base, particleCount: n, angle: 300, spread: 70, startVelocity: 38, origin: { x: 0.04, y: -0.05 } });
        fire({ ...base, particleCount: n, angle: 240, spread: 70, startVelocity: 38, origin: { x: 0.96, y: -0.05 } });
      } else {
        fire({ ...base, particleCount: n, angle: 65, spread: 55, startVelocity: 55, origin: { x: 0.02, y: 1 } });
        fire({ ...base, particleCount: n, angle: 115, spread: 55, startVelocity: 55, origin: { x: 0.98, y: 1 } });
      }
    };
    timers.push(setTimeout(() => burst(m.record ? 70 : 40), 650));
    if (m.record) timers.push(setTimeout(() => burst(60), 1350));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return canvasRef;
};

const Stamp = ({ motionOn, className = "", style }: { motionOn: boolean; className?: string; style?: CSSProperties }) => (
  <motion.div
    className={`nr-stamp pointer-events-none absolute z-[8] px-[0.5em] py-[0.3em] ${className}`}
    style={style}
    initial={motionOn ? { scale: 2.6, rotate: -18, opacity: 0 } : false}
    animate={{ scale: 1, rotate: -9, opacity: 1 }}
    transition={{ delay: 1.15, type: "spring", damping: 13, stiffness: 260 }}
  >
    <div className="text-[0.42em] tracking-[0.3em]">Auction</div>
    <div>Record sale</div>
  </motion.div>
);

/** Full-frame sting for Room and Fullscreen. Position it with className/style. */
export const Sting = ({ ctx, className = "", style, stack = false }: { ctx: Ctx; className?: string; style?: CSSProperties; stack?: boolean }) => {
  const { model, helpers, settings } = ctx;
  const canvasRef = useStingConfetti(ctx, "top");
  const m = model.moment;
  const motionOn = settings.motionOn;
  return (
    <div className={`pointer-events-none ${className}`} style={style}>
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className="absolute inset-0 overflow-hidden"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.2 } }}
          >
            <StingBody m={m} ctx={ctx} stack={stack} motionOn={motionOn} />
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[20] h-full w-full" />
    </div>
  );
};

const StingBody = ({ m, ctx, stack, motionOn }: { m: Moment; ctx: Ctx; stack: boolean; motionOn: boolean }) => {
  const { helpers, settings } = ctx;
  const sold = m.kind === "sold";
  const record = sold && m.record;
  const team = sold ? m.team : null;
  const colour = sold ? helpers.teamColour(team) : "#6b7079";
  const shake = sold && settings.screenShake && motionOn;
  const barMain = sold ? RED : "#4a4f59";
  const barDeep = sold ? "#8f0d2a" : "#2c3038";
  const slow = sold ? 1 : 1.5;
  const title = record ? "Record-breaking" : sold ? "Breaking news" : "Developing story";
  const headline = sold ? `Sold to ${team?.name ?? "—"} for ${helpers.formatPts(m.amount)} Pts` : `No bids for ${m.player.name}`;
  const sweep = (delay: number) =>
    motionOn
      ? { initial: { x: "-102%" }, animate: { x: "0%" }, exit: { x: "102%", transition: { duration: 0.4, ease: EASE } }, transition: { duration: 0.42 * slow, delay, ease: EASE } }
      : {};
  return (
    <>
      {/* backdrop */}
      <motion.div
        className="absolute inset-0"
        style={{
          background: sold
            ? `radial-gradient(70% 60% at 75% 70%, rgba(${rgb(colour)},0.35), transparent 70%), radial-gradient(80% 60% at 10% 10%, rgba(225,29,72,0.25), transparent 70%), #0a0b0e`
            : "radial-gradient(70% 60% at 50% 40%, #1c1e23, #0c0d10 75%)",
        }}
        initial={motionOn ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
      />
      <div className="nr-scan absolute inset-0 opacity-30" />

      {/* record: an extra red wave crosses the whole frame */}
      {record && motionOn && (
        <motion.div
          className="absolute inset-y-0 z-[6] w-[70%] bg-[linear-gradient(90deg,transparent,rgba(225,29,72,0.9)_30%,rgba(225,29,72,0.9)_70%,transparent)]"
          initial={{ x: "-110%" }}
          animate={{ x: "160%" }}
          transition={{ duration: 0.75, delay: 0.85, ease: EASE }}
        />
      )}

      <motion.div
        className={`relative z-[5] flex h-full flex-col justify-center ${stack ? "gap-[1.6em] py-[2em]" : "gap-[2.6em] py-[3em]"}`}
        animate={shake ? { x: [0, -14, 11, -7, 4, 0] } : undefined}
        transition={{ duration: 0.42, delay: record ? 1.25 : 0.62 }}
      >
        {/* the band */}
        <div className="relative">
          <motion.div className="ml-auto h-[0.5em] w-[62%] bg-white" {...(motionOn ? { initial: { x: "102%" }, animate: { x: "0%" }, transition: { duration: 0.4 * slow, delay: 0.05, ease: EASE } } : {})} />
          <motion.div className="relative mt-[0.35em] flex items-center overflow-hidden" style={{ background: barMain, height: stack ? "4.6em" : "7.2em" }} {...sweep(0)}>
            <div className="absolute inset-y-0 right-0 w-[40%]" style={{ background: `linear-gradient(90deg, transparent, ${barDeep})` }} />
            <motion.div
              className="nr-cond relative flex items-center gap-[0.35em] whitespace-nowrap pl-[6%] font-black uppercase italic leading-none tracking-[0.01em] text-white"
              style={{ fontSize: stack ? "3em" : "5.6em" }}
              initial={motionOn ? { x: "-6%", opacity: 0 } : false}
              animate={{ x: "0%", opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.3 * slow, ease: EASE_OUT }}
            >
              {sold && <span className="nr-dot !h-[0.32em] !w-[0.32em]" />}
              {title}
            </motion.div>
          </motion.div>
          <motion.div className="flex h-[2.3em] items-center overflow-hidden bg-[var(--nr-ink)]" {...sweep(0.12)}>
            <span className="nr-cond flex h-full shrink-0 items-center whitespace-nowrap bg-white px-[0.8em] text-[1.05em] font-extrabold uppercase tracking-[0.12em] text-[var(--nr-ink)]">
              {sold ? "Auction desk" : "Update"}
            </span>
            <span className="nr-cond truncate px-[1em] text-[1.05em] font-bold uppercase tracking-[0.14em] text-white/75">
              {ctx.model.tournamentName}
              {record ? "  ·  Highest price of the auction so far" : sold ? "  ·  Hammer down" : "  ·  Player returns to the pool"}
            </span>
          </motion.div>
        </div>

        {/* the story */}
        <div className={`relative flex px-[6%] ${stack ? "flex-col items-start gap-[1.2em]" : "items-end gap-[2.4em]"}`}>
          <motion.div
            className="nr-monitor relative shrink-0"
            style={{ width: stack ? "9em" : "17em", height: stack ? "11em" : "21.5em", ...(sold ? {} : { background: "#202329" }) }}
            initial={motionOn ? { opacity: 0, y: 30 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 * slow, ease: EASE_OUT }}
          >
            <div className="absolute inset-0" style={sold ? undefined : { filter: "grayscale(1)", opacity: 0.7 }}>
              <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="nr-initials !opacity-100 text-[5em]" />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[0.45em]" style={{ background: colour }} />
            <span className="nr-bracket tl" />
            <span className="nr-bracket br" />
          </motion.div>

          <div className="relative min-w-0 flex-1 self-stretch">
            <div className="flex h-full flex-col justify-end">
              {/* the headline figure */}
              <motion.div
                className="flex items-end justify-between gap-[1em] pb-[0.5em]"
                initial={motionOn ? { opacity: 0, scale: 1.18, x: "-2%" } : false}
                animate={{ opacity: 1, scale: 1, x: "0%" }}
                style={{ transformOrigin: "0% 100%" }}
                transition={{ duration: 0.36, delay: 0.5 * slow, ease: EASE_OUT }}
              >
                <div className="min-w-0">
                  <div className={`nr-cond font-extrabold uppercase tracking-[0.22em] ${sold ? "text-[var(--nr-red)]" : "text-white/45"}`} style={{ fontSize: stack ? "1em" : "1.3em" }}>
                    {sold ? "Hammer price" : "Hammer down"}
                  </div>
                  {sold ? (
                    <div className="flex items-baseline gap-[0.2em]">
                      <span className="nr-cond nr-tnum font-black leading-[0.86] tracking-[-0.02em] text-white" style={{ fontSize: stack ? "5em" : "9.5em" }}>
                        {helpers.formatPts(m.amount)}
                      </span>
                      <span className="nr-cond font-extrabold uppercase text-[var(--nr-red)]" style={{ fontSize: stack ? "1.4em" : "2.6em" }}>
                        Pts
                      </span>
                    </div>
                  ) : (
                    <div className="nr-cond font-black uppercase leading-[0.86] tracking-[0.01em] text-white/80" style={{ fontSize: stack ? "4.4em" : "8em" }}>
                      Unsold
                    </div>
                  )}
                </div>
                {sold && team && (
                  <div className="flex shrink-0 flex-col items-center gap-[0.4em]">
                    <div className="rounded-full p-[0.3em]" style={{ background: colour }}>
                      <img src={helpers.teamLogo(team)} alt="" className="rounded-full bg-white object-cover" style={{ width: stack ? "3.4em" : "6.4em", height: stack ? "3.4em" : "6.4em" }} />
                    </div>
                  </div>
                )}
              </motion.div>
              <motion.div
                className={`nr-headbar ${sold ? "" : "nr-headbar--grey"} px-[0.4em] pb-[0.08em] pt-[0.2em]`}
                style={{ fontSize: `${fitEm(headline, stack ? 2.2 : 3.6, stack ? 22 : 40)}em` }}
                initial={motionOn ? { x: "-4%", opacity: 0 } : false}
                animate={{ x: "0%", opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.62 * slow, ease: EASE_OUT }}
              >
                {sold ? (
                  <span>
                    Sold to{" "}
                    <span className="whitespace-nowrap" style={{ boxShadow: `inset 0 -0.16em 0 ${colour}` }}>
                      {team?.name ?? "—"}
                    </span>{" "}
                    for <span className="nr-tnum whitespace-nowrap text-[var(--nr-red)]">{helpers.formatPts(m.amount)} Pts</span>
                  </span>
                ) : (
                  <span className="break-words">{headline}</span>
                )}
              </motion.div>
              <motion.div
                className="nr-subbar flex min-h-[2.4em] flex-wrap items-center gap-x-[0.8em] px-[0.8em] py-[0.3em]"
                style={{ fontSize: stack ? "1.1em" : "1.4em" }}
                initial={motionOn ? { opacity: 0, y: -12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.8 * slow, ease: EASE_OUT }}
              >
                <span className="nr-cond text-[1.2em] font-extrabold uppercase text-white">{m.player.name}</span>
                <span className="text-white/65">
                  {sold
                    ? tagsOf(m).join("  ·  ") || "Joins the squad"
                    : [...tagsOf(m), "Returns to the pool", m.player.basePrice ? `Base ${helpers.formatPts(m.player.basePrice)} Pts` : null].filter(Boolean).join("  ·  ")}
                </span>
              </motion.div>
            </div>
            {record && <Stamp motionOn={motionOn} className={stack ? "-top-[0.6em] right-0 text-[1.6em]" : "right-[9em] top-[-0.4em] text-[2.8em]"} />}
          </div>
        </div>
      </motion.div>
    </>
  );
};

/* ── Stream: the sting as a lower-third takeover over the camera ──────── */

export const StreamSting = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const canvasRef = useStingConfetti(ctx, "bottom");
  const m = model.moment;
  const motionOn = settings.motionOn;
  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[20] h-full w-full" />
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className="absolute inset-x-0 bottom-[3.9em] z-[10] h-[17em]"
            exit={{ opacity: 0, y: 30, transition: { duration: 0.35, ease: EASE } }}
          >
            <StreamStingBody m={m} ctx={ctx} motionOn={motionOn} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const StreamStingBody = ({ m, ctx, motionOn }: { m: Moment; ctx: Ctx; motionOn: boolean }) => {
  const { helpers, settings } = ctx;
  const sold = m.kind === "sold";
  const record = sold && m.record;
  const team = sold ? m.team : null;
  const colour = sold ? helpers.teamColour(team) : "#6b7079";
  const slow = sold ? 1 : 1.5;
  const title = record ? "Record-breaking" : sold ? "Breaking news" : "Developing";
  const headline = sold ? `Sold to ${team?.name ?? "—"} for ${helpers.formatPts(m.amount)} Pts` : `No bids for ${m.player.name} — unsold`;
  const pass = (delay: number, dur: number) =>
    motionOn ? { initial: { x: "-101%" }, animate: { x: ["-101%", "0%", "0%", "101%"] }, transition: { duration: dur * slow, delay, times: [0, 0.38, 0.6, 1], ease: EASE } } : { initial: { x: "-101%" } };
  const shake = sold && settings.screenShake && motionOn;
  return (
    <div className="absolute inset-0">
      {/* sweeping bars that pass through and leave the graphic behind */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[3em] z-[6] overflow-hidden">
        <motion.div className="absolute inset-x-0 top-[1.5em] h-[6.4em]" style={{ background: sold ? RED : "#565b65" }} {...pass(0, 0.9)} />
        <motion.div className="absolute inset-x-0 top-[8.4em] h-[0.7em] bg-white" {...pass(0.06, 0.9)} />
        <motion.div className="absolute inset-x-0 top-[9.6em] h-[3.4em]" style={{ background: sold ? "#8f0d2a" : "#2c3038" }} {...pass(0.1, 0.9)} />
        {record && motionOn && (
          <motion.div
            className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(225,29,72,0.95)_25%,rgba(225,29,72,0.95)_75%,transparent)]"
            initial={{ x: "-101%" }}
            animate={{ x: ["-101%", "0%", "101%"] }}
            transition={{ duration: 0.8, delay: 1.0, ease: EASE }}
          />
        )}
      </div>

      <motion.div
        className="absolute inset-x-[2.8em] bottom-[1.2em] flex items-end gap-[0.9em]"
        initial={motionOn ? { opacity: 0 } : false}
        animate={shake ? { opacity: 1, x: [0, -10, 8, -5, 3, 0] } : { opacity: 1 }}
        transition={motionOn ? { opacity: { duration: 0.01, delay: 0.38 * slow }, x: { duration: 0.4, delay: record ? 1.3 : 0.5 } } : { duration: 0 }}
      >
        <div className="nr-monitor relative h-[11.2em] w-[9.6em] shrink-0" style={sold ? undefined : { background: "#202329" }}>
          <div className="absolute inset-0" style={sold ? undefined : { filter: "grayscale(1)", opacity: 0.75 }}>
            <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="nr-initials !opacity-100 text-[3.8em]" />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[0.35em]" style={{ background: colour }} />
        </div>
        <div className="relative min-w-0 flex-1">
          <span className={`nr-tab ${sold ? "nr-tab--red" : "nr-tab--grey"} h-[2.4em] text-[1.6em] font-black`}>
            {sold && <span className="nr-dot !h-[0.4em] !w-[0.4em]" />}
            {title}
          </span>
          <div className="flex items-stretch">
            <div className={`nr-headbar ${sold ? "" : "nr-headbar--grey"} flex min-h-[2em] min-w-0 flex-1 items-center px-[0.4em] pt-[0.14em]`} style={{ fontSize: `${fitEm(headline, 3.3, 40)}em` }}>
              {sold ? (
                <span className="truncate">
                  Sold to <span style={{ boxShadow: `inset 0 -0.14em 0 ${colour}` }}>{team?.name ?? "—"}</span> for{" "}
                  <span className="nr-tnum text-[var(--nr-red)]">{helpers.formatPts(m.amount)} Pts</span>
                </span>
              ) : (
                <span className="truncate">{headline}</span>
              )}
            </div>
            {sold && team && (
              <div className="flex shrink-0 items-center px-[1em]" style={{ background: colour }}>
                <img src={helpers.teamLogo(team)} alt="" className="h-[4.2em] w-[4.2em] rounded-full bg-white object-cover" />
              </div>
            )}
          </div>
          <div className="nr-subbar flex h-[2.3em] items-center gap-[0.8em] px-[0.7em] text-[1.2em]">
            <span className="nr-cond text-[1.2em] font-extrabold uppercase text-white">{m.player.name}</span>
            <span className="truncate text-white/65">
              {sold
                ? [team?.name ? `Joins ${team.name}` : null, ...tagsOf(m)].filter(Boolean).join("  ·  ")
                : ["Returns to the pool", m.player.basePrice ? `Base ${helpers.formatPts(m.player.basePrice)} Pts` : null].filter(Boolean).join("  ·  ")}
            </span>
          </div>
          {record && <Stamp motionOn={motionOn} className="-top-[1.5em] right-[6.5em] text-[2.1em]" />}
        </div>
      </motion.div>
    </div>
  );
};
