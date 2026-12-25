import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { RollingNumber, rgb } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SiteTeam, SiteThemeModule, SiteTournament } from "../../contract";
import { STATE_LABEL, placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import {
  BackButton,
  Chevrons,
  DIM,
  EASE,
  EmptyBoard,
  GOLD,
  GOLD_DIM,
  GOLD_HI,
  Meter,
  NAVY,
  PageTitle,
  Photo,
  PlayerGrid,
  SearchField,
  SectionHead,
  Shell,
  SlabButton,
  StatRibbon,
  StatusTag,
  Tag,
  TeamBadge,
  categoriesOf,
  dateKey,
  dateParts,
  MetaLine,
  nameScale,
  fadeUp,
  featuredOf,
  inkOn,
  onNavy,
  pts,
  rise,
  wipe,
} from "./ui";
import Register from "./register";

/**
 * PRIME TIME — the public pages as a T20 league's broadcast package:
 * midnight navy, molten gold, slanted slabs that wipe in on diagonal masks,
 * stat ribbons, a score-bug header with a live ticker, and light sweeps.
 */

/* ── Tournaments ──────────────────────────────────────────────────────── */

const FeaturedHero = ({ t, helpers, motionOn }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean }) => {
  const { d, m, y, tba } = dateParts(helpers, t.auctionDate);
  const live = t.status === "live";
  const cats = categoriesOf(t);
  return (
    <motion.section initial="hidden" animate="show" className="relative mt-8 overflow-hidden" aria-label={`Featured: ${t.name}`}>
      <motion.div variants={wipe(0.05)} className="absolute inset-0">
        <span className="pts-royal-slab pts-cr-l absolute inset-0" />
        <span className="pts-cr-l absolute inset-0" style={{ background: "linear-gradient(100deg, rgba(5,13,38,0.92) 0%, rgba(5,13,38,0.55) 55%, rgba(5,13,38,0.1) 100%)" }} />
        <span className="pts-pinstripe absolute inset-0" />
        {motionOn && <span className="pts-sunburst absolute -right-[20%] -top-[60%] aspect-square w-[80%]" />}
        <svg className="absolute -right-6 top-0 h-full" viewBox="0 0 200 200" style={{ opacity: 0.09 }} aria-hidden>
          <path d="M20 0 H85 L165 100 L85 200 H20 L100 100 Z" fill={GOLD} />
        </svg>
        {motionOn && <span className="pts-sweep pts-sweep-loop" style={{ width: "22%", ["--pts-delay" as string]: "1.4s" } as CSSProperties} />}
        <span className="pts-edge-solid absolute inset-x-0 top-0 h-1" />
      </motion.div>

      <div className="relative grid gap-8 px-5 py-7 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:pr-20">
        <div className="min-w-0">
          <motion.div variants={fadeUp(0.25)} className="flex flex-wrap items-center gap-2">
            <StatusTag status={t.status} motionOn={motionOn} />
            <Tag tone="navy">{live ? "Auction on air" : "Coming up next"}</Tag>
          </motion.div>
          <div className="mt-4 overflow-hidden pb-1">
            <motion.h2 variants={rise(0.3)} className={`pts-display ${nameScale(t.name, ["text-[44px] sm:text-[72px] xl:text-[96px]", "text-[38px] sm:text-[60px] xl:text-[76px]", "text-[32px] sm:text-[48px] xl:text-[60px]"])}`} style={{ overflowWrap: "anywhere", textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
              {t.name}
            </motion.h2>
          </div>
          <motion.div variants={fadeUp(0.4)}>
            <MetaLine parts={[placeOf(t), t.hostName && `Hosted by ${t.hostName}`]} className="mt-3 text-[18px] font-semibold sm:text-[20px]" style={{ color: DIM }} />
          </motion.div>
          <motion.div variants={fadeUp(0.5)} className="mt-6">
            <StatRibbon
              size="lg"
              cells={[
                { label: "Teams", value: t.noOfTeams },
                { label: "Purse / team", value: helpers.formatPts(t.totalBudget), hi: true },
                { label: "Squad", value: `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}` },
                { label: "Sold / Reg.", value: `${t.soldCount}/${t.playerCount}` },
              ]}
            />
          </motion.div>
          {cats.length > 0 && (
            <motion.div variants={fadeUp(0.6)} className="mt-5 flex flex-wrap items-center gap-2">
              <span className="pts-label mr-1 text-[12px]" style={{ color: GOLD_DIM }}>Categories</span>
              {cats.map((c) => <Tag key={c} tone={c === "Icon" ? "gold" : "navy"}>{c}</Tag>)}
            </motion.div>
          )}
          <motion.div variants={fadeUp(0.7)} className="mt-7 flex flex-wrap gap-3">
            <SlabButton gold motionOn={motionOn} onClick={() => helpers.go.tournament(t._id)} label={`Open ${t.name}`}>
              {live ? "Enter the auction" : "Open tournament"}
            </SlabButton>
          </motion.div>
        </div>

        {/* date + money block */}
        <motion.div variants={fadeUp(0.45)} className="grid grid-cols-2 gap-3 self-end lg:grid-cols-1">
          <div className="relative overflow-hidden px-5 py-4" style={{ color: NAVY }}>
            <span className="pts-gold-metal pts-cr-m absolute inset-0" />
            <div className="pts-label relative text-[12px]">{tba ? "Auction date" : "Auction"}</div>
            <div className="relative flex items-baseline gap-2">
              <span className="pts-display pts-num text-[56px] leading-none sm:text-[72px]">{d}</span>
              {!tba && <span className="pts-display text-[22px] leading-none sm:text-[26px]">{m}<br />{y}</span>}
            </div>
          </div>
          <div className="relative overflow-hidden px-5 py-4">
            <span className="pts-navy-slab pts-cr-m absolute inset-0" />
            <span className="pts-edge absolute inset-x-0 top-0 h-[2px]" />
            <div className="pts-label relative text-[12px]" style={{ color: GOLD_DIM }}>Spent so far</div>
            <div className="relative flex items-baseline gap-1.5">
              <RollingNumber value={t.totalSpent} motionOn={motionOn} className="pts-display pts-num inline-block text-[36px] leading-none sm:text-[44px]" />
              <span className="pts-display text-[16px]" style={{ color: GOLD }}>Pts</span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
};

const FixtureRow = ({ t, helpers, i, motionOn }: { t: SiteTournament; helpers: SiteHelpers; i: number; motionOn: boolean }) => {
  const { d, m, y, tba } = dateParts(helpers, t.auctionDate);
  const done = t.status === "completed";
  const cats = categoriesOf(t);
  const cells = [
    { label: "Teams", value: String(t.noOfTeams) },
    { label: "Purse", value: helpers.formatPts(t.totalBudget) },
    { label: "Squad", value: `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}` },
    { label: "Reg.", value: String(t.playerCount) },
    { label: "Sold", value: String(t.soldCount) },
  ];
  return (
    <motion.li initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: 0.15 + Math.min(i, 8) * 0.07, ease: EASE }}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="pts-hover-x group relative block w-full overflow-hidden text-left" aria-label={`${t.name}, ${t.status}, auction ${helpers.formatDate(t.auctionDate)}`}>
        <span className="pts-navy-slab pts-cr-l absolute inset-0" />
        <span className={`${done ? "bg-white/15" : "pts-edge"} absolute inset-x-0 top-0 h-[2px]`} />
        <span className="pts-sweep pts-sweep-hover" />
        <div className="relative grid grid-cols-[84px_minmax(0,1fr)] items-stretch md:grid-cols-[104px_minmax(0,1fr)_auto_40px]">
          {/* date block */}
          <div className="relative flex flex-col items-center justify-center py-4" style={{ color: done ? "#fff" : NAVY }}>
            <span className={`${done ? "pts-slate-slab" : "pts-gold-metal"} pts-cr-s absolute inset-0`} />
            <span className="pts-display pts-num relative text-[40px] leading-none md:text-[48px]">{d}</span>
            <span className="pts-label relative mt-1 text-[12px]">{tba ? "Date" : `${m} ${y}`}</span>
          </div>
          {/* identity */}
          <div className="min-w-0 py-4 pl-5 pr-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusTag status={t.status} motionOn={motionOn} />
              {t.city && <span className="pts-label text-[12px]" style={{ color: DIM }}>{t.city}</span>}
            </div>
            <div className="pts-display mt-2 break-words text-[26px] leading-[1.02] md:text-[32px]">{t.name}</div>
            <MetaLine parts={[t.venue, t.hostName && `by ${t.hostName}`]} className="mt-1 truncate text-[16px] font-semibold" style={{ color: DIM }} />
            <div className="mt-2.5 flex flex-wrap gap-1.5 empty:hidden">
              {cats.map((c) => (
                <span key={c} className="pts-label inline-flex h-6 items-center border px-2 text-[11px]" style={{ borderColor: "rgba(245,179,1,0.4)", color: GOLD_HI, letterSpacing: "0.1em" }}>
                  {c} · {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                </span>
              ))}
            </div>
          </div>
          {/* numbers */}
          <div className="col-span-2 grid grid-cols-5 border-t border-white/10 md:col-span-1 md:flex md:items-center md:border-t-0 md:pr-2">
            {cells.map((c, k) => (
              <div key={c.label} className="relative min-w-0 px-2 py-3 text-center md:px-4 md:text-left">
                {k > 0 && <span className="absolute left-0" style={{ top: "26%", bottom: "26%", width: 2, background: GOLD, opacity: 0.6, transform: "skewX(-18deg)" }} />}
                <div className="pts-label truncate text-[10.5px]" style={{ color: GOLD_DIM }}>{c.label}</div>
                <div className="pts-display pts-num truncate text-[20px] leading-[1.1] md:text-[26px]">{c.value}</div>
              </div>
            ))}
          </div>
          <div className="hidden items-center justify-center md:flex">
            <Chevrons n={2} size={22} className="pts-arrow" />
          </div>
        </div>
      </button>
    </motion.li>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const featured = featuredOf(data.tournaments);
  const rest = data.tournaments.filter((t) => t._id !== featured._id);
  const upcoming = rest.filter((t) => t.status !== "completed").sort((a, b) => dateKey(a.auctionDate).localeCompare(dateKey(b.auctionDate)));
  const done = rest.filter((t) => t.status === "completed").sort((a, b) => dateKey(b.auctionDate).localeCompare(dateKey(a.auctionDate)));
  const counts = {
    live: data.tournaments.filter((t) => t.status === "live").length,
    upcoming: data.tournaments.filter((t) => t.status === "upcoming").length,
    completed: data.tournaments.filter((t) => t.status === "completed").length,
  };
  return (
    <Shell active="tournaments" props={props}>
      <PageTitle
        kicker="Tonight on CricBid"
        title="Tournaments"
        right={
          <div className="flex flex-wrap gap-1.5">
            <Tag tone="gold">{counts.live} live</Tag>
            <Tag>{counts.upcoming} upcoming</Tag>
            <Tag tone="slate">{counts.completed} completed</Tag>
          </div>
        }
      />
      <FeaturedHero t={featured} helpers={helpers} motionOn={motionOn} />

      {upcoming.length > 0 && (
        <section className="mt-14">
          <SectionHead title="Coming up" note={`${upcoming.length} auctions on the schedule`} />
          <ul className="flex flex-col gap-3">
            {upcoming.map((t, i) => <FixtureRow key={t._id} t={t} helpers={helpers} i={i} motionOn={motionOn} />)}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <section className="mt-14">
          <SectionHead title="Full time" note="Completed auctions" />
          <ul className="flex flex-col gap-3">
            {done.map((t, i) => <FixtureRow key={t._id} t={t} helpers={helpers} i={i + upcoming.length} motionOn={motionOn} />)}
          </ul>
        </section>
      )}
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

const TeamStrip = ({ team, helpers, i }: { team: SiteTeam; helpers: SiteHelpers; i: number }) => {
  const c = helpers.teamColour(team);
  return (
    <motion.li initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.2 + Math.min(i, 12) * 0.05, ease: EASE }}>
      <button type="button" onClick={() => helpers.go.team(team._id)} className="pts-hover-x relative flex min-h-[64px] w-full items-center gap-3 overflow-hidden py-2 pl-4 pr-8 text-left" aria-label={`${team.name}, ${pts(helpers, team.remainingBudget)} left`}>
        <span className="pts-cr-m absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(16,38,96,0.92) 0%, rgba(10,26,70,0.82) 100%)" }} />
        <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: c }} />
        <TeamBadge team={team} helpers={helpers} size={36} />
        <span className="relative flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate text-[18px] font-bold uppercase leading-none tracking-wide">{team.name}</span>
          <Meter value={purseUsed(team)} h={5} />
        </span>
        <span className="relative shrink-0 text-right">
          <span className="pts-display pts-num block text-[22px] leading-none">{helpers.formatPts(team.remainingBudget)}</span>
          <span className="pts-label text-[10px]" style={{ color: GOLD_DIM }}>Pts left · {team.players.length}/{team.maxPlayersPerTeam}</span>
        </span>
      </button>
    </motion.li>
  );
};

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const cats = categoriesOf(t);
  const topBuys = data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5);
  const teams = [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent);
  const soldShare = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <Shell active="tournaments" props={props}>
      <BackButton onClick={helpers.go.tournaments}>All tournaments</BackButton>

      <motion.section initial="hidden" animate="show" className="relative mt-6">
        <motion.div variants={fadeUp(0.05)} className="flex flex-wrap items-center gap-2">
          <Chevrons n={3} size={18} run={motionOn && t.status === "live"} />
          <StatusTag status={t.status} motionOn={motionOn} />
          <Tag tone="navy">{t.auctionDate ? `Auction ${helpers.formatDate(t.auctionDate)}` : "Auction date TBA"}</Tag>
        </motion.div>
        <div className="mt-3 overflow-hidden pb-1">
          <motion.h1 variants={rise(0.1)} className={`pts-display ${nameScale(t.name, ["text-[48px] sm:text-[80px] xl:text-[110px]", "text-[40px] sm:text-[64px] xl:text-[84px]", "text-[34px] sm:text-[52px] xl:text-[66px]"])}`} style={{ overflowWrap: "anywhere", textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
            {t.name}
          </motion.h1>
        </div>
        <motion.div variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.7, delay: 0.3, ease: EASE } } }} className="pts-edge-solid mt-2 h-[5px] w-2/3 max-w-[560px] origin-left" />
        <motion.div variants={fadeUp(0.3)}>
          <MetaLine
            parts={[placeOf(t), t.hostName && <>Hosted by <span className="text-white">{t.hostName}</span></>]}
            className="mt-4 text-[18px] font-semibold sm:text-[21px]"
            style={{ color: DIM }}
          />
        </motion.div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <motion.div variants={fadeUp(0.4)} className="min-w-0">
            <StatRibbon
              size="lg"
              cells={[
                { label: "Teams", value: t.noOfTeams },
                { label: "Budget / team", value: helpers.formatPts(t.totalBudget), hi: true },
                { label: "Players / team", value: `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}` },
                { label: "Sold / Registered", value: `${t.soldCount}/${t.playerCount}` },
              ]}
            />
            <div className="mt-4 flex items-center gap-4">
              <span className="pts-label shrink-0 text-[12px]" style={{ color: GOLD_DIM }}>Auction progress</span>
              <span className="min-w-0 flex-1"><Meter value={soldShare} h={10} /></span>
              <span className="pts-display pts-num shrink-0 text-[20px]">{Math.round(soldShare * 100)}%</span>
            </div>
          </motion.div>
          {/* price-slab style total */}
          <motion.div variants={fadeUp(0.5)} className="relative overflow-hidden py-5 pl-8 pr-14" style={{ filter: "drop-shadow(0 14px 30px rgba(0,0,0,0.5))" }}>
            <span className="pts-navy-slab pts-cr-l absolute inset-0" />
            <span className="pts-edge-solid absolute inset-x-0 top-0 h-1" />
            <span className="absolute inset-y-0 left-0 w-2.5" style={{ background: GOLD }} />
            {motionOn && <span className="pts-sweep pts-sweep-loop" style={{ ["--pts-delay" as string]: "2s" } as CSSProperties} />}
            <span className="pointer-events-none absolute right-10 top-1/2 -translate-y-1/2" style={{ opacity: 0.1 }} aria-hidden>
              <Chevrons n={3} size={110} colour="#8fb0ff" />
            </span>
            <div className="pts-label relative text-[13px]" style={{ color: GOLD_HI }}>Total spent</div>
            <div className="relative flex items-baseline gap-2">
              <RollingNumber value={t.totalSpent} motionOn={motionOn} className="pts-display pts-num inline-block text-[60px] leading-none sm:text-[76px]" />
              <span className="pts-display text-[24px]" style={{ color: GOLD }}>Pts</span>
            </div>
          </motion.div>
        </div>

        <motion.div variants={fadeUp(0.55)} className="mt-6 flex flex-wrap gap-3">
          <SlabButton gold motionOn={motionOn} onClick={helpers.go.players}>Players</SlabButton>
          <SlabButton onClick={helpers.go.teams}>Teams</SlabButton>
        </motion.div>
      </motion.section>

      {/* rate card */}
      {cats.length > 0 && (
      <section className="mt-14">
        <SectionHead title="Rate card" note="Base price by category" />
        <ul className={`grid gap-3 ${cats.length === 1 ? "grid-cols-1 sm:max-w-sm" : "grid-cols-2"} ${cats.length === 3 ? "md:grid-cols-3" : cats.length >= 4 ? "md:grid-cols-4" : ""}`}>
          {cats.map((c, i) => {
            const icon = c === "Icon";
            const n = data.players.filter((p) => p.playerCategory === c).length;
            return (
              <motion.li key={c} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 + i * 0.06, ease: EASE }} className="relative overflow-hidden py-4 pl-5 pr-8" style={{ color: icon ? NAVY : "#fff" }}>
                <span className={`${icon ? "pts-gold-metal" : "pts-navy-slab"} pts-cr-m absolute inset-0`} />
                {!icon && <span className="pts-edge absolute inset-x-0 top-0 h-[2px]" />}
                <div className="relative flex items-center justify-between gap-2">
                  <span className="pts-display text-[30px] leading-none sm:text-[36px]">{c}</span>
                  <span className="pts-label text-[11px]" style={{ color: icon ? NAVY : GOLD_DIM }}>{n} players</span>
                </div>
                <div className="relative mt-2 flex items-baseline gap-1.5">
                  <span className="pts-display pts-num text-[26px] leading-none sm:text-[32px]" style={{ color: icon ? NAVY : GOLD_HI }}>{helpers.formatPts(t.categoryBasePrices[c] ?? 0)}</span>
                  <span className="pts-label text-[12px]">Pts base</span>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </section>
      )}

      <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* top buys ladder */}
        <section className="min-w-0">
          <SectionHead title="Top buys" note={topBuys.length ? "Biggest bids so far" : undefined} />
          {topBuys.length === 0 && <EmptyBoard title="No sales yet" line="The first player sold will lead this board." />}
          <ol className="flex flex-col gap-2">
            {topBuys.map((p, i) => {
              const c = helpers.teamColour(p.teamName);
              return (
                <motion.li key={p._id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.25 + i * 0.07, ease: EASE }}>
                  <button type="button" onClick={() => helpers.openPlayer(p)} className="pts-hover-x group relative flex h-[84px] w-full items-center gap-3 overflow-hidden pr-8 text-left sm:gap-4" aria-label={`${p.name}, sold to ${p.teamName} for ${pts(helpers, p.amtSold ?? 0)}`}>
                    <span className={`${i === 0 ? "pts-navy-slab" : ""} pts-cr-m absolute inset-0`} style={i === 0 ? undefined : { background: "rgba(16,38,96,0.55)" }} />
                    {i === 0 && <span className="pts-edge-solid absolute inset-x-0 top-0 h-[2px]" />}
                    <span className="pts-sweep pts-sweep-hover" />
                    <span className="pts-display pts-num pts-outline-num relative w-10 shrink-0 pl-3 text-[38px] leading-none sm:w-14 sm:text-[48px]">{i + 1}</span>
                    <span className="relative h-full w-[66px] shrink-0 overflow-hidden sm:w-[78px]">
                      <span className="pts-gold-metal absolute inset-0" style={{ clipPath: "polygon(0 0,100% 0,78% 100%,0 100%)" }} />
                      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ right: 5, clipPath: "polygon(0 0,100% 0,78% 100%,0 100%)" }}>
                        <Photo p={p} helpers={helpers} initials="text-[26px]" />
                      </span>
                    </span>
                    <span className="relative flex min-w-0 flex-1 flex-col">
                      <span className="pts-display line-clamp-2 break-words text-[19px] leading-[1.02] sm:line-clamp-1 sm:text-[26px]">{p.name}</span>
                      <span className="pts-label mt-1 flex min-w-0 items-center gap-2 text-[11px]" style={{ letterSpacing: "0.1em" }}>
                        <span className="block h-3 w-2.5 shrink-0" style={{ background: c, transform: "skewX(-18deg)" }} />
                        <span className="truncate" style={{ color: onNavy(c) }}>{p.teamName}</span>
                      </span>
                    </span>
                    <span className="relative shrink-0 text-right">
                      <span className="pts-display pts-num block text-[26px] leading-none sm:text-[32px]" style={{ color: i === 0 ? GOLD_HI : "#fff" }}>{helpers.formatPts(p.amtSold ?? 0)}</span>
                      <span className="pts-label text-[10px]" style={{ color: DIM }}>Pts</span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ol>
        </section>

        {/* purse board */}
        <section className="min-w-0">
          <SectionHead title="Purse board" note={`${teams.length} teams`} />
          <ul className="flex flex-col gap-1.5">
            {teams.map((team, i) => <TeamStrip key={team._id} team={team} helpers={helpers} i={i} />)}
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
  const reset = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell active="players" props={props}>
      <PageTitle
        kicker={data.tournament.name}
        title="Player registry"
        right={
          <div className="flex items-baseline gap-2">
            <span className="pts-display pts-num text-[44px] leading-none" style={{ color: GOLD_HI }}>{data.players.length}</span>
            <span className="pts-label text-[12px]" style={{ color: DIM }}>players registered</span>
          </div>
        }
      />

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25, ease: EASE }} className="mt-8 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchField value={f.query} onChange={f.setQuery} placeholder="Name, skill, city, team or no." label="Search players" />
          <label className="relative flex h-12 shrink-0 items-center sm:w-56">
            <span className="pts-royal-slab pts-cr-m absolute inset-0" />
            <span className="pts-label relative pl-4 text-[11px]" style={{ color: GOLD_HI }}>Cat.</span>
            <select
              value={f.category}
              onChange={(e) => f.setCategory(e.target.value)}
              aria-label="Filter by category"
              className="pts-label relative h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pl-2 pr-10 text-[15px] text-white"
              style={{ letterSpacing: "0.1em" }}
            >
              <option value="all">All categories</option>
              {categoriesOf(data.tournament).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <svg viewBox="0 0 20 32" className="pointer-events-none absolute right-7 h-3.5 w-2.5 rotate-90" aria-hidden>
              <path d="M0 0 H9 L20 16 L9 32 H0 L11 16 Z" fill={GOLD} />
            </svg>
          </label>
        </div>
        <div role="tablist" aria-label="Filter by auction state" className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {STATES.map((s) => {
            const on = f.state === s;
            return (
              <button key={s} type="button" role="tab" aria-selected={on} onClick={() => f.setState(s)} className="relative flex h-11 items-center justify-between gap-3 px-5 sm:justify-start" style={{ color: on ? NAVY : "#fff" }}>
                <span className={`${on ? "pts-gold-metal" : "pts-navy-slab"} pts-par-s absolute inset-0`} />
                <span className="pts-label relative text-[13px]" style={{ letterSpacing: "0.12em" }}>{s === "all" ? "All" : STATE_LABEL[s]}</span>
                <span className="pts-display pts-num relative text-[20px] leading-none" style={{ color: on ? NAVY : GOLD_HI }}>{f.counts[s]}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <div className="mt-8">
        {f.filtered.length ? (
          <PlayerGrid key={`${f.state}-${f.category}`} players={f.filtered} helpers={helpers} />
        ) : (
          <EmptyBoard title="No one on the board" line="No players match these filters. Try another name, or clear the filters." action={<SlabButton gold onClick={reset}>Clear filters</SlabButton>} />
        )}
      </div>
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const TeamCard = ({ team, helpers, i }: { team: SiteTeam; helpers: SiteHelpers; i: number }) => {
  const c = helpers.teamColour(team);
  const tb = team.topBuy;
  return (
    <motion.li initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 + Math.min(i, 12) * 0.05, ease: EASE }} className="min-w-0">
      <button type="button" onClick={() => helpers.go.team(team._id)} className="pts-hover group relative flex h-full w-full flex-col overflow-hidden text-left" aria-label={`${team.name}, owner ${team.owner.name || "TBA"}, ${pts(helpers, team.remainingBudget)} left`} style={{ filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.4))" }}>
        <span className="pts-navy-slab pts-card-clip absolute inset-0" />
        <span className="pts-sweep pts-sweep-hover" />
        {/* team-colour header slab */}
        <div className="relative flex items-center gap-3 overflow-hidden py-4 pl-4 pr-6" style={{ color: inkOn(c) }}>
          <span className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${c} 0%, ${c} 55%, rgba(${rgb(c)},0.55) 100%)` }} />
          <span className="pts-display pointer-events-none absolute -bottom-5 right-2 text-[110px] leading-none opacity-[0.16]" aria-hidden>{team.short}</span>
          <TeamBadge team={team} helpers={helpers} size={46} />
          <span className="relative min-w-0">
            <span className="pts-display line-clamp-2 block break-words text-[25px] leading-[1.02]">{team.name}</span>
            <span className="pts-label block truncate text-[11px] opacity-85">{team.owner.name ? `Owner · ${team.owner.name}` : "Owner TBA"}</span>
          </span>
        </div>
        <span className="pts-edge-solid relative block h-[3px]" />
        <div className="relative px-4 pb-6 pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="pts-label text-[11px]" style={{ color: team.remainingBudget < 0 ? "#ff8a8a" : GOLD_DIM }}>{team.remainingBudget < 0 ? "Over purse" : "Purse left"}</div>
              <div className="pts-display pts-num text-[36px] leading-none" style={{ color: team.remainingBudget < 0 ? "#ff8a8a" : GOLD_HI }}>{helpers.formatPts(team.remainingBudget)}</div>
            </div>
            <div className="text-right">
              <div className="pts-label text-[11px]" style={{ color: GOLD_DIM }}>Spent</div>
              <div className="pts-display pts-num text-[22px] leading-none">{helpers.formatPts(team.totalSpent)}</div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="pts-label text-[11px]" style={{ color: GOLD_DIM }}>Squad</span>
            <span className="pts-display pts-num text-[18px]">{team.players.length}<span style={{ color: DIM }}> / {team.maxPlayersPerTeam}</span></span>
          </div>
          <div className="mt-1.5"><Meter value={squadFill(team)} colour={c} h={7} /></div>
          <div className="mt-4 flex min-h-[44px] items-center gap-3 border-t border-white/10 pt-3">
            {tb ? (
              <>
                <span className="relative h-11 w-11 shrink-0 overflow-hidden" style={{ clipPath: "polygon(0 0,100% 0,80% 100%,0 100%)" }}>
                  <Photo p={tb} helpers={helpers} initials="text-[16px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="pts-label block text-[10px]" style={{ color: GOLD_DIM }}>Top buy</span>
                  <span className="block truncate text-[16px] font-bold uppercase leading-tight">{tb.name}</span>
                </span>
                <span className="pts-display pts-num shrink-0 text-[20px]">{helpers.formatPts(tb.amtSold ?? 0)}</span>
              </>
            ) : (
              <span className="pts-label text-[12px]" style={{ color: DIM }}>No buys yet</span>
            )}
          </div>
        </div>
      </button>
    </motion.li>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((n, t) => n + t.totalSpent, 0);
  return (
    <Shell active="teams" props={props}>
      <PageTitle
        kicker={data.tournament.name}
        title="The teams"
        right={
          <div className="flex items-baseline gap-2">
            <span className="pts-display pts-num text-[44px] leading-none" style={{ color: GOLD_HI }}>{helpers.formatPts(spent)}</span>
            <span className="pts-label text-[12px]" style={{ color: DIM }}>Pts spent by {data.teams.length} teams</span>
          </div>
        }
      />
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25, ease: EASE }} className="mt-8 flex">
        <SearchField value={s.query} onChange={s.setQuery} placeholder="Team, owner or player" label="Search teams, owners or players" />
      </motion.div>
      {s.filtered.length ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {s.filtered.map((t, i) => <TeamCard key={t._id} team={t} helpers={helpers} i={i} />)}
        </ul>
      ) : (
        <EmptyBoard title="No team found" line="Nothing matches that search. Try a team name, an owner or a player." action={<SlabButton gold onClick={() => s.setQuery("")}>Clear search</SlabButton>} />
      )}
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  const ownerRows = [
    ["Owner", t.owner.name || "TBA"],
    ["Mobile", t.owner.mobile],
    ["Email", t.owner.email],
  ].filter((row) => Boolean(row[1]));
  return (
    <Shell active="teams" props={props}>
      <BackButton onClick={helpers.go.teams}>All teams</BackButton>

      <motion.section initial="hidden" animate="show" className="relative mt-6 overflow-hidden">
        <motion.div variants={wipe(0.05)} className="absolute inset-0">
          <span className="pts-cr-l absolute inset-0" style={{ background: `linear-gradient(100deg, ${c} 0%, rgba(${rgb(c)},0.85) 40%, rgba(${rgb(c)},0.35) 100%)` }} />
          <span className="pts-cr-l absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(5,13,38,0.55), rgba(5,13,38,0) 60%)" }} />
          <span className="pts-pinstripe absolute inset-0" />
          {motionOn && <span className="pts-sweep pts-sweep-loop" style={{ width: "22%", ["--pts-delay" as string]: "1.2s" } as CSSProperties} />}
          <span className="pts-edge-solid absolute inset-x-0 top-0 h-1" />
        </motion.div>
        <span className="pts-display pointer-events-none absolute -bottom-10 right-6 text-[200px] leading-none sm:text-[300px]" style={{ color: inkOn(c), opacity: 0.12 }} aria-hidden>{t.short}</span>
        <div className="relative flex flex-col gap-5 px-5 py-7 sm:flex-row sm:items-center sm:gap-8 sm:px-10 sm:py-10" style={{ color: inkOn(c) }}>
          <motion.div variants={fadeUp(0.2)}>
            <TeamBadge team={t} helpers={helpers} size={96} />
          </motion.div>
          <div className="min-w-0">
            <motion.div variants={fadeUp(0.25)} className="pts-label text-[13px] opacity-85">{data.tournament.name}</motion.div>
            <div className="overflow-hidden pb-1">
              <motion.h1 variants={rise(0.3)} className="pts-display break-words text-[46px] sm:text-[76px] xl:text-[96px]">{t.name}</motion.h1>
            </div>
          </div>
        </div>
      </motion.section>

      {/* owner card: as wide as what it has to say */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4, ease: EASE }} className={`relative mt-3 overflow-hidden py-4 pl-5 pr-12 ${ownerRows.length === 1 ? "w-fit max-w-full" : ""}`}>
        <span className="pts-navy-slab pts-cr-m absolute inset-0" />
        <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: GOLD }} />
        <dl className={`relative grid gap-x-8 gap-y-3 ${ownerRows.length === 3 ? "sm:grid-cols-3" : ownerRows.length === 2 ? "sm:grid-cols-2" : ""}`}>
          {ownerRows.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="pts-label text-[11px]" style={{ color: GOLD_DIM }}>{k}</dt>
              <dd className="truncate text-[18px] font-bold tracking-wide">{v}</dd>
            </div>
          ))}
        </dl>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5, ease: EASE }} className="mt-4">
        <StatRibbon
          size="lg"
          cells={[
            { label: "Spent", value: helpers.formatPts(t.totalSpent) },
            { label: "Purse left", value: helpers.formatPts(t.remainingBudget), hi: true },
            { label: "Squad", value: `${t.players.length}/${t.maxPlayersPerTeam}` },
            { label: "Slots open", value: open },
          ]}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <span className="pts-label w-24 shrink-0 text-[11px]" style={{ color: GOLD_DIM }}>Purse used</span>
            <span className="min-w-0 flex-1"><Meter value={purseUsed(t)} h={8} /></span>
            <span className="pts-display pts-num w-12 shrink-0 text-right text-[18px]">{Math.round(purseUsed(t) * 100)}%</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="pts-label w-24 shrink-0 text-[11px]" style={{ color: GOLD_DIM }}>Squad filled</span>
            <span className="min-w-0 flex-1"><Meter value={squadFill(t)} colour={onNavy(c)} h={8} /></span>
            <span className="pts-display pts-num w-12 shrink-0 text-right text-[18px]">{Math.round(squadFill(t) * 100)}%</span>
          </div>
        </div>
      </motion.div>

      <section className="mt-14">
        <SectionHead title="The squad" note={t.players.length ? `${t.players.length} signed · most expensive first` : undefined} />
        {t.players.length ? (
          <PlayerGrid players={t.players} helpers={helpers} />
        ) : (
          <EmptyBoard title="Squad still empty" line={`${t.name} have not bought anyone yet. Every one of the ${t.maxPlayersPerTeam} slots is open.`} />
        )}
      </section>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
