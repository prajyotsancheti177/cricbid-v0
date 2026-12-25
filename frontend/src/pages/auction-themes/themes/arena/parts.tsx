import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { BidPulse, StageHelpers, StageModel, StageSettings } from "../../contract";
import { PlayerPhoto, RollingNumber, rgb } from "../../kit";

/* ── Constants and small helpers ──────────────────────────────────────── */

export const LIME = "#a3e635";
export const LIME_RGB = "163, 230, 53";
export const FONTS = ["Russo+One", "Chakra+Petch:wght@500;600;700", "Saira+Condensed:wght@600;700;800"];
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_SNAP: [number, number, number, number] = [0.2, 0.9, 0.25, 1];

/** Readable text colour on top of a team colour. */
export const ink = (hex: string) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => Number(n.trim()));
  const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return l > 0.62 ? "#07090c" : "#ffffff";
};

/** Darken a hex by mixing towards black, for gradients. */
export const shade = (hex: string, k: number) => {
  const [r, g, b] = rgb(hex).split(",").map((n) => Number(n.trim()));
  return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
};

export const teamId = (t: Team | null | undefined) => (t ? String(t._id ?? t.id ?? t.name) : "");

export const teamCode = (name: string) => {
  const w = (name || "").split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w.map((x) => x[0]).join("") : (name || "?").slice(0, 3)).toUpperCase().slice(0, 3);
};

export const priceOf = (m: StageModel) => (m.currentBid > 0 ? m.currentBid : m.openingBid);

/** First name(s) on a small line, surname as the big line. */
export const splitName = (name: string): [string, string] => {
  const w = (name || "").trim().split(/\s+/);
  if (w.length < 2) return ["", w[0] || ""];
  return [w.slice(0, -1).join(" "), w[w.length - 1]];
};

/** Font size so an uppercase Russo One line of `text` fits `width` px. */
export const fitPx = (text: string, max: number, width: number, k = 0.74) =>
  Math.max(14, Math.min(max, width / Math.max(1, (text || "").length * k)));

export const cssVars = (v: Record<string, string | number>) => v as unknown as CSSProperties;

const readViewport = () => (typeof window === "undefined" ? { w: 1920, h: 1080 } : { w: window.innerWidth, h: window.innerHeight });

export const useViewport = () => {
  const [v, setV] = useState(readViewport);
  useEffect(() => {
    const on = () => setV(readViewport());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return v;
};

/* ── Fixed 1920×1080 stage scaled to fit ─────────────────────────────── */

const stageScale = () => (typeof window === "undefined" ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080));

export const Stage = ({ children, still, transparent }: { children: ReactNode; still: boolean; transparent?: boolean }) => {
  const [s, setS] = useState(stageScale);
  useEffect(() => {
    const on = () => setS(stageScale());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div className={`th-arena fixed inset-0 overflow-hidden ${still ? "ar-still" : ""} ${transparent ? "" : "ar-bg"}`} style={transparent ? { background: "transparent" } : undefined}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${s})` }}>{children}</div>
    </div>
  );
};

/* ── Role icons ──────────────────────────────────────────────────────── */

export type RoleKey = "bat" | "bowl" | "all" | "keep" | "none";

export const roleOf = (skill?: string): { key: RoleKey; label: string } => {
  const s = (skill || "").toLowerCase();
  const label = skill || "Player";
  if (s.includes("keep")) return { key: "keep", label };
  if (s.includes("all")) return { key: "all", label };
  if (/bowl|spin|pace|seam|fast/.test(s)) return { key: "bowl", label };
  if (s.includes("bat")) return { key: "bat", label };
  return { key: "none", label };
};

const Bat = () => (
  <g transform="rotate(40 12 12)">
    <rect x="9.3" y="8.2" width="5.4" height="13.4" rx="1.4" fill="currentColor" />
    <rect x="11.15" y="1.6" width="1.7" height="7.2" rx="0.6" fill="currentColor" />
  </g>
);
const Ball = ({ cx = 12, cy = 12, r = 7 }: { cx?: number; cy?: number; r?: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="currentColor" />
    <path d={`M${cx - r * 0.55} ${cy - r * 0.8} C ${cx - r * 0.05} ${cy - r * 0.3}, ${cx - r * 0.05} ${cy + r * 0.3}, ${cx - r * 0.55} ${cy + r * 0.8}`} stroke="#0a0c0f" strokeWidth="1.2" fill="none" strokeDasharray="1.4 1.2" />
    <path d={`M${cx + r * 0.55} ${cy - r * 0.8} C ${cx + r * 0.05} ${cy - r * 0.3}, ${cx + r * 0.05} ${cy + r * 0.3}, ${cx + r * 0.55} ${cy + r * 0.8}`} stroke="#0a0c0f" strokeWidth="1.2" fill="none" strokeDasharray="1.4 1.2" />
  </g>
);

export const RoleIcon = ({ role, className, style }: { role: RoleKey; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
    {role === "bat" && <Bat />}
    {role === "bowl" && <Ball />}
    {role === "all" && (
      <>
        <g transform="translate(-2.2 0.6) scale(0.92)">
          <Bat />
        </g>
        <Ball cx={17.6} cy={17} r={4.4} />
      </>
    )}
    {role === "keep" && (
      <path
        fill="currentColor"
        d="M7.2 21.5v-6.3L5 10.4a1.5 1.5 0 0 1 2.7-1.3l1.6 3.1V4.6a1.4 1.4 0 0 1 2.8 0v6.2-7.5a1.4 1.4 0 0 1 2.8 0v7.5-6a1.4 1.4 0 0 1 2.8 0v6.9-4.2a1.3 1.3 0 0 1 2.6 0v7.3c0 3.9-2.6 6.7-6.3 6.7Z"
      />
    )}
    {role === "none" && <path fill="currentColor" d="M12 3l2.6 6.1 6.4.5-4.9 4.2 1.5 6.4L12 16.8l-5.6 3.4 1.5-6.4L3 9.6l6.4-.5Z" />}
  </svg>
);

/** Role icon inside a lime hexagon. */
export const RoleHex = ({ role, size, colour = LIME }: { role: RoleKey; size: number; colour?: string }) => (
  <div className="ar-hex relative flex items-center justify-center" style={{ width: size * 1.12, height: size, background: colour }}>
    <div className="ar-hex absolute flex items-center justify-center" style={{ inset: Math.max(2, size * 0.06), background: "#0b0e12" }}>
      <RoleIcon role={role} style={{ width: size * 0.56, height: size * 0.56, color: colour }} />
    </div>
  </div>
);

/* ── Chevron stream ──────────────────────────────────────────────────── */

export const Chevrons = ({ className, colour = LIME, size = 18, reverse, style }: { className?: string; colour?: string; size?: number; reverse?: boolean; style?: CSSProperties }) => (
  <div className={`ar-chevrons ${reverse ? "ar-rev" : ""} ${className ?? ""}`} style={{ color: colour, ...cssVars({ "--chev": `${size}px` }), ...style }} aria-hidden>
    <div className="ar-chev-track" />
  </div>
);

/* ── Energy bar (purse, heat, countdown) ─────────────────────────────── */

export const EnergyBar = ({ share, colour, height = 6, motionOn, segments = true, className }: { share: number; colour: string; height?: number; motionOn: boolean; segments?: boolean; className?: string }) => (
  <div className={`ar-slant relative overflow-hidden ${className ?? ""}`} style={{ height, background: "rgba(255,255,255,0.07)", ...cssVars({ "--s": `${Math.max(3, height * 0.7)}px` }) }}>
    <div
      className="absolute inset-0 origin-left"
      style={{
        transform: `scaleX(${Math.max(0, Math.min(1, share))})`,
        background: `linear-gradient(90deg, rgba(${rgb(colour)},0.45), ${colour})`,
        transition: motionOn ? "transform 0.9s cubic-bezier(.16,1,.3,1)" : undefined,
      }}
    />
    {segments && <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, transparent 0 10px, rgba(9,11,14,0.85) 10px 12px)" }} />}
  </div>
);

/* ── Energy beam from the bidding team's panel to the price ──────────── */

interface BeamGeom {
  key: number;
  x: number;
  y: number;
  len: number;
  angle: number;
  colour: string;
}

export const Beam = ({
  containerRef,
  getFrom,
  getTo,
  pulse,
  colour,
  motionOn,
  thickness = 5,
}: {
  containerRef: RefObject<HTMLElement>;
  getFrom: () => HTMLElement | null;
  getTo: () => HTMLElement | null;
  pulse: BidPulse | null;
  colour: string;
  motionOn: boolean;
  thickness?: number;
}) => {
  const [g, setG] = useState<BeamGeom | null>(null);
  useLayoutEffect(() => {
    if (!pulse || pulse.direction !== "up" || !motionOn) return;
    const c = containerRef.current;
    const a = getFrom();
    const b = getTo();
    if (!c || !a || !b) return;
    const cr = c.getBoundingClientRect();
    const s = cr.width / (c.offsetWidth || 1) || 1;
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const x1 = (ar.left + ar.width / 2 - cr.left) / s;
    const y1 = (ar.top + 4 - cr.top) / s;
    const x2 = (br.left + br.width * 0.45 - cr.left) / s;
    const y2 = (br.top + br.height * 0.62 - cr.top) / s;
    setG({ key: pulse.key, x: x1, y: y1, len: Math.hypot(x2 - x1, y2 - y1), angle: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, colour });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  if (!g || !motionOn) return null;
  return (
    <div key={g.key} className="pointer-events-none absolute z-30" style={{ left: g.x, top: g.y, width: g.len, height: 0, transform: `rotate(${g.angle}deg)`, transformOrigin: "0 0" }}>
      <motion.div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: -thickness / 2,
          height: thickness,
          transformOrigin: "0 50%",
          background: `linear-gradient(90deg, rgba(${rgb(g.colour)},0) 0%, ${g.colour} 35%, #ffffff 100%)`,
          boxShadow: `0 0 18px rgba(${rgb(g.colour)},0.9)`,
        }}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 0.6, times: [0, 0.45, 1], ease: "easeOut" }}
      />
      <motion.div
        style={{
          position: "absolute",
          left: -22,
          top: -22,
          width: 44,
          height: 44,
          borderRadius: 999,
          background: `radial-gradient(circle, #ffffff 0%, rgba(${rgb(g.colour)},0.9) 30%, rgba(${rgb(g.colour)},0) 70%)`,
        }}
        initial={{ x: 0, opacity: 1 }}
        animate={{ x: g.len, opacity: [1, 1, 0] }}
        transition={{ duration: 0.32, ease: [0.5, 0, 0.9, 0.6], opacity: { duration: 0.5, times: [0, 0.6, 1] } }}
      />
    </div>
  );
};

/* ── Team panel (draft board slot) ───────────────────────────────────── */

export const statusLabel = (helpers: StageHelpers, team: Team) => {
  const st = helpers.teamStatus(team);
  const warn = st.squadFull || st.overPurse || st.overMaxBid;
  const text = st.leading ? "Leading" : st.squadFull ? "Squad full" : st.overPurse ? "Over purse" : st.overMaxBid ? "Over max bid" : `Bid ${helpers.formatPts(st.nextBid)}`;
  return { st, warn, text };
};

export const TeamPanel = ({
  team,
  helpers,
  model,
  settings,
  isHost,
  onBid,
  register,
  variant,
}: {
  team: Team;
  helpers: StageHelpers;
  model: StageModel;
  settings: StageSettings;
  isHost: boolean;
  onBid?: (id: string) => void;
  register?: (id: string, el: HTMLElement | null) => void;
  variant: "room" | "board";
}) => {
  const id = teamId(team);
  const colour = helpers.teamColour(team);
  const { st, warn, text } = statusLabel(helpers, team);
  const leading = teamId(model.leadingTeam) === id && !!model.player;
  const pulseKey = leading ? model.pulse?.key ?? 0 : -1;
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    register?.(id, scope.current);
    return () => register?.(id, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!scope.current) return;
    if (!settings.motionOn) {
      scope.current.style.transform = leading ? "scale(1.03)" : "none";
      return;
    }
    if (leading) animate(scope.current, { scale: [1.09, 1.035] }, { duration: 0.42, ease: EASE_SNAP });
    else animate(scope.current, { scale: 1 }, { duration: 0.3, ease: EASE_OUT });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leading, pulseKey, settings.motionOn]);

  const board = variant === "board";
  const purse = team.remainingBudget ?? 0;
  const dim = isHost && warn && !st.leading;

  const body = (
    <div
      className="ar-frame ar-slant"
      style={cssVars({
        "--edge": leading ? LIME : `rgba(255,255,255,${board ? 0.12 : 0.1})`,
        "--bw": leading ? "2px" : "1.5px",
        "--s": board ? "18px" : "14px",
        "--fill": leading ? `linear-gradient(100deg, rgba(${rgb(colour)},0.34), rgba(18,21,26,0) 70%), #12151a` : `linear-gradient(100deg, rgba(${rgb(colour)},0.14), rgba(17,20,25,0) 60%), #111419`,
      })}
    >
      <div className="ar-frame-in ar-slant" />
      {/* Team colour stripe along the slanted left edge */}
      <div
        className="absolute inset-y-0 left-0"
        style={{ width: board ? 30 : 24, background: colour, clipPath: board ? "polygon(18px 0, 30px 0, 12px 100%, 0 100%)" : "polygon(14px 0, 24px 0, 10px 100%, 0 100%)" }}
      />
      {leading && model.pulse && settings.motionOn && (
        <motion.div
          key={model.pulse.key}
          className="ar-slant absolute inset-0"
          style={{ background: `linear-gradient(100deg, ${colour}, rgba(${LIME_RGB},0.5))`, ...cssVars({ "--s": board ? "18px" : "14px" }) }}
          initial={{ opacity: 0.75 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        />
      )}
      {board ? (
        <div className="relative flex flex-col gap-2 py-4 pl-9 pr-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="ar-hex shrink-0 p-[2px]" style={{ width: 40, height: 35, background: leading ? LIME : "rgba(255,255,255,0.18)" }}>
              <img src={helpers.teamLogo(team)} alt="" className="ar-hex h-full w-full bg-[#0b0e12] object-cover" />
            </div>
            <div className="line-clamp-2 min-w-0 flex-1 text-[16px] font-bold uppercase leading-[1.1] tracking-wide text-white" style={{ minHeight: 35 }}>
              {team.name}
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
            <span className="ar-num text-[38px] leading-none text-white">{helpers.formatPts(purse)}</span>
            <span className="ar-label text-[10px] text-white/45" style={{ letterSpacing: "0.14em" }}>
              Pts
            </span>
          </div>
          <EnergyBar share={st.purseShare} colour={colour} height={8} motionOn={settings.motionOn} />
          <div className="ar-label whitespace-nowrap text-[11px]" style={{ color: leading ? LIME : "rgba(226,232,240,0.45)", letterSpacing: "0.16em" }}>
            {leading ? "Leading" : `${st.slotsLeft} slots left`}
          </div>
        </div>
      ) : (
      <div className="relative flex items-center gap-3 py-2.5 pl-8 pr-5" style={{ opacity: dim ? 0.55 : 1 }}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="ar-hex shrink-0 p-[2px]" style={{ width: 40, height: 36, background: leading ? LIME : "rgba(255,255,255,0.18)" }}>
            <img src={helpers.teamLogo(team)} alt="" className="ar-hex h-full w-full bg-[#0b0e12] object-cover" />
          </div>
        </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[15px] font-bold uppercase leading-tight tracking-wide text-white">{team.name}</span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2 text-white/60">
              <span>
                <span className="ar-num text-[19px] leading-none text-white">{helpers.formatPts(purse)}</span>
                <span className="ar-label ml-1 text-[9px] text-white/40" style={{ letterSpacing: "0.14em" }}>
                  Pts
                </span>
              </span>
              <span className="ar-label whitespace-nowrap text-[10px]" style={{ letterSpacing: "0.12em", color: leading && !isHost ? LIME : "rgba(226,232,240,0.45)" }}>
                {leading && !isHost ? "Leading" : `${st.slotsLeft} slots`}
              </span>
            </div>
            <EnergyBar share={st.purseShare} colour={colour} height={5} motionOn={settings.motionOn} className="mt-1.5" />
            {isHost && (
              <div
                className="ar-label mt-1.5 flex items-center justify-between text-[11px]"
                style={{ letterSpacing: "0.12em", color: st.leading ? LIME : warn ? "#fb7185" : "#e2e8f0" }}
              >
                <span>{text}</span>
                {!st.leading && !warn && <span style={{ color: LIME }}>+</span>}
              </div>
            )}
          </div>
      </div>
      )}
    </div>
  );

  return (
    <div ref={scope} className="relative" style={{ zIndex: leading ? 3 : 1, filter: leading ? `drop-shadow(0 0 14px rgba(${LIME_RGB},0.35))` : undefined }}>
      {isHost && onBid ? (
        <button type="button" className="ar-team-btn block w-full text-left" onClick={() => onBid(id)} aria-label={`${team.name}: ${text}`}>
          {body}
        </button>
      ) : (
        body
      )}
    </div>
  );
};

/* ── Draft-pick card (player photo) ──────────────────────────────────── */

export const DraftCard = ({
  player,
  helpers,
  edge,
  lot,
  serial,
  motionOn,
  big,
  grey,
}: {
  player: Player;
  helpers: StageHelpers;
  edge: string;
  lot: number;
  serial: number | null;
  motionOn: boolean;
  big?: boolean;
  grey?: boolean;
}) => {
  const role = roleOf(player.skill);
  const c = big ? 30 : 20;
  return (
    <div className="ar-frame ar-chamfer h-full w-full" style={cssVars({ "--edge": edge, "--c": `${c}px`, "--bw": big ? "3px" : "2px", "--fill": "#0d1014" })}>
      <div className="ar-frame-in ar-chamfer overflow-hidden" style={cssVars({ "--c": `${c - 1}px` })}>
        {/* backdrop: team-tinted gradient + big serial watermark */}
        <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 30%, rgba(${rgb(edge)},0.28), transparent 70%), linear-gradient(180deg,#171b21,#0b0d10)` }} />
        <div className="ar-display absolute -right-2 top-0 select-none leading-none text-white/[0.05]" style={{ fontSize: big ? 260 : 150 }}>
          {serial ?? lot ?? ""}
        </div>
        <motion.div
          className="absolute inset-0"
          initial={motionOn ? { scale: 1.16, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.18, ease: EASE_OUT }}
          style={grey ? { filter: "grayscale(1) brightness(0.7)" } : undefined}
        >
          <PlayerPhoto player={player} src={helpers.photoUrl(player)} masked={helpers.masked(player)} initialsClassName={`ar-display text-white !opacity-60 ${big ? "text-[180px]" : "text-[110px]"}`} />
        </motion.div>
        <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: "linear-gradient(0deg, rgba(8,10,13,0.95), rgba(8,10,13,0))" }} />
        <div className="ar-scanlines absolute inset-0 opacity-60" />
        {/* reveal scan bar */}
        {motionOn && (
          <motion.div
            className="absolute inset-y-0 w-1/3"
            style={{ background: `linear-gradient(90deg, transparent, rgba(${LIME_RGB},0.55), transparent)` }}
            initial={{ x: "-120%", skewX: -18, opacity: 1 }}
            animate={{ x: "420%", opacity: [1, 1, 0] }}
            transition={{ duration: 0.85, delay: 0.1, ease: [0.6, 0, 0.3, 1] }}
          />
        )}
        {/* pick tag */}
        <div className="absolute left-0 top-0 flex items-stretch" style={{ paddingLeft: c * 0.55 }}>
          <div className="ar-label ar-slant-l px-3 py-1.5 text-black" style={{ background: grey ? "#94a3b8" : LIME, fontSize: big ? 15 : 11, letterSpacing: "0.2em", paddingRight: 18, ...cssVars({ "--s": "10px" }) }}>
            {lot ? `Pick ${String(lot).padStart(2, "0")}` : "On the block"}
          </div>
        </div>
        {/* role hex + category */}
        <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2" style={{ padding: big ? "0 26px 24px" : "0 16px 14px" }}>
          <motion.div initial={motionOn ? { scale: 0, rotate: -120 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.5 }}>
            <RoleHex role={role.key} size={big ? 74 : 48} colour={grey ? "#94a3b8" : LIME} />
          </motion.div>
          {player.playerCategory && (
            <div className="ar-slant px-4 py-1 text-right" style={{ background: "rgba(10,12,15,0.85)", border: "none", ...cssVars({ "--s": "10px" }) }}>
              <div className="ar-label text-white/45" style={{ fontSize: big ? 11 : 9 }}>
                Category
              </div>
              <div className="ar-display uppercase leading-tight text-white" style={{ fontSize: big ? 26 : 17 }}>
                {player.playerCategory}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Stat bars (CricHeroes) or draft info chips ──────────────────────── */

export const StatBlock = ({ model, helpers, motionOn, big }: { model: StageModel; helpers: StageHelpers; motionOn: boolean; big?: boolean }) => {
  const p = model.player;
  if (!p) return null;
  const ch = model.cricHeroes;
  if (ch) {
    const stats = [
      { label: "Matches", v: ch.matches, max: 150 },
      { label: "Runs", v: ch.runs, max: 3000 },
      { label: "Wickets", v: ch.wickets, max: 120 },
      { label: "Strike rate", v: ch.strikeRate, max: 200 },
    ].filter((s) => s.v !== null && s.v !== undefined);
    return (
      <div className={`grid grid-cols-2 ${big ? "gap-x-8 gap-y-3" : "gap-x-5 gap-y-2"}`}>
        {stats.map((s, i) => (
          <div key={s.label} className="min-w-0">
            <div className="flex items-baseline justify-between">
              <span className="ar-label text-white/50" style={{ fontSize: big ? 13 : 10, letterSpacing: "0.18em" }}>
                {s.label}
              </span>
              <span className="ar-num leading-none text-white" style={{ fontSize: big ? 30 : 20 }}>
                {s.label === "Strike rate" ? Number(s.v).toFixed(1) : helpers.formatPts(Number(s.v))}
              </span>
            </div>
            <div className="ar-slant mt-1 overflow-hidden" style={{ height: big ? 8 : 6, background: "rgba(255,255,255,0.07)", ...cssVars({ "--s": "5px" }) }}>
              <motion.div
                className="h-full origin-left"
                style={{ background: `linear-gradient(90deg, rgba(${LIME_RGB},0.5), ${LIME})` }}
                initial={motionOn ? { scaleX: 0 } : false}
                animate={{ scaleX: Math.min(1, Number(s.v) / s.max) }}
                transition={{ duration: 0.8, delay: 0.7 + i * 0.09, ease: EASE_OUT }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }
  const chips = [
    { k: "Base price", v: `${helpers.formatPts(model.openingBid)} Pts` },
    p.age ? { k: "Age", v: String(p.age) } : null,
  ].filter(Boolean) as { k: string; v: string }[];
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c, i) => (
        <motion.div
          key={c.k}
          className="ar-frame ar-slant"
          style={cssVars({ "--edge": "rgba(255,255,255,0.12)", "--s": "12px", "--fill": "rgba(18,21,26,0.9)" })}
          initial={motionOn ? { opacity: 0, x: -16 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.65 + i * 0.08, ease: EASE_OUT }}
        >
          <div className="ar-frame-in ar-slant" />
          <div className="relative" style={{ padding: big ? "8px 26px" : "5px 20px" }}>
            <div className="ar-label text-white/45" style={{ fontSize: big ? 11 : 9 }}>
              {c.k}
            </div>
            <div className="ar-num leading-none text-white" style={{ fontSize: big ? 30 : 20 }}>
              {c.v}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

/* ── Price panel ─────────────────────────────────────────────────────── */

export const PricePanel = ({
  model,
  helpers,
  settings,
  priceRef,
  numberPx,
  big,
  emblem,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  priceRef?: RefObject<HTMLDivElement>;
  numberPx: number;
  big?: boolean;
  /** Show the leading team's big hex crest on the right (wide layouts). */
  emblem?: number;
}) => {
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : LIME;
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const pulse = model.pulse;
  useEffect(() => {
    if (!pulse || !settings.motionOn || !scope.current) return;
    if (pulse.direction === "up") animate(scope.current, { scale: [1.13, 1], x: [0, 0] }, { duration: 0.34, ease: EASE_SNAP });
    else animate(scope.current, { y: [0, 10, 0], scale: [0.96, 1] }, { duration: 0.35 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.key]);
  const mult = model.openingBid > 0 && model.currentBid > 0 ? model.currentBid / model.openingBid : 0;
  const cd = model.countdown;
  const cdShare = cd && cd.total > 0 ? cd.secondsLeft / cd.total : 0;
  const cdHot = !!cd && cd.secondsLeft <= 5;
  const pad = big ? "28px 40px 26px 44px" : "16px 22px 16px 26px";

  return (
    <div className="ar-frame ar-chamfer-r relative" style={cssVars({ "--edge": leader ? colour : `rgba(${LIME_RGB},0.4)`, "--bw": "2px", "--c": big ? "34px" : "22px", "--fill": "linear-gradient(160deg,#151920,#0d1014)" })}>
      <div className="ar-frame-in ar-chamfer-r overflow-hidden">
        <div className="absolute inset-0" style={{ background: leader ? `radial-gradient(70% 120% at 0% 100%, rgba(${rgb(colour)},0.32), transparent 60%)` : undefined }} />
        {!leader && settings.motionOn && <div className="ar-sweep absolute inset-y-0 left-0 w-1/4" style={{ background: `linear-gradient(90deg, transparent, rgba(${LIME_RGB},0.12), transparent)` }} />}
        {pulse && settings.motionOn && (
          <motion.div
            key={pulse.key}
            className="absolute inset-0"
            style={{ background: pulse.direction === "up" ? `linear-gradient(90deg, ${colour}, rgba(${LIME_RGB},0.6))` : "#475569" }}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )}
      </div>
      <div className="relative" style={{ padding: pad }}>
        <div className="flex items-center justify-between gap-3">
          <div className="ar-label flex items-center gap-2" style={{ color: LIME, fontSize: big ? 16 : 11 }}>
            <span className="inline-block" style={{ width: big ? 10 : 7, height: big ? 10 : 7, background: LIME, transform: "rotate(45deg)" }} />
            {model.currentBid > 0 ? "Current bid" : "Opening at"}
          </div>
          {model.player && !emblem && (
            <div className="ar-label text-white/50" style={{ fontSize: big ? 14 : 10, letterSpacing: "0.16em" }}>
              Next <span className="text-white">+{helpers.formatPts(model.bidIncrement)}</span>
            </div>
          )}
        </div>
        {emblem ? <LeaderCrest model={model} helpers={helpers} size={emblem} motionOn={settings.motionOn} top={big ? 26 : 16} right={big ? 44 : 26} /> : null}
        <div ref={scope} className="flex origin-left items-center" style={{ gap: big ? 16 : 10, height: numberPx * 1.04 }}>
          <div ref={priceRef} className="flex items-center overflow-hidden" style={{ height: numberPx * 1.04 }}>
            <RollingNumber value={priceOf(model)} motionOn={settings.motionOn} className="ar-num block text-white" style={{ fontSize: numberPx, lineHeight: 1 }} />
          </div>
          <span className="ar-display self-end" style={{ fontSize: numberPx * 0.24, color: LIME, paddingBottom: numberPx * 0.1 }}>
            PTS
          </span>
        </div>
        {/* Leader strip */}
        <div className="relative overflow-hidden" style={{ height: big ? 58 : 38, marginTop: big ? 6 : 4, marginRight: emblem ? emblem * 1.12 + 24 : 0 }}>
          <AnimatePresence initial={false} mode="popLayout">
            {leader ? (
              <motion.div
                key={teamId(leader)}
                className="ar-slant absolute inset-y-0 left-0 flex max-w-full items-center"
                style={{ background: `linear-gradient(90deg, ${colour}, ${shade(colour, 0.72)})`, color: ink(colour), gap: big ? 14 : 9, padding: big ? "0 34px 0 26px" : "0 22px 0 16px", ...cssVars({ "--s": big ? "18px" : "12px" }) }}
                initial={settings.motionOn ? { x: "-105%" } : false}
                animate={{ x: 0 }}
                exit={{ x: "110%", opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE_SNAP }}
              >
                <img src={helpers.teamLogo(leader)} alt="" className="ar-hex shrink-0 bg-black/30 object-cover" style={{ width: big ? 40 : 26, height: big ? 36 : 23 }} />
                <span className="ar-display truncate uppercase" style={{ fontSize: big ? 30 : 18 }}>
                  {leader.name}
                </span>
                <span className="ar-label shrink-0 opacity-70" style={{ fontSize: big ? 13 : 9 }}>
                  Leads
                </span>
              </motion.div>
            ) : (
              <motion.div key="none" className="absolute inset-0 flex items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Chevrons style={{ width: big ? 90 : 56, height: big ? 26 : 16, opacity: 0.8 }} size={big ? 18 : 12} />
                <span className="ar-label text-white/60" style={{ fontSize: big ? 18 : 12 }}>
                  Awaiting first bid
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {/* Heat + countdown */}
        <div className="grid grid-cols-2" style={{ gap: big ? 28 : 16, marginTop: big ? 18 : 12 }}>
          <div>
            <div className="ar-label flex justify-between text-white/45" style={{ fontSize: big ? 12 : 9, letterSpacing: "0.16em" }}>
              <span>Bid heat</span>
              <span className="text-white/80">{mult ? `x${mult.toFixed(1)} base` : "Base"}</span>
            </div>
            <EnergyBar share={mult ? Math.min(1, mult / 5) : 0.02} colour={LIME} height={big ? 9 : 6} motionOn={settings.motionOn} className="mt-1" />
          </div>
          <div>
            <div className="ar-label flex justify-between text-white/45" style={{ fontSize: big ? 12 : 9, letterSpacing: "0.16em" }}>
              <span>Clock</span>
              <span style={{ color: cdHot ? "#fb7185" : "rgba(255,255,255,0.8)" }}>{cd ? `${cd.secondsLeft}s` : "Open"}</span>
            </div>
            <EnergyBar share={cd ? cdShare : 1} colour={cdHot ? "#fb7185" : cd ? "#e2e8f0" : "rgba(255,255,255,0.25)"} height={big ? 9 : 6} motionOn={settings.motionOn} className="mt-1" />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Leader crest: the leading team's hex, big ───────────────────────── */

const LeaderCrest = ({ model, helpers, size, motionOn, top, right }: { model: StageModel; helpers: StageHelpers; size: number; motionOn: boolean; top: number; right: number }) => {
  const leader = model.leadingTeam;
  const colour = leader ? helpers.teamColour(leader) : LIME;
  return (
    <div className="pointer-events-none absolute flex flex-col items-center" style={{ top, right, width: size * 1.12 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={teamId(leader) || "open"}
          initial={motionOn ? { scale: 0.4, rotate: -60, opacity: 0 } : false}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
          transition={{ type: "spring", stiffness: 340, damping: 20 }}
          className="ar-hex relative"
          style={{ width: size * 1.12, height: size, background: leader ? colour : `rgba(${LIME_RGB},0.35)` }}
        >
          <div className="ar-hex absolute flex items-center justify-center overflow-hidden" style={{ inset: Math.max(3, size * 0.05), background: "#0b0e12" }}>
            {leader ? (
              <img src={helpers.teamLogo(leader)} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="ar-display" style={{ fontSize: size * 0.2, color: `rgba(${LIME_RGB},0.8)` }}>
                OPEN
              </span>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="ar-label mt-2 whitespace-nowrap text-center" style={{ fontSize: Math.max(9, size * 0.075), color: "rgba(226,232,240,0.7)" }}>
        Next <span style={{ color: LIME }}>{helpers.formatPts(model.currentBid > 0 ? model.currentBid + model.bidIncrement : model.openingBid)}</span>
      </div>
    </div>
  );
};

/* ── Bid log ─────────────────────────────────────────────────────────── */

export const BidLog = ({ model, helpers, max, big }: { model: StageModel; helpers: StageHelpers; max: number; big?: boolean }) => (
  <div className="flex min-h-0 flex-col">
    <div className="ar-label mb-2 flex items-center gap-2 text-white/55" style={{ fontSize: big ? 14 : 11 }}>
      <span style={{ width: big ? 18 : 12, height: 2, background: LIME }} />
      Bid log
      <span className="ml-auto text-white/35">{model.feed.length ? `${model.feed.length} bids` : ""}</span>
    </div>
    <ul className="ar-noscroll flex min-h-0 flex-col overflow-hidden" style={{ gap: big ? 8 : 6 }}>
      <AnimatePresence initial={false}>
        {model.feed.slice(0, max).map((b, i) => {
          const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
          const top = i === 0;
          return (
            <motion.li
              key={b.key}
              layout="position"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: top ? 1 : Math.max(0.35, 0.85 - i * 0.08), x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: EASE_SNAP }}
              className="ar-slant relative flex items-center"
              style={{
                background: top ? `linear-gradient(90deg, rgba(${rgb(c)},0.4), rgba(18,21,26,0.9))` : "rgba(18,21,26,0.75)",
                padding: big ? "10px 22px 10px 26px" : "7px 16px 7px 20px",
                gap: 10,
                ...cssVars({ "--s": big ? "12px" : "9px" }),
              }}
            >
              <span className="absolute inset-y-0 left-0" style={{ width: big ? 16 : 12, background: c, clipPath: big ? "polygon(12px 0,16px 0,4px 100%,0 100%)" : "polygon(9px 0,12px 0,3px 100%,0 100%)" }} />
              <span className="min-w-0 flex-1 truncate font-bold uppercase tracking-wide text-white" style={{ fontSize: big ? 18 : 13 }}>
                {b.teamName}
              </span>
              <span className="ar-num shrink-0 text-white" style={{ fontSize: big ? 26 : 18, lineHeight: 1, color: top ? "#fff" : "rgba(255,255,255,0.85)" }}>
                {helpers.formatPts(b.amount)}
              </span>
            </motion.li>
          );
        })}
      </AnimatePresence>
      {model.feed.length === 0 && (
        <li className="ar-label border border-dashed border-white/10 px-4 py-3 text-white/35" style={{ fontSize: big ? 13 : 10 }}>
          No bids yet
        </li>
      )}
    </ul>
  </div>
);

/* ── Sparks ──────────────────────────────────────────────────────────── */

export const Sparks = ({ colour, radius, count = 22, delay = 0.35, thick = 3 }: { colour: string; radius: number; count?: number; delay?: number; thick?: number }) => (
  <div className="pointer-events-none absolute left-0 top-0" aria-hidden>
    {Array.from({ length: count }).map((_, i) => {
      const a = (i / count) * 360 + ((i * 47) % 17);
      const d = radius * (0.5 + ((i * 37) % 50) / 100);
      const rad = (a * Math.PI) / 180;
      const len = radius * (0.08 + (i % 3) * 0.04);
      return (
        <motion.span
          key={i}
          className="absolute block"
          style={{ left: 0, top: -thick / 2, width: len, height: thick, background: `linear-gradient(90deg, rgba(255,255,255,0), ${i % 3 === 0 ? "#ffffff" : colour})`, rotate: a, transformOrigin: "0 50%" }}
          initial={{ x: 0, y: 0, opacity: 1, scaleX: 0.2 }}
          animate={{ x: Math.cos(rad) * d, y: Math.sin(rad) * d, opacity: 0, scaleX: 1 }}
          transition={{ duration: 0.95, delay: delay + (i % 5) * 0.025, ease: [0.1, 0.8, 0.3, 1] }}
        />
      );
    })}
  </div>
);
