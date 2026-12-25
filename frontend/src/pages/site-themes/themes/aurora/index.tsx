import { useMemo, type CSSProperties } from "react";
import { RollingNumber } from "../../../auction-themes/kit";
import type { PageProps, SiteHelpers, SiteTeam, SiteThemeModule, SiteTournament } from "../../contract";
import { joinParts, placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch } from "../../kit";
import {
  BackLink,
  Bar,
  EmptyState,
  Halo,
  ICON,
  Icon,
  MoreLink,
  PageHead,
  PlayerCard,
  PlayerGrid,
  Portrait,
  Ring,
  Rise,
  SectionHead,
  Shell,
  Stat,
  StatusChip,
  TeamBadge,
  Wash,
  glowable,
  pad2,
  readable,
  rgb,
  useMotionOn,
} from "./ui";
import Register from "./register";

/**
 * AURORA — the public pages in the Aurora auction room's language: a slow
 * aurora behind frosted glass, Sora light display type over Manrope, soft
 * unhurried motion. The live tournament glows; a team's page takes on its
 * colour in the sky; a sold player's sheet blooms in the buyer's colour.
 */

/** Day / month / year for the date block, or null when the date is not set. */
const dateParts = (iso: string) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }),
    year: d.getFullYear(),
  };
};

const SearchField = ({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) => (
  <label className="aus-field min-w-0 flex-auto">
    <Icon d={ICON.search} size={18} className="aus-ink3 shrink-0" />
    <span className="sr-only">{label}</span>
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
  </label>
);

/* ── Tournaments ──────────────────────────────────────────────────────── */

const Mini = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0">
    <div className="aur-eyebrow truncate" style={{ fontSize: 9.5, letterSpacing: "0.2em" }}>
      {label}
    </div>
    <div className="aur-num mt-1 truncate text-[15px] font-semibold">{value}</div>
  </div>
);

const CategoryChips = ({ t, helpers, prices = false }: { t: SiteTournament; helpers: SiteHelpers; prices?: boolean }) => (
  <div className="flex flex-wrap gap-1.5">
    {t.playerCategories.filter(Boolean).map((c) => (
      <span key={c} className="aur-chip">
        {c}
        {prices && <span className="aur-num text-white/90">{helpers.formatPts(t.categoryBasePrices[c] ?? 0)}</span>}
      </span>
    ))}
  </div>
);

const FeaturedTournament = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => {
  const on = useMotionOn();
  const frac = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <Rise i={3}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="aus-card aur-glass group relative block overflow-hidden p-5 sm:p-8 lg:p-10" style={{ borderRadius: 32 }}>
        <Wash />
        <span className="aus-card-glow" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={t.status} />
              <span className="aur-chip">
                <Icon d={ICON.cal} size={13} /> {helpers.formatDate(t.auctionDate)}
              </span>
            </div>
            <h2 className="aur-display mt-5 text-[clamp(30px,4.6vw,64px)] font-light leading-[1.02] tracking-[-0.035em] [text-wrap:balance]">{t.name}</h2>
            {(placeOf(t) || t.hostName) && (
              <p className="aus-ink2 mt-3 flex items-start gap-2 text-[14.5px] leading-relaxed">
                <Icon d={placeOf(t) ? ICON.pin : ICON.user} size={16} className="mt-0.5 shrink-0" />
                <span>{joinParts([placeOf(t), t.hostName && `Hosted by ${t.hostName}`])}</span>
              </p>
            )}
            <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              <Mini label="Teams" value={String(t.noOfTeams)} />
              <Mini label="Budget / team" value={`${helpers.formatPts(t.totalBudget)} Pts`} />
              <Mini label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
              <Mini label="Spent so far" value={`${helpers.formatPts(t.totalSpent)} Pts`} />
            </div>
            <div className="mt-6">
              <CategoryChips t={t} helpers={helpers} />
            </div>
          </div>
          <div className="relative flex flex-col items-center gap-6 py-2">
            <Halo className="left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2" style={{ width: 380, height: 380 }} />
            <div className={on ? "aus-float" : ""}>
              <Ring value={frac} size={196} stroke={5}>
                <div className="aur-eyebrow" style={{ fontSize: 10 }}>
                  Sold
                </div>
                <div className="aur-num mt-1 text-[44px] font-semibold leading-none tracking-[-0.04em]">
                  <RollingNumber value={t.soldCount} motionOn={on} />
                </div>
                <div className="aus-ink2 mt-1.5 text-[13px]">of {t.playerCount} registered</div>
              </Ring>
            </div>
            <span className="aus-cta aus-btn aus-btn-primary relative">
              Enter tournament <Icon d={ICON.arrowR} className="aus-arrow" />
            </span>
          </div>
        </div>
      </button>
    </Rise>
  );
};

const TournamentCard = ({ t, helpers, i }: { t: SiteTournament; helpers: SiteHelpers; i: number }) => {
  const d = dateParts(t.auctionDate);
  const done = t.status === "completed";
  const frac = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <Rise i={i} className="min-w-0">
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="aus-card flex h-full flex-col overflow-hidden p-5 sm:p-6" style={done ? ({ "--c": "167,139,250" } as CSSProperties) : undefined}>
        <span className="aus-card-glow" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className={`aur-display text-[44px] font-extralight leading-none tracking-[-0.05em] ${done ? "text-white/70" : ""}`}>{d ? d.day : "TBA"}</span>
            <span className="aus-ink2 text-[12px] font-semibold uppercase leading-tight tracking-[0.14em]">
              {d ? d.month : "Auction"}
              <br />
              {d ? d.year : "date"}
            </span>
          </div>
          <StatusChip status={t.status} />
        </div>
        <h3 className="aur-display relative mt-5 text-[21px] font-semibold leading-tight tracking-[-0.02em] [text-wrap:balance]">{t.name}</h3>
        {joinParts([t.city, t.hostName]) && <p className="aus-ink2 relative mt-1.5 truncate text-[13.5px]">{joinParts([t.city, t.hostName])}</p>}
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          <Mini label="Teams" value={String(t.noOfTeams)} />
          <Mini label="Budget" value={helpers.formatPts(t.totalBudget)} />
          <Mini label="Per team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
        </div>
        <div className="relative mt-5">
          <CategoryChips t={t} helpers={helpers} />
        </div>
        <div className="relative mt-auto pt-6">
          <div className="mb-2 flex items-baseline justify-between gap-2 text-[12.5px]">
            <span className="aus-ink2">
              <span className="aur-num font-semibold text-white">{t.playerCount}</span> registered
            </span>
            <span className="aus-ink2">
              <span className="aur-num font-semibold text-white">{t.soldCount}</span> sold
            </span>
          </div>
          <Bar value={frac} delay={0.5 + i * 0.05} />
        </div>
      </button>
    </Rise>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers } = props;
  const { live, upcoming, completed } = useMemo(() => {
    // Undated tournaments sort after dated ones.
    const when = (t: SiteTournament) => {
      const n = t.auctionDate ? +new Date(t.auctionDate) : NaN;
      return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
    };
    const by = (a: SiteTournament, b: SiteTournament) => when(a) - when(b);
    return {
      live: data.tournaments.filter((t) => t.status === "live"),
      upcoming: data.tournaments.filter((t) => t.status === "upcoming").sort(by),
      completed: data.tournaments.filter((t) => t.status === "completed").sort((a, b) => (a.auctionDate && b.auctionDate ? by(b, a) : by(a, b))),
    };
  }, [data.tournaments]);
  return (
    <Shell props={props} active="tournaments">
      <PageHead
        eyebrow="CricBid · Auctions"
        title="Tournaments"
        sub={`${data.tournaments.length} tournaments${live.length ? ` · ${live.length} auction live now` : ""} · ${upcoming.length} coming up · ${completed.length} concluded.`}
      />
      {live.length > 0 && (
        <div className="mt-10 grid gap-5 sm:mt-14">
          {live.map((t) => (
            <FeaturedTournament key={t._id} t={t} helpers={helpers} />
          ))}
        </div>
      )}
      {upcoming.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <SectionHead title="Coming up" count={upcoming.length} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((t, i) => (
              <TournamentCard key={t._id} t={t} helpers={helpers} i={i + 4} />
            ))}
          </div>
        </section>
      )}
      {completed.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <SectionHead title="Concluded" count={completed.length} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {completed.map((t, i) => (
              <TournamentCard key={t._id} t={t} helpers={helpers} i={i + 7} />
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const frac = t.playerCount ? t.soldCount / t.playerCount : 0;
  const top = useMemo(() => data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5), [data.players]);
  const teams = useMemo(() => [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent), [data.teams]);
  const cats = t.playerCategories.filter(Boolean);
  const maxBase = Math.max(1, ...cats.map((c) => t.categoryBasePrices[c] ?? 0));

  return (
    <Shell props={props} active="tournaments">
      <BackLink label="All tournaments" onClick={() => helpers.go.tournaments()} />

      <Rise>
        <section className="aur-glass relative overflow-hidden p-5 sm:p-9 lg:p-12" style={{ borderRadius: 34 }}>
          <Wash />
          <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={t.status} />
                <span className="aur-chip">
                  <Icon d={ICON.cal} size={13} /> Auction {helpers.formatDate(t.auctionDate)}
                </span>
              </div>
              <h1 className="aur-display mt-6 text-[clamp(36px,6.2vw,88px)] font-extralight leading-[0.98] tracking-[-0.04em] [text-wrap:balance]">{t.name}</h1>
              {(placeOf(t) || t.hostName) && (
                <div className="aus-ink2 mt-5 flex flex-col gap-2 text-[14.5px] sm:flex-row sm:flex-wrap sm:gap-x-6">
                  {placeOf(t) && (
                    <span className="flex items-start gap-2">
                      <Icon d={ICON.pin} size={16} className="mt-0.5 shrink-0" />
                      {placeOf(t)}
                    </span>
                  )}
                  {t.hostName && (
                    <span className="flex items-start gap-2">
                      <Icon d={ICON.user} size={16} className="mt-0.5 shrink-0" />
                      Hosted by {t.hostName}
                    </span>
                  )}
                </div>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => helpers.go.players()} className="aus-btn aus-btn-primary">
                  Explore players <Icon d={ICON.arrowR} className="aus-arrow" />
                </button>
                <button type="button" onClick={() => helpers.go.teams()} className="aus-btn aus-btn-ghost">
                  View teams
                </button>
              </div>
            </div>
            <div className="relative flex justify-center py-4">
              <Halo className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 400, height: 400 }} />
              <div className={motionOn ? "aus-float" : ""}>
                <Ring value={frac} size={220} stroke={5}>
                  <div className="aur-eyebrow" style={{ fontSize: 10 }}>
                    Spent so far
                  </div>
                  <div className="aur-num mt-1.5 text-[38px] font-semibold leading-none tracking-[-0.04em]">
                    <RollingNumber value={t.totalSpent} motionOn={motionOn} />
                  </div>
                  <div className="aus-ink2 mt-1 text-[12.5px]">Pts across {t.soldCount} buys</div>
                </Ring>
              </div>
            </div>
          </div>
        </section>
      </Rise>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat i={1} label="Teams" value={t.noOfTeams} />
        <Stat i={2} label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="Pts" />
        <Stat i={3} label="Players / team" value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`} />
        <Stat i={4} label="Sold / registered" value={`${t.soldCount}/${t.playerCount}`} />
        <div className="col-span-2 lg:col-span-1">
          <Stat i={5} label="Total spent" value={helpers.formatPts(t.totalSpent)} unit="Pts" />
        </div>
      </div>

      {cats.length > 0 && (
      <section className="mt-14 sm:mt-20">
        <SectionHead title="Categories & base prices" count={cats.length} />
        <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${cats.length === 3 ? "lg:grid-cols-3" : cats.length <= 2 ? "" : "lg:grid-cols-4"}`}>
          {cats.map((c, i) => {
            const v = t.categoryBasePrices[c] ?? 0;
            return (
              <Rise key={c} i={i} className="aus-card relative overflow-hidden px-4 py-5 sm:px-6 sm:py-6">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="aur-display text-[22px] font-light tracking-[-0.02em] sm:text-[28px]">{c === "Icon" ? "Icon" : `Category ${c}`}</span>
                </div>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="aur-num text-[26px] font-semibold leading-none tracking-[-0.03em] sm:text-[32px]">{helpers.formatPts(v)}</span>
                  <span className="aus-ink3 text-[12px] font-semibold">Pts base</span>
                </div>
                <div className="mt-4">
                  <Bar value={v / maxBase} delay={0.4 + i * 0.08} />
                </div>
              </Rise>
            );
          })}
        </div>
      </section>
      )}

      {top.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <SectionHead title="Top buys" count={top.length} action={<MoreLink label="All players" onClick={() => helpers.go.players()} />} />
          <div className="hidden gap-4 lg:grid lg:grid-cols-5">
            {top.map((p, i) => {
              const c = helpers.teamColour(p.teamName);
              return (
                <Rise key={p._id} i={i} className="min-w-0">
                  <button type="button" onClick={() => helpers.openPlayer(p)} className="aus-card block overflow-hidden p-2" style={{ "--c": rgb(glowable(c)) } as CSSProperties}>
                    <span className="aus-card-glow" />
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] bg-[#0a0f22]">
                      <Portrait p={p} helpers={helpers} monogram={44} />
                      <span className="aur-display absolute bottom-2 left-3 text-[52px] font-extralight leading-none tracking-[-0.05em] text-white/90">{pad2(i + 1)}</span>
                    </div>
                    <div className="px-2 pb-2 pt-3">
                      <div className="aur-display truncate text-[16px] font-semibold" title={p.name}>
                        {p.name}
                      </div>
                      <div className="mt-1 truncate text-[12.5px] font-semibold" style={{ color: readable(c) }}>
                        {p.teamName}
                      </div>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="aur-num text-[20px] font-semibold tracking-[-0.02em]">{helpers.formatPts(p.amtSold ?? 0)}</span>
                        <span className="aus-ink3 text-[11px] font-semibold">Pts</span>
                      </div>
                    </div>
                  </button>
                </Rise>
              );
            })}
          </div>
          <div className="aur-glass flex flex-col p-2 lg:hidden" style={{ borderRadius: 24 }}>
            {top.map((p, i) => {
              const c = helpers.teamColour(p.teamName);
              return (
                <Rise key={p._id} i={i}>
                  <button type="button" onClick={() => helpers.openPlayer(p)} className="flex w-full items-center gap-3 rounded-[18px] px-2 py-2.5 text-left transition-colors duration-500 hover:bg-white/[0.05]">
                    <span className="aur-display aus-ink3 w-7 shrink-0 text-center text-[20px] font-extralight">{pad2(i + 1)}</span>
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#0a0f22]">
                      <Portrait p={p} helpers={helpers} monogram={16} shade={false} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="aur-display block truncate text-[15px] font-semibold">{p.name}</span>
                      <span className="block truncate text-[12.5px] font-semibold" style={{ color: readable(c) }}>
                        {p.teamName}
                      </span>
                    </span>
                    <span className="aur-num shrink-0 text-[16px] font-semibold">{helpers.formatPts(p.amtSold ?? 0)}</span>
                  </button>
                </Rise>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-14 sm:mt-20">
        <SectionHead title="Teams" count={teams.length} action={<MoreLink label="All teams" onClick={() => helpers.go.teams()} />} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {teams.map((tm, i) => {
            const c = helpers.teamColour(tm);
            return (
              <Rise key={tm._id} i={i} className="min-w-0">
                <button type="button" onClick={() => helpers.go.team(tm._id)} className="aus-card flex items-center gap-3.5 overflow-hidden p-3.5" style={{ "--c": rgb(glowable(c)) } as CSSProperties}>
                  <span className="aus-card-glow" />
                  <TeamBadge team={tm} helpers={helpers} size={46} />
                  <span className="relative min-w-0 flex-1">
                    <span className="aur-display block truncate text-[15px] font-semibold">{tm.name}</span>
                    <span className="aus-ink2 block truncate text-[12.5px]">
                      {helpers.formatPts(tm.totalSpent)} Pts · {tm.players.length}/{tm.maxPlayersPerTeam} players
                    </span>
                  </span>
                </button>
              </Rise>
            );
          })}
        </div>
      </section>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const cats = ["all", ...data.tournament.playerCategories.filter(Boolean)];
  const clear = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell props={props} active="players">
      <PageHead
        eyebrow={data.tournament.name}
        title="Player registry"
        sub={`${data.players.length} players registered · ${data.players.filter((p) => p.state === "sold").length} sold so far. Tap a player to see their details.`}
      />

      <Rise i={3} className="aur-glass mt-8 flex flex-col gap-3 p-3 sm:mt-10 sm:p-4" style={{ borderRadius: 30 }}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchField value={f.query} onChange={f.setQuery} label="Search players" placeholder="Search name, skill, city, team or No." />
          <div className="aus-seg self-start" role="group" aria-label="Category">
            {cats.map((c) => (
              <button key={c} type="button" className="aus-seg-btn" aria-pressed={f.category === c} onClick={() => f.setCategory(c)}>
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-[22px] border border-white/10 bg-[rgba(4,7,18,0.4)] p-1 sm:inline-flex sm:self-start sm:rounded-full" role="group" aria-label="Auction state">
          {(["all", "sold", "unsold", "remaining"] as const).map((s) => (
            <button key={s} type="button" className="aus-seg-btn" aria-pressed={f.state === s} onClick={() => f.setState(s)}>
              {s === "all" ? "All" : s === "sold" ? "Sold" : s === "unsold" ? "Unsold" : "Yet to bid"}
              <span className="aus-count">{f.counts[s]}</span>
            </button>
          ))}
        </div>
      </Rise>

      <div className="mb-4 mt-8 flex items-center gap-4">
        <span className="aur-eyebrow shrink-0" aria-live="polite">
          Showing {f.filtered.length} of {data.players.length}
        </span>
        <div className="aur-hairline flex-1" />
      </div>

      {f.filtered.length ? (
        <PlayerGrid players={f.filtered} helpers={helpers} />
      ) : (
        <EmptyState
          title="No players match"
          body="Try another name, skill or city, or clear the filters to see the whole registry."
          action={
            <button type="button" onClick={clear} className="aus-btn aus-btn-ghost">
              Clear filters
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const TeamCard = ({ t, helpers, i }: { t: SiteTeam; helpers: SiteHelpers; i: number }) => {
  const c = helpers.teamColour(t);
  const rc = readable(c);
  return (
    <Rise i={i} className="min-w-0">
      <button type="button" onClick={() => helpers.go.team(t._id)} className="aus-card flex h-full flex-col overflow-hidden p-5" style={{ "--c": rgb(glowable(c)) } as CSSProperties}>
        <Wash tint={c} strength={0.22} />
        <span className="aus-card-glow" />
        <div className="relative flex items-center gap-3.5">
          <TeamBadge team={t} helpers={helpers} size={54} />
          <div className="min-w-0">
            <div className="aur-display truncate text-[18px] font-semibold tracking-[-0.015em]">{t.name}</div>
            <div className="aus-ink2 truncate text-[13px]">{t.owner.name ? `Owner · ${t.owner.name}` : "Owner TBA"}</div>
          </div>
        </div>
        <div className="relative mt-6 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="aur-eyebrow" style={{ fontSize: 10 }}>
              Purse left
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="aur-num text-[32px] font-semibold leading-none tracking-[-0.04em]">{helpers.formatPts(t.remainingBudget)}</span>
              <span className="aus-ink3 text-[12px] font-semibold">Pts</span>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="aur-eyebrow" style={{ fontSize: 10 }}>
              Spent
            </div>
            <div className="aur-num mt-1.5 text-[16px] font-semibold">{helpers.formatPts(t.totalSpent)}</div>
          </div>
        </div>
        <div className="relative mt-3">
          <Bar value={purseUsed(t)} colour={rc} delay={0.5 + i * 0.05} />
        </div>
        <div className="aus-ink2 relative mt-4 flex items-baseline justify-between text-[12.5px]">
          <span>Squad</span>
          <span>
            <span className="aur-num font-semibold text-white">{t.players.length}</span> / {t.maxPlayersPerTeam}
          </span>
        </div>
        <div className="relative mt-2 flex gap-[3px]" aria-hidden>
          {Array.from({ length: t.maxPlayersPerTeam }, (_, k) => (
            <span key={k} className="h-1.5 flex-1 rounded-full" style={{ background: k < t.players.length ? rc : "rgba(255,255,255,0.08)", boxShadow: k < t.players.length ? `0 0 6px ${rc}` : undefined }} />
          ))}
        </div>
        <div className="aur-hairline relative mb-3.5 mt-5" />
        <div className="relative mt-auto flex min-h-[40px] items-center gap-3">
          {t.topBuy ? (
            <>
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#0a0f22]">
                <Portrait p={t.topBuy} helpers={helpers} monogram={14} shade={false} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="aur-eyebrow block" style={{ fontSize: 9.5 }}>
                  Top buy
                </span>
                <span className="block truncate text-[13.5px] font-semibold">{t.topBuy.name}</span>
              </span>
              <span className="aur-num shrink-0 text-[14px] font-semibold" style={{ color: rc }}>
                {helpers.formatPts(t.topBuy.amtSold ?? 0)}
              </span>
            </>
          ) : (
            <span className="aus-ink3 text-[13px]">No buys yet</span>
          )}
        </div>
      </button>
    </Rise>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((n, t) => n + t.totalSpent, 0);
  return (
    <Shell props={props} active="teams">
      <PageHead eyebrow={data.tournament.name} title="Teams" sub={`${data.teams.length} franchises · ${helpers.formatPts(spent)} Pts spent between them.`} />
      <Rise i={3} className="aur-glass mt-8 p-3 sm:mt-10 sm:p-4" style={{ borderRadius: 30 }}>
        <SearchField value={s.query} onChange={s.setQuery} label="Search teams, owners or players" placeholder="Search teams, owners or players" />
      </Rise>
      <div className="mb-4 mt-8 flex items-center gap-4">
        <span className="aur-eyebrow shrink-0" aria-live="polite">
          {s.filtered.length} of {data.teams.length} teams
        </span>
        <div className="aur-hairline flex-1" />
      </div>
      {s.filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {s.filtered.map((t, i) => (
            <TeamCard key={t._id} t={t} helpers={helpers} i={i} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No teams match"
          body="Search by team name, owner or any player in a squad."
          action={
            <button type="button" onClick={() => s.setQuery("")} className="aus-btn aus-btn-ghost">
              Clear search
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const rc = readable(c);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  // Owner always shows ("TBA" when unnamed); mobile and email only when present.
  const contacts = (
    [
      [ICON.user, "Owner", t.owner.name || "TBA"],
      [ICON.phone, "Mobile", t.owner.mobile],
      [ICON.mail, "Email", t.owner.email],
    ] as const
  ).filter((row) => Boolean(row[2]));
  return (
    <Shell props={props} active="teams" tint={c}>
      <BackLink label="All teams" onClick={() => helpers.go.teams()} />
      <Rise>
        <section className="aur-glass relative overflow-hidden p-5 sm:p-9 lg:p-12" style={{ borderRadius: 34 }}>
          <Wash tint={c} strength={0.3} />
          <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
                <TeamBadge team={t} helpers={helpers} size={96} />
                <div className="min-w-0">
                  <div className="aur-eyebrow" style={{ color: rc }}>
                    Team · {data.tournament.name}
                  </div>
                  <h1 className="aur-display mt-3 break-words text-[clamp(36px,6vw,80px)] font-extralight leading-[0.98] tracking-[-0.04em]">{t.name}</h1>
                </div>
              </div>
              <div className={`mt-8 grid gap-2 ${contacts.length === 3 ? "sm:grid-cols-3" : contacts.length === 2 ? "sm:grid-cols-2" : "sm:max-w-[360px]"}`}>
                {contacts.map(([d, label, v]) => (
                  <div key={label} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06]" style={{ color: rc }}>
                      <Icon d={d} size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="aur-eyebrow block" style={{ fontSize: 9.5 }}>
                        {label}
                      </span>
                      <span className="block break-all text-[14px] font-semibold leading-snug">{v}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative flex justify-center py-2">
              <Halo className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 380, height: 380 }} />
              <div className={motionOn ? "aus-float" : ""}>
                <Ring value={purseUsed(t)} size={210} stroke={5} colour={rc}>
                  <div className="aur-eyebrow" style={{ fontSize: 10 }}>
                    Purse left
                  </div>
                  <div className="aur-num mt-1.5 text-[38px] font-semibold leading-none tracking-[-0.04em]">
                    <RollingNumber value={t.remainingBudget} motionOn={motionOn} />
                  </div>
                  <div className="aus-ink2 mt-1 text-[12.5px]">Pts of {helpers.formatPts(t.totalSpent + t.remainingBudget)}</div>
                </Ring>
              </div>
            </div>
          </div>
        </section>
      </Rise>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat i={1} label="Spent" value={helpers.formatPts(t.totalSpent)} unit="Pts" />
        <Stat i={2} label="Left" value={helpers.formatPts(t.remainingBudget)} unit="Pts" />
        <Stat i={3} label="Squad" value={`${t.players.length}/${t.maxPlayersPerTeam}`} />
        <Stat i={4} label="Slots open" value={open} />
      </div>
      <Rise i={5} className="mt-4 px-1">
        <div className="aus-ink2 mb-2 flex justify-between text-[12.5px]">
          <span>Squad filled</span>
          <span className="aur-num">{Math.round(squadFill(t) * 100)}%</span>
        </div>
        <Bar value={squadFill(t)} colour={rc} delay={0.6} />
      </Rise>

      <section className="mt-14 sm:mt-20">
        <SectionHead title="The squad" count={`${t.players.length} players`} />
        {t.players.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {t.players.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
            ))}
          </div>
        ) : (
          <EmptyState title="No players yet" body="The squad fills as the auction goes. Every buy will appear here, most expensive first." />
        )}
      </section>
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
