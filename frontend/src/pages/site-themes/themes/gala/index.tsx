import { motion } from "framer-motion";
import { RollingNumber } from "../../../auction-themes/kit";
import type {
  PageProps,
  SiteHelpers,
  SiteTeam,
  SiteThemeModule,
  SiteTournament,
} from "../../contract";
import {
  joinParts,
  placeOf,
  squadFill,
  usePlayerFilters,
  useTeamSearch,
  type StateFilter,
} from "../../kit";
import {
  EASE,
  EmptyNote,
  Figure,
  Gavel,
  GavelGlyph,
  Hairframe,
  LotCard,
  Masthead,
  PaddleBadge,
  Portrait,
  ROMAN,
  STATUS,
  SectionHead,
  Shell,
  Sheen,
  pad2,
  paddleNo,
  rise,
  riseInView,
} from "./parts";
import Register from "./register";

/**
 * GALA — the evening sale's printed catalogue. See parts.tsx for the
 * vocabulary; each page here is one spread of it:
 *   Tournaments → the season's sales calendar, tonight's sale lit up top
 *   Tournament  → the sale's catalogue cover, order of sale, top lots, bidders
 *   Players     → the lots, searchable, each opening its catalogue entry
 *   Teams       → the bidders and their paddles
 *   Team        → one paddle: its holder, purse and acquired lots
 */

/* ── Small shared bits ────────────────────────────────────────────────── */

const LiveMark = ({ label = "Live now" }: { label?: string }) => (
  <span className="inline-flex items-center gap-2">
    <span className="relative flex h-2 w-2 items-center justify-center">
      <span className="g-ember absolute h-2 w-2 rounded-full bg-[#e0b84a]" />
    </span>
    <span className="text-[#f1dc9c]">{label}</span>
  </span>
);

const StatusMark = ({ status }: { status: SiteTournament["status"] }) =>
  status === "live" ? (
    <LiveMark />
  ) : (
    <span
      className={`inline-flex items-center gap-2 ${status === "upcoming" ? "g-gold" : "g-mute"}`}
    >
      <span
        className={`inline-block h-[5px] w-[5px] rotate-45 ${status === "upcoming" ? "bg-[#d4af37]" : "border border-[rgba(243,234,216,0.55)]"}`}
      />
      {STATUS[status].label}
    </span>
  );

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
  <label className="block min-w-0">
    <span className="g-sc mb-1 block text-[10px] g-gold">{label}</span>
    <span className="relative block">
      <svg
        viewBox="0 0 20 20"
        width="18"
        height="18"
        className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#d4af37]"
        aria-hidden
      >
        <circle
          cx="8.5"
          cy="8.5"
          r="5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M12.6 12.6 L17 17"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="g-field"
      />
    </span>
  </label>
);

const BackLink = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="g-back g-sc mb-6 text-[10.5px]"
  >
    <span aria-hidden className="text-[14px] normal-case tracking-normal">
      ←
    </span>
    {children}
  </button>
);

const catsOf = (t: SiteTournament) =>
  t.playerCategories.filter((c) => c && c.trim());
const categoryLine = (t: SiteTournament) => catsOf(t).join(" · ");

/** The auction time in ms, or null when the date is not set. */
const timeOf = (t: SiteTournament) => {
  const ms = t.auctionDate ? new Date(t.auctionDate).getTime() : NaN;
  return Number.isNaN(ms) ? null : ms;
};
/** Sort by date; a sale with no date goes last either way. */
const byDate =
  (dir: 1 | -1) => (a: { t: SiteTournament }, b: { t: SiteTournament }) => {
    const x = timeOf(a.t);
    const y = timeOf(b.t);
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return (x - y) * dir;
  };
const auctionLine = (t: SiteTournament, fmt: (iso: string) => string) =>
  timeOf(t) === null
    ? "Auction date to be announced"
    : `Auction on ${fmt(t.auctionDate)}`;

/* ══ Tournaments: the season's sales calendar ═════════════════════════ */

const FeaturedSale = ({
  t,
  no,
  helpers,
  mo,
}: {
  t: SiteTournament;
  no: number;
  helpers: SiteHelpers;
  mo: boolean;
}) => (
  <motion.button
    type="button"
    onClick={() => helpers.go.tournament(t._id)}
    {...rise(mo, 0.35, 20)}
    className="g-card g-feature group relative block w-full overflow-hidden p-6 sm:p-9 lg:p-12"
    aria-label={`${t.name}, live now. Open the sale`}
  >
    <Hairframe draw motionOn={mo} gap={8} delay={0.5} />
    <Sheen motionOn={mo} delay={1.6} repeat={Infinity} strength={0.07} />
    <div
      className="g-houselight absolute inset-x-[5%] top-0 h-full"
      aria-hidden
    />
    <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <div className="g-sc flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px]">
          <LiveMark label="Live now · in session" />
          <span className="g-diamond !h-[4px] !w-[4px] max-sm:!hidden" />
          <span className="g-gold">Sale Nº {pad2(no)}</span>
          <span className="g-diamond !h-[4px] !w-[4px] max-sm:!hidden" />
          <span className="g-mute">Tonight's evening sale</span>
        </div>
        <h2
          className="g-serif mt-4 text-[clamp(2.1rem,5vw,4.4rem)] leading-[1.02]"
          style={{ fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {t.name}
        </h2>
        {joinParts([
          placeOf(t),
          t.hostName && `presented by ${t.hostName}`,
        ]) && (
          <p className="g-gara mt-2 text-[clamp(1.1rem,1.6vw,1.4rem)] italic g-mute">
            {joinParts([
              placeOf(t),
              t.hostName && `presented by ${t.hostName}`,
            ])}
          </p>
        )}
        <div className="g-rule-left my-6 max-w-[620px]" />
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          <Figure
            label="Auction"
            value={helpers.formatDate(t.auctionDate)}
            className="col-span-2 sm:col-span-1 [&_.g-serif]:!text-[clamp(1.2rem,1.8vw,1.55rem)]"
          />
          <Figure label="Teams" value={t.noOfTeams} />
          <Figure
            label="Purse / team"
            value={helpers.formatPts(t.totalBudget)}
            unit="Pts"
          />
          <Figure
            label="Players / team"
            value={`${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`}
          />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="g-gara text-[1.1rem] italic g-mute">
            <span className="g-serif g-num not-italic text-[#f3ead8]">
              {t.soldCount}
            </span>{" "}
            of{" "}
            <span className="g-serif g-num not-italic text-[#f3ead8]">
              {t.playerCount}
            </span>{" "}
            lots sold ·{" "}
            <span className="g-serif g-num not-italic text-[#e9cf7e]">
              {helpers.formatPts(t.totalSpent)}
            </span>{" "}
            Pts spent
          </span>
          {categoryLine(t) && (
            <span className="g-sc text-[10px] g-mute">
              Categories {categoryLine(t)}
            </span>
          )}
        </div>
        <span className="g-btn g-sc mt-7 text-[11px]">
          Enter the sale <span aria-hidden>→</span>
        </span>
      </div>
      <div className="hidden justify-self-end lg:block">
        <Gavel motionOn={mo} scale={0.9} delay={1.1} />
      </div>
    </div>
  </motion.button>
);

const SaleEntry = ({
  t,
  no,
  helpers,
  mo,
  index,
}: {
  t: SiteTournament;
  no: number;
  helpers: SiteHelpers;
  mo: boolean;
  index: number;
}) => {
  const ms = timeOf(t);
  const d = ms === null ? null : new Date(ms);
  const done = t.status === "completed";
  return (
    <motion.button
      type="button"
      onClick={() => helpers.go.tournament(t._id)}
      {...riseInView(mo, index * 0.06)}
      className="g-card flex min-w-0 gap-4 p-4 sm:gap-6 sm:p-6"
    >
      <div className="flex w-[62px] shrink-0 flex-col items-center border-r border-[rgba(212,175,55,0.22)] pr-4 text-center sm:w-[78px] sm:pr-6">
        {d ? (
          <>
            <span
              className={`g-serif g-num text-[2.3rem] leading-none sm:text-[2.8rem] ${done ? "text-[rgba(243,234,216,0.7)]" : "g-price"}`}
              style={{ fontWeight: 500 }}
            >
              {d.toLocaleDateString("en-IN", { day: "2-digit" })}
            </span>
            <span className="g-sc mt-1 text-[10px] g-gold">
              {d.toLocaleDateString("en-IN", { month: "short" })}
            </span>
            <span className="g-sc text-[9px] g-mute">{d.getFullYear()}</span>
          </>
        ) : (
          <>
            <span className="g-serif text-[1.6rem] italic leading-none g-gold sm:text-[1.9rem]">
              TBA
            </span>
            <span className="g-sc mt-1.5 text-[8.5px] leading-snug g-mute">
              Date to come
            </span>
          </>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="g-sc flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px]">
          <StatusMark status={t.status} />
          <span className="g-mute">Sale Nº {pad2(no)}</span>
        </div>
        <h3
          className="g-serif mt-1.5 text-[clamp(1.3rem,2.2vw,1.7rem)] leading-[1.1]"
          style={{ fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {t.name}
        </h3>
        {joinParts([t.city, t.hostName]) && (
          <p className="g-gara mt-0.5 truncate text-[1.05rem] italic g-mute">
            {joinParts([t.city, t.hostName])}
          </p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-3 border-t border-[rgba(212,175,55,0.14)] pt-3">
          {(
            [
              ["Teams", String(t.noOfTeams)],
              ["Purse", helpers.formatPts(t.totalBudget)],
              ["Squad", `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="min-w-0">
              <div className="g-sc text-[8.5px] g-mute">{k}</div>
              <div className="g-serif g-num truncate text-[1.15rem] leading-tight">
                {v}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          {categoryLine(t) ? (
            <span className="g-sc text-[9px] g-mute">
              Cat. {categoryLine(t)}
            </span>
          ) : (
            <span />
          )}
          <span className="g-gara text-[1rem] italic g-mute">
            {done ? (
              <>
                <span className="g-num not-italic text-[#f3ead8]">
                  {t.soldCount}
                </span>{" "}
                sold of{" "}
                <span className="g-num not-italic text-[#f3ead8]">
                  {t.playerCount}
                </span>
              </>
            ) : (
              <>
                <span className="g-num not-italic text-[#f3ead8]">
                  {t.playerCount}
                </span>{" "}
                registered ·{" "}
                <span className="g-num not-italic">{t.soldCount}</span> sold
              </>
            )}
          </span>
        </div>
      </div>
    </motion.button>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const numbered = data.tournaments.map((t, i) => ({ t, no: i + 1 }));
  const live = numbered.filter((x) => x.t.status === "live");
  const upcoming = numbered
    .filter((x) => x.t.status === "upcoming")
    .sort(byDate(1));
  const completed = numbered
    .filter((x) => x.t.status === "completed")
    .sort(byDate(-1));
  return (
    <Shell props={props} active="tournaments">
      <Masthead
        mo={mo}
        kicker={
          <>
            <span className="g-diamond !h-[5px] !w-[5px]" /> The season's sales{" "}
            <span className="g-mute">
              · {data.tournaments.length} tournaments
            </span>
          </>
        }
        title="The Sales Calendar"
        line="Every tournament on the CricBid rostrum: the evening sale now in session, the sales to come, and those where the gavel has already fallen."
      />
      <div className="mt-10 space-y-6">
        {live.map(({ t, no }) => (
          <FeaturedSale key={t._id} t={t} no={no} helpers={helpers} mo={mo} />
        ))}
      </div>
      {upcoming.length > 0 && (
        <section className="mt-14">
          <SectionHead
            label="Upcoming sales"
            aside={`${upcoming.length} forthcoming`}
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {upcoming.map(({ t, no }, i) => (
              <SaleEntry
                key={t._id}
                t={t}
                no={no}
                helpers={helpers}
                mo={mo}
                index={i}
              />
            ))}
          </div>
        </section>
      )}
      {completed.length > 0 && (
        <section className="mt-14">
          <SectionHead label="Completed sales" aside="Hammer prices recorded" />
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {completed.map(({ t, no }, i) => (
              <SaleEntry
                key={t._id}
                t={t}
                no={no}
                helpers={helpers}
                mo={mo}
                index={i}
              />
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
};

/* ══ Tournament: the sale's catalogue cover ═══════════════════════════ */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const t = data.tournament;
  const no = Math.max(
    1,
    data.tournaments.findIndex((x) => x._id === t._id) + 1,
  );
  const topLots = data.players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 4);
  const cats = catsOf(t);
  const perCat = (c: string) =>
    data.players.filter((p) => p.playerCategory === c).length;
  const soldShare = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <Shell props={props} active="tournaments">
      <BackLink onClick={helpers.go.tournaments}>All tournaments</BackLink>

      {/* Cover */}
      <section className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <motion.div
            {...rise(mo, 0.05)}
            className="g-sc flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px]"
          >
            <span className="g-gold">Sale Nº {pad2(no)}</span>
            <span className="g-diamond !h-[4px] !w-[4px] max-sm:!hidden" />
            <StatusMark status={t.status} />
          </motion.div>
          <div className="mt-3 overflow-hidden pb-[0.08em]">
            <motion.h1
              initial={mo ? { y: "105%" } : false}
              animate={{ y: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
              className="g-serif text-[clamp(2.4rem,6.2vw,5.6rem)] leading-[1]"
              style={{ fontWeight: 500, overflowWrap: "anywhere" }}
            >
              {t.name}
            </motion.h1>
          </div>
          {placeOf(t) && (
            <motion.p
              {...rise(mo, 0.35)}
              className="g-gara mt-3 text-[clamp(1.2rem,1.8vw,1.6rem)] italic text-[rgba(243,234,216,0.82)]"
              style={{ overflowWrap: "anywhere" }}
            >
              {placeOf(t)}
            </motion.p>
          )}
          <motion.p
            {...rise(mo, 0.42)}
            className={`g-gara text-[clamp(1.05rem,1.4vw,1.25rem)] italic g-mute ${placeOf(t) ? "mt-1" : "mt-3"}`}
          >
            {joinParts([
              auctionLine(t, helpers.formatDate),
              t.hostName && `presented by ${t.hostName}`,
            ])}
          </motion.p>
          <motion.div {...rise(mo, 0.5)} className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={helpers.go.players}
              className="g-btn g-sc text-[11px]"
            >
              Browse the players <span aria-hidden>→</span>
            </button>
            <button
              type="button"
              onClick={helpers.go.teams}
              className="g-btn-ghost g-sc text-[11px]"
            >
              Meet the teams
            </button>
          </motion.div>
        </div>
        <motion.div
          {...rise(mo, 0.3)}
          className="relative mx-auto hidden sm:block lg:mx-0"
        >
          <div
            className="g-houselight absolute -inset-x-16 -top-20 h-[140%]"
            aria-hidden
          />
          <Gavel motionOn={mo} scale={0.95} delay={0.9} />
        </motion.div>
      </section>

      {/* The board of figures */}
      <motion.section
        {...rise(mo, 0.6)}
        className="relative mt-12 border-y border-[rgba(212,175,55,0.3)]"
      >
        <div className="grid grid-cols-2 lg:grid-cols-5">
          {(
            [
              ["Teams", String(t.noOfTeams), undefined],
              ["Purse per team", helpers.formatPts(t.totalBudget), "Pts"],
              [
                "Players per team",
                `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`,
                undefined,
              ],
              [
                "Sold / registered",
                `${t.soldCount} / ${t.playerCount}`,
                undefined,
              ],
            ] as const
          ).map(([k, v, u], i) => (
            <div
              key={k}
              className={`border-[rgba(212,175,55,0.18)] px-1 py-5 sm:px-5 ${i % 2 ? "border-l pl-4" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i > 0 ? "lg:border-l lg:pl-5" : "lg:pl-0"}`}
            >
              <Figure label={k} value={v} unit={u} />
            </div>
          ))}
          <div className="col-span-2 border-t border-[rgba(212,175,55,0.18)] px-1 py-5 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-5">
            <div className="g-sc text-[10px] g-gold">Total spent</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <RollingNumber
                value={t.totalSpent}
                motionOn={mo}
                className="g-serif g-num g-price text-[clamp(1.45rem,2.4vw,2.1rem)] leading-tight"
              />
              <span className="g-sc text-[10px] g-mute">Pts</span>
            </div>
          </div>
        </div>
        <div className="g-bar mb-[-1px]">
          <motion.span
            initial={mo ? { scaleX: 0 } : false}
            animate={{ scaleX: soldShare }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.9 }}
          />
        </div>
      </motion.section>

      {/* Order of sale + top lots */}
      <div
        className={`mt-14 grid gap-12 ${cats.length ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" : ""}`}
      >
        {cats.length > 0 && (
          <section>
            <SectionHead label="Order of sale" />
            <p className="g-gara mt-3 text-[1.1rem] italic g-mute">
              Categories, offered in this order, with their opening prices.
            </p>
            <ol className="mt-5">
              {cats.map((c, i) => {
                const n = perCat(c);
                const base = t.categoryBasePrices[c];
                return (
                  <motion.li
                    key={c}
                    {...riseInView(mo, Math.min(i, 8) * 0.07)}
                    className="flex items-baseline gap-3 border-b border-[rgba(212,175,55,0.12)] py-3.5"
                  >
                    <span className="g-serif w-8 shrink-0 text-[1rem] italic g-gold">
                      {ROMAN[i] ?? i + 1}.
                    </span>
                    <span className="min-w-0">
                      <span
                        className="g-serif text-[1.35rem]"
                        style={{ fontWeight: 500, overflowWrap: "anywhere" }}
                      >
                        {c.length <= 2 ? `Category ${c}` : c}
                      </span>
                      {n > 0 && (
                        <span className="g-gara ml-2 whitespace-nowrap text-[1rem] italic g-mute">
                          {n === 1 ? "1 lot" : `${n} lots`}
                        </span>
                      )}
                    </span>
                    {typeof base === "number" && (
                      <>
                        <span className="g-leader" />
                        <span className="g-serif g-num g-price shrink-0 text-[1.35rem]">
                          {helpers.formatPts(base)}
                        </span>
                        <span className="g-sc shrink-0 text-[9px] g-mute">
                          Pts
                        </span>
                      </>
                    )}
                  </motion.li>
                );
              })}
            </ol>
          </section>
        )}

        <section className="min-w-0">
          <SectionHead
            label="Top lots of the evening"
            aside={
              <button
                type="button"
                onClick={helpers.go.players}
                className="g-back min-h-[40px] italic"
              >
                All players →
              </button>
            }
          />
          {topLots.length ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {topLots.map((p, i) => (
                <motion.button
                  key={p._id}
                  type="button"
                  onClick={() => helpers.openPlayer(p)}
                  {...riseInView(mo, i * 0.08)}
                  className="g-card group flex min-w-0 flex-col p-2.5"
                  aria-label={`Top lot ${i + 1}: ${p.name}`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    <Portrait
                      p={p}
                      helpers={helpers}
                      initialsClass="text-5xl"
                    />
                    <span className="g-serif absolute left-2 top-1 text-[2.2rem] italic leading-none text-[#f1dc9c] [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                      {ROMAN[i]}
                    </span>
                  </div>
                  <div className="mt-3 min-w-0 px-1 pb-1">
                    <div
                      className="g-serif truncate text-[1.05rem] leading-tight"
                      style={{ fontWeight: 500 }}
                    >
                      {p.name}
                    </div>
                    <div className="g-gara truncate text-[0.95rem] italic g-mute">
                      {p.teamName}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="g-serif g-num g-price text-[1.35rem] leading-none">
                        {helpers.formatPts(p.amtSold ?? 0)}
                      </span>
                      <span className="g-sc text-[8.5px] g-mute">Pts</span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          ) : (
            <p className="g-gara mt-6 text-[1.2rem] italic g-mute">
              No lot has sold yet. The first gavel is still to fall.
            </p>
          )}
        </section>
      </div>

      {/* The bidders */}
      <section className="mt-16">
        <SectionHead
          label="The teams"
          aside={
            <button
              type="button"
              onClick={helpers.go.teams}
              className="g-back min-h-[40px] italic"
            >
              All {data.teams.length} teams →
            </button>
          }
        />
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.teams.map((tm, i) => (
            <motion.button
              key={tm._id}
              type="button"
              onClick={() => helpers.go.team(tm._id)}
              {...riseInView(mo, Math.min(i, 12) * 0.04)}
              className="g-card flex min-w-0 items-center gap-4 p-4"
            >
              <PaddleBadge team={tm} helpers={helpers} size={52} no={i + 1} />
              <div className="min-w-0 flex-1">
                <div
                  className="g-serif truncate text-[1.15rem] leading-tight"
                  style={{ fontWeight: 500 }}
                >
                  {tm.name}
                </div>
                <div className="g-gara truncate text-[0.98rem] italic g-mute">
                  {tm.players.length ? (
                    <>
                      {tm.players.length === 1
                        ? "1 lot"
                        : `${tm.players.length} lots`}{" "}
                      ·{" "}
                      <span className="g-num not-italic">
                        {helpers.formatPts(tm.totalSpent)}
                      </span>{" "}
                      Pts spent
                    </>
                  ) : (
                    "No lot acquired yet"
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </Shell>
  );
};

/* ══ Players: the lots ════════════════════════════════════════════════ */

const STATE_TABS: [StateFilter, string][] = [
  ["all", "All"],
  ["sold", "Sold"],
  ["unsold", "Unsold"],
  ["remaining", "Yet to bid"],
];

const Players = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const f = usePlayerFilters(data.players);
  const cats = ["all", ...catsOf(data.tournament)];
  const nCats = catsOf(data.tournament).length;
  return (
    <Shell props={props} active="players">
      <Masthead
        mo={mo}
        kicker={
          <>
            <span className="g-diamond !h-[5px] !w-[5px]" /> The catalogue{" "}
            <span className="truncate g-mute">· {data.tournament.name}</span>
          </>
        }
        title="The Players"
        line={`${data.players.length === 1 ? "One lot" : `${data.players.length} lots`} offered${nCats > 1 ? ` across ${nCats} categories` : ""}. Select a lot to read its catalogue entry.`}
      />

      <motion.div
        {...rise(mo, 0.5)}
        className={`mt-10 grid gap-6 ${nCats ? "lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end" : "max-w-[640px]"}`}
      >
        <SearchField
          value={f.query}
          onChange={f.setQuery}
          label="Search the catalogue"
          placeholder="Name, skill, city, team or lot number"
        />
        {nCats > 0 && (
          <div className="min-w-0">
            <span
              className="g-sc mb-2 block text-[10px] g-gold"
              id="sg-gala-cat"
            >
              Category
            </span>
            <div className="g-scroll-x -mx-5 px-5 lg:mx-0 lg:px-0">
              <div
                className="flex gap-2"
                role="group"
                aria-labelledby="sg-gala-cat"
              >
                {cats.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={f.category === c}
                    onClick={() => f.setCategory(c)}
                    className="g-chip g-sc text-[10px]"
                  >
                    {c === "all" ? "All" : c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      <motion.div
        {...rise(mo, 0.6)}
        className="g-scroll-x -mx-5 mt-7 border-b border-[rgba(212,175,55,0.22)] px-5 md:mx-0 md:px-0"
      >
        <div
          className="flex gap-1 sm:gap-4"
          role="group"
          aria-label="Sale state"
        >
          {STATE_TABS.map(([k, label]) => {
            const on = f.state === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => f.setState(k)}
                className={`relative flex min-h-[48px] shrink-0 items-baseline gap-2 px-2.5 transition-colors sm:px-3 ${on ? "text-[#f1dc9c]" : "g-mute hover:text-[#f3ead8]"}`}
              >
                <span className="g-sc self-center text-[10.5px]">{label}</span>
                <span className="g-serif g-num self-center text-[1.15rem] italic">
                  {f.counts[k]}
                </span>
                {on && (
                  <motion.span
                    layoutId="sg-gala-state"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-[#d4af37]"
                    transition={{ duration: 0.45, ease: EASE }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </motion.div>

      <p
        className="g-gara mt-4 text-[1.05rem] italic g-mute"
        aria-live="polite"
      >
        {f.filtered.length === 1 ? "One lot" : `${f.filtered.length} lots`}{" "}
        shown
        {f.category !== "all" && (
          <>
            {" "}
            in{" "}
            {f.category === "Icon"
              ? "the Icon category"
              : `category ${f.category}`}
          </>
        )}
      </p>

      {f.filtered.length ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {f.filtered.map((p, i) => (
            <LotCard key={p._id} p={p} helpers={helpers} mo={mo} index={i} />
          ))}
        </div>
      ) : (
        <EmptyNote
          title="No lots answer to that description"
          line="Try another name, clear the category, or look under a different state of sale."
        />
      )}
    </Shell>
  );
};

/* ══ Teams: the bidders ═══════════════════════════════════════════════ */

const BidderCard = ({
  t,
  no,
  helpers,
  mo,
  index,
}: {
  t: SiteTeam;
  no: number;
  helpers: SiteHelpers;
  mo: boolean;
  index: number;
}) => {
  const colour = helpers.teamColour(t);
  return (
    <motion.button
      type="button"
      onClick={() => helpers.go.team(t._id)}
      {...riseInView(mo, Math.min(index, 11) * 0.05)}
      className="g-card group flex min-w-0 flex-col overflow-hidden p-5"
    >
      <span
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${colour}, transparent)`,
        }}
        aria-hidden
      />
      <div className="flex flex-1 items-start gap-4">
        <motion.span
          className="origin-bottom"
          whileHover={mo ? { rotate: -8 } : undefined}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
        >
          <PaddleBadge team={t} helpers={helpers} size={72} no={no} />
        </motion.span>
        <div className="min-w-0 flex-1 pt-1">
          <div className="g-sc text-[9.5px] g-gold">Paddle Nº {no}</div>
          <div
            className="g-serif mt-1 text-[1.35rem] leading-[1.1]"
            style={{ fontWeight: 500, overflowWrap: "anywhere" }}
          >
            {t.name}
          </div>
          <div className="g-gara mt-0.5 truncate text-[1rem] italic g-mute">
            {t.owner.name ? `Owner · ${t.owner.name}` : "Owner TBA"}
          </div>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[rgba(212,175,55,0.16)] pt-4">
        <Figure
          label={t.remainingBudget < 0 ? "Over purse" : "Purse left"}
          value={helpers.formatPts(t.remainingBudget)}
          unit="Pts"
          warn={t.remainingBudget < 0}
        />
        <div className="min-w-0">
          <div className="g-sc text-[10px] g-mute">Spent</div>
          <div className="g-serif g-num mt-1 truncate text-[1.3rem] leading-tight text-[rgba(243,234,216,0.88)]">
            {helpers.formatPts(t.totalSpent)}{" "}
            <span className="g-sc text-[9px] g-mute">Pts</span>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          <span className="g-sc text-[9.5px] g-mute">Squad</span>
          <span className="g-serif g-num text-[1.05rem]">
            {t.players.length}{" "}
            <span className="g-mute">/ {t.maxPlayersPerTeam}</span>
          </span>
        </div>
        <div className="g-bar mt-1.5">
          <motion.span
            initial={mo ? { scaleX: 0 } : false}
            animate={{ scaleX: squadFill(t) }}
            transition={{
              duration: 1.1,
              ease: EASE,
              delay: 0.2 + (index % 4) * 0.07,
            }}
          />
        </div>
      </div>
      <div className="mt-4 flex min-h-[44px] items-center gap-3 border-t border-[rgba(212,175,55,0.12)] pt-3">
        {t.topBuy ? (
          <>
            <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[rgba(212,175,55,0.45)]">
              <Portrait
                p={t.topBuy}
                helpers={helpers}
                initialsClass="text-base"
                plain
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="g-sc block text-[8.5px] g-gold">Top buy</span>
              <span className="g-gara block truncate text-[1rem] italic">
                {t.topBuy.name}
              </span>
            </span>
            <span className="g-serif g-num g-price shrink-0 text-[1.1rem]">
              {helpers.formatPts(t.topBuy.amtSold ?? 0)}
            </span>
          </>
        ) : (
          <span className="g-gara text-[1rem] italic g-mute">
            No lot acquired yet
          </span>
        )}
      </div>
    </motion.button>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const s = useTeamSearch(data.teams);
  return (
    <Shell props={props} active="teams">
      <Masthead
        mo={mo}
        kicker={
          <>
            <span className="g-diamond !h-[5px] !w-[5px]" /> The bidders{" "}
            <span className="truncate g-mute">· {data.tournament.name}</span>
          </>
        }
        title="The Teams"
        line={`${data.teams.length} houses hold a paddle tonight. Each starts with ${helpers.formatPts(data.tournament.totalBudget)} Pts and room for ${data.tournament.maxPlayersPerTeam} players.`}
      />
      <motion.div {...rise(mo, 0.5)} className="mt-10 max-w-[560px]">
        <SearchField
          value={s.query}
          onChange={s.setQuery}
          label="Search the room"
          placeholder="Team, owner or player"
        />
      </motion.div>
      {s.filtered.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {s.filtered.map((t, i) => (
            <BidderCard
              key={t._id}
              t={t}
              no={paddleNo(data.teams, t._id) ?? i + 1}
              helpers={helpers}
              mo={mo}
              index={i}
            />
          ))}
        </div>
      ) : (
        <EmptyNote
          title="No paddle by that name"
          line="No team, owner or player matches your search. Try fewer letters."
        />
      )}
    </Shell>
  );
};

/* ══ Team: one paddle ═════════════════════════════════════════════════ */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn: mo } = props;
  const t = data.team;
  const no = paddleNo(data.teams, t._id);
  const colour = helpers.teamColour(t);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Shell props={props} active="teams">
      <BackLink onClick={helpers.go.teams}>All teams</BackLink>

      <section className="grid items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        {/* The paddle, framed */}
        <motion.div
          {...rise(mo, 0.1)}
          className="relative mx-auto flex h-[220px] w-[190px] items-center justify-center md:mx-0 md:h-[280px] md:w-[240px]"
        >
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(60% 55% at 50% 40%, rgba(255,233,186,0.1), transparent 70%), linear-gradient(180deg, rgba(30,21,17,0.7), rgba(10,8,7,0.9))`,
            }}
          />
          <Hairframe draw motionOn={mo} gap={6} delay={0.2} />
          <motion.div
            className="relative origin-bottom"
            initial={mo ? { rotate: -18, y: 24, opacity: 0 } : false}
            animate={{ rotate: 0, y: 0, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 160,
              damping: 13,
              delay: 0.5,
            }}
          >
            <PaddleBadge team={t} helpers={helpers} size={170} no={no} />
          </motion.div>
        </motion.div>

        <div className="min-w-0">
          <motion.div
            {...rise(mo, 0.15)}
            className="g-sc flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]"
          >
            <span className="g-gold">Paddle Nº {no ?? "–"}</span>
            <span className="g-diamond !h-[4px] !w-[4px] max-sm:!hidden" />
            <span className="g-mute">{data.tournament.name}</span>
          </motion.div>
          <div className="mt-3 overflow-hidden pb-[0.08em]">
            <motion.h1
              initial={mo ? { y: "105%" } : false}
              animate={{ y: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.25 }}
              className="g-serif text-[clamp(2.4rem,6vw,5rem)] leading-[1]"
              style={{ fontWeight: 500, overflowWrap: "anywhere" }}
            >
              {t.name}
            </motion.h1>
          </div>
          <motion.div
            {...rise(mo, 0.45)}
            className="mt-5 inline-flex max-w-full flex-col gap-1 border-l-2 py-1 pl-4"
            style={{ borderColor: colour }}
          >
            <span className="g-sc text-[9.5px] g-gold">Owner</span>
            {t.owner.name ? (
              <span
                className="g-serif text-[1.4rem] leading-tight"
                style={{ fontWeight: 500, overflowWrap: "anywhere" }}
              >
                {t.owner.name}
              </span>
            ) : (
              <span className="g-gara text-[1.3rem] italic leading-tight g-mute">
                To be announced
              </span>
            )}
            {(t.owner.mobile || t.owner.email) && (
              <span className="g-gara flex flex-wrap gap-x-4 text-[1.1rem] italic g-mute">
                {t.owner.mobile && (
                  <span className="g-num">{t.owner.mobile}</span>
                )}
                {t.owner.email && (
                  <span className="min-w-0 break-all">{t.owner.email}</span>
                )}
              </span>
            )}
          </motion.div>
        </div>
      </section>

      <motion.section
        {...rise(mo, 0.6)}
        className="mt-12 border-y border-[rgba(212,175,55,0.3)]"
      >
        <div className="grid grid-cols-2 md:grid-cols-4">
          {(
            [
              ["Spent", helpers.formatPts(t.totalSpent), "Pts"],
              [
                t.remainingBudget < 0 ? "Over purse" : "Purse left",
                helpers.formatPts(t.remainingBudget),
                "Pts",
              ],
              [
                "Squad",
                `${t.players.length} / ${t.maxPlayersPerTeam}`,
                undefined,
              ],
              ["Slots open", String(open), undefined],
            ] as const
          ).map(([k, v, u], i) => (
            <div
              key={k}
              className={`border-[rgba(212,175,55,0.18)] py-5 ${i % 2 ? "border-l pl-4 md:pl-6" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l md:pl-6" : ""}`}
            >
              <Figure label={k} value={v} unit={u} warn={k === "Over purse"} />
            </div>
          ))}
        </div>
        <div className="g-bar mb-[-1px]">
          <motion.span
            initial={mo ? { scaleX: 0 } : false}
            animate={{ scaleX: squadFill(t) }}
            transition={{ duration: 1.3, ease: EASE, delay: 0.9 }}
          />
        </div>
      </motion.section>

      <section className="mt-14">
        <SectionHead
          label="The squad"
          aside={
            t.players.length ? "Acquired lots, by hammer price" : undefined
          }
        />
        {t.players.length ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {t.players.map((p, i) => (
              <LotCard key={p._id} p={p} helpers={helpers} mo={mo} index={i} />
            ))}
          </div>
        ) : (
          <EmptyNote
            title="The paddle has not yet been raised"
            line={`${t.name} have not bought a player yet. Their full purse of ${helpers.formatPts(t.remainingBudget)} Pts waits for the first lot.`}
          />
        )}
        {t.players.length > 0 && (
          <div className="mt-10 flex items-center justify-center gap-3 g-gold">
            <GavelGlyph size={16} />
            <span className="g-gara text-[1.05rem] italic g-mute">
              {open > 0
                ? `${open} ${open === 1 ? "place remains" : "places remain"} in the squad`
                : "The squad is complete"}
            </span>
          </div>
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
