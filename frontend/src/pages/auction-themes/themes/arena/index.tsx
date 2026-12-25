import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import type { Player } from "@/types/auction";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import {
  Beam,
  BidLog,
  Chevrons,
  DraftCard,
  EASE_OUT,
  EASE_SNAP,
  FONTS,
  LIME,
  LIME_RGB,
  PricePanel,
  RoleHex,
  RoleIcon,
  Sparks,
  Stage,
  StatBlock,
  TeamPanel,
  cssVars,
  fitPx,
  ink,
  priceOf,
  roleOf,
  shade,
  splitName,
  teamCode,
  teamId,
  useViewport,
} from "./parts";
import { ResultSplash } from "./splash";
import "./arena.css";

/**
 * ARENA — an esports championship broadcast for a cricket auction.
 *
 * Graphite, acid lime and the team colours. The player comes up as a draft
 * pick; teams sit on an angled draft board; every bid fires an energy beam
 * from the bidding team's panel into the price; SOLD is a PICKED / LOCKED IN
 * takeover in the team's colour, a record sale adds a screen-wide burst.
 */

const tournamentInitials = (name: string) =>
  (name || "CB")
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w[0] || ""))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const Emblem = ({ name, size }: { name: string; size: number }) => (
  <div className="ar-hex relative flex shrink-0 items-center justify-center" style={{ width: size * 1.12, height: size, background: LIME }}>
    <div className="ar-hex absolute flex items-center justify-center" style={{ inset: Math.max(2, size * 0.07), background: "#0b0e12" }}>
      <span className="ar-display" style={{ fontSize: size * 0.36, color: LIME }}>
        {tournamentInitials(name)}
      </span>
    </div>
  </div>
);

const Chip = ({ label, value, hot, big }: { label: string; value: string; hot?: boolean; big?: boolean }) => (
  <div
    className="ar-frame ar-slant shrink-0"
    style={cssVars({ "--edge": hot ? "#fb7185" : "rgba(255,255,255,0.12)", "--s": big ? "14px" : "10px", "--fill": "rgba(16,19,24,0.92)" })}
  >
    <div className="ar-frame-in ar-slant" />
    <div className="relative flex items-baseline" style={{ gap: big ? 10 : 7, padding: big ? "8px 26px" : "5px 18px" }}>
      <span className="ar-label text-white/45" style={{ fontSize: big ? 12 : 9, letterSpacing: "0.18em" }}>
        {label}
      </span>
      <span className="ar-num leading-none" style={{ fontSize: big ? 26 : 17, color: hot ? "#fb7185" : "#fff" }}>
        {value}
      </span>
    </div>
  </div>
);

const LiveTag = ({ big }: { big?: boolean }) => (
  <div className="ar-label flex items-center gap-1.5" style={{ color: LIME, fontSize: big ? 14 : 10 }}>
    <span className="ar-live-dot inline-block rounded-full" style={{ width: big ? 9 : 6, height: big ? 9 : 6, background: "#f43f5e" }} />
    Live auction
  </div>
);

const metaChips = (model: StageModel) => {
  const out: { label: string; value: string; hot?: boolean }[] = [];
  if (model.lot) out.push({ label: "Pick", value: String(model.lot).padStart(2, "0") });
  if (model.category && model.category !== "All") out.push({ label: "Category", value: model.category });
  if (model.viewerCount !== null) out.push({ label: "Watching", value: String(model.viewerCount) });
  if (model.countdown && model.player) out.push({ label: "Clock", value: `${model.countdown.secondsLeft}s`, hot: model.countdown.secondsLeft <= 5 });
  return out;
};

/* ── Player heading: role line + first name + big surname ─────────────── */

const PlayerHeading = ({ player, model, motionOn, widthPx, maxPx, labelPx }: { player: Player; model: StageModel; motionOn: boolean; widthPx: number; maxPx: number; labelPx: number }) => {
  const role = roleOf(player.skill);
  const [first, last] = splitName(player.name);
  const lastPx = fitPx(last, maxPx, widthPx);
  return (
    <div className="min-w-0">
      <motion.div
        className="ar-label flex flex-wrap items-center gap-x-3 gap-y-1"
        style={{ color: LIME, fontSize: labelPx }}
        initial={motionOn ? { opacity: 0, x: -20 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.25, ease: EASE_OUT }}
      >
        <span className="flex items-center gap-2">
          <RoleIcon role={role.key} style={{ width: labelPx * 1.5, height: labelPx * 1.5 }} />
          {role.label}
        </span>
        {player.playerCategory && <span className="text-white/45">Category {player.playerCategory}</span>}
        {model.serial !== null && <span className="text-white/45">#{model.serial}</span>}
      </motion.div>
      {first && (
        <div className="overflow-hidden" style={{ marginTop: labelPx * 0.5 }}>
          <motion.div
            className="ar-display truncate uppercase text-white/60"
            style={{ fontSize: Math.max(16, lastPx * 0.36), lineHeight: 1.1 }}
            initial={motionOn ? { y: "105%" } : false}
            animate={{ y: 0 }}
            transition={{ duration: 0.5, delay: 0.32, ease: EASE_OUT }}
          >
            {first}
          </motion.div>
        </div>
      )}
      <div className="overflow-hidden">
        <motion.h1
          className="ar-display break-words uppercase text-white"
          style={{ fontSize: lastPx, lineHeight: 1 }}
          initial={motionOn ? { y: "105%" } : false}
          animate={{ y: 0 }}
          transition={{ duration: 0.55, delay: 0.4, ease: EASE_OUT }}
        >
          {last}
        </motion.h1>
      </div>
    </div>
  );
};

/* ── Between lots ─────────────────────────────────────────────────────── */

const Between = ({ model, big, vw }: { model: StageModel; big?: boolean; vw: number }) => {
  const headPx = big ? 150 : Math.max(44, Math.min(140, vw * 0.075));
  return (
    <motion.div
      key="between"
      className="flex h-full min-h-[280px] flex-col items-center justify-center text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex w-full items-center justify-center" style={{ gap: big ? 28 : 16 }}>
        <Chevrons className="flex-1" style={{ maxWidth: big ? 380 : 260, height: big ? 26 : 16, opacity: 0.7, transform: "scaleX(-1)" }} size={big ? 26 : 16} />
        <Emblem name={model.tournamentName} size={big ? 96 : 56} />
        <Chevrons className="flex-1" style={{ maxWidth: big ? 380 : 260, height: big ? 26 : 16, opacity: 0.7 }} size={big ? 26 : 16} />
      </div>
      {model.notice ? (
        <div className="ar-display mt-6 max-w-[90%] uppercase text-white" style={{ fontSize: Math.min(headPx * 0.42, 64), lineHeight: 1.1 }}>
          {model.notice}
        </div>
      ) : (
        <>
          <div className="ar-display mt-5 uppercase text-white" style={{ fontSize: headPx, lineHeight: 0.92 }}>
            Next <span style={{ color: LIME }}>pick</span>
          </div>
          <div className="ar-label mt-3 text-white/55" style={{ fontSize: big ? 22 : 13, letterSpacing: "0.5em" }}>
            Incoming
          </div>
        </>
      )}
      <div className="ar-label mt-6 text-white/40" style={{ fontSize: big ? 16 : 11 }}>
        {model.tournamentName}
      </div>
    </motion.div>
  );
};

/* ── Draft board header ──────────────────────────────────────────────── */

const BoardHeader = ({ model, big }: { model: StageModel; big?: boolean }) => (
  <div className="ar-label mb-2.5 flex items-center gap-3 text-white/45" style={{ fontSize: big ? 14 : 10 }}>
    <span style={{ width: big ? 22 : 14, height: 2, background: LIME }} />
    Draft board
    <span className="h-px flex-1 bg-white/10" />
    <span>{model.teams.length} teams</span>
  </div>
);

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const { w: vw, h: vh } = useViewport();
  const contentRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const panels = useRef<Record<string, HTMLElement | null>>({});
  const register = useCallback((id: string, el: HTMLElement | null) => {
    panels.current[id] = el;
  }, []);
  const p = model.player;
  const bidder = model.feed[0];
  const beamColour = bidder ? helpers.teamColour({ _id: bidder.teamId, name: bidder.teamName }) : LIME;
  const compact = vw < 768;
  const lg = vw >= 1024;
  const base = Math.max(10, Math.min(22, vw * 0.0105));
  const nameWidth = lg ? (vw - 360) * 0.56 : vw - 32;
  const avail = vh - host.dockHeight;
  const numberPx = compact ? 72 : Math.max(64, Math.min(vw * 0.1, (avail - 380) * 0.3, 210));
  const showStats = compact || !lg || avail >= 800 || !!model.cricHeroes;
  const crest = vw >= 1500 ? Math.min(150, vw * 0.065) : undefined;
  const chips = metaChips(model);

  return (
    <div className={`th-arena ar-bg fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "ar-still"}`} style={{ paddingBottom: host.dockHeight }}>
      <div aria-hidden className="ar-hexgrid pointer-events-none fixed inset-0" />
      <div aria-hidden className="ar-drift pointer-events-none fixed left-[15%] top-[-35%] h-[80vh] w-[70vw]" style={{ background: `radial-gradient(closest-side, rgba(${LIME_RGB},0.07), transparent)` }} />

      <div ref={contentRef} className="relative mx-auto flex min-h-full w-full max-w-[2400px] flex-col gap-3 px-3 pt-3 sm:px-5 lg:h-full lg:min-h-[600px] lg:gap-4">
        {/* Top bar */}
        <header className="flex flex-wrap items-center gap-3">
          <Emblem name={model.tournamentName} size={compact ? 34 : 42} />
          <div className="min-w-0 flex-1">
            <LiveTag />
            <div className="ar-display truncate uppercase text-white" style={{ fontSize: compact ? 15 : 20 }}>
              {model.tournamentName}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Chip key={c.label} {...c} />
            ))}
          </div>
        </header>

        {/* Stage */}
        <main className="relative flex-1">
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div
                key={model.playerKey ?? "p"}
                className={`grid h-full gap-4 ${settings.bidFeed ? "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)_15rem] xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)_18rem]" : "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]"}`}
                exit={{ opacity: 0, x: 40, transition: { duration: 0.3 } }}
              >
                <motion.div
                  className="flex h-[min(380px,32vh)] justify-center md:h-[min(380px,52vh)] lg:h-full lg:min-h-0 lg:justify-start"
                  initial={settings.motionOn ? { opacity: 0, x: -50 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, ease: EASE_OUT }}
                >
                  <div className="h-full" style={{ aspectRatio: "4 / 5", maxWidth: "100%" }}>
                    <DraftCard player={p} helpers={helpers} edge={model.leadingTeam ? helpers.teamColour(model.leadingTeam) : LIME} lot={model.lot} serial={model.serial} motionOn={settings.motionOn} />
                  </div>
                </motion.div>
                <div className="flex min-h-0 min-w-0 flex-col justify-between gap-3">
                  <div className="flex flex-col gap-3">
                    <PlayerHeading player={p} model={model} motionOn={settings.motionOn} widthPx={nameWidth} maxPx={compact ? 52 : Math.min(112, vw * 0.06, avail * 0.095)} labelPx={compact ? 10 : 12} />
                    {showStats && <StatBlock model={model} helpers={helpers} motionOn={settings.motionOn} />}
                  </div>
                  <motion.div initial={settings.motionOn ? { opacity: 0, x: 40 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT }}>
                    <PricePanel model={model} helpers={helpers} settings={settings} priceRef={priceRef} numberPx={numberPx} emblem={crest} big={vw >= 1800 && vh >= 1000} />
                  </motion.div>
                </div>
                {settings.bidFeed && (
                  <div className="hidden min-h-0 lg:flex lg:flex-col">
                    <BidLog model={model} helpers={helpers} max={9} />
                  </div>
                )}
              </motion.div>
            ) : (
              <Between key="between" model={model} vw={vw} />
            )}
          </AnimatePresence>
        </main>

        {/* Draft board */}
        <section>
          <BoardHeader model={model} />
          <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 min-[480px]:grid-cols-2 md:grid-cols-4 min-[2200px]:grid-cols-8">
            {model.teams.map((t) => (
              <TeamPanel key={teamId(t)} team={t} helpers={helpers} model={model} settings={settings} isHost={host.isHost} onBid={host.bid} register={register} variant="room" />
            ))}
          </div>
        </section>

        {settings.bidFeed && p && (
          <div className="lg:hidden">
            <BidLog model={model} helpers={helpers} max={5} />
          </div>
        )}

        {/* Footer strip — the right end stays empty for the shell's control pill */}
        <footer className="flex h-11 shrink-0 items-center gap-3 pb-1 max-md:mb-14">
          <Chevrons style={{ width: 64, height: 12, opacity: 0.75 }} size={12} />
          <span className="ar-label truncate text-white/45" style={{ fontSize: 10 }}>
            {p ? `Raise +${helpers.formatPts(model.bidIncrement)} Pts · Opening ${helpers.formatPts(model.openingBid)} Pts` : model.tournamentName}
          </span>
          <span className="hidden w-[340px] shrink-0 md:block" />
        </footer>

        <Beam
          containerRef={contentRef}
          getFrom={() => (bidder ? panels.current[bidder.teamId] ?? null : null)}
          getTo={() => priceRef.current}
          pulse={model.pulse}
          colour={beamColour}
          motionOn={settings.motionOn}
        />
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60]" style={{ bottom: host.dockHeight }}>
        <ResultSplash model={model} helpers={helpers} settings={settings} base={base} compact={compact} />
      </div>
    </div>
  );
};

/* ── Fullscreen (1920×1080) ───────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const stageRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const panels = useRef<Record<string, HTMLElement | null>>({});
  const register = useCallback((id: string, el: HTMLElement | null) => {
    panels.current[id] = el;
  }, []);
  const p = model.player;
  const bidder = model.feed[0];
  const beamColour = bidder ? helpers.teamColour({ _id: bidder.teamId, name: bidder.teamName }) : LIME;
  const chips = metaChips(model);

  return (
    <Stage still={!settings.motionOn}>
      <div ref={stageRef} className="absolute inset-0 overflow-hidden">
        <div aria-hidden className="ar-hexgrid absolute inset-0" />
        <div aria-hidden className="ar-drift absolute left-[20%] top-[-40%] h-[900px] w-[1300px]" style={{ background: `radial-gradient(closest-side, rgba(${LIME_RGB},0.08), transparent)` }} />
        <div aria-hidden className="absolute inset-x-0 top-[112px] h-px" style={{ background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.1) 20%, rgba(255,255,255,0.1) 80%, transparent)` }} />

        {/* Top bar */}
        <header className="absolute left-16 right-16 top-[30px] flex h-[64px] items-center gap-5">
          <Emblem name={model.tournamentName} size={60} />
          <div className="min-w-0 flex-1">
            <LiveTag big />
            <div className="ar-display truncate uppercase text-white" style={{ fontSize: 30, lineHeight: 1.1 }}>
              {model.tournamentName}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {chips.map((c) => (
              <Chip key={c.label} {...c} big />
            ))}
          </div>
        </header>

        {/* Stage */}
        <main className="absolute left-16 right-16 top-[134px] h-[656px]">
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div key={model.playerKey ?? "p"} className="flex h-full gap-10" exit={{ opacity: 0, x: 60, transition: { duration: 0.3 } }}>
                <motion.div className="h-full w-[504px] shrink-0" initial={settings.motionOn ? { opacity: 0, x: -70 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, ease: EASE_OUT }}>
                  <DraftCard player={p} helpers={helpers} edge={model.leadingTeam ? helpers.teamColour(model.leadingTeam) : LIME} lot={model.lot} serial={model.serial} motionOn={settings.motionOn} big />
                </motion.div>
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div className="flex flex-col gap-4">
                    <PlayerHeading player={p} model={model} motionOn={settings.motionOn} widthPx={settings.bidFeed ? 800 : 1150} maxPx={104} labelPx={16} />
                    <StatBlock model={model} helpers={helpers} motionOn={settings.motionOn} big />
                  </div>
                  <motion.div initial={settings.motionOn ? { opacity: 0, x: 60 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: 0.3, ease: EASE_OUT }}>
                    <PricePanel model={model} helpers={helpers} settings={settings} priceRef={priceRef} numberPx={150} big emblem={140} />
                  </motion.div>
                </div>
                {settings.bidFeed && (
                  <motion.div className="flex w-[350px] shrink-0 flex-col" initial={settings.motionOn ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                    <BidLog model={model} helpers={helpers} max={10} big />
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <Between key="between" model={model} big vw={1920} />
            )}
          </AnimatePresence>
        </main>

        {/* Draft board */}
        <section className="absolute bottom-[44px] left-16 right-16">
          <BoardHeader model={model} big />
          <div className="grid grid-cols-8 gap-[14px]">
            {model.teams.slice(0, 8).map((t) => (
              <TeamPanel key={teamId(t)} team={t} helpers={helpers} model={model} settings={settings} isHost={false} register={register} variant="board" />
            ))}
          </div>
        </section>

        <Beam
          containerRef={stageRef}
          getFrom={() => (bidder ? panels.current[bidder.teamId] ?? null : null)}
          getTo={() => priceRef.current}
          pulse={model.pulse}
          colour={beamColour}
          motionOn={settings.motionOn}
          thickness={7}
        />

        <ResultSplash model={model} helpers={helpers} settings={settings} base={20} compact={false} />
      </div>
    </Stage>
  );
};

/* ── Stream (1920×1080, transparent) ──────────────────────────────────── */

const PurseBar = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => {
  const leaderId = model.player ? teamId(model.leadingTeam) : "";
  return (
    <div className="absolute left-1/2 top-[30px] flex -translate-x-1/2 items-center gap-[6px]">
      <div className="ar-slant-l ar-label mr-1 flex h-[44px] items-center gap-2 pl-4 pr-6 text-black" style={{ background: LIME, fontSize: 13, ...cssVars({ "--s": "12px" }) }}>
        <span className="ar-live-dot inline-block h-2 w-2 rounded-full bg-[#0a0c0f]" />
        Purse
      </div>
      {model.teams.slice(0, 10).map((t) => {
        const c = helpers.teamColour(t);
        const lead = teamId(t) === leaderId;
        return (
          <div
            key={teamId(t)}
            className="ar-frame ar-slant"
            style={cssVars({ "--edge": lead ? LIME : "rgba(255,255,255,0.14)", "--bw": lead ? "2px" : "1px", "--s": "12px", "--fill": lead ? `linear-gradient(100deg, rgba(${rgb(c)},0.55), rgba(10,12,15,0) 75%), #0a0c0f` : "#0c0e12" })}
          >
            <div className="ar-frame-in ar-slant" />
            <div className="absolute inset-y-0 left-0" style={{ width: 20, background: c, clipPath: "polygon(12px 0,20px 0,8px 100%,0 100%)" }} />
            <div className="relative flex h-[44px] items-center gap-2.5 pl-7 pr-5">
              <span className="ar-display text-[17px] text-white">{teamCode(t.name)}</span>
              <span className="ar-num text-[22px] leading-none" style={{ color: lead ? "#fff" : "rgba(255,255,255,0.8)" }}>
                {helpers.formatPts(t.remainingBudget ?? 0)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const streamStats = (model: StageModel, helpers: StageHelpers) => {
  const ch = model.cricHeroes;
  const p = model.player;
  if (ch) {
    return [
      ch.matches !== null ? { k: "Mat", v: String(ch.matches) } : null,
      ch.runs !== null ? { k: "Runs", v: helpers.formatPts(ch.runs) } : null,
      ch.wickets !== null ? { k: "Wkts", v: String(ch.wickets) } : null,
    ].filter(Boolean) as { k: string; v: string }[];
  }
  return [{ k: "Base", v: helpers.formatPts(model.openingBid) }, p?.age ? { k: "Age", v: String(p.age) } : null].filter(Boolean) as { k: string; v: string }[];
};

const LowerThird = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player as Player;
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : LIME;
  const role = roleOf(p.skill);
  const [first, last] = splitName(p.name);
  const mo = settings.motionOn;
  const [scope, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (!model.pulse || !mo || !scope.current) return;
    animate(scope.current, model.pulse.direction === "up" ? { scale: [1.12, 1] } : { y: [0, 8, 0] }, { duration: 0.34, ease: EASE_SNAP });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const cd = model.countdown;
  const cdShare = cd && cd.total > 0 ? cd.secondsLeft / cd.total : 1;

  return (
    <motion.div
      className="absolute bottom-[54px] left-[64px] right-[64px] h-[212px]"
      initial={mo ? { opacity: 0, y: 70 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 70, transition: { duration: 0.3 } }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      <div className="flex h-[200px] items-stretch gap-[10px]">
        {/* Photo */}
        <motion.div className="relative w-[176px] shrink-0" initial={mo ? { x: -40, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.45, delay: 0.1, ease: EASE_OUT }}>
          <div className="ar-frame ar-chamfer h-full w-full" style={cssVars({ "--edge": colour, "--c": "18px", "--bw": "3px", "--fill": "#0d1014" })}>
            <div className="ar-frame-in ar-chamfer overflow-hidden" style={cssVars({ "--c": "17px" })}>
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 30%, rgba(${rgb(colour)},0.35), transparent 70%), #12151a` }} />
              <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="ar-display text-[64px] text-white/70" />
              <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(0deg, rgba(8,10,13,0.85), transparent)" }} />
            </div>
          </div>
          <div className="absolute -bottom-2 -right-4">
            <RoleHex role={role.key} size={50} />
          </div>
        </motion.div>

        {/* Name slab */}
        <div className="ar-slant-l relative min-w-0 flex-1 overflow-hidden" style={{ background: "linear-gradient(100deg, rgba(10,12,15,0.94), rgba(14,17,21,0.9))", ...cssVars({ "--s": "26px" }) }}>
          <div className="absolute inset-y-0 left-0 w-[5px]" style={{ background: LIME }} />
          <div className="ar-hexgrid absolute inset-0 opacity-60" />
          <div className="relative flex h-full flex-col justify-center pl-9 pr-12">
            <motion.div className="ar-label flex items-center gap-3 text-[14px]" style={{ color: LIME }} initial={mo ? { opacity: 0, x: -14 } : false} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
              {model.lot ? <span>Pick {String(model.lot).padStart(2, "0")}</span> : null}
              <span className="text-white/35">/</span>
              <span>{role.label}</span>
              {p.playerCategory && (
                <>
                  <span className="text-white/35">/</span>
                  <span className="text-white/55">Category {p.playerCategory}</span>
                </>
              )}
            </motion.div>
            {first && (
              <div className="overflow-hidden">
                <motion.div className="ar-display truncate uppercase text-white/60" style={{ fontSize: 28, lineHeight: 1.15 }} initial={mo ? { y: "105%" } : false} animate={{ y: 0 }} transition={{ delay: 0.3, duration: 0.45, ease: EASE_OUT }}>
                  {first}
                </motion.div>
              </div>
            )}
            <div className="overflow-hidden">
              <motion.div className="ar-display truncate uppercase text-white" style={{ fontSize: fitPx(last, 74, 620), lineHeight: 1.02 }} initial={mo ? { y: "105%" } : false} animate={{ y: 0 }} transition={{ delay: 0.38, duration: 0.5, ease: EASE_OUT }}>
                {last}
              </motion.div>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Chevrons style={{ width: 54, height: 12, opacity: 0.8 }} size={12} />
              <span className="ar-label text-[12px] text-white/50">Next raise +{helpers.formatPts(model.bidIncrement)} Pts</span>
            </div>
            <div className="absolute right-14 top-1/2 flex -translate-y-1/2 gap-3">
              {streamStats(model, helpers).map((st, i) => (
                <motion.div
                  key={st.k}
                  className="ar-frame ar-slant"
                  style={cssVars({ "--edge": "rgba(255,255,255,0.12)", "--s": "12px", "--fill": "rgba(20,24,30,0.9)" })}
                  initial={mo ? { opacity: 0, y: 14 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.07, duration: 0.35 }}
                >
                  <div className="ar-frame-in ar-slant" />
                  <div className="relative px-6 py-2 text-center">
                    <div className="ar-label text-[11px] text-white/45">{st.k}</div>
                    <div className="ar-num text-[34px] leading-none text-white">{st.v}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Price slab */}
        <motion.div className="relative w-[540px] shrink-0" initial={mo ? { x: 50, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.45, delay: 0.2, ease: EASE_OUT }}>
          <div
            className="ar-frame ar-slant h-full"
            style={cssVars({
              "--edge": leader ? colour : `rgba(${LIME_RGB},0.55)`,
              "--bw": "2px",
              "--s": "26px",
              "--fill": leader ? `linear-gradient(110deg, ${shade(colour, 0.62)}, rgba(10,12,15,0.95) 78%)` : "rgba(10,12,15,0.94)",
            })}
          >
            <div className="ar-frame-in ar-slant overflow-hidden">
              {model.pulse && mo && (
                <>
                  <motion.div key={`f${model.pulse.key}`} className="absolute inset-0" style={{ background: model.pulse.direction === "up" ? colour : "#475569" }} initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
                  {model.pulse.direction === "up" && (
                    <motion.div
                      key={`s${model.pulse.key}`}
                      className="absolute inset-y-0 w-1/3"
                      style={{ background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)` }}
                      initial={{ x: "-120%", skewX: -20 }}
                      animate={{ x: "380%" }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                    />
                  )}
                </>
              )}
            </div>
            <div className="relative flex h-full flex-col justify-center pl-12 pr-10">
              <div className="ar-label text-[14px]" style={{ color: leader ? "#fff" : LIME, opacity: leader ? 0.8 : 1 }}>
                {model.currentBid > 0 ? "Current bid" : "Opening at"}
              </div>
              <div ref={scope} className="flex h-[100px] origin-left items-center gap-3">
                <div className="flex h-[100px] items-center overflow-hidden"><RollingNumber value={priceOf(model)} motionOn={mo} className="ar-num block text-white" style={{ fontSize: 96, lineHeight: 1 }} /></div>
                <span className="ar-display self-end pb-3 text-[26px]" style={{ color: LIME }}>
                  PTS
                </span>
              </div>
              <div className="relative h-[32px] overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div
                    key={teamId(leader) || "none"}
                    className="absolute inset-0 flex items-center gap-2.5"
                    initial={mo ? { y: 34, opacity: 0 } : false}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -34, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE_SNAP }}
                  >
                    {leader ? (
                      <>
                        <img src={helpers.teamLogo(leader)} alt="" className="ar-hex h-[28px] w-[32px] bg-black/30 object-cover" />
                        <span className="ar-display truncate text-[22px] uppercase text-white">{leader.name}</span>
                        <span className="ar-label text-[11px] text-white/60">Leads</span>
                      </>
                    ) : (
                      <span className="ar-label text-[14px] text-white/55">Awaiting first bid</span>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
      {/* Clock rail */}
      <div className="absolute bottom-0 left-[186px] right-0 h-[5px] overflow-hidden bg-white/10">
        <div
          className="absolute inset-0 origin-left"
          style={{ transform: `scaleX(${cdShare})`, background: cd && cd.secondsLeft <= 5 ? "#fb7185" : LIME, transition: mo ? "transform 1s linear" : undefined }}
        />
      </div>
    </motion.div>
  );
};

const StreamResult = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const m = model.moment!;
  const mo = settings.motionOn;
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const { canvasRef, fire } = useConfetti();
  const sold = m.kind === "sold";
  const record = sold && m.record;
  const colour = sold ? helpers.teamColour(m.team) : "#475569";
  const [first, last] = splitName(m.player.name);

  useEffect(() => {
    if (!sold || !mo) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (settings.confetti) {
      const colors = [colour, LIME, "#ffffff"];
      timers.push(
        setTimeout(() => {
          fire({ particleCount: record ? 70 : 40, angle: 70, spread: 50, origin: { x: 0.1, y: 0.95 }, startVelocity: 55, ticks: 200, colors, shapes: ["square"] });
          fire({ particleCount: record ? 70 : 40, angle: 110, spread: 50, origin: { x: 0.9, y: 0.95 }, startVelocity: 55, ticks: 200, colors, shapes: ["square"] });
        }, 380),
      );
    }
    if (settings.screenShake && scope.current) {
      const k = record ? 1.6 : 1;
      animate(scope.current, { x: [0, -10 * k, 8 * k, -5 * k, 2 * k, 0] }, { duration: 0.45, delay: 0.3 });
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.key]);

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      {record && mo && (
        <motion.div
          className="absolute inset-x-0 bottom-[290px] h-[8px]"
          style={{ background: `linear-gradient(90deg, transparent, ${LIME} 15%, #fff 50%, ${LIME} 85%, transparent)`, boxShadow: `0 0 30px rgba(${LIME_RGB},0.9)` }}
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
          transition={{ duration: 1.1, delay: 0.35, times: [0, 0.4, 1] }}
        />
      )}
      <div ref={scope} className="absolute bottom-[54px] left-[64px] right-[64px]">
        {record && (
          <motion.div
            className="ar-slant-l ar-display mb-[10px] inline-flex items-center gap-4 py-2 pl-6 pr-10 text-[22px] uppercase text-black"
            style={{ background: LIME, ...cssVars({ "--s": "16px" }) }}
            initial={mo ? { x: -60, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.4, ease: EASE_SNAP }}
          >
            Record pick <span className="ar-label text-[12px] opacity-70">Highest price this auction</span>
          </motion.div>
        )}
        <div className="relative flex h-[190px] items-stretch gap-[10px]">
          {/* Verdict block */}
          <motion.div
            className="ar-slant-l relative flex w-[360px] shrink-0 flex-col justify-center overflow-hidden pl-10"
            style={{ background: sold ? LIME : "#1a1e24", color: sold ? "#0a0c0f" : "#cbd5e1", ...cssVars({ "--s": "26px" }) }}
            initial={mo ? { x: -80, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: EASE_SNAP }}
          >
            {!sold && <div className="absolute inset-x-0 top-0 h-[4px] bg-[#64748b]" />}
            <motion.div className="ar-display uppercase" style={{ fontSize: sold ? 74 : 64, lineHeight: 0.9, transformOrigin: "left center" }} initial={mo && sold ? { scale: 1.9, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.25 }}>
              {sold ? "Picked" : "Unsold"}
            </motion.div>
            <div className="ar-label mt-2 text-[14px]" style={{ opacity: 0.7 }}>
              {sold ? "Locked in" : "Not picked this round"}
            </div>
          </motion.div>

          {sold && m.team && (
            <motion.div
              className="ar-slant-l relative flex w-[560px] shrink-0 items-center gap-6 overflow-hidden pl-10 pr-12"
              style={{ background: `linear-gradient(110deg, ${colour}, ${shade(colour, 0.55)})`, color: ink(colour), ...cssVars({ "--s": "26px" }) }}
              initial={mo ? { x: -120, opacity: 0 } : false}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_SNAP }}
            >
              <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(-60deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 22px)" }} />
              <div className="ar-hex relative shrink-0 p-[3px]" style={{ width: 116, height: 104, background: ink(colour) === "#ffffff" ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.85)" }}>
                <img src={helpers.teamLogo(m.team)} alt="" className="ar-hex h-full w-full bg-black/40 object-cover" />
              </div>
              <div className="relative min-w-0">
                <div className="ar-label text-[13px]" style={{ opacity: 0.75 }}>
                  Picked by
                </div>
                <div className="ar-display uppercase" style={{ fontSize: fitPx(m.team.name, 48, 360), lineHeight: 1 }}>
                  {m.team.name}
                </div>
              </div>
            </motion.div>
          )}

          <motion.div
            className={`ar-slant-l relative flex min-w-0 items-center gap-6 overflow-hidden pl-10 ${sold ? "flex-1 pr-14" : "flex-none pr-20"}`}
            style={{ background: "rgba(10,12,15,0.94)", ...cssVars({ "--s": "26px" }) }}
            initial={mo ? { x: 60, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.22, ease: EASE_OUT }}
          >
            {!sold && (
              <div className="ar-chamfer relative h-[150px] w-[124px] shrink-0 overflow-hidden bg-[#1a1e24]" style={{ filter: "grayscale(1) brightness(0.75)", ...cssVars({ "--c": "14px" }) }}>
                <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="ar-display text-[52px] text-white !opacity-60" />
              </div>
            )}
            <div className={sold ? "min-w-0 flex-1" : "min-w-0 max-w-[620px]"}>
              {first && <div className="ar-display truncate text-[24px] uppercase text-white/55">{first}</div>}
              <div className="ar-display truncate uppercase" style={{ fontSize: fitPx(last, 54, sold ? 360 : 560), lineHeight: 1.05, color: sold ? "#fff" : "rgba(255,255,255,0.8)" }}>
                {last}
              </div>
            </div>
            {sold && (
              <motion.div className="shrink-0 text-right" initial={mo ? { opacity: 0, x: 30 } : false} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.4, ease: EASE_SNAP }}>
                <div className="ar-label text-[13px] text-white/50">For</div>
                <div className="flex items-baseline justify-end gap-2">
                  <span className="ar-num text-[92px] leading-none text-white">{helpers.formatPts(m.amount)}</span>
                  <span className="ar-display text-[24px]" style={{ color: LIME }}>
                    PTS
                  </span>
                </div>
              </motion.div>
            )}
          </motion.div>

          {sold && mo && (
            <div className="absolute left-[360px] top-1/2">
              <Sparks colour={record ? LIME : colour} radius={record ? 300 : 220} count={record ? 26 : 18} delay={0.3} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const StreamBetween = ({ model }: { model: StageModel }) => (
  <motion.div
    className="absolute bottom-[54px] left-[64px] flex items-center gap-5"
    initial={{ opacity: 0, x: -30 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -30, transition: { duration: 0.25 } }}
    transition={{ duration: 0.45, ease: EASE_OUT }}
  >
    <Emblem name={model.tournamentName} size={84} />
    <div className="ar-slant-l relative py-4 pl-8 pr-16" style={{ background: "rgba(10,12,15,0.92)", ...cssVars({ "--s": "22px" }) }}>
      <div className="absolute inset-y-0 left-0 w-[5px]" style={{ background: LIME }} />
      <div className="ar-label text-[13px]" style={{ color: LIME }}>
        {model.tournamentName}
      </div>
      <div className="ar-display max-w-[900px] truncate text-[40px] uppercase leading-tight text-white">{model.notice ?? "Next pick incoming"}</div>
      <Chevrons className="mt-1" style={{ width: 140, height: 12, opacity: 0.8 }} size={12} />
    </div>
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const p = model.player;
  const m = model.moment;
  return (
    <Stage still={!settings.motionOn} transparent>
      <PurseBar model={model} helpers={helpers} />
      <AnimatePresence mode="wait">
        {m ? (
          <StreamResult key={`m${m.key}`} model={model} helpers={helpers} settings={settings} />
        ) : p ? (
          <LowerThird key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
        ) : (
          <StreamBetween key="between" model={model} />
        )}
      </AnimatePresence>
    </Stage>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
