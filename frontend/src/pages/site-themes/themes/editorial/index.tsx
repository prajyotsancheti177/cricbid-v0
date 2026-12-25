import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts, placeOf, purseUsed, squadFill, usePlayerFilters, useTeamSearch, type StateFilter } from "../../kit";
import {
  ACCENT,
  BackLink,
  BigButton,
  Caption,
  CardGrid,
  DrawRule,
  Duo,
  EASE,
  Empty,
  FitLines,
  INK,
  PAPER,
  Page,
  PlayerCard,
  Rise,
  SectionHead,
  TeamBadge,
  itemV,
  onColour,
  pad2,
  splitName,
} from "./parts";
import Register from "./register";

/**
 * EDITORIAL — the site pages of the Swiss editorial auction room. Off-white
 * paper, ink, one loud accent (signal orange). A visible 12-column grid,
 * enormous condensed Archivo set to the full measure, numbered mono
 * captions, duotone photos. Motion is typographic: letters rise through
 * masks, rules draw across, ink fills tiles from the bottom on hover.
 */

const STATUS_LABEL: Record<TournamentStatus, string> = { live: "Auction live", upcoming: "Upcoming", completed: "Completed" };
const STATUS_ORDER: Record<TournamentStatus, number> = { live: 0, upcoming: 1, completed: 2 };

const StatusMark = ({ status, onAccent }: { status: TournamentStatus; onAccent?: boolean }) =>
  status === "live" ? (
    <i className="ed-live inline-block h-2.5 w-2.5 shrink-0" style={{ background: onAccent ? INK : ACCENT }} />
  ) : status === "upcoming" ? (
    <i className="inline-block h-2.5 w-2.5 shrink-0" style={{ boxShadow: `inset 0 0 0 2px ${INK}` }} />
  ) : (
    <i className="inline-block h-2.5 w-2.5 shrink-0" style={{ background: INK }} />
  );

const ptsRange = (t: SiteTournament) => `${t.minPlayersPerTeam}–${t.maxPlayersPerTeam}`;

/** Categories with a name (real data can carry an empty one). */
const catsOf = (t: SiteTournament) => t.playerCategories.filter((c) => Boolean(c && c.trim()));

/** Auction time for sorting; a missing or bad date sorts last. */
const when = (t: SiteTournament) => {
  const v = t.auctionDate ? new Date(t.auctionDate).getTime() : NaN;
  return Number.isNaN(v) ? Number.POSITIVE_INFINITY : v;
};

/* ════════════════════════════════════════════════════════════════════════
   TOURNAMENTS — the index
   ════════════════════════════════════════════════════════════════════════ */

const LiveFeature = ({ t, helpers }: { t: SiteTournament; helpers: SiteHelpers }) => {
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  return (
    <motion.section className="relative mt-10 lg:mt-16" variants={{ hidden: {}, show: {} }}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="st-hover relative block w-full overflow-hidden text-left" style={{ color: INK }}>
        <motion.span
          className="absolute inset-0 block"
          style={{ background: ACCENT, transformOrigin: "0% 50%" }}
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.8, ease: EASE, delay: 0.45 } } }}
        />
        <span className="relative grid gap-6 p-4 sm:p-7 lg:grid-cols-12 lg:gap-x-6 lg:p-10">
          <span className="ed-mono flex items-center justify-between gap-3 text-[11px] lg:col-span-12 lg:text-[12px]">
            <span className="flex items-center gap-2">
              <StatusMark status="live" onAccent />
              <span>01 — Auction live now</span>
            </span>
            <span className="ed-num">{helpers.formatDate(t.auctionDate)}</span>
          </span>
          <span className="block min-w-0 lg:col-span-8">
            <FitLines text={t.name} as="h2" max={190} delay={0.7} stagger={0.02} accentDigits={false} />
            {placeOf(t) && <span className="ed-sub mt-4 block text-[18px] lg:text-[26px]">{placeOf(t)}</span>}
            {t.hostName && <span className="ed-mono mt-2 block text-[11px]">Hosted by {t.hostName}</span>}
          </span>
          <span className="block min-w-0 lg:col-span-4">
            <span className="block border-t-[3px] text-[14px] lg:text-[15px]" style={{ borderColor: INK }}>
              {[
                ["Teams", String(t.noOfTeams)],
                ["Budget / team", `${helpers.formatPts(t.totalBudget)} Pts`],
                ["Players / team", ptsRange(t)],
                ["Categories", catsOf(t).join(" · ")],
                ["Spent so far", `${helpers.formatPts(t.totalSpent)} Pts`],
              ]
                .filter((row) => Boolean(row[1]))
                .map(([k, v]) => (
                <span key={k} className="flex items-baseline justify-between gap-3 border-b py-2" style={{ borderColor: "rgba(13,13,13,.25)" }}>
                  <span className="ed-mono text-[10px]">{k}</span>
                  <span className="ed-num truncate font-bold">{v}</span>
                </span>
              ))}
            </span>
            <span className="mt-5 flex items-end justify-between gap-3">
              <span className="block">
                <span className="ed-mono block text-[10px]">Sold / registered</span>
                <span className="ed-display ed-num mt-1 block text-[56px] lg:text-[72px]" style={{ lineHeight: 0.8 }}>
                  {t.soldCount}
                  <span style={{ opacity: 0.45 }}>/{t.playerCount}</span>
                </span>
              </span>
              <span className="st-arrow ed-display text-[56px] lg:text-[72px]" style={{ lineHeight: 0.8 }} aria-hidden>
                →
              </span>
            </span>
            <span className="st-bar mt-3 block h-[8px]" style={{ background: "rgba(13,13,13,.18)" }}>
              <i style={{ background: INK, transform: `scaleX(${share})` }} />
            </span>
            <span className="ed-mono mt-3 block text-[11px]">Open the tournament</span>
          </span>
        </span>
      </button>
    </motion.section>
  );
};

const TournamentRow = ({ t, i, helpers }: { t: SiteTournament; i: number; helpers: SiteHelpers }) => {
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  const live = t.status === "live";
  return (
    <motion.li variants={i < 16 ? itemV : undefined} custom={i} className="border-b" style={{ borderColor: "var(--ed-hair)" }}>
      <button type="button" onClick={() => helpers.go.tournament(t._id)} className="st-hover relative grid w-full grid-cols-12 gap-x-3 gap-y-3 py-5 text-left lg:gap-x-6 lg:py-7">
        <span className="ed-mono ed-num col-span-12 flex items-center gap-3 text-[11px] lg:col-span-1 lg:flex-col lg:items-start lg:gap-2 lg:text-[12px]">
          <span style={{ color: live ? ACCENT : "var(--st-mute)" }}>{pad2(i + 1)}</span>
          <span className="flex items-center gap-2 lg:hidden">
            <StatusMark status={t.status} />
            {STATUS_LABEL[t.status]} · {helpers.formatDate(t.auctionDate)}
          </span>
        </span>
        <span className="col-span-12 min-w-0 lg:col-span-5">
          <span className="st-shift block text-[30px] font-black sm:text-[38px] lg:text-[44px]" style={{ fontStretch: "76%", letterSpacing: "-0.025em", lineHeight: 0.92, textTransform: "uppercase" }}>
            {t.name}
          </span>
          {joinParts([t.city, t.hostName], " — ") && (
            <span className="ed-mono st-mute mt-2 block truncate text-[10px] lg:text-[11px]">{joinParts([t.city, t.hostName], " — ")}</span>
          )}
        </span>
        <span className="col-span-2 hidden flex-col gap-1.5 lg:flex">
          <span className="ed-mono flex items-center gap-2 text-[11px]">
            <StatusMark status={t.status} />
            {STATUS_LABEL[t.status]}
          </span>
          <span className="ed-num text-[18px] font-bold" style={{ fontStretch: "85%" }}>
            {helpers.formatDate(t.auctionDate)}
          </span>
          {t.venue && <span className="ed-mono st-mute text-[10px]">{t.venue}</span>}
        </span>
        <span className="col-span-12 min-w-0 sm:col-span-8 lg:col-span-3">
          <span className="grid grid-cols-3 gap-3">
            {[
              ["Teams", String(t.noOfTeams)],
              ["Budget", helpers.formatPts(t.totalBudget)],
              ["Per team", ptsRange(t)],
            ].map(([k, v]) => (
              <span key={k} className="block min-w-0 border-t pt-1.5" style={{ borderColor: INK }}>
                <span className="ed-mono st-mute block text-[9px] lg:text-[10px]">{k}</span>
                <span className="ed-num block truncate text-[20px] font-black lg:text-[22px]" style={{ fontStretch: "80%" }}>
                  {v}
                </span>
              </span>
            ))}
          </span>
          {catsOf(t).length > 0 && (
          <span className="mt-2.5 flex flex-wrap gap-1">
            {catsOf(t).map((c) => (
              <span key={c} className="ed-mono px-1.5 py-0.5 text-[10px]" style={{ boxShadow: `inset 0 0 0 1.5px ${INK}` }}>
                {c} {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
              </span>
            ))}
          </span>
          )}
        </span>
        <span className="col-span-12 flex items-end justify-between gap-3 sm:col-span-4 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-start">
          <span className="block min-w-0 flex-1 lg:flex-none">
            <span className="ed-mono st-mute block text-[9px] lg:text-[10px]">Sold / reg.</span>
            <span className="ed-num block text-[20px] font-black lg:text-[22px]" style={{ fontStretch: "80%" }}>
              {t.soldCount}/{t.playerCount}
            </span>
            <span className="st-bar mt-1.5 block h-[3px]">
              <i style={{ background: live ? ACCENT : INK, transform: `scaleX(${share})` }} />
            </span>
          </span>
          <span className="st-arrow ed-display text-[32px] lg:mt-3 lg:text-[40px]" style={{ lineHeight: 0.8 }} aria-hidden>
            →
          </span>
        </span>
        <span className="st-hoverbar" />
      </button>
    </motion.li>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers } = props;
  const list = [...data.tournaments].sort((a, b) => {
    const s = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (s) return s;
    const ta = when(a);
    const tb = when(b);
    if (ta === tb) return 0;
    if (ta === Number.POSITIVE_INFINITY) return 1;
    if (tb === Number.POSITIVE_INFINITY) return -1;
    return a.status === "completed" ? tb - ta : ta - tb;
  });
  const live = list.find((t) => t.status === "live");
  const n = (s: TournamentStatus) => list.filter((t) => t.status === s).length;
  return (
    <Page props={props} active="tournaments">
      <section className="pt-8 lg:pt-14">
        <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
          <Rise>
            <Caption n="00" label="Index" />
          </Rise>
          <Rise delay={0.05}>
            <span className="ed-mono ed-num st-mute">{pad2(list.length)} tournaments</span>
          </Rise>
        </div>
        <FitLines text="Tournaments" as="h1" max={320} delay={0.1} className="mt-4 lg:mt-6" />
        <DrawRule className="ed-rule mt-4 lg:mt-6" delay={0.45} />
        <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:gap-x-6">
          <p className="ed-sub max-w-[30ch] text-[22px] lg:col-span-6 lg:text-[34px]">
            <Rise delay={0.5} block>
              Every auction on CricBid, set in one list.
            </Rise>
            <Rise delay={0.56} block>
              <span className="st-mute">Open one for its teams, players and prices.</span>
            </Rise>
          </p>
          <dl className="grid grid-cols-3 gap-4 lg:col-span-5 lg:col-start-8">
            {(
              [
                ["Live", n("live")],
                ["Upcoming", n("upcoming")],
                ["Completed", n("completed")],
              ] as const
            ).map(([k, v], i) => (
              <div key={k} className="border-t-[3px] pt-2" style={{ borderColor: INK }}>
                <dt className="ed-mono st-mute text-[10px] lg:text-[11px]">{k}</dt>
                <dd className="ed-display ed-num mt-1 text-[48px] lg:text-[72px]" style={{ lineHeight: 0.84, color: k === "Live" && v > 0 ? ACCENT : INK }}>
                  <Rise delay={0.55 + i * 0.06}>{pad2(v)}</Rise>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {live && <LiveFeature t={live} helpers={helpers} />}

      <section className="mt-14 lg:mt-24">
        <SectionHead n="02" label="All tournaments" note="Live · Upcoming · Completed" delay={0.35} />
        <ol>
          {list.map((t, i) => (
            <TournamentRow key={t._id} t={t} i={i} helpers={helpers} />
          ))}
        </ol>
      </section>
    </Page>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TOURNAMENT — the home of one tournament
   ════════════════════════════════════════════════════════════════════════ */

const BigStat = ({ n, label, value, unit, delay }: { n: string; label: string; value: string; unit?: string; delay: number }) => (
  <div className="min-w-0 border-t-[3px] pt-2" style={{ borderColor: INK }}>
    <Rise delay={delay} block className="text-[10px] lg:text-[11px]">
      <Caption n={n} label={label} />
    </Rise>
    <div className="mt-2 flex items-baseline gap-2">
      <span className="ed-display ed-num truncate text-[44px] sm:text-[60px] xl:text-[88px]" style={{ lineHeight: 0.84 }}>
        <Rise delay={delay + 0.05}>{value}</Rise>
      </span>
      {unit && <span className="ed-mono text-[10px] lg:text-[12px]">{unit}</span>}
    </div>
  </div>
);

const Tournament = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.tournament;
  const top = data.players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 5);
  const [lead, ...rest] = top;
  const teams = [...data.teams].sort((a, b) => b.totalSpent - a.totalSpent);
  const share = t.playerCount ? t.soldCount / t.playerCount : 0;
  const perCat = (c: string) => data.players.filter((p) => p.playerCategory === c).length;
  const leadName = lead ? splitName(lead.name) : null;
  const cats = catsOf(t);
  // Where it is, when known; otherwise the size of it (never an empty slot).
  const deck =
    t.venue && t.city ? [`${t.venue},`, t.city] : t.venue || t.city ? [t.venue || t.city] : [`${t.noOfTeams} teams,`, `${t.playerCount} players.`];

  return (
    <Page props={props} active="tournaments">
      <div className="pt-3 lg:pt-5">
        <BackLink label="All tournaments" onClick={helpers.go.tournaments} />
      </div>

      <section className="pt-4 lg:pt-8">
        <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
          <Rise>
            <span className="ed-mono flex items-center gap-2">
              <StatusMark status={t.status} />
              {STATUS_LABEL[t.status]}
            </span>
          </Rise>
          <Rise delay={0.05}>
            <span className="ed-mono ed-num">Auction {helpers.formatDate(t.auctionDate)}</span>
          </Rise>
        </div>
        <FitLines text={t.name} as="h1" max={260} delay={0.1} stagger={0.022} className="mt-4 lg:mt-6" />
        <DrawRule className="ed-rule mt-5 lg:mt-7" delay={0.5} />
        <div className="mt-4 grid gap-5 lg:grid-cols-12 lg:gap-x-6">
          <div className="ed-sub text-[22px] lg:col-span-7 lg:text-[34px]">
            {deck.map((line, i) => (
              <Rise key={i} delay={0.55 + i * 0.05} block>
                {line}
              </Rise>
            ))}
          </div>
          <dl className="border-t-[3px] text-[14px] lg:col-span-4 lg:col-start-9" style={{ borderColor: INK }}>
            {[
              ["Host", t.hostName],
              ["Auction", helpers.formatDate(t.auctionDate)],
              ["Status", STATUS_LABEL[t.status]],
            ]
              .filter((row) => Boolean(row[1]))
              .map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b py-2" style={{ borderColor: "var(--ed-hair)" }}>
                <dt className="ed-mono st-mute text-[10px]">{k}</dt>
                <dd className="truncate font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* The numbers */}
      <section className="mt-14 lg:mt-20">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          <BigStat n="01" label="Teams" value={pad2(t.noOfTeams)} delay={0.6} />
          <BigStat n="02" label="Budget / team" value={helpers.formatPts(t.totalBudget)} unit="Pts" delay={0.65} />
          <BigStat n="03" label="Players / team" value={ptsRange(t)} delay={0.7} />
          <BigStat n="04" label="Sold / registered" value={`${t.soldCount}/${t.playerCount}`} delay={0.75} />
        </div>
        <div className="mt-10 lg:mt-14">
          <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
            <Caption n="05" label="Total spent" />
            <span className="ed-mono ed-num st-mute">{Math.round(share * 100)}% of the pool sold</span>
          </div>
          <div className="ed-namebox mt-2" style={{ overflowX: "clip" }}>
            <div className="ed-display ed-num whitespace-nowrap" style={{ fontSize: "min(19cqw, 300px)", lineHeight: 0.84, color: ACCENT }}>
              <Rise delay={0.8}>{helpers.formatPts(t.totalSpent)}</Rise>
              <Rise delay={0.9}>
                <span className="ed-mono ml-[0.15em] align-baseline text-[0.14em]" style={{ color: INK, letterSpacing: "0.07em" }}>
                  Pts
                </span>
              </Rise>
            </div>
          </div>
          <div className="st-bar mt-3 h-[10px]">
            <motion.i style={{ background: INK }} variants={{ hidden: { scaleX: 0 }, show: { scaleX: share, transition: { duration: 1.1, ease: EASE, delay: 0.9 } } }} />
          </div>
        </div>
      </section>

      {/* Categories + way in */}
      <section className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-12 lg:gap-x-6">
        {cats.length > 0 && (
        <div className="lg:col-span-6">
          <SectionHead n="06" label="Categories" note="Base price" delay={0.5} />
          <ul>
            {cats.map((c) => (
              <li key={c} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b py-3" style={{ borderColor: "var(--ed-hair)" }}>
                <span className="min-w-0">
                  <span className="ed-display block truncate text-[48px] lg:text-[64px]" style={{ lineHeight: 0.84 }}>
                    {c}
                  </span>
                  <span className="ed-mono st-mute mt-1 block text-[10px]">{perCat(c)} players registered</span>
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span className="ed-display ed-num text-[36px] lg:text-[48px]" style={{ lineHeight: 0.84 }}>
                    {helpers.formatPts(t.categoryBasePrices[c] ?? 0)}
                  </span>
                  <span className="ed-mono text-[10px]">Pts</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        )}
        <div className={`flex flex-col gap-3 ${cats.length > 0 ? "lg:col-span-5 lg:col-start-8 lg:justify-end" : "lg:col-span-12 lg:flex-row"}`}>
          <BigButton label="Players" count={`${pad2(t.playerCount)} registered — ${t.soldCount} sold`} onClick={helpers.go.players} />
          <BigButton label="Teams" count={`${pad2(t.noOfTeams)} teams — purses and squads`} onClick={helpers.go.teams} variant="line" />
        </div>
      </section>

      {/* Top buys */}
      {lead && leadName && (
        <section className="mt-16 lg:mt-24">
          <SectionHead n="07" label="Top buys" note="By price" delay={0.5} />
          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-x-6">
            <button type="button" onClick={() => helpers.openPlayer(lead)} className="st-hover relative grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 pb-4 text-left lg:col-span-5 lg:block">
              <span className="relative block aspect-[4/5] w-full overflow-hidden">
                <span className="st-zoom absolute inset-0 block">
                  <Duo p={lead} helpers={helpers} />
                </span>
                <span className="ed-paper absolute bottom-0 left-0 flex items-baseline gap-1.5 px-2 py-1">
                  <span className="ed-mono st-mute text-[9px]">Fig.</span>
                  <span className="ed-display text-[24px]" style={{ lineHeight: 0.9 }}>
                    1
                  </span>
                </span>
              </span>
              <span className="flex min-w-0 flex-col justify-end lg:mt-4 lg:block">
                <span className="ed-mono st-mute block text-[10px]">{joinParts(["Record buy", lead.playerCategory, lead.skill])}</span>
                <span className="ed-sub mt-2 block truncate text-[20px] lg:text-[28px]">{leadName.first}</span>
                <FitLines text={leadName.last} max={110} accentDigits={false} delay={0.6} />
                <span className="mt-3 flex min-w-0 items-center gap-2">
                  <i className="inline-block h-3 w-3 shrink-0" style={{ background: helpers.teamColour(lead.teamName) }} />
                  <span className="truncate text-[14px] font-bold lg:text-[16px]">{lead.teamName}</span>
                </span>
                <span className="mt-1 flex items-baseline gap-1.5">
                  <span className="ed-display ed-num text-[48px] lg:text-[80px]" style={{ lineHeight: 0.84, color: ACCENT }}>
                    {helpers.formatPts(lead.amtSold ?? 0)}
                  </span>
                  <span className="ed-mono text-[11px]">Pts</span>
                </span>
              </span>
              <span className="st-hoverbar" />
            </button>
            <ol className="lg:col-span-7 lg:border-t-[3px]" style={{ borderColor: INK }}>
              {rest.map((p, i) => (
                <motion.li key={p._id} variants={itemV} custom={i + 4} className="border-b" style={{ borderColor: "var(--ed-hair)" }}>
                  <button type="button" onClick={() => helpers.openPlayer(p)} className="st-hover relative flex w-full items-center gap-3 py-3 text-left lg:gap-5">
                    <span className="ed-mono ed-num w-6 shrink-0 text-[11px]" style={{ color: ACCENT }}>
                      {pad2(i + 2)}
                    </span>
                    <span className="relative block h-[68px] w-[54px] shrink-0 overflow-hidden lg:h-[90px] lg:w-[72px]">
                      <Duo p={p} helpers={helpers} />
                    </span>
                    <span className="st-shift block min-w-0 flex-1">
                      <span className="block truncate text-[20px] font-black uppercase lg:text-[32px]" style={{ fontStretch: "76%", letterSpacing: "-0.02em", lineHeight: 0.95 }}>
                        {p.name}
                      </span>
                      <span className="mt-1 flex min-w-0 items-center gap-1.5">
                        <i className="inline-block h-2.5 w-2.5 shrink-0" style={{ background: helpers.teamColour(p.teamName) }} />
                        <span className="truncate text-[12px] font-semibold lg:text-[13px]">{p.teamName}</span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-baseline gap-1">
                      <span className="ed-display ed-num text-[28px] lg:text-[48px]" style={{ lineHeight: 0.84 }}>
                        {helpers.formatPts(p.amtSold ?? 0)}
                      </span>
                      <span className="ed-mono hidden text-[10px] sm:inline">Pts</span>
                    </span>
                    <span className="st-hoverbar" style={{ height: 3 }} />
                  </button>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Teams teaser */}
      <section className="mt-16 lg:mt-24">
        <SectionHead n="08" label="The teams" note="By spend · Pts left · Squad" delay={0.5} />
        <ol>
          {teams.map((tm, i) => (
            <motion.li key={tm._id} variants={itemV} custom={i + 6} className="border-b" style={{ borderColor: "var(--ed-hair)" }}>
              <button type="button" onClick={() => helpers.go.team(tm._id)} className="st-fillable relative flex min-h-[64px] w-full items-center gap-3 px-1 py-2 text-left lg:min-h-[76px] lg:gap-5 lg:px-2">
                <span className="st-fill" />
                <span className="ed-mono ed-num st-mute w-6 shrink-0 text-[11px]">{pad2(i + 1)}</span>
                <i className="inline-block h-8 w-[5px] shrink-0" style={{ background: helpers.teamColour(tm) }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[18px] font-bold lg:text-[28px]" style={{ fontStretch: "86%", letterSpacing: "-0.015em", lineHeight: 1 }}>
                    {tm.name}
                  </span>
                  <span className="ed-mono st-mute block truncate text-[9px] lg:hidden">Spent {helpers.formatPts(tm.totalSpent)}</span>
                </span>
                <span className="ed-mono ed-num st-mute hidden w-[130px] text-right text-[11px] lg:block">Spent {helpers.formatPts(tm.totalSpent)}</span>
                <span className="st-bar hidden h-[2px] w-[120px] md:block">
                  <i style={{ background: "currentColor", transform: `scaleX(${1 - purseUsed(tm)})` }} />
                </span>
                <span className="ed-display ed-num w-[78px] shrink-0 text-right text-[26px] lg:w-[140px] lg:text-[40px]" style={{ lineHeight: 0.84 }}>
                  {helpers.formatPts(tm.remainingBudget)}
                </span>
                <span className="ed-mono ed-num st-mute w-[40px] shrink-0 text-right text-[11px] lg:w-[56px]">
                  {tm.players.length}/{tm.maxPlayersPerTeam}
                </span>
              </button>
            </motion.li>
          ))}
        </ol>
      </section>
    </Page>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   PLAYERS — the register
   ════════════════════════════════════════════════════════════════════════ */

const TABS: StateFilter[] = ["all", "sold", "unsold", "remaining"];

/** A big register is set a page at a time, so 300 duotone photos never paint at once. */
const PAGE_SIZE = 60;

const Players = (props: PageProps) => {
  const { data, helpers } = props;
  const f = usePlayerFilters(data.players);
  const catOptions = ["all", ...catsOf(data.tournament)];
  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => setShown(PAGE_SIZE), [f.query, f.category, f.state]);
  const visible = f.filtered.slice(0, shown);
  const more = f.filtered.length - visible.length;
  const clear = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Page props={props} active="players">
      <section className="pt-8 lg:pt-14">
        <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
          <Rise className="shrink-0">
            <Caption n="00" label="The register" />
          </Rise>
          <Rise delay={0.05} className="st-trunc min-w-0">
            <span className="ed-mono st-mute block truncate">{data.tournament.name}</span>
          </Rise>
        </div>
        <div className="mt-4 grid items-end gap-4 lg:mt-6 lg:grid-cols-12 lg:gap-x-6">
          <FitLines text="Players" as="h1" max={300} delay={0.1} stagger={0.04} className="lg:col-span-9" />
          <div className="flex items-end justify-between gap-4 border-t-[3px] pt-2 lg:col-span-3 lg:block lg:border-t-0 lg:pt-0 lg:text-right" style={{ borderColor: INK }}>
            <span className="ed-mono st-mute block text-[10px] lg:text-[11px]">Registered</span>
            <span className="ed-display ed-num block text-[64px] lg:text-[clamp(96px,10vw,168px)]" style={{ lineHeight: 0.8, color: ACCENT }}>
              <Rise delay={0.35}>{data.players.length}</Rise>
            </span>
          </div>
        </div>
        <DrawRule className="ed-rule mt-4 lg:mt-6" delay={0.4} />
      </section>

      {/* Filters */}
      <section className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-x-6">
        <label className="block min-w-0 lg:col-span-7">
          <Caption n="01" label="Search" className="text-[10px] lg:text-[11px]" />
          <input
            type="search"
            value={f.query}
            onChange={(e) => f.setQuery(e.target.value)}
            placeholder="Name, skill, city, team or No."
            aria-label="Search players by name, skill, city, team or serial number"
            className="st-input ed-sub mt-1 text-[22px] lg:text-[32px]"
          />
        </label>
        <div className="min-w-0 lg:col-span-5">
          <Caption n="02" label="Category" className="text-[10px] lg:text-[11px]" />
          <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(6, catOptions.length)}, minmax(0, 1fr))` }} role="group" aria-label="Filter by category">
            {catOptions.map((c) => {
              const on = f.category === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => f.setCategory(c)}
                  className={`st-fillable ${on ? "is-on" : ""} ed-mono min-h-[44px] px-1 text-[11px] lg:min-h-[52px] lg:text-[12px]`}
                  style={{ boxShadow: `inset 0 0 0 2px ${INK}` }}
                >
                  <span className="st-fill" />
                  {c === "all" ? "All" : c}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-6">
        <Caption n="03" label="Status" className="text-[10px] lg:text-[11px]" />
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="tablist" aria-label="Filter by auction status">
          {TABS.map((s) => {
            const on = f.state === s;
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => f.setState(s)}
                className={`st-fillable ${on ? "is-on" : ""} flex min-h-[64px] items-end justify-between gap-2 px-3 pb-2 pt-2 text-left lg:min-h-[96px] lg:px-4 lg:pb-3`}
                style={{ boxShadow: `inset 0 0 0 2px ${INK}` }}
              >
                <span className="st-fill" />
                <span className="ed-mono text-[10px] lg:text-[12px]">{s === "all" ? "All" : STATE_LABEL[s]}</span>
                <span className="ed-display ed-num text-[36px] lg:text-[64px]" style={{ lineHeight: 0.8, color: on ? ACCENT : undefined }}>
                  {pad2(f.counts[s])}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-10 lg:mt-14">
        <SectionHead
          n="04"
          label={f.state === "all" ? "All players" : STATE_LABEL[f.state]}
          note={`${f.filtered.length} of ${data.players.length}`}
          delay={0.3}
          className="mb-6"
        />
        {f.filtered.length ? (
          <>
          <CardGrid key={`${f.state}-${f.category}`}>
            {visible.map((p, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} index={i} />
            ))}
          </CardGrid>
          {more > 0 && (
            <div className="mt-12 lg:mt-16">
              <div className="ed-rule" />
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE_SIZE)}
                className="st-fillable st-hover flex min-h-[72px] w-full items-center justify-between gap-4 px-1 py-3 text-left lg:min-h-[104px] lg:px-2"
              >
                <span className="st-fill" />
                <span className="min-w-0">
                  <span className="ed-mono st-mute block text-[10px] lg:text-[11px]">
                    Showing {visible.length} of {f.filtered.length}
                  </span>
                  <span className="ed-display mt-1 block text-[36px] lg:text-[64px]" style={{ lineHeight: 0.84 }}>
                    Next {Math.min(PAGE_SIZE, more)}
                  </span>
                </span>
                <span className="st-arrow ed-display shrink-0 text-[36px] lg:text-[64px]" style={{ lineHeight: 0.84 }} aria-hidden>
                  ↓
                </span>
              </button>
              <div className="ed-rule" />
            </div>
          )}
          </>
        ) : (
          <Empty
            line="No player matches these filters. Loosen the search or pick another category."
            action={
              <button type="button" onClick={clear} className="st-fillable ed-mono min-h-[48px] px-5 text-[12px]" style={{ boxShadow: `inset 0 0 0 3px ${INK}` }}>
                <span className="st-fill" />
                Clear all filters
              </button>
            }
          />
        )}
      </section>
    </Page>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TEAMS
   ════════════════════════════════════════════════════════════════════════ */

const Cells = ({ n, max, className, style }: { n: number; max: number; className?: string; style?: React.CSSProperties }) => (
  <span className={`st-cells ${className ?? ""}`} style={{ gridTemplateColumns: `repeat(${Math.max(1, max)}, minmax(0, 1fr))`, ...style }} aria-hidden>
    {Array.from({ length: Math.max(1, max) }, (_, i) => (
      <i key={i} className={i < n ? "on" : ""} />
    ))}
  </span>
);

const TeamTile = ({ t, i, helpers }: { t: SiteTeam; i: number; helpers: SiteHelpers }) => {
  const c = helpers.teamColour(t);
  return (
    <motion.li variants={itemV} custom={i} className="min-w-0">
      <button
        type="button"
        onClick={() => helpers.go.team(t._id)}
        className="st-fillable st-hover relative flex h-full w-full flex-col text-left"
        aria-label={`${t.name}: ${helpers.formatPts(t.remainingBudget)} Pts left, ${t.players.length} of ${t.maxPlayersPerTeam} players`}
      >
        <span className="st-fill" />
        <span className="block h-[5px] w-full shrink-0" style={{ background: c }} />
        <span className="flex flex-1 flex-col gap-3 px-3 pb-4 pt-3 lg:px-4">
          <span className="flex items-start justify-between gap-3">
            <span className="ed-mono ed-num st-mute text-[11px]">{pad2(i + 1)}</span>
            <TeamBadge team={t} helpers={helpers} size={52} />
          </span>
          <span className="line-clamp-2 min-h-[2em] text-[28px] font-black uppercase lg:text-[32px]" style={{ fontStretch: "76%", letterSpacing: "-0.02em", lineHeight: 0.95 }}>
            {t.name}
          </span>
          <span className="ed-mono st-mute truncate text-[10px]">{t.owner.name ? `Owner — ${t.owner.name}` : "Owner TBA"}</span>
          <span className="mt-1 flex items-baseline gap-1.5 border-t-[3px] pt-2" style={{ borderColor: "currentColor" }}>
            <span className="ed-display ed-num text-[48px] lg:text-[56px]" style={{ lineHeight: 0.84 }}>
              {helpers.formatPts(t.remainingBudget)}
            </span>
            <span className="ed-mono text-[10px]">Pts left</span>
          </span>
          <span className="block">
            <span className="st-bar block h-[3px]">
              <i style={{ background: "currentColor", transform: `scaleX(${purseUsed(t)})` }} />
            </span>
            <span className="ed-mono ed-num st-mute mt-1.5 flex justify-between text-[10px]">
              <span>Spent {helpers.formatPts(t.totalSpent)}</span>
              <span>{Math.round(purseUsed(t) * 100)}%</span>
            </span>
          </span>
          <span className="block">
            <Cells n={t.players.length} max={t.maxPlayersPerTeam} className="h-[12px]" />
            <span className="ed-mono ed-num st-mute mt-1.5 flex justify-between text-[10px]">
              <span>Squad</span>
              <span>
                {t.players.length}/{t.maxPlayersPerTeam}
              </span>
            </span>
          </span>
          <span className="mt-auto block border-t pt-2" style={{ borderColor: "var(--ed-hair)" }}>
            <span className="ed-mono st-mute block text-[10px]">Top buy</span>
            {t.topBuy ? (
              <span className="mt-1 flex min-w-0 items-baseline justify-between gap-2">
                <span className="truncate text-[14px] font-bold">{t.topBuy.name}</span>
                <span className="ed-num shrink-0 text-[14px] font-black">{helpers.formatPts(t.topBuy.amtSold ?? 0)}</span>
              </span>
            ) : (
              <span className="st-mute mt-1 block text-[14px]">No signings yet</span>
            )}
          </span>
        </span>
        <span className="st-hoverbar" />
      </button>
    </motion.li>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers } = props;
  const s = useTeamSearch(data.teams);
  const spent = data.teams.reduce((a, t) => a + t.totalSpent, 0);
  const signed = data.teams.reduce((a, t) => a + t.players.length, 0);
  return (
    <Page props={props} active="teams">
      <section className="pt-8 lg:pt-14">
        <div className="flex items-baseline justify-between gap-4 text-[11px] lg:text-[12px]">
          <Rise className="shrink-0">
            <Caption n="00" label="The teams" />
          </Rise>
          <Rise delay={0.05} className="st-trunc min-w-0">
            <span className="ed-mono st-mute block truncate">{data.tournament.name}</span>
          </Rise>
        </div>
        <div className="mt-4 grid items-end gap-5 lg:mt-6 lg:grid-cols-12 lg:gap-x-6">
          <FitLines text="Teams" as="h1" max={360} delay={0.1} stagger={0.05} className="lg:col-span-7" />
          <dl className="grid grid-cols-[minmax(0,0.7fr)_minmax(0,0.8fr)_minmax(0,1.5fr)] gap-3 lg:col-span-5">
            {[
              ["Teams", pad2(data.teams.length)],
              ["Signed", String(signed)],
              ["Pts spent", helpers.formatPts(spent)],
            ].map(([k, v], i) => (
              <div key={k} className="min-w-0 border-t-[3px] pt-2" style={{ borderColor: INK }}>
                <dt className="ed-mono st-mute text-[10px] lg:text-[11px]">{k}</dt>
                <dd className="ed-display ed-num mt-1 truncate text-[36px] lg:text-[56px]" style={{ lineHeight: 0.84 }}>
                  <Rise delay={0.4 + i * 0.06}>{v}</Rise>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <DrawRule className="ed-rule mt-5 lg:mt-7" delay={0.4} />
      </section>

      <section className="mt-6 lg:mt-8">
        <label className="block max-w-[760px]">
          <Caption n="01" label="Search" className="text-[10px] lg:text-[11px]" />
          <input
            type="search"
            value={s.query}
            onChange={(e) => s.setQuery(e.target.value)}
            placeholder="Team, owner or player"
            aria-label="Search teams by name, owner or player"
            className="st-input ed-sub mt-1 text-[22px] lg:text-[32px]"
          />
        </label>
      </section>

      <section className="mt-10 lg:mt-14">
        <SectionHead n="02" label="Purses and squads" note={`${s.filtered.length} of ${data.teams.length}`} delay={0.3} className="mb-6" />
        {s.filtered.length ? (
          <ul className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {s.filtered.map((t) => (
              <TeamTile key={t._id} t={t} i={data.teams.indexOf(t)} helpers={helpers} />
            ))}
          </ul>
        ) : (
          <Empty
            word="No teams"
            line="Nothing matches that search. Try a team, an owner or a player's name."
            action={
              <button type="button" onClick={() => s.setQuery("")} className="st-fillable ed-mono min-h-[48px] px-5 text-[12px]" style={{ boxShadow: `inset 0 0 0 3px ${INK}` }}>
                <span className="st-fill" />
                Clear search
              </button>
            }
          />
        )}
      </section>
    </Page>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   TEAM
   ════════════════════════════════════════════════════════════════════════ */

const Team = (props: PageProps) => {
  const { data, helpers } = props;
  const t = data.team;
  const c = helpers.teamColour(t);
  const idx = data.teams.findIndex((x) => x._id === t._id);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  return (
    <Page props={props} active="teams">
      <div className="pt-3 lg:pt-5">
        <BackLink label="All teams" onClick={helpers.go.teams} />
      </div>

      <section className="grid gap-6 pt-4 lg:grid-cols-12 lg:gap-x-6 lg:pt-8">
        {/* The badge, as a poster */}
        <div className="grid grid-cols-[120px_minmax(0,1fr)] items-end gap-4 lg:col-span-3 lg:block">
          <div className="ed-namebox relative aspect-square w-full overflow-hidden">
            <motion.div
              className="absolute inset-0"
              style={{ background: c, transformOrigin: "50% 100%" }}
              variants={{ hidden: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 0.7, ease: EASE, delay: 0.1 } } }}
            />
            <div className="ed-display absolute bottom-0 left-0 p-[8%]" style={{ fontSize: "48cqw", lineHeight: 0.8, color: onColour(c) }}>
              <Rise delay={0.4}>{t.short}</Rise>
            </div>
            <div className="ed-mono ed-num absolute right-0 top-0 p-[6%] text-[10px]" style={{ color: onColour(c) }}>
              {pad2(idx + 1)}/{pad2(data.teams.length)}
            </div>
          </div>
          <div className="ed-mono st-mute text-[10px] lg:mt-2">
            Team {pad2(idx + 1)} of {pad2(data.teams.length)} — {data.tournament.name}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-9">
          <Rise block className="text-[11px] lg:text-[12px]">
            <Caption n="01" label="Team" />
          </Rise>
          <FitLines text={t.name} as="h1" max={240} delay={0.15} stagger={0.03} className="mt-3 lg:mt-4" />
          <DrawRule className="ed-rule mt-5" delay={0.5} />
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:gap-x-6">
            <div className="ed-sub text-[24px] lg:text-[34px]">
              <span className="ed-mono st-mute block text-[10px] lg:text-[11px]" style={{ letterSpacing: "0.07em" }}>
                02 — Owner
              </span>
              <Rise delay={0.55} block className="mt-1">
                {t.owner.name || <span className="st-mute">Owner TBA</span>}
              </Rise>
            </div>
            <dl className="border-t-[3px] text-[14px]" style={{ borderColor: INK }}>
              {[
                ["Mobile", t.owner.mobile],
                ["Email", t.owner.email],
                ["Top buy", t.topBuy ? `${t.topBuy.name} · ${helpers.formatPts(t.topBuy.amtSold ?? 0)} Pts` : ""],
                ["Squad", `${t.players.length} of ${t.maxPlayersPerTeam} signed`],
              ].filter((row) => Boolean(row[1])).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[64px_minmax(0,1fr)] items-baseline gap-3 border-b py-2" style={{ borderColor: "var(--ed-hair)" }}>
                  <dt className="ed-mono st-mute text-[10px]">{k}</dt>
                  <dd className={`ed-num min-w-0 text-right font-semibold ${k === "Email" ? "break-all" : "break-words"}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* The numbers */}
      <section className="mt-14 lg:mt-20">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          <BigStat n="03" label="Spent" value={helpers.formatPts(t.totalSpent)} unit="Pts" delay={0.6} />
          <BigStat n="04" label="Left" value={helpers.formatPts(t.remainingBudget)} unit="Pts" delay={0.65} />
          <BigStat n="05" label="Squad" value={`${t.players.length}/${t.maxPlayersPerTeam}`} delay={0.7} />
          <BigStat n="06" label="Slots open" value={pad2(open)} delay={0.75} />
        </div>
        <div className="mt-8">
          <div className="ed-mono st-mute mb-2 flex justify-between text-[10px] lg:text-[11px]">
            <span>One cell per slot</span>
            <span>{Math.round(squadFill(t) * 100)}% filled</span>
          </div>
          <Cells n={t.players.length} max={t.maxPlayersPerTeam} className="h-[20px] lg:h-[28px]" style={{ color: INK }} />
          <div className="st-bar mt-3 h-[6px]">
            <motion.i style={{ background: c }} variants={{ hidden: { scaleX: 0 }, show: { scaleX: purseUsed(t), transition: { duration: 1, ease: EASE, delay: 0.85 } } }} />
          </div>
          <div className="ed-mono st-mute mt-1.5 flex justify-between text-[10px] lg:text-[11px]">
            <span>Purse used</span>
            <span className="ed-num">
              {helpers.formatPts(t.totalSpent)} / {helpers.formatPts(t.totalSpent + t.remainingBudget)} Pts
            </span>
          </div>
        </div>
      </section>

      <section className="mt-16 lg:mt-24">
        <SectionHead n="07" label="Squad, by price" note={`${t.players.length} signed`} delay={0.6} className="mb-6" />
        {t.players.length ? (
          <CardGrid>
            {t.players.map((p: SitePlayer, i) => (
              <PlayerCard key={p._id} p={p} helpers={helpers} index={i + 4} />
            ))}
          </CardGrid>
        ) : (
          <Empty word="No signings" line="This squad is still empty. Players appear here as they are sold at the auction." />
        )}
      </section>
    </Page>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team, Register };
export default theme;
