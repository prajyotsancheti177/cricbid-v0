import { motion } from "framer-motion";
import { PlayerPhoto, RollingNumber } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteThemeModule, SiteTournament } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import {
  BackTab,
  EASE_OUT,
  Figure,
  FillBar,
  Logo,
  NoSignal,
  PlayerCard,
  STATUS_TAB,
  Shell,
  Slug,
  Strap,
  TeamBadge,
  TeamCard,
  catLabel,
  inkOn,
  rise,
} from "./parts";
import Register from "./register";

/**
 * NEWSROOM: the public pages as CricBid 24's auction desk. Every page title is
 * a lower third, every photo sits in a studio monitor, the masthead carries a
 * LIVE bug and clock, and an auction wire ticks under it. Red / paper / charcoal,
 * Barlow Condensed headlines — the same channel as the newsroom auction room.
 */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Day / month / year / time of an ISO date, or null when there is no (valid) date. */
const dateParts = (iso: string) => {
  const d = new Date(iso || "");
  if (!iso || Number.isNaN(+d)) return null;
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    year: d.getFullYear(),
    time: d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase(),
  };
};

/** Sort key for an auction date; undated tournaments go last (upcoming) or first-from-bottom (completed). */
const when = (iso: string, missing: number) => {
  const n = +new Date(iso || "");
  return iso && !Number.isNaN(n) ? n : missing;
};

const hostLine = (t: SiteTournament) => (t.hostName ? `Host ${t.hostName}` : "");

/* ── Tournaments ──────────────────────────────────────────────────────── */

const CategoryChips = ({ t, light = false }: { t: SiteTournament; light?: boolean }) => {
  const cats = t.playerCategories.filter(Boolean);
  if (!cats.length) return null;
  return (
  <div className="flex flex-wrap gap-1">
    {cats.map((c) => (
      <span
        key={c}
        className={`sn-cond px-2 py-0.5 text-[13px] font-bold uppercase tracking-[0.1em] ${light ? "bg-[var(--sn-ink)] text-white" : "bg-white/[0.08] text-white/85 ring-1 ring-inset ring-white/10"}`}
      >
        {catLabel(c)}
      </span>
    ))}
  </div>
  );
};

const MiniStat = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0 bg-[rgba(20,22,28,0.9)] px-3 py-2">
    <div className="sn-cond truncate text-[12px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</div>
    <div className="sn-cond sn-tnum truncate text-[20px] font-extrabold leading-tight">{value}</div>
  </div>
);

/** The live tournament: the lead story with the monitor on the left. */
const LeadStory = ({ t, helpers, motionOn }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean }) => {
  const d = dateParts(t.auctionDate);
  const soldShare = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <motion.button
      type="button"
      {...rise(1)}
      onClick={() => helpers.go.tournament(t._id)}
      className="sn-focus group grid w-full min-w-0 overflow-hidden bg-[rgba(17,19,24,0.92)] text-left ring-1 ring-inset ring-white/10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      aria-label={`${t.name}, auction live now. Open tournament`}
    >
      {/* the monitor: running total on screen */}
      <div className="sn-monitor sn-stripes relative flex min-h-[230px] flex-col justify-between p-4 sm:min-h-[300px] sm:p-6">
        <span className="sn-bracket tl" />
        <span className="sn-bracket tr" />
        <span className="sn-bracket bl" />
        <span className="sn-bracket br" />
        <div className="relative z-[5] flex flex-wrap items-center gap-1.5">
          <span className="sn-tab sn-tab--red h-8 text-[17px]">
            <span className="sn-dot text-white" /> Live now
          </span>
          <span className="sn-tab sn-tab--paper sn-tnum h-7 text-[14px]">{d ? `${d.day} ${d.month} · ${d.time}` : helpers.formatDate(t.auctionDate)}</span>
        </div>
        <div className="relative z-[5]">
          <div className="sn-cond text-[14px] font-bold uppercase tracking-[0.2em] text-white/70">Spent so far</div>
          <div className="flex items-baseline gap-2">
            <RollingNumber value={t.totalSpent} motionOn={motionOn} className="sn-cond sn-tnum text-[clamp(3.6rem,11vw,6.6rem)] font-black leading-[0.9] tracking-[-0.02em]" />
            <span className="sn-cond text-[clamp(1.1rem,3vw,1.6rem)] font-extrabold uppercase text-[var(--sn-red-soft)]">Pts</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="sn-cond sn-tnum shrink-0 text-[16px] font-extrabold uppercase tracking-[0.06em]">
              {t.soldCount} / {t.playerCount} sold
            </span>
            <FillBar share={soldShare} colour="var(--sn-red)" className="h-1.5 flex-1" />
          </div>
        </div>
        <div className="sn-scan pointer-events-none absolute inset-0 opacity-30" />
      </div>
      {/* the story */}
      <div className="flex min-w-0 flex-col p-4 sm:p-6">
        <span className="sn-tab sn-tab--dark h-8 self-start text-[16px] ring-1 ring-white/15">Breaking</span>
        <h2 className="sn-headbar break-words px-3 pb-1 pt-3 text-[clamp(2rem,5vw,3.4rem)]">{t.name}</h2>
        {joinParts([placeOf(t), hostLine(t)]) && <div className="sn-subbar break-words px-3 py-2 text-[15px]">{joinParts([placeOf(t), hostLine(t)])}</div>}
        <div className="mt-4 grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-4">
          <MiniStat label="Teams" value={String(t.noOfTeams)} />
          <MiniStat label="Budget / team" value={helpers.formatPts(t.totalBudget)} />
          <MiniStat label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
          <MiniStat label="Registered" value={String(t.playerCount)} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <CategoryChips t={t} />
          <span className="sn-cond inline-flex h-11 items-center gap-2 bg-[var(--sn-red)] px-4 text-[17px] font-extrabold uppercase italic tracking-[0.06em] text-white transition-transform group-hover:translate-x-1">
            Go to coverage
            <svg viewBox="0 0 10 10" className="h-3 w-3" fill="currentColor" aria-hidden>
              <path d="M3 0l5 5-5 5V0z" />
            </svg>
          </span>
        </div>
      </div>
    </motion.button>
  );
};

/** Any other tournament: a stacked lower third with a date block. */
const StoryCard = ({ t, helpers, i }: { t: SiteTournament; helpers: SiteHelpers; i: number }) => {
  const d = dateParts(t.auctionDate);
  const st = STATUS_TAB[t.status];
  const done = t.status === "completed";
  return (
    <motion.button
      type="button"
      {...rise(i + 2)}
      onClick={() => helpers.go.tournament(t._id)}
      className="sn-focus sn-lift group relative flex w-full min-w-0 items-stretch overflow-hidden bg-[rgba(17,19,24,0.9)] text-left ring-1 ring-inset ring-white/[0.08]"
      aria-label={`${t.name}, ${st.label}, auction ${helpers.formatDate(t.auctionDate)}. Open tournament`}
    >
      {/* date block */}
      <div className={`sn-cond flex w-[70px] shrink-0 flex-col items-center justify-center text-center sm:w-[92px] ${done ? "bg-[#2a2e36]" : "bg-[var(--sn-red)]"}`}>
        {d ? (
          <>
            <span className="sn-tnum text-[34px] font-black leading-none sm:text-[44px]">{d.day}</span>
            <span className="text-[16px] font-extrabold tracking-[0.12em] sm:text-[18px]">{d.month}</span>
            <span className="sn-tnum mt-0.5 text-[13px] font-bold text-white/80">{d.year}</span>
          </>
        ) : (
          <>
            <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-white/85">Date</span>
            <span className="text-[30px] font-black leading-none sm:text-[38px]">TBA</span>
          </>
        )}
      </div>
      <div className="min-w-0 flex-1 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`sn-tab ${st.tone} h-7 text-[14px] ${t.status === "upcoming" ? "ring-1 ring-white/20" : ""}`}>{st.label}</span>
          {joinParts([t.city, d?.time]) && (
            <span className="sn-cond text-[14px] font-bold uppercase tracking-[0.12em] text-white/65">{joinParts([t.city, d?.time])}</span>
          )}
        </div>
        <div className={`sn-headbar ${done ? "sn-headbar--grey" : ""} mt-1.5 break-words px-2.5 pb-1 pt-2.5 text-[clamp(1.45rem,3.4vw,1.9rem)]`}>{t.name}</div>
        {joinParts([hostLine(t), t.venue]) && <div className="sn-subbar truncate px-2.5 py-1.5 text-[14px]">{joinParts([hostLine(t), t.venue])}</div>}
        <div className="sn-cond sn-tnum mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[15px] font-bold uppercase tracking-[0.04em] sm:grid-cols-4">
          <span className="text-white/60">
            Teams <b className="text-white">{t.noOfTeams}</b>
          </span>
          <span className="text-white/60">
            Budget <b className="text-white">{helpers.formatPts(t.totalBudget)}</b>
          </span>
          <span className="text-white/60">
            Squad <b className="text-white">{t.minPlayersPerTeam}–{t.maxPlayersPerTeam}</b>
          </span>
          <span className="text-white/60">
            {done ? "Sold" : "Reg."} <b className="text-white">{done ? `${t.soldCount}/${t.playerCount}` : t.playerCount}</b>
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <CategoryChips t={t} />
          {done && (
            <span className="sn-cond sn-tnum shrink-0 text-[14px] font-bold uppercase tracking-[0.08em] text-white/70">{helpers.formatPts(t.totalSpent)} Pts spent</span>
          )}
        </div>
      </div>
      <span className="sn-hoverbar absolute inset-x-0 bottom-0 h-1 bg-[var(--sn-red)]" />
    </motion.button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const live = data.tournaments.filter((t) => t.status === "live");
  const upcoming = data.tournaments.filter((t) => t.status === "upcoming").sort((a, b) => when(a.auctionDate, Infinity) - when(b.auctionDate, Infinity));
  const done = data.tournaments.filter((t) => t.status === "completed").sort((a, b) => when(b.auctionDate, -Infinity) - when(a.auctionDate, -Infinity));
  const players = data.tournaments.reduce((s, t) => s + t.playerCount, 0);
  return (
    <Shell props={props} active="tournaments">
      <Strap
        tab="Tournament desk"
        headline="Every auction on the wire"
        sub={[plural(data.tournaments.length, "tournament"), `${live.length} live now`, `${upcoming.length} coming up`, `${players.toLocaleString("en-IN")} players registered`]}
      />
      {live.length > 0 && (
        <section className="mt-8" aria-labelledby="sn-live">
          <Slug id="sn-live" label="Live now" meta="Auction in progress" />
          <div className="space-y-3">
            {live.map((t) => (
              <LeadStory key={t._id} t={t} helpers={helpers} motionOn={motionOn} />
            ))}
          </div>
        </section>
      )}
      {upcoming.length > 0 && (
        <section className="mt-10" aria-labelledby="sn-up">
          <Slug id="sn-up" label="Coming up" tone="sn-tab--dark" meta={plural(upcoming.length, "auction")} />
          <div className="grid gap-3 lg:grid-cols-2">
            {upcoming.map((t, i) => (
              <StoryCard key={t._id} t={t} helpers={helpers} i={i} />
            ))}
          </div>
        </section>
      )}
      {done.length > 0 && (
        <section className="mt-10" aria-labelledby="sn-done">
          <Slug id="sn-done" label="Final results" tone="sn-tab--grey" meta={plural(done.length, "auction")} />
          <div className="grid gap-3 lg:grid-cols-2">
            {done.map((t, i) => (
              <StoryCard key={t._id} t={t} helpers={helpers} i={i + upcoming.length} />
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

/** "BREAKING: SOLD" — the record buy as the lead story. */
const BreakingSold = ({ p, helpers, motionOn }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean }) => {
  const c = helpers.teamColour(p.teamName);
  return (
    <motion.button
      type="button"
      {...rise(2)}
      onClick={() => helpers.openPlayer(p)}
      className="sn-focus group flex h-full w-full min-w-0 flex-col text-left"
      aria-label={`Breaking: ${p.name} sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts. Open player file`}
    >
      <div className="sn-monitor aspect-[16/11] w-full lg:aspect-auto lg:min-h-[300px] lg:flex-1">
        <div className="sn-zoom absolute inset-0">
          <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="sn-initials !opacity-100 text-[6rem]" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.3)_0%,rgba(0,0,0,0)_30%,rgba(0,0,0,0)_50%,rgba(8,4,6,0.9)_100%)]" />
        <div className="sn-scan absolute inset-0 opacity-25" />
        {motionOn && (
          <motion.div
            className="absolute inset-0 z-[5] bg-[var(--sn-red)]"
            initial={{ x: "-101%" }}
            animate={{ x: ["-101%", "0%", "0%", "101%"] }}
            transition={{ duration: 0.8, delay: 0.3, times: [0, 0.4, 0.5, 1], ease: [0.7, 0, 0.2, 1] }}
          />
        )}
        <span className="sn-bracket tl" />
        <span className="sn-bracket tr" />
        <div className="absolute left-3 top-3 z-[4] flex flex-col items-start gap-1">
          <span className="sn-tab sn-tab--red h-8 text-[17px]">Record buy</span>
          <span className="sn-tab sn-tab--paper sn-tnum h-6 text-[13px]">{joinParts([`#${String(p.auctionSerialNumber).padStart(2, "0")}`, p.skill])}</span>
        </div>
        <div className="absolute inset-x-3 bottom-3 z-[4]">
          <div className="sn-cond inline-flex items-center gap-2 bg-[var(--sn-red)] px-2 py-1 text-[15px] font-extrabold uppercase italic tracking-[0.08em] text-white">
            <span className="bg-white px-1.5 not-italic text-[var(--sn-red)]">Breaking</span>
            Sold
          </div>
          <div className="sn-cond break-words bg-[rgba(17,19,24,0.94)] px-2 pb-1 pt-1.5 text-[clamp(1.6rem,4.2vw,2.4rem)] font-extrabold uppercase leading-[0.95]">{p.name}</div>
        </div>
      </div>
      <div className="sn-cond flex h-12 items-stretch text-[18px] font-extrabold uppercase">
        <span className="w-2 shrink-0" style={{ background: c }} />
        <span className="flex min-w-0 flex-1 items-center bg-[var(--sn-paper)] px-3 text-[var(--sn-ink)]">
          <span className="truncate">{p.teamName}</span>
        </span>
        <span className="sn-tnum flex shrink-0 items-center gap-1 bg-[var(--sn-red)] px-3 text-[24px] font-black text-white">
          {helpers.formatPts(p.amtSold ?? 0)}
          <span className="text-[13px] font-bold">PTS</span>
        </span>
      </div>
    </motion.button>
  );
};

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const sold = data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0));
  const top = sold[0];
  const st = STATUS_TAB[t.status];
  const d = dateParts(t.auctionDate);
  const teams = [...data.teams].sort((a, b) => b.remainingBudget - a.remainingBudget);
  const perCat = (c: string) => data.players.filter((p) => p.playerCategory === c);
  const cats = t.playerCategories.filter(Boolean);
  const rateCols = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3", "md:grid-cols-4"][Math.min(cats.length, 4)];
  return (
    <Shell props={props} active="tournaments">
      <BackTab label="All tournaments" onClick={helpers.go.tournaments} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div className="min-w-0">
          <Strap
            tab={st.label}
            tone={st.tone}
            live={t.status === "live"}
            aside={
              <span className="sn-tab sn-tab--dark sn-tnum h-7 text-[14px] not-italic tracking-[0.1em] ring-1 ring-white/15">
                {d ? `Auction ${helpers.formatDate(t.auctionDate)} · ${d.time}` : "Auction date TBA"}
              </span>
            }
            headline={t.name}
            size="text-[clamp(2.2rem,6vw,4.4rem)]"
            sub={[placeOf(t), hostLine(t)]}
          />
          {/* the numbers desk */}
          <motion.div {...rise(1)} className="mt-6">
            <div className="flex items-end justify-between gap-3">
              <span className="sn-tab sn-tab--red h-8 text-[16px]">The numbers</span>
              <span className="sn-cond sn-tnum text-[14px] font-bold uppercase tracking-[0.14em] text-white/60">
                {t.soldCount} of {t.playerCount} sold
              </span>
            </div>
            <div className="border-t-4 border-[var(--sn-red)] bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(255,255,255,0.015))] px-3 pb-2 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <RollingNumber value={t.totalSpent} motionOn={motionOn} className="sn-cond sn-tnum text-[clamp(3.8rem,12vw,7.2rem)] font-black leading-[0.92] tracking-[-0.02em]" />
                <span className="sn-cond text-[clamp(1.1rem,3vw,1.7rem)] font-extrabold uppercase text-[var(--sn-red-soft)]">Pts spent</span>
              </div>
              <FillBar share={t.playerCount ? t.soldCount / t.playerCount : 0} colour="var(--sn-red)" className="mb-1 mt-2 h-1.5" />
            </div>
            <div className="mt-px grid grid-cols-2 gap-px sm:grid-cols-4">
              <Figure label="Teams" value={t.noOfTeams} />
              <Figure label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="Pts" />
              <Figure label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
              <Figure label="Sold / reg." value={`${t.soldCount}/${t.playerCount}`} />
            </div>
          </motion.div>
          <motion.div {...rise(2)} className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={helpers.go.players}
              className="sn-focus sn-cond group flex h-14 min-w-0 items-center justify-between gap-2 bg-[var(--sn-red)] px-4 text-[19px] font-extrabold uppercase italic tracking-[0.04em] text-white hover:brightness-110"
            >
              <span className="truncate"><span className="sm:hidden">Players</span><span className="hidden sm:inline">Player registry</span></span>
              <span className="sn-tnum shrink-0 bg-white px-1.5 text-[15px] not-italic text-[var(--sn-red)]">{data.players.length}</span>
            </button>
            <button
              type="button"
              onClick={helpers.go.teams}
              className="sn-focus sn-cond flex h-14 min-w-0 items-center justify-between gap-2 bg-[var(--sn-paper)] px-4 text-[19px] font-extrabold uppercase italic tracking-[0.04em] text-[var(--sn-ink)] hover:bg-white"
            >
              <span className="truncate">Teams</span>
              <span className="sn-tnum shrink-0 bg-[var(--sn-ink)] px-1.5 text-[15px] not-italic text-white">{data.teams.length}</span>
            </button>
          </motion.div>
        </div>
        {top ? (
          <BreakingSold p={top} helpers={helpers} motionOn={motionOn} />
        ) : (
          <NoSignal headline="No sales yet" sub="The first sale breaks here." />
        )}
      </div>

      {/* rate card */}
      {cats.length > 0 && (
      <section className="mt-10" aria-labelledby="sn-rate">
        <Slug id="sn-rate" label="Rate card" meta="Base price by category" />
        <div className={`grid gap-px bg-white/10 ${cats.length === 1 ? "grid-cols-1" : "grid-cols-2"} ${rateCols}`}>
          {cats.map((c, i) => {
            const ps = perCat(c);
            return (
              <motion.div key={c} {...rise(i)} className="relative min-w-0 bg-[rgba(17,19,24,0.94)] p-4">
                {c === "Icon" && <span className="absolute inset-x-0 top-0 h-1 bg-[var(--sn-red)]" />}
                <div className="sn-cond text-[15px] font-extrabold uppercase tracking-[0.14em] text-white/70">{catLabel(c, true)}</div>
                <div className="sn-cond sn-tnum mt-1 text-[clamp(2rem,5vw,2.8rem)] font-black leading-none">
                  {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                  <span className="ml-1 text-[15px] font-bold text-[var(--sn-red-soft)]">PTS</span>
                </div>
                <div className="sn-cond sn-tnum mt-2 text-[14px] font-bold uppercase tracking-[0.08em] text-white/60">
                  {ps.length} players · {ps.filter((p) => p.state === "sold").length} sold
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-8">
        {/* top buys as a wire */}
        <section aria-labelledby="sn-top" className="min-w-0">
          <Slug id="sn-top" label="Top buys" meta="Biggest sales" />
          {sold.length ? (
            <ol className="space-y-1">
              {sold.slice(0, 6).map((p, i) => {
                const c = helpers.teamColour(p.teamName);
                return (
                  <motion.li key={p._id} {...rise(i)}>
                    <button
                      type="button"
                      onClick={() => helpers.openPlayer(p)}
                      className={`sn-focus group flex h-16 w-full min-w-0 items-stretch text-left ${i === 0 ? "bg-white/[0.1]" : "bg-[rgba(20,22,28,0.88)]"} ring-1 ring-inset ring-white/[0.07] hover:bg-white/[0.12]`}
                      aria-label={`${p.name}, sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts`}
                    >
                      <span className="w-1.5 shrink-0" style={{ background: c }} />
                      <span className="sn-cond sn-tnum flex w-10 shrink-0 items-center justify-center text-[22px] font-black text-white/45">{i + 1}</span>
                      <span className="sn-monitor h-full w-14 shrink-0">
                        <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="sn-initials !opacity-100 text-[1.3rem]" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col justify-center px-3">
                        <span className="sn-cond truncate text-[19px] font-extrabold uppercase leading-none">{p.name}</span>
                        <span className="sn-cond mt-1 truncate text-[14px] font-semibold uppercase tracking-[0.08em] text-white/60">
                          {joinParts([p.teamName, p.skill])}
                        </span>
                      </span>
                      <span className="sn-cond sn-tnum flex shrink-0 items-center pr-3 text-[22px] font-black">{helpers.formatPts(p.amtSold ?? 0)}</span>
                    </button>
                  </motion.li>
                );
              })}
            </ol>
          ) : (
            <NoSignal headline="No sales yet" sub="Top buys appear once the hammer falls." />
          )}
        </section>

        {/* teams as purse watch */}
        <section aria-labelledby="sn-purse" className="min-w-0">
          <Slug id="sn-purse" label="Purse watch" tone="sn-tab--dark" meta={`${plural(data.teams.length, "team")}`} />
          <ul className="space-y-1">
            {teams.map((tm, i) => {
              const c = helpers.teamColour(tm);
              return (
                <motion.li key={tm._id} {...rise(i)}>
                  <button
                    type="button"
                    onClick={() => helpers.go.team(tm._id)}
                    className="sn-focus flex h-16 w-full min-w-0 items-center gap-3 bg-[rgba(20,22,28,0.88)] pr-3 text-left ring-1 ring-inset ring-white/[0.07] hover:bg-white/[0.1]"
                    aria-label={`${tm.name}, ${helpers.formatPts(tm.remainingBudget)} Pts left`}
                  >
                    <span className="h-full w-1.5 shrink-0" style={{ background: c }} />
                    <TeamBadge team={tm} helpers={helpers} size={38} />
                    <span className="min-w-0 flex-1">
                      <span className="sn-cond block truncate text-[19px] font-extrabold uppercase leading-none">{tm.name}</span>
                      <FillBar share={squadFill(tm)} colour={c} className="mt-2 h-1" />
                    </span>
                    <span className="text-right">
                      <span className="sn-cond sn-tnum block text-[21px] font-extrabold leading-none">{helpers.formatPts(tm.remainingBudget)}</span>
                      <span className="sn-cond sn-tnum mt-1 block text-[12px] font-bold uppercase tracking-[0.1em] text-white/60">
                        {tm.players.length}/{tm.maxPlayersPerTeam} squad
                      </span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </section>
      </div>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const STATES = ["all", "sold", "unsold", "remaining"] as const;

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const t = data.tournament;
  const clear = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  const all = data.players;
  return (
    <Shell props={props} active="players">
      <Strap
        tab="Player registry"
        headline={`${all.length} players on the register`}
        sub={[
          t.name,
          `${all.filter((p) => p.state === "sold").length} sold`,
          `${all.filter((p) => p.state === "unsold").length} unsold`,
          `${all.filter((p) => p.state === "remaining").length} yet to bid`,
        ]}
      />

      {/* the search desk */}
      <motion.div {...rise(1)} className="mt-6">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex h-12 min-w-0 flex-1 items-stretch bg-[var(--sn-paper)] text-[var(--sn-ink)] focus-within:shadow-[0_0_0_2px_#fff,0_0_0_5px_var(--sn-red)]">
            <span className="sn-cond flex shrink-0 items-center bg-[var(--sn-red)] px-3 text-[15px] font-extrabold uppercase italic tracking-[0.08em] text-white">Search</span>
            <input
              type="search"
              value={f.query}
              onChange={(e) => f.setQuery(e.target.value)}
              placeholder="Name, skill, city, team or serial"
              aria-label="Search players by name, skill, city, team or serial number"
              className="min-w-0 flex-1 bg-transparent px-3 text-[16px] font-semibold outline-none"
            />
          </label>
          <label className="flex h-12 items-stretch bg-[var(--sn-ink)] ring-1 ring-inset ring-white/15 focus-within:shadow-[0_0_0_2px_#fff,0_0_0_5px_var(--sn-red)] sm:w-60">
            <span className="sn-cond flex shrink-0 items-center px-3 text-[14px] font-bold uppercase tracking-[0.12em] text-white/65">Category</span>
            <select
              value={f.category}
              onChange={(e) => f.setCategory(e.target.value)}
              aria-label="Filter by category"
              className="sn-cond min-w-0 flex-1 cursor-pointer bg-transparent pr-3 text-[17px] font-extrabold uppercase text-white outline-none"
            >
              <option value="all">All</option>
              {t.playerCategories.filter(Boolean).map((c) => (
                <option key={c} value={c}>
                  {catLabel(c)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by auction state">
          {STATES.map((s) => {
            const on = f.state === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => f.setState(s)}
                aria-pressed={on}
                className={`sn-focus sn-tab h-10 text-[16px] ${on ? "sn-tab--red" : "bg-white/[0.07] text-white/80 hover:bg-white/[0.14] hover:text-white"}`}
              >
                {s === "all" ? "All" : STATE_LABEL[s]}
                <span className={`sn-tnum px-1.5 py-0.5 text-[13px] not-italic ${on ? "bg-white text-[var(--sn-red)]" : "bg-white/10 text-white"}`}>{f.counts[s]}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <div className="mt-6">
        <Slug label="On the board" tone="sn-tab--dark" meta={`${plural(f.filtered.length, "player")} shown`} />
        {f.filtered.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {f.filtered.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
            ))}
          </div>
        ) : (
          <NoSignal
            headline="No players match these filters"
            sub="Clear the search or try another category."
            action={
              <button type="button" onClick={clear} className="sn-focus sn-cond h-10 bg-[var(--sn-red)] px-4 text-[15px] font-extrabold uppercase italic tracking-[0.06em] text-white">
                Clear filters
              </button>
            }
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((n, t) => n + t.totalSpent, 0);
  const left = data.teams.reduce((n, t) => n + t.remainingBudget, 0);
  const richest = [...data.teams].sort((a, b) => b.remainingBudget - a.remainingBudget)[0];
  return (
    <Shell props={props} active="teams">
      <Strap
        tab="Purse watch"
        headline={`${data.teams.length} teams in the room`}
        sub={[data.tournament.name, `${helpers.formatPts(spent)} Pts spent`, `${helpers.formatPts(left)} Pts still in purses`]}
      />
      {richest && (
        <motion.div {...rise(1)} className="sn-cond mt-4 flex h-12 max-w-xl items-stretch text-[17px] font-extrabold uppercase">
          <span className="flex shrink-0 items-center bg-[var(--sn-ink)] px-3 text-[13px] tracking-[0.14em] text-white/75 ring-1 ring-inset ring-white/10">Deepest pocket</span>
          <span className="w-2 shrink-0" style={{ background: helpers.teamColour(richest) }} />
          <span className="flex min-w-0 flex-1 items-center justify-between gap-2 bg-[var(--sn-paper)] px-3 text-[var(--sn-ink)]">
            <span className="truncate">{richest.name}</span>
            <span className="sn-tnum shrink-0">{helpers.formatPts(richest.remainingBudget)}</span>
          </span>
        </motion.div>
      )}
      <motion.label {...rise(2)} className="mt-5 flex h-12 min-w-0 items-stretch bg-[var(--sn-paper)] text-[var(--sn-ink)] focus-within:shadow-[0_0_0_2px_#fff,0_0_0_5px_var(--sn-red)]">
        <span className="sn-cond flex shrink-0 items-center bg-[var(--sn-red)] px-3 text-[15px] font-extrabold uppercase italic tracking-[0.08em] text-white">Search</span>
        <input
          type="search"
          value={s.query}
          onChange={(e) => s.setQuery(e.target.value)}
          placeholder="Team, owner or player"
          aria-label="Search teams by team, owner or player name"
          className="min-w-0 flex-1 bg-transparent px-3 text-[16px] font-semibold outline-none"
        />
      </motion.label>
      <div className="mt-6">
        <Slug label="The teams" tone="sn-tab--dark" meta={`${plural(s.filtered.length, "team")} shown`} />
        {s.filtered.length ? (
          <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
            {s.filtered.map((t, i) => (
              <TeamCard key={t._id} t={t} helpers={helpers} i={i} />
            ))}
          </div>
        ) : (
          <NoSignal
            headline="No teams match your search"
            sub="Try a team, owner or player name."
            action={
              <button type="button" onClick={() => s.setQuery("")} className="sn-focus sn-cond h-10 bg-[var(--sn-red)] px-4 text-[15px] font-extrabold uppercase italic tracking-[0.06em] text-white">
                Clear search
              </button>
            }
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  const contact = (
    [
      ["Mobile", t.owner.mobile],
      ["Email", t.owner.email],
    ] as const
  ).filter(([, v]) => Boolean(v));
  return (
    <Shell props={props} active="teams">
      <BackTab label="Back to teams" onClick={helpers.go.teams} />
      <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-6">
        {/* the team's bug, big */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="sn-cond relative flex h-28 w-28 items-center justify-center overflow-hidden md:h-auto md:w-52"
          style={{ background: c, color: inkOn(c) }}
          aria-hidden
        >
          <span className="text-[56px] font-black italic leading-none tracking-[-0.03em] md:text-[96px]">{t.short}</span>
          <span className="sn-scan absolute inset-0 opacity-30" />
          <span className="absolute inset-x-0 bottom-0 h-2 bg-black/25" />
          <Logo className="absolute right-0 top-0 h-6 w-10 text-[11px]" />
        </motion.div>
        <div className="min-w-0">
          <Strap tab="Team desk" headline={t.name} size="text-[clamp(2.2rem,6vw,4.4rem)]" sub={[t.owner.name ? `Owner ${t.owner.name}` : "Owner TBA", data.tournament.name]} />
          {/* contact desk: only when the viewer can see contact details (the strap already names the owner) */}
          {contact.length > 0 && (
            <motion.dl {...rise(1)} className={`mt-px grid gap-px bg-white/10 ${contact.length === 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {[["Owner", t.owner.name || "TBA"] as const, ...contact].map(([k, v]) => (
                <div key={k} className="min-w-0 bg-[rgba(17,19,24,0.94)] px-3 py-2.5">
                  <dt className="sn-cond text-[12px] font-bold uppercase tracking-[0.16em] text-white/55">{k}</dt>
                  <dd className="sn-tnum mt-0.5 break-all text-[15px] font-semibold">{v}</dd>
                </div>
              ))}
            </motion.dl>
          )}
        </div>
      </div>

      <motion.div {...rise(2)} className="mt-6">
        <div className="grid grid-cols-2 gap-px md:grid-cols-4">
          <Figure label="Spent" value={helpers.formatPts(t.totalSpent)} unit="Pts" />
          <Figure label="Purse left" value={helpers.formatPts(t.remainingBudget)} unit="Pts" accent />
          <Figure label="Squad" value={`${t.players.length} / ${t.maxPlayersPerTeam}`} />
          <Figure label="Slots open" value={open} />
        </div>
        <FillBar share={squadFill(t)} colour={c} className="h-2" />
      </motion.div>

      <section className="mt-10" aria-labelledby="sn-squad">
        <Slug id="sn-squad" label="The squad" meta={t.players.length ? "By price paid" : undefined} />
        {t.players.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {t.players.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
            ))}
          </div>
        ) : (
          <NoSignal headline="No players signed yet" sub={`${plural(t.maxPlayersPerTeam, "slot")} open. The squad fills as the hammer falls.`} />
        )}
      </section>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
