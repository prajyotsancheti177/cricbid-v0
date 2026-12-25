import { motion } from "framer-motion";
import Register from "./register";
import { CalendarDays, Mail, MapPin, Phone, User } from "lucide-react";
import { PlayerPhoto, RollingNumber, rgb } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament } from "../../contract";
import { placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch, type StateFilter } from "../../kit";
import {
  ActionButton,
  BackButton,
  CasterCall,
  Chevrons,
  EASE_OUT,
  EmptyState,
  EnergyBar,
  Frame,
  GoArrow,
  HexBadge,
  LIME,
  LIME_RGB,
  LiveDot,
  PageTitle,
  Pips,
  PlayerCard,
  PlayerGrid,
  ROSE,
  STATUS,
  SKY,
  SLATE,
  SearchBox,
  SectionHead,
  Segments,
  Shell,
  StatTile,
  StatusTag,
  TeamHex,
  cssVars,
  enter,
  initialsOf,
  ink,
  pad2,
  shade,
} from "./parts";

/**
 * ARENA — the public pages as an esports championship broadcast.
 *
 * Graphite, acid lime and the team colours. Tournaments are events on a
 * season bracket with the live one as the main event; teams sit on an angled
 * draft board with energy bars for purse and squad; players are draft-pick
 * cards; a lime caster plate calls the headline on every page.
 */

const Pts = ({ n, helpers, size = 14 }: { n: number; helpers: SiteHelpers; size?: number }) => (
  <span className="whitespace-nowrap">
    <span className="a-num leading-none text-white" style={{ fontSize: size * 1.6 }}>
      {helpers.formatPts(n)}
    </span>
    <span className="a-display ml-1" style={{ fontSize: size * 0.7, color: LIME }}>
      PTS
    </span>
  </span>
);

const Meta = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    <span className="shrink-0" style={{ color: LIME }}>
      {icon}
    </span>
    <span className="min-w-0 break-words">{children}</span>
  </span>
);

/** Auction time for sorting; a missing date sorts as `fallback`. */
const when = (iso: string, fallback: number) => {
  const n = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(n) ? fallback : n;
};

const ownerName = (t: SiteTeam) => t.owner.name || "Owner TBA";

const topBuys = (players: SitePlayer[], n: number) =>
  players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, n);

/* ════════════════════════════════════════════════════════════════════════
   TOURNAMENTS
   ════════════════════════════════════════════════════════════════════════ */

const MainEvent = ({ t, helpers, motionOn }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean }) => {
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <motion.div {...enter(motionOn, 1, -40)}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="a-hover group block w-full text-left" aria-label={`${t.name}, auction live, open tournament`}>
        <div className="a-lift" style={{ filter: `drop-shadow(0 0 30px rgba(${LIME_RGB},0.16))` }}>
          <Frame shape="chamfer" cut={26} bw={2} edge={LIME} fill="linear-gradient(115deg, rgba(163,230,53,0.12), rgba(15,18,22,0.98) 45%, #0c0f13)">
            <div className="a-hexgrid absolute inset-0 opacity-90" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden">
              <div className="a-runner h-full w-1/4" style={{ background: `linear-gradient(90deg, transparent, #fff, transparent)` }} />
            </div>
            <div className="a-sweep pointer-events-none absolute inset-y-0 left-0 w-1/4" style={{ background: `linear-gradient(90deg, transparent, rgba(${LIME_RGB},0.14), transparent)` }} />
            <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="a-slant-l a-display px-3 py-1 pr-5 text-[12px] uppercase text-[#07090c]" style={{ background: LIME, ...cssVars({ "--s": "8px" }) }}>
                    Main event
                  </span>
                  <span className="a-label inline-flex items-center gap-2 text-[11px] text-white" style={{ letterSpacing: "0.18em" }}>
                    <LiveDot /> Auction live now
                  </span>
                </div>
                <div className="mt-5 flex items-center gap-4 sm:gap-6">
                  <HexBadge text={initialsOf(t.name)} size={76} className="hidden sm:flex" />
                  <h2 className="a-display min-w-0 break-words uppercase leading-[0.98] text-white" style={{ fontSize: "clamp(28px, 4.6vw, 54px)" }}>
                    {t.name}
                  </h2>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm" style={{ color: "var(--dim)" }}>
                  <Meta icon={<CalendarDays className="h-4 w-4" />}>{helpers.formatDate(t.auctionDate)}</Meta>
                  {placeOf(t) && <Meta icon={<MapPin className="h-4 w-4" />}>{placeOf(t)}</Meta>}
                  {t.hostName && <Meta icon={<User className="h-4 w-4" />}>{t.hostName}</Meta>}
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {t.playerCategories.filter(Boolean).map((c) => (
                    <span key={c} className="a-slant a-label px-3.5 py-1 text-[10px] text-white" style={{ background: "rgba(255,255,255,0.08)", letterSpacing: "0.14em", ...cssVars({ "--s": "6px" }) }}>
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex min-w-0 flex-col justify-between gap-5">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["Teams", String(t.noOfTeams)],
                    ["Budget", helpers.formatPts(t.totalBudget)],
                    ["Per team", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
                  ].map(([k, v]) => (
                    <div key={k} className="a-chamfer-r min-w-0 px-3 py-2.5" style={{ background: "rgba(255,255,255,0.05)", ...cssVars({ "--c": "10px" }) }}>
                      <div className="a-label truncate text-[9px] sm:text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.14em" }}>
                        {k}
                      </div>
                      <div className="a-num mt-0.5 truncate text-[24px] leading-none text-white sm:text-[30px]">{v}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <div className="a-label text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                        Picked / registered
                      </div>
                      <div className="a-num text-[40px] leading-none text-white sm:text-[48px]">
                        <RollingNumber value={t.soldCount} motionOn={motionOn} />
                        <span className="text-white/40"> / {t.playerCount}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="a-label text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                        On the board
                      </div>
                      <Pts n={t.totalSpent} helpers={helpers} size={16} />
                    </div>
                  </div>
                  <EnergyBar share={share} colour={LIME} height={10} motionOn={motionOn} delay={0.5} className="mt-3" />
                </div>
                <span className="a-slant a-label relative inline-flex min-h-[44px] items-center justify-center gap-2 self-start overflow-hidden px-7 text-[12px] text-[#07090c]" style={{ background: LIME, letterSpacing: "0.18em", ...cssVars({ "--s": "12px" }) }}>
                  Enter the arena <GoArrow />
                </span>
              </div>
            </div>
          </Frame>
        </div>
      </button>
    </motion.div>
  );
};

const EventCard = ({ t, helpers, motionOn, i }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  const s = STATUS[t.status];
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  const done = t.status === "completed";
  return (
    <motion.div className="min-w-0" initial={motionOn ? { opacity: 0, y: 26 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 + i * 0.06, ease: EASE_OUT }}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="a-hover group block h-full w-full text-left" aria-label={`${t.name}, ${s.label}, open tournament`}>
        <div className="a-lift h-full">
          <Frame shape="chamfer-r" cut={20} edge={`rgba(${rgb(s.colour)},0.38)`} fill="linear-gradient(160deg, #15191e, #0d1014)" className="h-full">
            <div className="absolute inset-y-0 left-0 w-[3px]" style={{ background: s.colour }} />
            <div className="a-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3" style={{ background: `linear-gradient(90deg, transparent, rgba(${rgb(s.colour)},0.12), transparent)` }} />
            <div className="relative flex h-full flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <StatusTag status={t.status} />
                <span className="a-label whitespace-nowrap text-[10px] text-white/80" style={{ letterSpacing: "0.14em" }}>
                  {helpers.formatDate(t.auctionDate)}
                </span>
              </div>
              <h3 className="a-display mt-4 line-clamp-2 text-[21px] uppercase leading-[1.05] text-white">{t.name}</h3>
              {(t.city || t.hostName) && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]" style={{ color: "var(--dim)" }}>
                  {t.city && <Meta icon={<MapPin className="h-3.5 w-3.5" />}>{t.city}</Meta>}
                  {t.hostName && <Meta icon={<User className="h-3.5 w-3.5" />}>{t.hostName}</Meta>}
                </div>
              )}
              <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden bg-white/[0.07]">
                {[
                  ["Teams", String(t.noOfTeams)],
                  ["Budget", helpers.formatPts(t.totalBudget)],
                  ["Per team", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0 bg-[#111418] px-2.5 py-2">
                    <div className="a-label truncate text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.14em" }}>
                      {k}
                    </div>
                    <div className="a-num truncate text-[22px] leading-none text-white">{v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {t.playerCategories.filter(Boolean).map((c) => (
                  <span key={c} className="a-slant a-label px-3 py-0.5 text-[10px] text-white/85" style={{ background: "rgba(255,255,255,0.07)", letterSpacing: "0.12em", ...cssVars({ "--s": "5px" }) }}>
                    {c}
                  </span>
                ))}
              </div>
              <div className="mt-auto pt-4">
                <div className="a-label flex items-baseline justify-between gap-2 text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.14em" }}>
                  <span>
                    <span className="a-num text-[18px] text-white">{t.soldCount}</span> sold / <span className="a-num text-[18px] text-white">{t.playerCount}</span> registered
                  </span>
                  {done && <span className="whitespace-nowrap text-white/80">{helpers.formatPts(t.totalSpent)} Pts</span>}
                </div>
                <EnergyBar share={share} colour={s.colour} height={6} motionOn={motionOn} delay={0.3 + i * 0.06} className="mt-1.5" />
                <div className="a-label mt-3 flex items-center gap-2 text-[10px] text-white/80" style={{ letterSpacing: "0.18em" }}>
                  {done ? "View results" : "View event"} <GoArrow className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          </Frame>
        </div>
      </button>
    </motion.div>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const live = data.tournaments.filter((t) => t.status === "live");
  const upcoming = data.tournaments.filter((t) => t.status === "upcoming").sort((a, b) => when(a.auctionDate, Infinity) - when(b.auctionDate, Infinity));
  const done = data.tournaments.filter((t) => t.status === "completed").sort((a, b) => when(b.auctionDate, -Infinity) - when(a.auctionDate, -Infinity));
  const main = live[0];
  const totalPlayers = data.tournaments.reduce((s, t) => s + t.playerCount, 0);
  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        motionOn={motionOn}
        kicker={
          <>
            <span>Season select</span>
            <span className="text-white/40">/</span>
            <span className="text-white/75">{data.tournaments.length} events</span>
          </>
        }
        lead="Choose your"
        accent="arena"
        sub={
          <>
            <span>
              <span className="a-num text-lg text-white">{live.length}</span> live
            </span>
            <span>
              <span className="a-num text-lg text-white">{upcoming.length}</span> up next
            </span>
            <span>
              <span className="a-num text-lg text-white">{done.length}</span> completed
            </span>
            <span>
              <span className="a-num text-lg text-white">{helpers.formatPts(totalPlayers)}</span> players registered
            </span>
          </>
        }
      />

      {main && (
        <CasterCall motionOn={motionOn} className="mt-6">
          {main.name} is live — {main.soldCount} of {main.playerCount} picked and {helpers.formatPts(main.totalSpent)} Pts already on the board.
        </CasterCall>
      )}

      {live.length > 0 && (
        <section className="mt-8 space-y-4">
          {live.map((t) => (
            <MainEvent key={t._id} t={t} helpers={helpers} motionOn={motionOn} />
          ))}
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="mt-12">
          <SectionHead label="Up next" right={`${upcoming.length} events`} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((t, i) => (
              <EventCard key={t._id} t={t} helpers={helpers} motionOn={motionOn} i={i} />
            ))}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section className="mt-12">
          <SectionHead label="Completed" right={`${done.length} events`} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((t, i) => (
              <EventCard key={t._id} t={t} helpers={helpers} motionOn={motionOn} i={i + upcoming.length} />
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TOURNAMENT
   ════════════════════════════════════════════════════════════════════════ */

const TeamRow = ({ team, helpers, motionOn, i }: { team: SiteTeam; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  const c = helpers.teamColour(team);
  return (
    <motion.div className="min-w-0" {...enter(motionOn, i + 2, -24)}>
      <button type="button" onClick={() => helpers.go.team(team._id)} className="a-hover group block w-full text-left" aria-label={`${team.name}, open team`}>
        <div className="a-lift">
          <Frame shape="slant" cut={14} fill={`linear-gradient(100deg, rgba(${rgb(c)},0.16), rgba(17,20,25,0) 60%), #111419`}>
            <div className="absolute inset-y-0 left-0" style={{ width: 24, background: c, clipPath: "polygon(14px 0, 24px 0, 10px 100%, 0 100%)" }} />
            <div className="relative flex items-center gap-3 py-2.5 pl-8 pr-6">
              <TeamHex team={team} helpers={helpers} size={36} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold uppercase leading-tight tracking-wide text-white">{team.name}</div>
                <div className="mt-0.5 flex items-baseline justify-between gap-2">
                  <span className="whitespace-nowrap">
                    <span className="a-num text-[19px] leading-none text-white">{helpers.formatPts(team.remainingBudget)}</span>
                    <span className="a-label ml-1 text-[9px] text-white/60" style={{ letterSpacing: "0.12em" }}>
                      Pts left
                    </span>
                  </span>
                  <span className="a-label whitespace-nowrap text-[10px] text-white/70" style={{ letterSpacing: "0.12em" }}>
                    {team.players.length}/{team.maxPlayersPerTeam}
                  </span>
                </div>
                <EnergyBar share={1 - purseUsed(team)} colour={c} height={5} motionOn={motionOn} delay={0.4 + i * 0.05} className="mt-1.5" />
              </div>
            </div>
          </Frame>
        </div>
      </button>
    </motion.div>
  );
};

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const s = STATUS[t.status];
  const tops = topBuys(data.players, 5);
  const record = tops[0];
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  const catCount = (c: string) => data.players.filter((p) => p.playerCategory === c).length;
  const cats = t.playerCategories.filter(Boolean);
  const place = placeOf(t);
  return (
    <Shell props={props} active="tournaments">
      <BackButton label="All tournaments" onClick={helpers.go.tournaments} />

      {/* Hero */}
      <motion.section className="mt-3" {...enter(motionOn, 0, -40)}>
        <Frame shape="chamfer" cut={28} bw={2} edge={`rgba(${rgb(s.colour)},0.7)`} fill="linear-gradient(115deg, rgba(163,230,53,0.1), rgba(15,18,22,0.98) 40%, #0b0e12)">
          <div className="a-hexgrid absolute inset-0" />
          <div className="a-display pointer-events-none absolute -right-4 -top-6 select-none leading-none text-white/[0.035]" style={{ fontSize: "clamp(140px, 22vw, 300px)" }} aria-hidden>
            {initialsOf(t.name)}
          </div>
          <div className="relative flex flex-col gap-6 p-5 sm:p-9 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 items-start gap-5 sm:gap-7">
              <motion.div className="hidden sm:block" initial={motionOn ? { scale: 0, rotate: -90 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.25 }}>
                <HexBadge text={initialsOf(t.name)} size={110} />
              </motion.div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusTag status={t.status} big />
                  <span className="a-label text-[11px] text-white/80" style={{ letterSpacing: "0.16em" }}>
                    Auction · {helpers.formatDate(t.auctionDate)}
                  </span>
                </div>
                <div className="overflow-hidden">
                  <motion.h1
                    className="a-display mt-3 break-words uppercase leading-[0.95] text-white"
                    style={{ fontSize: "clamp(32px, 6vw, 76px)" }}
                    initial={motionOn ? { y: "105%" } : false}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT }}
                  >
                    {t.name}
                  </motion.h1>
                </div>
                {(place || t.hostName) && (
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm" style={{ color: "var(--dim)" }}>
                    {place && <Meta icon={<MapPin className="h-4 w-4" />}>{place}</Meta>}
                    {t.hostName && <Meta icon={<User className="h-4 w-4" />}>Hosted by {t.hostName}</Meta>}
                  </div>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
              <ActionButton primary onClick={helpers.go.players} className="w-full sm:w-auto">
                Player pool <GoArrow />
              </ActionButton>
              <ActionButton onClick={helpers.go.teams} className="w-full sm:w-auto">
                Draft board <GoArrow />
              </ActionButton>
            </div>
          </div>
        </Frame>
      </motion.section>

      {/* Scoreboard */}
      <section className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatTile label="Teams" value={t.noOfTeams} motionOn={motionOn} i={1} />
        <StatTile label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="PTS" motionOn={motionOn} i={2} />
        <StatTile label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} motionOn={motionOn} i={3} />
        <StatTile label="Total spent" value={<RollingNumber value={t.totalSpent} motionOn={motionOn} />} unit="PTS" motionOn={motionOn} i={4} />
        <div className="col-span-2 md:col-span-2 xl:col-span-1">
          <StatTile label="Sold / registered" value={<><RollingNumber value={t.soldCount} motionOn={motionOn} /><span className="text-white/40"> / {t.playerCount}</span></>} accent={LIME} motionOn={motionOn} i={5}>
            <EnergyBar share={share} colour={LIME} height={6} motionOn={motionOn} delay={0.6} className="mt-2" />
          </StatTile>
        </div>
      </section>

      {record && (
        <CasterCall motionOn={motionOn} tag="Record pick" className="mt-6">
          {record.name} goes to {record.teamName} for {helpers.formatPts(record.amtSold ?? 0)} Pts — the biggest pick of the night so far.
        </CasterCall>
      )}

      {(tops.length > 0 || cats.length > 0) && (
      <div className={`mt-10 grid gap-10 ${tops.length && cats.length ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}>
        {/* Top picks */}
        {tops.length > 0 && (
        <section className="min-w-0">
          <SectionHead label="Top picks" right={`${t.soldCount} sold`} />
          <ol className="mt-4 space-y-2">
            {tops.map((p, i) => {
              const c = helpers.teamColour(p.teamName);
              return (
                <motion.li key={p._id} {...enter(motionOn, i + 3, -30)}>
                  <button type="button" onClick={() => helpers.openPlayer(p)} className="a-hover group block w-full text-left" aria-label={`${p.name}, sold to ${p.teamName}`}>
                    <div className="a-lift">
                      <Frame shape="chamfer-r" cut={14} edge={i === 0 ? LIME : "rgba(255,255,255,0.1)"} fill={`linear-gradient(100deg, rgba(${rgb(c)},0.2), rgba(17,20,25,0.2) 55%), #101317`}>
                        <div className="relative flex items-center gap-3 py-2 pl-3 pr-4 sm:gap-4">
                          <span className="a-display w-8 shrink-0 text-center text-[26px] leading-none sm:w-10 sm:text-[32px]" style={{ color: i === 0 ? LIME : "rgba(255,255,255,0.35)" }}>
                            {i + 1}
                          </span>
                          <div className="a-chamfer relative h-[64px] w-[52px] shrink-0 overflow-hidden bg-[#171b21]" style={cssVars({ "--c": "8px" })}>
                            <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="a-display text-[20px] text-white !opacity-70" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="a-display truncate text-[15px] uppercase text-white sm:text-[17px]">{p.name}</div>
                            <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                              <span className="a-slant inline-block h-2.5 w-3 shrink-0" style={{ background: c, ...cssVars({ "--s": "3px" }) }} />
                              <span className="truncate text-[12px] font-semibold text-white/80">{p.teamName}</span>
                              {p.playerCategory && (
                                <span className="a-label hidden shrink-0 text-[9px] text-white/60 sm:inline" style={{ letterSpacing: "0.12em" }}>
                                  · Cat {p.playerCategory}
                                </span>
                              )}
                            </div>
                          </div>
                          <Pts n={p.amtSold ?? 0} helpers={helpers} size={15} />
                        </div>
                      </Frame>
                    </div>
                  </button>
                </motion.li>
              );
            })}
          </ol>
        </section>
        )}

        {/* Category tiers */}
        {cats.length > 0 && (
        <section className="min-w-0">
          <SectionHead label="Category tiers" right="Base price" />
          <div className={`mt-4 grid grid-cols-2 gap-2 ${tops.length ? "" : "md:grid-cols-4"}`}>
            {cats.map((c, i) => (
              <motion.div key={c} className="min-w-0" {...enter(motionOn, i + 3, 24)}>
                <Frame shape="chamfer" cut={14} fill="linear-gradient(150deg, #161a1f, #0e1115)" className="h-full">
                  <div className="flex items-center gap-3 p-3 sm:p-4">
                    <HexBadge text={c.length > 3 ? c.slice(0, 1) : c} size={42} colour={i === 0 ? LIME : "rgba(255,255,255,0.3)"} textColour={i === 0 ? LIME : "#fff"} />
                    <div className="min-w-0">
                      <div className="a-label truncate text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.14em" }}>
                        {c} · {catCount(c)} players
                      </div>
                      {t.categoryBasePrices[c] !== undefined && <Pts n={t.categoryBasePrices[c]} helpers={helpers} size={14} />}
                    </div>
                  </div>
                </Frame>
              </motion.div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-3">
            <Chevrons className="h-3 flex-1" size={12} />
            <span className="a-label text-[10px] text-white/70" style={{ letterSpacing: "0.16em" }}>
              Raise by slab · see auction room
            </span>
          </div>
        </section>
        )}
      </div>
      )}

      {/* Teams teaser */}
      <section className="mt-12">
        <SectionHead
          label="Draft board"
          right={
            <button type="button" onClick={helpers.go.teams} className="a-hover inline-flex min-h-[40px] items-center gap-1.5 text-white hover:text-white">
              All {data.teams.length} teams <GoArrow className="h-3.5 w-3.5" />
            </button>
          }
        />
        <div className="mt-4 grid grid-cols-1 gap-x-3 gap-y-2.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {data.teams.map((team, i) => (
            <TeamRow key={team._id} team={team} helpers={helpers} motionOn={motionOn} i={i} />
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   PLAYERS
   ════════════════════════════════════════════════════════════════════════ */

const Players = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const f = usePlayerFilters(data.players);
  const t = data.tournament;
  const stateItems: { key: StateFilter; label: string; count: number; colour?: string }[] = [
    { key: "all", label: "All", count: f.counts.all },
    { key: "sold", label: "Sold", count: f.counts.sold, colour: LIME },
    { key: "unsold", label: "Unsold", count: f.counts.unsold, colour: ROSE },
    { key: "remaining", label: "Yet to bid", count: f.counts.remaining, colour: SKY },
  ];
  const catList = t.playerCategories.filter(Boolean);
  const catItems = [{ key: "all", label: "All categories" }, ...catList.map((c) => ({ key: c, label: `Cat ${c}` }))];
  const left = data.players.filter((p) => p.state === "remaining").length;
  const record = topBuys(data.players, 1)[0];
  const reset = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell props={props} active="players">
      <PageTitle
        motionOn={motionOn}
        kicker={
          <>
            <span>Draft registry</span>
            <span className="text-white/40">/</span>
            <span className="min-w-0 max-w-full truncate text-white/75">{t.name}</span>
          </>
        }
        lead="Player"
        accent="pool"
        sub={
          <>
            <span>
              <span className="a-num text-lg text-white">{data.players.length}</span> registered
            </span>
            <span>
              <span className="a-num text-lg" style={{ color: LIME }}>
                {data.players.filter((p) => p.state === "sold").length}
              </span>{" "}
              picked
            </span>
            <span>
              <span className="a-num text-lg text-white">{left}</span> still in the pool
            </span>
          </>
        }
      />

      {record && (
        <CasterCall motionOn={motionOn} className="mt-6">
          {left} players still waiting for the call. Bar to beat: {record.name}, {helpers.formatPts(record.amtSold ?? 0)} Pts.
        </CasterCall>
      )}

      <motion.div className="mt-7 space-y-2" {...enter(motionOn, 3, -24)}>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <SearchBox value={f.query} onChange={f.setQuery} placeholder="Search name, skill, city, team or #" label="Search players" />
          {catList.length > 0 && (
            <div className="min-w-0 lg:max-w-[50%]">
              <Segments label="Category" items={catItems} value={f.category} onChange={f.setCategory} />
            </div>
          )}
        </div>
        <Segments label="Auction state" items={stateItems} value={f.state} onChange={(k) => f.setState(k as StateFilter)} />
      </motion.div>

      <div className="mt-5">
        <SectionHead label={f.state === "all" ? "All players" : stateItems.find((s) => s.key === f.state)!.label} right={`${f.filtered.length} shown`} />
      </div>

      {f.filtered.length ? (
        <div className="mt-4">
          <PlayerGrid>
            {f.filtered.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} i={i} />
            ))}
          </PlayerGrid>
        </div>
      ) : (
        <EmptyState
          title="No players in range"
          body="Nobody in the pool matches that search and these filters. Clear them to see the whole registry."
          action={
            <ActionButton primary onClick={reset}>
              Reset filters
            </ActionButton>
          }
        />
      )}
    </Shell>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TEAMS
   ════════════════════════════════════════════════════════════════════════ */

const TeamCard = ({ team, helpers, motionOn, i }: { team: SiteTeam; helpers: SiteHelpers; motionOn: boolean; i: number }) => {
  const c = helpers.teamColour(team);
  const top = team.topBuy;
  return (
    <motion.div className="min-w-0" initial={motionOn ? { opacity: 0, x: -30 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.1 + i * 0.05, ease: EASE_OUT }}>
      <button type="button" onClick={() => helpers.go.team(team._id)} className="a-hover group block h-full w-full text-left" aria-label={`${team.name}, open team`}>
        <div className="a-lift h-full">
          <Frame shape="chamfer-r" cut={22} edge={`rgba(${rgb(c)},0.5)`} fill={`linear-gradient(150deg, rgba(${rgb(c)},0.2), rgba(17,20,25,0) 55%), #101317`} className="h-full">
            <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: c }} />
            <div className="a-display pointer-events-none absolute -right-2 bottom-12 select-none leading-none" style={{ fontSize: 120, color: `rgba(${rgb(c)},0.08)` }} aria-hidden>
              {team.short}
            </div>
            <div className="a-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3" style={{ background: `linear-gradient(90deg, transparent, rgba(${rgb(c)},0.16), transparent)` }} />
            <div className="relative flex h-full flex-col p-5">
              <div className="flex items-start gap-3">
                <TeamHex team={team} helpers={helpers} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="a-label text-[9px] text-white/70" style={{ letterSpacing: "0.18em" }}>
                    Seed {pad2(i + 1)}
                  </div>
                  <h3 className="a-display line-clamp-2 text-[19px] uppercase leading-[1.05] text-white">{team.name}</h3>
                  <div className="mt-1 truncate text-[12px]" style={{ color: "var(--dim)" }}>
                    {team.owner.name ? `Owner · ${team.owner.name}` : "Owner TBA"}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <div className="a-label text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                    Purse left
                  </div>
                  <Pts n={team.remainingBudget} helpers={helpers} size={20} />
                </div>
                <div className="text-right">
                  <div className="a-label text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                    Spent
                  </div>
                  <span className="a-num text-[20px] leading-none text-white/85">{helpers.formatPts(team.totalSpent)}</span>
                </div>
              </div>
              <EnergyBar share={1 - purseUsed(team)} colour={c} height={8} motionOn={motionOn} delay={0.3 + i * 0.05} className="mt-2" />

              <div className="mt-4">
                <div className="a-label mb-1.5 flex items-baseline justify-between text-[9px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
                  <span>Squad</span>
                  <span>
                    <span className="a-num text-[16px] text-white">{team.players.length}</span> / {team.maxPlayersPerTeam}
                  </span>
                </div>
                {team.maxPlayersPerTeam <= 24 ? <Pips filled={team.players.length} total={team.maxPlayersPerTeam} colour={c} motionOn={motionOn} /> : <EnergyBar share={squadFill(team)} colour={c} height={8} motionOn={motionOn} />}
              </div>

              <div className="mt-auto pt-4">
                <div className="flex min-w-0 items-center gap-2.5 border-t border-white/[0.08] pt-3">
                  {top ? (
                    <>
                      <div className="a-hex relative h-[34px] w-[38px] shrink-0 overflow-hidden bg-[#171b21]">
                        <PlayerPhoto player={top} src={helpers.photoUrl(top)} masked={false} initialsClassName="a-display text-[12px] text-white !opacity-80" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="a-label text-[9px]" style={{ color: LIME, letterSpacing: "0.16em" }}>
                          Top buy
                        </div>
                        <div className="truncate text-[13px] font-semibold text-white">{top.name}</div>
                      </div>
                      <span className="a-num shrink-0 text-[18px] text-white">{helpers.formatPts(top.amtSold ?? 0)}</span>
                    </>
                  ) : (
                    <span className="a-label text-[10px] text-white/70" style={{ letterSpacing: "0.16em" }}>
                      No picks yet
                    </span>
                  )}
                  <GoArrow className="shrink-0 text-white/60" />
                </div>
              </div>
            </div>
          </Frame>
        </div>
      </button>
    </motion.div>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const s = useTeamSearch(data.teams);
  const richest = [...data.teams].sort((a, b) => b.remainingBudget - a.remainingBudget)[0];
  const spent = data.teams.reduce((n, t) => n + t.totalSpent, 0);
  const seed = (t: SiteTeam) => data.teams.indexOf(t);
  return (
    <Shell props={props} active="teams">
      <PageTitle
        motionOn={motionOn}
        kicker={
          <>
            <span>Franchises</span>
            <span className="text-white/40">/</span>
            <span className="min-w-0 max-w-full truncate text-white/75">{data.tournament.name}</span>
          </>
        }
        lead="Draft"
        accent="board"
        sub={
          <>
            <span>
              <span className="a-num text-lg text-white">{data.teams.length}</span> teams
            </span>
            <span>
              <span className="a-num text-lg text-white">{helpers.formatPts(spent)}</span> Pts spent
            </span>
            <span>
              <span className="a-num text-lg text-white">{helpers.formatPts(data.tournament.totalBudget)}</span> Pts purse each
            </span>
          </>
        }
      />

      {richest && (
        <CasterCall motionOn={motionOn} className="mt-6">
          Deepest pockets in the room: {richest.name}, still holding {helpers.formatPts(richest.remainingBudget)} Pts.
        </CasterCall>
      )}

      <motion.div className="mt-7 flex" {...enter(motionOn, 3, -24)}>
        <SearchBox value={s.query} onChange={s.setQuery} placeholder="Search teams, owners or players" label="Search teams" />
      </motion.div>

      <div className="mt-5">
        <SectionHead label="All teams" right={`${s.filtered.length} shown`} />
      </div>

      {s.filtered.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {s.filtered.map((t, i) => (
            <TeamCard key={t._id} team={t} helpers={helpers} motionOn={motionOn} i={seed(t) >= 0 ? seed(t) : i} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No team on the board"
          body="No team, owner or player matches that search."
          action={
            <ActionButton primary onClick={() => s.setQuery("")}>
              Clear search
            </ActionButton>
          }
        />
      )}
    </Shell>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TEAM
   ════════════════════════════════════════════════════════════════════════ */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const fg = ink(c);
  const slots = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  const top = t.topBuy;
  return (
    <Shell props={props} active="teams">
      <BackButton label="Draft board" onClick={helpers.go.teams} />

      {/* Hero slab in the team colour */}
      <motion.section className="mt-3" {...enter(motionOn, 0, -50)}>
        <div className="a-chamfer relative overflow-hidden" style={{ background: `linear-gradient(115deg, ${c}, ${shade(c, 0.5)} 55%, ${shade(c, 0.22)})`, color: fg, ...cssVars({ "--c": "28px" }) }}>
          <div className="a-stripes absolute inset-0" />
          <div className="a-display pointer-events-none absolute -bottom-8 right-2 select-none leading-none" style={{ fontSize: "clamp(140px, 24vw, 320px)", color: fg === "#ffffff" ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)" }} aria-hidden>
            {t.short}
          </div>
          <div className="relative flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-9">
            <motion.div initial={motionOn ? { scale: 0, rotate: -90 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.25 }}>
              <HexBadge text={t.short} size={104} colour={fg === "#ffffff" ? "rgba(255,255,255,0.92)" : "rgba(0,0,0,0.85)"} fill="#0b0e12" textColour={c} />
            </motion.div>
            <div className="min-w-0 flex-1">
              <div className="a-label text-[11px]" style={{ opacity: 0.85, letterSpacing: "0.2em" }}>
                Franchise · {data.tournament.name}
              </div>
              <div className="overflow-hidden">
                <motion.h1
                  className="a-display mt-2 break-words uppercase leading-[0.95]"
                  style={{ fontSize: "clamp(34px, 6.4vw, 80px)" }}
                  initial={motionOn ? { y: "105%" } : false}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT }}
                >
                  {t.name}
                </motion.h1>
              </div>
              <div className="mt-4 grid gap-x-6 gap-y-2 text-[14px] font-semibold sm:flex sm:flex-wrap" style={{ opacity: 0.92 }}>
                <span className="inline-flex min-w-0 items-center gap-2">
                  <User className="h-4 w-4 shrink-0" />{" "}
                  {t.owner.name ? (
                    <>
                      <span className="a-label text-[10px] opacity-80">Owner</span> <span className="min-w-0 break-words">{t.owner.name}</span>
                    </>
                  ) : (
                    <span className="a-label text-[11px]">{ownerName(t)}</span>
                  )}
                </span>
                {t.owner.mobile && (
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0" /> {t.owner.mobile}
                  </span>
                )}
                {t.owner.email && (
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-all">{t.owner.email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Numbers */}
      <section className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <StatTile label="Spent" value={<RollingNumber value={t.totalSpent} motionOn={motionOn} />} unit="PTS" motionOn={motionOn} i={1} />
        <StatTile label="Purse left" value={<RollingNumber value={t.remainingBudget} motionOn={motionOn} />} unit="PTS" accent={LIME} motionOn={motionOn} i={2}>
          <EnergyBar share={1 - purseUsed(t)} colour={c} height={5} motionOn={motionOn} delay={0.5} className="mt-2" />
        </StatTile>
        <StatTile label="Squad" value={<>{t.players.length}<span className="text-white/40"> / {t.maxPlayersPerTeam}</span></>} motionOn={motionOn} i={3}>
          <div className="mt-2">
            <EnergyBar share={squadFill(t)} colour={c} height={5} motionOn={motionOn} delay={0.6} />
          </div>
        </StatTile>
        <StatTile label="Slots open" value={slots} accent={slots === 0 ? ROSE : undefined} motionOn={motionOn} i={4} />
      </section>

      <motion.div className="mt-4" {...enter(motionOn, 5, -20)}>
        <div className="a-label mb-1.5 flex justify-between text-[10px]" style={{ color: "var(--dim)", letterSpacing: "0.16em" }}>
          <span>Roster slots</span>
          <span>{slots} open</span>
        </div>
        {t.maxPlayersPerTeam <= 30 ? <Pips filled={t.players.length} total={t.maxPlayersPerTeam} colour={c} motionOn={motionOn} /> : <EnergyBar share={squadFill(t)} colour={c} height={9} motionOn={motionOn} />}
      </motion.div>

      {top && (
        <CasterCall motionOn={motionOn} tag="Marquee" className="mt-6">
          {t.name} built around {top.name} — signed for {helpers.formatPts(top.amtSold ?? 0)} Pts, the franchise's biggest buy.
        </CasterCall>
      )}

      <section className="mt-10">
        <SectionHead label="Roster" right={`${t.players.length} picked`} />
        {t.players.length ? (
          <div className="mt-4">
            <PlayerGrid>
              {t.players.map((p, i) => (
                <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} i={i} />
              ))}
              {Array.from({ length: Math.min(slots, 2) }, (_, i) => (
                <div key={`open-${i}`} className="hidden min-w-0 sm:block" aria-hidden>
                  <Frame shape="chamfer" cut={16} edge="rgba(255,255,255,0.08)" fill="repeating-linear-gradient(-60deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 14px), #0c0e12" className="h-full">
                    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 p-4 text-center">
                      <HexBadge text="+" size={38} colour="rgba(255,255,255,0.18)" textColour="rgba(255,255,255,0.5)" />
                      <span className="a-label text-[10px] text-white/55" style={{ letterSpacing: "0.18em" }}>
                        Open slot
                      </span>
                    </div>
                  </Frame>
                </div>
              ))}
            </PlayerGrid>
          </div>
        ) : (
          <EmptyState
            title="Roster is wide open"
            body={`${t.name} have not picked anyone yet. All ${t.maxPlayersPerTeam} slots and the full purse are still in play.`}
            action={
              <ActionButton primary onClick={helpers.go.players}>
                Scout the pool <GoArrow />
              </ActionButton>
            }
          />
        )}
      </section>
    </Shell>
  );
};

// SLATE kept exported from parts for status colours; referenced here so the import stays honest.
void SLATE;

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
