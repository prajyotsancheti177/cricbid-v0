import type { CSSProperties } from "react";
import { RollingNumber } from "../../../auction-themes/kit";
import type {
  PageProps,
  SiteHelpers,
  SitePlayer,
  SiteTeam,
  SiteThemeModule,
  SiteTournament,
} from "../../contract";
import {
  STATE_LABEL,
  placeOf,
  purseUsed,
  squadFill,
  usePlayerFilters,
  useTeamSearch,
  type StateFilter,
} from "../../kit";
import {
  ACCENT,
  AMBER,
  SLATE,
  STATUS,
  Chevron,
  Chip,
  Corners,
  Empty,
  HoloPhoto,
  LockBr,
  PageTitle,
  Pips,
  PlayerCard,
  Rail,
  Readout,
  Rings,
  SearchField,
  SectionHead,
  Shell,
  StatusChip,
  TeamBadge,
  catLabel,
  delay,
  pad,
  tc,
  vars,
} from "./parts";
import Register from "./register";

/**
 * HOLOGRAM — the public pages as a sci-fi command-centre HUD.
 *
 * Same language as the Hologram auction room: Orbitron headlines, Rajdhani
 * names, Share Tech Mono labels; cyan line-work on near-black blue with a
 * grid, drifting scanlines and a slow sweep beam; chamfered panels with
 * corner ticks; target-lock brackets on hover; holographic player cards with
 * scanline-tinted portraits; a radar of franchises; and a "target dossier"
 * for each player.
 */

/** sm: column class for a definition strip of n cells (literal, for Tailwind). */
const DL_COLS: Record<number, string> = {
  1: "sm:grid-cols-1 sm:max-w-md",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
};
/** Label/value rows with the empty values dropped. */
const rows = (r: [string, string][]) => r.filter(([, v]) => Boolean(v));

const opCode = (data: PageProps["data"], t: SiteTournament) =>
  `OP-${pad(data.tournaments.findIndex((x) => x._id === t._id) + 1, 2)}`;
const ORDER = { live: 0, upcoming: 1, completed: 2 } as const;
/** Auction time for sorting; a missing date sorts last. */
const when = (iso: string) => {
  const n = iso ? +new Date(iso) : NaN;
  return Number.isNaN(n) ? Number.POSITIVE_INFINITY : n;
};
/** Categories that have a name (real tournaments can carry an empty one). */
const cats = (t: SiteTournament) => t.playerCategories.filter(Boolean);

/** "City // Host X", folding whatever is missing; null when there is neither. */
const PlaceHost = ({
  t,
  className,
}: {
  t: SiteTournament;
  className: string;
}) =>
  t.city || t.hostName ? (
    <div className={className}>
      {t.city}
      {t.city && t.hostName && " // "}
      {t.hostName && (
        <>
          Host <b>{t.hostName}</b>
        </>
      )}
    </div>
  ) : null;

/** Class chips, or nothing when the tournament has no named categories. */
const ClassChips = ({
  t,
  className,
  label,
}: {
  t: SiteTournament;
  className: string;
  label?: boolean;
}) =>
  cats(t).length ? (
    <div className={className}>
      {label && <span className="hs-label mr-1">Classes</span>}
      {cats(t).map((c) => (
        <Chip
          key={c}
          v={catLabel(c)}
          colour={c === "Icon" ? AMBER : undefined}
        />
      ))}
    </div>
  ) : null;

/* ═════════════════════════════════════════════════════════════════════════
 * TOURNAMENTS
 * ═════════════════════════════════════════════════════════════════════════ */

const LiveCard = ({
  t,
  code,
  helpers,
}: {
  t: SiteTournament;
  code: string;
  helpers: SiteHelpers;
}) => {
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="hs-card hs-rise"
      style={delay(0, 0.15)}
      aria-label={`${t.name}, auction live — open tournament`}
    >
      <span className="hs-live-bg" />
      <span
        className="hs-sheen"
        style={{
          clipPath:
            "polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px))",
        }}
      />
      <div className="relative grid grid-cols-1 gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status="live" />
            <Chip k="Op" v={code.replace("OP-", "")} />
            <span className="hs-label ml-1">
              Auction // <b>{helpers.formatDate(t.auctionDate)}</b>
            </span>
          </div>
          <h2
            className="hs-name mt-4"
            style={{ fontSize: "clamp(2rem, 4.6vw, 3.8rem)" }}
          >
            {t.name}
          </h2>
          <PlaceHost t={t} className="hs-label mt-3" />
          <div className="hs-readouts hs-odd mt-5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            <Readout label="Teams" value={t.noOfTeams} />
            <Readout
              label="Budget"
              value={helpers.formatPts(t.totalBudget)}
              unit="Pts"
            />
            <Readout
              label="Squad"
              value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
            />
            <Readout label="Registered" value={t.playerCount} />
            <Readout label="Sold" value={t.soldCount} />
          </div>
          <ClassChips
            t={t}
            label
            className="mt-4 flex flex-wrap items-center gap-2"
          />
        </div>
        <div className="flex flex-col justify-between gap-5">
          <div className="mx-auto hidden w-full max-w-[260px] md:block">
            <Rings colour={ACCENT} tag={code}>
              <div
                className="flex h-full w-full flex-col items-center justify-center"
                style={{
                  background:
                    "radial-gradient(circle at 50% 40%, rgba(34,211,238,0.18), transparent 70%)",
                }}
              >
                <span className="hs-label">Sold</span>
                <span className="hs-display hs-glow text-4xl font-black text-white">
                  {Math.round(share * 100)}%
                </span>
                <span className="hs-label mt-1">
                  {t.soldCount}/{t.playerCount}
                </span>
              </div>
            </Rings>
          </div>
          <div className="md:hidden">
            <div className="hs-label mb-2 flex justify-between">
              <span>Sold</span>
              <b>
                {t.soldCount} / {t.playerCount}
              </b>
            </div>
            <Rail value={share} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="hs-label">
              Spent <b>{helpers.formatPts(t.totalSpent)} Pts</b>
            </span>
            <span className="hs-display inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-white">
              Enter feed <Chevron dir="right" />
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

const TournamentCard = ({
  t,
  code,
  helpers,
  i,
}: {
  t: SiteTournament;
  code: string;
  helpers: SiteHelpers;
  i: number;
}) => {
  const s = STATUS[t.status];
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      className="hs-card hs-rise"
      style={{ ...tc(s.colour), ...delay(i, 0.3, 0.06) }}
      aria-label={`${t.name}, ${s.short} — open tournament`}
    >
      <span className="hs-ttile-bg" />
      <span
        className="hs-sheen"
        style={{
          clipPath:
            "polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%)",
        }}
      />
      <LockBr />
      <div className="relative flex h-full flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <StatusChip status={t.status} />
          <span className="hs-label">{code}</span>
        </div>
        <div className="hs-label mt-4">
          Auction // <b>{helpers.formatDate(t.auctionDate)}</b>
        </div>
        <h3
          className="mt-1.5 text-[24px] font-bold uppercase leading-[1.02] text-white"
          style={{ overflowWrap: "anywhere" }}
        >
          {t.name}
        </h3>
        <PlaceHost t={t} className="hs-label mt-2 truncate" />
        <div className="hs-readouts mt-4 grid-cols-3">
          <Readout label="Teams" value={t.noOfTeams} size="1.15rem" />
          <Readout
            label="Budget"
            value={helpers.formatPts(t.totalBudget)}
            size="1.15rem"
          />
          <Readout
            label="Squad"
            value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
            size="1.15rem"
          />
        </div>
        <ClassChips t={t} className="mt-3 flex flex-wrap gap-1.5" />
        <div className="mt-auto pt-4">
          <div className="hs-label mb-2 flex justify-between gap-2">
            <span>
              Registered <b>{t.playerCount}</b>
            </span>
            <span>
              Sold <b>{t.soldCount}</b>
            </span>
          </div>
          <Rail
            value={share}
            colour={t.status === "completed" ? SLATE : ACCENT}
            d={0.5 + i * 0.06}
          />
        </div>
      </div>
    </button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers } = props;
  const sorted = [...data.tournaments].sort((a, b) => {
    const o = ORDER[a.status] - ORDER[b.status];
    if (o) return o;
    const wa = when(a.auctionDate);
    const wb = when(b.auctionDate);
    if (wa === wb) return 0;
    // Dated ones first in both groups; the undated go last.
    if (!Number.isFinite(wa)) return 1;
    if (!Number.isFinite(wb)) return -1;
    return a.status === "completed" ? wb - wa : wa - wb;
  });
  const live = sorted.filter((t) => t.status === "live");
  const rest = sorted.filter((t) => t.status !== "live");
  const count = (s: SiteTournament["status"]) =>
    data.tournaments.filter((t) => t.status === s).length;
  const registered = data.tournaments.reduce((n, t) => n + t.playerCount, 0);
  const spent = data.tournaments.reduce((n, t) => n + t.totalSpent, 0);

  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        kicker={
          <>
            CricBid // Operations index //{" "}
            <b>{data.tournaments.length} on file</b>
          </>
        }
        title="Tournaments"
        sub={`${count("live")} live · ${count("upcoming")} scheduled · ${count("completed")} archived`}
        side={
          <div
            className="hs-readouts hs-fade w-full grid-cols-2 sm:w-auto"
            style={vars({ "--d": "0.3s" })}
          >
            <Readout
              label="Players on file"
              value={
                <RollingNumber value={registered} motionOn={props.motionOn} />
              }
            />
            <Readout
              label="Pts deployed"
              value={<RollingNumber value={spent} motionOn={props.motionOn} />}
            />
          </div>
        }
      />

      {live.length > 0 && (
        <section className="mt-8">
          <SectionHead className="mb-3">
            <span className="hs-rec mr-2 inline-block align-middle" />{" "}
            <b>Live feed</b> // signal acquired
          </SectionHead>
          <div className="space-y-4">
            {live.map((t) => (
              <LiveCard
                key={t._id}
                t={t}
                code={opCode(data, t)}
                helpers={helpers}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <SectionHead className="mb-4">
          <b>All operations</b> // {rest.length} more
        </SectionHead>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((t, i) => (
            <TournamentCard
              key={t._id}
              t={t}
              code={opCode(data, t)}
              helpers={helpers}
              i={i}
            />
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * TOURNAMENT
 * ═════════════════════════════════════════════════════════════════════════ */

const Radar = ({
  teams,
  helpers,
}: {
  teams: SiteTeam[];
  helpers: SiteHelpers;
}) => {
  const n = Math.max(1, teams.length);
  return (
    <div className="hs-radar">
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden
      >
        <circle
          cx="100"
          cy="100"
          r="90"
          className="hs-s-mid"
          strokeWidth="0.8"
        />
        <circle
          cx="100"
          cy="100"
          r="64"
          className="hs-s-dim"
          strokeWidth="0.6"
        />
        <circle
          cx="100"
          cy="100"
          r="38"
          className="hs-s-dim"
          strokeWidth="0.6"
        />
        <circle
          cx="100"
          cy="100"
          r="12"
          className="hs-s-dim"
          strokeWidth="0.6"
          strokeDasharray="2 2"
        />
        <path d="M100 6V194M6 100H194" className="hs-s-dim" strokeWidth="0.5" />
        <path
          d="M34 34L166 166M166 34L34 166"
          className="hs-s-dim"
          strokeWidth="0.35"
          strokeDasharray="1 3"
        />
        <g className="hs-spin-a">
          <circle
            cx="100"
            cy="100"
            r="96"
            className="hs-s-hot"
            strokeWidth="0.8"
            strokeDasharray="1 5"
          />
        </g>
        <text x="104" y="16" className="hs-svgtxt" fontSize="5">
          000
        </text>
        <text
          x="186"
          y="97"
          className="hs-svgtxt"
          fontSize="5"
          textAnchor="end"
        >
          090
        </text>
        <text x="104" y="190" className="hs-svgtxt" fontSize="5">
          180
        </text>
        <text x="14" y="97" className="hs-svgtxt" fontSize="5">
          270
        </text>
        <circle cx="100" cy="100" r="2.5" className="hs-f-hot" />
      </svg>
      <div className="hs-radar-sweep">
        <i />
      </div>
      {teams.map((t, i) => {
        const a = ((i / n) * 360 - 90 + 18) * (Math.PI / 180);
        const r = i % 2 ? 26 : 36;
        const x = 50 + Math.cos(a) * r;
        const y = 50 + Math.sin(a) * r;
        const c = helpers.teamColour(t);
        return (
          <button
            key={t._id}
            type="button"
            className="hs-blip hs-fade"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              ...tc(c),
              ...delay(i, 0.5, 0.08),
              minHeight: 32,
              minWidth: 40,
            }}
            onClick={() => helpers.go.team(t._id)}
            aria-label={`Open ${t.name}`}
          >
            <span
              className="hs-blip-ping"
              style={vars({ "--d": `${(i * 0.35).toFixed(2)}s` })}
            />
            <i />
            <span>{t.short}</span>
          </button>
        );
      })}
    </div>
  );
};

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const code = opCode(data, t);
  const top = data.players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 4);
  const classes = cats(t);
  const maxBase = Math.max(
    1,
    ...classes.map((c) => t.categoryBasePrices[c] ?? 0),
  );
  const facts = rows([
    ["Auction", helpers.formatDate(t.auctionDate)],
    ["Venue", placeOf(t)],
    ["Host", t.hostName],
  ]);
  const teamsByPurse = [...data.teams].sort(
    (a, b) => b.totalSpent - a.totalSpent,
  );

  return (
    <Shell props={props} active="tournaments">
      <button
        type="button"
        onClick={helpers.go.tournaments}
        className="hs-back hs-fade"
      >
        <Chevron /> All operations
      </button>

      <section className="mt-3 grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 hs-fade">
            <StatusChip status={t.status} />
            <span className="hs-label">
              Operation file // <b>{code}</b>
            </span>
          </div>
          <div className="hs-mask mt-4">
            <h1
              className="hs-name"
              style={{ fontSize: "clamp(2.6rem, 6.4vw, 5.6rem)" }}
            >
              <span className="hs-name-in">{t.name}</span>
            </h1>
            <span className="hs-wipe" />
          </div>
          <dl
            className={`mt-5 grid gap-px ${DL_COLS[facts.length] ?? ""}`}
            style={{ background: "rgba(34,211,238,0.14)" }}
          >
            {facts.map(([k, v], i) => (
              <div
                key={k}
                className="hs-rise min-w-0 px-4 py-3"
                style={{
                  background: "rgba(4,18,34,0.94)",
                  ...delay(i, 0.35, 0.07),
                }}
              >
                <dt className="hs-label">{k}</dt>
                <dd
                  className="mt-1 text-[17px] font-semibold uppercase leading-tight text-white"
                  style={{ overflowWrap: "anywhere" }}
                >
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <div
            className="hs-rise mt-6 flex flex-wrap gap-3"
            style={delay(0, 0.55)}
          >
            <button
              type="button"
              className="hs-btn"
              onClick={helpers.go.players}
            >
              Player registry <Chevron dir="right" />
            </button>
            <button
              type="button"
              className="hs-btn"
              data-ghost="true"
              onClick={helpers.go.teams}
            >
              Franchises
            </button>
          </div>
        </div>
        <div
          className="hs-panel hs-fade mx-auto w-full max-w-[460px] p-5 sm:p-7"
          style={vars({ "--d": "0.2s" })}
        >
          <Corners />
          <div className="hs-label mb-3 flex justify-between">
            <span>
              <b>Franchise radar</b>
            </span>
            <span>{data.teams.length} units</span>
          </div>
          <div className="px-2 sm:px-4">
            <Radar teams={data.teams} helpers={helpers} />
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionHead className="mb-3">
          <b>Telemetry</b> // key figures
        </SectionHead>
        <div
          className="hs-readouts hs-odd hs-rise grid-cols-2 md:grid-cols-5"
          style={delay(0, 0.4)}
        >
          <Readout
            label="Teams"
            value={t.noOfTeams}
            size="clamp(1.6rem, 3vw, 2.4rem)"
          />
          <Readout
            label="Budget / team"
            value={<RollingNumber value={t.totalBudget} motionOn={motionOn} />}
            unit="Pts"
            size="clamp(1.6rem, 3vw, 2.4rem)"
          />
          <Readout
            label="Players / team"
            value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
            size="clamp(1.6rem, 3vw, 2.4rem)"
          />
          <Readout
            label="Sold / registered"
            value={`${t.soldCount}/${t.playerCount}`}
            size="clamp(1.6rem, 3vw, 2.4rem)"
          >
            <Rail
              value={t.playerCount ? t.soldCount / t.playerCount : 0}
              className="mt-3"
              seg={6}
              d={0.7}
            />
          </Readout>
          <Readout
            label="Total spent"
            value={<RollingNumber value={t.totalSpent} motionOn={motionOn} />}
            unit="Pts"
            size="clamp(1.6rem, 3vw, 2.4rem)"
          />
        </div>
      </section>

      {top.length > 0 && (
        <section className="mt-10">
          <SectionHead
            className="mb-4"
            right={
              <button
                type="button"
                onClick={helpers.go.players}
                className="hs-back whitespace-nowrap"
                style={{ minHeight: 40 }}
              >
                All players <Chevron dir="right" />
              </button>
            }
          >
            <b>Top acquisitions</b> // highest bids
          </SectionHead>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {top.map((p, i) => (
              <PlayerCard
                key={p._id}
                p={p}
                helpers={helpers}
                i={i}
                rank={i + 1}
              />
            ))}
          </div>
        </section>
      )}

      <section
        className={`mt-10 grid grid-cols-1 gap-8 ${classes.length ? "lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" : ""}`}
      >
        {classes.length > 0 && (
          <div className="min-w-0">
            <SectionHead className="mb-4">
              <b>Class matrix</b> // base prices
            </SectionHead>
            <div className="hs-panel">
              <Corners />
              {classes.map((c, i) => {
                const base = t.categoryBasePrices[c] ?? 0;
                const n = data.players.filter(
                  (p) => p.playerCategory === c,
                ).length;
                const icon = c === "Icon";
                return (
                  <div
                    key={c}
                    className="hs-rise flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
                    style={{
                      borderColor: "rgba(34,211,238,0.1)",
                      ...delay(i, 0.5, 0.06),
                    }}
                  >
                    <span
                      className="hs-display flex h-11 w-11 flex-none items-center justify-center text-sm font-black"
                      style={{
                        color: icon ? "#1a0f00" : "#021017",
                        background: icon ? AMBER : ACCENT,
                        clipPath:
                          "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))",
                      }}
                    >
                      {icon ? "★" : c}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-lg font-bold uppercase text-white">
                          {icon ? "Icon class" : `Category ${c}`}
                        </span>
                        <span className="hs-price text-lg">
                          {helpers.formatPts(base)}
                          <small>PTS</small>
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3">
                        <Rail
                          value={base / maxBase}
                          colour={icon ? AMBER : ACCENT}
                          className="flex-1"
                          seg={8}
                          d={0.6 + i * 0.08}
                        />
                        <span className="hs-label whitespace-nowrap">
                          {n} on file
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="min-w-0">
          <SectionHead
            className="mb-4"
            right={
              <button
                type="button"
                onClick={helpers.go.teams}
                className="hs-back whitespace-nowrap"
                style={{ minHeight: 40 }}
              >
                All teams <Chevron dir="right" />
              </button>
            }
          >
            <b>Franchises</b> // by spend
          </SectionHead>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {teamsByPurse.map((tm, i) => {
              const c = helpers.teamColour(tm);
              return (
                <button
                  key={tm._id}
                  type="button"
                  onClick={() => helpers.go.team(tm._id)}
                  className="hs-card hs-rise"
                  style={{ ...tc(c), ...delay(i, 0.55, 0.04) }}
                  aria-label={`Open ${tm.name}`}
                >
                  <span className="hs-ttile-bg" />
                  <span className="hs-stripe" />
                  <LockBr colour={c} />
                  <div className="relative flex items-center gap-3 py-2.5 pl-4 pr-3">
                    <TeamBadge team={tm} helpers={helpers} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[17px] font-bold uppercase leading-tight">
                        {tm.name}
                      </div>
                      <div className="mt-1.5">
                        <Rail
                          value={purseUsed(tm)}
                          colour={c}
                          seg={6}
                          d={0.7 + i * 0.04}
                        />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="hs-price text-[15px]">
                        {helpers.formatPts(tm.totalSpent)}
                      </div>
                      <div className="hs-label" style={{ fontSize: 10 }}>
                        {tm.players.length}/{tm.maxPlayersPerTeam}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </Shell>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * PLAYERS
 * ═════════════════════════════════════════════════════════════════════════ */

const STATE_TABS: { k: StateFilter; label: string; colour: string }[] = [
  { k: "all", label: "All", colour: ACCENT },
  { k: "sold", label: STATE_LABEL.sold, colour: ACCENT },
  { k: "unsold", label: STATE_LABEL.unsold, colour: SLATE },
  { k: "remaining", label: STATE_LABEL.remaining, colour: AMBER },
];

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const sold = data.players.filter((p) => p.state === "sold").length;

  return (
    <Shell props={props} active="players">
      <PageTitle
        kicker={
          <>
            Registry // <b>{data.tournament.name}</b>
          </>
        }
        title="Players"
        sub={`${data.players.length} profiles on file · ${sold} acquired`}
      />

      <section
        className="hs-panel hs-rise mt-7 p-3 sm:p-4"
        style={delay(0, 0.2)}
        aria-label="Search and filters"
      >
        <Corners />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
          <SearchField
            value={f.query}
            onChange={f.setQuery}
            placeholder="Name, skill, city, team or ID"
            label="Search players by name, skill, city, team or serial number"
          />
          <label
            className="hs-field hs-chamfer"
            style={vars({ "--ch": "10px" })}
          >
            <span className="hs-label flex-none">Class</span>
            <select
              value={f.category}
              onChange={(e) => f.setCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All classes</option>
              {cats(data.tournament).map((c) => (
                <option key={c} value={c}>
                  {c === "Icon" ? "Icon" : `Category ${c}`}
                </option>
              ))}
            </select>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              aria-hidden
              className="pointer-events-none absolute right-4"
              style={{ color: ACCENT }}
            >
              <path
                d="M2 4l4 4 4-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
          </label>
        </div>
        <div
          className="hs-tabs mt-3"
          role="group"
          aria-label="Filter by auction state"
        >
          {STATE_TABS.map((s) => (
            <button
              key={s.k}
              type="button"
              className="hs-tabbtn"
              aria-pressed={f.state === s.k}
              onClick={() => f.setState(s.k)}
              style={tc(s.colour)}
            >
              <span className="truncate">{s.label}</span>
              <b>{f.counts[s.k]}</b>
            </button>
          ))}
        </div>
      </section>

      <div className="hs-label mt-6 mb-3 flex items-center gap-3">
        <span>
          Showing <b>{f.filtered.length}</b>{" "}
          {f.filtered.length === 1 ? "target" : "targets"}
        </span>
        <span className="hs-ruler" />
      </div>

      {f.filtered.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {f.filtered.map((p, i) => (
            <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
          ))}
        </div>
      ) : (
        <Empty
          title="No signal"
          sub="No player profiles match this scan. Widen the search or reset the filters."
          action={
            <button
              type="button"
              className="hs-btn"
              data-ghost="true"
              onClick={() => {
                f.setQuery("");
                f.setCategory("all");
                f.setState("all");
              }}
            >
              Reset scan
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * TEAMS
 * ═════════════════════════════════════════════════════════════════════════ */

const TeamTile = ({
  t,
  helpers,
  i,
}: {
  t: SiteTeam;
  helpers: SiteHelpers;
  i: number;
}) => {
  const c = helpers.teamColour(t);
  return (
    <button
      type="button"
      onClick={() => helpers.go.team(t._id)}
      className="hs-card hs-rise"
      style={{ ...tc(c), ...delay(i, 0.2, 0.05) }}
      aria-label={`Open ${t.name}`}
    >
      <span className="hs-ttile-bg" />
      <span className="hs-stripe" />
      <span
        className="hs-sheen"
        style={{
          clipPath:
            "polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%)",
        }}
      />
      <LockBr big colour={c} />
      <div className="relative flex h-full flex-col p-4 pl-5">
        <div className="flex items-center gap-3">
          <TeamBadge team={t} helpers={helpers} size={54} />
          <div className="min-w-0">
            <div className="truncate text-[22px] font-bold uppercase leading-none text-white">
              {t.name}
            </div>
            <div className="hs-label mt-1.5 truncate">
              {t.owner.name ? (
                <>
                  Owner // <b>{t.owner.name}</b>
                </>
              ) : (
                "Owner TBA"
              )}
            </div>
          </div>
        </div>
        <div
          className="mt-4 grid grid-cols-2 gap-px"
          style={{ background: "rgba(34,211,238,0.14)" }}
        >
          <div
            className="px-3 py-2.5"
            style={{ background: "rgba(4,18,34,0.9)" }}
          >
            <div className="hs-label">Purse left</div>
            <div
              className="hs-price mt-1 text-[22px]"
              style={{ textShadow: `0 0 18px rgba(var(--tc-rgb),0.55)` }}
            >
              {helpers.formatPts(t.remainingBudget)}
              <small>PTS</small>
            </div>
          </div>
          <div
            className="px-3 py-2.5"
            style={{ background: "rgba(4,18,34,0.9)" }}
          >
            <div className="hs-label">Spent</div>
            <div
              className="hs-price mt-1 text-[22px]"
              style={{ color: "#cffafe" }}
            >
              {helpers.formatPts(t.totalSpent)}
              <small>PTS</small>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <div className="hs-label mb-2 flex justify-between">
            <span>Squad</span>
            <span>
              <b>{t.players.length}</b> / {t.maxPlayersPerTeam}
            </span>
          </div>
          <Pips n={t.players.length} max={t.maxPlayersPerTeam} colour={c} />
        </div>
        <div className="mt-auto pt-4">
          <div
            className="flex items-center gap-2 border-t pt-3"
            style={{
              borderColor: "rgba(34,211,238,0.12)",
              borderTopStyle: "dashed",
            }}
          >
            <span className="hs-label flex-none">Top buy</span>
            {t.topBuy ? (
              <>
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold uppercase text-white">
                  {t.topBuy.name}
                </span>
                <span className="hs-price flex-none text-[13px]">
                  {helpers.formatPts(t.topBuy.amtSold ?? 0)}
                </span>
              </>
            ) : (
              <span className="hs-label">— none yet</span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((n, t) => n + t.totalSpent, 0);

  return (
    <Shell props={props} active="teams">
      <PageTitle
        kicker={
          <>
            Franchise telemetry // <b>{data.tournament.name}</b>
          </>
        }
        title="Teams"
        sub={`${data.teams.length} franchises · ${helpers.formatPts(spent)} Pts deployed`}
      />
      <div className="hs-rise mt-7 max-w-2xl" style={delay(0, 0.2)}>
        <SearchField
          value={s.query}
          onChange={s.setQuery}
          placeholder="Team, owner or player"
          label="Search teams by name, owner or player"
        />
      </div>
      <div className="hs-label mt-6 mb-3 flex items-center gap-3">
        <span>
          Tracking <b>{s.filtered.length}</b>{" "}
          {s.filtered.length === 1 ? "unit" : "units"}
        </span>
        <span className="hs-ruler" />
      </div>
      {s.filtered.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {s.filtered.map((t, i) => (
            <TeamTile key={t._id} t={t} helpers={helpers} i={i} />
          ))}
        </div>
      ) : (
        <Empty
          title="No units found"
          sub="No franchise, owner or player matches this scan."
          action={
            <button
              type="button"
              className="hs-btn"
              data-ghost="true"
              onClick={() => s.setQuery("")}
            >
              Clear scan
            </button>
          }
        />
      )}
    </Shell>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * TEAM
 * ═════════════════════════════════════════════════════════════════════════ */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  // Contact details are blank unless the viewer manages the tournament; an unnamed owner reads "TBA".
  const owner = rows([
    ["Owner", t.owner.name || "TBA"],
    ["Mobile", t.owner.mobile],
    ["Email", t.owner.email],
  ]);
  const style: CSSProperties = tc(c);

  return (
    <Shell props={props} active="teams">
      <button
        type="button"
        onClick={helpers.go.teams}
        className="hs-back hs-fade"
      >
        <Chevron /> All franchises
      </button>

      <section
        className="mt-3 grid grid-cols-1 items-center gap-6 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12"
        style={style}
      >
        <div className="hs-fade mx-auto w-[min(62vw,240px)] md:w-full">
          <Rings colour={c} tag={`${t.short} // FRANCHISE`}>
            <div
              className="flex h-full w-full items-center justify-center"
              style={{
                background: `radial-gradient(circle at 50% 40%, rgba(var(--tc-rgb),0.3), transparent 72%)`,
              }}
            >
              <TeamBadge team={t} helpers={helpers} size={96} />
            </div>
          </Rings>
        </div>
        <div className="min-w-0">
          <div className="hs-label hs-fade">
            Franchise file // <b>{t.short}</b> // {data.tournament.name}
          </div>
          <div className="hs-mask mt-3">
            <h1
              className="hs-name"
              style={{
                fontSize: "clamp(2.6rem, 6.4vw, 5.4rem)",
                textShadow: `0 0 34px rgba(var(--tc-rgb),0.4)`,
              }}
            >
              <span className="hs-name-in">{t.name}</span>
            </h1>
            <span
              className="hs-wipe"
              style={{ background: `linear-gradient(90deg, ${c}, #c8fbff)` }}
            />
          </div>
          <dl
            className={`mt-5 grid gap-px ${DL_COLS[owner.length] ?? ""}`}
            style={{ background: "rgba(34,211,238,0.14)" }}
          >
            {owner.map(([k, v], i) => (
              <div
                key={k}
                className="hs-rise min-w-0 px-4 py-3"
                style={{
                  background: "rgba(4,18,34,0.94)",
                  ...delay(i, 0.35, 0.07),
                }}
              >
                <dt className="hs-label">{k}</dt>
                <dd
                  className={`mt-1 leading-tight text-white ${k === "Owner" ? "text-[18px] font-bold uppercase" : "hs-mono text-[15px]"}`}
                  style={{ overflowWrap: "anywhere" }}
                >
                  {v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-9" style={style}>
        <div
          className="hs-readouts hs-rise grid-cols-2 md:grid-cols-4"
          style={delay(0, 0.45)}
        >
          <Readout
            label="Spent"
            value={<RollingNumber value={t.totalSpent} motionOn={motionOn} />}
            unit="Pts"
            size="clamp(1.6rem, 3vw, 2.4rem)"
          />
          <Readout
            label="Purse left"
            value={
              <RollingNumber value={t.remainingBudget} motionOn={motionOn} />
            }
            unit="Pts"
            size="clamp(1.6rem, 3vw, 2.4rem)"
          >
            <Rail
              value={1 - purseUsed(t)}
              colour={c}
              className="mt-3"
              seg={6}
              d={0.8}
            />
          </Readout>
          <Readout
            label="Squad"
            value={`${t.players.length}/${t.maxPlayersPerTeam}`}
            size="clamp(1.6rem, 3vw, 2.4rem)"
          >
            <div className="mt-3">
              <Pips n={t.players.length} max={t.maxPlayersPerTeam} colour={c} />
            </div>
          </Readout>
          <Readout
            label="Slots open"
            value={open}
            size="clamp(1.6rem, 3vw, 2.4rem)"
          >
            <div className="hs-label mt-2">
              {Math.round(squadFill(t) * 100)}% filled
            </div>
          </Readout>
        </div>
      </section>

      <section className="mt-10">
        <SectionHead className="mb-4">
          <b>Squad roster</b> // {t.players.length}{" "}
          {t.players.length === 1 ? "unit" : "units"} · by price
        </SectionHead>
        {t.players.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {t.players.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} i={i} />
            ))}
          </div>
        ) : (
          <Empty
            title="Squad empty"
            sub="No acquisitions yet. Players appear here the moment the hammer falls."
            action={
              <button
                type="button"
                className="hs-btn"
                data-ghost="true"
                onClick={helpers.go.players}
              >
                Browse players
              </button>
            }
          />
        )}
      </section>
    </Shell>
  );
};

// Kept for the type import (SitePlayer is used by PlayerCard in parts).
export type { SitePlayer };

const theme: SiteThemeModule = {
  Tournaments,
  Tournament,
  Players,
  Teams,
  Team,
  Register,
};
export default theme;
