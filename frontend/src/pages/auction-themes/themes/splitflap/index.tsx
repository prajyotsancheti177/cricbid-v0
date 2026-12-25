import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Player, Team } from "@/types/auction";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, rgb, useConfetti, useGoogleFonts, useTransparentPage } from "../../kit";
import { FlapCtx, FlapLine, LabelLine, PictureFlap, fitName, wrap, type Tone } from "./flap";
import "./splitflap.css";

/**
 * SPLIT-FLAP — the auction as a vintage departures board.
 *
 * The player is "now boarding", the price is the fare, the leading team is the
 * gate, and the team purses are a departures table with a status column. Every
 * character is a mechanical flap that clatters through a few letters to the new
 * one when it changes; only changed cells move. SOLD flaps the status to a
 * yellow "SOLD" tile and the remarks row to "DEPARTED → TEAM"; a record sale
 * makes the whole board cascade. With motion off every flap simply swaps.
 */

const FONTS = ["Oswald:wght@400;500;600;700"];
const YELLOW = "#facc15";

type Mode = "idle" | "bidding" | "sold" | "record" | "unsold" | "between";

const modeOf = (m: StageModel): Mode => {
  if (m.moment) return m.moment.kind === "sold" ? (m.moment.record ? "record" : "sold") : "unsold";
  if (m.player) return m.currentBid > 0 ? "bidding" : "idle";
  return "between";
};

const pad2 = (n: number) => String(n).padStart(2, "0");

interface BoardData {
  mode: Mode;
  player: Player | null;
  photoKey: string;
  name: string;
  nameTone: Tone;
  fare: string;
  fareTone: Tone;
  fareLabel: string;
  team: Team | null;
  gate: string;
  gateTone: Tone;
  gateColour: string;
  status: string;
  statusTone: Tone;
  remarks: string;
  remarksTone: Tone;
  plate: { text: string; tone: "y" | "r" | "d" };
}

const derive = (model: StageModel, helpers: StageHelpers): BoardData => {
  const mode = modeOf(model);
  const m = model.moment;
  const fmt = helpers.formatPts;
  const player = model.player ?? m?.player ?? null;
  const team = m ? (m.kind === "sold" ? m.team : null) : model.leadingTeam;
  const teamName = team?.name ?? "";
  const nextBid = model.currentBid > 0 ? model.currentBid + model.bidIncrement : model.openingBid;
  const lastCall = !!model.countdown && model.countdown.secondsLeft <= 5;
  const base: BoardData = {
    mode,
    player,
    photoKey: player ? String(player._id ?? player.id ?? player.name) : "none",
    name: player?.name ?? "",
    nameTone: "w",
    fare: "",
    fareTone: "w",
    fareLabel: "Fare",
    team,
    gate: "",
    gateTone: "w",
    gateColour: team ? helpers.teamColour(team) : "",
    status: "",
    statusTone: "w",
    remarks: "",
    remarksTone: "d",
    plate: { text: "Now boarding", tone: "y" },
  };
  switch (mode) {
    case "idle":
      return {
        ...base,
        fare: fmt(model.openingBid),
        fareLabel: "Base fare",
        gate: "NO BIDS YET",
        gateTone: "d",
        status: lastCall ? "LAST CALL" : "BOARDING",
        statusTone: lastCall ? "r" : "y",
        remarks: `BASE ${fmt(model.openingBid)} PTS · AWAITING FIRST BID`,
      };
    case "bidding":
      return {
        ...base,
        fare: fmt(model.currentBid),
        fareTone: "y",
        gate: teamName,
        status: lastCall ? "LAST CALL" : "BIDDING",
        statusTone: lastCall ? "r" : "w",
        remarks: `NEXT BID ${fmt(nextBid)} PTS · ${model.feed.length} ${model.feed.length === 1 ? "BID" : "BIDS"}`,
      };
    case "sold":
    case "record": {
      const amount = m && m.kind === "sold" ? m.amount : 0;
      const rec = mode === "record";
      return {
        ...base,
        fare: fmt(amount),
        fareTone: rec ? "i" : "y",
        fareLabel: rec ? "Record fare" : "Final fare",
        gate: teamName,
        gateTone: "y",
        status: rec ? "RECORD" : "SOLD",
        statusTone: "i",
        remarks: `${rec ? "RECORD FARE" : "DEPARTED"} → ${teamName.toUpperCase()}`,
        remarksTone: "i",
        plate: { text: rec ? "Record fare" : "Departed", tone: "y" },
      };
    }
    case "unsold":
      return {
        ...base,
        fare: player ? fmt(player.basePrice ?? model.openingBid) : "",
        fareTone: "d",
        fareLabel: "Base fare",
        gate: "NOT SOLD",
        gateTone: "d",
        status: "CANCELLED",
        statusTone: "r",
        remarks: "CANCELLED · RETURNS TO THE POOL",
        remarksTone: "r",
        plate: { text: "Cancelled", tone: "r" },
      };
    default:
      return {
        ...base,
        name: model.notice ? "" : "NEXT PLAYER",
        nameTone: "d",
        fareLabel: "Fare",
        status: "STAND BY",
        statusTone: "d",
        remarks: model.notice ?? "STAND BY · NEXT LOT WILL BE CALLED SHORTLY",
        remarksTone: model.notice ? "w" : "d",
        plate: { text: "Next up", tone: "d" },
      };
  }
};

/* ── Small hooks ──────────────────────────────────────────────────────── */

const useClock = () => {
  const read = () => {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const [t, setT] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setT(read()), 10000);
    return () => clearInterval(id);
  }, []);
  return t;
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

const useStageScale = () => {
  const calc = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
};

/** The record cascade key: changes once per record sale (only when motion is on). */
const useSpin = (model: StageModel, settings: StageSettings) => {
  const m = model.moment;
  return m && m.kind === "sold" && m.record && settings.motionOn && settings.recordSaleCelebration ? m.key : 0;
};

/** SOLD / UNSOLD effects shared by the views: shake, confetti. */
const useMomentFx = (model: StageModel, helpers: StageHelpers, settings: StageSettings, origin: { y: number }) => {
  const controls = useAnimationControls();
  const { canvasRef, fire } = useConfetti();
  const m = model.moment;
  useEffect(() => {
    if (!m || m.kind !== "sold" || !settings.motionOn) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (settings.screenShake) {
      timers.push(
        setTimeout(() => {
          void controls.start({
            x: m.record ? [0, -14, 12, -9, 6, -3, 0] : [0, -9, 7, -4, 2, 0],
            y: m.record ? [0, 4, -3, 2, -1, 0, 0] : [0, 2, -1, 1, 0, 0],
            transition: { duration: m.record ? 0.55 : 0.4, ease: "easeOut" },
          });
        }, 260),
      );
    }
    if (settings.confetti) {
      const colors = [helpers.teamColour(m.team), YELLOW, "#f1e8d4"];
      const burst = { shapes: ["square"], colors, ticks: 260, gravity: 1.1, scalar: 1.1 };
      timers.push(
        setTimeout(() => {
          if (m.record) {
            fire({ ...burst, particleCount: 70, angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: origin.y } });
            fire({ ...burst, particleCount: 70, angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: origin.y } });
          } else {
            fire({ ...burst, particleCount: 80, spread: 75, startVelocity: 42, origin: { x: 0.5, y: origin.y } });
          }
        }, 320),
      );
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.key]);
  return { controls, canvasRef };
};

/* ── Pieces ───────────────────────────────────────────────────────────── */

const Plate = ({ children, tone = "d" }: { children: ReactNode; tone?: "y" | "r" | "d" | "w" }) => <span className={`sf-plate sf-plate-${tone}`}>{children}</span>;

const Photo = ({ data, helpers }: { data: BoardData; helpers: StageHelpers }) => (
  <div className="sf-photo">
    <PictureFlap k={data.photoKey}>
      {data.player ? (
        <PlayerPhoto
          player={data.player}
          src={helpers.photoUrl(data.player)}
          masked={helpers.masked(data.player)}
          className="bg-[#1b1a19]"
          initialsClassName="sf-initials text-[min(9vw,96px)] !opacity-80"
        />
      ) : (
        <div className="sf-tba">
          <b>NEXT</b>
          <span>PLAYER TO BE ANNOUNCED</span>
        </div>
      )}
    </PictureFlap>
  </div>
);

const Header = ({ model, clock }: { model: StageModel; clock: string }) => {
  const cd = model.countdown;
  return (
    <header className="sf-header">
      <div className="sf-brand">
        <Plate tone="y">CricBid</Plate>
        <span className="sf-title">{model.tournamentName}</span>
      </div>
      <div className="sf-hright">
        {model.category && model.category !== "All" && (
          <div className="sf-meta">
            <small>CATEGORY</small>
            <b>{model.category.toUpperCase()}</b>
          </div>
        )}
        {model.lot > 0 && (
          <div className="sf-meta">
            <small>LOT</small>
            <b>{pad2(model.lot)}</b>
          </div>
        )}
        {model.viewerCount !== null && (
          <div className="sf-meta">
            <small>WATCHING</small>
            <b>{model.viewerCount.toLocaleString("en-IN")}</b>
          </div>
        )}
        {cd && (
          <div className="sf-clockbox sf-cd">
            <small>CLOSES IN</small>
            <FlapLine segs={[{ text: `${Math.floor(cd.secondsLeft / 60)}:${pad2(cd.secondsLeft % 60)}`, cols: 4, tone: cd.secondsLeft <= 5 ? "r" : "y" }]} stepMs={60} steps={1} />
          </div>
        )}
        <div className="sf-clockbox">
          <small>LOCAL TIME</small>
          <FlapLine segs={[{ text: clock, cols: 5 }]} steps={2} />
        </div>
      </div>
    </header>
  );
};

const InfoPlates = ({ model, data, narrow }: { model: StageModel; data: BoardData; narrow: boolean }) => {
  const p = data.player;
  const ch = model.cricHeroes;
  return (
    <div className="sf-plates">
      <Plate tone={data.plate.tone}>{data.plate.text}</Plate>
      {p && model.serial !== null && <Plate>Serial {model.serial}</Plate>}
      {p?.playerCategory && <Plate>Cat {p.playerCategory}</Plate>}
      {p?.skill && <Plate tone="w">{p.skill}</Plate>}
      {p?.age ? <Plate>Age {p.age}</Plate> : null}
      {!narrow && ch && (
        <span className="sf-push sf-plates">
          <Plate>{ch.matches ?? "–"} matches</Plate>
          <Plate>{ch.runs ?? "–"} runs</Plate>
          <Plate>{ch.wickets ?? "–"} wkts</Plate>
        </span>
      )}
    </div>
  );
};

const PulseRail = ({ model, data, motionOn }: { model: StageModel; data: BoardData; motionOn: boolean }) => {
  const colour = data.mode === "unsold" || data.mode === "between" ? "#3a3a3a" : data.team ? data.gateColour : "#2a2a2a";
  const hitColour = model.pulse?.direction === "down" ? "#8f897b" : colour;
  return (
    <div className="sf-lamprail">
      {model.pulse && motionOn && data.mode === "bidding" ? (
        <i key={model.pulse.key} style={{ background: hitColour }} />
      ) : (
        <i className="sf-steady" style={{ background: colour }} />
      )}
    </div>
  );
};

const Feed = ({ model, helpers, rows }: { model: StageModel; helpers: StageHelpers; rows: number }) => {
  const items = model.feed.slice(0, rows);
  const blanks = Math.max(0, rows - items.length);
  return (
    <div className="sf-feed">
      <span className="sf-lab">Last calls</span>
      {items.map((b) => (
        <FlapLine
          key={b.key}
          mount
          ar={0.78}
          stepMs={60}
          steps={1}
          stagger={14}
          segs={[
            { colour: helpers.teamColour({ name: b.teamName, _id: b.teamId }), cols: 1 },
            { text: fitName(b.teamName, 16), cols: 16 },
            { text: helpers.formatPts(b.amount), cols: 6, align: "right" },
          ]}
        />
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <FlapLine key={`blank-${i}`} ar={0.78} segs={[{ colour: "", cols: 1 }, { text: "", cols: 16 }, { text: "", cols: 6 }]} />
      ))}
    </div>
  );
};

/* ── The departures table ─────────────────────────────────────────────── */

const Departures = ({
  model,
  helpers,
  data,
  narrow,
  host,
}: {
  model: StageModel;
  helpers: StageHelpers;
  data: BoardData;
  narrow: boolean;
  host?: RoomProps["host"];
}) => {
  const isHost = !!host?.isHost;
  const bidders = useMemo(() => new Set(model.feed.map((f) => f.teamId)), [model.feed]);
  const fmt = helpers.formatPts;
  const nameCols = narrow ? 9 : 16;
  const statusCols = narrow ? 9 : 12;
  const soldTo = data.mode === "sold" || data.mode === "record" ? data.team?._id : undefined;

  const statusOf = (t: Team): { text: string; tone: Tone; dim: boolean; leading: boolean; full: string } => {
    const st = helpers.teamStatus(t);
    if (soldTo && soldTo === t._id) return { text: data.mode === "record" ? "RECORD" : "SOLD", tone: "i", dim: false, leading: true, full: "Sold" };
    if (isHost && model.player) {
      if (st.leading) return { text: "LEADING", tone: "y", dim: false, leading: true, full: "Leading" };
      if (st.squadFull) return { text: narrow ? "FULL" : "SQUAD FULL", tone: "r", dim: true, leading: false, full: "Squad full" };
      if (st.overPurse) return { text: narrow ? "NO PURSE" : "OVER PURSE", tone: "r", dim: true, leading: false, full: "Over purse" };
      if (st.overMaxBid) return { text: narrow ? "OVER CAP" : "OVER MAX BID", tone: "r", dim: true, leading: false, full: "Over max bid" };
      return { text: `BID ${fmt(st.nextBid)}`, tone: "w", dim: false, leading: false, full: `Bid ${fmt(st.nextBid)} Pts` };
    }
    if (model.player && st.leading) return { text: "LEADING", tone: "y", dim: false, leading: true, full: "Leading" };
    if (st.squadFull) return { text: "FULL", tone: "d", dim: false, leading: false, full: "Squad full" };
    if (model.player && bidders.has(String(t._id))) return { text: "BIDDING", tone: "w", dim: false, leading: false, full: "Bidding" };
    return { text: "", tone: "w", dim: false, leading: false, full: "" };
  };

  const labelSegs = narrow
    ? [
        { label: "", cols: 1 },
        { label: "Team", cols: nameCols },
        { label: "Purse", cols: 6, align: "right" as const },
        { label: isHost ? "Bid" : "Status", cols: statusCols },
      ]
    : [
        { label: "", cols: 1 },
        { label: "Team", cols: nameCols },
        { label: "Purse", cols: 6, align: "right" as const },
        { label: "Slots", cols: 2, align: "right" as const },
        { label: isHost ? "Status · click to bid" : "Status", cols: statusCols },
      ];

  const row = (t: Team, i: number) => {
    const st = helpers.teamStatus(t);
    const s = statusOf(t);
    const colour = helpers.teamColour(t);
    const lit = Math.round(Math.max(0, Math.min(1, st.purseShare)) * 10);
    const segs = narrow
      ? [
          { colour, cols: 1 },
          { text: fitName(t.name, nameCols), cols: nameCols },
          { text: fmt(t.remainingBudget ?? 0), cols: 6, align: "right" as const },
          { text: s.text, cols: statusCols, tone: s.tone },
        ]
      : [
          { colour, cols: 1 },
          { text: fitName(t.name, nameCols), cols: nameCols },
          { text: fmt(t.remainingBudget ?? 0), cols: 6, align: "right" as const },
          { text: String(st.slotsLeft), cols: 2, align: "right" as const },
          { text: s.text, cols: statusCols, tone: s.tone },
        ];
    const inner = (
      <>
        <span className="sf-trow-main">
          <span className="sf-lamp" data-on={s.leading ? "1" : "0"} />
          <FlapLine segs={segs} ar={0.86} stepMs={64} steps={1} stagger={12} row={6 + (narrow ? i : Math.floor(i / 2))} />
        </span>
        <span className="sf-meter" aria-hidden>
          {Array.from({ length: 10 }, (_, k) => (
            <i key={k} style={k < lit ? { background: `rgba(${rgb(colour)},0.85)` } : undefined} />
          ))}
        </span>
      </>
    );
    const common = { "data-leading": s.leading ? "1" : "0", "data-dim": s.dim ? "1" : "0", className: "sf-trow" };
    return isHost ? (
      <button
        key={t._id}
        type="button"
        {...common}
        onClick={() => host?.bid(String(t._id))}
        aria-label={`${t.name}: ${s.full || "bid"}`}
        title={s.full || undefined}
      >
        {inner}
      </button>
    ) : (
      <div key={t._id} {...common}>
        {inner}
      </div>
    );
  };

  const teams = model.teams;
  const half = Math.ceil(teams.length / 2);
  const cols = narrow ? [teams] : [teams.slice(0, half), teams.slice(half)];

  return (
    <section className="sf-panel sf-dep">
      <div className="sf-dep-head">
        <Plate tone="y">Departures</Plate>
        <span className="sf-lab">Team purses{isHost ? " · tap a team to bid" : ""}</span>
      </div>
      <div className="sf-dep-grid">
        {cols.map((list, ci) => (
          <div className="sf-dep-col" key={ci}>
            <div className="sf-tlabels">
              <LabelLine segs={labelSegs} />
            </div>
            {list.map((t, i) => row(t, ci * half + i))}
          </div>
        ))}
      </div>
    </section>
  );
};

/* ── The board (Room and Fullscreen) ──────────────────────────────────── */

const Board = ({
  model,
  helpers,
  settings,
  narrow,
  host,
}: {
  model: StageModel;
  helpers: StageHelpers;
  settings: StageSettings;
  narrow: boolean;
  host?: RoomProps["host"];
}) => {
  const data = derive(model, helpers);
  const clock = useClock();
  const nameCols = narrow ? 18 : 24;
  const nameLines = data.name ? wrap(data.name, nameCols, narrow ? 2 : 1) : narrow ? ["", ""] : [""];
  if (!narrow && data.name) nameLines[0] = fitName(data.name, nameCols);
  if (narrow && nameLines.length > 1 && !nameLines[1]) nameLines.pop();
  const remarkCols = narrow ? 20 : 44;
  const remarkLines = wrap(data.remarks, remarkCols, narrow ? 2 : 1);
  const gateCols = 16;

  return (
    <div className="sf-wrap">
      <Header model={model} clock={clock} />

      <section className="sf-panel sf-now">
        <InfoPlates model={model} data={data} narrow={narrow} />

        <div>
          {nameLines.map((line, i) => (
            <div key={i} style={i > 0 ? { marginTop: "calc(var(--k) * 8)" } : undefined}>
              <FlapLine segs={[{ text: line, cols: nameCols, tone: data.nameTone }]} ar={0.8} delay={90 + i * 120} stagger={26} steps={3} row={i} />
            </div>
          ))}
        </div>

        <div className="sf-mid">
          <Photo data={data} helpers={helpers} />

          <div className="sf-fareblock">
            <span className="sf-lab">
              {data.mode === "bidding" ? <em>{data.fareLabel}</em> : data.fareLabel} · Pts
            </span>
            <div className="sf-farerow">
              <FlapLine segs={[{ text: data.fare, cols: 6, align: "right", tone: data.fareTone }]} ar={0.78} stepMs={56} steps={1} stagger={24} row={2} />
              <span className="sf-unit">PTS</span>
            </div>
            <PulseRail model={model} data={data} motionOn={settings.motionOn} />
            <div className="sf-statusrow">
              <span className="sf-lab">Status</span>
              <FlapLine segs={[{ text: data.status, cols: 9, tone: data.statusTone }]} ar={0.7} delay={140} stagger={30} steps={2} row={3} />
            </div>
          </div>

          <div className="sf-gateblock">
            <span className="sf-lab">{data.mode === "sold" || data.mode === "record" ? "Gate · bought by" : "Gate · leading team"}</span>
            <div className="sf-gaterow">
              <FlapLine segs={[{ colour: data.gateColour, cols: 1 }, { text: fitName(data.gate, gateCols), cols: gateCols, tone: data.gateTone }]} ar={0.7} delay={60} stagger={22} steps={2} row={2} />
            </div>
            {settings.bidFeed && <Feed model={model} helpers={helpers} rows={3} />}
          </div>
        </div>

        <div>
          <span className="sf-lab">Remarks</span>
          {remarkLines.map((line, i) => (
            <div key={i} style={i > 0 ? { marginTop: "calc(var(--k) * 6)" } : undefined}>
              <FlapLine segs={[{ text: line, cols: remarkCols, tone: data.remarksTone }]} ar={0.7} delay={220 + i * 120} stagger={18} steps={2} row={4 + i} />
            </div>
          ))}
        </div>
      </section>

      <Departures model={model} helpers={helpers} data={data} narrow={narrow} host={host} />
    </div>
  );
};

/** Team-colour wash behind SOLD; grey for UNSOLD. Opacity only. */
const Wash = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => {
  const m = model.moment;
  const colour = m && m.kind === "sold" ? helpers.teamColour(m.team) : "#6b6b6b";
  return (
    <AnimatePresence>
      {m && (
        <motion.div
          key={m.key}
          className="sf-wash"
          style={{
            background:
              m.kind === "sold"
                ? `radial-gradient(70% 60% at 50% 45%, rgba(${rgb(colour)},${m.record ? 0.3 : 0.2}), rgba(${rgb(colour)},0) 70%), linear-gradient(180deg, rgba(250,204,21,${m.record ? 0.1 : 0.04}), rgba(0,0,0,0) 40%)`
                : "radial-gradient(70% 60% at 50% 45%, rgba(0,0,0,0.25), rgba(0,0,0,0) 70%)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.5, delay: 0.2 } }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
        />
      )}
    </AnimatePresence>
  );
};

/* ── Room ─────────────────────────────────────────────────────────────── */

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const narrow = useNarrow();
  const spin = useSpin(model, settings);
  const { controls, canvasRef } = useMomentFx(model, helpers, settings, { y: 0.55 });
  return (
    <FlapCtx.Provider value={{ motionOn: settings.motionOn, spin }}>
      <div className={`th-splitflap sf-room sf-housing${narrow ? " sf-narrow" : ""}`} style={{ paddingBottom: host.dockHeight }}>
        <motion.div animate={controls} className="sf-fillh">
          <Board model={model} helpers={helpers} settings={settings} narrow={narrow} host={host} />
        </motion.div>
        <Wash model={model} helpers={helpers} />
        <canvas ref={canvasRef} className="sf-confetti" />
      </div>
    </FlapCtx.Provider>
  );
};

/* ── Fullscreen (1920×1080) ───────────────────────────────────────────── */

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const scale = useStageScale();
  const spin = useSpin(model, settings);
  const { controls, canvasRef } = useMomentFx(model, helpers, settings, { y: 0.55 });
  return (
    <FlapCtx.Provider value={{ motionOn: settings.motionOn, spin }}>
      <div className="th-splitflap sf-fullroot">
        <div className="sf-stage sf-housing" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <motion.div animate={controls} style={{ height: "100%" }}>
            <Board model={model} helpers={helpers} settings={settings} narrow={false} />
          </motion.div>
          <Wash model={model} helpers={helpers} />
          <canvas ref={canvasRef} className="sf-confetti" />
        </div>
      </div>
    </FlapCtx.Provider>
  );
};

/* ── Stream (1920×1080, transparent) ──────────────────────────────────── */

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const scale = useStageScale();
  const spin = useSpin(model, settings);
  const clock = useClock();
  const data = derive(model, helpers);
  const { controls, canvasRef } = useMomentFx(model, helpers, settings, { y: 0.92 });
  const p = data.player;
  const nextBid = model.currentBid > 0 ? model.currentBid + model.bidIncrement : model.openingBid;
  const qual: { text: string; tone: Tone } =
    data.mode === "sold"
      ? { text: "SOLD", tone: "i" }
      : data.mode === "record"
        ? { text: "RECORD", tone: "i" }
        : data.mode === "unsold"
          ? { text: "UNSOLD", tone: "r" }
          : data.mode === "bidding"
            ? { text: "LIVE", tone: "y" }
            : data.mode === "idle"
              ? { text: "OPEN", tone: "w" }
              : { text: "", tone: "d" };
  const streamName = data.name ? fitName(data.name, 20) : model.notice ? fitName(model.notice, 20) : "NEXT PLAYER SHORTLY";
  const gate = data.mode === "unsold" ? "NOT SOLD" : data.mode === "between" ? "" : data.gate;
  const mo = model.moment;
  const banner: { key: number; text: string; tone: Tone } | null = !mo
    ? null
    : mo.kind === "unsold"
      ? { key: mo.key, text: "UNSOLD · RETURNS TO POOL", tone: "r" }
      : mo.record
        ? { key: mo.key, text: `RECORD SALE · ${helpers.formatPts(mo.amount)} PTS`, tone: "i" }
        : { key: mo.key, text: fitName(`SOLD TO ${mo.team?.name ?? ""}`, 24), tone: "i" };

  return (
    <FlapCtx.Provider value={{ motionOn: settings.motionOn, spin }}>
      <div className="th-splitflap sf-streamroot">
        <div className="sf-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <div className="sf-bug">
            <Plate tone="y">CricBid</Plate>
            <span className="sf-title">{model.tournamentName}</span>
            <FlapLine segs={[{ text: clock, cols: 5 }]} steps={2} />
          </div>

          <motion.div
            className="sf-lt"
            initial={settings.motionOn ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1, transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } }}
          >
            <PulseRail model={model} data={data} motionOn={settings.motionOn} />
            <div className="sf-photo">
              <PictureFlap k={data.photoKey}>
                {p ? (
                  <PlayerPhoto player={p} src={helpers.photoUrl(p)} masked={helpers.masked(p)} className="bg-[#1b1a19]" initialsClassName="sf-initials text-[40px] !opacity-80" />
                ) : (
                  <div className="sf-tba">
                    <b style={{ fontSize: 24 }}>NEXT</b>
                  </div>
                )}
              </PictureFlap>
            </div>
            <motion.div className="sf-lt-body" animate={controls}>
              <div className="sf-plates">
                <Plate tone={data.plate.tone}>{data.plate.text}</Plate>
                {model.lot > 0 && <Plate>Lot {pad2(model.lot)}</Plate>}
                {p && model.serial !== null && <Plate>Serial {model.serial}</Plate>}
                {p?.playerCategory && <Plate>Cat {p.playerCategory}</Plate>}
                {p?.skill && <Plate tone="w">{p.skill}</Plate>}
                <span className="sf-push sf-plates">
                  {data.mode === "bidding" && <Plate>Next bid {helpers.formatPts(nextBid)} Pts</Plate>}
                  {model.countdown && <Plate tone={model.countdown.secondsLeft <= 5 ? "r" : "d"}>Closes {model.countdown.secondsLeft}s</Plate>}
                  <span className="sf-stline">
                    <FlapLine segs={[{ text: qual.text, cols: 6, tone: qual.tone }]} ar={0.72} stepMs={64} delay={120} row={1} />
                  </span>
                </span>
              </div>
              <div>
                <LabelLine
                  segs={[
                    { label: data.mode === "between" ? "Next up" : "Player", cols: 20 },
                    { label: data.fareLabel + " · Pts", cols: 6, align: "right" },
                    { label: "", cols: 1 },
                    { label: data.mode === "sold" || data.mode === "record" ? "Gate · bought by" : "Gate · leading team", cols: 15 },
                  ]}
                  className="sf-ltlabels"
                />
                <div style={{ height: 6 }} />
                <FlapLine
                  segs={[
                    { text: streamName, cols: 20, tone: data.name ? "w" : "d" },
                    { text: data.fare, cols: 6, align: "right", tone: data.fareTone },
                    { colour: data.mode === "between" || data.mode === "unsold" ? "" : data.gateColour, cols: 1 },
                    { text: fitName(gate, 15), cols: 15, tone: data.gateTone },
                  ]}
                  ar={0.7}
                  stepMs={62}
                  steps={2}
                  stagger={18}
                  delay={80}
                  row={2}
                />
              </div>
            </motion.div>
          </motion.div>

          <AnimatePresence>
            {banner && (
              <motion.div
                key={banner.key}
                className="sf-banner"
                initial={settings.motionOn ? { y: 30, opacity: 0 } : false}
                animate={{ y: 0, opacity: 1, transition: { duration: 0.35, ease: [0.2, 0.8, 0.2, 1] } }}
                exit={{ y: 20, opacity: 0, transition: { duration: 0.3 } }}
              >
                <FlapLine segs={[{ text: banner.text, cols: 24, tone: banner.tone }]} ar={0.7} mount stepMs={66} steps={3} stagger={26} delay={200} row={0} />
              </motion.div>
            )}
          </AnimatePresence>

          <canvas ref={canvasRef} className="sf-confetti" />
        </div>
      </div>
    </FlapCtx.Provider>
  );
};

const theme = { Room, Fullscreen, Stream } satisfies ThemeModule;
export default theme;
