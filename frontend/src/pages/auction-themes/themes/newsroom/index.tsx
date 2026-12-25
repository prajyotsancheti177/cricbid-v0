import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Team } from "@/types/auction";
import type { OverlayProps, RoomProps, ThemeModule } from "../../contract";
import { RollingNumber, useTransparentPage } from "../../kit";
import {
  BidWire,
  EASE,
  EASE_OUT,
  LiveBug,
  LowerThird,
  Monitor,
  PriceDesk,
  PurseRow,
  Stage,
  Studio,
  Ticker,
  inkOn,
  useNewsFonts,
  type Ctx,
} from "./parts";
import { StreamSting, Sting } from "./sting";

/**
 * NEWSROOM — a 24-hour news channel covering the auction as breaking news.
 * Red / paper-white / charcoal, Barlow Condensed headlines, a LIVE bug with a
 * clock, a stacked lower third and an always-running ticker of purses.
 */

const useNarrow = (px = 768) => {
  const q = `(max-width: ${px - 1}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return narrow;
};

const rootClass = (motionOn: boolean) => `th-newsroom ${motionOn ? "" : "nr-still"}`;

/* ── Between lots: the "so far" desk ──────────────────────────────────── */

const BetweenDesk = ({ model, helpers, settings, figureEm = 8 }: Ctx & { figureEm?: number }) => {
  const spent = model.teams.reduce((s, t) => s + (t.totalSpent ?? 0), 0);
  const richest = model.teams.reduce<Team | null>((best, t) => (!best || (t.remainingBudget ?? 0) > (best.remainingBudget ?? 0) ? t : best), null);
  const rc = helpers.teamColour(richest);
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
      <span className="nr-tab nr-tab--dark h-[2em] text-[1.05em]">Auction so far</span>
      <div className="mt-[0.4em] border-t-[0.2em] border-[var(--nr-red)] bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.015))] px-[0.5em]">
        <div className="flex items-baseline gap-[0.25em]">
          <RollingNumber value={spent} motionOn={settings.motionOn} className="nr-cond nr-tnum font-black leading-[0.92] tracking-[-0.02em]" style={{ fontSize: `${figureEm}em` }} />
          <span className="nr-cond font-extrabold uppercase text-[var(--nr-red)]" style={{ fontSize: `${figureEm * 0.22}em` }}>
            Pts spent
          </span>
        </div>
      </div>
      {richest && (
        <div className="mt-[0.2em] flex h-[3em] items-stretch">
          <div className="nr-cond flex shrink-0 items-center bg-[var(--nr-ink)] px-[0.8em] text-[0.95em] font-bold uppercase tracking-[0.12em] text-white/80">Deepest pocket</div>
          <div className="flex w-[0.4em] shrink-0" style={{ background: rc }} />
          <div className="nr-cond flex min-w-0 flex-1 items-center justify-between gap-[0.6em] bg-[var(--nr-paper)] px-[0.7em] text-[1.35em] font-extrabold uppercase text-[var(--nr-ink)]">
            <span className="truncate">{richest.name}</span>
            <span className="nr-tnum shrink-0">{helpers.formatPts(richest.remainingBudget ?? 0)}</span>
          </div>
        </div>
      )}
      <div className="mt-[1.4em] border-l-[0.3em] border-[var(--nr-red)] pl-[0.8em]">
        <div className="nr-cond text-[0.95em] font-bold uppercase tracking-[0.2em] text-[var(--nr-red)]">{model.notice ? "Desk update" : "Coming up"}</div>
        <div className="nr-cond mt-[0.2em] text-[2.1em] font-extrabold uppercase leading-[1.02]">{model.notice ?? "Bidding resumes in a moment"}</div>
      </div>
    </motion.div>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const TeamTile = ({ team, ctx, host }: { team: Team; ctx: Ctx; host: RoomProps["host"] }) => {
  const { model, helpers, settings } = ctx;
  const st = helpers.teamStatus(team);
  const c = helpers.teamColour(team);
  const { leading, warn, label } = statusOf(team, ctx);
  const inner = (
    <>
      <span className="absolute inset-x-0 top-0 h-[0.25em]" style={{ background: c }} />
      {leading && model.pulse && settings.motionOn && (
        <motion.span key={model.pulse.key} className="pointer-events-none absolute inset-0" style={{ background: c }} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      )}
      <div className="relative flex items-center gap-[0.6em] px-[0.8em] pt-[0.85em]">
        <img src={helpers.teamLogo(team)} alt="" className="h-[2.3em] w-[2.3em] shrink-0 rounded-full bg-white/90 object-cover" />
        <div className="nr-cond min-w-0 flex-1 truncate text-[1.25em] font-extrabold uppercase leading-none">{team.name}</div>
        {leading && !host.isHost && <span className="nr-tab nr-tab--red h-[1.6em] text-[0.8em]">Leading</span>}
      </div>
      <div className="relative flex items-baseline justify-between gap-[0.5em] px-[0.8em] pt-[0.55em]">
        <span className="nr-cond nr-tnum text-[1.55em] font-extrabold leading-none">
          {helpers.formatPts(team.remainingBudget ?? 0)}
          <span className={`ml-[0.25em] text-[0.55em] font-bold tracking-[0.1em] ${leading ? "text-black/50" : "text-white/50"}`}>PTS LEFT</span>
        </span>
        <span className={`nr-cond nr-tnum text-[0.95em] font-bold uppercase tracking-[0.08em] ${leading ? "text-black/60" : "text-white/60"}`}>{st.slotsLeft} slots</span>
      </div>
      <div className={`relative mx-[0.8em] mb-[0.8em] mt-[0.5em] h-[0.25em] ${leading ? "bg-black/10" : "bg-white/10"}`}>
        <div className="h-full origin-left transition-transform duration-700" style={{ background: c, transform: `scaleX(${Math.max(0, Math.min(1, st.purseShare))})` }} />
      </div>
      {host.isHost && (
        <div
          className="nr-cond nr-tnum relative mt-auto flex h-[2.3em] items-center justify-between px-[0.8em] text-[1.05em] font-extrabold uppercase tracking-[0.06em]"
          style={
            leading
              ? { background: "var(--nr-red)", color: "#fff" }
              : warn
                ? { background: "rgba(255,255,255,0.06)", color: "#fca5a5" }
                : { background: c, color: inkOn(c) }
          }
        >
          <span>{label}</span>
          {!leading && !warn && <span className="text-[0.8em] opacity-70">Tap to bid</span>}
        </div>
      )}
    </>
  );
  const cls = `relative flex flex-col overflow-hidden text-left ${leading ? "bg-[var(--nr-paper)] text-[var(--nr-ink)]" : "bg-[rgba(20,22,28,0.82)] text-white"} shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]`;
  if (host.isHost) {
    return (
      <button
        type="button"
        onClick={() => host.bid(String(team._id))}
        className={`${cls} transition-transform active:scale-[0.97] ${warn && !leading ? "opacity-60" : ""} hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nr-red)]`}
        aria-label={`${team.name}: ${label}`}
      >
        {inner}
      </button>
    );
  }
  return <div className={cls}>{inner}</div>;
};

const statusOf = (team: Team, ctx: Ctx) => {
  const st = ctx.helpers.teamStatus(team);
  const leading = st.leading && ctx.model.currentBid > 0;
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const label = leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${ctx.helpers.formatPts(st.nextBid)}`;
  return { leading, warn, label };
};

/** Wide-screen purse list; each row is the bid button on the host's screen. */
const TeamRow = ({ team, ctx, host }: { team: Team; ctx: Ctx; host: RoomProps["host"] }) => {
  const { model, helpers, settings } = ctx;
  const c = helpers.teamColour(team);
  const { leading, warn, label } = statusOf(team, ctx);
  const aside = host.isHost ? (
    <span
      className="nr-cond nr-tnum ml-[0.2em] flex h-full w-[6.4em] shrink-0 items-center justify-center text-[0.95em] font-extrabold uppercase tracking-[0.04em]"
      style={leading ? { background: "var(--nr-red)", color: "#fff" } : warn ? { background: "rgba(255,255,255,0.06)", color: "#fca5a5" } : { background: c, color: inkOn(c) }}
    >
      {label}
    </span>
  ) : undefined;
  const body = (
    <div className="relative">
      {leading && model.pulse && settings.motionOn && (
        <motion.span key={model.pulse.key} className="pointer-events-none absolute inset-0 z-[1]" style={{ background: c }} initial={{ opacity: 0.5 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      )}
      <PurseRow team={team} helpers={helpers} leading={leading} aside={aside} />
    </div>
  );
  if (!host.isHost) return body;
  return (
    <button
      type="button"
      onClick={() => host.bid(String(team._id))}
      aria-label={`${team.name}: ${label}`}
      className={`block w-full text-left transition-transform active:scale-[0.98] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--nr-red)] ${warn && !leading ? "opacity-60" : ""}`}
    >
      {body}
    </button>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useNewsFonts();
  const ctx: Ctx = { model, helpers, settings };
  const narrow = useNarrow();
  const p = model.player;
  return (
    <div
      className={`${rootClass(settings.motionOn)} nr-scroll fixed inset-0 overflow-y-auto overflow-x-hidden bg-[#0b0c10] text-white`}
      style={{ fontSize: "clamp(12px, 0.94vw, 22px)", paddingBottom: `calc(${host.dockHeight}px + 3.2em)` }}
    >
      <Studio fixed />
      <div className="relative z-10 mx-auto w-full max-w-[2300px] px-[1.2em] pt-[1.1em] md:px-[2.2em]">
        {/* header */}
        <header className="flex flex-wrap items-center justify-between gap-[0.8em]">
          <LiveBug tournament={model.tournamentName} compact={narrow} />
          <div className="nr-cond nr-tnum flex flex-wrap items-center gap-[0.4em] text-[0.95em] font-bold uppercase tracking-[0.12em]">
            {narrow && <span className="max-w-[16em] truncate text-white/80">{model.tournamentName}</span>}
            {model.category && model.category !== "All" && <span className="bg-white/10 px-[0.7em] py-[0.35em]">{model.category}</span>}
            {model.lot > 0 && <span className="bg-white/10 px-[0.7em] py-[0.35em]">Lot {model.lot}</span>}
            {model.viewerCount !== null && (
              <span className="bg-[var(--nr-paper)] px-[0.7em] py-[0.35em] text-[var(--nr-ink)]">{model.viewerCount} watching</span>
            )}
          </div>
        </header>

        {/* the wall */}
        <main className="mt-[1.3em] grid gap-[1.6em] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-[2em] xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.08fr)_minmax(0,0.8fr)]">
          <Monitor {...ctx} className="aspect-[4/5] w-full max-lg:mx-auto max-lg:max-h-[70vh] lg:aspect-auto lg:h-[min(54vh,36em)]" />
          <div className="flex min-w-0 flex-col justify-between gap-[1.4em]">
            {p ? <PriceDesk {...ctx} figureEm={narrow ? 6.4 : 9} /> : <BetweenDesk {...ctx} figureEm={narrow ? 5 : 7} />}
            {p && settings.bidFeed && <BidWire {...ctx} rows={narrow ? 3 : 3} />}
          </div>
          <div className="hidden min-w-0 xl:block">
            <div className="mb-[0.5em] flex items-center gap-[0.6em]">
              <span className="nr-tab nr-tab--red h-[1.8em] text-[0.95em]">Purse watch</span>
              <span className="h-px flex-1 bg-white/15" />
              {host.isHost && <span className="nr-cond text-[0.85em] font-bold uppercase tracking-[0.14em] text-white/50">Tap to bid</span>}
            </div>
            <div className="space-y-[0.3em]">
              {model.teams.map((t) => (
                <TeamRow key={t._id} team={t} ctx={ctx} host={host} />
              ))}
            </div>
          </div>
        </main>

        <div className="mt-[1.4em]">
          <LowerThird {...ctx} priceBox={false} headEm={narrow ? 1.7 : 2.4} maxChars={narrow ? 26 : 52} />
        </div>

        {/* purse watch as tiles below xl */}
        <section className="mt-[1.8em] xl:hidden">
          <div className="mb-[0.7em] flex items-center gap-[0.7em]">
            <span className="nr-tab nr-tab--red h-[1.8em] text-[0.95em]">Purse watch</span>
            <span className="h-px flex-1 bg-white/15" />
            {host.isHost && <span className="nr-cond text-[0.9em] font-bold uppercase tracking-[0.14em] text-white/50">Tap a team to bid</span>}
          </div>
          <div className="grid grid-cols-2 gap-[0.6em] sm:grid-cols-4">
            {model.teams.map((t) => (
              <TeamTile key={t._id} team={t} ctx={ctx} host={host} />
            ))}
          </div>
        </section>
      </div>

      {/* ticker, pinned above the host dock */}
      <div className="fixed inset-x-0 z-[61] h-[2.5em] text-[1.05em] shadow-[0_-0.5em_1.2em_rgba(0,0,0,0.5)]" style={{ bottom: host.dockHeight }}>
        <Ticker {...ctx} />
      </div>

      <Sting ctx={ctx} stack={narrow} className="fixed inset-x-0 top-0 z-[60]" style={{ bottom: `calc(${host.dockHeight}px + 2.625em)` }} />
    </div>
  );
};

/* ── Fullscreen (1920×1080) ───────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useNewsFonts();
  const ctx: Ctx = { model, helpers, settings };
  const p = model.player;
  return (
    <div className={`${rootClass(settings.motionOn)} fixed inset-0 overflow-hidden bg-black text-white`}>
      <Stage className="overflow-hidden">
        <Studio />
        {/* top rail */}
        <div className="absolute left-[3.2em] right-[3.2em] top-[2.2em] flex items-center justify-between">
          <LiveBug tournament={model.tournamentName} />
          <div className="nr-cond nr-tnum flex items-center gap-[0.4em] text-[1.05em] font-bold uppercase tracking-[0.12em]">
            {model.category && model.category !== "All" && <span className="bg-white/10 px-[0.8em] py-[0.45em]">{model.category}</span>}
            {model.lot > 0 && <span className="bg-white/10 px-[0.8em] py-[0.45em]">Lot {model.lot}</span>}
            {model.viewerCount !== null && <span className="bg-[var(--nr-paper)] px-[0.8em] py-[0.45em] text-[var(--nr-ink)]">{model.viewerCount} watching</span>}
          </div>
        </div>

        <Monitor {...ctx} className="!absolute left-[3.2em] top-[6.8em] h-[30.4em] w-[29em]" />

        <div className="absolute left-[35.4em] top-[6.8em] flex h-[30.4em] w-[33.4em] flex-col justify-between">
          {p ? <PriceDesk {...ctx} figureEm={9} /> : <BetweenDesk {...ctx} figureEm={8} />}
          {p && settings.bidFeed && <BidWire {...ctx} rows={3} />}
        </div>

        <div className="absolute right-[3.2em] top-[6.8em] w-[21.4em]">
          <div className="mb-[0.5em] flex items-center gap-[0.6em]">
            <span className="nr-tab nr-tab--red h-[1.8em] text-[0.95em]">Purse watch</span>
            <span className="h-px flex-1 bg-white/15" />
          </div>
          <div className="space-y-[0.32em]">
            {model.teams.slice(0, 8).map((t) => (
              <PurseRow key={t._id} team={t} helpers={helpers} leading={model.currentBid > 0 && model.leadingTeam?._id === t._id} />
            ))}
          </div>
        </div>

        <div className="absolute bottom-[3.9em] left-[3.2em] right-[3.2em]">
          <LowerThird {...ctx} priceBox={false} headEm={2.6} maxChars={50} />
        </div>

        <div className="absolute inset-x-0 bottom-0 z-[30] h-[2.7em] text-[1.2em]">
          <Ticker {...ctx} />
        </div>

        <Sting ctx={ctx} className="absolute inset-x-0 top-0 bottom-[3.24em] z-[25]" />
      </Stage>
    </div>
  );
};

/* ── Stream (1920×1080, transparent) ──────────────────────────────────── */

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useNewsFonts();
  const ctx: Ctx = { model, helpers, settings };
  const p = model.player;
  const m = model.moment;
  const cd = model.countdown;
  return (
    <div className={`${rootClass(settings.motionOn)} fixed inset-0 overflow-hidden text-white`}>
      <Stage>
        {/* corner bugs */}
        <div className="absolute left-[2.8em] top-[2.4em]">
          <LiveBug tournament={model.tournamentName} />
        </div>
        <AnimatePresence>
          {p && !m && (
            <motion.div
              key="tr"
              className="nr-cond nr-tnum absolute right-[2.8em] top-[2.4em] flex h-[3em] items-stretch text-[1.05em] font-bold uppercase tracking-[0.12em]"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              {model.category && model.category !== "All" && <span className="flex items-center bg-[rgba(17,19,24,0.92)] px-[0.9em]">{model.category}</span>}
              {cd && (
                <span className={`flex items-center px-[0.9em] ${cd.secondsLeft <= 5 ? "bg-[var(--nr-red)]" : "bg-[rgba(17,19,24,0.92)]"}`}>{cd.secondsLeft}s</span>
              )}
              {model.viewerCount !== null && <span className="flex items-center bg-[var(--nr-paper)] px-[0.9em] text-[var(--nr-ink)]">{model.viewerCount} watching</span>}
            </motion.div>
          )}
        </AnimatePresence>

        {/* the lower third */}
        <AnimatePresence mode="wait">
          {!m && (
            <motion.div
              key={p ? `lot-${model.playerKey}` : "between"}
              className="absolute bottom-[4.6em] left-[2.8em] right-[2.8em]"
              initial={settings.motionOn ? { opacity: 0, y: 40 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40, transition: { duration: 0.25, ease: EASE } }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <LowerThird {...ctx} photo priceBox headEm={3} maxChars={36} />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-0 z-[30] h-[2.7em] text-[1.2em]">
          <Ticker {...ctx} />
        </div>

        <StreamSting ctx={ctx} />
      </Stage>
    </div>
  );
};

const theme: ThemeModule = { Room, Fullscreen, Stream };
export default theme;
