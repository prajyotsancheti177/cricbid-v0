import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, type Variants } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, initials, rgb } from "../../kit";

/* ── Tokens ───────────────────────────────────────────────────────────── */

export const GOLD = "#f5b301";
export const GOLD_HI = "#ffe08a";
export const NAVY = "#050d26";
export const FONTS = ["Anton", "Barlow+Condensed:wght@500;600;700;800"];
export const EASE = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;

/** A length in design units (1u = 1px on a 1080p frame). Optional floor in px. */
export const U = (n: number, min?: number) => (min ? `max(${min}px, calc(var(--u) * ${n}))` : `calc(var(--u) * ${n})`);

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((v) => Number(v.trim()));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/** Text colour that reads on a fill of `hex`. */
export const inkOn = (hex: string) => (lum(hex) > 0.6 ? "#06102b" : "#ffffff");
/** The team colour, lifted when it is too dark to read on navy. */
export const onNavy = (hex: string) => {
  if (lum(hex) >= 0.38) return hex;
  const [r, g, b] = rgb(hex).split(",").map((v) => Number(v.trim()));
  const mix = (c: number) => Math.round(c + (255 - c) * 0.5);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
};

/** Font size for a name that must fit `width` design units on at most two lines. */
export const nameSize = (name: string, base: number, width: number) => {
  const longest = Math.max(...(name || "?").split(/\s+/).map((w) => w.length), 1);
  return Math.min(base, width / (longest * 0.5));
};

/** Font size for a name that must fit `width` design units on ONE line. */
export const lineSize = (name: string, base: number, width: number) => Math.min(base, width / (Math.max((name || "?").length, 1) * 0.5));

export const pts = (h: StageHelpers, n: number) => h.formatPts(Math.round(n || 0));

export const wipe = (delay: number, from = "-104%"): Variants => ({
  hidden: { x: from },
  show: { x: "0%", transition: { duration: 0.62, delay, ease: EASE } },
  exit: { x: "104%", transition: { duration: 0.32, delay: delay * 0.25, ease: EASE_IN } },
});
export const rise = (delay: number): Variants => ({
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 0.55, delay, ease: EASE } },
  exit: { y: "-105%", transition: { duration: 0.25, ease: EASE_IN } },
});
export const fade = (delay: number): Variants => ({
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, delay } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
});

/* ── Decoration ───────────────────────────────────────────────────────── */

export const Chevrons = ({ n = 3, size, colour = GOLD, run = false, className = "" }: { n?: number; size: string; colour?: string; run?: boolean; className?: string }) => (
  <span className={`inline-flex items-center ${run ? "pt-chev-run" : ""} ${className}`} style={{ height: size, gap: `calc(${size} * -0.18)` }} aria-hidden>
    {Array.from({ length: n }, (_, i) => (
      <svg key={i} viewBox="0 0 20 32" style={{ height: size, width: `calc(${size} * 0.62)` }}>
        <path d="M0 0 H9 L20 16 L9 32 H0 L11 16 Z" fill={colour} />
      </svg>
    ))}
  </span>
);

export const Backdrop = ({ motionOn, glow }: { motionOn: boolean; glow?: string | null }) => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(70% 60% at 78% -8%, rgba(46,92,220,0.38), rgba(46,92,220,0) 62%)," +
          "radial-gradient(55% 55% at -5% 105%, rgba(245,179,1,0.12), rgba(245,179,1,0) 60%)," +
          "linear-gradient(160deg, #081639 0%, #050d26 52%, #020617 100%)",
      }}
    />
    {glow && (
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ background: `radial-gradient(45% 50% at 50% 60%, rgba(${rgb(glow)},0.13), rgba(${rgb(glow)},0) 70%)` }}
      />
    )}
    <div className="pt-pinstripe absolute inset-0" />
    {/* Giant chevron watermark */}
    <svg className="absolute" viewBox="0 0 200 200" style={{ right: "-4%", top: "6%", height: "92%", opacity: 0.045 }}>
      <path d="M20 0 H85 L165 100 L85 200 H20 L100 100 Z" fill={GOLD} />
    </svg>
    <svg className="absolute" viewBox="0 0 200 200" style={{ right: "14%", top: "6%", height: "92%", opacity: 0.025 }}>
      <path d="M20 0 H85 L165 100 L85 200 H20 L100 100 Z" fill="#7aa2ff" />
    </svg>
    {motionOn && (
      <div
        className="pt-beam absolute"
        style={{ top: "-20%", bottom: "-20%", left: 0, width: "18%", background: "linear-gradient(90deg, rgba(140,170,255,0), rgba(140,170,255,0.07), rgba(140,170,255,0))" }}
      />
    )}
    <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: "linear-gradient(0deg, rgba(2,6,23,0.7), rgba(2,6,23,0))" }} />
  </div>
);

/* ── Score bug / header chips ─────────────────────────────────────────── */

export const ScoreBug = ({ model, h = 56 }: { model: StageModel; h?: number }) => (
  <div className="flex min-w-0 items-stretch" style={{ height: U(h, 30), filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.45))" }}>
    <div className="pt-gold-metal pt-cr-s relative z-[3] flex shrink-0 items-center" style={{ gap: U(10, 5), paddingLeft: U(18, 8), paddingRight: U(30, 14), color: NAVY }}>
      <span className="pt-live-dot block rounded-full" style={{ width: U(11, 6), height: U(11, 6), background: "#d0142c" }} />
      <span className="pt-display" style={{ fontSize: U(h * 0.46, 13), lineHeight: 1 }}>Live</span>
    </div>
    <div className="pt-navy-slab pt-par-s relative z-[2] flex min-w-0 items-center" style={{ marginLeft: U(-14), paddingLeft: U(30, 14), paddingRight: U(30, 14) }}>
      <span className="pt-display truncate" style={{ fontSize: U(h * 0.42, 13), letterSpacing: "0.04em", lineHeight: 1.1 }}>{model.tournamentName}</span>
    </div>
    {model.lot > 0 && (
      <div className="pt-royal-slab pt-par-s relative z-[1] flex shrink-0 items-center" style={{ marginLeft: U(-14), paddingLeft: U(28, 13), paddingRight: U(28, 13), gap: U(8, 4) }}>
        <span className="pt-label" style={{ fontSize: U(h * 0.26, 10), color: GOLD_HI }}>Lot</span>
        <span className="pt-display pt-num" style={{ fontSize: U(h * 0.5, 15), lineHeight: 1 }}>{String(model.lot).padStart(2, "0")}</span>
      </div>
    )}
  </div>
);

export const Chip = ({ label, value, accent, children }: { label: string; value?: ReactNode; accent?: boolean; children?: ReactNode }) => (
  <div
    className={`${accent ? "pt-gold-metal" : "pt-navy-slab"} pt-par-s relative flex shrink-0 items-center overflow-hidden`}
    style={{ height: U(48, 28), gap: U(10, 5), paddingLeft: U(28, 13), paddingRight: U(28, 13), color: accent ? NAVY : "#fff" }}
  >
    <span className="pt-label" style={{ fontSize: U(14, 10), color: accent ? NAVY : "rgba(255,224,138,0.8)" }}>{label}</span>
    {value !== undefined && <span className="pt-display pt-num" style={{ fontSize: U(26, 14), lineHeight: 1 }}>{value}</span>}
    {children}
  </div>
);

export const Countdown = ({ cd }: { cd: { secondsLeft: number; total: number } }) => {
  const share = cd.total > 0 ? Math.max(0, Math.min(1, cd.secondsLeft / cd.total)) : 0;
  const hot = cd.secondsLeft <= 5;
  return (
    <div className="pt-navy-slab pt-par-s relative flex shrink-0 items-center overflow-hidden" style={{ height: U(48, 28), gap: U(10, 5), paddingLeft: U(28, 13), paddingRight: U(28, 13) }}>
      <span className="pt-label" style={{ fontSize: U(14, 10), color: "rgba(255,224,138,0.8)" }}>Clock</span>
      <span className="pt-display pt-num" style={{ fontSize: U(26, 14), lineHeight: 1, color: hot ? "#ff5a5f" : "#fff", minWidth: U(34, 18) }}>
        {String(Math.max(0, cd.secondsLeft)).padStart(2, "0")}
      </span>
      <span className="absolute bottom-0 left-0 right-0" style={{ height: U(4, 2), background: "rgba(255,255,255,0.08)" }} />
      <span
        className="absolute bottom-0 left-0 right-0 origin-left"
        style={{ height: U(4, 2), background: hot ? "#ff5a5f" : GOLD, transform: `scaleX(${share})`, transition: "transform 1s linear" }}
      />
    </div>
  );
};

export const HeaderChips = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => (
  <div className="flex flex-wrap items-center justify-end" style={{ gap: U(6, 4), filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.45))" }}>
    {model.category && model.category !== "All" && <Chip label="Category" value={model.category} />}
    {model.serial !== null && model.player && <Chip label="No." value={model.serial} />}
    {model.player && model.bidIncrement > 0 && <Chip label="Raise" value={`+${pts(helpers, model.bidIncrement)}`} />}
    {model.countdown && model.player && <Countdown cd={model.countdown} />}
    {model.viewerCount !== null && <Chip label="Watching" value={model.viewerCount} />}
  </div>
);

/* ── Player photo inside a slanted mask, with layered panels behind ───── */

export const Portrait = ({ player, helpers, big }: { player: Player; helpers: StageHelpers; big: number }) => {
  const src = helpers.photoUrl(player);
  if (src) return <PlayerPhoto player={player} src={src} masked={helpers.masked(player)} />;
  return (
    <div className="relative flex h-full w-full items-start justify-center overflow-hidden" style={{ background: "linear-gradient(170deg, #17337f 0%, #0a1a46 60%, #050d26 100%)" }}>
      <svg viewBox="0 0 100 80" className="absolute bottom-0 left-1/2 w-[92%] -translate-x-1/2" style={{ opacity: 0.16 }} aria-hidden>
        <circle cx="50" cy="22" r="17" fill="#9db4ff" />
        <path d="M4 80 C8 52 28 42 50 42 C72 42 92 52 96 80 Z" fill="#9db4ff" />
      </svg>
      <span className="pt-display relative" style={{ marginTop: "14%", fontSize: U(big, 40), color: GOLD, textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>{initials(player.name)}</span>
    </div>
  );
};

export const PhotoPanel = ({ model, helpers, accent }: { model: StageModel; helpers: StageHelpers; accent: string }) => {
  const p = model.player!;
  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Back: royal panel, then gold edge-light, then the photo, each wiping in */}
      <motion.div variants={wipe(0)} className="pt-royal-slab pt-photo-clip absolute inset-y-0 left-0" style={{ right: 0, opacity: 0.55 }} />
      <motion.div variants={wipe(0.07)} className="pt-gold-metal pt-photo-clip absolute inset-y-0 left-0" style={{ right: U(22) }} />
      <motion.div variants={wipe(0.14)} className="pt-photo-clip absolute inset-y-0 left-0 overflow-hidden" style={{ right: U(34), background: "#0a1a46" }}>
        <motion.div
          className="absolute inset-0"
          variants={{
            hidden: { x: "-14%", scale: 1.14 },
            show: { x: "0%", scale: 1.02, transition: { duration: 1.1, delay: 0.2, ease: EASE } },
            exit: { x: "6%", transition: { duration: 0.3 } },
          }}
        >
          <Portrait player={p} helpers={helpers} big={220} />
        </motion.div>
        {/* grade: navy floor + team tint */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(5,13,38,0.95) 0%, rgba(5,13,38,0.35) 28%, rgba(5,13,38,0) 48%)" }} />
        <div className="absolute inset-0" style={{ background: `linear-gradient(200deg, rgba(${rgb(accent)},0) 55%, rgba(${rgb(accent)},0.28) 100%)` }} />
        {/* serial, outlined, bottom-left */}
        {model.serial !== null && (
          <motion.div variants={fade(0.55)} className="pt-display pt-outline-num pt-num absolute" style={{ left: U(24), top: U(18), fontSize: U(96, 40), lineHeight: 1 }}>
            {String(model.serial).padStart(2, "0")}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

/* ── Name lockup + stat ribbon ────────────────────────────────────────── */

export const Tag = ({ children, gold }: { children: ReactNode; gold?: boolean }) => (
  <span
    className={`${gold ? "pt-gold-metal" : "pt-royal-slab"} pt-par-s pt-label inline-flex items-center whitespace-nowrap`}
    style={{ height: U(38, 22), paddingLeft: U(24, 11), paddingRight: U(24, 11), fontSize: U(18, 11), letterSpacing: "0.14em", color: gold ? NAVY : "#fff" }}
  >
    {children}
  </span>
);

export const NameLockup = ({ player, width, base, delay = 0.3 }: { player: Player; width: number; base: number; delay?: number }) => {
  const size = nameSize(player.name, base, width);
  return (
    <div className="min-w-0">
      <motion.div variants={fade(delay - 0.05)} className="flex flex-wrap items-center" style={{ gap: U(8, 5), marginBottom: U(14, 8) }}>
        <Chevrons n={3} size={U(30, 16)} />
        {player.playerCategory && <Tag gold>{player.playerCategory}</Tag>}
        {player.skill && <Tag>{player.skill}</Tag>}
        {player.age ? <Tag>{player.age} yrs</Tag> : null}
      </motion.div>
      <div className="overflow-hidden" style={{ paddingBottom: U(4) }}>
        <motion.h1 variants={rise(delay)} className="pt-display" style={{ fontSize: U(size, 30), overflowWrap: "anywhere", textShadow: "0 6px 26px rgba(0,0,0,0.45)" }}>
          {player.name}
        </motion.h1>
      </div>
      <motion.div
        className="pt-edge-solid origin-left"
        style={{ height: U(5, 3), marginTop: U(12, 6), width: "62%" }}
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.7, delay: delay + 0.15, ease: EASE } }, exit: { scaleX: 0, transition: { duration: 0.2 } } }}
      />
    </div>
  );
};

export const statCells = (model: StageModel, helpers: StageHelpers): { label: string; value: string }[] => {
  const p = model.player;
  const cells: { label: string; value: string }[] = [{ label: "Base", value: pts(helpers, model.openingBid) }];
  const c = model.cricHeroes;
  if (c) {
    if (c.matches !== null) cells.push({ label: "Matches", value: String(c.matches) });
    if (c.runs !== null) cells.push({ label: "Runs", value: helpers.formatPts(c.runs) });
    if (c.wickets !== null) cells.push({ label: "Wkts", value: String(c.wickets) });
    if (c.strikeRate !== null) cells.push({ label: "S/R", value: c.strikeRate.toFixed(1) });
    if (cells.length < 5 && c.highestScore) cells.push({ label: "Best", value: c.highestScore });
    if (cells.length < 5 && c.economy !== null) cells.push({ label: "Econ", value: c.economy.toFixed(1) });
  } else if (p) {
    if (p.skill) cells.push({ label: "Role", value: p.skill });
    if (p.playerCategory) cells.push({ label: "Category", value: p.playerCategory });
    if (p.age) cells.push({ label: "Age", value: String(p.age) });
  }
  return cells.slice(0, 5);
};

export const StatRibbon = ({ model, helpers, delay = 0.5, h = 86 }: { model: StageModel; helpers: StageHelpers; delay?: number; h?: number }) => {
  const cells = statCells(model, helpers);
  return (
    <div className="overflow-hidden" style={{ filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.4))" }}>
      <motion.div variants={wipe(delay)} className="pt-navy-slab pt-cr-m relative flex items-stretch" style={{ height: U(h, 50) }}>
        <span className="pt-edge absolute inset-x-0 top-0" style={{ height: U(2, 1) }} />
        {cells.map((c, i) => (
          <div key={c.label} className="relative flex min-w-0 flex-1 flex-col justify-center" style={{ paddingLeft: U(i === 0 ? 26 : 22, 9), paddingRight: U(10, 4) }}>
            {i > 0 && <span className="absolute left-0" style={{ top: "22%", bottom: "22%", width: U(3, 2), background: GOLD, transform: "skewX(-18deg)", opacity: 0.8 }} />}
            <span className="pt-label truncate" style={{ fontSize: U(15, 9), color: "rgba(255,224,138,0.75)" }}>{c.label}</span>
            <span className="pt-display pt-num truncate" style={{ fontSize: U(h * 0.42, 16), lineHeight: 1.05, color: i === 0 ? GOLD_HI : "#fff" }}>{c.value}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};

/* ── Price slab + leader slab (the hero) ──────────────────────────────── */

export const PriceSlab = ({
  model,
  helpers,
  settings,
  priceSize = 190,
  leaderH = 84,
  delay = 0.6,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  priceSize?: number;
  leaderH?: number;
  delay?: number;
}) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  const controls = useAnimationControls();
  const pulse = model.pulse;
  useEffect(() => {
    if (!pulse || !settings.motionOn) return;
    controls.start({
      scale: pulse.direction === "up" ? [1, 1.05, 1] : [1, 0.97, 1],
      transition: { duration: 0.34, times: [0, 0.3, 1], ease: "easeOut" },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const bidding = model.currentBid > 0;
  return (
    <div style={{ filter: "drop-shadow(0 14px 30px rgba(0,0,0,0.5))" }}>
      <div className="overflow-hidden">
        <motion.div variants={wipe(delay)}>
          <motion.div animate={controls} className="pt-navy-slab pt-cr-l relative origin-left overflow-hidden" style={{ paddingLeft: U(40, 16), paddingRight: U(80, 30), paddingTop: U(18, 8), paddingBottom: U(14, 6) }}>
            <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: U(4, 2) }} />
            {/* leader colour spine */}
            <span className="absolute inset-y-0 left-0 transition-colors duration-300" style={{ width: U(12, 5), background: leader ? colour : GOLD }} />
            {/* each bid: a team-colour flash and a light sweep */}
            {pulse && settings.motionOn && (
              <>
                <motion.span
                  key={`f${pulse.key}`}
                  className="pointer-events-none absolute inset-0"
                  style={{ background: pulse.direction === "up" ? `linear-gradient(90deg, rgba(${rgb(colour)},0.55), rgba(${rgb(colour)},0) 70%)` : "rgba(100,116,139,0.35)" }}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
                <span key={`s${pulse.key}`} className={`pt-sweep pt-sweep-once ${pulse.direction === "down" ? "pt-sweep-dim" : ""}`} />
              </>
            )}
            <span className="pointer-events-none absolute top-1/2 -translate-y-1/2" style={{ right: U(70, 26), opacity: 0.09 }} aria-hidden>
              <Chevrons n={3} size={U(priceSize * 1.05, 60)} colour="#8fb0ff" />
            </span>
            <div className="relative flex items-center justify-between" style={{ gap: U(12, 6) }}>
              <span className="pt-label" style={{ fontSize: U(20, 11), color: bidding ? GOLD_HI : "rgba(255,255,255,0.65)" }}>
                {bidding ? "Current bid" : "Opening at · Base price"}
              </span>
              {bidding && model.bidIncrement > 0 && (
                <span className="pt-label whitespace-nowrap" style={{ fontSize: U(16, 10), color: "rgba(255,255,255,0.55)", letterSpacing: "0.12em" }}>
                  Next {pts(helpers, model.currentBid + model.bidIncrement)}
                </span>
              )}
            </div>
            <div className="relative flex items-baseline" style={{ gap: U(16, 6) }}>
              <RollingNumber
                value={priceOf(model)}
                motionOn={settings.motionOn}
                className="pt-display pt-num inline-block"
                style={{ fontSize: U(priceSize, 60), lineHeight: 1, color: "#fff", textShadow: "0 4px 24px rgba(0,0,0,0.35)", margin: "-0.04em 0 -0.06em", ["--number-flow-mask-height" as string]: "0.12em" } as CSSProperties}
              />
              <span className="pt-display" style={{ fontSize: U(priceSize * 0.3, 20), color: GOLD }}>Pts</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
      <LeaderSlab model={model} helpers={helpers} h={leaderH} delay={delay + 0.12} />
    </div>
  );
};

export const LeaderSlab = ({ model, helpers, h = 84, delay = 0.7 }: { model: StageModel; helpers: StageHelpers; h?: number; delay?: number }) => {
  const leader = model.leadingTeam;
  const colour = helpers.teamColour(leader);
  return (
    <div className="overflow-hidden" style={{ marginTop: U(6, 3), marginRight: U(60, 20) }}>
      <motion.div variants={wipe(delay)} className="relative" style={{ height: U(h, 46) }}>
        <AnimatePresence initial={false}>
          {leader ? (
            <motion.div
              key={String(leader._id)}
              className="pt-cr-m absolute inset-0 flex items-center overflow-hidden"
              style={{ background: `linear-gradient(90deg, ${colour} 0%, ${colour} 55%, rgba(${rgb(colour)},0.72) 100%)`, color: inkOn(colour), paddingLeft: U(14, 6), paddingRight: U(50, 20), gap: U(16, 8) }}
              initial={{ x: "-102%" }}
              animate={{ x: "0%", transition: { duration: 0.42, ease: EASE } }}
              exit={{ x: "102%", transition: { duration: 0.3, ease: EASE_IN } }}
            >
              <span className="pt-gold-metal absolute inset-y-0 left-0" style={{ width: U(6, 3) }} />
              <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: U(h * 0.72, 34), height: U(h * 0.72, 34), boxShadow: "0 0 0 3px rgba(255,255,255,0.35)" }}>
                <img src={helpers.teamLogo(leader)} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="pt-label" style={{ fontSize: U(14, 9), opacity: 0.8 }}>Leading bid</span>
                <span className="pt-display truncate" style={{ fontSize: U(h * 0.46, 20), lineHeight: 1.05 }}>{leader.name}</span>
              </span>
            </motion.div>
          ) : (
            <motion.div
              key="none"
              className="pt-cr-m absolute inset-0 flex items-center"
              style={{ background: "linear-gradient(90deg, rgba(19,48,127,0.55), rgba(19,48,127,0.15))", paddingLeft: U(22, 10), gap: U(16, 8) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              <Chevrons n={4} size={U(h * 0.36, 16)} run />
              <span className="pt-display" style={{ fontSize: U(h * 0.36, 17), color: "rgba(255,255,255,0.8)", letterSpacing: "0.06em" }}>Awaiting first bid</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

/* ── Bid ladder ───────────────────────────────────────────────────────── */

export const Ladder = ({ model, helpers, max = 4, rowH = 44 }: { model: StageModel; helpers: StageHelpers; max?: number; rowH?: number }) => {
  const rows = model.feed.slice(0, max);
  return (
    <div className="min-w-0">
      <div className="flex items-center" style={{ gap: U(10, 6), marginBottom: U(10, 6) }}>
        <span className="pt-label" style={{ fontSize: U(16, 10), color: GOLD_HI }}>Bid ladder</span>
        <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, rgba(245,179,1,0.5), rgba(245,179,1,0))" }} />
        <span className="pt-label pt-num" style={{ fontSize: U(14, 9), color: "rgba(255,255,255,0.5)" }}>{model.feed.length} bids</span>
      </div>
      <ul className="flex flex-col" style={{ gap: U(5, 3) }}>
        <AnimatePresence initial={false}>
          {rows.map((b, i) => {
            const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
            return (
              <motion.li
                key={b.key}
                layout
                initial={{ x: "-40%", opacity: 0 }}
                animate={{ x: "0%", opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.16) }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE }}
                className={`${i === 0 ? "pt-navy-slab" : ""} pt-cr-s relative flex items-center`}
                style={{ height: U(rowH, 26), gap: U(12, 6), paddingLeft: U(14, 7), paddingRight: U(26, 12), background: i === 0 ? undefined : "rgba(255,255,255,0.04)" }}
              >
                {i === 0 && <span className="pt-gold-metal absolute inset-y-0 left-0" style={{ width: U(4, 2) }} />}
                <span className="shrink-0" style={{ width: U(16, 8), height: U(rowH * 0.5, 13), background: c, transform: "skewX(-18deg)" }} />
                <span className="pt-data min-w-0 flex-1 truncate font-bold uppercase" style={{ fontSize: U(rowH * 0.46, 12), letterSpacing: "0.04em" }}>{b.teamName}</span>
                <span className="pt-display pt-num" style={{ fontSize: U(rowH * 0.56, 14), color: i === 0 ? GOLD_HI : "#fff" }}>{pts(helpers, b.amount)}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {rows.length === 0 && (
          <li className="pt-label" style={{ fontSize: U(15, 10), color: "rgba(255,255,255,0.4)", letterSpacing: "0.12em", height: U(rowH, 26), display: "flex", alignItems: "center" }}>
            No bids on this lot yet
          </li>
        )}
      </ul>
    </div>
  );
};

/* ── Purse board (team tiles) ─────────────────────────────────────────── */

export const statusText = (helpers: StageHelpers, team: Team) => {
  const st = helpers.teamStatus(team);
  if (st.leading) return { text: "Leading", warn: false, lead: true };
  if (st.squadFull) return { text: "Squad full", warn: true, lead: false };
  if (st.overPurse) return { text: "Over purse", warn: true, lead: false };
  if (st.overMaxBid) return { text: "Over max bid", warn: true, lead: false };
  return { text: `Bid ${pts(helpers, st.nextBid)}`, warn: false, lead: false };
};

export const TeamRow = ({
  team,
  helpers,
  isHost,
  onBid,
  showStatus,
  dense,
}: {
  team: Team;
  helpers: StageHelpers;
  isHost: boolean;
  onBid: (id: string) => void;
  showStatus: boolean;
  dense?: boolean;
}) => {
  const st = helpers.teamStatus(team);
  const colour = helpers.teamColour(team);
  const status = statusText(helpers, team);
  const Tag = isHost ? "button" : "div";
  const muted = status.warn;
  return (
    <Tag
      type={isHost ? "button" : undefined}
      onClick={isHost ? () => onBid(String(team._id)) : undefined}
      className={`pt-cr-m relative flex w-full min-w-0 items-center overflow-hidden text-left ${isHost ? "pt-team-btn" : ""}`}
      style={{
        minHeight: U(dense ? 64 : 76, 52),
        height: "100%",
        gap: U(14, 8),
        paddingLeft: U(20, 10),
        paddingRight: U(38, 18),
        background: st.leading
          ? `linear-gradient(90deg, rgba(${rgb(colour)},0.62) 0%, rgba(${rgb(colour)},0.22) 70%, rgba(10,26,70,0.9) 100%)`
          : "linear-gradient(90deg, rgba(16,38,96,0.92) 0%, rgba(10,26,70,0.82) 100%)",
        opacity: isHost && muted ? 0.62 : 1,
        color: "#fff",
      }}
      aria-label={isHost ? `${team.name}: ${status.text}` : undefined}
    >
      {st.leading && <span className="pt-edge-solid absolute inset-x-0 top-0" style={{ height: U(3, 2) }} />}
      {st.leading && <span className="pt-edge-solid absolute inset-x-0 bottom-0" style={{ height: U(3, 2) }} />}
      <span className="absolute inset-y-0 left-0" style={{ width: U(8, 4), background: colour }} />
      <span className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: U(dense ? 46 : 54, 32), height: U(dense ? 46 : 54, 32), boxShadow: `0 0 0 ${st.leading ? 3 : 2}px ${st.leading ? GOLD : "rgba(255,255,255,0.18)"}` }}>
        <img src={helpers.teamLogo(team)} alt="" className="h-full w-full object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: U(6, 3) }}>
        <span className="pt-data truncate font-bold uppercase" style={{ fontSize: U(dense ? 21 : 24, 13), letterSpacing: "0.03em", lineHeight: 1.05 }}>{team.name}</span>
        <span className="relative block overflow-hidden" style={{ height: U(6, 3), background: "rgba(255,255,255,0.1)", transform: "skewX(-20deg)" }}>
          <span className="pt-gold-flat absolute inset-0 origin-left" style={{ transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})`, transition: "transform 600ms cubic-bezier(0.16,1,0.3,1)" }} />
        </span>
        <span className="pt-label truncate" style={{ fontSize: U(13, 9), letterSpacing: "0.12em", color: "rgba(255,255,255,0.6)" }}>
          {st.slotsLeft} {st.slotsLeft === 1 ? "slot" : "slots"} left
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end" style={{ gap: U(4, 2) }}>
        <span className="flex items-baseline" style={{ gap: U(5, 3) }}>
          <span className="pt-display pt-num" style={{ fontSize: U(dense ? 28 : 32, 16), lineHeight: 1 }}>{pts(helpers, team.remainingBudget ?? 0)}</span>
          <span className="pt-label" style={{ fontSize: U(12, 8), color: GOLD_HI, letterSpacing: "0.1em" }}>Pts</span>
        </span>
        {showStatus ? (
          <span
            className="pt-label whitespace-nowrap"
            style={{
              fontSize: U(13, 10),
              letterSpacing: "0.1em",
              padding: `${U(3, 2)} ${U(10, 6)}`,
              background: status.lead ? GOLD : status.warn ? "rgba(239,68,68,0.18)" : "rgba(245,179,1,0.14)",
              color: status.lead ? NAVY : status.warn ? "#fca5a5" : GOLD_HI,
              transform: "skewX(-14deg)",
            }}
          >
            {status.text}
          </span>
        ) : st.leading ? (
          <span className="pt-label whitespace-nowrap" style={{ fontSize: U(13, 10), letterSpacing: "0.12em", padding: `${U(3, 2)} ${U(10, 6)}`, background: GOLD, color: NAVY, transform: "skewX(-14deg)" }}>
            Leading
          </span>
        ) : null}
      </span>
    </Tag>
  );
};

export const PurseBoard = ({
  model,
  helpers,
  isHost,
  onBid,
  fill = true,
}: {
  model: StageModel;
  helpers: StageHelpers;
  isHost: boolean;
  onBid: (id: string) => void;
  fill?: boolean;
}) => (
  <div className="flex min-h-0 flex-col" style={{ gap: U(10, 6), height: fill ? "100%" : undefined }}>
    <div className="flex items-center" style={{ gap: U(10, 6) }}>
      <Chevrons n={2} size={U(22, 13)} />
      <span className="pt-display" style={{ fontSize: U(26, 16), letterSpacing: "0.06em" }}>{isHost ? "Place a bid" : "Purse board"}</span>
      <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, rgba(245,179,1,0.5), rgba(245,179,1,0))" }} />
      <span className="pt-label" style={{ fontSize: U(13, 9), color: "rgba(255,255,255,0.5)" }}>Pts left</span>
    </div>
    <div className="grid min-h-0 flex-1" style={{ gap: U(7, 5), gridAutoRows: fill ? "minmax(0, 1fr)" : "auto" }}>
      {model.teams.map((t) => (
        <TeamRow key={String(t._id)} team={t} helpers={helpers} isHost={isHost} onBid={onBid} showStatus={isHost && !!model.player} dense={model.teams.length > 8} />
      ))}
    </div>
  </div>
);

/* ── Between lots ─────────────────────────────────────────────────────── */

export const BetweenCard = ({ model, motionOn }: { model: StageModel; motionOn: boolean }) => (
  <motion.div initial="hidden" animate="show" exit="exit" className="relative flex h-full w-full flex-col justify-center overflow-hidden" style={{ minHeight: U(520, 280) }}>
    {motionOn && <div className="pt-sunburst pointer-events-none absolute left-1/2 top-1/2" style={{ width: U(1500), height: U(1500), marginLeft: U(-750), marginTop: U(-750), opacity: 0.5 }} />}
    <div className="relative" style={{ paddingLeft: U(20, 4) }}>
      <motion.div variants={fade(0.05)} className="flex items-center" style={{ gap: U(14, 8), marginBottom: U(18, 10) }}>
        <Chevrons n={4} size={U(40, 20)} run />
        <span className="pt-label" style={{ fontSize: U(22, 12), color: GOLD_HI }}>{model.lot > 0 ? `Lot ${String(model.lot).padStart(2, "0")} complete` : "Auction floor"}</span>
      </motion.div>
      <div className="overflow-hidden">
        <motion.div variants={wipe(0.1)} className="pt-gold-metal pt-cr-l inline-block" style={{ paddingLeft: U(40, 16), paddingRight: U(110, 40), paddingTop: U(14, 6), paddingBottom: U(10, 4) }}>
          <span className="pt-display block" style={{ fontSize: U(190, 64), color: NAVY, lineHeight: 0.95 }}>Next player</span>
        </motion.div>
      </div>
      <div className="overflow-hidden" style={{ marginTop: U(-4) }}>
        <motion.div variants={wipe(0.22)} className="pt-navy-slab pt-cr-m inline-flex items-center" style={{ paddingLeft: U(40, 16), paddingRight: U(70, 28), height: U(84, 44), gap: U(18, 8) }}>
          <span className="pt-display truncate" style={{ fontSize: U(44, 20), letterSpacing: "0.04em" }}>{model.tournamentName}</span>
        </motion.div>
      </div>
      <motion.div variants={fade(0.45)} className="pt-label" style={{ marginTop: U(26, 14), fontSize: U(24, 13), color: model.notice ? "#fff" : "rgba(255,255,255,0.6)", letterSpacing: "0.14em", maxWidth: U(1000) }}>
        {model.notice ?? "Coming up on the block"}
      </motion.div>
    </div>
  </motion.div>
);

/* ── Fixed 1920×1080 stage, scaled to fit the window ──────────────────── */

const fit = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));

export const useStageScale = () => {
  const [s, setS] = useState(fit);
  useEffect(() => {
    const on = () => setS(fit());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
};

export const FixedStage = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) => {
  const s = useStageScale();
  return (
    <div className="fixed inset-0 overflow-hidden">
      <div
        className={`th-primetime pt-fixed absolute left-1/2 top-1/2 overflow-hidden ${className}`}
        style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})`, ...style }}
      >
        {children}
      </div>
    </div>
  );
};
