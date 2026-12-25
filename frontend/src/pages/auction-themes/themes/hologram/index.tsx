import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OverlayProps, RoomProps, StageHelpers, StageModel, StageSettings, ThemeModule } from "../../contract";
import { PlayerPhoto, useGoogleFonts, useTransparentPage } from "../../kit";
import "./hologram.css";
import {
  ACCENT,
  AMBER,
  RED,
  FONTS,
  Backdrop,
  BidLog,
  CalloutChips,
  Corners,
  Countdown,
  FieldRecord,
  LockPanel,
  MiniMark,
  NameBlock,
  PriceReadout,
  Radar,
  Reticle,
  Scope,
  Stage,
  TeamTile,
  fleetTotals,
  nameScale,
  pad,
  priceOf,
  profileCallouts,
  tc,
} from "./parts";
import { MomentOverlay, useMomentConfetti } from "./moment";

/**
 * HOLOGRAM — a sci-fi command-centre HUD.
 *
 * Cyan line-work on near-black blue: a rotating targeting scope around the
 * player, data callouts on leader lines, target-lock brackets on the leading
 * team, a glitching price on every bid, and "ACQUISITION CONFIRMED" when the
 * hammer falls (amber/red alarm for a record).
 */

const rootClass = (s: StageSettings) => `th-hologram${s.motionOn ? "" : " hl-still"}`;
const vars = (o: Record<string, string>) => o as CSSProperties;

/** Price font scale by digit count, so six-figure prices still fit. */
const priceScale = (formatted: string) => (formatted.length >= 8 ? 0.72 : formatted.length >= 6 ? 0.85 : 1);

/* ═════════════════════════════════════════════════════════════════════════
 * ROOM
 * ═════════════════════════════════════════════════════════════════════════ */

const Chip = ({ k, v, live }: { k: string; v: string | number; live?: boolean }) => (
  <span className="hl-chip">
    {live && <span className="hl-rec" />}
    {k} <b>{v}</b>
  </span>
);

const RoomTopBar = ({ model }: { model: StageModel }) => (
  <header className="hl-panel flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
    <Corners />
    <div className="flex min-w-0 items-center gap-3">
      <MiniMark size={36} />
      <div className="min-w-0">
        <div className="hl-label">CricBid // Auction command // Live feed</div>
        <div className="hl-display text-base font-bold leading-tight text-white md:truncate md:text-xl">{model.tournamentName}</div>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Chip k="Lot" v={pad(model.lot)} />
      {model.category && model.category !== "All" && <Chip k="Cat" v={model.category} />}
      {model.viewerCount !== null && <Chip k="Linked" v={model.viewerCount} live />}
      {model.countdown && (
        <span className="ml-1">
          <Countdown model={model} size={40} />
        </span>
      )}
    </div>
  </header>
);

const Standby = ({ model, helpers, big }: { model: StageModel; helpers: StageHelpers; big?: boolean }) => {
  const t = fleetTotals(model.teams, helpers);
  return (
    <div className="min-w-0">
      <div className="hl-label">
        Status // <b>Standby</b>
      </div>
      <h1 className="hl-display mt-3 font-black uppercase leading-[1.02] text-white hl-glow" style={{ fontSize: big ? 84 : "clamp(2rem, 4.2vw, 4.4rem)" }}>
        {model.notice ? "Channel notice" : (
          <>
            Acquiring
            <br />
            next target
          </>
        )}
      </h1>
      {model.notice && (
        <div className="hl-panel mt-4 px-4 py-3 text-xl font-semibold" style={{ fontSize: big ? 30 : undefined }}>
          <Corners colour={AMBER} />
          {model.notice}
        </div>
      )}
      <div className="mt-4 font-semibold uppercase tracking-wide" style={{ fontSize: big ? 34 : "clamp(1.1rem, 1.8vw, 1.7rem)", color: "#a5f3fc" }}>
        {model.tournamentName}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-px" style={{ background: "rgba(34,211,238,0.14)", maxWidth: big ? 900 : 620 }}>
        {[
          ["Franchises", String(t.count)],
          ["Purse in play", helpers.formatPts(t.purse)],
          ["Open slots", String(t.slots)],
        ].map(([k, v]) => (
          <div key={k} className="px-3 py-3" style={{ background: "#041222" }}>
            <div className="hl-label" style={{ fontSize: big ? 14 : undefined }}>
              {k}
            </div>
            <div className="hl-display hl-tab font-bold text-white" style={{ fontSize: big ? 44 : "clamp(1.3rem, 2.2vw, 2.2rem)" }}>
              {v}
            </div>
          </div>
        ))}
      </div>
      <div className="hl-label mt-5" style={{ fontSize: big ? 14 : undefined }}>
        Scanning player pool <span className="hl-rec ml-2 inline-block align-middle" style={{ background: ACCENT, boxShadow: `0 0 8px ${ACCENT}` }} />
      </div>
    </div>
  );
};

const Room = ({ model, helpers, settings, host }: RoomProps) => {
  useGoogleFonts(FONTS);
  const p = model.player;
  const leaderColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : ACCENT;
  const callouts = profileCallouts(model, helpers);
  const price = priceOf(model);
  const ps = priceScale(helpers.formatPts(price));
  const tag = model.serial !== null ? `ID ${pad(model.serial)}` : `LOT ${pad(model.lot)}`;

  return (
    <div className={`${rootClass(settings)} fixed inset-0 overflow-y-auto overflow-x-hidden`} style={{ paddingBottom: host.dockHeight, background: "#030913" }}>
      <Backdrop fixed />
      <div className="relative z-10 mx-auto max-w-[1760px] px-3 pb-[76px] pt-3 sm:px-5 md:pt-5">
        <RoomTopBar model={model} />

        <main className={`mt-5 grid gap-5 ${settings.bidFeed ? "xl:grid-cols-[minmax(0,1fr)_17rem]" : ""} xl:gap-6`}>
          <AnimatePresence mode="wait">
            {p ? (
              <motion.div
                key={model.playerKey ?? "player"}
                className="grid items-center gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.985, transition: { duration: 0.25 } }}
              >
                <div className="min-w-0">
                  <div className="hidden md:block">
                    <Scope player={p} helpers={helpers} colour={leaderColour} pulseKey={model.pulse?.key} pulseDown={model.pulse?.direction === "down"} motionOn={settings.motionOn} tag={tag} callouts={callouts} />
                  </div>
                  <div className="mx-auto w-[min(76vw,330px)] md:hidden">
                    <Reticle player={p} helpers={helpers} colour={leaderColour} pulseKey={model.pulse?.key} pulseDown={model.pulse?.direction === "down"} motionOn={settings.motionOn} tag={tag} />
                  </div>
                </div>

                <div className="min-w-0 space-y-4 md:space-y-5">
                  <div className="hl-label hl-fade" style={vars({ "--d": "0.15s" })}>
                    Target profile{model.serial !== null && <> // <b>#{model.serial}</b></>} // lot <b>{pad(model.lot)}</b>
                  </div>
                  <NameBlock player={p} fontSize={`calc(clamp(2.5rem, 4.3vw, 6rem) * ${nameScale(p.name)})`} />
                  <div className="hl-panel hl-rise" style={{ ...tc(leaderColour), ...vars({ "--d": "0.5s" }) }}>
                    <Corners colour={leaderColour} />
                    <div className="p-4 md:p-5">
                      <PriceReadout model={model} helpers={helpers} settings={settings} size={`calc(clamp(3.2rem, 6.2vw, 8.4rem) * ${ps})`} unitSize="clamp(1rem, 1.6vw, 1.9rem)" />
                    </div>
                    <div className="border-t px-4 py-3 md:px-5" style={{ borderColor: "rgba(34,211,238,0.14)" }}>
                      <LockPanel model={model} helpers={helpers} logoSize={52} nameSize="clamp(1.5rem, 2.3vw, 2.6rem)" />
                    </div>
                  </div>
                  <div className="md:hidden">
                    <CalloutChips callouts={callouts} />
                  </div>
                  <div className="hl-rise" style={vars({ "--d": "0.74s" })}>
                    <FieldRecord model={model} />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="between"
                className="grid items-center gap-6 py-2 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <div className="mx-auto w-full max-w-[min(80vw,500px)]">
                  <Radar teams={model.teams} helpers={helpers} />
                </div>
                <Standby model={model} helpers={helpers} />
              </motion.div>
            )}
          </AnimatePresence>

          {settings.bidFeed && (
            <aside className="min-w-0">
              <BidLog model={model} helpers={helpers} max={9} />
            </aside>
          )}
        </main>

        <section className="mt-6">
          <div className="mb-3 flex items-center gap-3">
            <span className="hl-label">
              <b>Franchise telemetry</b> // {model.teams.length} units
            </span>
            <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, rgba(34,211,238,0.4), transparent)" }} />
            {host.isHost && <span className="hl-label">Tap a unit to bid</span>}
          </div>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
            {model.teams.map((t) => (
              <TeamTile key={t._id ?? t.name} team={t} helpers={helpers} isHost={host.isHost} onBid={host.bid} pulseKey={model.pulse?.key ?? null} motionOn={settings.motionOn} />
            ))}
          </div>
        </section>
      </div>
      <MomentOverlay model={model} helpers={helpers} settings={settings} size="room" bottomInset={host.dockHeight} />
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * FULLSCREEN (1920×1080)
 * ═════════════════════════════════════════════════════════════════════════ */

const FsTeams = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => (
  <div className="absolute left-10 right-10" style={{ top: 874 }}>
    <div className="mb-3 flex items-center gap-3">
      <span className="hl-label" style={{ fontSize: 13 }}>
        <b>Franchise telemetry</b>
      </span>
      <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, rgba(34,211,238,0.4), transparent)" }} />
    </div>
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(8, Math.max(1, model.teams.length))}, minmax(0, 1fr))` }}>
      {model.teams.slice(0, 8).map((t) => (
        <TeamTile key={t._id ?? t.name} team={t} helpers={helpers} isHost={false} onBid={() => undefined} pulseKey={model.pulse?.key ?? null} motionOn={settings.motionOn} compact />
      ))}
    </div>
  </div>
);

const FsTicker = ({ model, helpers }: { model: StageModel; helpers: StageHelpers }) => (
  <div className="absolute left-10 flex items-center gap-3 overflow-hidden" style={{ top: 790, height: 44, width: 1010 }}>
    <span className="hl-chip" style={{ height: 36, fontSize: 13 }}>
      <b>Bid log</b>
    </span>
    {model.feed.length === 0 ? (
      <span className="hl-label" style={{ fontSize: 13 }}>
        Channel open // awaiting first bid
      </span>
    ) : (
      model.feed.slice(0, 4).map((b, i) => {
        const c = helpers.teamColour({ name: b.teamName, _id: b.teamId });
        return (
          <motion.span
            key={b.key}
            className="hl-chip"
            style={{ height: 36, fontSize: 13, opacity: i === 0 ? 1 : Math.max(0.35, 1 - i * 0.14), borderColor: i === 0 ? c : undefined, ...tc(c) }}
            initial={i === 0 ? { x: -20, opacity: 0 } : false}
            animate={{ x: 0, opacity: i === 0 ? 1 : Math.max(0.35, 1 - i * 0.14) }}
            transition={{ duration: 0.22 }}
          >
            <span style={{ width: 8, height: 8, background: c, transform: "rotate(45deg)" }} />
            <span className="max-w-[180px] truncate" style={{ color: "#e6fdff", letterSpacing: "0.08em" }}>
              {b.teamName}
            </span>
            <b className="hl-display">{helpers.formatPts(b.amount)}</b>
          </motion.span>
        );
      })
    )}
  </div>
);

const Fullscreen = ({ model, helpers, settings }: OverlayProps) => {
  useGoogleFonts(FONTS);
  const p = model.player;
  const leaderColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : ACCENT;
  const price = priceOf(model);
  const ps = priceScale(helpers.formatPts(price));
  const tag = model.serial !== null ? `ID ${pad(model.serial)}` : `LOT ${pad(model.lot)}`;

  return (
    <div className={`${rootClass(settings)} fixed inset-0 overflow-hidden`} style={{ background: "#02060e" }}>
      <Stage>
        <Backdrop />
        {/* Top bar */}
        <div className="absolute flex items-center justify-between" style={{ left: 56, right: 56, top: 36, height: 72 }}>
          <div className="flex items-center gap-4">
            <MiniMark size={50} />
            <div>
              <div className="hl-label" style={{ fontSize: 14 }}>
                CricBid // Auction command // Live feed
              </div>
              <div className="hl-display font-bold text-white" style={{ fontSize: 32 }}>
                {model.tournamentName}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {p && <Chip k="Lot" v={pad(model.lot)} />}
            {model.category && model.category !== "All" && <Chip k="Cat" v={model.category} />}
            {model.viewerCount !== null && <Chip k="Linked" v={model.viewerCount} live />}
            {p && model.countdown && (
              <span className="ml-2">
                <Countdown model={model} size={60} />
              </span>
            )}
          </div>
        </div>
        <div className="absolute" style={{ left: 56, right: 56, top: 124, height: 1, background: "linear-gradient(90deg, rgba(34,211,238,0.55), rgba(34,211,238,0.08) 60%, transparent)" }} />

        <AnimatePresence mode="wait">
          {p ? (
            <motion.div key={model.playerKey ?? "player"} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.985, transition: { duration: 0.28 } }}>
              <div className="absolute" style={{ left: 36, top: 168, width: 1010 }}>
                <Scope
                  player={p}
                  helpers={helpers}
                  colour={leaderColour}
                  pulseKey={model.pulse?.key}
                  pulseDown={model.pulse?.direction === "down"}
                  motionOn={settings.motionOn}
                  tag={tag}
                  callouts={profileCallouts(model, helpers)}
                />
              </div>
              <div className="absolute flex flex-col gap-5" style={{ left: 1090, top: 156, width: 774 }}>
                <div className="hl-label hl-fade" style={{ fontSize: 15, ...vars({ "--d": "0.15s" }) }}>
                  Target profile{model.serial !== null && <> // <b>#{model.serial}</b></>} // {[p.playerCategory && `cat ${p.playerCategory}`, p.skill].filter(Boolean).join(" · ")}
                </div>
                <NameBlock player={p} fontSize={`${Math.round(104 * nameScale(p.name))}px`} />
                <div className="hl-panel hl-rise" style={vars({ "--d": "0.5s" })}>
                  <Corners colour={leaderColour} len={16} />
                  <div className="px-6 pb-4 pt-5">
                    <PriceReadout model={model} helpers={helpers} settings={settings} size={`${Math.round(136 * ps)}px`} unitSize="32px" />
                  </div>
                  <div className="border-t px-6 py-4" style={{ borderColor: "rgba(34,211,238,0.14)" }}>
                    <LockPanel model={model} helpers={helpers} logoSize={64} nameSize="42px" />
                  </div>
                </div>
                {model.cricHeroes && (
                  <div className="hl-rise" style={vars({ "--d": "0.74s" })}>
                    <FieldRecord model={model} big />
                  </div>
                )}
              </div>
              {settings.bidFeed && <FsTicker model={model} helpers={helpers} />}
            </motion.div>
          ) : (
            <motion.div key="between" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <div className="absolute" style={{ left: 130, top: 180, width: 600 }}>
                <Radar teams={model.teams} helpers={helpers} />
              </div>
              <div className="absolute" style={{ left: 880, top: 200, width: 960 }}>
                <Standby model={model} helpers={helpers} big />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <FsTeams model={model} helpers={helpers} settings={settings} />
        <MomentOverlay model={model} helpers={helpers} settings={settings} size="stage" />
      </Stage>
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════════════════
 * STREAM (1920×1080, transparent, over a camera)
 * ═════════════════════════════════════════════════════════════════════════ */

const CornerBracket = ({ flip }: { flip?: boolean }) => (
  <svg width="150" height="150" viewBox="0 0 150 150" className="absolute top-0" style={{ [flip ? "right" : "left"]: 0, transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
    <path d="M2 150V2H150" fill="none" stroke={ACCENT} strokeWidth="3" style={{ filter: `drop-shadow(0 0 6px ${ACCENT})` }} />
    <path d="M14 150V14H150" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="1" />
    <path d="M2 40h10M2 70h6M2 100h10M40 2v10M70 2v6M100 2v10" stroke={ACCENT} strokeWidth="1.5" />
    <rect x="22" y="22" width="8" height="8" fill={ACCENT} />
  </svg>
);

const StreamPanelShell = ({ colour, children, edgeKey }: { colour: string; children: ReactNode; edgeKey?: string | number }) => (
  <div className="absolute" style={{ left: 48, right: 48, bottom: 44, height: 206, ...tc(colour) }}>
    <div className="hl-sp-bg" />
    <motion.div key={edgeKey} className="hl-sp-edge" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} />
    <Corners colour={colour} len={16} />
    {children}
  </div>
);

const StreamPlayer = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const p = model.player!;
  const leaderColour = model.leadingTeam ? helpers.teamColour(model.leadingTeam) : ACCENT;
  const price = priceOf(model);
  const ps = priceScale(helpers.formatPts(price));
  return (
    <StreamPanelShell colour={leaderColour} edgeKey={model.playerKey ?? undefined}>
      <div className="absolute" style={{ left: 16, top: -74, width: 270 }}>
        <Reticle
          player={p}
          helpers={helpers}
          colour={leaderColour}
          pulseKey={model.pulse?.key}
          pulseDown={model.pulse?.direction === "down"}
          motionOn={settings.motionOn}
          tag={model.serial !== null ? `ID ${pad(model.serial)}` : `LOT ${pad(model.lot)}`}
        />
      </div>
      <div className="absolute flex flex-col justify-center" style={{ left: 316, top: 0, bottom: 0, width: 640 }}>
        <div className="hl-label hl-fade" style={{ fontSize: 14, ...vars({ "--d": "0.2s" }) }}>
          Target{model.serial !== null && <> // <b>#{model.serial}</b></>} // {[p.playerCategory && `cat ${p.playerCategory}`, p.skill].filter(Boolean).join(" · ") || "profile"}
        </div>
        <div className="mt-2">
          <NameBlock player={p} fontSize={`${Math.round(78 * nameScale(p.name))}px`} />
        </div>
        {model.cricHeroes && (
          <div className="hl-label hl-fade mt-2" style={{ fontSize: 14, ...vars({ "--d": "0.7s" }) }}>
            Mat <b>{model.cricHeroes.matches ?? "–"}</b> · Runs <b>{model.cricHeroes.runs ?? "–"}</b> · Wkts <b>{model.cricHeroes.wickets ?? "–"}</b> · SR <b>{model.cricHeroes.strikeRate ?? "–"}</b>
          </div>
        )}
      </div>
      <div className="absolute flex flex-col justify-center" style={{ left: 980, top: 0, bottom: 0, width: 470 }}>
        <div className="absolute bottom-6 left-0 top-6 w-px" style={{ background: "rgba(34,211,238,0.25)" }} />
        <div className="pl-7">
          <PriceReadout model={model} helpers={helpers} settings={settings} size={`${Math.round(92 * ps)}px`} unitSize="24px" />
        </div>
      </div>
      <div className="absolute flex flex-col justify-center" style={{ left: 1474, right: 24, top: 0, bottom: 0 }}>
        <div className="absolute bottom-6 left-0 top-6 w-px" style={{ background: "rgba(34,211,238,0.25)" }} />
        <div className="pl-6">
          <LockPanel model={model} helpers={helpers} logoSize={58} nameSize="32px" label="Target lock" />
          {model.countdown && (
            <div className="mt-4">
              <Countdown model={model} size={42} />
            </div>
          )}
        </div>
      </div>
    </StreamPanelShell>
  );
};

const StreamResult = ({ model, helpers, settings }: { model: StageModel; helpers: StageHelpers; settings: StageSettings }) => {
  const m = model.moment!;
  const sold = m.kind === "sold";
  const record = sold && m.record;
  const colour = sold ? helpers.teamColour(m.team) : "#64748b";
  const accent = record ? AMBER : colour;
  return (
    <StreamPanelShell colour={record ? RED : colour} edgeKey={m.key}>
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: "polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px))" }}>
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, rgba(${sold ? "var(--tc-rgb)" : "100,116,139"}, ${sold ? 0.34 : 0.18}), transparent 60%)`, ...tc(accent) }} />
      </div>
      {record && (
        <div className="absolute left-0 right-7 overflow-hidden" style={{ top: -40, height: 34, ...tc(AMBER) }}>
          <div className="hl-hazard" style={{ top: 0, height: 34, opacity: 0.85 }}>
            <i />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="hl-alert" style={{ fontSize: 15, background: "rgba(20,6,6,0.92)", padding: "4px 18px" }}>
              Record acquisition // new tournament high
            </span>
          </div>
        </div>
      )}
      {/* Lock-on with ring burst, around the team logo (or the player when unsold) */}
      <div className="absolute" style={{ left: 40, top: 23, width: 160, height: 160, ...tc(colour) }}>
        {sold &&
          Array.from({ length: record ? 4 : 3 }).map((_, i) => (
            <motion.span
              key={i}
              className="absolute inset-0 rounded-full"
              style={{ border: `2px solid ${i % 2 && record ? AMBER : colour}` }}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 3.2], opacity: [0.9, 0] }}
              transition={{ duration: 1.3, delay: 0.2 + i * 0.14, ease: [0.1, 0.7, 0.3, 1] }}
            />
          ))}
        <span className="hl-moment-portrait" style={{ position: "absolute", inset: 0, ...(sold ? {} : { filter: "grayscale(1)" }) }}>
          {sold && m.team ? (
            <img src={helpers.teamLogo(m.team)} alt="" className="h-full w-full object-cover" />
          ) : (
            <PlayerPhoto player={m.player} src={helpers.photoUrl(m.player)} masked={helpers.masked(m.player)} initialsClassName="hl-initials hl-initials-sm" />
          )}
        </span>
        <motion.span
          className="hl-lockbr"
          style={{ inset: -14, ...tc(record ? RED : colour) }}
          initial={settings.motionOn ? { scale: 1.6, opacity: 0 } : false}
          animate={sold ? { scale: 1, opacity: 1 } : { scale: [1.6, 1, 1.1], opacity: [0, 1, 0.3] }}
          transition={sold ? { type: "spring", stiffness: 420, damping: 22, delay: 0.1 } : { duration: 1.3 }}
        >
          <i style={{ width: 28, height: 28 }} />
          <i style={{ width: 28, height: 28 }} />
          <i style={{ width: 28, height: 28 }} />
          <i style={{ width: 28, height: 28 }} />
        </motion.span>
      </div>
      <div className="absolute flex flex-col justify-center" style={{ left: 244, top: 0, bottom: 0, right: sold ? 640 : 40 }}>
        <motion.div
          className="hl-moment-title"
          style={{ fontSize: 40, ...tc(accent), color: record ? "#fde68a" : sold ? "#fff" : "#b6c6d3", textShadow: sold ? undefined : "none" }}
          initial={{ opacity: 0, scaleX: 1.3 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <span style={{ display: "inline-block", transformOrigin: "left" }}>{record ? "Record acquisition" : sold ? "Acquisition confirmed" : "No acquisition"}</span>
        </motion.div>
        <motion.div className="hl-moment-name mt-2 truncate" style={{ fontSize: Math.round(66 * nameScale(m.player.name)), color: sold ? undefined : "#cbd5e1" }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          {m.player.name}
        </motion.div>
        <motion.div className="hl-label mt-2" style={{ fontSize: 15 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
          {sold ? (
            <>
              Assigned to <b style={{ color: colour }}>{m.team?.name ?? "team"}</b> // txn {pad(model.lot)} locked
            </>
          ) : (
            <>Returned to pool // lot {pad(model.lot)} void</>
          )}
        </motion.div>
      </div>
      {!sold && m.player.basePrice ? (
        <div className="absolute flex flex-col items-end justify-center" style={{ right: 48, top: 0, bottom: 0 }}>
          <span className="hl-label" style={{ fontSize: 14 }}>
            Base price
          </span>
          <span className="hl-display hl-tab font-bold" style={{ fontSize: 56, color: "#94a3b8" }}>
            {helpers.formatPts(m.player.basePrice)} <span style={{ fontSize: 20 }}>PTS</span>
          </span>
        </div>
      ) : null}
      {sold && (
        <motion.div
          className="absolute flex items-baseline justify-end gap-3"
          style={{ right: 48, top: 0, bottom: 0, alignItems: "center", width: 580 }}
          initial={{ opacity: 0, scale: 1.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.25, type: "spring", stiffness: 260, damping: 18 }}
        >
          <span className="hl-moment-amount" style={{ fontSize: 104, ...tc(accent) }}>
            {helpers.formatPts(m.amount)}
          </span>
          <span className="hl-price-unit" style={{ fontSize: 28 }}>
            PTS
          </span>
        </motion.div>
      )}
    </StreamPanelShell>
  );
};

const StreamStandby = ({ model }: { model: StageModel }) => (
  <div className="absolute" style={{ left: 48, bottom: 44, width: 860, height: 118 }}>
    <div className="hl-sp-bg" />
    <motion.div className="hl-sp-edge" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6 }} />
    <Corners len={14} />
    <div className="absolute inset-0 flex items-center gap-6 px-7">
      <MiniMark size={64} />
      <div className="min-w-0">
        <div className="hl-label" style={{ fontSize: 14 }}>
          Status // <b>Standby</b>
        </div>
        <div className="hl-display truncate font-black uppercase text-white hl-glow" style={{ fontSize: 34 }}>
          {model.notice ?? "Acquiring next target"}
        </div>
        <div className="truncate font-semibold uppercase tracking-wide" style={{ fontSize: 22, color: "#a5f3fc" }}>
          {model.tournamentName}
        </div>
      </div>
    </div>
  </div>
);

const Stream = ({ model, helpers, settings }: OverlayProps) => {
  useTransparentPage();
  useGoogleFonts(FONTS);
  const canvasRef = useMomentConfetti(model, helpers, settings, { y: 0.82 });
  const p = model.player;
  const m = model.moment;
  const bidFeed = settings.bidFeed && p && model.feed.length > 0;

  return (
    <div className={`${rootClass(settings)} fixed inset-0 overflow-hidden`}>
      <Stage>
        {/* Corner HUD */}
        <div className="hl-stream-hud absolute" style={{ left: 40, right: 40, top: 40, height: 150 }}>
          <CornerBracket />
          <CornerBracket flip />
          <div className="absolute" style={{ left: 44, top: 38 }}>
            <div className="hl-label" style={{ fontSize: 13 }}>
              CricBid // Live auction feed
            </div>
            <div className="hl-display font-bold text-white" style={{ fontSize: 24, textShadow: "0 1px 8px rgba(0,0,0,0.8)" }}>
              {model.tournamentName}
            </div>
            {p && (
              <div className="hl-label mt-1" style={{ fontSize: 13 }}>
                Lot <b>{pad(model.lot)}</b>
                {model.category && model.category !== "All" && (
                  <>
                    {" "}
                    // cat <b>{model.category}</b>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="absolute text-right" style={{ right: 44, top: 38 }}>
            <div className="hl-label flex items-center justify-end gap-2" style={{ fontSize: 13 }}>
              <span className="hl-rec" /> <b>Live</b>
            </div>
            {model.viewerCount !== null && (
              <div className="hl-display hl-tab font-bold text-white" style={{ fontSize: 24, textShadow: "0 1px 8px rgba(0,0,0,0.8)" }}>
                {model.viewerCount} <span className="hl-label" style={{ fontSize: 13 }}>linked</span>
              </div>
            )}
          </div>
        </div>

        {/* Bid log, top right, outside the camera's middle */}
        <AnimatePresence>
          {bidFeed && (
            <motion.div className="absolute" style={{ right: 48, top: 200, width: 330 }} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
              <div className="hl-panel" style={{ background: "rgba(3,12,24,0.82)" }}>
                <Corners />
                <div className="px-3 pt-2.5">
                  <span className="hl-label">
                    <b>Bid log</b>
                  </span>
                </div>
                <ul className="pb-1">
                  {model.feed.slice(0, 4).map((b, i) => (
                    <motion.li
                      key={b.key}
                      className="hl-log-row"
                      data-top={i === 0}
                      style={{ ...tc(helpers.teamColour({ name: b.teamName, _id: b.teamId })), opacity: 1 - i * 0.18 }}
                      initial={i === 0 ? { x: 18, opacity: 0 } : false}
                      animate={{ x: 0, opacity: 1 - i * 0.18 }}
                      transition={{ duration: 0.22 }}
                    >
                      <span className="hl-mono text-[11px]" style={{ color: "rgba(165,243,252,0.5)" }}>
                        {pad(model.feed.length - i, 2)}
                      </span>
                      <span className="hl-dot" />
                      <span className="truncate uppercase">{b.teamName}</span>
                      <span className="hl-log-amt">{helpers.formatPts(b.amount)}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lower data panel */}
        <AnimatePresence mode="wait">
          {m ? (
            <motion.div key={`m${m.key}`} className="absolute inset-0" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40, transition: { duration: 0.3 } }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
              <motion.div
                className="absolute inset-0"
                animate={m.kind === "sold" && settings.screenShake && settings.motionOn ? { x: [0, -8, 6, -3, 0] } : undefined}
                transition={{ duration: 0.35, delay: 0.3 }}
              >
                <StreamResult model={model} helpers={helpers} settings={settings} />
              </motion.div>
            </motion.div>
          ) : p ? (
            <motion.div key={model.playerKey ?? "p"} className="absolute inset-0" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60, transition: { duration: 0.28 } }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
              <StreamPlayer model={model} helpers={helpers} settings={settings} />
            </motion.div>
          ) : (
            <motion.div key="standby" className="absolute inset-0" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
              <StreamStandby model={model} />
            </motion.div>
          )}
        </AnimatePresence>
      </Stage>
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" style={{ zIndex: 61 }} />
    </div>
  );
};

const theme = { Room, Fullscreen, Stream } satisfies ThemeModule;
export default theme;
