import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { PlayerPhoto, RollingNumber } from "../../auction-themes/kit";
import type { Player } from "@/types/auction";
import { initials, isMasked, playerPhoto, safeUrl } from "../lib";
import type { Field, OEvent, OPlayer, OTeam, OverlayData } from "../types";

/** A player's photo, privacy blur applied, framed on the face. Fills its parent. */
export const Photo = ({ player, data, className }: { player: OPlayer; data: OverlayData; className?: string }) => (
  <PlayerPhoto
    player={{ name: player.name } as Player}
    src={playerPhoto(player)}
    masked={isMasked(player, data.maskFemale)}
    className={className}
    initialsClassName="ow-initials"
  />
);

export const TeamLogo = ({ team, className, style }: { team: Pick<OTeam, "name" | "logo" | "color"> | null | undefined; className?: string; style?: CSSProperties }) => {
  const src = safeUrl(team?.logo);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <span className={`ow-logo ${className || ""}`} style={{ background: team?.color, ...style }}>
      {src && !broken ? <img src={src} alt="" draggable={false} onError={() => setBroken(true)} /> : <b>{initials(team?.name || "?")}</b>}
    </span>
  );
};

export const Num = ({ value, motion = true }: { value: number; motion?: boolean }) => <RollingNumber value={value} motionOn={motion} />;

/** Shown in the builder where a live widget has nothing to draw yet. */
export const Placeholder = ({ children }: { children: ReactNode }) => <div className="ow-placeholder">{children}</div>;

/**
 * Whether a one-off moment (a sale) is still on screen: true for `seconds`
 * after it happened, then false until the next one.
 */
export const useMoment = (event: OEvent | null, seconds: number) => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!event) { setOn(false); return; }
    const left = event.at + seconds * 1000 - Date.now();
    if (left <= 0) { setOn(false); return; }
    setOn(true);
    const t = window.setTimeout(() => setOn(false), left);
    return () => window.clearTimeout(t);
  }, [event, seconds]);
  return on;
};

/** Re-renders every `ms`, for clocks, countdowns and rotators. */
export const useTick = (ms: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
};

/** Bumps a key whenever `value` changes, to restart a CSS animation. */
export const usePulse = (value: unknown) => {
  const [k, setK] = useState(0);
  useEffect(() => { setK((n) => n + 1); }, [value]);
  return k;
};

export const leadingTeam = (data: OverlayData) => data.teams.find((t) => t.id === data.live.leadingTeamId) || null;

/* Fields every widget gets, under "Style". Empty means "use the layout's". */
export const STYLE_FIELDS: Field[] = [
  { key: "accent", label: "Accent colour", kind: "color" },
  { key: "panel", label: "Panel colour", kind: "color" },
  { key: "textColor", label: "Text colour", kind: "color" },
];

export const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
];

export const SKINS = [
  { value: "glass", label: "Glass panel" },
  { value: "solid", label: "Solid panel" },
  { value: "slab", label: "Angled slab" },
  { value: "outline", label: "Outline" },
  { value: "none", label: "No panel" },
];

export const skinField: Field = { key: "skin", label: "Panel style", kind: "select", options: SKINS };
