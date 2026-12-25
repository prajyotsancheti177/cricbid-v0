import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, type Variants } from "framer-motion";
import type { Team } from "@/types/auction";
import type { Moment, OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, RollingNumber, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { ActionLines, Burst, Cloud, Rays, Speech, Stage1080, inkOn, isLight, nameScale, sfxWord, shoutLine, u } from "./parts";
import "./comic.css";

/**
 * COMIC — the auction as a pop-art comic book issue. Newsprint page, ink-bordered
 * panels with gutters, Ben-Day halftone, flat primaries with team colours as panel
 * fills, caption boxes, speech balloons and SFX bursts. Panels pop in one by one when
 * a player is revealed; every bid lands as a "POW!" in the leader's colour; SOLD is a
 * KA-BOOM splash page; a record sale is a full-page RECORD-SMASHING spread.
 */

const FONTS = ["Bangers", "Comic+Neue:ital,wght@0,400;0,700;1,700"];
const INK = "#111111";
const YELLOW = "#fde047";
const RED = "#ef3b2d";
const CYAN = "#22d3ee";

type Ctx = { model: StageModel; helpers: StageHelpers; settings: StageSettings };
type SoldMoment = Extract<Moment, { kind: "sold" }>;

const spring = { type: "spring" as const, stiffness: 420, damping: 15 };

const pageVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.04 } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.22 } },
};
const panelPop: Variants = {
  hidden: { opacity: 0, scale: 0.55, rotate: -4 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 430, damping: 13 } },
};

/* ── Small pieces ─────────────────────────────────────────────────────── */

const PhotoFrame = ({ ctx, className = "", tilt = -2.5, initials = "text-8xl" }: { ctx: Ctx; className?: string; tilt?: number; initials?: string }) => {
  const p = ctx.model.player;
  if (!p) return null;
  return (
    <div className={`cm-photo ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="cm-dots absolute inset-0" />
      <PlayerPhoto player={p} src={ctx.helpers.photoUrl(p)} masked={ctx.helpers.masked(p)} initialsClassName={`cm-sfx opacity-70 ${initials}`} />
    </div>
  );
};

const Countdown = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const cd = ctx.model.countdown;
  if (!cd) return null;
  const hot = cd.secondsLeft <= 5;
  return (
    <Burst
      fill={hot ? RED : "#ffffff"}
      spikes={12}
      seed={31}
      inner={0.78}
      className={big ? "h-[104px] w-[104px] shrink-0" : "h-[68px] w-[68px] shrink-0"}
      style={{ transform: "rotate(-6deg)" }}
    >
      <span className={`cm-sfx leading-none ${hot ? "cm-stroke-sm text-white" : ""} ${big ? "text-[44px]" : "text-[28px]"}`}>{cd.secondsLeft}</span>
      <span className={`cm-cap uppercase leading-none ${big ? "text-[13px]" : "text-[9px]"}`} style={{ color: hot ? "#fff" : INK }}>
        sec
      </span>
    </Burst>
  );
};

/** The SFX that lands on every bid (keyed on pulse.key so each one replays). */
const SfxHit = ({ ctx, className, fontSize }: { ctx: Ctx; className: string; fontSize: string }) => {
  const { model, helpers, settings } = ctx;
  const pulse = model.pulse;
  if (!pulse || !settings.motionOn) return null;
  const up = pulse.direction === "up";
  const c = up ? helpers.teamColour(model.leadingTeam) : "#9ca3af";
  const txt = up ? (isLight(c) ? RED : YELLOW) : "#ffffff";
  return (
    <motion.div
      key={pulse.key}
      className={`pointer-events-none absolute z-20 ${className}`}
      initial={{ scale: 0.2, rotate: -28, opacity: 0 }}
      animate={{ scale: [0.2, 1.22, 1, 0.96], rotate: [-28, -8, -11, -11], opacity: [0, 1, 1, 0] }}
      transition={{ duration: 0.95, times: [0, 0.24, 0.38, 1], ease: "easeOut" }}
    >
      <Burst fill={c} spikes={13} seed={pulse.key + 3} inner={0.62} jitter={0.2} shadow={INK} className="h-full w-full">
        <span className="cm-sfx cm-stroke leading-none" style={{ color: txt, fontSize }}>
          {sfxWord(pulse.key, up)}
        </span>
      </Burst>
    </motion.div>
  );
};

/* ── Masthead ─────────────────────────────────────────────────────────── */

const Masthead = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const { model } = ctx;
  const chip = big ? "text-[22px]" : "text-[11px] sm:text-sm";
  return (
    <header className={`flex min-w-0 flex-wrap items-center ${big ? "h-full gap-5" : "gap-2 sm:gap-3"}`}>
      <div className={`cm-panel flex min-w-0 max-w-full items-center gap-3 ${big ? "h-full px-6" : "px-3 py-1 sm:px-4"}`} style={{ background: RED }}>
        <div className="cm-dots-light cm-fade-br absolute inset-0" />
        <span
          className={`cm-sfx cm-stroke-sm relative truncate leading-none ${big ? "text-[58px]" : "text-[26px] sm:text-[clamp(1.6rem,2.4vw,2.8rem)]"}`}
          style={{ color: YELLOW }}
        >
          {model.tournamentName}
        </span>
      </div>
      <span className={`cm-caption ${chip}`} style={{ transform: "rotate(-2deg)" }}>
        Live auction!
      </span>
      <div className="flex-1" />
      {model.lot > 0 && (
        <span className={`cm-caption ${chip}`} style={{ background: CYAN }}>
          Lot {model.lot}
        </span>
      )}
      {model.category && model.category !== "All" && (
        <span className={`cm-caption ${chip}`} style={{ background: "#fff" }}>
          {model.category}
        </span>
      )}
      {model.viewerCount !== null && (
        <span className={`cm-caption ${chip}`} style={{ background: "#fff" }}>
          {model.viewerCount} watching
        </span>
      )}
    </header>
  );
};

/* ── Hero (the player) ────────────────────────────────────────────────── */

const HeroPanel = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player;
  if (!p) return null;
  const k = nameScale(p.name, 9);
  const ch = model.cricHeroes;
  const tags = [p.playerCategory ? `Cat. ${p.playerCategory}` : null, p.skill || null, p.age ? `Age ${p.age}` : null].filter(Boolean) as string[];
  const stats = ch
    ? ([
        ["Matches", ch.matches],
        ["Runs", ch.runs],
        ["Wkts", ch.wickets],
      ] as const)
    : null;
  return (
    <motion.section variants={panelPop} className="cm-panel h-full" style={{ background: RED }}>
      <Rays a={RED} b="#f6612e" cx={big ? "24%" : "30%"} cy="50%" spin={settings.motionOn} />
      <div className="cm-dots-big cm-fade-br absolute inset-0" />
      <div
        className={
          big
            ? "relative grid h-full grid-cols-[430px_minmax(0,1fr)] gap-10 p-8"
            : "relative grid h-full gap-5 p-4 sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)] sm:gap-6 sm:p-6"
        }
      >
        <div className="relative min-h-0">
          <PhotoFrame
            ctx={ctx}
            className={big ? "h-full" : "mx-auto aspect-[4/5] w-full max-w-[240px] sm:aspect-auto sm:h-full sm:max-w-none"}
            initials={big ? "text-[160px]" : "text-[clamp(4rem,9vw,9rem)]"}
          />
          {model.serial !== null && (
            <Burst
              fill={YELLOW}
              spikes={11}
              seed={model.serial}
              inner={0.72}
              shadow={INK}
              className={`absolute ${big ? "-left-6 -top-6 h-[110px] w-[110px]" : "-left-3 -top-3 h-[64px] w-[64px] sm:h-[78px] sm:w-[78px]"}`}
              style={{ transform: "rotate(-10deg)" }}
            >
              <span className={`cm-sfx leading-none ${big ? "text-[40px]" : "text-[22px] sm:text-[26px]"}`}>#{model.serial}</span>
            </Burst>
          )}
        </div>
        <div className={`flex min-w-0 flex-col justify-center ${big ? "gap-6" : "gap-3 sm:gap-4"}`}>
          <span className={`cm-caption self-start ${big ? "text-[24px]" : "text-[12px] sm:text-[clamp(0.75rem,1vw,1.1rem)]"}`} style={{ transform: "rotate(-1.5deg)" }}>
            Meanwhile, at the auction...
          </span>
          <h1
            className="cm-sfx cm-stroke cm-name text-white"
            style={{
              fontSize: big ? `${108 * k}px` : `calc(clamp(2.5rem, min(4.6vw, 8.5vh), 7rem) * ${k})`,
              lineHeight: 0.92,
            }}
          >
            {p.name}
          </h1>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((t, i) => (
                <span
                  key={t}
                  className={`cm-panel-sm cm-cap uppercase ${big ? "px-3 py-1 text-[22px]" : "px-2 py-0.5 text-[11px] sm:text-[clamp(0.7rem,0.95vw,1rem)]"}`}
                  style={{ background: i === 0 ? CYAN : "#fff" }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <div className={`cm-cap text-white ${big ? "text-[26px]" : "text-sm sm:text-[clamp(0.85rem,1.1vw,1.25rem)]"}`} style={{ textShadow: `2px 2px 0 ${INK}` }}>
            Base price <span className="cm-sfx tracking-wide" style={{ color: YELLOW }}>{helpers.formatPts(model.openingBid)} Pts</span>
          </div>
          {stats && (
            <div className="flex flex-wrap gap-2">
              {stats.map(([label, v]) => (
                <div key={label} className={`cm-panel-sm bg-white text-center ${big ? "min-w-[120px] px-3 py-1" : "min-w-[64px] px-2 py-0.5"}`}>
                  <div className={`cm-sfx leading-none ${big ? "text-[40px]" : "text-[22px]"}`}>{v ?? "–"}</div>
                  <div className={`cm-cap uppercase ${big ? "text-[14px]" : "text-[9px]"}`}>{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
};

/* ── Price (the jagged balloon) ───────────────────────────────────────── */

const PricePanel = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const { model, helpers, settings } = ctx;
  const leader = model.leadingTeam;
  const c = leader ? helpers.teamColour(leader) : CYAN;
  const bidding = model.currentBid > 0;
  const controls = useAnimationControls();
  useEffect(() => {
    if (!model.pulse || !settings.motionOn) return;
    void controls.start({ scale: [1.16, 0.95, 1], rotate: [-3, 1.2, 0], transition: { duration: 0.36, ease: "easeOut" } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const price = bidding ? model.currentBid : model.openingBid;
  return (
    <motion.section variants={panelPop} className="cm-panel h-full" style={{ background: YELLOW }}>
      <div className="cm-dots cm-fade-tl absolute inset-0" />
      <ActionLines colour="rgba(17,17,17,0.07)" count={46} seed={12} inner={[34, 44]} />
      <div className={`relative flex h-full flex-col ${big ? "p-6" : "p-3 sm:p-4"}`}>
        <div className="flex items-start justify-between gap-3">
          <span className={`cm-caption ${big ? "text-[24px]" : "text-[12px] sm:text-sm"}`} style={{ background: "#fff" }}>
            {bidding ? "Current bid!" : "Opening at..."}
          </span>
        </div>
        <div className={`absolute z-10 ${big ? "right-5 top-5" : "right-3 top-3"}`}>
          <Countdown ctx={ctx} big={big} />
        </div>
        <div className={`relative flex flex-1 items-center justify-center ${big ? "min-h-0 py-2" : "min-h-[170px] py-2 lg:min-h-0"}`}>
          <motion.div animate={controls} className={`relative w-full ${big ? "h-full" : "h-[160px] max-w-[620px] lg:h-full lg:max-h-[340px] lg:max-w-[780px]"}`}>
            <Burst fill={c} spikes={22} seed={9} inner={0.8} jitter={0.1} className="absolute inset-0" style={{ transform: "translate(10px, 8px) rotate(2deg) scale(1.03)" }} />
            <Burst fill="#ffffff" spikes={22} seed={4} inner={0.8} jitter={0.1} className="absolute inset-0">
              <div className="flex items-baseline gap-2">
                <RollingNumber
                  value={price}
                  motionOn={settings.motionOn}
                  className="cm-sfx leading-none"
                  style={{ fontSize: big ? 136 : "clamp(3.2rem, min(6vw, 10vh), 8.5rem)", color: INK }}
                />
                <span className={`cm-sfx leading-none ${big ? "text-[42px]" : "text-[clamp(1.1rem,1.8vw,2.4rem)]"}`} style={{ color: RED }}>
                  Pts
                </span>
              </div>
            </Burst>
          </motion.div>
          <SfxHit
            ctx={ctx}
            className={big ? "-left-2 -top-4 h-[150px] w-[250px]" : "left-0 top-0 h-[90px] w-[150px] sm:h-[110px] sm:w-[180px]"}
            fontSize={big ? "64px" : "clamp(1.8rem, 2.6vw, 3rem)"}
          />
        </div>
        <div className={`cm-cap flex items-center justify-between gap-3 uppercase ${big ? "text-[22px]" : "text-[11px] sm:text-[clamp(0.7rem,0.95vw,1rem)]"}`}>
          <span className="truncate">{bidding ? "Highest bid so far" : "No bids yet — base price"}</span>
          <span className="shrink-0">Next raise +{helpers.formatPts(model.bidIncrement)}</span>
        </div>
      </div>
    </motion.section>
  );
};

/* ── Leader (team colour panel, shouting its bid) ─────────────────────── */

const LeaderPanel = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const { model, helpers } = ctx;
  const leader = model.leadingTeam;
  const c = leader ? helpers.teamColour(leader) : CYAN;
  const light = isLight(c);
  return (
    <motion.section variants={panelPop} className="cm-panel h-full" style={{ background: c }}>
      <div className={`${light ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
      <ActionLines colour={light ? "rgba(17,17,17,0.12)" : "rgba(255,255,255,0.2)"} count={40} seed={21} inner={[20, 34]} />
      <div className={`relative flex h-full flex-col justify-evenly ${big ? "gap-5 p-6" : "gap-3 p-3 sm:p-4"}`}>
        <div className={big ? "min-h-[110px]" : "min-h-[64px]"}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`${leader?._id ?? "none"}-${model.currentBid}`}
              initial={{ scale: 0.3, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: -1.5 }}
              exit={{ scale: 0.7, opacity: 0, transition: { duration: 0.12 } }}
              transition={spring}
              style={{ transformOrigin: "20% 100%" }}
              className="inline-block max-w-full"
            >
              <Speech tail={leader ? "left" : "none"} className={big ? "text-[34px]" : "text-[clamp(0.95rem,1.5vw,1.9rem)]"} tailSize={big ? 44 : 30}>
                {leader ? shoutLine(model.pulse?.key ?? 0, helpers.formatPts(model.currentBid)) : "Who'll open the bidding?"}
              </Speech>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className={`flex min-w-0 items-center ${big ? "gap-5" : "gap-3"}`}>
          {leader ? (
            <>
              <img
                src={helpers.teamLogo(leader)}
                alt=""
                className={`shrink-0 rounded-full border-[4px] border-[#111] bg-white object-cover ${big ? "h-[104px] w-[104px]" : "h-14 w-14 sm:h-[clamp(3.5rem,5vw,6rem)] sm:w-[clamp(3.5rem,5vw,6rem)]"}`}
                style={{ boxShadow: `4px 4px 0 ${INK}` }}
              />
              <div className="min-w-0">
                <span className={`cm-caption ${big ? "text-[18px]" : "text-[10px] sm:text-xs"}`} style={{ transform: "rotate(-2deg)" }}>
                  In the lead!
                </span>
                <div className="cm-sfx cm-stroke mt-1 truncate pb-1 pr-2 text-white" style={{ fontSize: big ? `${56 * Math.min(1, 12 / Math.max(leader.name.length, 1))}px` : `calc(clamp(1.5rem, 2.4vw, 3.2rem) * ${Math.min(1, 11 / Math.max(leader.name.length, 1))})`, lineHeight: 1 }}>
                  {leader.name}
                </div>
              </div>
            </>
          ) : (
            <span className={`cm-caption ${big ? "text-[24px]" : "text-[12px] sm:text-sm"}`}>No bids yet</span>
          )}
        </div>
      </div>
    </motion.section>
  );
};

/* ── Feed ─────────────────────────────────────────────────────────────── */

const FeedPanel = ({ ctx, big, rows }: { ctx: Ctx; big?: boolean; rows: number }) => {
  const { model, helpers } = ctx;
  return (
    <motion.section variants={panelPop} className="cm-panel h-full bg-white">
      <div className={`relative flex h-full flex-col ${big ? "p-5" : "p-3"}`}>
        <span className={`cm-caption self-start ${big ? "text-[20px]" : "text-[11px] sm:text-xs"}`}>The story so far...</span>
        <ul className={`mt-3 min-h-0 flex-1 overflow-hidden ${big ? "space-y-2" : "space-y-1.5"}`}>
          {model.feed.length === 0 && <li className={`cm-cap italic text-[#555] ${big ? "text-[22px]" : "text-sm"}`}>No bids yet. Who will blink first?</li>}
          {model.feed.slice(0, rows).map((b, i) => {
            const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
            return (
              <motion.li
                key={b.key}
                initial={{ x: -26, opacity: 0 }}
                animate={{ x: 0, opacity: i === 0 ? 1 : Math.max(0.45, 1 - i * 0.1) }}
                transition={{ duration: 0.22 }}
                className={`flex items-center gap-2 border-[3px] border-[#111] ${big ? "px-3 py-1.5" : "px-2 py-1"}`}
                style={{ background: i === 0 ? YELLOW : "#fff" }}
              >
                <span className={`shrink-0 border-2 border-[#111] ${big ? "h-5 w-5" : "h-3.5 w-3.5"}`} style={{ background: c }} />
                <span className={`cm-cap min-w-0 flex-1 truncate uppercase ${big ? "text-[19px]" : "text-[11px] sm:text-[13px]"}`}>{b.teamName}</span>
                <span className={`cm-sfx shrink-0 leading-none ${big ? "text-[30px]" : "text-[18px] sm:text-[20px]"}`}>{helpers.formatPts(b.amount)}</span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </motion.section>
  );
};

/* ── Team tiles ───────────────────────────────────────────────────────── */

const TeamTile = ({ team, ctx, isHost, onBid, big }: { team: Team; ctx: Ctx; isHost: boolean; onBid?: (id: string) => void; big?: boolean }) => {
  const { helpers } = ctx;
  const st = helpers.teamStatus(team);
  const c = helpers.teamColour(team);
  const ink = inkOn(c);
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const status = st.leading ? "Leading!" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  const statusStyle = st.leading
    ? { background: YELLOW, color: INK }
    : warn
      ? { background: RED, color: "#fff" }
      : { background: INK, color: YELLOW };
  const body = (
    <>
      <div
        className="cm-tile-body cm-panel-sm flex h-full flex-col bg-white"
        style={st.leading ? { boxShadow: `0 0 0 4px ${c}, 6px 6px 0 4px ${INK}` } : undefined}
      >
        <div className={`relative flex items-center gap-2 ${big ? "min-h-[74px] px-3 py-2" : "min-h-[46px] px-2 py-1.5"}`} style={{ background: c, color: ink }}>
          <div className={`${isLight(c) ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
          <img
            src={helpers.teamLogo(team)}
            alt=""
            className={`relative shrink-0 rounded-full border-[3px] border-[#111] bg-white object-cover ${big ? "h-[52px] w-[52px]" : "h-8 w-8 sm:h-9 sm:w-9"}`}
          />
          <span className={`cm-sfx cm-clamp2 relative leading-[0.95] ${big ? "text-[26px]" : "text-[15px] sm:text-[17px]"}`}>{team.name}</span>
        </div>
        <div className={`flex flex-1 flex-col justify-between ${big ? "gap-2 px-3 py-2" : "gap-1 px-2 py-1.5"}`}>
          <div className="flex items-baseline justify-between gap-1">
            <span className={`cm-sfx leading-none ${big ? "text-[40px]" : "text-[22px] sm:text-[26px]"}`}>{helpers.formatPts(team.remainingBudget ?? 0)}</span>
            <span className={`cm-cap uppercase ${big ? "text-[15px]" : "text-[10px] sm:text-[11px]"}`}>Pts left</span>
          </div>
          <div className={`overflow-hidden border-2 border-[#111] bg-white ${big ? "h-3.5" : "h-2.5"}`}>
            <div className="h-full origin-left" style={{ background: c, transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
          </div>
          <div className={`cm-cap uppercase ${big ? "text-[15px]" : "text-[10px] sm:text-[11px]"}`}>
            {st.slotsLeft} slots left<span className={big ? "" : "hidden 2xl:inline"}> · {team.playersCount ?? 0} signed</span>
          </div>
        </div>
        {isHost && (
          <div className={`cm-sfx border-t-[3px] border-[#111] text-center leading-none ${big ? "py-2 text-[26px]" : "py-1.5 text-[17px] sm:text-[19px]"} ${warn && !st.leading ? "cm-hatch" : ""}`} style={statusStyle}>
            {status}
          </div>
        )}
      </div>
      {st.leading && (
        <Burst
          fill={YELLOW}
          spikes={12}
          seed={17}
          inner={0.7}
          shadow={INK}
          className={`absolute ${big ? "-right-5 -top-7 h-[66px] w-[120px]" : "-right-3 -top-5 h-[44px] w-[78px]"}`}
          style={{ transform: "rotate(8deg)" }}
        >
          <span className={`cm-sfx leading-none ${big ? "text-[26px]" : "text-[16px]"}`} style={{ color: RED }}>
            Leads!
          </span>
        </Burst>
      )}
    </>
  );
  const common = {
    className: `cm-tile relative block h-full w-full ${isHost && warn && !st.leading ? "opacity-60" : ""}`,
    animate: { y: st.leading ? -7 : 0, rotate: st.leading ? -1.5 : 0 },
    transition: spring,
  };
  return isHost ? (
    <motion.button type="button" onClick={() => onBid?.(String(team._id))} aria-label={`${team.name}: ${status}`} {...common}>
      {body}
    </motion.button>
  ) : (
    <motion.div {...common}>{body}</motion.div>
  );
};

/* ── Between lots ─────────────────────────────────────────────────────── */

const BetweenPanel = ({ ctx, big }: { ctx: Ctx; big?: boolean }) => {
  const { model, settings } = ctx;
  return (
    <motion.section variants={panelPop} className="cm-panel h-full" style={{ background: CYAN }}>
      <Rays a={CYAN} b="#67e8f9" n={26} spin={settings.motionOn} />
      <div className="cm-dots-big cm-fade-b absolute inset-0" />
      <div className={`relative flex h-full flex-col items-center justify-center text-center ${big ? "gap-8 p-10" : "gap-5 p-5 sm:gap-6 sm:p-8"}`}>
        <span className={`cm-caption ${big ? "text-[28px]" : "text-sm sm:text-lg"}`} style={{ transform: "rotate(-2deg)" }}>
          To be continued...
        </span>
        <Burst
          fill={YELLOW}
          spikes={24}
          seed={42}
          inner={0.8}
          jitter={0.1}
          shadow={INK}
          className={big ? "h-[360px] w-[900px]" : "aspect-[2.2/1] w-full max-w-[760px]"}
          style={{ transform: "rotate(-3deg)" }}
        >
          <div className={`cm-sfx cm-stroke leading-[0.9] text-white ${big ? "text-[110px]" : "text-[clamp(2.4rem,6vw,6.5rem)]"}`}>Next player</div>
          <div className={`cm-sfx leading-none ${big ? "text-[60px]" : "text-[clamp(1.3rem,3vw,3.4rem)]"}`} style={{ color: RED }}>
            coming up!
          </div>
        </Burst>
        {model.notice && (
          <Speech tail="left" className={`max-w-[min(92%,900px)] ${big ? "text-[34px]" : "text-base sm:text-xl"}`}>
            {model.notice}
          </Speech>
        )}
        <span className={`cm-caption ${big ? "text-[24px]" : "text-xs sm:text-sm"}`} style={{ background: "#fff" }}>
          {model.tournamentName}
        </span>
      </div>
    </motion.section>
  );
};

/* ── SOLD / RECORD / UNSOLD splash pages (sized in --u units) ─────────── */

const SalePanel = ({ m, ctx, delay }: { m: SoldMoment; ctx: Ctx; delay: number }) => {
  const { helpers } = ctx;
  const c = helpers.teamColour(m.team);
  return (
    <motion.div
      initial={{ y: 140, opacity: 0, rotate: 2 }}
      animate={{ y: 0, opacity: 1, rotate: -1 }}
      transition={{ ...spring, delay }}
      className="cm-panel flex items-center bg-white"
      style={{ gap: u(2), padding: u(1.2), maxWidth: u(86), width: "max-content", minWidth: 0 }}
    >
      <div className="cm-photo shrink-0" style={{ width: u(9), height: u(9), borderWidth: 3, boxShadow: "none" }}>
        <div className="cm-dots absolute inset-0" />
        <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="cm-sfx opacity-70 text-4xl" />
      </div>
      <div className="min-w-0">
        <div className="cm-sfx cm-clamp2" style={{ fontSize: u(4 * nameScale(m.player.name, 16)), lineHeight: 0.95 }}>
          {m.player.name}
        </div>
        <div className="cm-cap flex min-w-0 items-center uppercase" style={{ fontSize: u(1.6), gap: u(0.8), marginTop: u(0.4) }}>
          <span className="shrink-0">joins</span>
          {m.team && <img src={helpers.teamLogo(m.team)} alt="" className="shrink-0 rounded-full border-2 border-[#111] bg-white object-cover" style={{ width: u(2.4), height: u(2.4) }} />}
          <span className="truncate px-2" style={{ background: c, color: inkOn(c), border: `2px solid ${INK}` }}>
            {m.team?.name ?? "their new team"}
          </span>
        </div>
      </div>
      <div className="shrink-0 border-l-[4px] border-[#111] text-right" style={{ paddingLeft: u(2) }}>
        <div className="cm-cap uppercase" style={{ fontSize: u(1.2) }}>
          for
        </div>
        <div className="cm-sfx leading-none" style={{ fontSize: u(5), color: RED }}>
          {helpers.formatPts(m.amount)}
          <span style={{ fontSize: u(2.2), color: INK }}> Pts</span>
        </div>
      </div>
    </motion.div>
  );
};

const SoldSplash = ({ m, ctx }: { m: SoldMoment; ctx: Ctx }) => {
  const { helpers, settings } = ctx;
  const c = helpers.teamColour(m.team);
  const light = isLight(c);
  const shake = settings.screenShake && settings.motionOn;
  return (
    <motion.div
      className="absolute inset-0 overflow-hidden"
      style={{ background: c }}
      initial={{ scale: 1.2 }}
      animate={shake ? { scale: 1, x: [0, -18, 15, -10, 6, -3, 0], y: [0, 9, -7, 4, -2, 0, 0] } : { scale: 1 }}
      transition={{ scale: { type: "spring", stiffness: 260, damping: 22 }, x: { duration: 0.5, delay: 0.22 }, y: { duration: 0.5, delay: 0.22 } }}
    >
      <div className={`${light ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
      <ActionLines colour={light ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.85)"} count={90} seed={5} inner={[26, 38]} />
      <ActionLines colour={INK} count={34} seed={13} inner={[34, 44]} width={[0.12, 0.45]} />
      <motion.span
        className="cm-caption absolute"
        style={{ left: u(3), top: u(2.6), fontSize: u(1.7) }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, rotate: -2 }}
        transition={{ ...spring, delay: 0.5 }}
      >
        The hammer falls!
      </motion.span>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: u(2.4), paddingTop: u(1) }}>
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: "spring", stiffness: 340, damping: 11, delay: 0.06 }}>
          <Burst fill={YELLOW} spikes={24} seed={8} inner={0.72} jitter={0.16} shadow={INK} strokeWidth={5} style={{ width: u(64), height: u(30) }}>
            <motion.div
              className="cm-sfx cm-stroke leading-none"
              style={{ fontSize: u(5.2), color: RED }}
              initial={{ scale: 2.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.22, delay: 0.18, ease: "easeOut" }}
            >
              Ka-boom!
            </motion.div>
            <motion.div
              className="cm-sfx leading-[0.85]"
              style={{ fontSize: u(13), color: INK, textShadow: `calc(var(--u)*0.45) calc(var(--u)*0.45) 0 ${RED}` }}
              initial={{ scale: 2.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.24, delay: 0.32, ease: [0.2, 1.6, 0.4, 1] }}
            >
              Sold!
            </motion.div>
          </Burst>
        </motion.div>
        <SalePanel m={m} ctx={ctx} delay={0.48} />
      </div>
    </motion.div>
  );
};

const RecordSplash = ({ m, ctx }: { m: SoldMoment; ctx: Ctx }) => {
  const { helpers, settings } = ctx;
  const shake = settings.screenShake && settings.motionOn;
  return (
    <motion.div
      className="absolute inset-0 overflow-hidden"
      style={{ background: "#e11d2a" }}
      initial={{ scale: 1.3 }}
      animate={shake ? { scale: 1, x: [0, -24, 20, -14, 9, -4, 0], y: [0, 12, -9, 6, -3, 0, 0] } : { scale: 1 }}
      transition={{ scale: { type: "spring", stiffness: 240, damping: 22 }, x: { duration: 0.6, delay: 0.25 }, y: { duration: 0.6, delay: 0.25 } }}
    >
      <Rays a="#e11d2a" b="#ff5a1f" n={28} spin={settings.motionOn} fast />
      <div className="cm-dots-big absolute inset-0" />
      <ActionLines colour={INK} count={44} seed={29} inner={[36, 46]} width={[0.15, 0.6]} />
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ gap: u(1.6) }}>
        <motion.div
          className="cm-panel"
          style={{ background: YELLOW, padding: `${u(0.4)} ${u(3)}`, rotate: "-3deg" }}
          initial={{ x: "-120vw", skewX: -20 }}
          animate={{ x: 0, skewX: -8 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
        >
          <div className="cm-sfx cm-stroke leading-none" style={{ fontSize: u(6.4), color: RED }}>
            Record-smashing!
          </div>
        </motion.div>
        <div className="relative flex items-center justify-center" style={{ width: u(78), height: u(27) }}>
          <motion.div className="absolute inset-0" initial={{ scale: 0, rotate: 40 }} animate={{ scale: 1, rotate: 6 }} transition={{ type: "spring", stiffness: 220, damping: 12, delay: 0.25 }}>
            <Burst fill="#ff9f1c" spikes={30} seed={21} inner={0.66} jitter={0.22} shadow={INK} strokeWidth={5} className="h-full w-full" />
          </motion.div>
          <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: "spring", stiffness: 340, damping: 11, delay: 0.4 }}>
            <Burst fill={YELLOW} spikes={22} seed={4} inner={0.76} jitter={0.12} strokeWidth={5} style={{ width: u(56), height: u(22) }}>
              <div className="cm-sfx leading-[0.85]" style={{ fontSize: u(7.6), color: INK, textShadow: `calc(var(--u)*0.4) calc(var(--u)*0.4) 0 ${RED}` }}>
                Sold!
              </div>
              <div className="cm-sfx cm-stroke leading-none text-white" style={{ fontSize: u(5.6) }}>
                {helpers.formatPts(m.amount)} <span style={{ fontSize: u(3) }}>Pts</span>
              </div>
            </Burst>
          </motion.div>
          <motion.div
            className="absolute"
            style={{ right: u(-3), top: u(-2) }}
            initial={{ scale: 0, rotate: -60 }}
            animate={{ scale: 1, rotate: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 10, delay: 0.8 }}
          >
            <Burst fill={CYAN} spikes={14} seed={77} inner={0.66} shadow={INK} style={{ width: u(15), height: u(9) }}>
              <span className="cm-sfx leading-[0.9]" style={{ fontSize: u(2.1) }}>
                New
                <br />
                record!
              </span>
            </Burst>
          </motion.div>
        </div>
        <SalePanel m={m} ctx={ctx} delay={0.62} />
      </div>
    </motion.div>
  );
};

const UnsoldThought = ({ m, ctx }: { m: Extract<Moment, { kind: "unsold" }>; ctx: Ctx }) => {
  const { helpers } = ctx;
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: "rgba(38,38,40,0.9)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
      <div className="cm-dots-light absolute inset-0 opacity-40" />
      <div className="absolute inset-0 flex items-center justify-center" style={{ gap: u(1) }}>
        <div className="flex flex-col items-center self-end" style={{ marginBottom: u(10) }}>
          <motion.div
            className="cm-photo rounded-full"
            style={{ width: u(15), height: u(15), filter: "grayscale(1)", background: "#9ca3af" }}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="cm-sfx opacity-70 text-6xl" />
          </motion.div>
          <div className="cm-sfx mt-3 max-w-[30ch] text-center text-[#e5e5e5]" style={{ fontSize: u(2.4), lineHeight: 1 }}>
            {m.player.name}
          </div>
        </div>
        <div className="relative" style={{ width: u(54), height: u(32) }}>
          {[1.4, 2.2, 3.2].map((s, i) => (
            <motion.span
              key={s}
              className="absolute rounded-full border-[3px] border-[#111] bg-[#e5e5e5]"
              style={{ width: u(s), height: u(s), left: u(-1 + i * 2.6), bottom: u(2 + i * 2.6) }}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.25 + i * 0.15 }}
            />
          ))}
          <motion.div
            className="absolute"
            style={{ left: u(7), top: 0, width: u(47), height: u(24) }}
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.65, ease: "easeOut" }}
          >
            <Cloud fill="#e5e5e5" className="h-full w-full">
              <div className="cm-cap italic leading-none text-[#4b5563]" style={{ fontSize: u(6.6) }}>
                ...unsold
              </div>
              <div className="cm-cap mt-2 text-[#4b5563]" style={{ fontSize: u(1.6) }}>
                No bids this time. Maybe next round.
              </div>
            </Cloud>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

/** Plays SOLD / UNSOLD. `inStage` = inside a 1920×1080 stage (absolute); otherwise fixed to the window. */
const MomentLayer = ({ ctx, inStage, bottom = 0 }: { ctx: Ctx; inStage?: boolean; bottom?: number }) => {
  const { model, helpers, settings } = ctx;
  const m = model.moment;
  const { canvasRef, fire } = useConfetti();
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = [helpers.teamColour(m.team), YELLOW, RED, CYAN, "#ffffff"];
    const base = { colors, shapes: ["square", "circle"], scalar: 1.25, ticks: 260 };
    const timers = [setTimeout(() => fire({ ...base, particleCount: m.record ? 130 : 90, spread: 95, startVelocity: 52, origin: { y: 0.5 } }), 300)];
    if (m.record) {
      timers.push(setTimeout(() => fire({ ...base, particleCount: 80, angle: 60, spread: 60, startVelocity: 65, origin: { x: 0, y: 0.85 } }), 750));
      timers.push(setTimeout(() => fire({ ...base, particleCount: 80, angle: 120, spread: 60, startVelocity: 65, origin: { x: 1, y: 0.85 } }), 900));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  const pos = inStage ? "absolute" : "fixed";
  return (
    <>
      <AnimatePresence>
        {m && (
          <motion.div
            key={m.key}
            className={`pointer-events-none ${pos} inset-x-0 top-0 z-[60] overflow-hidden`}
            style={{ bottom, ...(inStage ? {} : { ["--u" as string]: "max(min(1vw, 1.78vh), 4.3px)" }) }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.3 } }}
            transition={{ duration: 0.12 }}
          >
            {m.kind === "sold" ? m.record ? <RecordSplash m={m} ctx={ctx} /> : <SoldSplash m={m} ctx={ctx} /> : <UnsoldThought m={m} ctx={ctx} />}
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={canvasRef} className={`pointer-events-none ${pos} inset-0 z-[61] h-full w-full`} />
    </>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const RoomStage = ({ ctx }: { ctx: Ctx }) => {
  const { model, settings } = ctx;
  return (
    <AnimatePresence mode="wait" initial>
      {model.player ? (
        <motion.div
          key={model.playerKey ?? "p"}
          variants={pageVariants}
          initial="hidden"
          animate="show"
          exit="exit"
          className="grid h-full gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-5"
        >
          <div className="min-h-0">
            <HeroPanel ctx={ctx} />
          </div>
          <div className="grid min-h-0 gap-4 lg:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-5">
            <div className="min-h-0">
              <PricePanel ctx={ctx} />
            </div>
            <div className={`grid min-h-0 gap-4 lg:gap-5 ${settings.bidFeed ? "sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""}`}>
              <div className="min-h-[150px] lg:min-h-0">
                <LeaderPanel ctx={ctx} />
              </div>
              {settings.bidFeed && (
                <div className="min-h-[180px] lg:min-h-0">
                  <FeedPanel ctx={ctx} rows={6} />
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div key="between" variants={pageVariants} initial="hidden" animate="show" exit="exit" className="h-full min-h-[420px]">
          <BetweenPanel ctx={ctx} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  return (
    <div
      className={`th-comic cm-paper fixed inset-0 overflow-y-auto overflow-x-hidden ${settings.motionOn ? "" : "cm-still"}`}
      style={{ paddingBottom: host.dockHeight }}
    >
      <div className="mx-auto flex min-h-full max-w-[2400px] flex-col gap-4 p-3 pb-[68px] sm:p-5 sm:pb-[68px] lg:h-full lg:min-h-[600px] lg:gap-5">
        <Masthead ctx={ctx} />
        <div className="lg:min-h-0 lg:flex-1">
          <RoomStage ctx={ctx} />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4 sm:gap-4 xl:grid-cols-8">
          {model.teams.map((t) => (
            <TeamTile key={t._id} team={t} ctx={ctx} isHost={host.isHost} onBid={host.bid} />
          ))}
        </div>
      </div>
      <MomentLayer ctx={ctx} bottom={host.dockHeight} />
    </div>
  );
};

/* ── Fullscreen (1920×1080 stage) ─────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  return (
    <Stage1080 outerClassName={`th-comic cm-paper ${settings.motionOn ? "" : "cm-still"}`}>
      <div className="absolute left-8 right-8 top-7 h-[82px]">
        <Masthead ctx={ctx} big />
      </div>
      <div className="absolute left-8 right-8 top-[136px] h-[640px]">
        <AnimatePresence mode="wait" initial>
          {model.player ? (
            <motion.div key={model.playerKey ?? "p"} variants={pageVariants} initial="hidden" animate="show" exit="exit" className="grid h-full grid-cols-[1010px_minmax(0,1fr)] gap-7">
              <HeroPanel ctx={ctx} big />
              <div className="grid min-h-0 grid-rows-[350px_minmax(0,1fr)] gap-7">
                <PricePanel ctx={ctx} big />
                <div className={`grid min-h-0 gap-7 ${settings.bidFeed ? "grid-cols-[minmax(0,1fr)_330px]" : ""}`}>
                  <LeaderPanel ctx={ctx} big />
                  {settings.bidFeed && <FeedPanel ctx={ctx} big rows={4} />}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="between" variants={pageVariants} initial="hidden" animate="show" exit="exit" className="h-full">
              <BetweenPanel ctx={ctx} big />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-8 left-8 right-8 grid h-[230px] grid-cols-8 gap-5">
        {model.teams.map((t) => (
          <TeamTile key={t._id} team={t} ctx={ctx} isHost={false} big />
        ))}
      </div>
      <MomentLayer ctx={ctx} inStage />
    </Stage1080>
  );
};

/* ── Stream (transparent 1920×1080 overlay) ───────────────────────────── */

const StreamCorner = ({ ctx }: { ctx: Ctx }) => (
  <div className="absolute left-12 top-10 flex items-center gap-4">
    <div className="cm-panel flex items-center px-5 py-1.5" style={{ background: RED }}>
      <div className="cm-dots-light cm-fade-br absolute inset-0" />
      <span className="cm-sfx cm-stroke-sm relative max-w-[640px] truncate text-[40px] leading-none" style={{ color: YELLOW }}>
        {ctx.model.tournamentName}
      </span>
    </div>
    <span className="cm-caption text-[20px]" style={{ transform: "rotate(-2deg)" }}>
      Live auction!
    </span>
  </div>
);

const StreamLot = ({ ctx }: { ctx: Ctx }) => {
  const { model, helpers, settings } = ctx;
  const p = model.player;
  if (!p) return null;
  const leader = model.leadingTeam;
  const c = leader ? helpers.teamColour(leader) : CYAN;
  const bidding = model.currentBid > 0;
  const k = nameScale(p.name, 16);
  return (
    <motion.div key={model.playerKey} variants={pageVariants} initial="hidden" animate="show" exit="exit" className="absolute inset-x-16 bottom-14 h-[250px]">
      {/* caption */}
      <motion.span variants={panelPop} className="cm-caption absolute -top-6 left-0 z-10 text-[22px]" style={{ rotate: "-1.5deg" }}>
        Meanwhile, at the auction...{model.lot > 0 ? ` Lot ${model.lot}` : ""}
      </motion.span>
      {/* player strip */}
      <motion.div variants={panelPop} className="cm-panel absolute bottom-0 left-0 flex h-[210px] w-max min-w-[860px] max-w-[1150px] items-center gap-7 bg-white py-5 pl-5 pr-10">
        <div className="cm-dots cm-fade-br absolute inset-0" />
        <div className="cm-photo relative h-[168px] w-[150px] shrink-0" style={{ boxShadow: "none", transform: "rotate(-2deg)" }}>
          <div className="cm-dots absolute inset-0" />
          <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} initialsClassName="cm-sfx opacity-70 text-7xl" />
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="cm-sfx cm-clamp2" style={{ fontSize: 84 * k, lineHeight: 0.92 }}>
            {p.name}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {[p.playerCategory ? `Cat. ${p.playerCategory}` : null, p.skill, model.serial !== null ? `#${model.serial}` : null]
              .filter(Boolean)
              .map((t, i) => (
                <span key={String(t)} className="cm-panel-sm cm-cap px-2.5 py-0.5 text-[20px] uppercase" style={{ background: i === 0 ? CYAN : "#fff", boxShadow: "none" }}>
                  {t}
                </span>
              ))}
            <span className="cm-cap text-[20px] uppercase">Base {helpers.formatPts(model.openingBid)} Pts</span>
          </div>
        </div>
      </motion.div>
      {/* price burst */}
      <motion.div variants={panelPop} className="absolute bottom-[-18px] right-0 h-[270px] w-[620px]">
        <StreamPrice ctx={ctx} colour={c} />
        <span className="cm-caption absolute left-6 top-0 z-10 text-[20px]" style={{ background: "#fff" }}>
          {bidding ? "Current bid!" : "Opening at..."}
        </span>
        {model.countdown && (
          <div className="absolute -right-2 -top-6 z-10">
            <Countdown ctx={ctx} big />
          </div>
        )}
        <SfxHit ctx={ctx} className="-left-[150px] -top-[110px] h-[150px] w-[250px]" fontSize="64px" />
      </motion.div>
      {/* leader shouting */}
      <div className="absolute bottom-[290px] right-[60px] flex justify-end">
        <AnimatePresence mode="popLayout" initial={false}>
          {leader && (
            <motion.div
              key={`${leader._id}-${model.currentBid}`}
              initial={{ scale: 0.3, opacity: 0, rotate: 6 }}
              animate={{ scale: 1, opacity: 1, rotate: 1.5 }}
              exit={{ scale: 0.7, opacity: 0, transition: { duration: 0.12 } }}
              transition={spring}
              style={{ transformOrigin: "80% 100%" }}
            >
              <Speech tail="right" tailSize={42} className="flex max-w-[640px] items-center gap-3 text-[30px]">
                <img src={helpers.teamLogo(leader)} alt="" className="h-12 w-12 shrink-0 rounded-full border-[3px] border-[#111] bg-white object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-[18px]" style={{ color: isLight(c) ? INK : c }}>
                    {leader.name}
                  </span>
                  <span className="block">{shoutLine(model.pulse?.key ?? 0, helpers.formatPts(model.currentBid))}</span>
                </span>
              </Speech>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

const StreamPrice = ({ ctx, colour }: { ctx: Ctx; colour: string }) => {
  const { model, settings } = ctx;
  const controls = useAnimationControls();
  useEffect(() => {
    if (!model.pulse || !settings.motionOn) return;
    void controls.start({ scale: [1.15, 0.95, 1], rotate: [-3, 1.2, 0], transition: { duration: 0.36, ease: "easeOut" } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.pulse?.key]);
  const price = model.currentBid > 0 ? model.currentBid : model.openingBid;
  return (
    <motion.div animate={controls} className="absolute inset-0">
      <Burst fill={colour} spikes={20} seed={9} inner={0.8} jitter={0.1} className="absolute inset-0" style={{ transform: "translate(10px, 9px) rotate(3deg)" }} />
      <Burst fill={YELLOW} spikes={20} seed={4} inner={0.8} jitter={0.1} shadow={undefined} className="absolute inset-0">
        <div className="flex items-baseline gap-2 pt-3">
          <RollingNumber value={price} motionOn={settings.motionOn} className="cm-sfx leading-none" style={{ fontSize: 124, color: INK }} />
          <span className="cm-sfx text-[40px] leading-none" style={{ color: RED }}>
            Pts
          </span>
        </div>
      </Burst>
    </motion.div>
  );
};

const StreamSold = ({ m, ctx }: { m: SoldMoment; ctx: Ctx }) => {
  const { helpers, settings } = ctx;
  const c = helpers.teamColour(m.team);
  const light = isLight(c);
  const shake = settings.screenShake && settings.motionOn;
  return (
    <motion.div
      key={`s${m.key}`}
      className="absolute inset-x-16 bottom-14 h-[250px]"
      initial={{ y: 320 }}
      animate={shake ? { y: 0, x: [0, -12, 10, -6, 3, 0] } : { y: 0 }}
      exit={{ y: 340, transition: { duration: 0.3, ease: "easeIn" } }}
      transition={{ y: { type: "spring", stiffness: 300, damping: 24 }, x: { duration: 0.45, delay: 0.3 } }}
    >
      {m.record && (
        <motion.div
          className="cm-panel absolute -top-[118px] left-[520px] z-20 px-6"
          style={{ background: YELLOW, rotate: "-3deg" }}
          initial={{ x: -800, opacity: 0, skewX: -18 }}
          animate={{ x: 0, opacity: 1, skewX: -8 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.35 }}
        >
          <span className="cm-sfx cm-stroke text-[64px] leading-[1.05]" style={{ color: RED }}>
            Record-smashing!
          </span>
        </motion.div>
      )}
      <div className="cm-panel absolute inset-0" style={{ background: c }}>
        <div className={`${light ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
        <ActionLines colour={light ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.5)"} count={70} seed={5} inner={[18, 30]} />
        <div className="relative flex h-full items-center gap-8 pl-[500px] pr-8">
          <div className="cm-panel-sm h-[170px] w-[150px] shrink-0 overflow-hidden bg-[#22d3ee]" style={{ transform: "rotate(-2deg)" }}>
            <div className="cm-dots absolute inset-0" />
            <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="cm-sfx opacity-70 text-6xl" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="cm-sfx cm-stroke cm-clamp2 text-white" style={{ fontSize: 74 * nameScale(m.player.name, 16), lineHeight: 0.95 }}>
              {m.player.name}
            </div>
            <div className="mt-2 flex min-w-0 items-center gap-3">
              <span className="cm-caption shrink-0 text-[20px]">joins</span>
              <span className="cm-caption min-w-0 truncate text-[24px]" style={{ background: "#fff", fontStyle: "normal" }}>
                {m.team?.name ?? "their new team"}
              </span>
            </div>
          </div>
          <div className="cm-panel shrink-0 bg-white px-6 py-3 text-right">
            <div className="cm-cap text-[18px] uppercase">for</div>
            <div className="cm-sfx text-[88px] leading-none" style={{ color: RED }}>
              {helpers.formatPts(m.amount)}
              <span className="text-[36px] text-[#111]"> Pts</span>
            </div>
          </div>
        </div>
      </div>
      <motion.div
        className="absolute -top-[150px] left-[-30px] z-10"
        initial={{ scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: -6 }}
        transition={{ type: "spring", stiffness: 340, damping: 11, delay: 0.15 }}
      >
        {m.record && <Burst fill="#ff9f1c" spikes={26} seed={21} inner={0.64} jitter={0.22} shadow={INK} strokeWidth={5} className="absolute -inset-10" />}
        <Burst fill={YELLOW} spikes={22} seed={8} inner={0.72} jitter={0.16} shadow={INK} strokeWidth={5} className="h-[330px] w-[540px]">
          <div className="cm-sfx cm-stroke text-[56px] leading-none" style={{ color: RED }}>
            Ka-boom!
          </div>
          <div className="cm-sfx text-[150px] leading-[0.85]" style={{ color: INK, textShadow: `8px 8px 0 ${RED}` }}>
            Sold!
          </div>
        </Burst>
      </motion.div>
    </motion.div>
  );
};

const StreamUnsold = ({ m, ctx }: { m: Extract<Moment, { kind: "unsold" }>; ctx: Ctx }) => (
  <motion.div
    key={`u${m.key}`}
    className="absolute bottom-12 left-16 h-[300px] w-[980px]"
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 30, transition: { duration: 0.3 } }}
    transition={{ duration: 0.5, ease: "easeOut" }}
  >
    <div className="cm-photo absolute bottom-0 left-0 h-[150px] w-[150px] rounded-full" style={{ filter: "grayscale(1)", background: "#9ca3af" }}>
      <PlayerPhoto player={m.player} src={ctx.helpers.photoUrl(m.player)} masked={ctx.helpers.masked(m.player)} initialsClassName="cm-sfx opacity-70 text-6xl" />
    </div>
    {[22, 34, 48].map((s, i) => (
      <motion.span
        key={s}
        className="absolute rounded-full border-[3px] border-[#111] bg-[#e5e5e5]"
        style={{ width: s, height: s, left: 150 + i * 40, bottom: 130 + i * 30 }}
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, delay: 0.2 + i * 0.14 }}
      />
    ))}
    <motion.div
      className="absolute right-0 top-0 h-[250px] w-[720px]"
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, delay: 0.55, ease: "easeOut" }}
    >
      <Cloud fill="#e5e5e5" className="h-full w-full">
        <div className="cm-cap text-[92px] italic leading-none text-[#4b5563]">...unsold</div>
        <div className="cm-sfx mt-1 max-w-[520px] truncate text-[34px] leading-none text-[#111]">{m.player.name}</div>
      </Cloud>
    </motion.div>
  </motion.div>
);

const StreamBetween = ({ ctx }: { ctx: Ctx }) => (
  <motion.div
    key="between"
    className="absolute bottom-14 left-16 flex flex-col items-start gap-3"
    initial={{ opacity: 0, x: -60 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -60, transition: { duration: 0.25 } }}
    transition={spring}
  >
    <span className="cm-caption text-[24px]" style={{ transform: "rotate(-2deg)" }}>
      To be continued...
    </span>
    <div className="cm-panel flex items-center gap-5 bg-white px-7 py-4">
      <div className="cm-dots cm-fade-br absolute inset-0" />
      <span className="cm-sfx relative text-[64px] leading-none">
        Next player <span style={{ color: RED }}>coming up!</span>
      </span>
    </div>
    {ctx.model.notice && (
      <Speech tail="none" className="max-w-[900px] text-[28px]">
        {ctx.model.notice}
      </Speech>
    )}
  </motion.div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const ctx: Ctx = { model, helpers, settings };
  const m = model.moment;
  const { canvasRef, fire } = useConfetti();
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn || !settings.confetti) return;
    const colors = [helpers.teamColour(m.team), YELLOW, RED, CYAN];
    const t = setTimeout(
      () => fire({ colors, shapes: ["square"], scalar: 1.2, particleCount: m.record ? 110 : 60, angle: 70, spread: 70, startVelocity: 55, origin: { x: 0.14, y: 0.78 } }),
      350,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  let lower: ReactNode = null;
  if (m) lower = m.kind === "sold" ? <StreamSold key={`s${m.key}`} m={m} ctx={ctx} /> : <StreamUnsold key={`u${m.key}`} m={m} ctx={ctx} />;
  else if (model.player) lower = <StreamLot key={model.playerKey ?? "p"} ctx={ctx} />;
  else lower = <StreamBetween key="between" ctx={ctx} />;
  return (
    <Stage1080 outerClassName={`th-comic ${settings.motionOn ? "" : "cm-still"}`}>
      <StreamCorner ctx={ctx} />
      <AnimatePresence mode="wait">{lower}</AnimatePresence>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[61] h-full w-full" />
    </Stage1080>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
