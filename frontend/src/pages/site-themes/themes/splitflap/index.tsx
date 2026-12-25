import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlayerPhoto, useGoogleFonts } from "../../../auction-themes/kit";
import { FlapCtx, FlapLine, LabelLine, PictureFlap, fitName, wrap, type Seg, type Tone } from "../../../auction-themes/themes/splitflap/flap";
import "../../../auction-themes/themes/splitflap/splitflap.css";
import "./site.css";
import type { PageProps, SiteHelpers, SitePlayer, SiteTeam, SiteThemeModule, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, purseUsed, usePlayerFilters, useTeamSearch } from "../../kit";

/**
 * SPLIT-FLAP — the public pages as a vintage departures board.
 *
 * Tournaments are departures (time, date, destination, gate city, status:
 * BOARDING / SCHEDULED / DEPARTED); the live one is "now boarding". Players are
 * the passenger manifest, prices are fares, teams are gates. Short facts —
 * serials, fares, counts, titles — are real flap cells from the auction room's
 * engine, so they clatter into place on arrival and when a filter changes them;
 * longer text is engraved on the housing in the same condensed face. With
 * motion off every flap simply swaps and nothing blinks.
 */

const FONTS = ["Oswald:wght@400;500;600;700"];

const STATUS_LABEL: Record<TournamentStatus, string> = { live: "Auction live", upcoming: "Upcoming", completed: "Completed" };
const BOARD_STATUS: Record<TournamentStatus, { text: string; tone: Tone }> = {
  live: { text: "BOARDING", tone: "i" },
  upcoming: { text: "SCHEDULED", tone: "w" },
  completed: { text: "DEPARTED", tone: "d" },
};

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

/** Cut to whole words that fit in `cols` (a board never shrinks its letters). */
const fitWords = (text: string, cols: number) => {
  const t = (text || "").toUpperCase().replace(/\s+/g, " ").trim();
  if (t.length <= cols) return t;
  let out = "";
  for (const w of t.split(" ")) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > cols) break;
    out = next;
  }
  return out || t.slice(0, cols);
};

/** Board width of a flap line, in cell widths (mirrors the engine's spacing). */
const units = (segs: Seg[]) => {
  const n = segs.reduce((a, s) => a + s.cols, 0);
  return n + (n - 1) * 0.1 + (segs.length - 1) * 0.6;
};

const useNarrow = () => {
  const q = "(max-width: 720px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
};

const useClock = () => {
  const read = () => timeOf(new Date().toISOString());
  const [t, setT] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setT(read()), 10000);
    return () => clearInterval(id);
  }, []);
  return t;
};

/* ── Pieces ───────────────────────────────────────────────────────────── */

const Plate = ({ children, tone = "d", className }: { children: ReactNode; tone?: "y" | "r" | "d" | "w"; className?: string }) => (
  <span className={`sf-plate sf-plate-${tone}${className ? ` ${className}` : ""}`}>{children}</span>
);

const Lamp = ({ on, blink }: { on: boolean; blink?: boolean }) => <span className={`sf-lamp${blink ? " sfs-blink" : ""}`} data-on={on ? "1" : "0"} aria-hidden />;

interface TilesProps {
  segs: Seg[];
  /** Cell width as a multiple of the theme's tile size. */
  scale?: number;
  ar?: number;
  mount?: boolean;
  delay?: number;
  stagger?: number;
  steps?: number;
  stepMs?: number;
  row?: number;
  className?: string;
  style?: CSSProperties;
}

/** A run of flap cells at a fixed tile size (it shrinks only when its container is narrower). */
const Tiles = ({ segs, scale = 1, ar = 0.72, mount, delay = 0, stagger = 24, steps = 2, stepMs = 64, row = 0, className, style }: TilesProps) => (
  <div className={`sfs-tiles${className ? ` ${className}` : ""}`} style={{ width: `calc(var(--sfs-tile) * ${(units(segs) * scale).toFixed(3)})`, ...style }} aria-hidden>
    <FlapLine segs={segs} ar={ar} mount={mount} delay={delay} stagger={stagger} steps={steps} stepMs={stepMs} row={row} />
  </div>
);

const Stat = ({ label, text, cols, tone = "w", note, scale = 1, delay = 0 }: { label: string; text: string; cols?: number; tone?: Tone; note?: string; scale?: number; delay?: number }) => (
  <div className="sfs-stat">
    <span className="sf-lab">{label}</span>
    <Tiles segs={[{ text, cols: Math.max(cols ?? 0, text.length), tone, align: "right" }]} scale={scale} mount delay={delay} steps={2} />
    <span className="sr-only">
      {label}: {text}
    </span>
    {note && <span className="sfs-stat-note">{note}</span>}
  </div>
);

const TeamBadge = ({ team, helpers, size = 48 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const colour = helpers.teamColour(team);
  return (
    <span className="sfs-badge" style={{ width: size, height: size * 1.15, background: colour, fontSize: size * 0.42, color: "#fff" }} aria-hidden>
      <b style={{ textShadow: "0 1px 2px rgba(0,0,0,0.55)" }}>{team.short}</b>
      <i />
    </span>
  );
};

const Photo = ({ p, helpers, className = "", initials = "text-3xl" }: { p: SitePlayer; helpers: SiteHelpers; className?: string; initials?: string }) => (
  <div className={`sfs-window ${className}`}>
    <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} className="bg-[#1b1a19]" initialsClassName={`sf-initials ${initials} !opacity-80`} />
  </div>
);

const SectionHead = ({ children, plate }: { children: ReactNode; plate?: string }) => (
  <div className="sfs-h2">
    {plate && <Plate tone="y">{plate}</Plate>}
    <h2 className="sf-lab">{children}</h2>
    <span className="sfs-rule" />
  </div>
);

const PageTitle = ({ title, kicker, sub, narrow, back }: { title: string; kicker: string; sub: ReactNode; narrow: boolean; back?: { label: string; go: () => void } }) => (
  <div className="sfs-titleblock">
    {back && (
      <button type="button" className="sfs-back" onClick={back.go}>
        <span aria-hidden>←</span> {back.label}
      </button>
    )}
    <div className="sf-plates">
      <Plate tone="y">{kicker}</Plate>
    </div>
    <h1 className="sr-only">{title}</h1>
    <Tiles segs={[{ text: title, cols: title.length }]} scale={narrow ? 1.35 : 1.9} ar={0.74} mount stagger={42} steps={3} stepMs={62} />
    <p className="sfs-sub" style={{ margin: 0 }}>
      {sub}
    </p>
  </div>
);

/* ── Shell ────────────────────────────────────────────────────────────── */

const NAV = [
  ["tournaments", "Tournaments"],
  ["players", "Players"],
  ["teams", "Teams"],
] as const;

const Clock = () => {
  const t = useClock();
  return (
    <div className="sfs-clock">
      <small>
        LOCAL
        <br />
        TIME
      </small>
      <Tiles segs={[{ text: t, cols: 5 }]} scale={0.95} steps={2} />
      <span className="sr-only">Local time {t}</span>
    </div>
  );
};

const Shell = ({ props, active, children }: { props: PageProps; active: "tournaments" | "players" | "teams"; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { helpers, motionOn } = props;
  const env = useMemo(() => ({ motionOn, spin: 0 }), [motionOn]);
  return (
    <FlapCtx.Provider value={env}>
      <div className="th-splitflap sfs">
        <header className="sfs-header">
          <div className="sfs-wrap sfs-header-in">
            <button type="button" className="sfs-brand" onClick={helpers.go.tournaments} aria-label="CricBid, all tournaments">
              <Plate tone="y">CricBid</Plate>
              <small>Auction departures</small>
            </button>
            <nav className="sfs-nav" aria-label="Main">
              {NAV.map(([k, label]) => (
                <button key={k} type="button" className="sfs-navbtn" aria-current={active === k ? "page" : undefined} onClick={() => helpers.go[k]()}>
                  <Lamp on={active === k} />
                  {label}
                </button>
              ))}
            </nav>
            <Clock />
          </div>
        </header>
        <main className="sfs-wrap">{children}</main>
        <PlayerPanel {...props} />
      </div>
    </FlapCtx.Provider>
  );
};

/* ── Player card ──────────────────────────────────────────────────────── */

const PlayerCard = ({ p, helpers, i, motionOn }: { p: SitePlayer; helpers: SiteHelpers; i: number; motionOn: boolean }) => {
  const sold = p.state === "sold";
  const price = sold ? (p.amtSold ?? 0) : p.basePrice;
  const fare = helpers.formatPts(price);
  const d = Math.min(i, 24);
  return (
    <motion.button
      type="button"
      className="sfs-card"
      onClick={() => helpers.openPlayer(p)}
      initial={motionOn ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: d * 0.03, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="sfs-card-top">
        <Tiles segs={[{ text: pad(p.auctionSerialNumber, 3), cols: 3, tone: "y" }]} scale={0.78} mount delay={120 + d * 34} steps={2} />
        <Plate>Cat {p.playerCategory}</Plate>
      </div>
      <Photo p={p} helpers={helpers} />
      <div style={{ minWidth: 0 }}>
        <div className="sfs-card-name">{p.name}</div>
        <div className="sfs-card-meta">
          #{p.auctionSerialNumber} · {p.skill} · {p.city}
        </div>
      </div>
      <div className="sfs-card-foot">
        <div className="sfs-fare">
          <span className="sf-lab">{sold ? "Fare · Pts" : "Base · Pts"}</span>
          <Tiles segs={[{ text: fare, cols: Math.max(5, fare.length), align: "right", tone: sold ? "y" : "d" }]} scale={0.78} mount delay={200 + d * 34} steps={2} />
        </div>
        {sold ? (
          <div className="sfs-team">
            <span className="sfs-dot" style={{ background: helpers.teamColour(p.teamName) }} />
            <span>{p.teamName}</span>
          </div>
        ) : (
          <div className="sfs-team">
            <Plate tone={p.state === "unsold" ? "r" : "w"}>{STATE_LABEL[p.state]}</Plate>
          </div>
        )}
        <span className="sr-only">
          {sold ? `Sold to ${p.teamName} for ${fare} Pts` : `${STATE_LABEL[p.state]}, base price ${fare} Pts`}
        </span>
      </div>
    </motion.button>
  );
};

/* ── Player panel ─────────────────────────────────────────────────────── */

const PlayerPanel = ({ selectedPlayer: p, helpers, motionOn }: PageProps) => {
  const narrow = useNarrow();
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="overlay"
          className="sfs-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={() => helpers.openPlayer(null)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            className="sf-panel sfs-dialog"
            initial={motionOn ? { y: 40, opacity: 0 } : { opacity: 0 }}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.38, ease: [0.2, 0.8, 0.2, 1] } }}
            exit={{ y: motionOn ? 24 : 0, opacity: 0, transition: { duration: 0.2 } }}
            onClick={(e) => e.stopPropagation()}
          >
            <PanelBody p={p} helpers={helpers} narrow={narrow} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PanelBody = ({ p, helpers, narrow }: { p: SitePlayer; helpers: SiteHelpers; narrow: boolean }) => {
  const nameCols = narrow ? 12 : 18;
  const nameLines = wrap(p.name, nameCols, 3).filter(Boolean);
  const sold = p.state === "sold";
  const fare = helpers.formatPts(sold ? (p.amtSold ?? 0) : p.basePrice);
  const status: { text: string; tone: Tone } =
    p.state === "sold" ? { text: "SOLD", tone: "i" } : p.state === "unsold" ? { text: "UNSOLD", tone: "r" } : { text: "YET TO BID", tone: "y" };
  return (
    <>
      <button type="button" className="sfs-close" onClick={() => helpers.openPlayer(null)} autoFocus>
        Close <span aria-hidden>✕</span>
      </button>
      <div className="sfs-dialog-grid">
        <div className="sf-photo sfs-dialog-photo">
          <PictureFlap k={p._id}>
            <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} className="bg-[#1b1a19]" initialsClassName="sf-initials text-5xl !opacity-80" />
          </PictureFlap>
        </div>
        <div style={{ minWidth: 0, paddingRight: narrow ? 0 : 90 }}>
          <div className="sf-plates" style={{ paddingRight: narrow ? 76 : 0 }}>
            <Plate tone="y">Serial {pad(p.auctionSerialNumber, 3)}</Plate>
            <Plate>Cat {p.playerCategory}</Plate>
            {!narrow && <Plate tone="w">{p.skill}</Plate>}
          </div>
          <h2 className="sr-only">{p.name}</h2>
          <div className="sfs-dialog-name">
            {nameLines.map((line, i) => (
              <Tiles key={`${p._id}-${i}`} segs={[{ text: line, cols: nameCols }]} scale={narrow ? 0.72 : 1.15} ar={0.74} mount delay={120 + i * 140} stagger={26} steps={3} row={i} />
            ))}
          </div>
        </div>
        <div className="sfs-dialog-body">
          <dl className="sfs-info">
            {narrow && (
              <>
                <dt>Role</dt>
                <dd>{p.skill}</dd>
              </>
            )}
            <dt>Age</dt>
            <dd>{p.age} yrs</dd>
            <dt>City</dt>
            <dd>{p.city}</dd>
            <dt>Batting</dt>
            <dd>{p.battingStyle}</dd>
            <dt>Bowling</dt>
            <dd>{p.bowlingStyle}</dd>
            <dt>Form</dt>
            <dd>{p.form}</dd>
          </dl>
          <div className="sfs-outcome">
            <span className="sf-lab">Status · {sold ? "Fare" : "Base fare"} · Pts</span>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
              <Tiles segs={[{ text: status.text, cols: 10, tone: status.tone }]} scale={narrow ? 0.82 : 1} mount delay={260} stagger={30} steps={3} row={3} />
              <Tiles segs={[{ text: fare, cols: Math.max(5, fare.length), align: "right", tone: sold ? "y" : "d" }]} scale={narrow ? 0.82 : 1} mount delay={420} steps={2} row={3} />
            </div>
            <p>
              {sold ? (
                <>
                  <span className="sfs-dot" style={{ background: helpers.teamColour(p.teamName), display: "inline-block", marginRight: 8 }} />
                  Departed to <b>{p.teamName}</b> for <b>{fare} Pts</b>
                </>
              ) : p.state === "unsold" ? (
                <>
                  <b>Unsold</b> at base price <b>{fare} Pts</b> · returns to the pool
                </>
              ) : (
                <>
                  <b>Yet to bid</b> · base price <b>{fare} Pts</b>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

/* ── Tournaments ──────────────────────────────────────────────────────── */

const ORDER: Record<TournamentStatus, number> = { live: 0, upcoming: 1, completed: 2 };
const sortTournaments = (list: SiteTournament[]) =>
  [...list].sort((a, b) => {
    if (a.status !== b.status) return ORDER[a.status] - ORDER[b.status];
    const d = new Date(a.auctionDate).getTime() - new Date(b.auctionDate).getTime();
    return a.status === "completed" ? -d : d;
  });

const DESK_COLS = { time: 5, date: 11, name: 24, city: 10, teams: 2, status: 9 };

const Remarks = ({ t, helpers, narrow }: { t: SiteTournament; helpers: SiteHelpers; narrow: boolean }) => (
  <div className="sfs-remarks">
    {narrow && (
      <span>
        City <b>{t.city}</b>
      </span>
    )}
    {narrow && (
      <span>
        Teams <b>{t.noOfTeams}</b>
      </span>
    )}
    <span className="sfs-host">
      Host <b>{t.hostName}</b>
    </span>
    <span>
      Purse <b>{helpers.formatPts(t.totalBudget)} Pts</b>
    </span>
    <span>
      Squad <b>{t.minPlayersPerTeam}–{t.maxPlayersPerTeam}</b>
    </span>
    <span>
      Players <b>{t.soldCount} sold / {t.playerCount}</b>
    </span>
    <span className="sfs-cats" aria-label="Categories">
      {t.playerCategories.map((c) => (
        <Plate key={c}>{c}</Plate>
      ))}
    </span>
  </div>
);

const DepartureRow = ({ t, helpers, narrow, i, motionOn }: { t: SiteTournament; helpers: SiteHelpers; narrow: boolean; i: number; motionOn: boolean }) => {
  const st = BOARD_STATUS[t.status];
  const date = helpers.formatDate(t.auctionDate);
  const live = t.status === "live";
  const row = i + 2;
  const nameLines = narrow ? wrap(t.name, 20, 2).filter(Boolean) : [];
  return (
    <motion.button
      type="button"
      className="sfs-dep-row"
      data-live={live ? "1" : "0"}
      onClick={() => helpers.go.tournament(t._id)}
      initial={motionOn ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1 + i * 0.06 }}
    >
      <span className="sr-only">
        {t.name}. {STATUS_LABEL[t.status]}. Auction {date} at {timeOf(t.auctionDate)}, {t.city}, {t.noOfTeams} teams.
      </span>
      <span className="sfs-dep-main">
        <Lamp on={live} blink={live && motionOn} />
        <span className="sfs-dep-lines" aria-hidden>
          {narrow ? (
            <>
              <FlapLine
                segs={[
                  { text: date, cols: 11 },
                  { text: st.text, cols: 9, tone: st.tone },
                ]}
                ar={0.74}
                mount
                delay={200 + i * 120}
                stagger={18}
                row={row}
              />
              {nameLines.map((line, k) => (
                <div key={k} style={{ width: `${(units([{ cols: 20 }]) / units([{ cols: 11 }, { cols: 9 }])) * 100}%` }}>
                  <FlapLine segs={[{ text: line, cols: 20, tone: live ? "y" : "w" }]} ar={0.74} mount delay={320 + i * 120 + k * 80} stagger={18} row={row} />
                </div>
              ))}
            </>
          ) : (
            <FlapLine
              segs={[
                { text: timeOf(t.auctionDate), cols: DESK_COLS.time, tone: "y" },
                { text: date, cols: DESK_COLS.date },
                { text: fitWords(t.name, DESK_COLS.name), cols: DESK_COLS.name, tone: live ? "y" : "w" },
                { text: t.city, cols: DESK_COLS.city },
                { text: String(t.noOfTeams), cols: DESK_COLS.teams, align: "right" },
                { text: st.text, cols: DESK_COLS.status, tone: st.tone },
              ]}
              ar={0.74}
              mount
              delay={200 + i * 120}
              stagger={12}
              row={row}
            />
          )}
        </span>
        <span className="sfs-go" aria-hidden>
          →
        </span>
      </span>
      <Remarks t={t} helpers={helpers} narrow={narrow} />
    </motion.button>
  );
};

const FeaturePanel = ({ t, helpers, narrow, motionOn }: { t: SiteTournament; helpers: SiteHelpers; narrow: boolean; motionOn: boolean }) => {
  const cols = narrow ? 16 : 24;
  const lines = wrap(t.name, cols, 3).filter(Boolean);
  const live = t.status === "live";
  return (
    <motion.section
      className="sf-panel sfs-panel"
      aria-label={`${live ? "Now boarding" : "Next departure"}: ${t.name}`}
      initial={motionOn ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="sfs-feature">
        <div style={{ minWidth: 0 }}>
          <div className="sf-plates">
            <Lamp on blink={live && motionOn} />
            <Plate tone="y">{live ? "Now boarding" : "Next departure"}</Plate>
            <Plate tone="w">{STATUS_LABEL[t.status]}</Plate>
            <Plate>Gate · {t.city}</Plate>
          </div>
          <h2 className="sr-only">{t.name}</h2>
          <div className="sfs-feature-name">
            {lines.map((line, i) => (
              <Tiles key={i} segs={[{ text: line, cols }]} scale={narrow ? 0.82 : 1.45} ar={0.74} mount delay={160 + i * 160} stagger={28} steps={3} row={i} />
            ))}
          </div>
          <div className="sfs-statrow">
            <Stat label="Auction" text={helpers.formatDate(t.auctionDate)} note={`${timeOf(t.auctionDate)} IST`} scale={0.9} delay={300} />
            <Stat label="Teams" text={pad(t.noOfTeams)} scale={0.9} delay={360} />
            <Stat label="Purse / team" text={helpers.formatPts(t.totalBudget)} note="Pts" scale={0.9} delay={400} />
            <Stat label="Sold / reg" text={`${t.soldCount}/${t.playerCount}`} scale={0.9} delay={440} tone="y" />
            <Stat label="Spent" text={helpers.formatPts(t.totalSpent)} note="Pts" scale={0.9} delay={480} />
          </div>
        </div>
        <button type="button" className="sfs-cta" onClick={() => helpers.go.tournament(t._id)}>
          {live ? "Board now" : "Open tournament"} <span aria-hidden>→</span>
        </button>
      </div>
      <Remarks t={t} helpers={helpers} narrow={false} />
    </motion.section>
  );
};

const Tournaments = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const narrow = useNarrow();
  const list = useMemo(() => sortTournaments(data.tournaments), [data.tournaments]);
  const featured = list.find((t) => t.status === "live") ?? list.find((t) => t.status === "upcoming") ?? list[0];
  const counts = { live: 0, upcoming: 0, completed: 0 };
  list.forEach((t) => (counts[t.status] += 1));
  const labelSegs = [
    { label: "Time", cols: DESK_COLS.time },
    { label: "Date", cols: DESK_COLS.date },
    { label: "Tournament", cols: DESK_COLS.name },
    { label: "City", cols: DESK_COLS.city },
    { label: "Tm", cols: DESK_COLS.teams, align: "right" as const },
    { label: "Status", cols: DESK_COLS.status },
  ];
  return (
    <Shell props={props} active="tournaments">
      <PageTitle
        title="DEPARTURES"
        kicker="All tournaments"
        narrow={narrow}
        sub={
          <>
            <b>{list.length}</b> auctions on the board · <b>{counts.live}</b> boarding · <b>{counts.upcoming}</b> scheduled · <b>{counts.completed}</b> departed
          </>
        }
      />
      {featured && <FeaturePanel t={featured} helpers={helpers} narrow={narrow} motionOn={motionOn} />}

      <SectionHead plate="Board">Every tournament · tap a row to open</SectionHead>
      <section className="sf-panel sfs-board" aria-label="All tournaments">
        {!narrow && (
          <div className="sfs-dep-main" style={{ padding: "0 12px 8px" }} aria-hidden>
            <span className="sf-lamp" style={{ visibility: "hidden" }} />
            <span className="sfs-dep-lines">
              <LabelLine segs={labelSegs} />
            </span>
            <span className="sfs-go" style={{ visibility: "hidden" }}>
              →
            </span>
          </div>
        )}
        {list.map((t, i) => (
          <DepartureRow key={t._id} t={t} helpers={helpers} narrow={narrow} i={i} motionOn={motionOn} />
        ))}
      </section>
    </Shell>
  );
};

/* ── Tournament ───────────────────────────────────────────────────────── */

const Tournament = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const narrow = useNarrow();
  const t = data.tournament;
  const st = BOARD_STATUS[t.status];
  const cols = narrow ? 16 : 22;
  const lines = wrap(t.name, cols, 3).filter(Boolean);
  const topBuys = useMemo(() => data.players.filter((p) => p.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0)).slice(0, 5), [data.players]);
  const teams = useMemo(() => [...data.teams].sort((a, b) => b.remainingBudget - a.remainingBudget), [data.teams]);
  const perCat = useMemo(() => {
    const m: Record<string, number> = {};
    data.players.forEach((p) => (m[p.playerCategory] = (m[p.playerCategory] ?? 0) + 1));
    return m;
  }, [data.players]);
  const rise = (d: number) => ({
    initial: motionOn ? { opacity: 0, y: 14 } : false,
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay: d, ease: [0.2, 0.8, 0.2, 1] },
  });

  return (
    <Shell props={props} active="tournaments">
      <div className="sfs-titleblock" style={{ paddingBottom: 18 }}>
        <button type="button" className="sfs-back" onClick={helpers.go.tournaments}>
          <span aria-hidden>←</span> All departures
        </button>
      </div>

      <motion.section className="sf-panel sfs-panel" aria-label="Tournament" {...(rise(0) as object)}>
        <div className="sfs-hero">
          <div style={{ minWidth: 0 }}>
            <div className="sf-plates">
              <Lamp on={t.status === "live"} blink={t.status === "live" && motionOn} />
              <Plate tone="y">{t.status === "live" ? "Now boarding" : STATUS_LABEL[t.status]}</Plate>
              <Plate>Gate · {t.city}</Plate>
            </div>
            <h1 className="sr-only">{t.name}</h1>
            <div className="sfs-feature-name">
              {lines.map((line, i) => (
                <Tiles key={i} segs={[{ text: line, cols }]} scale={narrow ? 0.82 : 1.5} ar={0.74} mount delay={140 + i * 160} stagger={30} steps={3} row={i} />
              ))}
            </div>
            <div className="sfs-statrow">
              <Stat label="Teams" text={pad(t.noOfTeams)} delay={300} />
              <Stat label="Purse / team" text={helpers.formatPts(t.totalBudget)} note="Pts" delay={340} />
              <Stat label="Squad" text={`${t.minPlayersPerTeam}-${t.maxPlayersPerTeam}`} note="Players / team" delay={380} />
              <Stat label="Sold / reg" text={`${t.soldCount}/${t.playerCount}`} tone="y" delay={420} />
              <Stat label="Total spent" text={helpers.formatPts(t.totalSpent)} note="Pts" delay={460} />
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            <span className="sf-lab">Flight information</span>
            <dl className="sfs-info">
              <dt>Status</dt>
              <dd>
                <Tiles segs={[{ text: st.text, cols: 9, tone: st.tone }]} scale={0.8} mount delay={200} style={{ display: "inline-block", verticalAlign: "middle" }} />
                <span className="sr-only">{STATUS_LABEL[t.status]}</span>
              </dd>
              <dt>Auction</dt>
              <dd>
                {helpers.formatDate(t.auctionDate)} · {timeOf(t.auctionDate)} IST
              </dd>
              <dt>Venue</dt>
              <dd>{t.venue}</dd>
              <dt>City</dt>
              <dd>{t.city}</dd>
              <dt>Host</dt>
              <dd>{t.hostName}</dd>
            </dl>
            <div className="sfs-actions">
              <button type="button" className="sfs-cta" onClick={helpers.go.players}>
                Players <span aria-hidden>→</span>
              </button>
              <button type="button" className="sfs-cta sfs-ghost" onClick={helpers.go.teams}>
                Teams <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      <SectionHead plate="Fares">Categories and base prices</SectionHead>
      <motion.section className="sf-panel sfs-board" aria-label="Categories and base prices" {...(rise(0.1) as object)}>
        {!narrow && (
          <div style={{ padding: "0 10px 8px", maxWidth: 560 }} aria-hidden>
            <LabelLine
              segs={[
                { label: "Class", cols: 6 },
                { label: "Base · Pts", cols: 6, align: "right" },
                { label: "Pax", cols: 3, align: "right" },
              ]}
            />
          </div>
        )}
        <div className="sfs-fares">
          {t.playerCategories.map((c, i) => (
            <div key={c} style={{ padding: "4px 10px", maxWidth: 560 }}>
              <FlapLine
                segs={[
                  { text: c, cols: 6, tone: "y" },
                  { text: helpers.formatPts(t.categoryBasePrices[c] ?? 0), cols: 6, align: "right" },
                  { text: String(perCat[c] ?? 0), cols: 3, align: "right", tone: "d" },
                ]}
                ar={0.74}
                mount
                delay={300 + i * 110}
                row={4 + i}
              />
              <span className="sr-only">
                {c}: base price {helpers.formatPts(t.categoryBasePrices[c] ?? 0)} Pts, {perCat[c] ?? 0} players
              </span>
            </div>
          ))}
        </div>
      </motion.section>

      <div className="sfs-two">
        <div style={{ minWidth: 0 }}>
          <SectionHead plate="Top fares">Biggest buys so far</SectionHead>
          <motion.section className="sf-panel sfs-board" aria-label="Top buys" {...(rise(0.15) as object)}>
            {topBuys.length ? (
              topBuys.map((p, i) => {
                const fare = helpers.formatPts(p.amtSold ?? 0);
                return (
                  <button key={p._id} type="button" className="sfs-listrow" onClick={() => helpers.openPlayer(p)}>
                    <span className="sfs-rank">{pad(i + 1)}</span>
                    <span className="sfs-thumb">
                      <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} className="bg-[#1b1a19]" initialsClassName="sf-initials text-sm !opacity-80" />
                    </span>
                    <span className="sfs-flex">
                      <span className="sfs-card-name" style={{ fontSize: 16, WebkitLineClamp: 1 }}>
                        {p.name}
                      </span>
                      <span className="sfs-team" style={{ marginTop: 2 }}>
                        <span className="sfs-dot" style={{ background: helpers.teamColour(p.teamName) }} />
                        <span>{p.teamName}</span>
                      </span>
                    </span>
                    <Tiles segs={[{ text: fare, cols: Math.max(5, fare.length), align: "right", tone: "y" }]} scale={0.8} mount delay={400 + i * 90} />
                    <span className="sr-only">{fare} Pts</span>
                  </button>
                );
              })
            ) : (
              <div className="sfs-empty">
                <Tiles segs={[{ text: "NO FARES YET", cols: 12, tone: "d" }]} scale={0.8} />
                <p>The auction hasn't sold anyone yet</p>
              </div>
            )}
          </motion.section>
        </div>
        <div style={{ minWidth: 0 }}>
          <SectionHead plate="Gates">Teams by purse left</SectionHead>
          <motion.section className="sf-panel sfs-board" aria-label="Teams" {...(rise(0.2) as object)}>
            {teams.map((tm, i) => {
              const left = helpers.formatPts(tm.remainingBudget);
              return (
                <button key={tm._id} type="button" className="sfs-listrow" onClick={() => helpers.go.team(tm._id)}>
                  <TeamBadge team={tm} helpers={helpers} size={34} />
                  <span className="sfs-flex">
                    <span className="sfs-card-name" style={{ fontSize: 16, WebkitLineClamp: 1 }}>
                      {tm.name}
                    </span>
                    <span className="sfs-card-meta" style={{ marginTop: 1 }}>
                      {tm.players.length}/{tm.maxPlayersPerTeam} players · {tm.owner.name}
                    </span>
                  </span>
                  <Tiles segs={[{ text: left, cols: Math.max(6, left.length), align: "right" }]} scale={0.8} mount delay={400 + i * 70} />
                  <span className="sr-only">{left} Pts left</span>
                </button>
              );
            })}
          </motion.section>
        </div>
      </div>
    </Shell>
  );
};

/* ── Players ──────────────────────────────────────────────────────────── */

const STATES = ["all", "sold", "unsold", "remaining"] as const;

const Players = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const narrow = useNarrow();
  const f = usePlayerFilters(data.players);
  const clear = () => {
    f.setQuery("");
    f.setCategory("all");
    f.setState("all");
  };
  return (
    <Shell props={props} active="players">
      <PageTitle
        title="PLAYERS"
        kicker="Passenger manifest"
        narrow={narrow}
        sub={
          <>
            <b>{data.players.length}</b> registered · {data.tournament.name}
          </>
        }
      />
      <section className="sf-panel sfs-controls" aria-label="Search and filters">
        <div className="sfs-search">
          <label htmlFor="sfs-player-search">Search</label>
          <input
            id="sfs-player-search"
            type="search"
            value={f.query}
            onChange={(e) => f.setQuery(e.target.value)}
            placeholder={narrow ? "Name, city, team, serial" : "Name, skill, city, team or serial no."}
            autoComplete="off"
          />
        </div>
        <div className="sfs-filterrow">
          <span className="sf-lab">Class</span>
          <div className="sfs-seg" role="group" aria-label="Category">
            {["all", ...data.tournament.playerCategories].map((c) => (
              <button key={c} type="button" className="sfs-segbtn" aria-pressed={f.category === c} onClick={() => f.setCategory(c)}>
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>
        <div className="sfs-filterrow">
          <span className="sf-lab">Status</span>
          <div className="sfs-seg" role="group" aria-label="Auction state">
            {STATES.map((s) => (
              <button key={s} type="button" className="sfs-segbtn" aria-pressed={f.state === s} onClick={() => f.setState(s)}>
                {s === "all" ? "All" : STATE_LABEL[s]}
                <Tiles className="sfs-count" segs={[{ text: pad(f.counts[s]), cols: 2, tone: s === "sold" ? "y" : s === "unsold" ? "r" : "w" }]} scale={0.62} steps={2} />
                <span className="sr-only">({f.counts[s]})</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <SectionHead plate={pad(f.filtered.length)}>{f.filtered.length === 1 ? "passenger" : "passengers"} on this board</SectionHead>
      {f.filtered.length ? (
        <div className="sfs-grid">
          {f.filtered.map((p, i) => (
            <PlayerCard key={p._id} p={p} helpers={helpers} i={i} motionOn={motionOn} />
          ))}
        </div>
      ) : (
        <section className="sf-panel sfs-empty">
          <Tiles segs={[{ text: "NO PASSENGERS", cols: 13, tone: "d" }]} scale={narrow ? 0.9 : 1.2} mount stagger={30} steps={3} />
          <p>No players match this search and these filters</p>
          <button type="button" className="sfs-cta sfs-ghost" onClick={clear}>
            Clear filters
          </button>
        </section>
      )}
    </Shell>
  );
};

/* ── Teams ────────────────────────────────────────────────────────────── */

const SquadMeter = ({ team, helpers }: { team: SiteTeam; helpers: SiteHelpers }) => {
  const colour = helpers.teamColour(team);
  const n = team.players.length;
  return (
    <div>
      <div className="sfs-squadmeter" aria-hidden>
        {Array.from({ length: team.maxPlayersPerTeam }, (_, k) => (
          <i key={k} style={k < n ? { background: colour, boxShadow: `0 0 6px ${colour}66` } : undefined} />
        ))}
      </div>
      <div className="sfs-meterlab">
        <span>
          Squad {n} / {team.maxPlayersPerTeam}
        </span>
        <span>Purse used {Math.round(purseUsed(team) * 100)}%</span>
      </div>
    </div>
  );
};

const Teams = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const narrow = useNarrow();
  const s = useTeamSearch(data.teams);
  const gateNo = (t: SiteTeam) => pad(data.teams.findIndex((x) => x._id === t._id) + 1);
  return (
    <Shell props={props} active="teams">
      <PageTitle
        title="TEAMS"
        kicker="Gates"
        narrow={narrow}
        sub={
          <>
            <b>{data.teams.length}</b> gates open · {data.tournament.name}
          </>
        }
      />
      <section className="sf-panel sfs-controls" aria-label="Search teams">
        <div className="sfs-search">
          <label htmlFor="sfs-team-search">Search</label>
          <input id="sfs-team-search" type="search" value={s.query} onChange={(e) => s.setQuery(e.target.value)} placeholder="Team, owner or player" autoComplete="off" />
        </div>
      </section>
      <SectionHead plate={pad(s.filtered.length)}>{s.filtered.length === 1 ? "team" : "teams"} · tap a gate to see the squad</SectionHead>
      {s.filtered.length ? (
        <div className="sfs-teamgrid">
          {s.filtered.map((t, i) => {
            const left = helpers.formatPts(t.remainingBudget);
            const spent = helpers.formatPts(t.totalSpent);
            return (
              <motion.button
                key={t._id}
                type="button"
                className="sf-panel sfs-gate"
                onClick={() => helpers.go.team(t._id)}
                initial={motionOn ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <span className="sfs-gate-head">
                  <TeamBadge team={t} helpers={helpers} size={narrow ? 44 : 52} />
                  <span className="sfs-gate-name">
                    <Plate>Gate {gateNo(t)}</Plate>
                    <h3 style={{ marginTop: 6 }}>{t.name}</h3>
                    <p>Owner · {t.owner.name}</p>
                  </span>
                  <span className="sfs-go" aria-hidden>
                    →
                  </span>
                </span>
                <span className="sfs-gate-stats">
                  <Stat label="Purse left" text={left} cols={6} tone="y" scale={0.82} delay={200 + i * 80} />
                  <Stat label="Spent" text={spent} cols={6} scale={0.82} delay={260 + i * 80} />
                  <Stat label="Squad" text={`${pad(t.players.length)}/${t.maxPlayersPerTeam}`} scale={0.82} delay={320 + i * 80} />
                </span>
                <SquadMeter team={t} helpers={helpers} />
                <span className="sfs-topbuy">
                  Top buy
                  {t.topBuy ? (
                    <>
                      <b>{t.topBuy.name}</b>
                      <span style={{ whiteSpace: "nowrap", color: "var(--sf-yellow)" }}>{helpers.formatPts(t.topBuy.amtSold ?? 0)} Pts</span>
                    </>
                  ) : (
                    <b>None yet</b>
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <section className="sf-panel sfs-empty">
          <Tiles segs={[{ text: "GATE CLOSED", cols: 11, tone: "d" }]} scale={narrow ? 0.9 : 1.2} mount stagger={30} steps={3} />
          <p>No team, owner or player matches “{s.query}”</p>
          <button type="button" className="sfs-cta sfs-ghost" onClick={() => s.setQuery("")}>
            Clear search
          </button>
        </section>
      )}
    </Shell>
  );
};

/* ── Team ─────────────────────────────────────────────────────────────── */

const Team = (props: PageProps) => {
  const { data, helpers, motionOn } = props;
  const narrow = useNarrow();
  const t = data.team;
  const gate = pad(Math.max(0, data.teams.findIndex((x) => x._id === t._id)) + 1);
  const open = Math.max(0, t.maxPlayersPerTeam - t.players.length);
  const cols = 16;
  return (
    <Shell props={props} active="teams">
      <div className="sfs-titleblock" style={{ paddingBottom: 18 }}>
        <button type="button" className="sfs-back" onClick={helpers.go.teams}>
          <span aria-hidden>←</span> All gates
        </button>
      </div>
      <motion.section
        className="sf-panel sfs-panel"
        aria-label="Team"
        initial={motionOn ? { opacity: 0, y: 14 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="sfs-teamhero">
          <TeamBadge team={t} helpers={helpers} size={narrow ? 64 : 104} />
          <div style={{ minWidth: 0 }}>
            <div className="sf-plates">
              <Plate tone="y">Gate {gate}</Plate>
              <Plate>{data.tournament.name}</Plate>
            </div>
            <h1 className="sr-only">{t.name}</h1>
            <div style={{ margin: "14px 0 0" }}>
              <Tiles segs={[{ text: fitName(t.name, cols), cols }]} scale={narrow ? 0.95 : 1.7} ar={0.74} mount delay={120} stagger={32} steps={3} />
            </div>
            <div className="sfs-owner">
              <span className="sf-plate sf-plate-w">
                <em>Owner</em>
                {t.owner.name}
              </span>
              <span className="sf-plate sf-plate-w">
                <em>Mobile</em>
                {t.owner.mobile}
              </span>
              <span className="sf-plate sf-plate-w">
                <em>Email</em>
                {t.owner.email}
              </span>
            </div>
          </div>
        </div>
        <div className="sfs-statrow" style={{ marginTop: 24 }}>
          <Stat label="Spent" text={helpers.formatPts(t.totalSpent)} cols={6} note="Pts" delay={260} />
          <Stat label="Purse left" text={helpers.formatPts(t.remainingBudget)} cols={6} note="Pts" tone="y" delay={300} />
          <Stat label="Squad" text={`${pad(t.players.length)}/${t.maxPlayersPerTeam}`} delay={340} />
          <Stat label="Slots open" text={pad(open)} tone={open === 0 ? "r" : "w"} delay={380} />
        </div>
        <div style={{ marginTop: 20 }}>
          <SquadMeter team={t} helpers={helpers} />
        </div>
      </motion.section>

      <SectionHead plate="Manifest">Squad · highest fare first</SectionHead>
      {t.players.length ? (
        <div className="sfs-grid">
          {t.players.map((p, i) => (
            <PlayerCard key={p._id} p={p} helpers={helpers} i={i} motionOn={motionOn} />
          ))}
        </div>
      ) : (
        <section className="sf-panel sfs-empty">
          <Tiles segs={[{ text: "NO PASSENGERS YET", cols: 17, tone: "d" }]} scale={narrow ? 0.8 : 1.1} mount stagger={28} steps={3} />
          <p>This team hasn't bought anyone yet · {t.maxPlayersPerTeam} seats open</p>
        </section>
      )}
    </Shell>
  );
};

const theme: SiteThemeModule = { Tournaments, Tournament, Players, Teams, Team };
export default theme;
