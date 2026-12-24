import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import type { Player, Team } from "@/types/auction";
import type { BroadcastSettings } from "@/lib/auctionRoomConfig";
import { getTeamColor } from "@/lib/overlayUtils";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { shouldMaskPlayer, useMaskingEligible } from "@/lib/privacyUtils";
import { cn } from "@/lib/utils";
import { useBroadcastDirector, type BidPulse, type Moment } from "../useBroadcastDirector";
import { fetchRecordBaseline, readOverlayOptions, useBroadcastOverlayFeed, useOverlaySound } from "./useBroadcastOverlayFeed";
import "../../overlays/overlays.css";

/**
 * Broadcast look for /overlay/:tournamentId/broadcast — the television strip.
 *
 * Transparent everywhere except one band across the bottom, so a camera or a
 * hall feed runs full-bleed behind it. The band rises in for each player, its
 * price rolls with each bid, and SOLD or UNSOLD plays inside the band rather
 * than over the frame: the auctioneer is usually on camera at that moment.
 * Confetti comes from the two bottom corners and clears in about two seconds.
 *
 * Same URL options as the classic strip: ?ticker=0 hides the purse ticker.
 * Plus ?sound=1 and ?motion=0|1 (see readOverlayOptions).
 */

type ConfettiOptions = Record<string, unknown>;
type Shooter = ((opts: ConfettiOptions) => unknown) & { reset: () => void };

const EASE_OUT = [0.2, 0.9, 0.3, 1] as const;
const BAND_SPRING = { type: "spring" as const, damping: 22, stiffness: 220, mass: 0.9 };
const STAMP_SPRING = { type: "spring" as const, damping: 12, stiffness: 220, mass: 0.7 };

const fallbackLogo = (name: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=334155&fontSize=40`;

interface Props {
  settings: BroadcastSettings;
}

const BroadcastStripOverlay = ({ settings }: Props) => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const [params] = useSearchParams();
  const { sound, motionOn } = readOverlayOptions(params, settings.motionForViewers);
  useOverlaySound(sound);
  const showTicker = params.get("ticker") !== "0";
  const maskingEligible = useMaskingEligible(tournamentId);
  const { socket, state } = useBroadcastOverlayFeed(tournamentId);
  const [baseline, setBaseline] = useState(0);

  useEffect(() => {
    document.body.classList.add("overlay-mode");
    return () => document.body.classList.remove("overlay-mode");
  }, []);

  useEffect(() => {
    if (tournamentId) fetchRecordBaseline(tournamentId).then(setBaseline);
  }, [tournamentId]);

  const teams = useMemo(() => state?.teams ?? [], [state?.teams]);
  const player = state?.currentPlayer ?? null;
  const leading = teams.find((t) => String(t._id) === String(state?.leadingTeam)) ?? null;

  const teamColour = useCallback(
    (team: { name?: string; _id?: string } | null) =>
      settings.teamColours && team ? getTeamColor(team.name || team._id || "") : "#a78bfa",
    [settings.teamColours],
  );
  const masked = useCallback((p: Player) => shouldMaskPlayer(p, maskingEligible), [maskingEligible]);

  const director = useBroadcastDirector({
    socket,
    teams,
    currentPlayer: player,
    holdMs: settings.soldHoldMs,
    baselineRecord: baseline,
    recordEnabled: settings.recordSaleCelebration,
    bidSoundEnabled: sound && settings.bidSound,
  });

  // Corner confetti for a sale.
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shooter = useRef<Shooter | null>(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    shooter.current = confetti.create(canvasRef.current, { resize: true, useWorker: true }) as unknown as Shooter;
    return () => { shooter.current?.reset(); shooter.current = null; };
  }, []);
  const moment = director.moment;
  useEffect(() => {
    if (!moment || moment.kind !== "sold" || !motionOn || !settings.confetti || !shooter.current) return;
    const fire = shooter.current;
    const colors = [teamColour(moment.team), "#ffffff", "#facc15"];
    const count = moment.record ? 110 : 60;
    const t = setTimeout(() => {
      fire({ particleCount: count, angle: 60, spread: 55, startVelocity: 55, origin: { x: 0, y: 1 }, colors, ticks: 160 });
      fire({ particleCount: count, angle: 120, spread: 55, startVelocity: 55, origin: { x: 1, y: 1 }, colors, ticks: 160 });
    }, 180);
    return () => clearTimeout(t);
  }, [moment, motionOn, settings.confetti, teamColour]);

  const leaderColour = teamColour(leading);
  const bandBottom = showTicker && teams.length > 0 ? 76 : 32;

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <div className="fixed inset-0 overflow-hidden text-white" style={{ fontFeatureSettings: '"tnum"' }}>
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />

        <div className="absolute inset-x-12" style={{ bottom: bandBottom }}>
          <AnimatePresence mode="wait">
            {moment ? (
              <ResultBand
                key={`m-${moment.key}`}
                moment={moment}
                colour={moment.kind === "sold" ? teamColour(moment.team) : "#64748b"}
                masked={masked(moment.player)}
                holdMs={settings.soldHoldMs}
                shakeOn={settings.screenShake && motionOn}
              />
            ) : player ? (
              <PlayerBand
                key={`p-${player._id || player.name}`}
                player={player}
                currentBid={state?.currentBid ?? 0}
                leading={leading}
                leaderColour={leaderColour}
                pulse={director.pulse}
                masked={masked(player)}
                motionOn={motionOn}
                lot={state?.playerNumber ?? 0}
              />
            ) : null}
          </AnimatePresence>
        </div>

        {showTicker && teams.length > 0 && (
          <div className="bc-ticker">
            <div className="bc-ticker-track">
              {[...teams, ...teams].map((t, i) => (
                <span className="bc-ticker-item" key={`${t._id}-${i}`}>
                  <span className="bc-ticker-dot" style={{ background: teamColour(t) }} />
                  <span className="bc-ticker-team">{t.name}</span>
                  <span className="bc-ticker-purse">{(t.remainingBudget ?? 0).toLocaleString("en-IN")} Pts</span>
                  <span className="bc-ticker-slots">({t.playersCount ?? 0}/{t.maxPlayersPerTeam ?? 0})</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

const Photo = ({ player, masked, ring, size }: { player: Player; masked: boolean; ring: string; size: number }) => (
  <div className="shrink-0 overflow-hidden rounded-full border-4 bg-slate-800" style={{ borderColor: ring, width: size, height: size }}>
    {player.photo ? (
      <img
        src={getDriveThumbnail(player.photo)}
        alt=""
        className={cn("h-full w-full object-cover object-top", masked && "scale-110 blur-xl")}
      />
    ) : (
      <div className="flex h-full w-full items-center justify-center text-4xl font-black text-white/30">{player.name?.slice(0, 1)}</div>
    )}
  </div>
);

const bandEnter = {
  initial: { y: 180, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: BAND_SPRING },
  exit: { y: 180, opacity: 0, transition: { duration: 0.25, ease: "easeIn" as const } },
};

const PlayerBand = ({
  player,
  currentBid,
  leading,
  leaderColour,
  pulse,
  masked,
  motionOn,
  lot,
}: {
  player: Player;
  currentBid: number;
  leading: Team | null;
  leaderColour: string;
  pulse: BidPulse | null;
  masked: boolean;
  motionOn: boolean;
  lot: number;
}) => {
  const showBid = currentBid > 0 && !!leading;
  const price = showBid ? currentBid : player.basePrice ?? 0;
  const chips = [player.playerCategory, player.skill].filter(Boolean) as string[];
  const fade = (delay: number) => ({
    initial: { opacity: 0, x: -16 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.4, delay, ease: EASE_OUT },
  });

  return (
    <motion.div {...bandEnter} className="relative flex items-center gap-7 overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 py-5 pl-5 pr-8">
      {/* Leader colour edge */}
      <motion.div
        className="absolute inset-y-0 left-0 w-2 origin-bottom"
        style={{ background: leaderColour }}
        animate={{ scaleY: showBid ? 1 : 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
      />
      <Photo player={player} masked={masked} ring={showBid ? leaderColour : "rgba(255,255,255,0.15)"} size={124} />

      <div className="min-w-0 flex-1">
        <motion.div {...fade(0.15)} className="flex items-center gap-2">
          {player.auctionSerialNumber != null && (
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-sm font-bold text-white/70">#{player.auctionSerialNumber}</span>
          )}
          {chips.map((c) => (
            <span key={c} className="rounded-md bg-amber-400/15 px-2 py-0.5 text-sm font-bold uppercase tracking-wider text-amber-300">{c}</span>
          ))}
          {lot > 0 && <span className="text-sm font-semibold text-white/40">Lot {lot}</span>}
        </motion.div>
        <motion.div {...fade(0.22)} className="mt-1 truncate text-5xl font-black leading-tight">{player.name}</motion.div>
        <motion.div {...fade(0.3)} className="mt-1 text-lg text-white/55">
          Base price <span className="font-bold text-white/85">{(player.basePrice ?? 0).toLocaleString("en-IN")} Pts</span>
        </motion.div>
      </div>

      {/* Price */}
      <div
        className="relative min-w-[22rem] overflow-hidden rounded-2xl border px-6 py-3 text-right"
        style={{ borderColor: showBid ? `${leaderColour}80` : "rgba(255,255,255,0.1)", background: "rgba(15,23,42,0.8)" }}
      >
        {pulse && motionOn && (
          <motion.div
            key={pulse.key}
            className="pointer-events-none absolute inset-0"
            style={{ background: pulse.direction === "up" ? leaderColour : "#94a3b8" }}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}
        <div className="relative text-xs font-bold uppercase tracking-[0.2em] text-white/50">{showBid ? "Current bid" : "Opening at"}</div>
        <motion.div
          key={pulse?.key ?? "steady"}
          className="relative flex items-baseline justify-end gap-2"
          initial={motionOn && pulse ? { scale: 1.08 } : false}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 14, stiffness: 300 }}
        >
          <span className="text-6xl font-black" style={{ color: showBid ? leaderColour : "white" }}>
            <NumberFlow value={price} animated={motionOn} locales="en-IN" />
          </span>
          <span className="text-xl font-bold text-white/50">Pts</span>
        </motion.div>
        <div className="relative h-7 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={leading?._id ?? "none"}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1, transition: { duration: 0.22 } }}
              exit={{ y: -20, opacity: 0, transition: { duration: 0.12 } }}
              className="truncate text-lg font-bold"
              style={{ color: leading ? leaderColour : "rgba(255,255,255,0.4)" }}
            >
              {leading ? leading.name : "No bids yet"}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

const ResultBand = ({
  moment,
  colour,
  masked,
  holdMs,
  shakeOn,
}: {
  moment: Moment;
  colour: string;
  masked: boolean;
  holdMs: number;
  shakeOn: boolean;
}) => {
  const sold = moment.kind === "sold";
  const team = sold ? moment.team : null;
  return (
    <motion.div {...bandEnter}>
      <motion.div
        className="relative flex items-center gap-7 overflow-hidden rounded-3xl border bg-slate-950/95 py-5 pl-5 pr-8"
        style={{ borderColor: `${colour}99` }}
        animate={shakeOn && sold ? { x: [0, -10, 9, -6, 4, 0] } : undefined}
        transition={{ duration: 0.4, delay: 0.32 }}
      >
        <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg, ${colour}55, ${colour}14 55%, transparent)` }} />
        <div className="relative">
          <Photo player={moment.player} masked={masked} ring={colour} size={124} />
        </div>

        <motion.div
          className="relative shrink-0 rounded-xl border-4 px-5 py-1 text-6xl font-black uppercase tracking-tight"
          style={{ borderColor: sold ? colour : "#ef4444", color: sold ? "white" : "#fecaca", background: sold ? `${colour}cc` : "rgba(127,29,29,0.6)" }}
          initial={{ scale: 2.2, rotate: -16, opacity: 0 }}
          animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ ...STAMP_SPRING, delay: 0.25 }}
        >
          {sold ? "Sold" : "Unsold"}
        </motion.div>

        <div className="relative min-w-0 flex-1">
          <motion.div
            className="truncate text-5xl font-black leading-tight"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.45, ease: EASE_OUT }}
          >
            {moment.player.name}
          </motion.div>
          <motion.div
            className="mt-1 flex items-center gap-3 text-xl text-white/70"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.55, ease: EASE_OUT }}
          >
            {sold && team ? (
              <>
                <span>to</span>
                <img
                  src={getDriveThumbnail(team.logo) || fallbackLogo(team.name)}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover"
                  onError={(e) => { e.currentTarget.src = fallbackLogo(team.name); }}
                />
                <span className="font-bold text-white">{team.name}</span>
              </>
            ) : (
              <span>Not sold this round</span>
            )}
          </motion.div>
        </div>

        {sold && (
          <motion.div
            className="relative text-right"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", damping: 13, stiffness: 240, delay: 0.65 }}
          >
            {moment.record && (
              <motion.div
                className="mb-1 inline-block origin-right rounded bg-yellow-400 px-2 py-0.5 text-sm font-black uppercase tracking-widest text-slate-950"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.35, delay: 0.95, ease: EASE_OUT }}
              >
                Record sale
              </motion.div>
            )}
            <div className="flex items-baseline justify-end gap-2">
              <span className="text-6xl font-black text-yellow-300">{moment.amount.toLocaleString("en-IN")}</span>
              <span className="text-xl font-bold text-white/60">Pts</span>
            </div>
          </motion.div>
        )}

        {/* How long the result stays up */}
        <motion.div
          className="absolute inset-x-0 bottom-0 h-1 origin-left"
          style={{ background: colour }}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: holdMs / 1000, ease: "linear" }}
        />
      </motion.div>
    </motion.div>
  );
};

export default BroadcastStripOverlay;
