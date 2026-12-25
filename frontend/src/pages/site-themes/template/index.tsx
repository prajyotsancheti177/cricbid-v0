import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto } from "../../auction-themes/kit";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament } from "../contract";
import { STATE_LABEL, purseUsed, squadFill, usePlayerFilters, useTeamSearch } from "../kit";

/**
 * Reference site theme: plain, correct, complete. Shows every piece of data
 * each page must carry and how the helpers are used. Copy it to start a theme,
 * then make it yours.
 */

const STATUS_LABEL = { upcoming: "Upcoming", live: "Auction live", completed: "Completed" } as const;

const Shell = ({ helpers, active, children, props }: { helpers: SiteHelpers; active: string; children: ReactNode; props: PageProps }) => (
  <div className="min-h-screen bg-zinc-950 pb-24 text-zinc-100">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <button type="button" onClick={helpers.go.tournaments} className="text-lg font-black">CricBid</button>
        <nav className="flex gap-1 text-sm">
          {(
            [
              ["tournaments", "Tournaments", helpers.go.tournaments],
              ["players", "Players", helpers.go.players],
              ["teams", "Teams", helpers.go.teams],
            ] as const
          ).map(([k, label, go]) => (
            <button key={k} type="button" onClick={() => go()} className={`rounded-lg px-3 py-1.5 ${active === k ? "bg-white text-black" : "hover:bg-white/10"}`}>
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    <PlayerPanel {...props} />
  </div>
);

const Avatar = ({ p, helpers, className }: { p: SitePlayer; helpers: SiteHelpers; className: string }) => (
  <div className={`overflow-hidden rounded-xl bg-zinc-800 ${className}`}>
    <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="text-2xl" />
  </div>
);

const TeamBadge = ({ team, helpers, size = 40 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => (
  <span className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: helpers.teamColour(team), fontSize: size * 0.36 }}>
    {team.short}
  </span>
);

const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="rounded-xl border border-white/10 p-3">
    <div className="text-xs uppercase tracking-wider text-zinc-400">{label}</div>
    <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
  </div>
);

const TournamentCard = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => (
  <button type="button" onClick={() => helpers.go.tournament(t._id)} className="rounded-2xl border border-white/10 p-4 text-left hover:border-white/30">
    <div className="text-xs font-semibold text-zinc-400">{STATUS_LABEL[t.status]} · {helpers.formatDate(t.auctionDate)}</div>
    <h3 className="mt-1 text-lg font-bold">{t.name}</h3>
    <div className="text-sm text-zinc-400">{t.city} · {t.hostName}</div>
    <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
      <div><div className="text-zinc-500">Teams</div>{t.noOfTeams}</div>
      <div><div className="text-zinc-500">Budget</div>{helpers.formatPts(t.totalBudget)}</div>
      <div><div className="text-zinc-500">Players/Team</div>{t.minPlayersPerTeam}–{t.maxPlayersPerTeam}</div>
    </div>
    <div className="mt-3 flex flex-wrap gap-1">
      {t.playerCategories.map((c) => <span key={c} className="rounded bg-white/10 px-2 py-0.5 text-xs">{c}</span>)}
    </div>
  </button>
);

const PlayerCardView = ({ p, helpers }: { p: SitePlayer; helpers: SiteHelpers }) => (
  <button type="button" onClick={() => helpers.openPlayer(p)} className="overflow-hidden rounded-2xl border border-white/10 text-left hover:border-white/30">
    <Avatar p={p} helpers={helpers} className="aspect-[4/5] w-full rounded-none" />
    <div className="p-3">
      <div className="text-xs text-zinc-400">#{p.auctionSerialNumber} · {p.playerCategory} · {p.skill}</div>
      <div className="truncate font-bold">{p.name}</div>
      <div className="mt-1 text-sm">
        {p.state === "sold" ? (
          <span style={{ color: helpers.teamColour(p.teamName) }}>{p.teamName} · {helpers.formatPts(p.amtSold ?? 0)} Pts</span>
        ) : (
          <span className="text-zinc-400">{STATE_LABEL[p.state]} · Base {helpers.formatPts(p.basePrice)}</span>
        )}
      </div>
    </div>
  </button>
);

const PlayerPanel = ({ selectedPlayer: p, helpers }: PageProps) => (
  <AnimatePresence>
    {p && (
      <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => helpers.openPlayer(null)}>
        <motion.div
          role="dialog"
          aria-label={p.name}
          className="w-full max-w-md rounded-t-2xl bg-zinc-900 p-5 sm:rounded-2xl"
          initial={{ y: 40 }}
          animate={{ y: 0 }}
          exit={{ y: 40 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex gap-4">
            <Avatar p={p} helpers={helpers} className="h-28 w-24 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs text-zinc-400">#{p.auctionSerialNumber} · {p.playerCategory}</div>
              <h2 className="text-xl font-bold">{p.name}</h2>
              <div className="text-sm text-zinc-400">{p.skill} · {p.age} yrs · {p.city}</div>
              <div className="mt-1 text-sm">{p.battingStyle} · {p.bowlingStyle}</div>
              <div className="mt-1 text-sm text-zinc-300">{p.form}</div>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-white/5 p-3 text-sm">
            {p.state === "sold" ? `Sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : `${STATE_LABEL[p.state]} · base price ${helpers.formatPts(p.basePrice)} Pts`}
          </div>
          <button type="button" className="mt-4 w-full rounded-xl bg-white py-2 font-semibold text-black" onClick={() => helpers.openPlayer(null)}>Close</button>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const Tournaments = (props: PageProps) => {
  const { data, helpers } = props;
  return (
    <Shell helpers={helpers} active="tournaments" props={props}>
      <h1 className="text-3xl font-black">Tournaments</h1>
      <p className="text-zinc-400">{data.tournaments.length} tournaments</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.tournaments.map((t) => <TournamentCard key={t._id} t={t} helpers={helpers} />)}
      </div>
    </Shell>
  );
};

const Tournament = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.tournament;
  return (
    <Shell helpers={helpers} active="tournaments" props={props}>
      <button type="button" onClick={helpers.go.tournaments} className="text-sm text-zinc-400">← All tournaments</button>
      <h1 className="mt-2 text-3xl font-black">{t.name}</h1>
      <p className="text-zinc-400">{STATUS_LABEL[t.status]} · Auction {helpers.formatDate(t.auctionDate)} · {t.venue}, {t.city} · by {t.hostName}</p>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Teams" value={t.noOfTeams} />
        <Stat label="Budget / team" value={`${helpers.formatPts(t.totalBudget)} Pts`} />
        <Stat label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
        <Stat label="Players sold" value={`${t.soldCount} / ${t.playerCount}`} />
      </div>
      <h2 className="mt-8 font-bold">Categories and base prices</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {t.playerCategories.map((c) => <span key={c} className="rounded-lg bg-white/10 px-3 py-1 text-sm">{c} · {helpers.formatPts(t.categoryBasePrices[c])} Pts</span>)}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={helpers.go.players} className="rounded-xl bg-white px-4 py-2 font-semibold text-black">View players</button>
        <button type="button" onClick={helpers.go.teams} className="rounded-xl border border-white/20 px-4 py-2 font-semibold">View teams</button>
      </div>
    </Shell>
  );
};

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  return (
    <Shell helpers={helpers} active="players" props={props}>
      <h1 className="text-3xl font-black">Player registry</h1>
      <p className="text-zinc-400">{data.tournament.name}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input value={f.query} onChange={(e) => f.setQuery(e.target.value)} placeholder="Search players" className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2" />
        <select value={f.category} onChange={(e) => f.setCategory(e.target.value)} className="rounded-xl bg-white/10 px-3 py-2">
          <option value="all">All categories</option>
          {data.tournament.playerCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {(["all", "sold", "unsold", "remaining"] as const).map((s) => (
          <button key={s} type="button" onClick={() => f.setState(s)} className={`rounded-full px-3 py-1 ${f.state === s ? "bg-white text-black" : "bg-white/10"}`}>
            {s === "all" ? "All" : STATE_LABEL[s]} {f.counts[s]}
          </button>
        ))}
      </div>
      {f.filtered.length ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {f.filtered.map((p) => <PlayerCardView key={p._id} p={p} helpers={helpers} />)}
        </div>
      ) : (
        <p className="mt-10 text-center text-zinc-400">No players match these filters.</p>
      )}
    </Shell>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell helpers={helpers} active="teams" props={props}>
      <h1 className="text-3xl font-black">Teams</h1>
      <p className="text-zinc-400">{data.tournament.name}</p>
      <input value={s.query} onChange={(e) => s.setQuery(e.target.value)} placeholder="Search teams, owners or players" className="mt-4 w-full rounded-xl bg-white/10 px-3 py-2" />
      {s.filtered.length ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {s.filtered.map((t) => (
            <button key={t._id} type="button" onClick={() => helpers.go.team(t._id)} className="rounded-2xl border border-white/10 p-4 text-left hover:border-white/30">
              <div className="flex items-center gap-3">
                <TeamBadge team={t} helpers={helpers} />
                <div className="min-w-0">
                  <div className="truncate font-bold">{t.name}</div>
                  <div className="truncate text-xs text-zinc-400">Owner {t.owner.name}</div>
                </div>
              </div>
              <div className="mt-3 text-sm">{helpers.formatPts(t.remainingBudget)} Pts left · {t.players.length}/{t.maxPlayersPerTeam} players</div>
              <div className="mt-2 h-1.5 rounded bg-white/10"><div className="h-full rounded" style={{ width: `${purseUsed(t) * 100}%`, background: helpers.teamColour(t) }} /></div>
              {t.topBuy && <div className="mt-2 truncate text-xs text-zinc-400">Top buy {t.topBuy.name} · {helpers.formatPts(t.topBuy.amtSold ?? 0)}</div>}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center text-zinc-400">No teams match your search.</p>
      )}
    </Shell>
  );
};

const Team = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.team;
  return (
    <Shell helpers={helpers} active="teams" props={props}>
      <button type="button" onClick={helpers.go.teams} className="text-sm text-zinc-400">← Back to teams</button>
      <div className="mt-3 flex items-center gap-4">
        <TeamBadge team={t} helpers={helpers} size={64} />
        <div>
          <h1 className="text-3xl font-black">{t.name}</h1>
          <p className="text-zinc-400">Owner {t.owner.name} · {t.owner.mobile} · {t.owner.email}</p>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Spent" value={`${helpers.formatPts(t.totalSpent)} Pts`} />
        <Stat label="Left" value={`${helpers.formatPts(t.remainingBudget)} Pts`} />
        <Stat label="Squad" value={`${t.players.length} / ${t.maxPlayersPerTeam}`} />
        <Stat label="Slots open" value={t.maxPlayersPerTeam - t.players.length} />
      </div>
      <div className="mt-2 h-1.5 rounded bg-white/10"><div className="h-full rounded bg-white" style={{ width: `${squadFill(t) * 100}%` }} /></div>
      <h2 className="mt-8 font-bold">Squad</h2>
      {t.players.length ? (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {t.players.map((p) => <PlayerCardView key={p._id} p={p} helpers={helpers} />)}
        </div>
      ) : (
        <p className="mt-6 text-zinc-400">No players in the squad yet.</p>
      )}
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team };
export default theme;
