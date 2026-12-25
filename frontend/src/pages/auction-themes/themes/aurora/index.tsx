import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { rgb, useGoogleFonts, useTransparentPage } from "../../kit";
import { AuroraSky } from "./Sky";
import {
  BidLight,
  Chips,
  Countdown,
  EdgeGlow,
  Feed,
  LeaderLine,
  LiveDot,
  LotSummary,
  Mark,
  MomentLayer,
  PhotoReveal,
  PlayerName,
  PriceFigure,
  Rise,
  StatsRow,
  TeamTile,
  skyFor,
  useMomentConfetti,
} from "./parts";
import { EASE_OUT, FONTS, glowable, nameScale, readable, useStageScale } from "./util";
import "./aurora.css";

/**
 * AURORA — calm luxury.
 *
 * A slow aurora borealis drifts behind frosted glass. The sky quietly takes
 * on the leading team's colour, blooms in the buyer's colour on SOLD and
 * turns to gold for a record sale. A new player's card rises and their photo
 * comes into focus; every bid sends a soft ripple of light across the glass
 * while the price rolls.
 */

type Base = { model: StageModel; helpers: StageHelpers; settings: StageSettings };

const nextBidOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid + m.bidIncrement : m.openingBid);

const topPurses = (model: StageModel, n: number) => [...model.teams].sort((a, b) => (b.remainingBudget ?? 0) - (a.remainingBudget ?? 0)).slice(0, n);

/* ── Room ─────────────────────────────────────────────────────────────── */

const RoomStage = ({ model, helpers, settings }: Base) => {
  const p = model.player!;
  return (
    <motion.section
      className="aur-glass flex min-h-0 gap-[clamp(14px,1.6vw,34px)] p-[clamp(12px,1.2vw,24px)] lg:h-full"
      initial={{ opacity: 0, y: 44, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, transition: { duration: 0.4, ease: "easeIn" } }}
      transition={{ duration: 0.95, ease: EASE_OUT }}
    >
      <div className="relative aspect-[4/5] w-[38%] shrink-0 self-start overflow-hidden rounded-[20px] lg:h-full lg:w-auto lg:max-w-[48%] lg:self-stretch">
        <PhotoReveal player={p} helpers={helpers} motionOn={settings.motionOn} monogramSize="clamp(44px, 6vw, 120px)" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-1 lg:py-2">
        <Rise delay={0.3}>
          <Chips model={model} player={p} />
        </Rise>
        <div>
          <Rise delay={0.36}>
            <div className="aur-eyebrow mb-[clamp(8px,0.9vw,16px)]">On the block{model.lot ? ` · Lot ${model.lot}` : ""}</div>
          </Rise>
          <PlayerName name={p.name} fontSize="clamp(28px, 4.3vw, 96px)" />
          {model.cricHeroes && (
            <Rise delay={0.75} className="mt-[clamp(10px,1.2vw,22px)] hidden sm:block">
              <StatsRow model={model} />
            </Rise>
          )}
        </div>
        <Rise delay={0.85}>
          <LotSummary model={model} helpers={helpers} />
        </Rise>
      </div>
    </motion.section>
  );
};

const RoomPrice = ({ model, helpers, settings }: Base) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <motion.section
      className="aur-glass relative flex min-h-0 flex-col overflow-hidden p-[clamp(16px,1.6vw,34px)] lg:h-full"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      transition={{ duration: 0.85, delay: 0.25, ease: EASE_OUT }}
    >
      <EdgeGlow colour={leader ? colour : null} />
      <BidLight pulse={model.pulse} colour={colour} motionOn={settings.motionOn} />
      <div className="relative flex min-h-[40px] items-center justify-between gap-3">
        <span className="aur-eyebrow">{model.currentBid > 0 ? "Current bid" : "Opening at"}</span>
        <Countdown countdown={model.countdown} />
      </div>
      <div className="relative mt-[clamp(4px,0.8vw,16px)]">
        <PriceFigure model={model} settings={settings} fontSize="clamp(56px, min(6.3vw, 12vh), 156px)" ptsSize="0.22em" />
      </div>
      <div className="relative mt-[clamp(6px,1.6vh,26px)]">
        <LeaderLine model={model} helpers={helpers} height={60} logo={44} nameSize="clamp(18px, 1.55vw, 30px)" />
      </div>
      <div className="aur-hairline relative my-[clamp(10px,1.8vh,26px)]" />
      <div className="relative flex items-baseline justify-between gap-3">
        <span className="aur-eyebrow">{model.currentBid > 0 ? "Next bid" : "First bid"}</span>
        <span className="text-[color:var(--aur-ink-2)]">
          <span className="aur-num text-[clamp(17px,1.35vw,26px)] font-semibold text-white">{helpers.formatPts(nextBidOf(model))}</span> Pts
        </span>
      </div>
      {settings.bidFeed && (
        <div className="relative mt-[clamp(12px,1.2vw,24px)] hidden min-h-0 flex-1 flex-col overflow-hidden sm:flex">
          <div className="aur-eyebrow mb-2">Bid history</div>
          <div className="min-h-0 flex-1 overflow-hidden" style={{ maskImage: "linear-gradient(180deg, #000 70%, transparent)", WebkitMaskImage: "linear-gradient(180deg, #000 70%, transparent)" }}>
            <Feed model={model} helpers={helpers} rows={8} />
          </div>
        </div>
      )}
    </motion.section>
  );
};

const Halo = ({ size }: { size: number | string }) => (
  <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: size, height: size }} aria-hidden>
    <div className="aur-breathe absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(94,234,212,0.22), rgba(139,92,246,0.12) 45%, transparent 70%)" }} />
    <div className="absolute inset-[18%] rounded-full border border-white/[0.08]" />
    <div className="absolute inset-[30%] rounded-full border border-white/[0.06]" />
    <div className="aur-orbit absolute inset-[18%]">
      <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5eead4] shadow-[0_0_12px_#5eead4]" />
    </div>
  </div>
);

const PurseLeaders = ({ model, helpers, big = false }: { model: StageModel; helpers: StageHelpers; big?: boolean }) => {
  const top = topPurses(model, 3);
  if (!top.length) return null;
  return (
    <div className="relative flex flex-col items-center gap-3">
      <span className="aur-eyebrow" style={big ? { fontSize: 13 } : undefined}>
        Most purse left
      </span>
      <div className="flex flex-wrap justify-center gap-2.5">
        {top.map((t) => {
          const c = helpers.teamColour(t);
          return (
            <span key={t._id} className="aur-glass flex items-center gap-2.5 py-1.5 pl-1.5 pr-4" style={{ borderRadius: 999 }}>
              <img src={helpers.teamLogo(t)} alt="" className="rounded-full bg-[#0a0e1c] object-cover" style={{ width: big ? 40 : 30, height: big ? 40 : 30, boxShadow: `0 0 0 1.5px ${readable(c)}` }} />
              <span className={`font-semibold ${big ? "text-lg" : "text-sm"}`}>{t.name}</span>
              <span className={`aur-num font-semibold text-[color:var(--aur-ink-2)] ${big ? "text-lg" : "text-sm"}`}>{helpers.formatPts(t.remainingBudget ?? 0)}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

const RoomInterlude = ({ model, helpers }: Omit<Base, "settings">) => (
  <motion.section
    className="aur-glass relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden px-6 py-10 text-center lg:col-span-2 lg:h-full"
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -12, transition: { duration: 0.35 } }}
    transition={{ duration: 0.9, ease: EASE_OUT }}
  >
    <Halo size="min(70vh, 620px)" />
    <div className="relative aur-eyebrow">Between lots</div>
    <h2 className="aur-display relative mt-4 max-w-[18ch] text-[clamp(30px,4.2vw,84px)] [text-wrap:balance] font-light leading-[1.05] tracking-[-0.025em]">{model.notice ?? "The next player is on the way"}</h2>
    <p className="relative mt-4 text-[clamp(14px,1.1vw,19px)] text-[color:var(--aur-ink-2)]">{model.tournamentName}</p>
    <div className="relative mt-[clamp(24px,3vw,56px)]">
      <PurseLeaders model={model} helpers={helpers} />
    </div>
  </motion.section>
);

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const sky = skyFor(model, helpers);
  const p = model.player;
  return (
    <div className={`th-aurora fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "aur-still"}`} style={{ paddingBottom: host.dockHeight, background: "#04060d" }}>
      <AuroraSky tint={sky.tint} mode={sky.mode} motionOn={settings.motionOn} style={{ position: "fixed" }} />
      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[2400px] flex-col gap-[clamp(12px,1.3vw,26px)] px-[clamp(12px,2vw,48px)] pb-16 pt-[clamp(12px,1.5vw,30px)] lg:h-full lg:min-h-[600px]">
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <Mark size={34} />
            <div className="min-w-0">
              <div className="aur-eyebrow" style={{ fontSize: 10 }}>
                Live auction
              </div>
              <div className="aur-display truncate text-[clamp(16px,1.3vw,22px)] font-semibold tracking-[-0.01em]">{model.tournamentName}</div>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {model.lot > 0 && <span className="aur-chip">Lot {model.lot}</span>}
            {model.category && model.category !== "All" && <span className="aur-chip">{model.category}</span>}
            {model.viewerCount !== null && (
              <span className="aur-chip">
                <LiveDot /> {model.viewerCount.toLocaleString("en-IN")} watching
              </span>
            )}
          </div>
        </header>

        <main className="grid min-h-0 flex-1 grid-cols-1 gap-[clamp(12px,1.3vw,26px)] lg:grid-cols-[minmax(0,1.5fr)_minmax(360px,1fr)]">
          <AnimatePresence mode="wait">
            {p ? (
              <RoomStage key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
            ) : !model.moment ? (
              <RoomInterlude key="between" model={model} helpers={helpers} />
            ) : null}
          </AnimatePresence>
          <AnimatePresence>{p && <RoomPrice key="price" model={model} helpers={helpers} settings={settings} />}</AnimatePresence>
        </main>

        <motion.section className="aur-glass p-[clamp(10px,0.9vw,18px)]" style={{ borderRadius: 24 }} animate={{ opacity: model.moment ? 0.25 : 1 }} transition={{ duration: 0.6 }}>
          <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
            <span className="aur-eyebrow">Teams</span>
            <span className="aur-eyebrow truncate">{host.isHost ? "Tap a team to bid" : "Purse left · slots"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
            {model.teams.map((t) => (
              <TeamTile key={t._id} team={t} helpers={helpers} isHost={host.isHost} onBid={() => host.bid(String(t._id))} />
            ))}
          </div>
        </motion.section>
      </div>
      <MomentLayer model={model} helpers={helpers} settings={settings} />
    </div>
  );
};

/* ── Fullscreen (fixed 1920×1080 stage, scaled to fit) ────────────────── */

const FsStage = ({ model, helpers, settings }: Base) => {
  const p = model.player!;
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <motion.div className="absolute left-20 right-20 top-[140px] flex h-[700px] gap-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      <motion.section
        className="aur-glass flex h-full w-[1120px] shrink-0 gap-9 p-5"
        style={{ borderRadius: 34 }}
        initial={{ opacity: 0, y: 60, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -18 }}
        transition={{ duration: 1, ease: EASE_OUT }}
      >
        <div className="relative h-full w-[528px] shrink-0 overflow-hidden rounded-[24px]">
          <PhotoReveal player={p} helpers={helpers} motionOn={settings.motionOn} monogramSize="150px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between py-4 pr-4">
          <Rise delay={0.3}>
            <Chips model={model} player={p} big />
          </Rise>
          <div>
            <Rise delay={0.36}>
              <div className="aur-eyebrow mb-4" style={{ fontSize: 13 }}>
                On the block{model.lot ? ` · Lot ${model.lot}` : ""}
              </div>
            </Rise>
            <PlayerName name={p.name} fontSize="92px" />
            {model.cricHeroes && (
              <Rise delay={0.75} className="mt-6">
                <StatsRow model={model} big />
              </Rise>
            )}
          </div>
          <Rise delay={0.85}>
            <LotSummary model={model} helpers={helpers} big />
          </Rise>
        </div>
      </motion.section>
      <motion.section
        className="aur-glass relative flex h-full min-w-0 flex-1 flex-col overflow-hidden p-10"
        style={{ borderRadius: 34 }}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, delay: 0.25, ease: EASE_OUT }}
      >
        <EdgeGlow colour={leader ? colour : null} />
        <BidLight pulse={model.pulse} colour={colour} motionOn={settings.motionOn} />
        <div className="relative flex items-center justify-between">
          <span className="aur-eyebrow" style={{ fontSize: 13 }}>
            {model.currentBid > 0 ? "Current bid" : "Opening at"}
          </span>
          <Countdown countdown={model.countdown} size={52} />
        </div>
        <div className="relative mt-4">
          <PriceFigure model={model} settings={settings} fontSize="132px" ptsSize="0.24em" />
        </div>
        <div className="relative mt-7">
          <LeaderLine model={model} helpers={helpers} height={72} logo={56} nameSize="34px" />
        </div>
        <div className="aur-hairline relative my-7" />
        <div className="relative flex items-baseline justify-between">
          <span className="aur-eyebrow" style={{ fontSize: 13 }}>
            {model.currentBid > 0 ? "Next bid" : "First bid"}
          </span>
          <span className="text-xl text-[color:var(--aur-ink-2)]">
            <span className="aur-num text-[30px] font-semibold text-white">{helpers.formatPts(nextBidOf(model))}</span> Pts
          </span>
        </div>
        {settings.bidFeed && (
          <div className="relative mt-6 min-h-0 flex-1 overflow-hidden" style={{ maskImage: "linear-gradient(180deg, #000 60%, transparent)", WebkitMaskImage: "linear-gradient(180deg, #000 60%, transparent)" }}>
            <Feed model={model} helpers={helpers} rows={5} size="lg" />
          </div>
        )}
      </motion.section>
    </motion.div>
  );
};

const FsInterlude = ({ model, helpers }: Omit<Base, "settings">) => (
  <motion.div
    className="absolute left-20 right-20 top-[140px] flex h-[680px] flex-col items-center justify-center text-center"
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -12, transition: { duration: 0.4 } }}
    transition={{ duration: 1, ease: EASE_OUT }}
  >
    <Halo size={760} />
    <div className="relative aur-eyebrow" style={{ fontSize: 14 }}>
      Between lots
    </div>
    <h2 className="aur-display relative mt-6 max-w-[16ch] text-[104px] [text-wrap:balance] font-extralight leading-[1.02] tracking-[-0.03em]">{model.notice ?? "The next player is on the way"}</h2>
    <p className="relative mt-6 text-[24px] text-[color:var(--aur-ink-2)]">{model.tournamentName}</p>
    <div className="relative mt-14">
      <PurseLeaders model={model} helpers={helpers} big />
    </div>
  </motion.div>
);

const FsHeader = ({ model }: { model: StageModel }) => (
  <header className="absolute left-20 right-20 top-12 flex items-center gap-5">
    <Mark size={44} />
    <div className="min-w-0">
      <div className="aur-eyebrow" style={{ fontSize: 12 }}>
        Live auction
      </div>
      <div className="aur-display truncate text-[28px] font-semibold tracking-[-0.01em]">{model.tournamentName}</div>
    </div>
    <div className="ml-auto flex items-center gap-3">
      {model.lot > 0 && (
        <span className="aur-chip" style={{ height: 38, padding: "0 18px", fontSize: 16 }}>
          Lot {model.lot}
        </span>
      )}
      {model.category && model.category !== "All" && (
        <span className="aur-chip" style={{ height: 38, padding: "0 18px", fontSize: 16 }}>
          {model.category}
        </span>
      )}
      {model.viewerCount !== null && (
        <span className="aur-chip" style={{ height: 38, padding: "0 18px", fontSize: 16 }}>
          <LiveDot /> {model.viewerCount.toLocaleString("en-IN")} watching
        </span>
      )}
    </div>
  </header>
);

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const s = useStageScale();
  const sky = skyFor(model, helpers);
  const p = model.player;
  return (
    <div className={`th-aurora fixed inset-0 overflow-hidden ${settings.motionOn ? "" : "aur-still"}`} style={{ background: "#04060d" }}>
      <div className="absolute left-1/2 top-1/2 overflow-hidden" style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})` }}>
        <AuroraSky tint={sky.tint} mode={sky.mode} motionOn={settings.motionOn} />
        <FsHeader model={model} />
        <AnimatePresence mode="wait">
          {p ? (
            <FsStage key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
          ) : !model.moment ? (
            <FsInterlude key="between" model={model} helpers={helpers} />
          ) : null}
        </AnimatePresence>
        <motion.div className="absolute bottom-12 left-20 right-20 grid grid-cols-8 gap-3" animate={{ opacity: model.moment ? 0.2 : 1 }} transition={{ duration: 0.6 }}>
          {model.teams.slice(0, 8).map((t) => (
            <TeamTile key={t._id} team={t} helpers={helpers} isHost={false} size="lg" />
          ))}
        </motion.div>
        <MomentLayer model={model} helpers={helpers} settings={settings} contained />
      </div>
    </div>
  );
};

/* ── Stream (transparent, over a camera) ──────────────────────────────── */

/** A small aurora living inside a card, tinted by a team colour. */
const CardAurora = ({ tint, strong = false }: { tint: string | null; strong?: boolean }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: "inherit" }} aria-hidden>
    <div className="absolute inset-0" style={{ background: "radial-gradient(60% 120% at 0% 0%, rgba(94,234,212,0.22), transparent 60%), radial-gradient(50% 120% at 100% 100%, rgba(139,92,246,0.26), transparent 60%)" }} />
    <AnimatePresence initial={false}>
      {tint && (
        <motion.div
          key={tint}
          className="absolute inset-0"
          style={{ background: `radial-gradient(55% 140% at 82% 50%, rgba(${rgb(glowable(tint))},${strong ? 0.55 : 0.32}), transparent 70%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4 }}
        />
      )}
    </AnimatePresence>
    <div className="aur-grain absolute inset-0" />
  </div>
);

const StreamLower = ({ model, helpers, settings }: Base) => {
  const p = model.player!;
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <motion.div
      className="aur-glass-solid absolute bottom-14 left-16 flex h-[212px] w-[1440px] items-center gap-8 overflow-hidden pl-[24px] pr-10"
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.45, ease: "easeIn" } }}
      transition={{ duration: 0.9, ease: EASE_OUT }}
    >
      <CardAurora tint={leader ? colour : null} />
      <EdgeGlow colour={leader ? colour : null} />
      <BidLight pulse={model.pulse} colour={colour} motionOn={settings.motionOn} origin={["80%", "50%"]} />
      <div className="relative h-[164px] w-[164px] shrink-0 overflow-hidden rounded-[24px]">
        <PhotoReveal player={p} helpers={helpers} motionOn={settings.motionOn} monogramSize="52px" />
      </div>
      <div className="relative min-w-0 flex-1">
        <Rise delay={0.3}>
          <div className="aur-eyebrow" style={{ fontSize: 12 }}>
            On the block{model.serial !== null ? ` · No. ${model.serial}` : ""}
          </div>
        </Rise>
        <Rise delay={0.4}>
          <div className="aur-display mt-2 truncate font-semibold leading-[1.05] tracking-[-0.025em]" style={{ fontSize: 50 * nameScale(p.name) }}>
            {p.name}
          </div>
        </Rise>
        <Rise delay={0.55} className="mt-3 flex items-center gap-3 text-[17px] text-[color:var(--aur-ink-2)]">
          {[p.playerCategory ? `Category ${p.playerCategory}` : null, p.skill, `Base ${helpers.formatPts(model.openingBid)} Pts`].filter(Boolean).map((t, i) => (
            <span key={String(t)} className="flex items-center gap-3 whitespace-nowrap">
              {i > 0 && <span className="h-1 w-1 rounded-full bg-white/30" />}
              {t}
            </span>
          ))}
        </Rise>
      </div>
      <div className="relative h-[124px] w-px shrink-0 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
      <div className="relative w-[480px] shrink-0">
        <div className="absolute right-0 top-0">
          <Countdown countdown={model.countdown} size={40} />
        </div>
        <span className="aur-eyebrow block" style={{ fontSize: 12 }}>
          {model.currentBid > 0 ? "Current bid" : "Opening at"}
        </span>
        <div className="mt-1.5">
          <PriceFigure model={model} settings={settings} fontSize="68px" ptsSize="0.3em" />
        </div>
        <div className="mt-2">
          <LeaderLine model={model} helpers={helpers} height={40} logo={30} nameSize="21px" />
        </div>
      </div>
    </motion.div>
  );
};

const StreamMoment = ({ model, helpers }: Omit<Base, "settings">) => {
  const m = model.moment!;
  const sold = m.kind === "sold";
  const record = m.kind === "sold" && m.record;
  const colour = sold && m.kind === "sold" ? glowable(helpers.teamColour(m.team)) : "#94a3b8";
  const glow = record ? "251,191,36" : rgb(colour);
  return (
    <motion.div className="absolute bottom-14 left-16 h-[200px] w-[1440px]" initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40, transition: { duration: 0.6 } }} transition={{ duration: 0.8, ease: EASE_OUT }}>
      {sold && (
        <motion.div
          className="pointer-events-none absolute -inset-x-24 -inset-y-28"
          style={{ background: `radial-gradient(50% 50% at 40% 55%, rgba(${glow},0.42), rgba(${glow},0.1) 55%, transparent 72%)` }}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.6, ease: EASE_OUT }}
        />
      )}
      <div className="aur-glass-solid relative flex h-full items-center gap-10 overflow-hidden px-12" style={record ? { borderColor: "rgba(253,230,138,0.45)" } : undefined}>
        <CardAurora tint={sold ? (record ? "#fbbf24" : colour) : null} strong />
        <motion.div
          className={`aur-display relative shrink-0 font-extralight uppercase leading-none ${record ? "aur-gold-text" : ""}`}
          style={{ fontSize: sold ? 96 : 72, letterSpacing: "0.14em", color: record ? undefined : sold ? "#fff" : "rgba(226,232,255,0.7)", textShadow: sold && !record ? `0 0 40px rgba(${rgb(colour)},0.6)` : undefined }}
          initial={{ opacity: 0, y: 18, scale: 1.05 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.25, duration: 1, ease: EASE_OUT }}
        >
          {sold ? "Sold" : "Unsold"}
        </motion.div>
        <motion.div className="relative h-[120px] w-px shrink-0" style={{ background: `linear-gradient(180deg, transparent, ${record ? "#fde68a" : sold ? readable(colour) : "rgba(255,255,255,0.3)"}, transparent)` }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.45, duration: 0.8, ease: EASE_OUT }} />
        <Rise delay={0.6} className="relative min-w-0 flex-1">
          <div className={`aur-eyebrow ${record ? "aur-gold-text" : ""}`} style={{ fontSize: 13, color: record ? undefined : sold ? readable(colour) : undefined }}>
            {record ? "Record sale" : sold ? "Sold to" : "Not sold this round"}
          </div>
          <div className="aur-display mt-2 truncate font-semibold leading-[1.05] tracking-[-0.02em]" style={{ fontSize: 44 * nameScale(m.player.name) }}>
            {m.player.name}
          </div>
          {m.kind === "sold" && m.team && (
            <div className="mt-3 flex items-center gap-3">
              <img src={helpers.teamLogo(m.team)} alt="" className="h-9 w-9 rounded-full bg-[#0a0e1c] object-cover" style={{ boxShadow: `0 0 0 1.5px ${readable(colour)}` }} />
              <span className="aur-display truncate text-[24px] font-semibold" style={{ color: readable(colour) }}>
                {m.team.name}
              </span>
            </div>
          )}
        </Rise>
        {m.kind === "sold" && (
          <Rise delay={0.85} className="relative shrink-0 text-right">
            <div className={`aur-num font-semibold leading-none tracking-[-0.03em] ${record ? "aur-gold-text" : ""}`} style={{ fontSize: 76 }}>
              {helpers.formatPts(m.amount)}
            </div>
            <div className="aur-display mt-2 text-xl font-light text-[color:var(--aur-ink-2)]">Pts</div>
          </Rise>
        )}
      </div>
    </motion.div>
  );
};

const StreamBetween = ({ model }: { model: StageModel }) => (
  <motion.div
    className="aur-glass-solid absolute bottom-14 left-16 flex h-[120px] w-[860px] items-center gap-6 overflow-hidden px-8"
    initial={{ opacity: 0, y: 40 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 30, transition: { duration: 0.4 } }}
    transition={{ duration: 0.9, ease: EASE_OUT }}
  >
    <CardAurora tint={null} />
    <div className="relative">
      <Mark size={52} />
    </div>
    <div className="relative min-w-0">
      <div className="aur-eyebrow" style={{ fontSize: 12 }}>
        Between lots
      </div>
      <div className="aur-display mt-1.5 truncate text-[34px] font-light tracking-[-0.02em]">{model.notice ?? "The next player is on the way"}</div>
    </div>
  </motion.div>
);

const CornerBug = ({ model }: { model: StageModel }) => (
  <div className="aur-glass-solid absolute left-16 top-12 flex h-[60px] items-center gap-4 pl-3 pr-6" style={{ borderRadius: 999 }}>
    <Mark size={36} />
    <span className="aur-display max-w-[520px] truncate text-[19px] font-semibold tracking-[-0.01em]">{model.tournamentName}</span>
    {(model.lot > 0 || model.viewerCount !== null) && <span className="h-6 w-px bg-white/15" />}
    {model.lot > 0 && <span className="text-[16px] font-semibold text-[color:var(--aur-ink-2)]">Lot {model.lot}</span>}
    {model.viewerCount !== null && (
      <span className="flex items-center gap-2 text-[16px] font-semibold text-[color:var(--aur-ink-2)]">
        <LiveDot /> {model.viewerCount.toLocaleString("en-IN")}
      </span>
    )}
  </div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const s = useStageScale();
  const canvasRef = useMomentConfetti(model, helpers, settings, { x: 0.4, y: 0.84 });
  const m = model.moment;
  const p = model.player;
  return (
    <div className={`th-aurora fixed inset-0 overflow-hidden ${settings.motionOn ? "" : "aur-still"}`}>
      <div className="absolute left-1/2 top-1/2" style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})` } as CSSProperties}>
        <CornerBug model={model} />
        <AnimatePresence mode="wait">
          {m ? (
            <StreamMoment key={`m${m.key}`} model={model} helpers={helpers} />
          ) : p ? (
            <StreamLower key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
          ) : (
            <StreamBetween key="between" model={model} />
          )}
        </AnimatePresence>
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
};

export default { Room, Fullscreen, Stream } satisfies ThemeModule;
