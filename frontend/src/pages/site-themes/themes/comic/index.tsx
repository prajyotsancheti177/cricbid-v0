import { motion } from "framer-motion";
import type { PageProps, SiteHelpers, SiteThemeModule, SiteTournament } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import {
  BackLink,
  CYAN,
  EmptyCloud,
  INK,
  InkBar,
  PlayerCard,
  PlayerGrid,
  RED,
  Shell,
  SplashTitle,
  StatPanel,
  TeamBadge,
  YELLOW,
  catColour,
  hoverLift,
  pageStagger,
  panelPop,
  seedOf,
  spring,
  tapSink,
} from "./components";
import { ActionLines, Burst, Rays, Speech, isLight, nameScale, textOn } from "./parts";
import Register from "./register";

/**
 * COMIC — CricBid's public pages as a pop-art comic book. Newsprint pages, ink-bordered
 * panels with gutters, Ben-Day halftone, flat primaries, caption boxes, speech balloons and
 * SFX bursts, matching the comic auction room. Panels pop in one by one; the live
 * tournament is a splash page; every sale is a KA-BOOM.
 */

/** "Meanwhile, in Nagpur..." when the city is known, a generic caption when it is not. */
const meanwhile = (t: SiteTournament) => (t.city ? `Meanwhile, in ${t.city}...` : "Meanwhile, at the auction...");
const categoriesOf = (t: SiteTournament) => t.playerCategories.filter(Boolean);
const ownerName = (name: string) => name || "Owner TBA";

const STATUS = {
  live: { label: "Live now!", fill: RED, band: "Auction live" },
  upcoming: { label: "Coming soon!", fill: CYAN, band: "Coming soon" },
  completed: { label: "The end.", fill: "#e5e5e5", band: "Completed" },
} as const;

/* ── Tournaments ──────────────────────────────────────────────────────── */

const LiveSplash = ({ t, helpers, motionOn }: { t: SiteTournament; helpers: SiteHelpers; motionOn: boolean }) => (
  <motion.button
    type="button"
    variants={panelPop}
    whileHover={{ y: -4, transition: { type: "spring", stiffness: 500, damping: 18 } }}
    whileTap={tapSink}
    onClick={() => helpers.go.tournament(t._id)}
    className="cm-panel block w-full text-left"
    style={{ background: RED }}
    aria-label={`${t.name}: auction live now. Open tournament`}
  >
    <Rays a={RED} b="#f6612e" cx="78%" cy="50%" n={26} spin={motionOn} />
    <div className="cm-dots-big cm-fade-br absolute inset-0" />
    <div className="relative grid gap-5 p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_300px] md:items-center md:gap-8">
      <div className="min-w-0">
        <span className="cm-caption text-[12px] sm:text-sm" style={{ transform: "rotate(-1.5deg)" }}>
          {meanwhile(t)}
        </span>
        <h2
          className="cm-sfx cm-stroke mt-3 text-white"
          style={{ fontSize: `calc(clamp(2.3rem, 6vw, 5.2rem) * ${nameScale(t.name, 12)})`, lineHeight: 0.92, overflowWrap: "anywhere" }}
        >
          {t.name}
        </h2>
        <div className="cm-cap mt-3 text-[14px] text-white sm:text-[17px]" style={{ textShadow: `2px 2px 0 ${INK}` }}>
          {joinParts([`Auction ${helpers.formatDate(t.auctionDate)}`, placeOf(t)])}
          {t.hostName && (
            <>
              <br />
              Presented by {t.hostName}
            </>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {(
            [
              ["Teams", t.noOfTeams],
              ["Budget / team", `${helpers.formatPts(t.totalBudget)}`],
              ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
              ["Sold / reg.", `${t.soldCount}/${t.playerCount}`],
            ] as const
          ).map(([label, v], i) => (
            <div key={label} className="cm-panel-sm min-w-0 px-2.5 py-1.5" style={{ background: i === 3 ? YELLOW : "#fff" }}>
              <div className="cm-cap truncate text-[10px] uppercase tracking-wider sm:text-[11px]">{label}</div>
              <div className="cm-sfx truncate text-[24px] leading-none sm:text-[28px]">{v}</div>
            </div>
          ))}
        </div>
        {categoriesOf(t).length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="cm-cap text-[12px] uppercase text-white" style={{ textShadow: `1.5px 1.5px 0 ${INK}` }}>
            Categories
          </span>
          {categoriesOf(t).map((c) => (
            <span key={c} className="cm-panel-sm cm-cap px-2 py-0.5 text-[12px] uppercase" style={{ background: catColour(c), boxShadow: `2px 2px 0 ${INK}` }}>
              {c}
            </span>
          ))}
        </div>
        )}
      </div>
      <div className="relative mx-auto h-[190px] w-full max-w-[300px] sm:h-[230px]">
        <div className={motionOn ? "cm-wobble h-full w-full" : "h-full w-full"} style={motionOn ? undefined : { transform: "rotate(-6deg)" }}>
          <Burst fill={YELLOW} spikes={20} seed={42} inner={0.76} jitter={0.12} shadow={INK} strokeWidth={4} className="h-full w-full">
            <span className="cm-sfx cm-stroke text-[44px] leading-none text-white sm:text-[54px]">Live!</span>
            <span className="cm-sfx mt-1 text-[22px] leading-none sm:text-[26px]" style={{ color: RED }}>
              Auction on now
            </span>
            <span className="cm-cap mt-1 text-[12px] uppercase">
              {helpers.formatPts(t.totalSpent)} Pts spent
            </span>
          </Burst>
        </div>
      </div>
    </div>
  </motion.button>
);

const TournamentPanel = ({ t, helpers, wide }: { t: SiteTournament; helpers: SiteHelpers; wide: boolean }) => {
  const s = STATUS[t.status];
  const done = t.status === "completed";
  const fill = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <motion.button
      type="button"
      variants={panelPop}
      whileHover={hoverLift}
      whileTap={tapSink}
      onClick={() => helpers.go.tournament(t._id)}
      className={`cm-panel flex min-w-0 flex-col bg-white text-left ${wide ? "lg:col-span-3" : "lg:col-span-2"}`}
      aria-label={`${t.name}: ${s.band}, auction ${helpers.formatDate(t.auctionDate)}. Open tournament`}
    >
      <div className={`relative flex items-center justify-between gap-2 border-b-4 border-[#111] px-3 py-2 ${done ? "cm-hatch" : ""}`} style={{ background: s.fill }}>
        {!done && <div className="cm-dots cm-fade-tl absolute inset-0" />}
        <span className="cm-sfx relative text-[20px] leading-none">{s.label}</span>
        <span className="cm-caption relative text-[11px]" style={{ background: "#fff" }}>
          {helpers.formatDate(t.auctionDate)}
        </span>
      </div>
      <div className="relative flex flex-1 flex-col gap-3 p-3 sm:p-4">
        <div className="min-w-0">
          <h3 className="cm-sfx cm-clamp2 text-[28px] leading-[0.95] sm:text-[32px]">{t.name}</h3>
          {joinParts([t.city, t.hostName && `by ${t.hostName}`]) && (
            <div className="cm-cap mt-1 text-[14px] text-[#333]">{joinParts([t.city, t.hostName && `by ${t.hostName}`])}</div>
          )}
        </div>
        <div className="grid grid-cols-3 border-[3px] border-[#111]">
          {(
            [
              ["Teams", t.noOfTeams],
              ["Budget", helpers.formatPts(t.totalBudget)],
              ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
            ] as const
          ).map(([label, v], i) => (
            <div key={label} className={`min-w-0 px-2 py-1.5 ${i < 2 ? "border-r-[3px] border-[#111]" : ""}`}>
              <div className="cm-cap truncate text-[10px] uppercase tracking-wider text-[#444]">{label}</div>
              <div className="cm-sfx truncate text-[22px] leading-none">{v}</div>
            </div>
          ))}
        </div>
        {categoriesOf(t).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {categoriesOf(t).map((c) => (
            <span key={c} className="cm-cap border-2 border-[#111] px-1.5 text-[11px] uppercase" style={{ background: catColour(c) }}>
              {c}
            </span>
          ))}
        </div>
        )}
        <div className="mt-auto">
          <div className="cm-cap mb-1 flex justify-between gap-2 text-[12px] uppercase">
            <span>{t.playerCount} registered</span>
            <span>{t.soldCount} sold</span>
          </div>
          <InkBar value={fill} colour={done ? INK : RED} h="h-2.5" />
        </div>
      </div>
      {done && (
        <span className="cm-sfx pointer-events-none absolute bottom-14 right-3 rotate-[-12deg] border-[3px] border-[#111] bg-white/80 px-2 text-[22px] leading-tight text-[#111] opacity-80">
          The end
        </span>
      )}
    </motion.button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const live = data.tournaments.filter((t) => t.status === "live");
  const rest = data.tournaments.filter((t) => t.status !== "live");
  return (
    <Shell props={props} active="tournaments" issue={`Vol. 1 · ${data.tournaments.length} stories`}>
      <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-7 sm:gap-9">
        <SplashTitle
          caption="Previously, on CricBid..."
          title="The Tournaments!"
          sub={`${data.tournaments.length} tales of bidding wars, big buys and last-ball drama. Pick one and turn the page.`}
        />
        {live.map((t) => (
          <LiveSplash key={t._id} t={t} helpers={helpers} motionOn={motionOn} />
        ))}
        {rest.length > 0 && (
          <div>
            <motion.span variants={panelPop} className="cm-caption mb-4 text-[12px] sm:text-sm" style={{ background: "#fff", transform: "rotate(1deg)" }}>
              More stories in this issue
            </motion.span>
            <motion.div variants={pageStagger} className="mt-3 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-6">
              {rest.map((t, i) => (
                <TournamentPanel key={t._id} t={t} helpers={helpers} wide={i < 2} />
              ))}
            </motion.div>
          </div>
        )}
      </motion.div>
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const s = STATUS[t.status];
  const topBuys = data.players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 4);
  const teams = [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent);
  return (
    <Shell props={props} active="tournaments" issue={t.city ? `Issue: ${t.city}` : "Special issue"}>
      <BackLink onClick={helpers.go.tournaments}>All tournaments</BackLink>
      <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-6 sm:gap-8">
        {/* Cover */}
        <motion.section variants={panelPop} className="cm-panel" style={{ background: t.status === "live" ? RED : t.status === "upcoming" ? "#0e7490" : "#3f3f46" }}>
          <Rays a="transparent" b="rgba(255,255,255,0.09)" cx="85%" cy="40%" n={28} spin={motionOn} />
          <div className="cm-dots-big cm-fade-br absolute inset-0" />
          <div className="relative grid gap-5 p-4 sm:p-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="cm-caption text-[12px] sm:text-sm" style={{ transform: "rotate(-1.5deg)" }}>
                  {meanwhile(t)}
                </span>
                <span className="cm-caption text-[12px] sm:text-sm" style={{ background: "#fff", transform: "rotate(1deg)" }}>
                  {s.band}
                </span>
              </div>
              <h1
                className="cm-sfx cm-stroke mt-3 text-white"
                style={{ fontSize: `calc(clamp(2.6rem, 7vw, 6rem) * ${nameScale(t.name, 12)})`, lineHeight: 0.92, overflowWrap: "anywhere" }}
              >
                {t.name}
              </h1>
              <div className="mt-4 max-w-[560px] pb-7">
                <Speech tail="left" className="inline-block max-w-full text-[14px] sm:text-[16px]">
                  {helpers.formatDate(t.auctionDate) !== "Date TBA" ? (
                    <>
                      The auction hits the table on <b>{helpers.formatDate(t.auctionDate)}</b>
                    </>
                  ) : (
                    <>
                      The auction date is <b>still under wraps</b>
                    </>
                  )}
                  {placeOf(t) ? ` at ${placeOf(t)}` : ""}.{t.hostName ? ` Hosted by ${t.hostName}.` : ""}
                </Speech>
              </div>
            </div>
            <div className="relative mx-auto h-[170px] w-full max-w-[260px] sm:h-[210px]">
              <Burst fill={YELLOW} spikes={18} seed={7} inner={0.74} shadow={INK} className="h-full w-full" style={{ transform: "rotate(5deg)" }}>
                <span className="cm-cap text-[12px] uppercase">Total spent</span>
                <span className="cm-sfx text-[44px] leading-none sm:text-[52px]" style={{ color: RED }}>
                  {helpers.formatPts(t.totalSpent)}
                </span>
                <span className="cm-sfx text-[20px] leading-none">Pts so far!</span>
              </Burst>
            </div>
          </div>
        </motion.section>

        {/* Numbers */}
        <motion.div variants={pageStagger} className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          <StatPanel label="Teams" value={t.noOfTeams} fill={CYAN} />
          <StatPanel label="Budget / team" value={`${helpers.formatPts(t.totalBudget)}`} note="Pts per purse" />
          <StatPanel label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
          <StatPanel label="Sold / registered" value={`${t.soldCount} / ${t.playerCount}`} fill={YELLOW} note={`${Math.round((t.soldCount / Math.max(1, t.playerCount)) * 100)}% under the hammer`} />
        </motion.div>

        {/* Categories */}
        {categoriesOf(t).length > 0 && (
        <motion.section variants={panelPop}>
          <span className="cm-caption text-[12px] sm:text-sm">The price of admission</span>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {categoriesOf(t).map((c, i) => (
              <Burst key={c} fill={catColour(c)} spikes={14} seed={seedOf(c) + 3} inner={0.78} jitter={0.1} shadow={INK} className="h-[110px] w-full sm:h-[130px]" style={{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }}>
                <span className="cm-cap text-[11px] uppercase">Category</span>
                <span className="cm-sfx text-[30px] leading-none sm:text-[36px]">{c}</span>
                <span className="cm-sfx text-[18px] leading-none sm:text-[20px]" style={{ color: c === "Icon" ? RED : INK }}>
                  {helpers.formatPts(t.categoryBasePrices[c] ?? 0)} Pts
                </span>
              </Burst>
            ))}
          </div>
        </motion.section>
        )}

        {/* Doors */}
        <motion.div variants={pageStagger} className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          {(
            [
              ["Meet the players!", `${t.playerCount} on the roster`, helpers.go.players, YELLOW, 11],
              ["Meet the teams!", `${t.noOfTeams} squads assembling`, helpers.go.teams, CYAN, 23],
            ] as const
          ).map(([label, line, go, fill, seed]) => (
            <motion.button
              key={label}
              type="button"
              variants={panelPop}
              whileHover={hoverLift}
              whileTap={tapSink}
              onClick={() => go()}
              className="cm-panel flex min-h-[96px] items-center justify-between gap-3 px-4 py-3 text-left sm:px-6"
              style={{ background: fill }}
            >
              <ActionLines colour="rgba(17,17,17,0.08)" count={40} seed={seed} inner={[24, 36]} />
              <span className="relative min-w-0">
                <span className="cm-sfx block text-[30px] leading-none sm:text-[38px]">{label}</span>
                <span className="cm-cap block text-[14px] uppercase">{line}</span>
              </span>
              <span className="cm-sfx relative shrink-0 text-[40px] leading-none" aria-hidden>
                ▶
              </span>
            </motion.button>
          ))}
        </motion.div>

        {/* Big buys */}
        {topBuys.length > 0 && (
          <motion.section variants={panelPop}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="cm-sfx cm-stroke text-[36px] leading-none text-white sm:text-[48px]">The big buys!</h2>
              <span className="cm-caption text-[11px] sm:text-[12px]" style={{ background: "#fff" }}>
                Biggest hammer prices so far
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-5 lg:grid-cols-4">
              {topBuys.map((p, i) => (
                <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
              ))}
            </div>
          </motion.section>
        )}

        {/* Teams teaser */}
        <motion.section variants={panelPop} className="cm-panel bg-white p-3 sm:p-5">
          <div className="cm-dots-soft cm-fade-tl absolute inset-0" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <span className="cm-caption text-[12px] sm:text-sm">Our heroes, assembled</span>
            <button type="button" onClick={helpers.go.teams} className="cm-chip cm-sfx min-h-[44px] bg-white px-4 text-[18px] leading-none">
              All teams ▶
            </button>
          </div>
          <div className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {teams.map((team) => (
              <motion.button
                key={team._id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={tapSink}
                onClick={() => helpers.go.team(team._id)}
                className="cm-chip flex min-h-[56px] min-w-0 items-center gap-3 bg-white px-2.5 py-2 text-left"
              >
                <TeamBadge team={team} helpers={helpers} size={40} />
                <span className="min-w-0">
                  <span className="cm-sfx block truncate text-[19px] leading-none">{team.name}</span>
                  <span className="cm-cap block truncate text-[12px] uppercase text-[#444]">
                    {team.players.length} signed · {helpers.formatPts(team.totalSpent)} Pts
                  </span>
                </span>
              </motion.button>
            ))}
          </div>
        </motion.section>
      </motion.div>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const STATE_FILL = { all: "#fff", sold: RED, unsold: "#d4d4d4", remaining: YELLOW } as const;

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const cats = ["all", ...data.tournament.playerCategories.filter(Boolean)];
  return (
    <Shell props={props} active="players" issue={`${data.players.length} characters`}>
      <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-5">
        <SplashTitle caption={data.tournament.name} title="The Roster!" sub="Every player in this story. Tap a card for their character profile." />
        <motion.div variants={panelPop} className="cm-panel grid gap-3 bg-white p-3 sm:p-4">
          <div className="cm-dots-soft cm-fade-br absolute inset-0" />
          <label className="relative block">
            <span className="cm-caption mb-2 text-[11px]">Search the roster</span>
            <input
              type="search"
              value={f.query}
              onChange={(e) => f.setQuery(e.target.value)}
              placeholder="Name, skill, city, team or serial no."
              aria-label="Search players by name, skill, city, team or serial number"
              className="cm-input mt-1 block h-12 w-full px-3 text-[16px]"
            />
          </label>
          <div className="relative flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
            <span className="cm-cap mr-1 text-[12px] uppercase">Category</span>
            {cats.map((c) => {
              const on = f.category === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => f.setCategory(c)}
                  className="cm-chip cm-sfx min-h-[40px] min-w-[44px] px-3 text-[17px] leading-none"
                  style={{ background: on ? (c === "all" ? INK : catColour(c)) : "#fff", color: on && c === "all" ? YELLOW : INK, transform: on ? "rotate(-3deg)" : undefined }}
                >
                  {c === "all" ? "All" : c}
                </button>
              );
            })}
          </div>
        </motion.div>
        <motion.div variants={panelPop} className="flex flex-wrap gap-2.5" role="tablist" aria-label="Player state">
          {(["all", "sold", "unsold", "remaining"] as const).map((st) => {
            const on = f.state === st;
            return (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => f.setState(st)}
                className="cm-chip cm-sfx flex min-h-[44px] items-center gap-2 px-3 text-[18px] leading-none sm:text-[20px]"
                style={{ background: on ? STATE_FILL[st] : "#fff", color: on && st === "sold" ? "#fff" : INK, transform: on ? "rotate(-2deg)" : undefined }}
              >
                <span className={on && st === "sold" ? "cm-stroke-sm" : ""}>{st === "all" ? "All" : STATE_LABEL[st]}</span>
                <span className="cm-cap rounded-full border-2 border-[#111] bg-white px-1.5 text-[12px] leading-tight text-[#111]">{f.counts[st]}</span>
              </button>
            );
          })}
        </motion.div>
      </motion.div>
      <div className="mt-6">
        {f.filtered.length ? (
          <PlayerGrid key={`${f.state}-${f.category}-${f.query}`} players={f.filtered} helpers={helpers} />
        ) : (
          <EmptyCloud title="Nobody here!" line="No players match these filters. Try another search or category." />
        )}
      </div>
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell props={props} active="teams" issue={`${data.teams.length} squads`}>
      <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-5">
        <SplashTitle caption={data.tournament.name} title="The Teams!" sub="Purses, signings and who's still got cash to splash." />
        <motion.label variants={panelPop} className="relative block max-w-[640px]">
          <span className="cm-caption mb-2 text-[11px]">Search teams</span>
          <input
            type="search"
            value={s.query}
            onChange={(e) => s.setQuery(e.target.value)}
            placeholder="Team, owner or player name"
            aria-label="Search teams, owners or players"
            className="cm-input mt-1 block h-12 w-full px-3 text-[16px]"
          />
        </motion.label>
      </motion.div>
      {s.filtered.length ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {s.filtered.map((t, i) => {
            const c = helpers.teamColour(t);
            return (
              <motion.button
                key={t._id}
                type="button"
                {...{
                  initial: { opacity: 0, scale: 0.7, rotate: i % 2 ? 3 : -3 },
                  animate: { opacity: 1, scale: 1, rotate: 0 },
                  transition: { ...spring, delay: Math.min(i, 12) * 0.05 },
                }}
                whileHover={hoverLift}
                whileTap={tapSink}
                onClick={() => helpers.go.team(t._id)}
                className="cm-panel flex min-w-0 flex-col bg-white text-left"
                aria-label={`${t.name}, ${t.owner.name ? `owner ${t.owner.name}` : "owner to be announced"}. Open team`}
              >
                <div className="relative flex items-center gap-3 border-b-4 border-[#111] px-3 py-3" style={{ background: c }}>
                  <div className={`${isLight(c) ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
                  <span className="relative rounded-full bg-white p-[3px]">
                    <TeamBadge team={t} helpers={helpers} size={52} tilt={-6} />
                  </span>
                  <span className="relative min-w-0">
                    <span className={`cm-sfx cm-clamp2 text-[25px] leading-[0.95] ${isLight(c) ? "" : "cm-stroke-sm text-white"}`}>{t.name}</span>
                    <span className="cm-cap mt-0.5 block truncate text-[12px] uppercase" style={{ color: textOn(c) }}>
                      {t.owner.name ? `Owner · ${t.owner.name}` : "Owner TBA"}
                    </span>
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-3">
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="cm-cap text-[11px] uppercase tracking-wider text-[#444]">Purse left</div>
                      <div className="cm-sfx truncate text-[34px] leading-none">{helpers.formatPts(t.remainingBudget)}</div>
                    </div>
                    <div className="min-w-0 text-right">
                      <div className="cm-cap text-[11px] uppercase tracking-wider text-[#444]">Spent</div>
                      <div className="cm-sfx truncate text-[22px] leading-none" style={{ color: RED }}>
                        {helpers.formatPts(t.totalSpent)}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="cm-cap mb-1 flex justify-between text-[12px] uppercase">
                      <span>Squad</span>
                      <span>
                        {t.players.length} / {t.maxPlayersPerTeam}
                      </span>
                    </div>
                    <InkBar value={squadFill(t)} colour={c} />
                  </div>
                  <div className="cm-cap text-[11px] uppercase text-[#444]">{Math.round(purseUsed(t) * 100)}% of purse used</div>
                </div>
                <div className="border-t-[3px] border-[#111] bg-[#fff6c2] px-3 py-2">
                  {t.topBuy ? (
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="cm-sfx shrink-0 text-[15px] leading-none" style={{ color: RED }}>
                        Top buy!
                      </span>
                      <span className="cm-cap min-w-0 flex-1 truncate text-[13px]">{t.topBuy.name}</span>
                      <span className="cm-sfx shrink-0 text-[17px] leading-none">{helpers.formatPts(t.topBuy.amtSold ?? 0)}</span>
                    </div>
                  ) : (
                    <span className="cm-cap text-[13px] italic">No signings yet...</span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <EmptyCloud title="No such team!" line="Nothing matches that search. Try a team, an owner or a player." />
      )}
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const light = isLight(c);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams" issue={`Featuring: ${t.short}`}>
      <BackLink onClick={helpers.go.teams}>Back to teams</BackLink>
      <motion.div variants={pageStagger} initial="hidden" animate="show" className="grid gap-6 sm:gap-8">
        <motion.section variants={panelPop} className="cm-panel" style={{ background: c }}>
          <div className={`${light ? "cm-dots" : "cm-dots-light"} absolute inset-0`} />
          <ActionLines colour={light ? "rgba(17,17,17,0.1)" : "rgba(255,255,255,0.2)"} count={70} seed={seedOf(t.name)} inner={[22, 34]} />
          <div className="relative grid gap-5 p-4 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-8">
            <div className="flex items-center gap-4 md:block">
              <Burst fill="#fff" spikes={16} seed={seedOf(t.short)} inner={0.8} shadow={INK} className="h-[110px] w-[110px] shrink-0 sm:h-[160px] sm:w-[160px]" style={{ transform: "rotate(-6deg)" }}>
                <TeamBadge team={t} helpers={helpers} size={72} />
              </Burst>
              <span className="cm-caption text-[11px] md:hidden">Starring</span>
            </div>
            <div className="min-w-0">
              <span className="cm-caption hidden text-[12px] md:inline-block" style={{ transform: "rotate(-1.5deg)" }}>
                Starring...
              </span>
              <h1
                className={`cm-sfx cm-stroke mt-2 ${light ? "" : "text-white"}`}
                style={{ fontSize: `calc(clamp(2.6rem, 7vw, 5.6rem) * ${nameScale(t.name, 11)})`, lineHeight: 0.92, overflowWrap: "anywhere", color: light ? YELLOW : undefined }}
              >
                {t.name}
              </h1>
              <div className="mt-4 max-w-[520px] pb-7">
                <Speech tail="left" className="inline-block max-w-full text-[14px] sm:text-[16px]">
                  <span className="cm-cap block text-[10px] uppercase tracking-wider text-[#555]">The owner</span>
                  <span className="cm-sfx block text-[24px] leading-none sm:text-[28px]">{ownerName(t.owner.name)}</span>
                  {t.owner.mobile && <span className="mt-1 block">{t.owner.mobile}</span>}
                  {t.owner.email && <span className="block break-all">{t.owner.email}</span>}
                </Speech>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.div variants={pageStagger} className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          <StatPanel label="Spent" value={helpers.formatPts(t.totalSpent)} note="Pts" fill={YELLOW} />
          <StatPanel label="Purse left" value={helpers.formatPts(t.remainingBudget)} note="Pts" />
          <StatPanel label="Squad" value={`${t.players.length} / ${t.maxPlayersPerTeam}`} fill={CYAN} />
          <StatPanel label="Slots open" value={open} note={open ? "Still shopping" : "Full house!"} />
        </motion.div>
        <motion.div variants={panelPop}>
          <div className="cm-cap mb-1 flex justify-between text-[12px] uppercase">
            <span>Squad filled</span>
            <span>{Math.round(squadFill(t) * 100)}%</span>
          </div>
          <InkBar value={squadFill(t)} colour={c} h="h-4" />
        </motion.div>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="cm-sfx cm-stroke text-[36px] leading-none text-white sm:text-[48px]">The squad!</h2>
            <span className="cm-caption text-[11px] sm:text-[12px]" style={{ background: "#fff" }}>
              Most expensive first
            </span>
          </div>
          {t.players.length ? (
            <div className="mt-5">
              <PlayerGrid players={t.players} helpers={helpers} />
            </div>
          ) : (
            <EmptyCloud title="Empty dugout!" line="No players signed yet. The story is just beginning..." />
          )}
        </section>
      </motion.div>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
