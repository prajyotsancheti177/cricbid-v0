import { BarChart3, ListOrdered, Medal, Newspaper, PieChart, Shield, Table2, Users } from "lucide-react";
import { bool, money, numv, str } from "../lib";
import type { OPlayer, OTeam, OverlayData, RenderProps, WidgetDef } from "../types";
import { Num, Photo, Placeholder, STYLE_FIELDS, TeamLogo, leadingTeam, skinField } from "./common";

const pickTeam = (data: OverlayData, which: unknown): OTeam | null => {
  const id = str(which);
  if (!id || id === "__leading") return leadingTeam(data) || (id === "__leading" ? null : data.teams[0] || null);
  // Demo data has made-up teams, so a real team choice previews as the first one.
  return data.teams.find((t) => t.id === id) || (data.demo ? data.teams[0] || null : null);
};

/* ── Team purses table ─────────────────────────────────────────────────── */

const Purses = ({ p, data }: RenderProps) => {
  const sort = str(p.sort) || "purse";
  const rows = [...data.teams].sort((a, b) =>
    sort === "name" ? a.name.localeCompare(b.name) : sort === "spent" ? b.totalSpent - a.totalSpent : sort === "players" ? b.playersCount - a.playersCount : b.remainingBudget - a.remainingBudget,
  ).slice(0, numv(p.maxRows, 12));
  if (!rows.length) return <div className="ow ow-skin-glass"><Placeholder>No teams yet</Placeholder></div>;
  const lead = data.live.leadingTeamId;
  return (
    <div className={`ow ow-table ow-skin-${str(p.skin) || "glass"}`} style={{ ["--rows" as string]: rows.length + (str(p.title) ? 1.4 : 0.9) }}>
      {str(p.title) ? <div className="ow-title">{str(p.title)}</div> : null}
      <div className="ow-table-head"><span>Team</span>{bool(p.showPlayers, true) ? <span>Players</span> : null}{bool(p.showSpent, false) ? <span>Spent</span> : null}<span>Purse</span></div>
      {rows.map((t) => (
        <div key={t.id} className={`ow-table-row ${t.id === lead && data.live.bid ? "is-lead" : ""}`} style={{ ["--team" as string]: t.color }}>
          <span className="ow-table-team"><TeamLogo team={t} /><em>{t.name}</em></span>
          {bool(p.showPlayers, true) ? <span>{t.playersCount}{t.maxPlayers ? <small>/{t.maxPlayers}</small> : null}</span> : null}
          {bool(p.showSpent, false) ? <span>{money(t.totalSpent, "")}</span> : null}
          <b><Num value={t.remainingBudget} /></b>
        </div>
      ))}
    </div>
  );
};

/* ── One team ──────────────────────────────────────────────────────────── */

const TeamCard = ({ p, data, editing }: RenderProps) => {
  const t = pickTeam(data, p.team);
  if (!t) return editing ? <div className="ow ow-skin-glass"><Placeholder>Team card — the leading team appears here</Placeholder></div> : null;
  return (
    <div key={t.id} className={`ow ow-team ow-skin-${str(p.skin) || "glass"} ow-enter`} style={{ ["--team" as string]: t.color }}>
      <div className="ow-team-top"><TeamLogo team={t} /><div className="ow-team-name">{t.name}</div></div>
      <div className="ow-team-stats">
        <div><small>Purse left</small><b><Num value={t.remainingBudget} /></b></div>
        <div><small>Spent</small><b><Num value={t.totalSpent} /></b></div>
        <div><small>Squad</small><b>{t.playersCount}{t.maxPlayers ? `/${t.maxPlayers}` : ""}</b></div>
      </div>
    </div>
  );
};

/* ── A team's squad ────────────────────────────────────────────────────── */

const Squad = ({ p, data, editing }: RenderProps) => {
  const t = pickTeam(data, p.team);
  if (!t) return editing ? <div className="ow ow-skin-glass"><Placeholder>Squad list — pick a team</Placeholder></div> : null;
  const list = t.squad.slice(0, numv(p.maxRows, 12));
  return (
    <div className={`ow ow-list ow-skin-${str(p.skin) || "glass"}`} style={{ ["--team" as string]: t.color, ["--rows" as string]: Math.max(list.length, 3) + 1.6 }}>
      <div className="ow-list-head"><TeamLogo team={t} /><span>{t.name}</span><small>{t.playersCount} players</small></div>
      {list.length ? list.map((pl, i) => (
        <div key={pl.id} className="ow-list-row" style={{ animationDelay: `${i * 60}ms` }}>
          <span className="ow-list-n">{i + 1}</span>
          <span className="ow-list-name">{pl.name}<small>{pl.skill}</small></span>
          {bool(p.showPrice, true) ? <b>{money(pl.amtSold || 0, "")}</b> : null}
        </div>
      )) : <Placeholder>No players bought yet</Placeholder>}
    </div>
  );
};

/* ── Top buys / recent sales ───────────────────────────────────────────── */

const SaleList = ({ p, list, title }: { p: Record<string, unknown>; list: OPlayer[]; title: string; data: OverlayData }) => {
  const rows = list.slice(0, numv(p.maxRows, 5));
  return (
    <div className={`ow ow-list ow-skin-${str(p.skin) || "glass"}`} style={{ ["--rows" as string]: Math.max(rows.length, 3) + 1.6 }}>
      <div className="ow-list-head"><span>{str(p.title) || title}</span></div>
      {rows.length ? rows.map((pl, i) => (
        <div key={pl.id + i} className="ow-list-row" style={{ animationDelay: `${i * 60}ms` }}>
          <span className="ow-list-n">{i + 1}</span>
          <span className="ow-list-name">{pl.name}<small>{pl.teamName}</small></span>
          <b>{money(pl.amtSold || 0, "")}</b>
        </div>
      )) : <Placeholder>No sales yet</Placeholder>}
    </div>
  );
};

const TopBuys = (r: RenderProps) => <SaleList p={r.p} data={r.data} list={r.data.topBuys} title="Top buys" />;
const RecentSales = (r: RenderProps) => <SaleList p={r.p} data={r.data} list={r.data.recentSales} title="Just sold" />;

/* ── Sales ticker ──────────────────────────────────────────────────────── */

const SalesTicker = ({ p, data }: RenderProps) => {
  const list = (str(p.source) === "top" ? data.topBuys : data.recentSales).slice(0, 10);
  const items = list.length ? list : [];
  const speed = numv(p.speed, 40);
  const text = items.map((s) => `${s.name} → ${s.teamName || ""} · ${money(s.amtSold || 0)}`);
  return (
    <div className={`ow ow-ticker ow-skin-${str(p.skin) || "solid"}`}>
      {str(p.label) ? <span className="ow-ticker-label">{str(p.label)}</span> : null}
      <div className="ow-ticker-track">
        {text.length ? (
          <div className="ow-ticker-move" style={{ animationDuration: `${Math.max(8, (text.join("").length * 18) / speed)}s` }}>
            {[...text, ...text].map((t, i) => <span key={i}>{t}</span>)}
          </div>
        ) : <span className="ow-muted">Sales will scroll here</span>}
      </div>
    </div>
  );
};

/* ── Progress and single stats ─────────────────────────────────────────── */

const Progress = ({ p, data }: RenderProps) => {
  const { total, sold, unsold, remaining, spent } = data.stats;
  const pct = total ? Math.round((sold / total) * 100) : 0;
  return (
    <div className={`ow ow-progress ow-skin-${str(p.skin) || "glass"}`}>
      <div className="ow-progress-top">
        <span className="ow-label">{str(p.title) || "Auction progress"}</span>
        <b>{pct}%</b>
      </div>
      <div className="ow-progress-bar"><i style={{ width: `${pct}%` }} /><em style={{ width: `${total ? (unsold / total) * 100 : 0}%` }} /></div>
      <div className="ow-progress-nums">
        <span><b>{sold}</b> sold</span>
        <span><b>{unsold}</b> unsold</span>
        <span><b>{remaining}</b> to go</span>
        {bool(p.showSpent, true) ? <span><b>{money(spent, "")}</b> spent</span> : null}
      </div>
    </div>
  );
};

const STAT_OPTIONS = [
  { value: "spent", label: "Total spent" },
  { value: "sold", label: "Players sold" },
  { value: "remaining", label: "Players left" },
  { value: "unsold", label: "Unsold" },
  { value: "top", label: "Highest buy" },
  { value: "teams", label: "Teams" },
  { value: "total", label: "Players in auction" },
];

const BigStat = ({ p, data }: RenderProps) => {
  const k = str(p.stat) || "spent";
  const value = k === "top" ? data.topBuys[0]?.amtSold || 0 : k === "teams" ? data.teams.length : (data.stats as Record<string, number>)[k] || 0;
  const label = str(p.label) || STAT_OPTIONS.find((o) => o.value === k)?.label || "";
  return (
    <div className={`ow ow-stat ow-skin-${str(p.skin) || "glass"}`}>
      <div className="ow-label">{label}</div>
      <div className="ow-stat-value"><Num value={value} /></div>
      {k === "top" && data.topBuys[0] ? <div className="ow-muted ow-small">{data.topBuys[0].name}</div> : null}
    </div>
  );
};

/* ── Spotlight: the top buy with photo ─────────────────────────────────── */

const Spotlight = ({ p, data, editing }: RenderProps) => {
  const pl = (str(p.source) === "recent" ? data.recentSales : data.topBuys)[0];
  if (!pl) return editing ? <div className="ow ow-skin-glass"><Placeholder>Top buy spotlight</Placeholder></div> : null;
  const team = data.teams.find((t) => t.id === pl.teamId);
  return (
    <div key={pl.id} className={`ow ow-spot ow-skin-${str(p.skin) || "glass"} ow-enter`} style={{ ["--team" as string]: team?.color }}>
      <div className="ow-spot-photo"><Photo player={pl} data={data} /></div>
      <div className="ow-spot-body">
        <div className="ow-label">{str(p.title) || (str(p.source) === "recent" ? "Latest buy" : "Most expensive")}</div>
        <div className="ow-spot-name">{pl.name}</div>
        <div className="ow-spot-team">{team ? <TeamLogo team={team} /> : null}<span>{pl.teamName}</span></div>
        <div className="ow-spot-price">{money(pl.amtSold || 0)}</div>
      </div>
    </div>
  );
};

const teamField = { key: "team", label: "Team", kind: "team" as const, help: "Leading team follows whoever holds the bid." };

export const TEAM_WIDGETS: WidgetDef[] = [
  {
    type: "team-purses", label: "Team purses", category: "Teams & results", icon: Table2,
    blurb: "Every team's remaining purse and squad size; the bidding team lights up.",
    size: { w: 560, h: 640 }, props: { title: "Team purses", sort: "purse", showPlayers: true, showSpent: false, maxRows: 12, skin: "glass" },
    fields: [
      { key: "title", label: "Title", kind: "text" },
      { key: "sort", label: "Sort by", kind: "select", options: [{ value: "purse", label: "Purse left" }, { value: "spent", label: "Spent" }, { value: "players", label: "Squad size" }, { value: "name", label: "Name" }] },
      { key: "showPlayers", label: "Show squad size", kind: "toggle" },
      { key: "showSpent", label: "Show spent", kind: "toggle" },
      { key: "maxRows", label: "Teams shown", kind: "range", min: 2, max: 20 },
      skinField, ...STYLE_FIELDS,
    ],
    Render: Purses,
  },
  {
    type: "team-card", label: "Team card", category: "Teams & results", icon: Shield,
    blurb: "One team's logo, purse, spend and squad size.",
    size: { w: 480, h: 260 }, props: { team: "__leading", skin: "glass" },
    fields: [teamField, skinField, ...STYLE_FIELDS],
    Render: TeamCard,
  },
  {
    type: "squad-list", label: "Squad list", category: "Teams & results", icon: Users,
    blurb: "The players a team has bought, with prices.",
    size: { w: 460, h: 640 }, props: { team: "__leading", maxRows: 12, showPrice: true, skin: "glass" },
    fields: [teamField, { key: "maxRows", label: "Players shown", kind: "range", min: 3, max: 25 }, { key: "showPrice", label: "Show prices", kind: "toggle" }, skinField, ...STYLE_FIELDS],
    Render: Squad,
  },
  {
    type: "top-buys", label: "Top buys", category: "Teams & results", icon: Medal,
    blurb: "The most expensive players so far.",
    size: { w: 480, h: 440 }, props: { title: "Top buys", maxRows: 5, skin: "glass" },
    fields: [{ key: "title", label: "Title", kind: "text" }, { key: "maxRows", label: "Players shown", kind: "range", min: 3, max: 10 }, skinField, ...STYLE_FIELDS],
    Render: TopBuys,
  },
  {
    type: "recent-sales", label: "Recent sales", category: "Teams & results", icon: ListOrdered,
    blurb: "The latest players sold, newest first.",
    size: { w: 480, h: 440 }, props: { title: "Just sold", maxRows: 5, skin: "glass" },
    fields: [{ key: "title", label: "Title", kind: "text" }, { key: "maxRows", label: "Players shown", kind: "range", min: 3, max: 10 }, skinField, ...STYLE_FIELDS],
    Render: RecentSales,
  },
  {
    type: "top-buy-spotlight", label: "Top buy spotlight", category: "Teams & results", icon: Medal,
    blurb: "The record buy (or the latest) with photo and price.",
    size: { w: 640, h: 260 }, props: { source: "top", skin: "glass" },
    fields: [{ key: "source", label: "Show", kind: "select", options: [{ value: "top", label: "Most expensive" }, { value: "recent", label: "Latest sale" }] }, { key: "title", label: "Title", kind: "text" }, skinField, ...STYLE_FIELDS],
    Render: Spotlight,
  },
  {
    type: "sales-ticker", label: "Sales ticker", category: "Teams & results", icon: Newspaper,
    blurb: "A scrolling line of who went where for how much.",
    size: { w: 1920, h: 64 }, props: { label: "SOLD", source: "recent", speed: 40, skin: "solid" },
    fields: [
      { key: "label", label: "Badge", kind: "text" },
      { key: "source", label: "Show", kind: "select", options: [{ value: "recent", label: "Latest sales" }, { value: "top", label: "Top buys" }] },
      { key: "speed", label: "Speed", kind: "range", min: 10, max: 100 },
      skinField, ...STYLE_FIELDS,
    ],
    Render: SalesTicker,
  },
  {
    type: "auction-progress", label: "Auction progress", category: "Teams & results", icon: BarChart3,
    blurb: "Sold, unsold and left to go, with a progress bar.",
    size: { w: 620, h: 170 }, props: { title: "Auction progress", showSpent: true, skin: "glass" },
    fields: [{ key: "title", label: "Title", kind: "text" }, { key: "showSpent", label: "Show total spent", kind: "toggle" }, skinField, ...STYLE_FIELDS],
    Render: Progress,
  },
  {
    type: "big-stat", label: "Big number", category: "Teams & results", icon: PieChart,
    blurb: "One headline figure: total spent, players sold, highest buy…",
    size: { w: 320, h: 170 }, props: { stat: "spent", skin: "glass" },
    fields: [{ key: "stat", label: "Figure", kind: "select", options: STAT_OPTIONS }, { key: "label", label: "Label", kind: "text", placeholder: "Defaults to the figure's name" }, skinField, ...STYLE_FIELDS],
    Render: BigStat,
  },
];
