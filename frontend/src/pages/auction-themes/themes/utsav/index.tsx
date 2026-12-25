import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { rgb, useGoogleFonts, useTransparentPage } from "../../kit";
import { MiniGarland, Paisley, Toran } from "./ornaments";
import {
  ArchPortrait,
  BidFeed,
  CountdownRing,
  Diya,
  Divider,
  LeaderPlate,
  Mandala,
  MehndiCorner,
  MomentCard,
  PlayerChips,
  PriceCartouche,
  Rosette,
  Stage1080,
  StatRow,
  TeamTile,
  glow,
  inkOn,
  nameScale,
  useCelebration,
} from "./parts";
import "./utsav.css";

/**
 * UTSAV — the auction as an Indian festival evening: maroon and indigo
 * grounds, marigold torans, gold rangoli and diyas. Rozha One carries the
 * names and prices; Poppins carries the data.
 */

const FONTS = ["Rozha+One", "Poppins:wght@400;500;600;700"];
const EASE = [0.2, 0.8, 0.25, 1] as const;

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: EASE },
});

const Backdrop = ({ fixed = true }: { fixed?: boolean }) => {
  const pos = fixed ? "fixed" : "absolute";
  return (
    <>
      <div className={`ut-ground pointer-events-none ${pos} inset-0`} />
      <div className={`ut-jaal pointer-events-none ${pos} inset-0`} />
      <div className={`ut-vignette pointer-events-none ${pos} inset-0`} />
    </>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const RoomLot = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const accent = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : undefined;
  return (
    <motion.div
      className="grid items-center gap-x-10 gap-y-8 px-5 md:px-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.5fr)_minmax(15rem,0.6fr)]"
      exit={{ opacity: 0, y: -16, transition: { duration: 0.3 } }}
    >
      <div className="flex justify-center pb-6 pt-14 lg:pb-10 lg:pt-16">
        <ArchPortrait
          player={p}
          helpers={helpers}
          motionOn={settings.motionOn}
          accent={accent}
          className="max-w-[78vw]"
          style={{ height: "clamp(260px, min(50vh, 78vw), 620px)", aspectRatio: "4 / 5", fontSize: "clamp(12px, 1.2vw, 20px)" }}
        />
      </div>
      <div className="relative z-10 min-w-0 lg:pt-10" style={{ fontSize: "clamp(13px, 1.02vw, 20px)" }}>
        <motion.div {...rise(0.35)}>
          <PlayerChips model={model} player={p} />
        </motion.div>
        <motion.h1
          {...rise(0.45)}
          className="ut-display ut-balance mt-[0.35em] leading-[1.02] text-[#fff3dc]"
          style={{ fontSize: `${4.4 * nameScale(p.name)}em`, textShadow: "0 0.05em 0.3em rgba(20,2,10,0.6)" }}
        >
          {p.name}
        </motion.h1>
        <motion.div {...rise(0.52)} className="mt-[0.6em] flex flex-wrap items-center gap-x-[1.4em] gap-y-[0.6em]">
          <span className="text-[1em] text-[#f6d58b]/75">
            Base price <span className="ut-num font-semibold text-[#ffe3a3]">{helpers.formatPts(model.openingBid)} Pts</span>
          </span>
          <span className="text-[1em] text-[#f6d58b]/75">
            Next raise <span className="ut-num font-semibold text-[#ffe3a3]">+{helpers.formatPts(model.bidIncrement)}</span>
          </span>
        </motion.div>
        {model.cricHeroes && (
          <motion.div {...rise(0.58)} className="mt-[1em]">
            <StatRow model={model} />
          </motion.div>
        )}
        <motion.div {...rise(0.65)} className="mt-[1.6em] max-w-[36em] pl-[1.2em]">
          <PriceCartouche model={model} helpers={helpers} settings={settings} priceSize="6.4em" />
        </motion.div>
      </div>
      {settings.bidFeed ? (
        <motion.div {...rise(0.7)} className="relative z-10 min-w-0 self-center">
          <BidFeed model={model} helpers={helpers} />
        </motion.div>
      ) : (
        <div className="hidden lg:block" />
      )}
    </motion.div>
  );
};

const RoomBetween = ({ model, settings }: { model: StageModel; settings: StageSettings }) => (
  <motion.div
    className="relative flex flex-col items-center justify-center px-6 py-12 text-center"
    style={{ minHeight: "clamp(340px, 56vh, 660px)", fontSize: "clamp(12px, 1.05vw, 19px)" }}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0, transition: { duration: 0.3 } }}
  >
    <motion.div
      className="pointer-events-none absolute left-1/2 top-1/2"
      style={{ width: "min(92vw, 58vh)", aspectRatio: "1", x: "-50%", y: "-50%" }}
      initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ duration: 1.2, ease: EASE }}
    >
      <div className={`h-full w-full ${settings.motionOn ? "ut-spin" : ""}`}>
        <Mandala className="h-full w-full" style={{ opacity: 0.42 }} />
      </div>
    </motion.div>
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[min(90vw,46em)] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(34,6,20,0.78), transparent)" }} />
    <div className="relative flex items-end gap-[2.2em]">
      <Diya size="3em" />
      <Diya size="3.6em" style={{ marginBottom: "0.4em" }} />
      <Diya size="3em" />
    </div>
    <div className="relative mt-[1.2em] text-[0.85em] font-semibold uppercase tracking-[0.4em] text-[#f6d58b]/75">{model.tournamentName}</div>
    <div className="ut-display relative mt-[0.2em] text-[4.6em] leading-[1.05] text-[#fff3dc]">{model.notice ? "A pause" : "Next player"}</div>
    <Divider className="relative mt-[0.5em] h-[0.9em] w-[16em]" />
    <div className="relative mt-[0.9em] max-w-[34em] text-[1.15em] text-[#fff3dc]/70">{model.notice ?? "The next name is being drawn. Purses below are up to date."}</div>
  </motion.div>
);

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const canvasRef = useCelebration(model, helpers, settings);
  const p = model.player;
  return (
    <div
      className={`th-utsav ut-scroll fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "ut-still"}`}
      style={{ paddingBottom: host.dockHeight }}
    >
      <Backdrop />
      <div className="relative">
        <Toran drops={[3, 4, 5]} />
        <header className="relative z-10 -mt-[4%] flex flex-wrap items-center justify-between gap-3 px-5 md:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Rosette className="h-10 w-10 flex-none" />
            <div className="min-w-0">
              <div className="ut-display truncate text-[1.6rem] leading-none text-[#f6d58b] md:text-[2rem]">{model.tournamentName}</div>
              <div className="mt-1 text-[0.68rem] font-medium uppercase tracking-[0.34em] text-[#fff3dc]/55">Player auction</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[15px]">
            {model.lot > 0 && <span className="ut-chip">Lot {model.lot}</span>}
            {model.category && model.category !== "All" && <span className="ut-chip">{model.category}</span>}
            {model.viewerCount !== null && <span className="ut-chip ut-num">{model.viewerCount} watching</span>}
            {model.countdown && <CountdownRing countdown={model.countdown} />}
          </div>
        </header>

        <main className="relative">
          <AnimatePresence mode="wait">
            {p ? <RoomLot key={model.playerKey ?? "lot"} model={model} helpers={helpers} settings={settings} /> : <RoomBetween key="between" model={model} settings={settings} />}
          </AnimatePresence>
        </main>

        <section className="relative z-10 mt-6 px-5 md:px-10">
          <div className="mb-3 flex items-center gap-3">
            <span className="ut-display text-[1.2rem] text-[#f6d58b]">Team purses</span>
            <span className="h-px flex-1 bg-gradient-to-r from-[#e8b64c]/50 to-transparent" />
            {host.isHost && <span className="text-[0.7rem] uppercase tracking-[0.24em] text-[#fff3dc]/50">Tap a team to bid</span>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 2xl:grid-cols-8">
            {model.teams.map((t) => (
              <TeamTile key={t._id ?? t.name} team={t} helpers={helpers} isHost={host.isHost} onBid={() => host.bid(String(t._id))} />
            ))}
          </div>
        </section>
        <div className="h-20" />
      </div>

      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[61] h-full w-full" />
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60]"
        style={{ bottom: host.dockHeight, fontSize: "clamp(9px, min(1.7vh, 1.15vw), 22px)" }}
      >
        <AnimatePresence>{model.moment && <MomentCard key={model.moment.key} model={model} helpers={helpers} settings={settings} />}</AnimatePresence>
      </div>
    </div>
  );
};

/* ── Fullscreen (1920×1080) ───────────────────────────────────────────── */

const FsLot = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const accent = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : undefined;
  return (
    <motion.div className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
      <ArchPortrait
        player={p}
        helpers={helpers}
        motionOn={settings.motionOn}
        accent={accent}
        className="absolute"
        style={{ left: 170, top: 262, width: 490, height: 612, fontSize: 22 }}
      />
      <div className="absolute" style={{ left: 790, top: 282, width: 1050, fontSize: 20 }}>
        <motion.div {...rise(0.35)}>
          <PlayerChips model={model} player={p} />
        </motion.div>
        <motion.div
          {...rise(0.45)}
          className="ut-display mt-[0.3em] overflow-hidden text-ellipsis whitespace-nowrap leading-[1.12] text-[#fff3dc]"
          style={{ fontSize: `${5.3 * nameScale(p.name)}em`, textShadow: "0 0.05em 0.3em rgba(20,2,10,0.6)" }}
        >
          {p.name}
        </motion.div>
        <motion.div {...rise(0.52)} className="mt-[0.2em] flex items-center gap-[1.6em] text-[1.1em] text-[#f6d58b]/75">
          <span>
            Base price <span className="ut-num font-semibold text-[#ffe3a3]">{helpers.formatPts(model.openingBid)} Pts</span>
          </span>
          {model.cricHeroes && <StatRow model={model} />}
        </motion.div>
        <div className="mt-[1.3em] flex items-start gap-[2.2em]">
          <motion.div {...rise(0.62)} className="min-w-0 pl-[1.3em]" style={{ width: "33em" }}>
            <PriceCartouche model={model} helpers={helpers} settings={settings} priceSize="7.4em" />
          </motion.div>
          {settings.bidFeed && (
            <motion.div {...rise(0.7)} className="min-w-0 flex-1 pt-[0.3em]" style={{ fontSize: 17 }}>
              <div className="ut-display text-[1.4em] text-[#f6d58b]">Bids</div>
              <Divider className="mb-[0.6em] mt-[0.2em] h-[0.7em] w-[10em]" />
              {model.feed.length === 0 ? (
                <div className="italic text-[#fff3dc]/50">The first bid opens the lot</div>
              ) : (
                <ul className="space-y-[0.35em]">
                  <AnimatePresence initial={false}>
                    {model.feed.slice(0, 6).map((b, i) => (
                      <motion.li
                        key={b.key}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.12), x: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="flex items-center gap-[0.6em]"
                      >
                        <span className="h-[0.6em] w-[0.6em] flex-none rotate-45" style={{ background: glow(helpers.teamColour({ name: b.teamName, _id: b.teamId })) }} />
                        <span className={`min-w-0 flex-1 truncate ${i === 0 ? "font-semibold text-[#fff3dc]" : "text-[#fff3dc]/80"}`}>{b.teamName}</span>
                        <span className={`ut-num ${i === 0 ? "ut-display text-[1.3em] text-[#ffe3a3]" : "font-semibold text-[#f6d58b]/80"}`}>{helpers.formatPts(b.amount)}</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const FsBetween = ({ model, settings }: { model: StageModel; settings: StageSettings }) => (
  <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
    <motion.div
      className="pointer-events-none absolute"
      style={{ left: 960 - 330, top: 585 - 330, width: 660, height: 660 }}
      initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ duration: 1.2, ease: EASE }}
    >
      <div className={`h-full w-full ${settings.motionOn ? "ut-spin" : ""}`}>
        <Mandala className="h-full w-full" style={{ opacity: 0.45 }} />
      </div>
    </motion.div>
    <div className="pointer-events-none absolute rounded-full" style={{ left: 960 - 520, top: 330, width: 1040, height: 520, background: "radial-gradient(closest-side, rgba(34,6,20,0.75), transparent)" }} />
    <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: 330, fontSize: 20 }}>
      <div className="flex items-end gap-[2.4em]">
        <Diya size="3.2em" />
        <Diya size="4em" style={{ marginBottom: "0.5em" }} />
        <Diya size="3.2em" />
      </div>
      <div className="ut-display mt-[0.6em] text-[6.4em] leading-[1.05] text-[#fff3dc]">{model.notice ? "A pause" : "Next player"}</div>
      <Divider className="mt-[0.4em] h-[1em] w-[18em]" />
      <div className="mt-[0.9em] max-w-[40em] text-[1.3em] text-[#fff3dc]/70">{model.notice ?? "The next name is being drawn"}</div>
    </div>
  </motion.div>
);

const FsTeams = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => (
  <div className="absolute grid gap-[14px]" style={{ left: 60, right: 60, top: 928, gridTemplateColumns: `repeat(${Math.max(1, Math.min(8, model.teams.length))}, minmax(0, 1fr))` }}>
    {model.teams.slice(0, 8).map((t) => (
      <TeamTile key={t._id ?? t.name} team={t} helpers={helpers} isHost={false} onBid={() => undefined} compact />
    ))}
  </div>
);

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const canvasRef = useCelebration(model, helpers, settings);
  const p = model.player;
  return (
    <div className={`th-utsav fixed inset-0 overflow-hidden bg-[#1a0611] ${settings.motionOn ? "" : "ut-still"}`}>
      <Stage1080>
        <Backdrop fixed={false} />
        <Toran className="absolute left-0 top-0" style={{ width: 1920 }} />
        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: 166 }}>
          <div className="flex items-center gap-5">
            <Paisley className="h-12 w-9 -scale-x-100" />
            <div className="ut-display text-[44px] leading-none text-[#f6d58b]">{model.tournamentName}</div>
            <Paisley className="h-12 w-9" />
          </div>
          <div className="mt-2 text-[13px] font-medium uppercase tracking-[0.5em] text-[#fff3dc]/55">Player auction</div>
        </div>
        <div className="absolute flex items-center gap-2 text-[17px]" style={{ left: 60, top: 176 }}>
          {model.lot > 0 && <span className="ut-chip">Lot {model.lot}</span>}
          {model.category && model.category !== "All" && <span className="ut-chip">{model.category}</span>}
        </div>
        <div className="absolute flex items-center gap-3 text-[17px]" style={{ right: 60, top: 170 }}>
          {model.viewerCount !== null && <span className="ut-chip ut-num">{model.viewerCount} watching</span>}
          {model.countdown && <CountdownRing countdown={model.countdown} size={54} />}
        </div>

        <AnimatePresence mode="wait">
          {p ? <FsLot key={model.playerKey ?? "lot"} model={model} helpers={helpers} settings={settings} /> : <FsBetween key="between" model={model} settings={settings} />}
        </AnimatePresence>

        <FsTeams model={model} helpers={helpers} />

        <div className="pointer-events-none absolute inset-0 z-50" style={{ fontSize: 18 }}>
          <AnimatePresence>{model.moment && <MomentCard key={model.moment.key} model={model} helpers={helpers} settings={settings} />}</AnimatePresence>
        </div>
      </Stage1080>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[61] h-full w-full" />
    </div>
  );
};

/* ── Stream (1920×1080, transparent) ──────────────────────────────────── */

const PANEL = { left: 96, right: 96, top: 872, height: 160 } as const;

const PanelFrame = ({ children, tone = "maroon" }: { children: ReactNode; tone?: "maroon" | "dusk" }) => (
  <div
    className="absolute overflow-hidden rounded-[18px]"
    style={{
      left: PANEL.left,
      right: PANEL.right,
      top: PANEL.top,
      height: PANEL.height,
      background:
        tone === "maroon"
          ? "linear-gradient(180deg, rgba(84,14,40,0.95), rgba(40,8,26,0.96))"
          : "linear-gradient(180deg, rgba(40,34,64,0.94), rgba(20,16,36,0.95))",
      border: `1.5px solid ${tone === "maroon" ? "rgba(232,182,76,0.75)" : "rgba(200,194,220,0.4)"}`,
      boxShadow: "inset 0 0 0 5px rgba(20,4,12,0.4), inset 0 0 0 6px rgba(232,182,76,0.22), 0 20px 50px -18px rgba(0,0,0,0.75)",
    }}
  >
    {children}
  </div>
);

const StreamLot = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const accent = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : undefined;
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 60, transition: { duration: 0.35 } }}
      transition={{ duration: 0.55, ease: EASE }}
    >
      <PanelFrame>
        <div className="pointer-events-none absolute" style={{ left: -150, top: -70, width: 300, height: 300 }}>
          <div className={`h-full w-full ${settings.motionOn ? "ut-spin" : ""}`}>
            <Mandala className="h-full w-full" style={{ opacity: 0.4 }} />
          </div>
        </div>
        <MehndiCorner className="pointer-events-none absolute right-2 top-2 h-12 w-12 rotate-90 opacity-70" />
        <MehndiCorner className="pointer-events-none absolute bottom-2 right-2 h-12 w-12 rotate-180 opacity-70" />
        <div className="absolute flex flex-col justify-center" style={{ left: 290, top: 0, bottom: 0, width: 830, fontSize: 16 }}>
          <motion.div {...rise(0.25)}>
            <PlayerChips model={model} player={p} />
          </motion.div>
          <motion.div
            {...rise(0.32)}
            className="ut-display mt-[0.15em] overflow-hidden text-ellipsis whitespace-nowrap leading-[1.12] text-[#fff3dc]"
            style={{ fontSize: `${3.6 * nameScale(p.name)}em` }}
          >
            {p.name}
          </motion.div>
          <motion.div {...rise(0.4)} className="mt-[0.15em]" style={{ fontSize: 15 }}>
            <LeaderPlate team={model.leadingTeam} helpers={helpers} idleText={`Base price ${helpers.formatPts(model.openingBid)} Pts`} />
          </motion.div>
        </div>
      </PanelFrame>
      <div className="pointer-events-none absolute" style={{ left: PANEL.left + 40, right: PANEL.right + 40, top: PANEL.top - 10, height: 22 }}>
        <MiniGarland className="h-full w-full" count={60} />
      </div>
      <ArchPortrait
        player={p}
        helpers={helpers}
        motionOn={settings.motionOn}
        mandala={false}
        accent={accent}
        className="absolute"
        style={{ left: PANEL.left + 50, top: PANEL.top - 92, width: 186, height: 232, fontSize: 12 }}
      />
      <div className="absolute" style={{ right: PANEL.right + 48, top: PANEL.top - 40, width: 540, fontSize: 16 }}>
        <PriceCartouche model={model} helpers={helpers} settings={settings} priceSize="5.3em" showLeader={false} />
      </div>
    </motion.div>
  );
};

const StreamMoment = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const m = model.moment!;
  const sold = m.kind === "sold";
  const team = sold ? m.team : null;
  const tc = sold ? helpers.teamColour(team) : "#6b6480";
  const record = sold && m.record;
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50, transition: { duration: 0.4 } }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {record && (
        <motion.div
          className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center"
          style={{ top: PANEL.top - 128 }}
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.8, duration: 0.55, ease: EASE }}
        >
          <span className="ut-display text-[26px] leading-none text-[#fbcfe8]" style={{ textShadow: "0 2px 8px rgba(0,0,0,0.7)" }} lang="hi">
            ऐतिहासिक
          </span>
          <div className="ut-cart mt-1.5 px-12 py-1.5" style={{ ["--ut-notch" as string]: "20px", background: "linear-gradient(90deg, #db2777, #9d174d 50%, #db2777)" }}>
            <span className="ut-display text-[34px] uppercase tracking-[0.2em] text-[#fff3dc]">Record sale</span>
          </div>
        </motion.div>
      )}
      <PanelFrame tone={sold ? "maroon" : "dusk"}>
        {sold && <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 50% 140% at 30% 50%, rgba(${rgb(tc)},0.35), transparent 70%)` }} />}
        <div className="absolute inset-y-0 flex items-center gap-8" style={{ left: sold ? 290 : 60, right: 60 }}>
          {!sold && <Diya lit={false} size={92} />}
          <motion.div
            className="flex-none"
            initial={sold ? { scale: 1.8, opacity: 0 } : { opacity: 0 }}
            animate={sold ? { scale: 1, opacity: 1 } : { opacity: 1 }}
            transition={sold ? { type: "spring", damping: 13, stiffness: 240, delay: 0.2 } : { duration: 0.6 }}
          >
            <div className="ut-cart p-[2.5px]" style={{ ["--ut-notch" as string]: "28px", background: sold ? "linear-gradient(90deg,#e8b64c,#f6d58b 50%,#e8b64c)" : "rgba(200,194,220,0.4)" }}>
              <div className="ut-cart px-12 py-1" style={{ ["--ut-notch" as string]: "27px", background: sold ? "radial-gradient(ellipse 80% 140% at 50% 0%, #6a1636, #2a0716 75%)" : "#1d1830" }}>
                <span className={`ut-display block text-[64px] uppercase leading-[1.15] tracking-[0.08em] ${sold ? "text-[#ffe3a3]" : "text-[#d9d3e8]/80"}`}>{sold ? "Sold" : "Unsold"}</span>
              </div>
            </div>
          </motion.div>
          <motion.div className="min-w-0 flex-1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4, duration: 0.4 }}>
            <div className="ut-display truncate leading-[1.1] text-[#fff3dc]" style={{ fontSize: 50 * nameScale(m.player.name) }}>
              {m.player.name}
            </div>
            {sold && team ? (
              <div className="mt-1 flex items-center gap-3 text-[20px]">
                <span className="italic text-[#f6d58b]/75">to</span>
                <span className="ut-cart flex min-w-0 items-center gap-2 py-1 pl-2 pr-6" style={{ ["--ut-notch" as string]: "14px", background: tc, color: inkOn(tc) }}>
                  <span className="ml-2 h-8 w-8 flex-none overflow-hidden rounded-full bg-[#fff3dc]" style={{ boxShadow: "0 0 0 2px #e8b64c" }}>
                    <img src={helpers.teamLogo(team)} alt="" className="h-full w-full object-cover" />
                  </span>
                  <span className="truncate font-semibold">{team.name}</span>
                </span>
              </div>
            ) : (
              <div className="mt-1 text-[20px] text-[#d9d3e8]/60">Not sold this round</div>
            )}
          </motion.div>
          {sold && (
            <motion.div className="flex-none text-right" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.55, duration: 0.4 }}>
              <div className="text-[13px] font-semibold uppercase tracking-[0.3em] text-[#f6d58b]/70">For</div>
              <div className="ut-display ut-num text-[76px] leading-none text-[#ffe3a3]">
                {helpers.formatPts(m.amount)} <span className="text-[34px] text-[#e8b64c]">Pts</span>
              </div>
            </motion.div>
          )}
        </div>
      </PanelFrame>
      {sold && (
        <>
          <div className="pointer-events-none absolute" style={{ left: PANEL.left + 40, right: PANEL.right + 40, top: PANEL.top - 10, height: 22 }}>
            <MiniGarland className="h-full w-full" count={60} />
          </div>
          <ArchPortrait
            player={m.player}
            helpers={helpers}
            motionOn={settings.motionOn}
            mandala={false}
            accent={tc}
            className="absolute"
            style={{ left: PANEL.left + 50, top: PANEL.top - 92, width: 186, height: 232, fontSize: 12 }}
          />
        </>
      )}
    </motion.div>
  );
};

const StreamBetween = ({ model }: { model: StageModel }) => (
  <motion.div
    className="absolute"
    style={{ left: PANEL.left, top: PANEL.top + 40, width: 820, height: 120 }}
    initial={{ opacity: 0, y: 40 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 40, transition: { duration: 0.3 } }}
    transition={{ duration: 0.5, ease: EASE }}
  >
    <div
      className="absolute inset-0 flex items-center gap-6 rounded-[18px] px-7"
      style={{
        background: "linear-gradient(180deg, rgba(84,14,40,0.95), rgba(40,8,26,0.96))",
        border: "1.5px solid rgba(232,182,76,0.7)",
        boxShadow: "inset 0 0 0 5px rgba(20,4,12,0.4), inset 0 0 0 6px rgba(232,182,76,0.2)",
      }}
    >
      <Diya size={64} />
      <div className="min-w-0">
        <div className="ut-display text-[44px] leading-[1.1] text-[#fff3dc]">{model.notice ? "A pause" : "Next player coming up"}</div>
        <div className="truncate text-[18px] text-[#f6d58b]/75">{model.notice ?? model.tournamentName}</div>
      </div>
    </div>
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const canvasRef = useCelebration(model, helpers, settings, "lite");
  const p = model.player;
  const m = model.moment;
  const leader = model.leadingTeam;
  return (
    <div className={`th-utsav fixed inset-0 overflow-hidden ${settings.motionOn ? "" : "ut-still"}`}>
      <Stage1080>
        {/* corner bug */}
        <div
          className="absolute flex items-center gap-3 rounded-full py-2 pl-2 pr-6"
          style={{ left: 56, top: 48, background: "linear-gradient(90deg, rgba(74,12,34,0.92), rgba(40,8,26,0.88))", border: "1px solid rgba(232,182,76,0.6)" }}
        >
          <div className="relative h-12 w-12">
            <div className={`h-full w-full ${settings.motionOn ? "ut-spin-slow" : ""}`}>
              <Mandala className="h-full w-full" weight={2} />
            </div>
          </div>
          <div>
            <div className="ut-display max-w-[520px] truncate text-[26px] leading-none text-[#f6d58b]">{model.tournamentName}</div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.36em] text-[#fff3dc]/65">Live player auction</div>
          </div>
        </div>
        <div className="absolute flex items-center gap-2 text-[16px]" style={{ right: 56, top: 56 }}>
          {model.lot > 0 && <span className="ut-chip !bg-[#2a0716]/85">Lot {model.lot}</span>}
          {model.viewerCount !== null && <span className="ut-chip ut-num !bg-[#2a0716]/85">{model.viewerCount} watching</span>}
          {model.countdown && <CountdownRing countdown={model.countdown} size={48} />}
        </div>
        {leader && p && !m && (
          <div className="sr-only" aria-live="polite">
            {leader.name} leads at {helpers.formatPts(model.currentBid)} Pts
          </div>
        )}
        <AnimatePresence mode="wait">
          {m ? (
            <StreamMoment key={`m${m.key}`} model={model} helpers={helpers} settings={settings} />
          ) : p ? (
            <StreamLot key={model.playerKey ?? "lot"} model={model} helpers={helpers} settings={settings} />
          ) : (
            <StreamBetween key="between" model={model} />
          )}
        </AnimatePresence>
      </Stage1080>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[61] h-full w-full" />
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
