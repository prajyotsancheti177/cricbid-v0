import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../contract";
import { PlayerPhoto, RollingNumber, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../kit";

/**
 * REFERENCE THEME — copy this folder to start a theme, then make it yours.
 *
 * It is deliberately plain. What it gets right, and every theme must keep:
 *   • every state: a player up with no bids; bidding; between lots (player
 *     null); SOLD and UNSOLD (model.moment, while model.player is null);
 *     a server notice; the countdown when present
 *   • the host's screen: team tiles are buttons that call host.bid(team._id),
 *     and `host.dockHeight` px stay clear at the bottom
 *   • privacy: helpers.masked(player) blurs the photo (PlayerPhoto does it)
 *   • settings: motionOn, confetti, screenShake, bidFeed, teamColours
 *   • Stream is transparent except its own panels
 *
 * Fonts: load with useGoogleFonts and always keep a system fallback.
 */

const FONT = '"Inter", ui-sans-serif, system-ui, sans-serif';

const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/* ── Pieces shared by the three views ─────────────────────────────────── */

const PriceBlock = ({ model, helpers, settings, size = "lg" }: { model: StageModel; helpers: StageHelpers; settings: StageSettings; size?: "lg" | "md" }) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-5">
      {/* Flash on every bid (up) and undo (down). Keyed so each one replays. */}
      {model.pulse && settings.motionOn && (
        <motion.div
          key={model.pulse.key}
          className="pointer-events-none absolute inset-0"
          style={{ background: model.pulse.direction === "up" ? colour : "#64748b" }}
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.7 }}
        />
      )}
      <div className="relative text-xs font-bold uppercase tracking-[0.2em] text-white/50">{model.currentBid > 0 ? "Current bid" : "Opening at"}</div>
      <div className="relative flex items-baseline gap-2">
        <RollingNumber
          value={priceOf(model)}
          motionOn={settings.motionOn}
          className={size === "lg" ? "text-7xl font-black tabular-nums" : "text-5xl font-black tabular-nums"}
          style={{ color: leader ? colour : "white" }}
        />
        <span className="text-xl font-bold text-white/50">Pts</span>
      </div>
      <div className="relative h-7 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={leader?._id ?? "none"}
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -18, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="truncate text-lg font-bold"
            style={{ color: leader ? colour : "rgba(255,255,255,0.4)" }}
          >
            {leader ? leader.name : "No bids yet"}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const PlayerCard = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player;
  return (
    <AnimatePresence mode="wait">
      {p ? (
        <motion.div
          key={model.playerKey}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.4 }}
          className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-white/5">
            <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="text-7xl" />
          </div>
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider">
                {model.serial !== null && <span className="rounded bg-white/10 px-2 py-0.5">#{model.serial}</span>}
                {p.playerCategory && <span className="rounded bg-white/10 px-2 py-0.5">{p.playerCategory}</span>}
                {p.skill && <span className="rounded bg-white/10 px-2 py-0.5">{p.skill}</span>}
              </div>
              <h1 className="mt-3 text-5xl font-black leading-tight">{p.name}</h1>
              <p className="mt-1 text-white/60">Base price {helpers.formatPts(model.openingBid)} Pts</p>
              {model.cricHeroes && (
                <p className="mt-3 text-sm text-white/60">
                  {model.cricHeroes.matches ?? "–"} matches · {model.cricHeroes.runs ?? "–"} runs · {model.cricHeroes.wickets ?? "–"} wickets
                </p>
              )}
            </div>
            <PriceBlock model={model} helpers={helpers} settings={settings} />
          </div>
        </motion.div>
      ) : (
        <motion.div key="between" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex min-h-[40vh] items-center justify-center text-center">
          <div>
            <div className="text-4xl font-black">{model.notice ?? "Next player coming up"}</div>
            <div className="mt-2 text-white/50">{model.tournamentName}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** SOLD / UNSOLD, full frame. Plays when model.moment changes; the shell takes it down after holdMs. */
const ResultOverlay = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = [helpers.teamColour(m.team), "#ffffff", "#facc15"];
    const t = setTimeout(() => fire({ particleCount: m.record ? 140 : 80, spread: 80, origin: { y: 0.6 }, colors }), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  const colour = m && m.kind === "sold" ? helpers.teamColour(m.team) : "#64748b";
  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[61] h-full w-full" />
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center"
            style={{ background: `radial-gradient(ellipse at center, rgba(${rgb(colour)},0.35), rgba(5,6,10,0.92) 65%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <motion.div
              className="text-center"
              animate={settings.screenShake && m.kind === "sold" ? { x: [0, -10, 8, -5, 3, 0] } : undefined}
              transition={{ duration: 0.4, delay: 0.25 }}
            >
              <motion.div
                className="inline-block rounded-xl border-4 px-6 text-8xl font-black uppercase"
                style={{ borderColor: colour, color: "white" }}
                initial={{ scale: 2, rotate: -14, opacity: 0 }}
                animate={{ scale: 1, rotate: -6, opacity: 1 }}
                transition={{ type: "spring", damping: 12, stiffness: 200 }}
              >
                {m.kind === "sold" ? "Sold" : "Unsold"}
              </motion.div>
              <div className="mt-6 text-5xl font-black">{m.player.name}</div>
              {m.kind === "sold" ? (
                <div className="mt-3 text-2xl text-white/80">
                  to <span style={{ color: colour }}>{m.team?.name}</span> for{" "}
                  <span className="font-black text-yellow-300">{helpers.formatPts(m.amount)} Pts</span>
                  {m.record && <div className="mt-3 text-sm font-black uppercase tracking-[0.3em] text-yellow-300">Record sale</div>}
                </div>
              ) : (
                <div className="mt-3 text-xl text-white/60">Not sold this round</div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(["Inter:wght@400;600;800;900"]);
  return (
    <div className="fixed inset-0 overflow-y-auto bg-[#0a0b10] text-white" style={{ fontFamily: FONT, paddingBottom: host.dockHeight }}>
      <div className="mx-auto max-w-[1500px] space-y-6 p-6">
        <header className="flex items-center justify-between">
          <div className="text-xl font-black">{model.tournamentName}</div>
          <div className="text-sm text-white/50">
            {model.category && model.category !== "All" ? `${model.category} · ` : ""}
            {model.viewerCount !== null ? `${model.viewerCount} watching` : ""}
            {model.countdown ? ` · ${model.countdown.secondsLeft}s` : ""}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <PlayerCard model={model} helpers={helpers} settings={settings} />
          {settings.bidFeed && (
            <ul className="space-y-1.5">
              {model.feed.slice(0, 8).map((b) => (
                <li key={b.key} className="flex justify-between rounded-lg bg-white/5 px-3 py-1.5 text-sm">
                  <span style={{ color: helpers.teamColour({ name: b.teamName, _id: b.teamId }) }}>{b.teamName}</span>
                  <span className="font-bold tabular-nums">{helpers.formatPts(b.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {model.teams.map((t) => {
            const st = helpers.teamStatus(t);
            const Tag = host.isHost ? "button" : "div";
            return (
              <Tag
                key={t._id}
                type={host.isHost ? "button" : undefined}
                onClick={host.isHost ? () => host.bid(String(t._id)) : undefined}
                className="rounded-xl border p-3 text-left"
                style={{ borderColor: st.leading ? helpers.teamColour(t) : "rgba(255,255,255,0.1)" }}
              >
                <div className="flex items-center gap-2">
                  <img src={helpers.teamLogo(t)} alt="" className="h-8 w-8 rounded-full object-cover" />
                  <span className="truncate font-bold">{t.name}</span>
                </div>
                <div className="mt-1 text-sm text-white/60">
                  {helpers.formatPts(t.remainingBudget ?? 0)} left · {st.slotsLeft} slots
                </div>
                {host.isHost && (
                  <div className="mt-1 text-xs font-bold" style={{ color: st.squadFull || st.overPurse || st.overMaxBid ? "#f87171" : "rgba(255,255,255,0.6)" }}>
                    {st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`}
                  </div>
                )}
              </Tag>
            );
          })}
        </div>
      </div>
      <ResultOverlay model={model} helpers={helpers} settings={settings} />
    </div>
  );
};

/* ── Fullscreen (1920×1080, fills the frame) ──────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(["Inter:wght@400;600;800;900"]);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0a0b10] p-12 text-white" style={{ fontFamily: FONT }}>
      <PlayerCard model={model} helpers={helpers} settings={settings} />
      <ResultOverlay model={model} helpers={helpers} settings={settings} />
    </div>
  );
};

/* ── Stream (1920×1080, TRANSPARENT, over a camera) ───────────────────── */

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(["Inter:wght@400;600;800;900"]);
  const p = model.player;
  const m = model.moment;
  return (
    <div className="fixed inset-0 overflow-hidden text-white" style={{ fontFamily: FONT }}>
      <div className="absolute inset-x-12 bottom-12">
        <AnimatePresence mode="wait">
          {m ? (
            <motion.div key={`m${m.key}`} initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }} className="rounded-2xl bg-black/85 p-6 text-4xl font-black">
              {m.kind === "sold" ? `SOLD · ${m.player.name} → ${m.team?.name} · ${helpers.formatPts(m.amount)} Pts` : `UNSOLD · ${m.player.name}`}
            </motion.div>
          ) : p ? (
            <motion.div key={model.playerKey} initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }} className="flex items-center gap-6 rounded-2xl bg-black/85 p-5">
              <div className="h-28 w-28 overflow-hidden rounded-full">
                <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="text-4xl" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-5xl font-black">{p.name}</div>
                <div className="text-white/60">{[p.playerCategory, p.skill].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="w-[26rem]"><PriceBlock model={model} helpers={helpers} settings={settings} size="md" /></div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
