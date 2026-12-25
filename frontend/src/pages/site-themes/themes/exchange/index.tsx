import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import { PlayerPhoto, RollingNumber, rgb } from "../../../auction-themes/kit";
import type { PageProps, SiteThemeModule, SiteTournament } from "../../contract";
import { STATE_LABEL, placeOf, squadFill, usePlayerFilters, useTeamSearch, type StateFilter } from "../../kit";
import {
  AMBER,
  Badge,
  Chart,
  Empty,
  GREEN,
  Kpi,
  PH,
  PlayerCard,
  RED,
  STATUS,
  Shell,
  StatusPill,
  enter,
  itemV,
  pct,
  tSym,
  teamCol,
  tickerOf,
  tournamentSeries,
  turnoverSeries,
} from "./parts";
import Register from "./register";

/**
 * EXCHANGE — CricBid's public pages as a trading floor. Tournaments are
 * listed markets on a screener, the tournament home is an index page with
 * its turnover chart, players are securities on quote cards, teams are
 * portfolios with purse and holdings.
 */

/* ── Tournaments: market overview + screener ─────────────────────────── */

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const ts = data.tournaments;
  const live = ts.filter((t) => t.status === "live");
  const featured = live[0] ?? ts[0];
  const turnover = ts.reduce((s, t) => s + t.totalSpent, 0);
  const regs = ts.reduce((s, t) => s + t.playerCount, 0);
  const count = (s: SiteTournament["status"]) => ts.filter((t) => t.status === s).length;
  return (
    <Shell props={props} active="tournaments">
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 18 }}>
        <motion.div variants={itemV} style={{ display: "grid", gap: 10 }}>
          <div className="crumb">
            <b>MKT</b> &lt;GO&gt; &middot; Listings &middot; all tournaments
          </div>
          <h1 className="h1">
            Tournament listings<span className="cur" aria-hidden="true" />
          </h1>
        </motion.div>

        <motion.div variants={itemV} className="kpis c4">
          <Kpi k="Listings" v={ts.length} note={`${count("live")} live · ${count("upcoming")} upcoming · ${count("completed")} completed`} />
          <Kpi k="Total turnover" v={helpers.formatPts(turnover)} unit="PTS" note="across every auction" />
          <Kpi k="Registered" v={regs.toLocaleString("en-IN")} note="players on the books" />
          <Kpi k="Sold" v={ts.reduce((s, t) => s + t.soldCount, 0).toLocaleString("en-IN")} note="filled orders" />
        </motion.div>

        {featured && <Featured t={featured} props={props} />}

        <motion.section variants={itemV} className="pn">
          <PH n={2} right={<><b>{ts.length}</b> SECURITIES</>}>
            Screener &middot; all listings
          </PH>
          <div className="scr-head" aria-hidden="true">
            <span>Symbol &middot; tournament &middot; host</span>
            <span>Status</span>
            <span>Auction</span>
            <span>City</span>
            <span className="rt">Teams</span>
            <span className="rt">Budget</span>
            <span className="rt">Squad</span>
            <span>Categories</span>
            <span>Sold / reg</span>
            <span>Trend</span>
          </div>
          <div>
            {ts.map((t) => (
              <ScreenerRow key={t._id} t={t} props={props} />
            ))}
          </div>
        </motion.section>
      </motion.div>
    </Shell>
  );
};

const Featured = ({ t, props }: { t: SiteTournament; props: PageProps }) => {
  const { data, helpers, motionOn } = props;
  const series = tournamentSeries(t, data);
  const isLive = t.status === "live";
  const up = t.status === "upcoming";
  const avg = t.soldCount ? Math.round(t.totalSpent / t.soldCount) : 0;
  return (
    <motion.div variants={itemV}>
      <button type="button" className="feat" onClick={() => helpers.go.tournament(t._id)} aria-label={`Open ${t.name}`}>
        <PH n={1} right={<>{isLive ? <span className="up">● TRADING NOW</span> : STATUS[t.status].code}</>}>
          {isLive ? "Live session" : "Featured"} &middot; {tSym(t.name)} &lt;INDEX&gt;
        </PH>
        <div className="feat-body">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span className="tk lg">{tSym(t.name)}</span>
              <StatusPill status={t.status} />
            </div>
            <div className="feat-name">{t.name}</div>
            <div className="feat-meta">
              <span>
                Auction <b>{helpers.formatDate(t.auctionDate)}</b>
              </span>
              {t.city && (
                <span>
                  <b>{t.city}</b>
                </span>
              )}
              {t.hostName && (
                <span>
                  Host <b>{t.hostName}</b>
                </span>
              )}
            </div>
            <div className="kpis c3" style={{ marginTop: 16 }}>
              <Kpi k="Teams" v={t.noOfTeams} />
              <Kpi k="Budget / team" v={helpers.formatPts(t.totalBudget)} unit="PTS" />
              <Kpi k="Squad" v={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
            </div>
            <span className="feat-cta">
              Open market <span aria-hidden="true">&rarr;</span>
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
            <div className="quote">
              <span className="lbl">
                {up ? (
                  <>
                    <b style={{ color: AMBER }}>REG</b> &middot; players registered
                  </>
                ) : (
                  <>
                    <b>LAST</b> &middot; total turnover
                  </>
                )}
              </span>
              <span className="px">
                <RollingNumber value={up ? t.playerCount : t.totalSpent} motionOn={motionOn} />
                <small>{up ? "PLAYERS" : "PTS"}</small>
              </span>
              <span className="chg">
                {up ? (
                  <span className="amb">PRE-OPEN &middot; auction {helpers.formatDate(t.auctionDate)}</span>
                ) : (
                  <>
                    <span className="up">
                      &#9650; {t.soldCount} / {t.playerCount} SOLD
                    </span>
                    <span className="dim">AVG {helpers.formatPts(avg)} PTS</span>
                  </>
                )}
              </span>
            </div>
            <div className="feat-chart">
              <Chart values={series} colour={up ? AMBER : GREEN} step motionOn={motionOn} axis={helpers.formatPts} delay={0.3} />
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
};

const ScreenerRow = ({ t, props }: { t: SiteTournament; props: PageProps }) => {
  const { data, helpers, motionOn } = props;
  const up = t.status === "upcoming";
  const colour = STATUS[t.status].colour;
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <button type="button" className={`scr-row ${t.status === "live" ? "is-live" : ""} ${t.city ? "" : "no-city"}`} onClick={() => helpers.go.tournament(t._id)} aria-label={`${t.name}, ${STATUS[t.status].code}`}>
      <span className="scr-name">
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className={`tk ${up ? "amb" : t.status === "completed" ? "gry" : ""}`}>{tSym(t.name)}</span>
        </span>
        <span className="n">{t.name}</span>
        {t.hostName && <span className="h">by {t.hostName}</span>}
      </span>
      <span className="c-st">
        <span className={`st ${t.status}`}>
          {t.status === "live" ? <span className="dot" /> : <span className="sq" />}
          {STATUS[t.status].code}
        </span>
      </span>
      <span className="cell c-date">
        <span className="k">Auction</span>
        {helpers.formatDate(t.auctionDate)}
      </span>
      <span className={`cell c-city ${t.city ? "" : "is-empty"}`}>
        <span className="k">City</span>
        {t.city || <span className="dim" aria-label="No city">&mdash;</span>}
      </span>
      <span className="cell rt">
        <span className="k">Teams</span>
        {t.noOfTeams}
      </span>
      <span className="cell rt">
        <span className="k">Budget</span>
        {helpers.formatPts(t.totalBudget)}
      </span>
      <span className="cell rt">
        <span className="k">Squad</span>
        {t.minPlayersPerTeam}–{t.maxPlayersPerTeam}
      </span>
      <span className="cell c-cats" style={{ whiteSpace: "normal" }}>
        <span className="k">Categories</span>
        <span className="cats">
          {t.playerCategories.filter(Boolean).map((c) => (
            <span key={c}>{c}</span>
          ))}
        </span>
      </span>
      <span className="cell c-sold">
        <span className="k">Sold / registered</span>
        <span>
          <span style={{ color: up ? "var(--d)" : "var(--t)" }}>{t.soldCount}</span>
          <span className="dim"> / {t.playerCount}</span>
        </span>
        <span className="fillbar" style={{ display: "block", marginTop: 5 }}>
          <i className="grow" style={{ transform: `scaleX(${share})`, background: colour }} />
        </span>
      </span>
      <span className="c-spk">
        <span className="spk" style={{ display: "block" }}>
          <Chart values={tournamentSeries(t, data)} colour={colour} motionOn={motionOn} step={t._id === data.tournament._id} />
        </span>
      </span>
    </button>
  );
};

/* ── Tournament: index home ──────────────────────────────────────────── */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const series = turnoverSeries(data.players);
  const sold = data.players.filter((p) => p.state === "sold");
  const top = [...sold].sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5);
  const teams = [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent);
  const maxSpent = Math.max(1, ...teams.map((x) => x.totalSpent));
  const avg = sold.length ? Math.round(t.totalSpent / sold.length) : 0;
  const hi = top[0];
  const cats = t.playerCategories.filter(Boolean);
  return (
    <Shell props={props} active="tournaments">
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 16 }}>
        <motion.div variants={itemV} style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
          <button type="button" className="back" onClick={() => helpers.go.tournaments()}>
            <kbd>&larr;</kbd> All tournaments
          </button>
          <div className="crumb">
            <b>{tSym(t.name)}</b> &lt;INDEX&gt; &middot; DES &middot; tournament home
          </div>
        </motion.div>

        <motion.section variants={itemV} className="pn">
          <PH n={1} right={t.hostName ? <>HOST <b>{t.hostName}</b></> : <>{STATUS[t.status].code}</>}>
            Index &middot; {tSym(t.name)}
          </PH>
          <div className="feat-body">
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <span className="tk lg">{tSym(t.name)}</span>
                <StatusPill status={t.status} />
              </div>
              <h1 className="h1" style={{ marginTop: 12, fontSize: "clamp(30px, 4.4vw, 58px)" }}>
                {t.name}
              </h1>
              <div className="feat-meta">
                <span>
                  Auction <b>{helpers.formatDate(t.auctionDate)}</b>
                </span>
                {placeOf(t) && (
                  <span>
                    {t.venue ? "Venue" : "City"} <b>{placeOf(t)}</b>
                  </span>
                )}
                {t.hostName && (
                  <span>
                    Host <b>{t.hostName}</b>
                  </span>
                )}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
                <button type="button" className="btn" onClick={() => helpers.go.players()}>
                  <kbd>F2</kbd> Players &rarr;
                </button>
                <button type="button" className="btn ghost" onClick={() => helpers.go.teams()}>
                  <kbd>F3</kbd> Teams &rarr;
                </button>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
              <div className="quote">
                <span className="lbl">
                  <b>LAST</b> &middot; total spent
                </span>
                <span className="px">
                  <RollingNumber value={t.totalSpent} motionOn={motionOn} />
                  <small>PTS</small>
                </span>
                <span className="chg">
                  <span className="up">&#9650; {sold.length} fills</span>
                  <span className="dim">AVG {helpers.formatPts(avg)}</span>
                  {hi && <span className="dim">HI {helpers.formatPts(hi.amtSold ?? 0)}</span>}
                </span>
              </div>
              <div className="feat-chart">
                <Chart values={series} colour={GREEN} step motionOn={motionOn} axis={helpers.formatPts} tag={helpers.formatPts(t.totalSpent)} delay={0.3} />
              </div>
              <div className="sub" style={{ fontSize: 10.5 }}>
                Cumulative turnover &middot; one step per sale
              </div>
            </div>
          </div>
        </motion.section>

        <motion.div variants={itemV} className="kpis c6">
          <Kpi k="Teams" v={t.noOfTeams} />
          <Kpi k="Budget / team" v={helpers.formatPts(t.totalBudget)} unit="PTS" />
          <Kpi k="Players / team" v={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
          <Kpi k="Sold / registered" v={`${t.soldCount} / ${t.playerCount}`} note={`${Math.round((t.soldCount / Math.max(1, t.playerCount)) * 100)}% filled`} />
          <Kpi k="Total spent" v={helpers.formatPts(t.totalSpent)} unit="PTS" />
          <Kpi k="Avg fill" v={helpers.formatPts(avg)} unit="PTS" />
        </motion.div>

        <div style={{ display: "grid", gap: 16 }} className="two">
          <motion.section variants={itemV} className="pn">
            <PH n={2} right={<>BY <b>PRICE</b></>}>
              Top fills
            </PH>
            {top.map((p, i) => {
              const c = teamCol(helpers, p.teamName);
              return (
                <button key={p._id} type="button" className="trow" style={{ gridTemplateColumns: "18px 40px minmax(0,1fr) auto" }} onClick={() => helpers.openPlayer(p)}>
                  <span className="rk">{i + 1}</span>
                  <span className="thumb">
                    <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="initials text-[14px]" />
                  </span>
                  <span style={{ minWidth: 0, display: "grid", gap: 2 }}>
                    <span className="nm">{p.name}</span>
                    <span className="sm">
                      <span style={{ color: "var(--t)", fontWeight: 700 }}>{tickerOf(p.name)}</span> &middot;{" "}
                      <span style={{ color: c }}>{p.teamName}</span>
                    </span>
                  </span>
                  <span style={{ display: "grid", gap: 2 }}>
                    <span className="px">{helpers.formatPts(p.amtSold ?? 0)}</span>
                    <span className="sm up" style={{ textAlign: "right" }}>
                      &#9650; {pct(p.amtSold ?? 0, p.basePrice)}
                    </span>
                  </span>
                </button>
              );
            })}
          </motion.section>

          <motion.section variants={itemV} className="pn">
            <PH n={3} right={<>SPENT &middot; <b>PURSE LEFT</b></>}>
              Portfolios
            </PH>
            {teams.map((tm) => {
              const c = teamCol(helpers, tm);
              return (
                <button key={tm._id} type="button" className="trow" style={{ gridTemplateColumns: "30px minmax(0,1fr) auto" }} onClick={() => helpers.go.team(tm._id)}>
                  <Badge team={tm} helpers={helpers} size={30} />
                  <span style={{ minWidth: 0, display: "grid", gap: 5 }}>
                    <span className="nm" style={{ fontSize: 13.5 }}>
                      {tm.name}
                    </span>
                    <span className="hbar">
                      <i className="grow" style={{ background: c, transform: `scaleX(${tm.totalSpent / maxSpent})` }} />
                    </span>
                  </span>
                  <span style={{ display: "grid", gap: 2, textAlign: "right" }}>
                    <span className="px" style={{ fontSize: 14 }}>
                      {helpers.formatPts(tm.totalSpent)}
                    </span>
                    <span className="sm">{helpers.formatPts(tm.remainingBudget)} left</span>
                  </span>
                </button>
              );
            })}
          </motion.section>
        </div>

        {cats.length > 0 && (
        <motion.section variants={itemV} className="pn">
          <PH n={4} right={<>{cats.length} BOOKS</>}>
            Categories &middot; base prices
          </PH>
          <div className="catgrid">
            {cats.map((c) => {
              const inCat = data.players.filter((p) => p.playerCategory === c);
              const soldIn = inCat.filter((p) => p.state === "sold");
              const avgIn = soldIn.length ? Math.round(soldIn.reduce((s, p) => s + (p.amtSold ?? 0), 0) / soldIn.length) : 0;
              const share = inCat.length ? soldIn.length / inCat.length : 0;
              return (
                <div key={c} className="cat-row" style={{ borderRight: "1px solid var(--l)" }}>
                  <span className="cn">{c}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="meta">
                      <span>
                        <b>{soldIn.length}</b>/{inCat.length} sold
                      </span>
                      <span>
                        avg <b>{helpers.formatPts(avgIn)}</b>
                      </span>
                      {avgIn > 0 && t.categoryBasePrices[c] > 0 && <span className="up">&#9650; {pct(avgIn, t.categoryBasePrices[c])}</span>}
                    </div>
                    <div className="fillbar">
                      <i className="grow" style={{ transform: `scaleX(${share})` }} />
                    </div>
                  </div>
                  {t.categoryBasePrices[c] > 0 ? (
                    <div className="bp">
                      <div className="k">BASE</div>
                      <div className="v">{helpers.formatPts(t.categoryBasePrices[c])}</div>
                    </div>
                  ) : (
                    <span />
                  )}
                </div>
              );
            })}
          </div>
        </motion.section>
        )}
      </motion.div>
    </Shell>
  );
};

/* ── Players: screener of securities ─────────────────────────────────── */

const TABS: { k: StateFilter; code: string; label: string; colour: string }[] = [
  { k: "all", code: "ALL", label: "All players", colour: "#e9eff3" },
  { k: "sold", code: "FILLED", label: STATE_LABEL.sold, colour: GREEN },
  { k: "unsold", code: "NO FILL", label: STATE_LABEL.unsold, colour: RED },
  { k: "remaining", code: "PRE-OPEN", label: STATE_LABEL.remaining, colour: AMBER },
];

const Players = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const f = usePlayerFilters(data.players);
  const cats = ["all", ...data.tournament.playerCategories.filter(Boolean)];
  return (
    <Shell props={props} active="players">
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 14 }}>
        <motion.div variants={itemV} style={{ display: "grid", gap: 10 }}>
          <div className="crumb">
            <b>{tSym(data.tournament.name)}</b> &lt;EQUITY&gt; &middot; SCRN &middot; {data.tournament.name}
          </div>
          <h1 className="h1">
            Player registry<span className="cur" aria-hidden="true" />
          </h1>
          <div className="sub">
            <b>{data.players.length}</b> securities listed &middot; <b className="up">{data.players.filter((p) => p.state === "sold").length}</b> filled &middot; tap a quote for details
          </div>
        </motion.div>

        <motion.div variants={itemV} style={{ display: "grid", gap: 8 }} className="two-auto">
          <label className="cmd">
            <span className="p" aria-hidden="true">&gt;</span>
            <input
              value={f.query}
              onChange={(e) => f.setQuery(e.target.value)}
              placeholder="Search name, skill, city, team or serial"
              aria-label="Search players by name, skill, city, team or serial number"
            />
            <span className="go" aria-hidden="true">
              GO
            </span>
          </label>
          <div className="seg" role="group" aria-label="Filter by category">
            <span className="lab">CAT</span>
            {cats.map((c) => (
              <button key={c} type="button" aria-pressed={f.category === c} onClick={() => f.setCategory(c)}>
                {c === "all" ? "ALL" : c.toUpperCase()}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div variants={itemV} className="tabs" role="group" aria-label="Filter by auction state">
          {TABS.map((tb) => (
            <button key={tb.k} type="button" aria-pressed={f.state === tb.k} onClick={() => f.setState(tb.k)} style={{ ["--tc" as string]: rgb(tb.colour) } as CSSProperties}>
              <span className="l">
                <span className="code">{tb.code}</span>
                <span className="nm">{tb.label}</span>
              </span>
              <span className="ct">{f.counts[tb.k]}</span>
            </button>
          ))}
        </motion.div>

        {f.filtered.length ? (
          <motion.div key={`${f.state}-${f.category}`} className="pgrid" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.03 } } }} initial={motionOn ? "hidden" : false} animate="show">
            {f.filtered.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} index={i} />
            ))}
          </motion.div>
        ) : (
          <Empty title="No matching securities" sub="Nothing on the board matches this search. Clear the search or pick another category." />
        )}
      </motion.div>
    </Shell>
  );
};

/* ── Teams: portfolios ───────────────────────────────────────────────── */

const SegBar = ({ n, max }: { n: number; max: number }) => (
  <span className="segbar" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }} aria-hidden="true">
    {Array.from({ length: max }, (_, i) => (
      <i key={i} className={i < n ? "on" : ""} />
    ))}
  </span>
);

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((a, t) => a + t.totalSpent, 0);
  const left = data.teams.reduce((a, t) => a + t.remainingBudget, 0);
  return (
    <Shell props={props} active="teams">
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 14 }}>
        <motion.div variants={itemV} style={{ display: "grid", gap: 10 }}>
          <div className="crumb">
            <b>{tSym(data.tournament.name)}</b> &lt;PORT&gt; &middot; {data.tournament.name}
          </div>
          <h1 className="h1">
            Portfolios<span className="cur" aria-hidden="true" />
          </h1>
        </motion.div>
        <motion.div variants={itemV} className="kpis c4">
          <Kpi k="Portfolios" v={data.teams.length} />
          <Kpi k="Deployed" v={helpers.formatPts(spent)} unit="PTS" />
          <Kpi k="Purse remaining" v={helpers.formatPts(left)} unit="PTS" />
          <Kpi k="Holdings" v={data.teams.reduce((a, t) => a + t.players.length, 0)} note="players bought" />
        </motion.div>
        <motion.label variants={itemV} className="cmd">
          <span className="p" aria-hidden="true">&gt;</span>
          <input value={s.query} onChange={(e) => s.setQuery(e.target.value)} placeholder="Search teams, owners or players" aria-label="Search teams, owners or players" />
          <span className="go" aria-hidden="true">
            GO
          </span>
        </motion.label>
        {s.filtered.length ? (
          <motion.div className="tgrid" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }} initial={motionOn ? "hidden" : false} animate="show">
            {s.filtered.map((t) => {
              const c = teamCol(helpers, t);
              const share = t.totalSpent / Math.max(1, t.totalSpent + t.remainingBudget);
              return (
                <motion.button
                  key={t._id}
                  variants={itemV}
                  type="button"
                  className="tc"
                  style={{ ["--tc" as string]: rgb(c) } as CSSProperties}
                  onClick={() => helpers.go.team(t._id)}
                  aria-label={t.owner.name ? `${t.name}, owner ${t.owner.name}` : t.name}
                >
                  <div className="tc-top">
                    <Badge team={t} helpers={helpers} size={48} />
                    <div style={{ minWidth: 0 }}>
                      <div className="tc-nm">{t.name}</div>
                      <div className="tc-ow">{t.owner.name ? `OWNER ${t.owner.name}` : "OWNER TBA"}</div>
                    </div>
                  </div>
                  <div className="tc-q">
                    <div style={{ minWidth: 0 }}>
                      <div className="k">Purse left</div>
                      <div className="v">
                        {helpers.formatPts(t.remainingBudget)}
                        <small>PTS</small>
                      </div>
                    </div>
                    <div className="sp">
                      <div className="k" style={{ font: "600 10px var(--mono)", letterSpacing: "0.14em", color: "var(--d)" }}>
                        SPENT
                      </div>
                      <span style={{ color: c }}>{helpers.formatPts(t.totalSpent)}</span>
                      <div className="dim" style={{ fontSize: 11 }}>
                        {Math.round(share * 100)}% deployed
                      </div>
                    </div>
                  </div>
                  <div style={{ height: 34, padding: "0 14px", position: "relative" }}>
                    <Chart values={[0, ...t.players.slice().reverse().map((_, i, arr) => arr.slice(0, i + 1).reduce((a, p) => a + (p.amtSold ?? 0), 0))]} colour={c} motionOn={motionOn} step endDot={false} />
                  </div>
                  <div className="tc-rows">
                    <div className="tc-row">
                      <span>Squad</span>
                      <b>
                        {t.players.length} / {t.maxPlayersPerTeam}
                      </b>
                    </div>
                    <SegBar n={t.players.length} max={t.maxPlayersPerTeam} />
                    <div className="tc-row">
                      <span style={{ flex: "none" }}>Top buy</span>
                      {t.topBuy ? (
                        <span className="tb">
                          {t.topBuy.name} &middot; <b className="mono">{helpers.formatPts(t.topBuy.amtSold ?? 0)}</b>
                        </span>
                      ) : (
                        <span className="tb dim">No holdings yet</span>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <Empty title="No matching portfolios" sub="No team, owner or player matches that search." />
        )}
      </motion.div>
    </Shell>
  );
};

/* ── Team: portfolio detail ──────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = teamCol(helpers, t);
  const budget = t.totalSpent + t.remainingBudget;
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  const holdings = [...t.players].reverse();
  let acc = 0;
  const series = [0, ...holdings.map((p) => (acc += p.amtSold ?? 0))];
  return (
    <Shell props={props} active="teams">
      <motion.div {...enter(motionOn)} style={{ display: "grid", gap: 16 }}>
        <motion.div variants={itemV} style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
          <button type="button" className="back" onClick={() => helpers.go.teams()}>
            <kbd>&larr;</kbd> Back to teams
          </button>
          <div className="crumb">
            <b>{t.short}</b> &lt;PORT&gt; &middot; {data.tournament.name}
          </div>
        </motion.div>

        <motion.section variants={itemV} className="pn" style={{ borderTop: `2px solid ${c}` }}>
          <PH n={1} right={<>MAX SQUAD <b>{t.maxPlayersPerTeam}</b></>}>
            Portfolio &middot; {t.short}
          </PH>
          <div className="feat-body">
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center", minWidth: 0 }}>
                <Badge team={t} helpers={helpers} size={72} />
                <div style={{ minWidth: 0 }}>
                  <span className="tag">
                    PORTFOLIO <b style={{ color: c }}>{t.short}</b>
                  </span>
                  <h1 className="h1" style={{ marginTop: 8, fontSize: "clamp(30px, 4.4vw, 56px)" }}>
                    {t.name}
                  </h1>
                </div>
              </div>
              <div
                className="acct"
                style={{ marginTop: 16, border: "1px solid var(--l)", ["--n" as string]: String(1 + (t.owner.mobile ? 1 : 0) + (t.owner.email ? 1 : 0)) } as CSSProperties}
              >
                <div>
                  <div className="k">Owner</div>
                  <div className={`v ${t.owner.name ? "" : "dim"}`}>{t.owner.name || "Owner TBA"}</div>
                </div>
                {t.owner.mobile && (
                  <div>
                    <div className="k">Mobile</div>
                    <div className="v">{t.owner.mobile}</div>
                  </div>
                )}
                {t.owner.email && (
                  <div>
                    <div className="k">Email</div>
                    <div className="v">{t.owner.email}</div>
                  </div>
                )}
              </div>
              {t.topBuy && (
                <button type="button" className="hold" style={{ ["--tc" as string]: rgb(c) } as CSSProperties} onClick={() => helpers.openPlayer(t.topBuy)}>
                  <span className="thumb">
                    <PlayerPhoto player={t.topBuy} src={helpers.photoUrl(t.topBuy)} masked={false} initialsClassName="initials text-[15px]" />
                  </span>
                  <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                    <span className="sub" style={{ fontSize: 10 }}>
                      <b className="amb">TOP</b> holding &middot; {tickerOf(t.topBuy.name)}
                    </span>
                    <span className="pc-name">{t.topBuy.name}</span>
                  </span>
                  <span className="mono" style={{ fontWeight: 800, fontSize: 17, color: c, whiteSpace: "nowrap" }}>
                    {helpers.formatPts(t.topBuy.amtSold ?? 0)}
                  </span>
                </button>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
              <div className="quote">
                <span className="lbl">
                  <b>NAV</b> &middot; purse remaining
                </span>
                <span className="px">
                  <RollingNumber value={t.remainingBudget} motionOn={motionOn} />
                  <small>PTS</small>
                </span>
                <span className="chg">
                  <span style={{ color: c }}>
                    &#9660; {helpers.formatPts(t.totalSpent)} deployed
                  </span>
                  <span className="dim">of {helpers.formatPts(budget)}</span>
                </span>
              </div>
              <div className="feat-chart" style={{ height: 150 }}>
                <Chart values={series} colour={c} step motionOn={motionOn} axis={helpers.formatPts} delay={0.3} />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.div variants={itemV} className="kpis c4">
          <Kpi k="Spent" v={helpers.formatPts(t.totalSpent)} unit="PTS" />
          <Kpi k="Purse left" v={helpers.formatPts(t.remainingBudget)} unit="PTS" />
          <Kpi k="Squad" v={`${t.players.length} / ${t.maxPlayersPerTeam}`} note={`${Math.round(squadFill(t) * 100)}% filled`} />
          <Kpi k="Slots open" v={open} />
        </motion.div>

        <motion.section variants={itemV} className="pn">
          <PH n={2} right={<>OF <b>{helpers.formatPts(budget)}</b> PTS</>}>
            Allocation
          </PH>
          <div style={{ padding: 12, display: "grid", gap: 8 }}>
            <div className="alloc" role="group" aria-label="Purse allocation by player">
              {t.players.map((p, i) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => helpers.openPlayer(p)}
                  title={`${p.name} · ${helpers.formatPts(p.amtSold ?? 0)} Pts`}
                  aria-label={`${p.name}, ${helpers.formatPts(p.amtSold ?? 0)} Pts`}
                  style={{ flex: `${p.amtSold ?? 0} 0 0`, background: c, opacity: 1 - (i / Math.max(1, t.players.length)) * 0.6 }}
                />
              ))}
              <span className="rest" style={{ flex: `${t.remainingBudget} 0 0` }} />
            </div>
            <div className="sub" style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", fontSize: 10.5 }}>
              <span>
                <span style={{ color: c }}>&#9632;</span> holdings <b>{helpers.formatPts(t.totalSpent)}</b>
              </span>
              <span>
                &#9633; cash <b>{helpers.formatPts(t.remainingBudget)}</b>
              </span>
            </div>
          </div>
        </motion.section>

        <motion.div variants={itemV} style={{ display: "grid", gap: 10 }}>
          <div className="ph" style={{ border: "1px solid var(--l)", background: "var(--p)" }}>
            <b>3)</b>
            <span className="t">Holdings &middot; squad</span>
            <span className="r">
              BY <b>PRICE</b>
            </span>
          </div>
          {t.players.length ? (
            <motion.div className="pgrid" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}>
              {t.players.map((p, i) => (
                <PlayerCard key={p._id} p={p} helpers={helpers} motionOn={motionOn} index={i} />
              ))}
            </motion.div>
          ) : (
            <Empty title="No holdings yet" sub="This portfolio has not bought a player. Its full purse is still in cash." />
          )}
        </motion.div>
      </motion.div>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
