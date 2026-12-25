import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { useGoogleFonts, useTransparentPage } from "../../kit";
import {
  ACCENT,
  BidFigure,
  Caption,
  DrawRule,
  Duotone,
  DuotoneDefs,
  EASE,
  EASE_IN,
  FONTS,
  GridLines,
  INK,
  LeaderName,
  Ledger,
  MaskText,
  PAPER,
  PulseRule,
  Rise,
  Stage,
  TeamTile,
  fitSize,
  pad2,
  textEm,
  priceOf,
  splitName,
} from "./parts";
import { MomentSheet, useMomentConfetti } from "./moments";
import "./editorial.css";

/**
 * EDITORIAL — Swiss / International Typographic Style meets kinetic type.
 * Off-white paper, ink, one accent (signal orange). A visible 12-column grid,
 * enormous condensed grotesk, numbered captions, a duotone photo. Motion is
 * typographic: letters rise through masks, rules draw across, the price is
 * re-set by a vertical slide.
 */

interface ViewProps {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
}

const rootClass = (settings: StageSettings) => `th-editorial ${settings.motionOn ? "" : "ed-still"}`;

const clock = (s: number) => {
  const v = Math.max(0, Math.round(s));
  return `${Math.floor(v / 60)}:${pad2(v % 60)}`;
};

/** The spread's own reveal: a container whose children inherit variant labels. */
const spreadV: Variants = {
  hidden: {},
  show: {},
  gone: { opacity: 0, transition: { duration: 0.25, delay: 0.15, ease: EASE_IN } },
};

const metaParts = (p: NonNullable<StageModel["player"]>) =>
  [p.playerCategory, p.skill, p.age ? `Age ${p.age}` : null].filter(Boolean) as string[];

const careerLine = (model: StageModel) => {
  const c = model.cricHeroes;
  if (!c) return null;
  const parts: string[] = [];
  if (c.matches != null) parts.push(`${c.matches} M`);
  if (c.runs != null) parts.push(`${c.runs} R`);
  if (c.wickets != null) parts.push(`${c.wickets} W`);
  return parts.length ? parts.join(" · ") : null;
};

const useNarrow = () => {
  const read = () => (typeof window === "undefined" ? false : window.innerWidth < 760);
  const [n, setN] = useState(read);
  useEffect(() => {
    const on = () => setN(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return n;
};

/* ════════════════════════════════════════════════════════════════════════
   FULLSCREEN — a fixed 1920×1080 spread
   ════════════════════════════════════════════════════════════════════════ */

const M = 56; // outer margin
const COL = (1920 - 2 * M - 11 * 24) / 12; // 128.67
const colX = (i: number) => M + i * (COL + 24); // left edge of column i (0-based)
const spanW = (n: number) => n * COL + (n - 1) * 24;

const StageMasthead = ({ model }: { model: StageModel }) => (
  <div className="absolute" style={{ left: M, right: M, top: 34 }}>
    <div className="flex items-end justify-between gap-10">
      <div className="flex min-w-0 items-center gap-4">
        <span className="ed-live inline-block h-[16px] w-[16px] shrink-0" style={{ background: ACCENT }} />
        <span className="ed-display truncate" style={{ fontSize: 40, lineHeight: 0.9, fontStretch: "78%" }}>
          {model.tournamentName}
        </span>
      </div>
      <div className="ed-mono ed-num flex shrink-0 items-baseline gap-7 text-[15px]">
        <span>Live auction</span>
        {model.lot > 0 && <span>Lot {pad2(model.lot)}</span>}
        {model.category && model.category !== "All" && <span>{model.category}</span>}
        {model.viewerCount !== null && <span style={{ opacity: 0.55 }}>{model.viewerCount} watching</span>}
        {model.countdown && (
          <span className="ed-display" style={{ fontSize: 34, letterSpacing: "-0.02em", color: model.countdown.secondsLeft <= 5 ? ACCENT : INK }}>
            {clock(model.countdown.secondsLeft)}
          </span>
        )}
      </div>
    </div>
    <div className="ed-rule" style={{ marginTop: 14 }} />
    {model.countdown && (
      <div className="ed-countbar" style={{ height: 5, background: ACCENT, transform: `scaleX(${Math.max(0, Math.min(1, model.countdown.secondsLeft / Math.max(1, model.countdown.total)))})` }} />
    )}
  </div>
);

const StageSpread = ({ model, helpers, settings }: ViewProps) => {
  const p = model.player!;
  const { first, last } = splitName(p.name);
  const rightX = colX(4);
  const rightW = 1920 - rightX; // runs to the frame edge: the surname may bleed
  // Set to run right up to the frame edge (the magazine bleed), never past the last letter.
  const surSize = fitSize(last, rightW - 14, 330, 110);
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const meta = metaParts(p);
  const career = careerLine(model);
  const bidW = spanW(5);
  const sideX = colX(9);
  const sideW = spanW(3);

  return (
    <motion.div className="absolute inset-0" variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      {/* Photo — orange wipe, then the duotone rises in */}
      <div className="absolute overflow-hidden" style={{ left: M, top: 140, width: spanW(4), height: 686 }}>
        <motion.div
          className="absolute inset-0"
          style={{ background: ACCENT, transformOrigin: "0% 50%" }}
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.55, ease: EASE } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN } } }}
        />
        <motion.div
          className="absolute inset-0"
          variants={{ hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.3, ease: EASE } }, gone: { opacity: 0, transition: { duration: 0.2 } } }}
        >
          <Duotone player={p} helpers={helpers} className="h-full w-full" initialsStyle={{ fontSize: 300 }} />
        </motion.div>
        {model.serial !== null && (
          <div className="absolute bottom-0 left-0 flex items-baseline gap-3 px-4 py-2" style={{ background: PAPER }}>
            <span className="ed-mono text-[13px]" style={{ color: "var(--ed-mute)" }}>
              No.
            </span>
            <span className="ed-display ed-num" style={{ fontSize: 44, lineHeight: 0.9 }}>
              {model.serial}
            </span>
          </div>
        )}
      </div>
      <div className="ed-mono absolute truncate text-[13px]" style={{ left: M, top: 840, width: spanW(4), color: "var(--ed-mute)" }}>
        <Rise delay={0.5}>
          Fig. {pad2(model.lot || 1)} — {p.name}
          {p.skill ? `, ${p.skill}` : ""}
        </Rise>
      </div>

      {/* Name */}
      <div className="absolute" style={{ left: rightX, top: 140, width: rightW - M }}>
        <div className="flex items-baseline justify-between text-[15px]">
          <Rise delay={0.12}>
            <Caption n="01" label="Player" />
          </Rise>
          <Rise delay={0.18}>
            <span className="ed-mono ed-num">{[...meta, career].filter(Boolean).join("  ·  ")}</span>
          </Rise>
        </div>
        <div className="ed-sub" style={{ fontSize: 66, marginTop: 22, minHeight: 66 }}>
          {first && <MaskText text={first} delay={0.22} />}
        </div>
      </div>
      <div className="ed-display absolute whitespace-nowrap" style={{ left: rightX - surSize * 0.04, top: 262, fontSize: surSize }}>
        <MaskText text={last} by="letter" delay={0.3} stagger={0.035} />
      </div>
      <DrawRule className="ed-rule absolute" delay={0.65} style={{ left: rightX, top: 548, width: 1920 - M - rightX }} />

      {/* Price */}
      <div className="absolute" style={{ left: rightX, top: 568, width: bidW }}>
        <Rise delay={0.75} block className="text-[15px]">
          <Caption n="02" label={model.currentBid > 0 ? "Current bid" : "Opening at"} />
        </Rise>
        <div className="flex items-end gap-4" style={{ marginTop: 8 }}>
          <Rise delay={0.8}>
            <BidFigure value={priceOf(model)} pulse={model.pulse} helpers={helpers} className="ed-display" style={{ fontSize: 216, lineHeight: 0.8 }} />
          </Rise>
          <Rise delay={0.9}>
            <span className="ed-mono pb-[14px] text-[30px]" style={{ color: ACCENT, letterSpacing: "0.03em" }}>
              Pts
            </span>
          </Rise>
        </div>
        <PulseRule pulse={model.pulse} colour={colour} motionOn={settings.motionOn} style={{ height: 10, marginTop: 18 }} />
        <div className="ed-mono ed-num mt-3 flex justify-between text-[13px]" style={{ color: "var(--ed-mute)" }}>
          <span>Base {helpers.formatPts(model.openingBid)} Pts</span>
          <span>Next raise +{helpers.formatPts(model.bidIncrement)}</span>
        </div>
      </div>

      {/* Leader + ledger */}
      <div className="absolute" style={{ left: sideX, top: 568, width: sideW }}>
        <Rise delay={0.85} block className="text-[15px]">
          <Caption n="03" label="Leading" />
        </Rise>
        <LeaderName team={leader} helpers={helpers} className="font-extrabold" style={{ fontSize: 42, marginTop: 10, fontStretch: "82%", letterSpacing: "-0.02em", lineHeight: 1 }} />
        {settings.bidFeed && (
          <>
            <Rise delay={0.95} block className="text-[15px]" style={{ marginTop: 26 }}>
              <Caption n="04" label="Ledger" />
            </Rise>
            <Ledger feed={model.feed} helpers={helpers} max={3} rowClassName="py-[7px]" style={{ fontSize: 21, marginTop: 6 }} />
          </>
        )}
      </div>
    </motion.div>
  );
};

const StageTeams = ({ model, helpers, settings }: ViewProps) => (
  <div className="absolute grid" style={{ left: M, right: M, top: 872, height: 168, gridTemplateColumns: `repeat(${Math.max(1, Math.min(8, model.teams.length))}, minmax(0, 1fr))`, columnGap: 16 }}>
    {model.teams.slice(0, 8).map((t, i) => (
      <TeamTile key={t._id ?? i} team={t} index={i} helpers={helpers} size="stage" />
    ))}
  </div>
);

const StageBetween = ({ model, helpers, settings }: ViewProps) => {
  const signed = model.teams.reduce((s, t) => s + (t.playersCount ?? 0), 0);
  const spent = model.teams.reduce((s, t) => s + (t.totalSpent ?? 0), 0);
  const ranked = [...model.teams].sort((a, b) => (b.remainingBudget ?? 0) - (a.remainingBudget ?? 0)).slice(0, 8);
  const tableX = colX(7);
  return (
    <motion.div className="absolute inset-0" variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      <div className="absolute" style={{ left: M, top: 140, width: spanW(7) }}>
        <Rise delay={0.05} className="text-[15px]">
          <Caption n="00" label="Between lots" />
        </Rise>
        <div className="ed-display" style={{ fontSize: 340, marginTop: 30, lineHeight: 0.8, letterSpacing: "0em" }}>
          <div className="whitespace-nowrap">
            <MaskText text="NEXT" by="letter" delay={0.1} stagger={0.05} />
          </div>
          <div className="whitespace-nowrap">
            <MaskText text="UP" by="letter" delay={0.3} stagger={0.05} />
            <Rise delay={0.45}>
              <span style={{ color: ACCENT }}>.</span>
            </Rise>
          </div>
        </div>
        <div className="ed-sub" style={{ fontSize: 40, marginTop: 30 }}>
          <MaskText text={model.notice ?? "The next player is on the way."} delay={0.5} stagger={0.03} />
        </div>
      </div>

      <div className="absolute" style={{ left: tableX, top: 140, width: 1920 - M - tableX }}>
        <div className="flex items-baseline justify-between text-[15px]">
          <Rise delay={0.2}>
            <Caption n="01" label="Purse table" />
          </Rise>
          <Rise delay={0.25}>
            <span className="ed-mono">Pts left · Squad</span>
          </Rise>
        </div>
        <DrawRule className="ed-rule" delay={0.25} style={{ marginTop: 12 }} />
        <ol>
          {ranked.map((t, i) => {
            const st = helpers.teamStatus(t);
            return (
              <li key={t._id ?? i} className="flex items-center gap-5 border-b" style={{ borderColor: "var(--ed-hair)", height: 74 }}>
                <span className="ed-mono ed-num w-8 text-[14px]" style={{ color: "var(--ed-faint)" }}>
                  {pad2(i + 1)}
                </span>
                <i className="inline-block h-[30px] w-[5px] shrink-0" style={{ background: helpers.teamColour(t) }} />
                <span className="min-w-0 flex-1 truncate font-bold" style={{ fontSize: 28, fontStretch: "88%", letterSpacing: "-0.015em" }}>
                  <Rise delay={0.3 + i * 0.04}>{t.name}</Rise>
                </span>
                <span className="relative block h-[2px] w-[120px] overflow-hidden" style={{ background: "var(--ed-hair)" }}>
                  <i className="absolute inset-0 block" style={{ background: INK, transformOrigin: "0% 50%", transform: `scaleX(${st.purseShare})` }} />
                </span>
                <span className="ed-display ed-num w-[150px] text-right" style={{ fontSize: 40, letterSpacing: "-0.02em" }}>
                  {helpers.formatPts(t.remainingBudget ?? 0)}
                </span>
                <span className="ed-mono ed-num w-[64px] text-right text-[14px]" style={{ color: "var(--ed-mute)" }}>
                  {t.playersCount ?? 0}/{t.maxPlayersPerTeam ?? "–"}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="absolute flex gap-16" style={{ left: M, right: M, top: 900 }}>
        <div className="ed-hairline absolute inset-x-0 top-0" />
        {[
          { n: "02", label: "Players signed", v: String(signed) },
          { n: "03", label: "Pts spent", v: helpers.formatPts(spent) },
          { n: "04", label: "Teams", v: String(model.teams.length) },
        ].map((s, i) => (
          <div key={s.n} className="pt-5">
            <Rise delay={0.5 + i * 0.06} className="text-[13px]">
              <Caption n={s.n} label={s.label} />
            </Rise>
            <div className="ed-display ed-num" style={{ fontSize: 92, marginTop: 6 }}>
              <Rise delay={0.56 + i * 0.06}>{s.v}</Rise>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const canvasRef = useMomentConfetti(model.moment, helpers, settings, { x: 0.5, y: 0.6 });
  const p = model.player;
  return (
    <div className={`${rootClass(settings)} ed-paper fixed inset-0 overflow-hidden`} style={{ background: INK }}>
      <DuotoneDefs />
      <Stage className="ed-paper overflow-hidden">
        <GridLines style={{ top: 0, bottom: 0, left: M, right: M, columnGap: 24 }} />
        <StageMasthead model={model} />
        <AnimatePresence mode="wait">
          {p ? <StageSpread key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} /> : <StageBetween key="between" model={model} helpers={helpers} settings={settings} />}
        </AnimatePresence>
        {p && <StageTeams model={model} helpers={helpers} settings={settings} />}
        <div className="absolute inset-0 z-20">
          <MomentSheet model={model} helpers={helpers} settings={settings} />
        </div>
      </Stage>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-30 h-full w-full" />
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   ROOM — responsive; the same grammar on a laptop, a projector and a phone
   ════════════════════════════════════════════════════════════════════════ */

const RoomMasthead = ({ model }: { model: StageModel }) => (
  <header className="relative pt-4 lg:pt-6">
    <div className="flex items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
        <span className="ed-live inline-block h-2.5 w-2.5 shrink-0 lg:h-3 lg:w-3" style={{ background: ACCENT }} />
        <span className="ed-display truncate text-[20px] sm:text-[24px] lg:text-[30px]" style={{ lineHeight: 0.92, fontStretch: "78%" }}>
          {model.tournamentName}
        </span>
      </div>
      <div className="ed-mono ed-num flex shrink-0 items-baseline gap-3 text-[10px] lg:gap-5 lg:text-[12px]">
        <span className="hidden sm:inline">Live auction</span>
        {model.lot > 0 && <span>Lot {pad2(model.lot)}</span>}
        {model.category && model.category !== "All" && <span className="hidden md:inline">{model.category}</span>}
        {model.viewerCount !== null && <span className="hidden md:inline" style={{ opacity: 0.55 }}>{model.viewerCount} watching</span>}
        {model.countdown && (
          <span className="ed-display text-[20px] lg:text-[26px]" style={{ letterSpacing: "-0.02em", color: model.countdown.secondsLeft <= 5 ? ACCENT : INK }}>
            {clock(model.countdown.secondsLeft)}
          </span>
        )}
      </div>
    </div>
    <div className="ed-rule mt-3" />
    {model.countdown && (
      <div className="ed-countbar h-1" style={{ background: ACCENT, transform: `scaleX(${Math.max(0, Math.min(1, model.countdown.secondsLeft / Math.max(1, model.countdown.total)))})` }} />
    )}
  </header>
);

const RoomSpread = ({ model, helpers, settings }: ViewProps) => {
  const p = model.player!;
  const { first, last } = splitName(p.name);
  const surCqw = Math.min(26, 98 / textEm(last));
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const meta = metaParts(p);
  const career = careerLine(model);

  return (
    <motion.div className="ed-room-grid" variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      {/* Photo */}
      <div style={{ gridArea: "photo" }} className="min-w-0">
        <div className="relative aspect-[4/5] max-h-[calc(100vh-300px)] w-full overflow-hidden lg:min-h-[260px]">
          <motion.div
            className="absolute inset-0"
            style={{ background: ACCENT, transformOrigin: "0% 50%" }}
            variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.55, ease: EASE } }, gone: { scaleX: 0, transition: { duration: 0.25, ease: EASE_IN } } }}
          />
          <motion.div
            className="absolute inset-0"
            variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.3, ease: EASE } }, gone: { opacity: 0, transition: { duration: 0.2 } } }}
          >
            <Duotone player={p} helpers={helpers} className="h-full w-full" initialsStyle={{ fontSize: "min(160px, 18vw)" }} />
          </motion.div>
          {model.serial !== null && (
            <div className="absolute bottom-0 left-0 flex items-baseline gap-2 px-2.5 py-1.5 lg:px-3" style={{ background: PAPER }}>
              <span className="ed-mono text-[10px]" style={{ color: "var(--ed-mute)" }}>
                No.
              </span>
              <span className="ed-display ed-num text-[22px] lg:text-[30px]" style={{ lineHeight: 0.9 }}>
                {model.serial}
              </span>
            </div>
          )}
        </div>
        <div className="ed-mono mt-2 hidden truncate text-[10px] lg:block lg:text-[11px]" style={{ color: "var(--ed-mute)" }}>
          <Rise delay={0.5}>
            Fig. {pad2(model.lot || 1)} — {p.name}
          </Rise>
        </div>
      </div>

      {/* Name */}
      <div style={{ gridArea: "name" }} className="ed-namebox flex min-w-0 flex-col justify-end lg:justify-start">
        <Rise delay={0.12} block className="text-[10px] lg:text-[12px]">
          <Caption n="01" label="Player" />
        </Rise>
        <div className="ed-sub mt-2 lg:mt-3" style={{ fontSize: "clamp(18px, 6.2cqw, 58px)", minHeight: "1em" }}>
          {first && <MaskText text={first} delay={0.22} />}
        </div>
        <div className="ed-display whitespace-nowrap" style={{ fontSize: `min(${surCqw}cqw, 25vh)`, marginLeft: "-0.03em" }}>
          <MaskText text={last} by="letter" delay={0.3} stagger={0.035} />
        </div>
        <div className="ed-mono ed-num mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] lg:hidden" style={{ color: "var(--ed-mute)" }}>
          {meta.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </div>

      {/* Price + leader */}
      <div style={{ gridArea: "bid" }} className="ed-namebox min-w-0 lg:pt-5">
        <DrawRule className="ed-rule" delay={0.65} />
        <div className="mt-3 flex items-baseline justify-between text-[10px] lg:mt-4 lg:text-[12px]">
          <Rise delay={0.75}>
            <Caption n="02" label={model.currentBid > 0 ? "Current bid" : "Opening at"} />
          </Rise>
          <Rise delay={0.8}>
            <span className="ed-mono ed-num" style={{ color: "var(--ed-mute)" }}>
              Next raise +{helpers.formatPts(model.bidIncrement)}
            </span>
          </Rise>
        </div>
        <div className="mt-1 flex items-end gap-3 lg:mt-2">
          <Rise delay={0.8}>
            <BidFigure value={priceOf(model)} pulse={model.pulse} helpers={helpers} className="ed-display" style={{ fontSize: "min(24cqw, 25vh)", lineHeight: 0.8 }} />
          </Rise>
          <Rise delay={0.9}>
            <span className="ed-mono pb-[0.5em] text-[16px] lg:text-[22px]" style={{ color: ACCENT }}>
              Pts
            </span>
          </Rise>
        </div>
        <PulseRule pulse={model.pulse} colour={colour} motionOn={settings.motionOn} className="mt-3 h-[6px] lg:mt-4 lg:h-[8px]" />
        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 lg:mt-4">
          <Rise delay={0.9} className="text-[10px] lg:text-[12px]">
            <Caption n="03" label="Leading" />
          </Rise>
          <LeaderName team={leader} helpers={helpers} className="font-extrabold" style={{ fontSize: "clamp(22px, 4.6cqw, 44px)", fontStretch: "82%", letterSpacing: "-0.02em", lineHeight: 1 }} />
        </div>
      </div>

      {/* Side: details + ledger */}
      <aside style={{ gridArea: "side" }} className="min-w-0">
        <div className="hidden lg:block">
          <Rise delay={0.4} block className="text-[12px]">
            <Caption n="04" label="Particulars" />
          </Rise>
          <dl className="mt-2 border-t-[3px] text-[14px]" style={{ borderColor: INK }}>
            {[
              ["Category", p.playerCategory],
              ["Role", p.skill],
              ["Age", p.age ? String(p.age) : null],
              ["Base price", `${helpers.formatPts(model.openingBid)} Pts`],
              ["Career", career],
            ]
              .filter((r) => r[1])
              .map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 border-b py-[7px]" style={{ borderColor: "var(--ed-hair)" }}>
                  <dt className="ed-mono text-[10px]" style={{ color: "var(--ed-mute)" }}>
                    {k}
                  </dt>
                  <dd className="ed-num truncate font-semibold">{v}</dd>
                </div>
              ))}
          </dl>
        </div>
        {settings.bidFeed && (
          <div className="lg:mt-6">
            <Rise delay={0.5} block className="text-[10px] lg:text-[12px]">
              <Caption n="05" label="Ledger" />
            </Rise>
            <div className="mt-2 border-t-[3px] lg:mt-2" style={{ borderColor: INK }}>
              <Ledger feed={model.feed} helpers={helpers} max={6} rowClassName="py-[6px]" style={{ fontSize: 16 }} />
            </div>
          </div>
        )}
      </aside>
    </motion.div>
  );
};

const RoomBetween = ({ model, helpers, settings }: ViewProps) => {
  const signed = model.teams.reduce((s, t) => s + (t.playersCount ?? 0), 0);
  const spent = model.teams.reduce((s, t) => s + (t.totalSpent ?? 0), 0);
  return (
    <motion.div className="ed-namebox flex min-h-[46vh] flex-col justify-center py-4" variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      <Rise delay={0.05} block className="text-[10px] lg:text-[12px]">
        <Caption n="00" label="Between lots" />
      </Rise>
      <div className="ed-display mt-4 whitespace-nowrap" style={{ fontSize: "min(28cqw, 30vh)", lineHeight: 0.8, letterSpacing: "0em" }}>
        <MaskText text="NEXT" by="letter" delay={0.1} stagger={0.05} />{" "}
        <MaskText text="UP" by="letter" delay={0.3} stagger={0.05} />
        <Rise delay={0.45}>
          <span style={{ color: ACCENT }}>.</span>
        </Rise>
      </div>
      <DrawRule className="ed-rule mt-6" delay={0.4} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="ed-sub min-w-0" style={{ fontSize: "clamp(20px, 3.2cqw, 44px)" }}>
          <MaskText text={model.notice ?? "The next player is on the way."} delay={0.5} stagger={0.03} />
        </div>
        <div className="flex gap-8 lg:gap-12">
          {[
            { n: "02", label: "Players signed", v: String(signed) },
            { n: "03", label: "Pts spent", v: helpers.formatPts(spent) },
          ].map((x, i) => (
            <div key={x.n}>
              <Rise delay={0.55 + i * 0.06} block className="text-[10px] lg:text-[12px]">
                <Caption n={x.n} label={x.label} />
              </Rise>
              <div className="ed-display ed-num mt-1" style={{ fontSize: "clamp(36px, 6cqw, 84px)" }}>
                <Rise delay={0.6 + i * 0.06}>{x.v}</Rise>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const narrow = useNarrow();
  const canvasRef = useMomentConfetti(model.moment, helpers, settings, { x: 0.5, y: 0.55 });
  const p = model.player;
  const overlayStyle: CSSProperties = {
    bottom: host.dockHeight,
    ["--u" as string]: `min(calc(100vw / 1920), calc((100vh - ${host.dockHeight}px) / 1080))`,
  };
  return (
    <div className={`${rootClass(settings)} ed-paper ed-scroll fixed inset-0 overflow-y-auto overflow-x-hidden`} style={{ paddingBottom: host.dockHeight }}>
      <DuotoneDefs />
      <div className="relative mx-auto flex min-h-full max-w-[2400px] flex-col px-4 sm:px-6 lg:px-10">
        <GridLines className="!hidden lg:!grid" style={{ top: 0, bottom: 0, left: 40, right: 40, columnGap: 24 }} />
        <RoomMasthead model={model} />
        <main className="relative flex-1 py-5 lg:py-6">
          <AnimatePresence mode="wait">
            {p ? <RoomSpread key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} /> : <RoomBetween key="between" model={model} helpers={helpers} settings={settings} />}
          </AnimatePresence>
        </main>
        <section className="relative">
          <div className="mb-2 flex items-baseline justify-between text-[10px] lg:text-[12px]">
            <Caption n={p ? "06" : "01"} label="Teams" />
            <span className="ed-mono hidden sm:inline" style={{ color: "var(--ed-mute)" }}>
              {host.isHost ? "Tap a team to bid" : "Purse left · Slots"}
            </span>
          </div>
          <div className="ed-rule" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 pt-3 sm:grid-cols-4 lg:gap-x-6 xl:grid-cols-8">
            {model.teams.map((t, i) => (
              <TeamTile key={t._id ?? i} team={t} index={i} helpers={helpers} host={host} biddable={!!p} />
            ))}
          </div>
        </section>
        <footer className="ed-mono flex h-16 shrink-0 items-center text-[10px]" style={{ color: "var(--ed-faint)" }}>
          CricBid — Live auction
        </footer>
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30" style={overlayStyle}>
        <MomentSheet model={model} helpers={helpers} settings={settings} narrow={narrow} />
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   STREAM — transparent; a caption block over the camera
   ════════════════════════════════════════════════════════════════════════ */

const LT_H = 232; // lower-third height
const PHOTO_W = 186;
const PANEL_W = 820;
const INK_W = 486;

const StreamLot = ({ model, helpers, settings }: ViewProps) => {
  const p = model.player!;
  const { first, last } = splitName(p.name);
  const surSize = fitSize(last, PANEL_W - 60, 112, 40);
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const meta = metaParts(p);
  return (
    <motion.div className="absolute bottom-0 left-0 flex items-stretch" style={{ height: LT_H }} variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      {/* Photo */}
      <div className="relative shrink-0 overflow-hidden" style={{ width: PHOTO_W }}>
        <motion.div
          className="absolute inset-0"
          style={{ background: ACCENT, transformOrigin: "50% 100%" }}
          variants={{ hidden: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 0.45, ease: EASE } }, gone: { scaleY: 0, transition: { duration: 0.25, ease: EASE_IN, delay: 0.1 } } }}
        />
        <motion.div className="absolute inset-0" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { delay: 0.3, duration: 0.5 } }, gone: { opacity: 0, transition: { duration: 0.15 } } }}>
          <Duotone player={p} helpers={helpers} className="h-full w-full" initialsStyle={{ fontSize: 110 }} />
        </motion.div>
      </div>
      {/* Paper panel */}
      <motion.div
        className="ed-paper relative overflow-hidden"
        style={{ width: PANEL_W, transformOrigin: "0% 50%" }}
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.08 } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN, delay: 0.08 } } }}
      >
        <div className="h-[6px]" style={{ background: ACCENT }} />
        <div className="flex h-[calc(100%-6px)] flex-col px-[30px] pb-[20px] pt-[16px]">
          <div className="flex items-baseline justify-between text-[14px]">
            <Rise delay={0.3}>
              <Caption n="01" label={model.lot > 0 ? `Lot ${pad2(model.lot)}` : "Player"} />
            </Rise>
            <Rise delay={0.35}>
              <span className="ed-mono">{meta.join("  ·  ")}</span>
            </Rise>
          </div>
          <div className="mt-auto">
            <div className="ed-sub" style={{ fontSize: 36, minHeight: 36 }}>
              {first && <MaskText text={first} delay={0.38} />}
            </div>
            <div className="ed-display whitespace-nowrap" style={{ fontSize: surSize, marginTop: 4 }}>
              <MaskText text={last} by="letter" delay={0.42} stagger={0.03} />
            </div>
          </div>
        </div>
      </motion.div>
      {/* Ink panel */}
      <motion.div
        className="relative flex flex-col overflow-hidden"
        style={{ width: INK_W, background: INK, color: PAPER, transformOrigin: "0% 50%" }}
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.2 } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN } } }}
      >
        <div className="flex flex-1 flex-col px-[28px] pb-[16px] pt-[22px]">
          <div className="flex items-baseline justify-between text-[14px]" style={{ color: "rgba(242,239,233,.62)" }}>
            <Rise delay={0.45}>
              <Caption n="02" label={model.currentBid > 0 ? "Current bid" : "Opening at"} />
            </Rise>
            <Rise delay={0.5}>
              <span className="ed-mono ed-num">+{helpers.formatPts(model.bidIncrement)}</span>
            </Rise>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Rise delay={0.5}>
              <BidFigure value={priceOf(model)} pulse={model.pulse} helpers={helpers} className="ed-display" style={{ fontSize: 112, lineHeight: 0.8 }} />
            </Rise>
            <Rise delay={0.58}>
              <span className="ed-mono pb-[8px] text-[22px]" style={{ color: ACCENT }}>
                Pts
              </span>
            </Rise>
          </div>
          <LeaderName team={leader} helpers={helpers} className="font-bold" style={{ fontSize: 26, marginTop: 14, fontStretch: "88%", lineHeight: 1 }} />
        </div>
        <PulseRule pulse={model.pulse} colour={colour} motionOn={settings.motionOn} style={{ height: 8, background: "rgba(242,239,233,.14)" }} />
      </motion.div>
      {/* Ledger strip, above the ink panel */}
      {settings.bidFeed && model.feed.length > 1 && (
        <div className="absolute flex flex-col items-end gap-[3px]" style={{ right: 0, bottom: LT_H + 8, width: INK_W }}>
          {model.feed.slice(1, 4).map((b, i) => (
            <div key={b.key} className="ed-mono ed-num flex w-full items-center gap-3 px-3 py-[5px] text-[13px]" style={{ background: INK, color: `rgba(242,239,233,${1 - i * 0.25})` }}>
              <i className="inline-block h-[10px] w-[3px]" style={{ background: helpers.teamColour({ name: b.teamName, _id: b.teamId }) }} />
              <span className="min-w-0 flex-1 truncate">{b.teamName}</span>
              <span>{helpers.formatPts(b.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

const SOLD_PX = 262;

const StreamMoment = ({ model, helpers, settings }: ViewProps) => {
  const m = model.moment!;
  const { first, last } = splitName(m.player.name);
  if (m.kind === "unsold") {
    const size = fitSize(last, 900, 120, 44);
    return (
      <motion.div className="absolute bottom-0 left-0 flex items-stretch" style={{ height: LT_H }} variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
        <motion.div
          className="ed-paper relative overflow-hidden"
          style={{ width: Math.max(660, Math.ceil(size * textEm(last)) + 120), transformOrigin: "0% 50%" }}
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.5, ease: EASE } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN, delay: 0.1 } } }}
        >
          <div className="h-[6px]" style={{ background: INK }} />
          <div className="flex h-[calc(100%-6px)] flex-col px-[30px] pb-[22px] pt-[16px]">
            <div className="flex items-baseline justify-between text-[14px]">
              <Rise delay={0.2}>
                <Caption n="06" label="Unsold" nColour={INK} />
              </Rise>
              <Rise delay={0.25}>
                <span className="ed-mono" style={{ color: "var(--ed-mute)" }}>
                  Not sold this round
                </span>
              </Rise>
            </div>
            <div className="mt-auto">
              <div className="ed-sub" style={{ fontSize: 34, color: "var(--ed-mute)", minHeight: 34 }}>
                {first && <MaskText text={first} delay={0.25} />}
              </div>
              <div className="relative inline-block">
                <div className="ed-display whitespace-nowrap" style={{ fontSize: size, color: "rgba(13,13,13,.42)" }}>
                  <MaskText text={last} by="letter" delay={0.3} stagger={0.025} />
                </div>
                <DrawRule className="absolute -inset-x-3" delay={0.7} style={{ top: "44%", height: Math.max(6, size * 0.075), background: INK }} />
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }
  const team = helpers.teamColour(m.team);
  const record = m.record;
  return (
    <motion.div className="absolute bottom-0 left-0 flex items-stretch" style={{ height: LT_H }} variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
      {record && (
        <motion.div
          className="absolute left-0 flex items-center gap-3 px-4 py-2"
          style={{ bottom: LT_H + 8, background: INK, color: PAPER, transformOrigin: "0% 50%" }}
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.5, ease: EASE, delay: 0.5 } }, gone: { scaleX: 0, transition: { duration: 0.25 } } }}
        >
          <span className="inline-block h-3 w-3" style={{ background: ACCENT }} />
          <span className="ed-mono text-[15px]">New tournament record</span>
        </motion.div>
      )}
      {/* Orange block: SOLD */}
      <motion.div
        className="relative flex shrink-0 items-end overflow-hidden"
        style={{ width: (record ? 92 : 0) + Math.ceil(SOLD_PX * textEm("SOLD")) + 58, background: ACCENT, color: PAPER, transformOrigin: "0% 50%" }}
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.45, ease: EASE } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN, delay: 0.1 } } }}
      >
        {record && (
          <div className="flex h-full shrink-0 items-center justify-center" style={{ width: 92, background: INK, color: PAPER }}>
            <div className="ed-vertical ed-display whitespace-nowrap" style={{ fontSize: 62, lineHeight: 0.8 }}>
              <MaskText text="RECORD" by="letter" delay={0.4} stagger={0.04} />
            </div>
          </div>
        )}
        <div className="ed-display whitespace-nowrap px-[26px] pb-[14px]" style={{ fontSize: SOLD_PX, lineHeight: 0.76 }}>
          <MaskText text="SOLD" by="letter" delay={0.2} stagger={0.06} />
        </div>
      </motion.div>
      {/* Paper: who, to whom, for how much */}
      <motion.div
        className="ed-paper relative overflow-hidden"
        style={{ width: 900, transformOrigin: "0% 50%" }}
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.55, ease: EASE, delay: 0.15 } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN } } }}
      >
        <div className="h-[6px]" style={{ background: team }} />
        <div className="flex h-[calc(100%-6px)] flex-col px-[30px] pb-[18px] pt-[16px]">
          <div className="flex items-baseline justify-between text-[14px]">
            <Rise delay={0.4}>
              <Caption n="06" label="Sold to" />
            </Rise>
            <Rise delay={0.45}>
              <span className="ed-mono truncate">{m.player.name}</span>
            </Rise>
          </div>
          <Rise delay={0.5} block style={{ marginTop: 12 }}>
            <span className="flex items-center gap-3">
              <i className="inline-block h-[30px] w-[30px] shrink-0" style={{ background: team }} />
              <span className="truncate font-extrabold" style={{ fontSize: 46, fontStretch: "82%", letterSpacing: "-0.02em", lineHeight: 1 }}>
                {m.team?.name ?? "—"}
              </span>
            </span>
          </Rise>
          <div className="mt-auto flex items-end justify-between gap-4">
            <span className="ed-mono pb-2 text-[14px]" style={{ color: "var(--ed-mute)" }}>
              <Rise delay={0.55}>03 — For</Rise>
            </span>
            <div className="ed-display ed-num whitespace-nowrap" style={{ fontSize: 104, lineHeight: 0.8 }}>
              <Rise delay={0.6}>{helpers.formatPts(m.amount)}</Rise>
              <Rise delay={0.68}>
                <span className="ed-mono ml-2 text-[22px]" style={{ color: ACCENT }}>
                  Pts
                </span>
              </Rise>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

const StreamBetween = ({ model, settings }: ViewProps) => (
  <motion.div className="absolute bottom-0 left-0" variants={spreadV} initial={settings.motionOn ? "hidden" : false} animate="show" exit="gone">
    <motion.div
      className="ed-paper overflow-hidden"
      style={{ width: 760, transformOrigin: "0% 50%" }}
      variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.5, ease: EASE } }, gone: { scaleX: 0, transition: { duration: 0.3, ease: EASE_IN } } }}
    >
      <div className="h-[6px]" style={{ background: ACCENT }} />
      <div className="px-[28px] pb-[22px] pt-[16px]">
        <Rise delay={0.2} className="text-[14px]">
          <Caption n="00" label="Between lots" />
        </Rise>
        <div className="ed-display mt-3 whitespace-nowrap" style={{ fontSize: 76 }}>
          <MaskText text="NEXT UP" delay={0.25} stagger={0.08} />
          <Rise delay={0.4}>
            <span style={{ color: ACCENT }}>.</span>
          </Rise>
        </div>
        {model.notice && (
          <div className="ed-sub mt-2 truncate" style={{ fontSize: 26 }}>
            {model.notice}
          </div>
        )}
      </div>
    </motion.div>
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const canvasRef = useMomentConfetti(model.moment, helpers, settings, { x: 0.2, y: 0.82 }, true);
  const p = model.player;
  const m = model.moment;
  return (
    <div className={`${rootClass(settings)} fixed inset-0 overflow-hidden`}>
      <DuotoneDefs />
      <Stage>
        {/* Corner bug */}
        <div className="absolute flex items-stretch" style={{ left: M, top: 46 }}>
          <div className="w-[8px]" style={{ background: ACCENT }} />
          <div className="max-w-[640px] px-4 py-[10px]" style={{ background: INK, color: PAPER }}>
            <div className="ed-mono flex items-center gap-2 text-[11px]" style={{ color: "rgba(242,239,233,.6)" }}>
              <span className="ed-live inline-block h-2 w-2" style={{ background: ACCENT }} />
              Live auction{model.lot > 0 ? ` — Lot ${pad2(model.lot)}` : ""}
            </div>
            <div className="ed-display mt-1 truncate text-[24px]" style={{ lineHeight: 0.95, fontStretch: "80%" }}>
              {model.tournamentName}
            </div>
          </div>
        </div>
        {/* Top right: clock + audience */}
        {(model.countdown || model.viewerCount !== null) && (
          <div className="ed-paper absolute flex items-center gap-4 px-4 py-[10px]" style={{ right: M, top: 46 }}>
            {model.viewerCount !== null && (
              <span className="ed-mono ed-num text-[12px]" style={{ color: "var(--ed-mute)" }}>
                {model.viewerCount} watching
              </span>
            )}
            {model.countdown && (
              <span className="ed-display ed-num text-[34px]" style={{ lineHeight: 0.9, color: model.countdown.secondsLeft <= 5 ? ACCENT : INK }}>
                {clock(model.countdown.secondsLeft)}
              </span>
            )}
          </div>
        )}
        {/* Lower third */}
        <div className="absolute" style={{ left: M, right: M, bottom: 56, height: LT_H }}>
          <AnimatePresence mode="wait">
            {m ? (
              <StreamMoment key={`m${m.key}`} model={model} helpers={helpers} settings={settings} />
            ) : p ? (
              <StreamLot key={model.playerKey ?? "p"} model={model} helpers={helpers} settings={settings} />
            ) : (
              <StreamBetween key="between" model={model} helpers={helpers} settings={settings} />
            )}
          </AnimatePresence>
        </div>
      </Stage>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
