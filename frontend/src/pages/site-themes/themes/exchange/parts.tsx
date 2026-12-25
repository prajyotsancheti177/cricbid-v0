import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { PlayerPhoto, rgb, useGoogleFonts } from "../../../auction-themes/kit";
import type { PageProps, SiteData, SiteHelpers, SitePlayer, SiteTeam, SiteTournament, TournamentStatus } from "../../contract";
import { STATE_LABEL, joinParts } from "../../kit";
import "./exchange-site.css";

/**
 * EXCHANGE site pieces. The tournament is a market, every player a security
 * with a ticker symbol, every team a portfolio. Prices are drawn as charts,
 * a ticker tape runs under the header, and every surface is a terminal panel
 * with a numbered function header, like the Exchange auction room.
 */

export const FONTS = ["JetBrains+Mono:wght@400;500;600;700;800", "IBM+Plex+Sans:wght@400;500;600;700", "IBM+Plex+Sans+Condensed:wght@600;700"];
export const GREEN = "#22c55e";
export const RED = "#f05252";
export const AMBER = "#f5a524";
export const GREY = "#7d8a93";
export const EASE = [0.2, 0.8, 0.2, 1] as const;

/* ── Symbols and colour helpers ──────────────────────────────────────── */

const letters = (s: string) =>
  (s || "")
    .toUpperCase()
    .replace(/[^A-Z\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);

/** "Aarav Kulkarni" → "AKUL" (same rule as the auction room). */
export const tickerOf = (name: string) => {
  const w = letters(name);
  if (!w.length) return "LOT";
  if (w.length === 1) return w[0].slice(0, 4);
  return (w[0][0] + w[1].slice(0, 3)).slice(0, 4);
};

/** "Maharashtra Premier League 2026" → "MPL26". */
export const tSym = (name: string) => {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
  const yr = name.match(/\b(?:19|20)(\d{2})\b/);
  return words.map((w) => w[0].toUpperCase()).join("").slice(0, 4) + (yr ? yr[1] : "");
};

export const lum = (hex: string) => {
  const [r, g, b] = rgb(hex)
    .split(",")
    .map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const mixWhite = (hex: string, t: number) => {
  const [r, g, b] = rgb(hex).split(",").map(Number);
  const m = (c: number) => Math.round(c + (255 - c) * t);
  return `#${[m(r), m(g), m(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
};
/** Team colours on near-black: lift dark ones so text and strokes stay legible. */
export const readable = (hex: string) => {
  const l = lum(hex);
  if (l < 0.08) return mixWhite(hex, 0.5);
  if (l < 0.18) return mixWhite(hex, 0.3);
  return hex;
};
export const teamCol = (helpers: SiteHelpers, t: { name: string } | string | null | undefined) => readable(helpers.teamColour(t));

export const pct = (price: number, base: number) => {
  if (!base || price <= 0) return null;
  const v = ((price - base) / base) * 100;
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
};

export const STATUS: Record<TournamentStatus, { code: string; label: string; colour: string }> = {
  live: { code: "LIVE", label: "Auction live", colour: GREEN },
  upcoming: { code: "UPCOMING", label: "Pre-open", colour: AMBER },
  completed: { code: "COMPLETED", label: "Closed", colour: "#aab6be" },
};

/* ── Deterministic series ────────────────────────────────────────────── */

const rng = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
};

/** Cumulative turnover in sale order (by auction serial), from the real roster. */
export const turnoverSeries = (players: SitePlayer[]) => {
  const sold = players.filter((p) => p.state === "sold").sort((a, b) => a.auctionSerialNumber - b.auctionSerialNumber);
  let s = 0;
  return [0, ...sold.map((p) => (s += p.amtSold ?? 0))];
};

/** A made-up but steady curve ending at `end`, for listings without a roster. */
export const curveSeries = (seed: string, end: number, n = 26) => {
  const r = rng(seed);
  const raw: number[] = [0];
  for (let i = 1; i < n; i++) raw.push(raw[i - 1] + 0.25 + r() * (i / n < 0.7 ? 1.2 : 0.6));
  const top = raw[n - 1] || 1;
  return raw.map((v) => (v / top) * end);
};

export const tournamentSeries = (t: SiteTournament, data: SiteData) => {
  if (t._id === data.tournament._id && t.status !== "upcoming") return turnoverSeries(data.players);
  if (t.status === "upcoming") return curveSeries(`${t._id}r`, t.playerCount, 22);
  return curveSeries(t._id, t.totalSpent || 1, 26);
};

/** The bid ladder of a sold lot, base → fill, in plausible ticks. */
export const ladder = (p: SitePlayer) => {
  if (p.state !== "sold" || !p.amtSold) return [p.basePrice, p.basePrice];
  const base = p.basePrice;
  const price = p.amtSold;
  const r = rng(p._id);
  const tick = Math.max(50, Math.round(base * 0.2 / 50) * 50);
  const steps = Math.max(1, Math.min(9, Math.round((price - base) / tick)));
  const out = [base];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const v = base + (price - base) * (t + (r() - 0.5) * 0.12);
    out.push(Math.max(out[i - 1], Math.round(v / 50) * 50));
  }
  out.push(price);
  return out;
};

/* ── Chart ───────────────────────────────────────────────────────────── */

const niceStep = (x: number) => {
  if (!isFinite(x) || x <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const f = x / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
};

/**
 * A price chart in percentage space: the SVG stretches to its box with
 * non-scaling strokes, while dots, gridline labels and the price tag are
 * HTML, so nothing distorts at any size.
 */
export const Chart = ({
  values,
  colour,
  step = false,
  area = true,
  motionOn,
  axis,
  dashed = false,
  endDot = true,
  tag,
  baseline,
  className = "",
  style,
  delay = 0,
}: {
  values: number[];
  colour: string;
  step?: boolean;
  area?: boolean;
  motionOn: boolean;
  /** Format for right-hand axis labels; omitted = no axis. */
  axis?: (n: number) => string;
  dashed?: boolean;
  endDot?: boolean;
  tag?: string;
  baseline?: number;
  className?: string;
  style?: CSSProperties;
  delay?: number;
}) => {
  const vals = values.length ? values : [0];
  const n = vals.length;
  const vmax = Math.max(...vals, baseline ?? -Infinity);
  const vmin = Math.min(...vals, baseline ?? Infinity);
  let lo: number;
  let hi: number;
  if (axis) {
    const st = niceStep(Math.max(1, (vmax * 1.1 - Math.max(0, vmin * 0.9)) / 4));
    lo = Math.floor(Math.max(0, vmin - (vmax - vmin) * 0.12) / st) * st;
    hi = Math.ceil((vmax * 1.08 || 1) / st) * st;
    if (hi <= lo) hi = lo + st * 4;
  } else {
    const span = vmax - vmin || Math.max(1, vmax * 0.4);
    lo = vmin - span * 0.12;
    hi = vmax + span * 0.22;
  }
  const PT = 8;
  const PB = 6;
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo || 1)) * (100 - PT - PB);
  const pts = n === 1 ? [vals[0], vals[0]] : vals;
  const m = pts.length;
  const X = (i: number) => (i / (m - 1)) * 100;
  let d = `M0 ${y(pts[0]).toFixed(2)}`;
  for (let i = 1; i < m; i++) d += step ? ` H${X(i).toFixed(2)} V${y(pts[i]).toFixed(2)}` : ` L${X(i).toFixed(2)} ${y(pts[i]).toFixed(2)}`;
  const areaD = `${d} V100 H0 Z`;
  const gid = useRef(`sxg${Math.random().toString(36).slice(2, 8)}`).current;
  const grid: number[] = [];
  if (axis) {
    const st = niceStep((hi - lo) / 4);
    for (let v = lo; v <= hi + 0.001; v += st) grid.push(v);
  }
  const last = pts[m - 1];
  const inner: CSSProperties = { position: "absolute", left: 0, top: 0, bottom: 0, right: axis || tag ? 58 : 0 };
  return (
    <div className={`chart ${className}`} style={style} aria-hidden="true">
      {grid.map((v) => (
        <div key={v} style={{ position: "absolute", left: 0, right: 0, top: `${y(v)}%` }}>
          <span className="gridl" style={{ right: 58 }} />
          <span className="axis">{axis!(v)}</span>
        </div>
      ))}
      <div style={inner}>
        <div className={motionOn ? "wipe" : ""} style={{ position: "absolute", inset: 0, animationDelay: `${delay}s` }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colour} stopOpacity={0.34} />
              <stop offset="75%" stopColor={colour} stopOpacity={0.04} />
              <stop offset="100%" stopColor={colour} stopOpacity={0} />
            </linearGradient>
          </defs>
          {baseline !== undefined && (
            <line x1="0" x2="100" y1={y(baseline)} y2={y(baseline)} stroke="rgba(255,255,255,0.25)" strokeDasharray="2 4" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          )}
          {area && <path d={areaD} fill={`url(#${gid})`} />}
          <path
            d={d}
            fill="none"
            stroke={colour}
            strokeWidth={2}
            strokeLinejoin="miter"
            vectorEffect="non-scaling-stroke"
            strokeDasharray={dashed ? "3 3" : undefined}
          />
        </svg>
        </div>
        {endDot && (
          <span className="end" style={{ left: "100%", top: `${y(last)}%`, background: colour, color: colour }} />
        )}
      </div>
      {tag && (
        <span className="ptag" style={{ top: `${y(last)}%`, background: colour, color: lum(colour) > 0.35 ? "#03140a" : "#fff" }}>
          {tag}
        </span>
      )}
    </div>
  );
};

/* ── Motion presets ──────────────────────────────────────────────────── */

export const listV: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } } };
export const itemV: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};
export const enter = (motionOn: boolean) => ({ variants: listV, initial: motionOn ? "hidden" : false, animate: "show" }) as const;

/* ── Small UI ────────────────────────────────────────────────────────── */

export const StatusPill = ({ status }: { status: TournamentStatus }) => (
  <span className={`st ${status}`}>
    {status === "live" ? <span className="dot" /> : <span className="sq" />}
    {STATUS[status].code}
    <span style={{ opacity: 0.7, fontWeight: 600 }}>&middot; {STATUS[status].label}</span>
  </span>
);

export const Badge = ({ team, helpers, size = 44 }: { team: SiteTeam; helpers: SiteHelpers; size?: number }) => {
  const c = helpers.teamColour(team);
  return (
    <span className="badge" style={{ width: size, height: size, background: c, color: lum(c) > 0.4 ? "#05080a" : "#ffffff", fontSize: Math.round(size * 0.34) }} aria-hidden="true">
      {team.short}
    </span>
  );
};

export const PH = ({ n, children, right }: { n?: string | number; children: ReactNode; right?: ReactNode }) => (
  <div className="ph">
    {n !== undefined && <b>{n})</b>}
    <span className="t">{children}</span>
    {right !== undefined && <span className="r">{right}</span>}
  </div>
);

export const Kpi = ({ k, v, unit, note }: { k: string; v: ReactNode; unit?: string; note?: ReactNode }) => (
  <div className="kpi">
    <span className="k">{k}</span>
    <span className="v">
      {v}
      {unit && <small>{unit}</small>}
    </span>
    {note && <span className="n">{note}</span>}
  </div>
);

export const Empty = ({ title, sub }: { title: string; sub: string }) => (
  <div className="empty">
    <span className="flat" />
    <span className="t">{title}</span>
    <span className="s">{sub}</span>
  </div>
);

export const Photo = ({ p, helpers, className, initials = "text-[clamp(28px,6vw,52px)]" }: { p: SitePlayer; helpers: SiteHelpers; className: string; initials?: string }) => (
  <div className={className}>
    <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName={`initials ${initials}`} />
  </div>
);

/* ── Player quote card ───────────────────────────────────────────────── */

/** Only the first cards stagger in; the rest of a long registry appears at once. */
const STAGGER_CAP = 24;

export const PlayerCard = ({ p, helpers, motionOn, index = 0 }: { p: SitePlayer; helpers: SiteHelpers; motionOn: boolean; index?: number }) => {
  const sold = p.state === "sold";
  const colour = sold ? teamCol(helpers, p.teamName) : p.state === "unsold" ? RED : GREY;
  const ch = sold ? pct(p.amtSold ?? 0, p.basePrice) : null;
  return (
    <motion.button
      type="button"
      variants={index < STAGGER_CAP ? itemV : undefined}
      className={`pc st-${p.state}`}
      onClick={() => helpers.openPlayer(p)}
      aria-label={`${p.name}, ${sold ? `sold to ${p.teamName} for ${helpers.formatPts(p.amtSold ?? 0)} Pts` : `${STATE_LABEL[p.state]}, base ${helpers.formatPts(p.basePrice)} Pts`}`}
    >
      <div className="pc-photo scan brk">
        <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="initials text-[clamp(30px,6vw,46px)]" />
        <div className="pc-ov top">
          <span className={`tk ${sold ? "" : p.state === "unsold" ? "gry" : "amb"}`}>{tickerOf(p.name)}</span>
          <span className="ser">#{String(p.auctionSerialNumber).padStart(2, "0")}</span>
        </div>
        {(p.playerCategory || p.skill) && (
          <div className="pc-ov bot">
            {p.playerCategory && (
              <span className="mini">
                CAT <b>{p.playerCategory}</b>
              </span>
            )}
            {p.skill && <span className="mini">{p.skill}</span>}
          </div>
        )}
      </div>
      <div className="pc-body">
        <div className="pc-name" title={p.name}>
          {p.name}
        </div>
        <div className="pc-spk">
          <Chart values={ladder(p)} colour={colour} step motionOn={motionOn} dashed={!sold} area={sold} endDot={sold} />
        </div>
        {sold ? (
          <>
            <div className="pc-team" style={{ color: colour }}>
              <span className="chip" style={{ background: colour }} />
              <span>{p.teamName}</span>
            </div>
            <div className="pc-px">
              <span className="v">
                {helpers.formatPts(p.amtSold ?? 0)}
                <small>PTS</small>
              </span>
              {ch && <span className="c up">&#9650; {ch}</span>}
            </div>
          </>
        ) : (
          <>
            <div className={`pc-team ${p.state === "unsold" ? "dn" : "amb"}`}>
              <span className="chip" style={{ background: p.state === "unsold" ? RED : AMBER }} />
              <span>{p.state === "unsold" ? "Unsold · no fill" : "Yet to bid · pre-open"}</span>
            </div>
            <div className="pc-px">
              <span className="v">
                {helpers.formatPts(p.basePrice)}
                <small>PTS</small>
              </span>
              <span className="c dim">BASE</span>
            </div>
          </>
        )}
      </div>
    </motion.button>
  );
};

/* ── Shell: header, nav, ticker tape ─────────────────────────────────── */

type NavKey = "tournaments" | "players" | "teams";

const TapeItems = ({ data, helpers }: { data: SiteData; helpers: SiteHelpers }) => {
  const fills = data.players
    .filter((p) => p.state === "sold")
    .sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0))
    .slice(0, 12);
  const waiting = data.players.filter((p) => p.state !== "sold").slice(0, 6);
  return (
    <>
      {data.tournaments.map((t) => (
        <span key={t._id} className="tape-item">
          <span className="s">{tSym(t.name)}</span>
          <span style={{ color: STATUS[t.status].colour, fontWeight: 700 }}>{STATUS[t.status].code}</span>
          {t.status === "upcoming" ? (
            <>
              REG <b>{t.playerCount}</b>
            </>
          ) : (
            <>
              <b>{helpers.formatPts(t.totalSpent)}</b> PTS
            </>
          )}
        </span>
      ))}
      {fills.map((p) => (
        <span key={p._id} className="tape-item">
          <span className="s">{tickerOf(p.name)}</span>
          <b>{helpers.formatPts(p.amtSold ?? 0)}</b>
          <span className="up">&#9650; {pct(p.amtSold ?? 0, p.basePrice)}</span>
          <span style={{ color: teamCol(helpers, p.teamName) }}>{data.teams.find((t) => t._id === p.teamId)?.short}</span>
        </span>
      ))}
      {waiting.map((p) => (
        <span key={p._id} className="tape-item">
          <span className="s">{tickerOf(p.name)}</span>
          {p.state === "unsold" ? <span className="dn">&#9660; NO FILL</span> : <span className="amb">OPEN</span>}
          <b>{helpers.formatPts(p.basePrice)}</b>
        </span>
      ))}
    </>
  );
};

export const Shell = ({ props, active, children }: { props: PageProps; active?: NavKey; children: ReactNode }) => {
  useGoogleFonts(FONTS);
  const { data, helpers, motionOn } = props;
  const t = data.tournament;
  const nav: [NavKey, string, string, () => void][] = [
    ["tournaments", "F1", "Tournaments", helpers.go.tournaments],
    ["players", "F2", "Players", helpers.go.players],
    ["teams", "F3", "Teams", helpers.go.teams],
  ];
  return (
    <div className={`sx-ex ${motionOn ? "" : "sx-still"}`}>
      <header className="hd">
        <div className="hd-row">
          <button type="button" className="logo" onClick={() => helpers.go.tournaments()} aria-label="CricBid Exchange, all tournaments">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span className="bars" aria-hidden="true">
                <i style={{ height: "45%" }} />
                <i style={{ height: "75%" }} />
                <i style={{ height: "60%" }} />
                <i style={{ height: "100%" }} />
              </span>
              CB&nbsp;EXCH
            </span>
            <span className="mkt">
              {tSym(t.name)} &middot; {STATUS[t.status].code}
            </span>
          </button>
          <nav className="nav" aria-label="Site">
            {nav.map(([k, fk, label, go]) => (
              <button key={k} type="button" onClick={() => go()} aria-current={active === k ? "page" : undefined}>
                <span className="fk">{fk}</span>
                {label}
              </button>
            ))}
          </nav>
          <div className="hd-info">
            <span>
              <b>{tSym(t.name)}</b> &lt;INDEX&gt;
            </span>
            <span style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</span>
            <span className="live" style={{ color: STATUS[t.status].colour }}>
              <span className="dot" />
              {t.status === "live" ? "MARKET OPEN" : STATUS[t.status].code}
            </span>
          </div>
        </div>
        <div className="tape" aria-hidden="true">
          <div className="tape-track">
            <TapeItems data={data} helpers={helpers} />
            <TapeItems data={data} helpers={helpers} />
          </div>
          <div className="tape-fade" />
        </div>
      </header>
      <main className="wrap" style={{ paddingTop: 22 }}>
        {children}
      </main>
      <PlayerPanel {...props} />
    </div>
  );
};

/* ── Player panel: security detail drawer ────────────────────────────── */

const useNarrow = () => {
  const q = "(max-width: 639px)";
  const [n, setN] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setN(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return n;
};

const PlayerPanel = ({ selectedPlayer: p, helpers, data, motionOn }: PageProps) => {
  const narrow = useNarrow();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (p) closeRef.current?.focus({ preventScroll: true });
  }, [p]);
  const off = narrow ? { y: "100%" } : { x: "100%" };
  return (
    <AnimatePresence>
      {p && (
        <>
          <motion.div
            key="sx-ov"
            className="ov"
            onClick={() => helpers.openPlayer(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            key="sx-dr"
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name}, player details`}
            className="dr"
            initial={motionOn ? off : false}
            animate={{ x: 0, y: 0 }}
            exit={off}
            transition={{ duration: 0.38, ease: EASE }}
          >
            <PanelBody p={p} helpers={helpers} data={data} motionOn={motionOn} closeRef={closeRef} />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const PanelBody = ({ p, helpers, data, motionOn, closeRef }: { p: SitePlayer; helpers: SiteHelpers; data: SiteData; motionOn: boolean; closeRef: React.RefObject<HTMLButtonElement> }) => {
  const sold = p.state === "sold";
  const team = sold ? data.teams.find((t) => t._id === p.teamId) ?? null : null;
  const colour = sold ? teamCol(helpers, p.teamName) : p.state === "unsold" ? RED : AMBER;
  const fills = data.players.filter((x) => x.state === "sold").sort((a, b) => (b.amtSold ?? 0) - (a.amtSold ?? 0));
  const rank = sold ? fills.findIndex((x) => x._id === p._id) + 1 : 0;
  const lad = ladder(p);
  const tk = tickerOf(p.name);
  const headBg = sold ? GREEN : p.state === "unsold" ? "#3a4650" : AMBER;
  const headFg = sold ? "#03140a" : p.state === "unsold" ? "#e9eff3" : "#1d1202";
  const metaAll: [string, string | false | undefined][] = [
    ["Serial", `#${p.auctionSerialNumber}`],
    ["Category", p.playerCategory],
    ["Skill", p.skill],
    ["Age", p.age ? `${p.age} yrs` : false],
    ["City", p.city],
    ["Base price", `${helpers.formatPts(p.basePrice)} Pts`],
    ["Batting", p.battingStyle],
    ["Bowling", p.bowlingStyle],
    ["Form", p.form],
  ];
  const meta = metaAll.filter((m): m is [string, string] => !!m[1]);
  const subline = joinParts([p.skill, p.city, p.age ? `${p.age} yrs` : false]);
  return (
    <>
      <div className="dr-head">
        <b>1)</b> Security <span className="t">{tk}</span> &lt;EQUITY&gt;
        <span className="hidden sm:inline" style={{ color: "var(--m)" }}>
          &middot; {tSym(data.tournament.name)}
        </span>
        <button ref={closeRef} type="button" className="dr-close" onClick={() => helpers.openPlayer(null)} aria-label="Close player details">
          CLOSE <kbd>ESC</kbd>
        </button>
      </div>
      <motion.div className="dr-body" {...enter(motionOn)}>
        <motion.div className="dr-id" variants={itemV}>
          <div className="dr-photo scan brk">
            <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={false} initialsClassName="initials text-[40px]" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <span className={`tk lg ${sold ? "" : p.state === "unsold" ? "gry" : "amb"}`}>{tk}</span>
              <span className="tag">
                SER <b>#{String(p.auctionSerialNumber).padStart(2, "0")}</b>
              </span>
              {p.playerCategory && (
                <span className="tag">
                  CAT <b>{p.playerCategory}</b>
                </span>
              )}
            </div>
            <h2 className="dr-name">{p.name}</h2>
            {subline && (
              <div className="sub" style={{ marginTop: 6 }}>
                {subline}
              </div>
            )}
          </div>
        </motion.div>

        <motion.div className="dr-chart" variants={itemV}>
          <span className="lab">
            {tk} &middot; {sold ? "bid ladder" : p.state === "unsold" ? "no trades" : "pre-open"}
          </span>
          <div style={{ position: "absolute", inset: "26px 10px 10px 10px" }}>
            <Chart
              values={lad}
              colour={colour}
              step
              motionOn={motionOn}
              axis={helpers.formatPts}
              baseline={p.basePrice}
              dashed={!sold}
              area={sold}
              endDot={sold}
              delay={0.25}
            />
          </div>
        </motion.div>

        <motion.div className="ticket" variants={itemV}>
          <div className="ticket-h" style={{ background: headBg, color: headFg }}>
            <span className="sq" />
            {sold ? "ORDER FILLED · TRADE CONFIRMATION" : p.state === "unsold" ? "ORDER EXPIRED · NO FILL" : "PRE-OPEN · AWAITING CALL"}
          </div>
          <div className="ticket-b">
            {sold ? (
              <>
                <div className="ticket-row" style={{ alignItems: "center" }}>
                  <span style={{ display: "grid", gap: 6 }}>
                    <span className="k">Fill price</span>
                    <span className="big">
                      {helpers.formatPts(p.amtSold ?? 0)}
                      <small>PTS</small>
                    </span>
                  </span>
                  <motion.span
                    className="stamp"
                    style={{ color: colour }}
                    initial={motionOn ? { scale: 2.2, opacity: 0, rotate: -18 } : false}
                    animate={{ scale: 1, opacity: 1, rotate: -8 }}
                    transition={{ delay: 0.55, type: "spring", damping: 13, stiffness: 260 }}
                  >
                    FILLED
                  </motion.span>
                </div>
                <div className="ticket-row">
                  <span className="k">Buyer</span>
                  <span className="v" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: colour }}>
                    {team && <Badge team={team} helpers={helpers} size={22} />}
                    {p.teamName}
                  </span>
                </div>
                <div className="ticket-row">
                  <span className="k">Vs base</span>
                  <span className="v">
                    <span className="up">&#9650; {pct(p.amtSold ?? 0, p.basePrice)}</span>
                    <span className="dim"> &middot; base {helpers.formatPts(p.basePrice)}</span>
                  </span>
                </div>
                {rank > 0 && (
                  <div className="ticket-row">
                    <span className="k">Rank</span>
                    <span className="v">
                      #{rank} of {fills.length} fills
                    </span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="ticket-row">
                  <span className="k">Status</span>
                  <span className={`v ${p.state === "unsold" ? "dn" : "amb"}`}>
                    {p.state === "unsold" ? "Unsold · no buyer this round" : "Yet to bid · not called yet"}
                  </span>
                </div>
                <div className="ticket-row">
                  <span className="k">Base price</span>
                  <span className="big" style={{ color: p.state === "unsold" ? "#aab6be" : undefined }}>
                    {helpers.formatPts(p.basePrice)}
                    <small>PTS</small>
                  </span>
                </div>
              </>
            )}
          </div>
        </motion.div>

        <motion.div className="dr-meta" variants={itemV}>
          {meta.map(([k, v], i) => (
            <div key={k} className={k === "Form" || (i === meta.length - 1 && meta.length % 2 === 1) ? "wide" : ""}>
              <div className="k">{k}</div>
              <div className="v">{v}</div>
            </div>
          ))}
        </motion.div>
        <div style={{ height: 8 }} />
      </motion.div>
    </>
  );
};
