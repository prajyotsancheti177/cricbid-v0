import { useId, useMemo, type ReactNode } from "react";
import { motion } from "framer-motion";
import { PlayerPhoto, RollingNumber } from "../../../auction-themes/kit";
import {
  Diya,
  Mandala,
  MehndiCorner,
  MiniGarland,
} from "../../../auction-themes/themes/utsav/ornaments";
import type {
  PageProps,
  SiteHelpers,
  SiteTeam,
  SiteThemeModule,
  SiteTournament,
} from "../../contract";
import {
  STATE_LABEL,
  joinParts,
  placeOf,
  purseUsed,
  usePlayerFilters,
  useTeamSearch,
} from "../../kit";
import {
  BackLink,
  CartButton,
  EASE,
  EmptyState,
  Medallion,
  PageTitle,
  PlayerGrid,
  SectionTitle,
  Shell,
  SquadGarland,
  StatTile,
  StatusChip,
  TeamMedallion,
  glow,
  rgb,
  rise,
  stagger,
} from "./parts";
import Register from "./register";

/**
 * UTSAV site pages: the tournament as a festival. Maroon and indigo grounds
 * under a marigold toran, invitations for tournaments, jharokha windows for
 * players, rosette medallions for teams, and a garland that fills as a squad
 * is bought.
 */

/** Day, month and year of a date, or null when the date is not set. */
const dateParts = (iso: string) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return {
    day: d.getDate(),
    mon: d.toLocaleDateString("en-IN", { month: "short" }),
    yr: d.getFullYear(),
  };
};

/* ── Progress medallion: a rangoli with a ring that fills ──────────────── */

const SoldRangoli = ({
  sold,
  total,
  motionOn,
  label = "sold",
}: {
  sold: number;
  total: number;
  motionOn: boolean;
  label?: string;
}) => {
  const id = useId().replace(/:/g, "");
  const frac = total ? Math.min(1, sold / total) : 0;
  return (
    <div className="relative aspect-square w-full">
      <motion.div
        className="pointer-events-none absolute inset-0"
        initial={{ scale: 0.35, rotate: -120, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 0.84, 0.3, 1] }}
      >
        <div className={`h-full w-full ${motionOn ? "ut-spin" : ""}`}>
          <Mandala className="h-full w-full" style={{ opacity: 0.5 }} />
        </div>
      </motion.div>
      <div
        className="absolute inset-[24%] rounded-full"
        style={{
          background:
            "radial-gradient(closest-side, rgba(34,6,20,0.95), rgba(34,6,20,0.75) 70%, transparent)",
        }}
      />
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-[22%] h-[56%] w-[56%] -rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbbf24" />
            <stop offset="0.5" stopColor="#f97316" />
            <stop offset="1" stopColor="#db2777" />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="rgba(232,182,76,0.22)"
          strokeWidth="4"
        />
        <motion.circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={`url(#${id}g)`}
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: frac }}
          transition={{ duration: 1.4, delay: 0.4, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="ut-display ut-num text-[clamp(2.4rem,7vw,3.6rem)] leading-none text-[#ffe3a3]">
          <RollingNumber value={sold} motionOn={motionOn} />
        </span>
        <span className="mt-1 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#f6d58b]/85">
          of {total} {label}
        </span>
      </div>
    </div>
  );
};

const HeroNum = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="min-w-0">
    <div className="uts-cap !text-[10px]">{label}</div>
    <div className="ut-display ut-num mt-1 truncate text-[1.45rem] leading-none text-[#fff3dc]">
      {children}
    </div>
  </div>
);

/* ── Tournaments ───────────────────────────────────────────────────────── */

const LiveHero = ({
  t,
  helpers,
  motionOn,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
  motionOn: boolean;
}) => (
  <motion.div {...rise(0.15)} className="mt-10">
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="uts-hero ut-panel group relative block w-full overflow-hidden rounded-[30px] text-left transition-[border-color] duration-300 hover:border-[#f6d58b]/70"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 80% at 80% 50%, rgba(219,39,119,0.32), transparent 70%), radial-gradient(ellipse 50% 60% at 10% 0%, rgba(249,115,22,0.2), transparent 70%)",
        }}
      />
      <MehndiCorner className="pointer-events-none absolute left-3 top-3 h-14 w-14 opacity-75" />
      <MehndiCorner className="pointer-events-none absolute right-3 top-3 h-14 w-14 rotate-90 opacity-75" />
      <MehndiCorner className="pointer-events-none absolute bottom-3 right-3 h-14 w-14 rotate-180 opacity-75" />
      <MehndiCorner className="pointer-events-none absolute bottom-3 left-3 h-14 w-14 -rotate-90 opacity-75" />
      <div className="relative grid gap-6 p-6 pt-9 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:items-center md:gap-10 md:p-12">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={t.status} />
            <span className="ut-chip text-[13px]">
              {helpers.formatDate(t.auctionDate)}
            </span>
          </div>
          <div className="ut-display ut-balance uts-break mt-4 text-[clamp(2.1rem,4.8vw,3.8rem)] leading-[1.04] text-[#fff3dc]">
            {t.name}
          </div>
          <div className="mt-2 text-[15px] text-[#f6d58b]/90 empty:hidden">
            {joinParts([placeOf(t), t.hostName && `Hosted by ${t.hostName}`])}
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            <HeroNum label="Teams">{t.noOfTeams}</HeroNum>
            <HeroNum label="Budget / team">
              {helpers.formatPts(t.totalBudget)}
            </HeroNum>
            <HeroNum label="Players / team">
              {t.minPlayersPerTeam}–{t.maxPlayersPerTeam}
            </HeroNum>
            <HeroNum label="Registered">{t.playerCount}</HeroNum>
            <HeroNum label="Sold">{t.soldCount}</HeroNum>
            <HeroNum label="Spent (Pts)">
              {helpers.formatPts(t.totalSpent)}
            </HeroNum>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 empty:hidden">
            {t.playerCategories.filter(Boolean).map((c) => (
              <span
                key={c}
                className="rounded-full border border-[#e8b64c]/40 bg-[#2a0716]/60 px-3 py-1 text-[12px] text-[#f6d58b]"
              >
                <span className="font-semibold text-[#fff3dc]">{c}</span> ·{" "}
                {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
              </span>
            ))}
          </div>
          <span className="uts-cartbtn uts-primary mt-8 h-12">
            <span
              className="uts-edge ut-cart"
              style={{ ["--ut-notch" as string]: "1em" }}
            >
              <span
                className="uts-fill ut-cart text-[15px]"
                style={{ ["--ut-notch" as string]: "0.95em" }}
              >
                Enter the tournament{" "}
                <span className="uts-cta-arrow" aria-hidden="true">
                  →
                </span>
              </span>
            </span>
          </span>
        </div>
        <div className="relative mx-auto w-full max-w-[380px]">
          <SoldRangoli
            sold={t.soldCount}
            total={t.playerCount}
            motionOn={motionOn}
          />
          <div className="-mt-6 flex items-end justify-center gap-6">
            <Diya size={40} />
            <Diya size={50} style={{ marginBottom: 6 }} />
            <Diya size={40} />
          </div>
        </div>
      </div>
    </button>
  </motion.div>
);

const TNum = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="min-w-0">
    <div className="ut-display ut-num truncate text-[1.2rem] leading-none text-[#fff3dc]">
      {value}
    </div>
    <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f6d58b]/75">
      {label}
    </div>
  </div>
);

const TournamentCard = ({
  t,
  helpers,
}: {
  t: SiteTournament;
  helpers: SiteHelpers;
}) => {
  const done = t.status === "completed";
  const date = dateParts(t.auctionDate);
  const frac = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className={`ut-tile group flex h-full w-full flex-col rounded-[22px] p-5 pt-8 ${done ? "uts-dusk" : ""}`}
    >
      <div
        className={`pointer-events-none absolute inset-x-5 top-0 h-4 ${done ? "opacity-35 grayscale" : ""}`}
      >
        <MiniGarland className="h-full w-full" count={22} />
      </div>
      <div className="flex items-center gap-4">
        <Medallion
          size={70}
          petal={done ? "#6b6480" : "#f97316"}
          disc={done ? "#1d1830" : "#3b0a1c"}
        >
          {date ? (
            <>
              <span className="ut-display ut-num text-[1.45rem] text-[#ffe3a3]">
                {date.day}
              </span>
              <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#f6d58b]">
                {date.mon}
              </span>
            </>
          ) : (
            <>
              <span className="ut-display text-[1.05rem] text-[#ffe3a3]">
                TBA
              </span>
              <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#f6d58b]">
                Date
              </span>
            </>
          )}
        </Medallion>
        <div className="min-w-0 flex-1">
          <StatusChip status={t.status} />
          <div className="mt-2 truncate text-[13px] text-[#fff3dc]/80">
            {joinParts([
              t.city,
              date ? String(date.yr) : "Auction date to be announced",
            ])}
          </div>
        </div>
      </div>
      <div className="ut-display ut-balance uts-break mt-5 text-[1.65rem] leading-[1.1] text-[#fff3dc]">
        {t.name}
      </div>
      {t.hostName && (
        <div className="mt-1 truncate text-[13px] text-[#f6d58b]/85">
          Hosted by {t.hostName}
        </div>
      )}
      <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#e8b64c]/15 py-3">
        <TNum label="Teams" value={t.noOfTeams} />
        <TNum label="Budget" value={helpers.formatPts(t.totalBudget)} />
        <TNum
          label="Per team"
          value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5 empty:hidden">
        {t.playerCategories.filter(Boolean).map((c) => (
          <span
            key={c}
            className="rounded-full border border-[#e8b64c]/30 px-2.5 py-0.5 text-[11.5px] text-[#f6d58b]"
          >
            {c} · {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
          </span>
        ))}
      </div>
      <div className="mt-auto pt-5">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-[#fff3dc]/85">
            <span className="ut-num font-semibold text-[#fff3dc]">
              {t.soldCount}
            </span>{" "}
            / {t.playerCount} sold
          </span>
          <span className="ut-num truncate text-[#f6d58b]/80">
            {t.totalSpent
              ? `${helpers.formatPts(t.totalSpent)} Pts spent`
              : `${t.playerCount} registered`}
          </span>
        </div>
        <div className="ut-bar mt-2">
          <span
            style={{
              transform: `scaleX(${frac})`,
              background: done
                ? "#a59cc4"
                : "linear-gradient(90deg,#fbbf24,#f97316,#db2777)",
            }}
          />
        </div>
      </div>
    </button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const live = data.tournaments.find((t) => t.status === "live");
  const rest = useMemo(() => {
    const others = data.tournaments.filter((t) => t !== live);
    // An unset date sorts last among the upcoming and the completed alike.
    const time = (t: SiteTournament, unset: number) => {
      const n = t.auctionDate ? new Date(t.auctionDate).getTime() : NaN;
      return Number.isNaN(n) ? unset : n;
    };
    return [
      ...others.filter((t) => t.status === "live"),
      ...others
        .filter((t) => t.status === "upcoming")
        .sort((a, b) => time(a, Infinity) - time(b, Infinity)),
      ...others
        .filter((t) => t.status === "completed")
        .sort((a, b) => time(b, -Infinity) - time(a, -Infinity)),
    ];
  }, [data.tournaments, live]);
  const upcoming = data.tournaments.filter(
    (t) => t.status === "upcoming",
  ).length;
  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        hi="प्रतियोगिताएँ"
        title="Tournaments"
        sub={`${data.tournaments.length} tournaments · ${live ? "one auction live now · " : ""}${upcoming} coming up`}
      />
      {live && <LiveHero t={live} helpers={helpers} motionOn={motionOn} />}
      <section className="mt-14">
        <SectionTitle hi="आगामी और पिछले" title="Upcoming and past" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((t, i) => (
            <motion.div key={t._id} {...stagger(i, 0.25)} className="min-w-0">
              <TournamentCard t={t} helpers={helpers} />
            </motion.div>
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ── Tournament ────────────────────────────────────────────────────────── */

const InfoRow = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="flex min-w-0 gap-4 border-b border-[#e8b64c]/15 py-2.5">
    <dt className="uts-cap w-20 flex-none pt-0.5 !text-[10px]">{k}</dt>
    <dd className="uts-break min-w-0 text-[15px] text-[#fff3dc]">{children}</dd>
  </div>
);

const TeamChip = ({ t, helpers }: { t: SiteTeam; helpers: SiteHelpers }) => (
  <button
    type="button"
    onClick={() => helpers.go.team(t._id)}
    className="ut-tile flex w-full items-center gap-3 rounded-[18px] p-3"
  >
    <TeamMedallion team={t} helpers={helpers} size={52} />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[14.5px] font-semibold text-[#fff3dc]">
        {t.name}
      </span>
      <span className="ut-num block truncate text-[12.5px] text-[#f6d58b]/85">
        {helpers.formatPts(t.remainingBudget)} Pts left
      </span>
      <SquadGarland
        filled={t.players.length}
        total={t.maxPlayersPerTeam}
        className="mt-1.5 h-3 w-full max-w-[150px]"
      />
    </span>
  </button>
);

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const topBuys = useMemo(
    () =>
      data.players
        .filter((p) => p.state === "sold")
        .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
        .slice(0, 5),
    [data.players],
  );
  const perCat = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of data.players)
      if (p.playerCategory)
        m[p.playerCategory] = (m[p.playerCategory] ?? 0) + 1;
    return m;
  }, [data.players]);
  return (
    <Shell props={props} active="tournaments">
      <BackLink onClick={helpers.go.tournaments}>All tournaments</BackLink>
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14">
        <PageTitle hi="उत्सव" title={t.name}>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <StatusChip status={t.status} />
            <span className="ut-chip text-[13px]">
              Auction {helpers.formatDate(t.auctionDate)}
            </span>
          </div>
          <dl className="mt-5 max-w-xl empty:hidden">
            {placeOf(t) && <InfoRow k="Venue">{placeOf(t)}</InfoRow>}
            {t.hostName && <InfoRow k="Host">{t.hostName}</InfoRow>}
          </dl>
          <div className="mt-7 flex flex-wrap gap-3">
            <CartButton primary onClick={helpers.go.players}>
              View players
            </CartButton>
            <CartButton onClick={helpers.go.teams}>View teams</CartButton>
          </div>
        </PageTitle>
        <motion.div
          {...rise(0.2)}
          className="relative mx-auto w-full max-w-[400px]"
        >
          <SoldRangoli
            sold={t.soldCount}
            total={t.playerCount}
            motionOn={motionOn}
          />
          <div className="-mt-5 flex items-end justify-center gap-6">
            <Diya size={38} />
            <Diya size={48} style={{ marginBottom: 6 }} />
            <Diya size={38} />
          </div>
        </motion.div>
      </section>

      <motion.section
        {...rise(0.3)}
        className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-5 md:gap-4"
      >
        <StatTile label="Teams" value={t.noOfTeams} />
        <StatTile
          label="Budget / team"
          value={helpers.formatPts(t.totalBudget)}
          sub="Pts"
        />
        <StatTile
          label="Players / team"
          value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
        />
        <StatTile
          label="Sold / registered"
          value={`${t.soldCount} / ${t.playerCount}`}
        />
        <div className="col-span-2 md:col-span-1">
          <StatTile
            label="Total spent"
            value={helpers.formatPts(t.totalSpent)}
            sub="Pts"
          />
        </div>
      </motion.section>

      {t.playerCategories.some(Boolean) && (
        <section className="mt-16">
          <SectionTitle hi="श्रेणियाँ" title="Categories and base prices" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {t.playerCategories.filter(Boolean).map((c, i) => (
              <motion.div
                key={c}
                {...stagger(i, 0.3)}
                className="ut-panel flex flex-col items-center rounded-[22px] px-3 py-6 text-center"
              >
                <Medallion
                  size={92}
                  petal={["#db2777", "#f97316", "#f5b316", "#c0265f"][i % 4]}
                >
                  <span className="ut-display text-[1.6rem] text-[#fff3dc]">
                    {c}
                  </span>
                </Medallion>
                <div className="ut-display ut-num mt-3 text-[1.5rem] leading-none text-[#ffe3a3]">
                  {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}{" "}
                  <span className="text-[0.6em] text-[#e8b64c]">Pts</span>
                </div>
                <div className="mt-1 text-[12px] text-[#fff3dc]/70">
                  base · {perCat[c] ?? 0} players
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {topBuys.length > 0 && (
        <section className="mt-16">
          <SectionTitle
            hi="सबसे बड़ी बोलियाँ"
            title="Top buys"
            right={
              <button
                type="button"
                onClick={helpers.go.players}
                className="min-h-[44px] rounded-full px-2 text-[14px] font-semibold text-[#fcd34d] hover:text-[#fff3dc]"
              >
                All players →
              </button>
            }
          />
          <PlayerGrid players={topBuys} helpers={helpers} />
        </section>
      )}

      <section className="mt-16">
        <SectionTitle
          hi="टीमें"
          title="The teams"
          right={
            <button
              type="button"
              onClick={helpers.go.teams}
              className="min-h-[44px] rounded-full px-2 text-[14px] font-semibold text-[#fcd34d] hover:text-[#fff3dc]"
            >
              All teams →
            </button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.teams.map((tm, i) => (
            <motion.div key={tm._id} {...stagger(i, 0.2)} className="min-w-0">
              <TeamChip t={tm} helpers={helpers} />
            </motion.div>
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ── Players ───────────────────────────────────────────────────────────── */

const SearchField = ({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder: string;
}) => (
  <label className="relative block min-w-0 flex-1">
    <span className="sr-only">{label}</span>
    <svg
      viewBox="0 0 24 24"
      className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#e8b64c]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16 L20.5 20.5" />
    </svg>
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      className="uts-field"
    />
  </label>
);

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const states = ["all", "sold", "unsold", "remaining"] as const;
  return (
    <Shell props={props} active="players">
      <PageTitle
        hi="खिलाड़ी"
        title="Player registry"
        sub={`${data.tournament.name} · ${data.players.length} players registered`}
      />
      <motion.div
        {...rise(0.15)}
        className="ut-panel mt-8 rounded-[24px] p-4 md:p-5"
      >
        <SearchField
          value={f.query}
          onChange={f.setQuery}
          label="Search players"
          placeholder="Search players, skills, teams"
        />
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
            role="group"
            aria-label="Filter by auction result"
          >
            {states.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={f.state === s}
                onClick={() => f.setState(s)}
                className="uts-pill justify-between sm:justify-center"
              >
                {s === "all" ? "All" : STATE_LABEL[s]}
                <span className="uts-count">{f.counts[s]}</span>
              </button>
            ))}
          </div>
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by category"
          >
            <span className="uts-cap mr-1">Category</span>
            {["all", ...data.tournament.playerCategories.filter(Boolean)].map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={f.category === c}
                  onClick={() => f.setCategory(c)}
                  className="uts-pill min-w-[44px] justify-center"
                >
                  {c === "all" ? "All" : c}
                </button>
              ),
            )}
          </div>
        </div>
      </motion.div>
      <div className="mt-6 text-[13px] text-[#fff3dc]/75" aria-live="polite">
        Showing{" "}
        <span className="ut-num font-semibold text-[#fff3dc]">
          {f.filtered.length}
        </span>{" "}
        of {data.players.length}
      </div>
      <div className="mt-6">
        {f.filtered.length ? (
          <PlayerGrid players={f.filtered} helpers={helpers} />
        ) : (
          <EmptyState
            title="No one in this window"
            body="No players match these filters. Clear the search or pick another category."
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Teams ─────────────────────────────────────────────────────────────── */

const TeamCard = ({ t, helpers }: { t: SiteTeam; helpers: SiteHelpers }) => {
  const tc = helpers.teamColour(t);
  return (
    <button
      type="button"
      onClick={() => helpers.go.team(t._id)}
      className="ut-tile group flex h-full w-full flex-col rounded-[22px] p-5"
      style={{
        background: `radial-gradient(ellipse 90% 60% at 0% 0%, rgba(${rgb(tc)},0.28), transparent 70%), linear-gradient(180deg, rgba(64,12,32,0.7), rgba(26,8,28,0.78))`,
      }}
    >
      <div className="flex items-center gap-4">
        <TeamMedallion team={t} helpers={helpers} size={70} />
        <div className="min-w-0 flex-1">
          <div className="ut-display uts-break line-clamp-2 text-[1.35rem] leading-[1.15] text-[#fff3dc]">
            {t.name}
          </div>
          <div className="truncate text-[13px] text-[#f6d58b]/85">
            {t.owner.name ? `Owner · ${t.owner.name}` : "Owner TBA"}
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="uts-cap !text-[10px]">
            {t.remainingBudget < 0 ? "Over purse" : "Purse left"}
          </div>
          <div
            className={`ut-display ut-num mt-1 text-[1.9rem] leading-none ${t.remainingBudget < 0 ? "text-[#fda4af]" : "text-[#ffe3a3]"}`}
          >
            {helpers.formatPts(t.remainingBudget)}{" "}
            <span className="text-[0.5em] text-[#e8b64c]">Pts</span>
          </div>
        </div>
        <div className="text-right">
          <div className="uts-cap !text-[10px]">Spent</div>
          <div className="ut-num mt-1 text-[15px] font-semibold text-[#fff3dc]">
            {helpers.formatPts(t.totalSpent)}
          </div>
        </div>
      </div>
      <div className="ut-bar mt-3">
        <span
          style={{ transform: `scaleX(${purseUsed(t)})`, background: glow(tc) }}
        />
      </div>
      <div className="mt-5">
        <div className="flex items-baseline justify-between text-[12.5px]">
          <span className="uts-cap !text-[10px]">Squad</span>
          <span className="ut-num font-semibold text-[#fff3dc]">
            {t.players.length} / {t.maxPlayersPerTeam}
          </span>
        </div>
        <SquadGarland
          filled={t.players.length}
          total={t.maxPlayersPerTeam}
          className="mt-1.5 h-[18px] w-full"
        />
      </div>
      <div className="mt-auto pt-5">
        <div className="flex items-center gap-3 rounded-[14px] border border-[#e8b64c]/15 bg-[#1a0410]/45 p-2.5">
          {t.topBuy ? (
            <>
              <span className="h-10 w-10 flex-none overflow-hidden rounded-full border border-[#e8b64c]/60 bg-[#5a1230]">
                <PlayerPhoto
                  player={t.topBuy}
                  src={helpers.photoUrl(t.topBuy)}
                  masked={false}
                  initialsClassName="ut-display !font-normal !opacity-95 text-[#f6d58b] text-[14px]"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f6d58b]/80">
                  Top buy
                </span>
                <span className="block truncate text-[13.5px] font-medium text-[#fff3dc]">
                  {t.topBuy.name}
                </span>
              </span>
              <span className="ut-display ut-num flex-none text-[1.1rem] text-[#ffe3a3]">
                {helpers.formatPts(t.topBuy.amtSold ?? 0)}
              </span>
            </>
          ) : (
            <span className="py-2 text-[13px] italic text-[#fff3dc]/70">
              No buys yet
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell props={props} active="teams">
      <PageTitle
        hi="टीमें"
        title="Teams"
        sub={`${data.tournament.name} · ${data.teams.length} teams, ${helpers.formatPts(data.tournament.totalBudget)} Pts purse each`}
      />
      <motion.div {...rise(0.15)} className="mt-8 max-w-2xl">
        <SearchField
          value={s.query}
          onChange={s.setQuery}
          label="Search teams, owners or players"
          placeholder="Search teams, owners or players"
        />
      </motion.div>
      <div className="mt-8">
        {s.filtered.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {s.filtered.map((t, i) => (
              <motion.div key={t._id} {...stagger(i, 0.2)} className="min-w-0">
                <TeamCard t={t} helpers={helpers} />
              </motion.div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No team by that name"
            body="No team, owner or player matches your search."
          />
        )}
      </div>
    </Shell>
  );
};

/* ── Team ──────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const tc = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams">
      <BackLink onClick={helpers.go.teams}>All teams</BackLink>
      <section className="mt-8 grid items-center gap-8 md:mt-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        <motion.div
          {...rise(0.1)}
          className="relative mx-auto flex h-[220px] w-[220px] items-center justify-center md:h-[280px] md:w-[280px]"
        >
          <motion.div
            className="pointer-events-none absolute inset-[-10%]"
            initial={{ scale: 0.35, rotate: -120, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 0.84, 0.3, 1] }}
          >
            <div className={`h-full w-full ${motionOn ? "ut-spin" : ""}`}>
              <Mandala
                className="h-full w-full"
                petal={glow(tc)}
                style={{ opacity: 0.5 }}
              />
            </div>
          </motion.div>
          <div
            className="absolute inset-[18%] rounded-full"
            style={{
              background: `radial-gradient(closest-side, rgba(${rgb(tc)},0.45), transparent)`,
            }}
          />
          <TeamMedallion team={t} helpers={helpers} size={150} />
        </motion.div>
        <PageTitle hi="टीम" title={t.name}>
          <dl
            className={`mt-5 grid max-w-3xl gap-x-6 ${["sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)]"][[t.owner.mobile, t.owner.email].filter(Boolean).length]}`}
          >
            <div className="min-w-0 border-b border-[#e8b64c]/15 py-2.5">
              <dt className="uts-cap !text-[10px]">Owner</dt>
              <dd className="uts-break mt-0.5 text-[15px] text-[#fff3dc]">
                {t.owner.name || "TBA"}
              </dd>
            </div>
            {t.owner.mobile && (
              <div className="min-w-0 border-b border-[#e8b64c]/15 py-2.5">
                <dt className="uts-cap !text-[10px]">Mobile</dt>
                <dd className="ut-num mt-0.5 text-[15px] text-[#fff3dc]">
                  {t.owner.mobile}
                </dd>
              </div>
            )}
            {t.owner.email && (
              <div className="min-w-0 border-b border-[#e8b64c]/15 py-2.5">
                <dt className="uts-cap !text-[10px]">Email</dt>
                <dd className="uts-break mt-0.5 text-[15px] text-[#fff3dc]">
                  {t.owner.email}
                </dd>
              </div>
            )}
          </dl>
        </PageTitle>
      </section>

      <motion.section
        {...rise(0.25)}
        className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4"
      >
        <StatTile
          label="Spent"
          value={helpers.formatPts(t.totalSpent)}
          sub="Pts"
        />
        <StatTile
          label="Purse left"
          value={helpers.formatPts(t.remainingBudget)}
          sub="Pts"
        />
        <StatTile
          label="Squad"
          value={`${t.players.length} / ${t.maxPlayersPerTeam}`}
        />
        <StatTile label="Slots open" value={open} />
      </motion.section>

      <motion.div
        {...rise(0.32)}
        className="ut-panel mt-4 rounded-[20px] px-4 py-4 md:px-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="ut-display text-[1.2rem] text-[#f6d58b]">
            Squad garland
          </span>
          <span className="text-[13px] text-[#fff3dc]/80">
            <span className="ut-num font-semibold text-[#fff3dc]">
              {t.players.length}
            </span>{" "}
            strung · {open} to go
          </span>
        </div>
        <SquadGarland
          filled={t.players.length}
          total={t.maxPlayersPerTeam}
          className="mt-3 h-10 w-full md:h-12"
        />
      </motion.div>

      <section className="mt-14">
        <SectionTitle
          hi="दल"
          title="The squad"
          right={
            <span className="text-[13px] text-[#fff3dc]/75">
              Most expensive first
            </span>
          }
        />
        {t.players.length ? (
          <PlayerGrid players={t.players} helpers={helpers} />
        ) : (
          <EmptyState
            title="The garland is bare"
            body="No players bought yet. The squad fills here as the auction goes."
          />
        )}
      </section>
    </Shell>
  );
};

const theme: SiteThemeModule = {
  Tournaments,
  Tournament,
  Players,
  Teams,
  Team,
  Register,
};
export default theme;
