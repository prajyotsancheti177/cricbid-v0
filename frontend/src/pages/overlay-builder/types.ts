import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * The overlay builder's model. A layout is a fixed canvas (1920×1080 by
 * default, the size OBS renders a browser source at) holding absolutely
 * positioned widgets. Positions and sizes are in canvas pixels, so a layout
 * looks the same in the editor, the preview and OBS.
 */

export type Props = Record<string, unknown>;

export interface Widget {
  id: string;
  type: string;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  hidden: boolean;
  locked: boolean;
  props: Props;
}

/** The look a layout is built on. Card bases restyle every widget and unlock the real trading-card pieces. */
export type BaseTheme = "classic" | "cardpack" | "foilrush";

export interface OverlayTheme {
  base?: BaseTheme;
  accent: string;
  accent2: string;
  panel: string;
  text: string;
  muted: string;
  font: string;
  display: string;
  radius: number;
}

export interface Layout {
  id: string;
  tournamentId: string;
  name: string;
  publicKey: string;
  width: number;
  height: number;
  theme: Partial<OverlayTheme> | null;
  widgets: Widget[];
  updatedAt?: string;
}

/* ── Data the widgets draw from ─────────────────────────────────────────── */

export interface OPlayer {
  id: string;
  name: string;
  photo?: string | null;
  gender?: string | null;
  skill?: string | null;
  playerCategory?: string | null;
  basePrice?: number;
  amtSold?: number;
  teamId?: string | null;
  teamName?: string | null;
  serial?: number | null;
}

export interface OTeam {
  id: string;
  name: string;
  logo?: string | null;
  color: string;
  remainingBudget: number;
  totalSpent: number;
  playersCount: number;
  maxPlayers?: number | null;
  squad: OPlayer[];
}

export interface OEvent {
  kind: "sold" | "unsold";
  player: OPlayer;
  team?: OTeam | null;
  amount?: number;
  record?: boolean;
  at: number;
}

export interface OverlayData {
  tournament: { id: string; name: string } | null;
  connected: boolean;
  live: {
    isActive: boolean;
    player: OPlayer | null;
    bid: number;
    leadingTeamId: string | null;
    teamBids: Record<string, number>;
    nextIncrement: number;
    viewers: number;
    playerNumber: number;
    lastBidAt: number;
  };
  teams: OTeam[];
  stats: { total: number; sold: number; unsold: number; remaining: number; spent: number };
  topBuys: OPlayer[];
  recentSales: OPlayer[];
  event: OEvent | null;
  maskFemale: boolean;
  demo: boolean;
}

/* ── Widget definitions ─────────────────────────────────────────────────── */

export type FieldKind =
  | "text"
  | "textarea"
  | "number"
  | "range"
  | "color"
  | "toggle"
  | "select"
  | "image"
  | "images"
  | "video"
  | "team"
  | "datetime"
  | "lines";

export interface Field {
  key: string;
  label: string;
  kind: FieldKind;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  help?: string;
  /** Show the field only when this returns true for the widget's props. */
  when?: (p: Props) => boolean;
}

export interface RenderProps<P = Props> {
  p: P;
  data: OverlayData;
  theme: OverlayTheme;
  w: number;
  h: number;
  /** True in the builder: widgets show placeholder content instead of hiding. */
  editing: boolean;
}

export type Category = "Card theme" | "Auction" | "Teams & results" | "Branding & media" | "Text" | "Utility";

export interface WidgetDef {
  type: string;
  label: string;
  category: Category;
  icon: LucideIcon;
  blurb: string;
  size: { w: number; h: number };
  props: Props;
  fields: Field[];
  Render: ComponentType<RenderProps>;
}
