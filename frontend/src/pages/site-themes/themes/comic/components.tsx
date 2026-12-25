import { type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam } from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import { ActionLines, Burst, Cloud, Rays, Speech, isLight, nameScale, seedOf, textOn } from "./parts";
import "./comic.css";

/* Shared pieces of the comic site theme: the masthead, panels, player cards, the
   character-profile panel. */

export const FONTS = ["Bangers", "Comic+Neue:ital,wght@0,400;0,700;1,700"];
export const INK = "#111111";
export const PAPER = "#f7edd3";
export const YELLOW = "#fde047";
export const RED = "#ef3b2d";
export const CYAN = "#22d3ee";
export const PINK = "#f472b6";
export const LIME = "#a3e635";

/** Photo-panel fill per category, so the roster reads like a coloured page. */
export const catColour = (c: string) => ({ Icon: YELLOW, A: CYAN, B: PINK, C: LIME } as Record<string, string>)[c] ?? "#ffffff";

export const spring = { type: "spring" as const, stiffness: 420, damping: 15 };

export const pageStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
export const panelPop: Variants = {
  hidden: { opacity: 0, scale: 0.6, rotate: -3 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 430, damping: 14 } },
};
/** Per-card pop for long grids: the first 24 cards pop in with a short stagger
 *  (under a second in all); the rest of a big roster is simply there. */
export const cardPop = (i: number) =>
  i < 24
    ? {
        initial: { opacity: 0, scale: 0.7, rotate: i % 2 ? 3 : -3 },
        animate: { opacity: 1, scale: 1, rotate: 0 },
        transition: { type: "spring" as const, stiffness: 420, damping: 15, delay: Math.min(i, 16) * 0.035 },
      }
    : { initial: false as const };
export const hoverLift = { y: -5, rotate: -0.8, transition: { type: "spring" as const, stiffness: 500, damping: 18 } };
export const tapSink = { y: 2, scale: 0.985 };

/* ── Header ───────────────────────────────────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

const Masthead = ({ helpers, active, issue }: { helpers: SiteHelpers; active: NavKey | null; issue: string }) => {
  const nav: [NavKey, string, () => void][] = [
    ["tournaments", "Tournaments", helpers.go.tournaments],
    ["players", "Players", helpers.go.players],
    ["teams", "Teams", helpers.go.teams],
  ];
  return (
    <header className="sticky top-0 z-30 border-b-4 border-[#111] bg-[#f7edd3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={helpers.go.tournaments}
          className="cm-panel-sm flex min-h-[44px] items-center gap-2 px-3"
          style={{ background: RED, transform: "rotate(-1.5deg)" }}
          aria-label="CricBid home: all tournaments"
        >
          <span className="cm-dots-light cm-fade-br absolute inset-0" />
          <span className="cm-sfx cm-stroke-sm relative text-[28px] leading-none sm:text-[32px]" style={{ color: YELLOW }}>
            CricBid
          </span>
          <span className="cm-sfx relative hidden rounded-sm border-2 border-[#111] bg-white px-1.5 py-0.5 text-[11px] leading-none sm:inline">Comics</span>
        </button>
        <span className="cm-caption hidden text-[11px] md:inline-block" style={{ background: "#fff", transform: "rotate(1deg)" }}>
          {issue}
        </span>
        <div className="hidden flex-1 sm:block" />
        <nav aria-label="Site" className="flex w-full gap-2 sm:w-auto">
          {nav.map(([k, label, go]) => {
            const on = active === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => go()}
                aria-current={on ? "page" : undefined}
                className="cm-chip cm-sfx min-h-[44px] flex-1 px-3 text-[17px] leading-none sm:flex-none sm:px-4 sm:text-[20px]"
                style={{ background: on ? YELLOW : "#fff", transform: on ? "rotate(-2deg)" : undefined }}
              >
                {label}
                {on && <span className="sr-only"> (current page)</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export const Shell = ({ props, active, issue, children }: { props: PageProps; active: NavKey | null; issue: string; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  return (
    <div className={`sc-comic cm-paper min-h-screen ${props.motionOn ? "" : "cm-still"}`}>
      <Masthead helpers={props.helpers} active={active} issue={issue} />
      <main className="mx-auto max-w-[1240px] px-3 pb-32 pt-6 sm:px-6 sm:pt-8">{children}</main>
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Titles, captions, panels ─────────────────────────────────────────── */

/** A big outlined splash title with a caption box over it. */
export const SplashTitle = ({ caption, title, sub, colour = YELLOW }: { caption: string; title: string; sub?: ReactNode; colour?: string }) => (
  <motion.div variants={panelPop} className="relative">
    <span className="cm-caption text-[12px] sm:text-sm" style={{ transform: "rotate(-1.5deg)" }}>
      {caption}
    </span>
    <h1 className="cm-sfx cm-stroke mt-2 text-[44px] leading-[0.95] sm:text-[72px]" style={{ color: colour }}>
      {title}
    </h1>
    {sub && <div className="cm-cap mt-2 max-w-[60ch] text-[15px] sm:text-base">{sub}</div>}
  </motion.div>
);

export const BackLink = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="cm-chip cm-cap mb-5 inline-flex min-h-[44px] items-center gap-2 bg-white px-3 text-sm uppercase">
    <span aria-hidden className="cm-sfx text-xl leading-none">◀</span>
    {children}
  </button>
);

/** A number in a small ink panel: big Bangers figure, small label. */
export const StatPanel = ({ label, value, fill = "#fff", note }: { label: string; value: ReactNode; fill?: string; note?: ReactNode }) => (
  <motion.div variants={panelPop} className="cm-panel-sm min-w-0 px-3 py-2.5 sm:px-4 sm:py-3" style={{ background: fill }}>
    <div className="cm-dots-soft cm-fade-br absolute inset-0" />
    <div className="cm-cap relative text-[11px] uppercase tracking-wider sm:text-xs">{label}</div>
    <div className="cm-sfx relative mt-0.5 truncate text-[28px] leading-none sm:text-[36px]">{value}</div>
    {note && <div className="cm-cap relative mt-1 truncate text-[12px]">{note}</div>}
  </motion.div>
);

/** The "nobody here" panel: a thought cloud. */
export const EmptyCloud = ({ title, line }: { title: string; line: string }) => (
  <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={spring} className="mx-auto mt-10 w-full max-w-[520px]">
    <Cloud fill="#ffffff" className="aspect-[1.7/1] w-full">
      <div className="cm-sfx text-[34px] leading-none sm:text-[46px]">{title}</div>
      <div className="cm-cap mt-2 max-w-[24ch] text-[14px] italic sm:text-base">{line}</div>
    </Cloud>
  </motion.div>
);

export const TeamBadge = ({ team, helpers, size = 48, tilt = 0 }: { team: SiteTeam; helpers: SiteHelpers; size?: number; tilt?: number }) => {
  const c = helpers.teamColour(team);
  return (
    <span
      className="cm-sfx relative inline-flex shrink-0 items-center justify-center rounded-full border-[3px] border-[#111] leading-none"
      style={{ width: size, height: size, background: c, color: textOn(c), fontSize: size * 0.42, boxShadow: `3px 3px 0 ${INK}`, transform: `rotate(${tilt}deg)` }}
      aria-hidden
    >
      <span className={`${isLight(c) ? "cm-dots" : "cm-dots-light"} absolute inset-0 rounded-full opacity-60`} />
      <span className="relative pt-[0.08em]">{team.short}</span>
    </span>
  );
};

/** Ink-bordered progress bar; scaleX so it never animates layout. */
export const InkBar = ({ value, colour, h = "h-3" }: { value: number; colour: string; h?: string }) => (
  <div className={`overflow-hidden border-[3px] border-[#111] bg-white ${h}`}>
    <motion.div
      className="h-full origin-left"
      style={{ background: colour }}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
      transition={{ type: "spring", stiffness: 120, damping: 20, delay: 0.25 }}
    />
  </div>
);

/* ── Player card ──────────────────────────────────────────────────────── */

export const PlayerFace = ({ p, helpers, initials = "text-5xl" }: { p: SitePlayer; helpers: SiteHelpers; initials?: string }) => (
  <>
    <div className="cm-dots absolute inset-0" />
    <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName={`cm-sfx !opacity-70 tracking-wider ${initials}`} />
  </>
);

export const PlayerCard = ({ p, helpers, i = 0 }: { p: SitePlayer; helpers: SiteHelpers; i?: number }) => {
  const team = p.state === "sold" ? helpers.teamColour(p.teamName) : null;
  const k = nameScale(p.name, 9);
  return (
    <motion.button
      type="button"
      onClick={() => helpers.openPlayer(p)}
      {...cardPop(i)}
      whileHover={hoverLift}
      whileTap={tapSink}
      className="cm-panel group flex min-w-0 flex-col bg-white text-left"
      aria-label={`${p.name}, #${p.auctionSerialNumber}, ${p.state === "sold" ? `sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : STATE_LABEL[p.state]}`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden border-b-4 border-[#111]" style={{ background: catColour(p.playerCategory) }}>
        <PlayerFace p={p} helpers={helpers} />
        <Burst fill={YELLOW} spikes={10} seed={p.auctionSerialNumber * 7} inner={0.7} shadow={INK} strokeWidth={3} className="absolute -left-1 -top-1 h-[50px] w-[50px] sm:h-[58px] sm:w-[58px]" style={{ transform: "rotate(-10deg)" }}>
          <span className="cm-sfx text-[16px] leading-none sm:text-[19px]">#{p.auctionSerialNumber}</span>
        </Burst>
        {p.playerCategory && (
          <span className="cm-caption absolute right-1.5 top-1.5 max-w-[60%] truncate text-[10px] sm:text-[11px]" style={{ background: "#fff", transform: "rotate(2deg)" }}>
            Cat. {p.playerCategory}
          </span>
        )}
        {p.state === "sold" && (
          <Burst fill={RED} spikes={12} seed={p.auctionSerialNumber + 40} inner={0.66} shadow={INK} strokeWidth={3} className="absolute -bottom-2 -right-2 h-[52px] w-[74px] sm:h-[60px] sm:w-[86px]" style={{ transform: "rotate(-8deg)" }}>
            <span className="cm-sfx cm-stroke-sm text-[17px] leading-none text-white sm:text-[20px]">Sold!</span>
          </Burst>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 px-2.5 pb-2 pt-2 sm:px-3">
        <div className="cm-sfx cm-clamp2 text-[21px] leading-[0.95] sm:text-[24px]">
          <span style={{ fontSize: `${Math.max(0.78, k)}em` }}>{p.name}</span>
        </div>
        {p.skill && <div className="cm-cap truncate text-[12px] uppercase text-[#333] sm:text-[13px]">{p.skill}</div>}
      </div>
      {team ? (
        <div className="border-t-[3px] border-[#111] px-2.5 py-1.5 sm:px-3" style={{ background: team, color: textOn(team) }}>
          <div className="cm-cap truncate text-[12px] uppercase leading-tight">{p.teamName}</div>
          <div className="cm-sfx text-[20px] leading-none">
            {helpers.formatPts(p.amtSold ?? 0)} <span className="text-[14px]">Pts</span>
          </div>
        </div>
      ) : (
        <div className={`border-t-[3px] border-[#111] px-2.5 py-1.5 sm:px-3 ${p.state === "unsold" ? "cm-hatch bg-[#d4d4d4]" : "bg-[#fff6c2]"}`}>
          <div className="cm-cap truncate text-[12px] uppercase leading-tight">{STATE_LABEL[p.state]}</div>
          <div className="cm-sfx text-[20px] leading-none">
            <span className="text-[14px]">Base</span> {helpers.formatPts(p.basePrice)} <span className="text-[14px]">Pts</span>
          </div>
        </div>
      )}
    </motion.button>
  );
};

export const PlayerGrid = ({ players, helpers }: { players: SitePlayer[]; helpers: SiteHelpers }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-4 xl:grid-cols-5">
    {players.map((p, i) => (
      <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
    ))}
  </div>
);

/* ── Character profile (the player panel) ─────────────────────────────── */

const Outcome = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => {
  if (p.state === "sold") {
    const c = helpers.teamColour(p.teamName);
    return (
      <div className="cm-panel-sm flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4" style={{ background: c }}>
        <div className={`${isLight(c) ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
        <ActionLines colour={isLight(c) ? "rgba(17,17,17,0.12)" : "rgba(255,255,255,0.22)"} count={44} seed={p.auctionSerialNumber} inner={[22, 34]} />
        <Burst fill={YELLOW} spikes={14} seed={p.auctionSerialNumber + 9} inner={0.68} shadow={INK} className="relative h-[78px] w-[112px] shrink-0 sm:h-[92px] sm:w-[132px]" style={{ transform: "rotate(-7deg)" }}>
          <span className="cm-sfx text-[12px] leading-none sm:text-[14px]" style={{ color: INK }}>
            Ka-boom!
          </span>
          <span className="cm-sfx cm-stroke-sm text-[28px] leading-none text-white sm:text-[34px]">Sold!</span>
        </Burst>
        <div className="relative min-w-0">
          <div className="cm-caption text-[10px] sm:text-[11px]" style={{ background: "#fff" }}>
            Signed by
          </div>
          <div className={`cm-sfx cm-clamp2 mt-1 text-[24px] leading-[0.95] sm:text-[30px] ${isLight(c) ? "" : "cm-stroke-sm text-white"}`}>{p.teamName}</div>
          <div className="cm-sfx mt-1 text-[26px] leading-none sm:text-[32px]" style={{ color: isLight(c) ? RED : YELLOW, textShadow: isLight(c) ? undefined : `2px 2px 0 ${INK}` }}>
            {helpers.formatPts(p.amtSold ?? 0)} <span className="text-[16px] sm:text-[18px]">Pts</span>
          </div>
        </div>
      </div>
    );
  }
  if (p.state === "unsold") {
    return (
      <div className="cm-panel-sm cm-hatch flex items-center gap-3 bg-[#d4d4d4] px-3 py-3 sm:px-4">
        <Cloud fill="#f4f4f5" bumps={9} seed={p.auctionSerialNumber} className="h-[80px] w-[150px] shrink-0">
          <span className="cm-cap text-[22px] italic leading-none text-[#3f3f46]">...unsold</span>
        </Cloud>
        <div className="cm-cap min-w-0 text-[14px]">
          No takers this round.
          <div className="cm-sfx mt-1 text-[22px] leading-none">
            Base {helpers.formatPts(p.basePrice)} <span className="text-[15px]">Pts</span>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="cm-panel-sm flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4" style={{ background: YELLOW }}>
      <div className="cm-dots cm-fade-tl absolute inset-0" />
      <span className="cm-caption relative text-[12px]" style={{ background: "#fff", transform: "rotate(-2deg)" }}>
        To be continued...
      </span>
      <div className="relative min-w-0">
        <div className="cm-sfx text-[26px] leading-none">Yet to bid!</div>
        <div className="cm-cap text-[14px]">
          Opens at <span className="cm-sfx text-[20px]">{helpers.formatPts(p.basePrice)} Pts</span>
        </div>
      </div>
    </div>
  );
};

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const styles = p ? ([["Batting", p.battingStyle], ["Bowling", p.bowlingStyle]] as const).filter(([, v]) => v) : [];
  // With no styles or form (common on real players), the outcome moves up beside the photo
  // so the profile has no empty panel slot.
  const hasDetails = !!p && (styles.length > 0 || !!p.form);
  return (
  <AnimatePresence>
    {p && (
      <motion.div
        key="backdrop"
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#111]/60 p-0 sm:items-center sm:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.18 } }}
        onClick={() => helpers.openPlayer(null)}
      >
        <div className="cm-dots-light pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <motion.div
          key={p._id}
          role="dialog"
          aria-modal="true"
          aria-label={`${p.name}, player profile`}
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.6, rotate: -4, y: 40 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, rotate: 2, y: 30, transition: { duration: 0.18 } }}
          transition={{ type: "spring", stiffness: 380, damping: 20 }}
          className="cm-paper relative max-h-[92vh] w-full max-w-[760px] overflow-y-auto border-4 border-b-0 border-[#111] p-3 pb-6 sm:border-b-4 sm:p-5"
          style={{ boxShadow: `10px 10px 0 ${INK}` }}
        >
          <div className="mb-3 flex items-start justify-between gap-3 pr-1">
            <span className="cm-caption text-[11px] sm:text-[12px]" style={{ transform: "rotate(-1.5deg)" }}>
              Character profile · No. {p.auctionSerialNumber}
            </span>
            <button
              type="button"
              onClick={() => helpers.openPlayer(null)}
              aria-label="Close player profile"
              className="cm-chip cm-sfx -mt-1 flex h-11 w-11 shrink-0 items-center justify-center bg-white text-[24px] leading-none"
              style={{ background: RED, color: "#fff" }}
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[230px_minmax(0,1fr)] sm:gap-5">
            <div className="row-span-1 sm:row-span-2">
              <div className="cm-photo aspect-[4/5] w-full" style={{ background: catColour(p.playerCategory), transform: "rotate(-2deg)" }}>
                <PlayerFace p={p} helpers={helpers} initials="text-5xl sm:text-8xl" />
              </div>
            </div>
            <div className="cm-panel min-w-0 px-3 py-3 sm:px-5 sm:py-4" style={{ background: RED }}>
              <Rays a={RED} b="#f6612e" cx="0%" cy="100%" spin={motionOn} />
              <div className="cm-dots-big cm-fade-br absolute inset-0" />
              <div className="relative">
                {(p.playerCategory || p.skill) && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {p.playerCategory && (
                      <span className="cm-panel-sm cm-cap px-1.5 py-0.5 text-[11px] uppercase" style={{ background: catColour(p.playerCategory), boxShadow: `2px 2px 0 ${INK}` }}>
                        Cat. {p.playerCategory}
                      </span>
                    )}
                    {p.skill && (
                      <span className="cm-panel-sm cm-cap bg-white px-1.5 py-0.5 text-[11px] uppercase" style={{ boxShadow: `2px 2px 0 ${INK}` }}>
                        {p.skill}
                      </span>
                    )}
                  </div>
                )}
                <h2
                  className="cm-sfx cm-stroke text-white"
                  style={{ fontSize: `calc(clamp(1.9rem, 5vw, 3.4rem) * ${nameScale(p.name, 9)})`, lineHeight: 0.95, overflowWrap: "anywhere" }}
                >
                  {p.name}
                </h2>
                {joinParts([p.age ? `${p.age} yrs` : null, p.city]) && (
                  <div className="cm-cap mt-2 text-[13px] text-white sm:text-[15px]" style={{ textShadow: `1.5px 1.5px 0 ${INK}` }}>
                    {joinParts([p.age ? `${p.age} yrs` : null, p.city])}
                  </div>
                )}
              </div>
            </div>
            {!hasDetails && (
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <Outcome p={p} helpers={helpers} />
              </div>
            )}
            {hasDetails && (
              <div className="col-span-2 grid min-w-0 content-start gap-3 sm:col-span-1">
                {styles.length > 0 && (
                  <dl className={`cm-panel-sm grid bg-white text-[13px] sm:text-[14px] ${styles.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {styles.map(([label, v], i) => (
                      <div key={label} className={`min-w-0 px-3 py-2 ${i === 0 && styles.length > 1 ? "border-r-[3px] border-[#111]" : ""}`}>
                        <dt className="cm-cap text-[10px] uppercase tracking-wider text-[#444]">{label}</dt>
                        <dd className="cm-cap">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {p.form && (
                  <div className="pb-6">
                    <Speech tail="left" className="text-[15px] sm:text-[17px]">
                      <span className="cm-cap block text-[10px] uppercase tracking-wider text-[#555]">Recent form</span>
                      {p.form}!
                    </Speech>
                  </div>
                )}
              </div>
            )}
          </div>
          {hasDetails && (
            <div className="mt-4">
              <Outcome p={p} helpers={helpers} />
            </div>
          )}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
  );
};

export { seedOf };
