import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { useGoogleFonts, useTransparentPage } from "../../kit";
import "./primetime.css";
import {
  Backdrop,
  BetweenCard,
  Chevrons,
  Chip,
  Countdown,
  EASE,
  FONTS,
  FixedStage,
  GOLD,
  HeaderChips,
  Ladder,
  NAVY,
  NameLockup,
  PhotoPanel,
  Portrait,
  PriceSlab,
  PurseBoard,
  ScoreBug,
  StatRibbon,
  U,
  fade,
  lineSize,
  wipe,
} from "./ui";
import { StreamSold, StreamUnsold, Takeover, useMomentConfetti } from "./moment";

/**
 * PRIME TIME — the graphics package of a T20 league final: midnight navy,
 * molten gold, slanted slabs that wipe in on diagonal masks, a stat ribbon,
 * a price slab that punches on every bid, and a gold SOLD lockup that slams.
 *
 * Every size is in design units (var(--u)): 1u is 1px on a 1080p frame, so
 * the Room, the Fullscreen source and the takeovers share one layout.
 */

/* ── The board: header, photo, name + price, purse board ─────────────── */

const Board = ({
  model,
  helpers,
  settings,
  isHost,
  onBid,
  fixed,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  isHost: boolean;
  onBid: (id: string) => void;
  fixed?: boolean;
}) => {
  const p = model.player;
  const leaderColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : GOLD;
  return (
    <div
      className={`relative flex flex-col ${fixed ? "h-full" : "min-h-full lg:h-full"}`}
      style={{ paddingTop: U(26, 12), paddingLeft: U(40, 12), paddingRight: U(40, 12), paddingBottom: U(26, 14), gap: U(22, 12) }}
    >
      <header className="relative z-[2] flex flex-wrap items-center justify-between" style={{ gap: U(12, 8) }}>
        <div className="min-w-0 max-w-full">
          <ScoreBug model={model} />
        </div>
        <HeaderChips model={model} helpers={helpers} />
      </header>

      <div
        className={`relative z-[1] grid min-h-0 flex-1 ${fixed ? "grid-cols-[minmax(0,1fr)_calc(var(--u)*410)]" : "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_calc(var(--u)*410)]"}`}
        style={{ gap: U(36, 18) }}
      >
        <div className="relative min-h-0 min-w-0">
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div
                key={model.playerKey ?? "p"}
                initial="hidden"
                animate="show"
                exit="exit"
                className={`grid h-full min-h-0 ${fixed ? "grid-cols-[calc(var(--u)*560)_minmax(0,1fr)]" : "grid-cols-1 lg:grid-cols-[calc(var(--u)*560)_minmax(0,1fr)]"}`}
                style={{ gap: U(36, 16) }}
              >
                <div className={`relative ${fixed ? "h-full" : "h-[calc(var(--u)*760)] lg:h-full"}`} style={{ minHeight: fixed ? undefined : 260 }}>
                  <PhotoPanel model={model} helpers={helpers} accent={leaderColour} />
                </div>
                <div className="flex min-h-0 min-w-0 flex-col justify-between" style={{ gap: U(20, 14), paddingTop: U(6) }}>
                  <div className="min-w-0">
                    <NameLockup player={p} width={790} base={116} />
                    <div style={{ marginTop: U(24, 12) }}>
                      <StatRibbon model={model} helpers={helpers} />
                    </div>
                  </div>
                  <PriceSlab model={model} helpers={helpers} settings={settings} />
                  {settings.bidFeed && (
                    <motion.div variants={fade(0.85)}>
                      <Ladder model={model} helpers={helpers} max={3} />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ) : (
              <BetweenCard key="between" model={model} motionOn={settings.motionOn} />
            )}
          </AnimatePresence>
        </div>

        <div className={`relative min-h-0 min-w-0 ${fixed ? "" : "lg:pb-[62px]"}`} style={{ paddingBottom: fixed ? 0 : undefined }}>
          <PurseBoard model={model} helpers={helpers} isHost={isHost} onBid={onBid} fill={fixed ? true : undefined} />
        </div>
      </div>
      {!fixed && <div className="h-[64px] lg:hidden" aria-hidden />}
    </div>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const glow = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null;
  return (
    <div
      className={`th-primetime pt-room pt-scroll fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "pt-still"}`}
      style={{ paddingBottom: host.dockHeight, background: NAVY, ["--pt-dock" as string]: `${host.dockHeight}px` } as CSSProperties}
    >
      <Backdrop motionOn={settings.motionOn} glow={glow} />
      <Board model={model} helpers={helpers} settings={settings} isHost={host.isHost} onBid={host.bid} />
      <Takeover model={model} helpers={helpers} settings={settings} />
    </div>
  );
};

/* ── Fullscreen: the same board on a fixed 1920×1080 stage ────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const glow = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : null;
  return (
    <FixedStage className={settings.motionOn ? "" : "pt-still"} style={{ background: NAVY }}>
      <Backdrop motionOn={settings.motionOn} glow={glow} />
      <Board model={model} helpers={helpers} settings={settings} isHost={false} onBid={() => {}} fixed />
      <Takeover model={model} helpers={helpers} settings={settings} row />
    </FixedStage>
  );
};

/* ── Stream: transparent, score bug + lower third ─────────────────────── */

const LowerThird = ({ model, helpers, settings }: OverlayProps) => {
  const p = model.player!;
  const tags = [p.playerCategory, p.skill].filter(Boolean) as string[];
  return (
    <motion.div className="absolute inset-0" initial="hidden" animate="show" exit="exit">
      <div className="absolute inset-x-0 bottom-0 flex items-end" style={{ height: 226, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }}>
        {/* photo behind a slanted mask with a gold edge-light */}
        <div className="relative z-[3] shrink-0 overflow-hidden" style={{ width: 236, height: 226 }}>
          <motion.div variants={wipe(0)} className="pt-gold-metal pt-photo-clip-s absolute inset-0" />
          <motion.div variants={wipe(0.08)} className="pt-photo-clip-s absolute inset-y-0 left-0 overflow-hidden" style={{ right: 14, background: "#0a1a46" }}>
            <motion.div
              className="absolute inset-0"
              variants={{ hidden: { x: "-22%", scale: 1.12 }, show: { x: "0%", scale: 1, transition: { duration: 0.9, delay: 0.2, ease: EASE } }, exit: {} }}
            >
              <Portrait player={p} helpers={helpers} big={90} />
            </motion.div>
          </motion.div>
        </div>

        {/* tag strip / name bar / stat ribbon */}
        <div className="relative z-[2] min-w-0 flex-1" style={{ marginLeft: -40, height: 226 }}>
          <div className="absolute left-0 top-0 overflow-hidden" style={{ height: 40, paddingLeft: 40 }}>
            <motion.div variants={wipe(0.3)} className="pt-gold-metal pt-cr-s flex h-full items-center" style={{ paddingLeft: 24, paddingRight: 40, gap: 14, color: NAVY }}>
              <Chevrons n={2} size="18px" colour={NAVY} />
              <span className="pt-label whitespace-nowrap" style={{ fontSize: 18, letterSpacing: "0.16em" }}>
                {[...tags, model.serial !== null ? `No. ${model.serial}` : null].filter(Boolean).join("  ·  ") || "On the block"}
              </span>
            </motion.div>
          </div>
          <div className="absolute inset-x-0 overflow-hidden" style={{ top: 44, height: 112 }}>
            <motion.div variants={wipe(0.12)} className="pt-navy-slab pt-cr-l absolute inset-0 flex items-center" style={{ paddingLeft: 70, paddingRight: 80 }}>
              <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: 4 }} />
              <div className="min-w-0 overflow-hidden">
                <motion.div variants={{ hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 0.5, delay: 0.34, ease: EASE } }, exit: {} }} className="pt-display truncate" style={{ fontSize: lineSize(p.name, 86, 880), lineHeight: 1.1 }}>
                  {p.name}
                </motion.div>
              </div>
            </motion.div>
          </div>
          <div className="absolute bottom-0 left-0" style={{ right: 40, paddingLeft: 40 }}>
            <StatRibbon model={model} helpers={helpers} delay={0.42} h={64} />
          </div>
        </div>

        {/* price + leader */}
        <div className="relative z-[1] shrink-0" style={{ width: 580, marginLeft: -24 }}>
          <PriceSlab model={model} helpers={helpers} settings={settings} priceSize={98} leaderH={60} delay={0.36} />
        </div>
      </div>
    </motion.div>
  );
};

const StreamBetween = ({ model }: { model: StageModel }) => (
  <motion.div className="absolute bottom-0 left-0 flex items-stretch" style={{ height: 124, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" }} initial="hidden" animate="show" exit="exit">
    <div className="relative z-[2] shrink-0 overflow-hidden">
      <motion.div variants={wipe(0)} className="pt-gold-metal pt-cr-l flex h-full items-center" style={{ paddingLeft: 36, paddingRight: 90, gap: 18, color: NAVY }}>
        <Chevrons n={3} size="44px" colour={NAVY} run />
        <span className="pt-display whitespace-nowrap" style={{ fontSize: 80, lineHeight: 1 }}>Next player</span>
      </motion.div>
    </div>
    <div className="relative z-[1] shrink-0 overflow-hidden" style={{ marginLeft: -56 }}>
      <motion.div variants={wipe(0.14)} className="pt-navy-slab pt-cr-l flex h-full flex-col justify-center" style={{ paddingLeft: 86, paddingRight: 100, gap: 8, maxWidth: 1000 }}>
        <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: 4 }} />
        <span className="pt-display truncate" style={{ fontSize: 46, lineHeight: 1.05 }}>{model.tournamentName}</span>
        <span className="pt-label truncate" style={{ fontSize: 18, color: model.notice ? "#fff" : "rgba(255,224,138,0.8)", letterSpacing: "0.16em" }}>
          {model.notice ?? (model.lot > 0 ? `Lot ${String(model.lot).padStart(2, "0")} complete · Coming up on the block` : "Coming up on the block")}
        </span>
      </motion.div>
    </div>
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const canvasRef = useMomentConfetti(model, helpers, settings, "lower");
  const p = model.player;
  const m = model.moment;
  const showLadder = !!p && !m && settings.bidFeed && model.feed.length > 0;
  return (
    <FixedStage className={settings.motionOn ? "" : "pt-still"}>
      {/* Score bug, top-left */}
      <div className="absolute flex flex-col items-start" style={{ left: 56, top: 44, gap: 8, maxWidth: 1000 }}>
        <ScoreBug model={model} h={54} />
        <AnimatePresence>
          {p && !m && (
            <motion.div key={model.playerKey ?? "chips"} className="flex" style={{ gap: 6, filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.45))" }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
              {model.category && model.category !== "All" && <Chip label="Category" value={model.category} />}
              {model.bidIncrement > 0 && <Chip label="Raise" value={`+${helpers.formatPts(model.bidIncrement)}`} />}
              {model.countdown && <Countdown cd={model.countdown} />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bid ladder, top-right */}
      <AnimatePresence>
        {showLadder && (
          <motion.div key="ladder" className="absolute" style={{ right: 56, top: 44, width: 420 }} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <div className="pt-cl-m relative" style={{ background: "linear-gradient(180deg, rgba(10,26,70,0.92), rgba(5,13,38,0.9))", padding: "16px 22px 16px 44px" }}>
              <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: 3 }} />
              <Ladder model={model} helpers={helpers} max={3} rowH={40} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lower third */}
      <div className="absolute" style={{ left: 56, right: 56, bottom: 44, height: 320 }}>
        <AnimatePresence mode="wait">
          {m ? (
            m.kind === "sold" ? (
              <StreamSold key={`m${m.key}`} m={m} helpers={helpers} settings={settings} />
            ) : (
              <StreamUnsold key={`m${m.key}`} m={m} />
            )
          ) : p ? (
            <LowerThird key={model.playerKey ?? "lt"} model={model} helpers={helpers} settings={settings} />
          ) : (
            <StreamBetween key="between" model={model} />
          )}
        </AnimatePresence>
      </div>

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
    </FixedStage>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
