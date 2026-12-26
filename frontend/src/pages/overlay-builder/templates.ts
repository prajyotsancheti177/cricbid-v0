import { clone, uid } from "./lib";
import { widgetDef } from "./widgets/registry";
import type { OverlayTheme, Props, Widget } from "./types";

export const makeWidget = (type: string, at: Partial<Widget> = {}, props: Props = {}): Widget => {
  const def = widgetDef(type);
  return {
    id: uid(),
    type,
    name: def?.label,
    x: 0,
    y: 0,
    w: def?.size.w ?? 300,
    h: def?.size.h ?? 150,
    rotation: 0,
    opacity: 1,
    hidden: false,
    locked: false,
    ...at,
    props: { ...clone(def?.props ?? {}), ...props },
  };
};

export interface Template {
  id: string;
  name: string;
  blurb: string;
  width: number;
  height: number;
  theme?: Partial<OverlayTheme>;
  widgets: () => Widget[];
}

const W = makeWidget;

export const TEMPLATES: Template[] = [
  {
    id: "blank",
    name: "Blank canvas",
    blurb: "Start empty and add widgets yourself.",
    width: 1920, height: 1080,
    widgets: () => [],
  },
  {
    id: "broadcast",
    name: "Auction broadcast",
    blurb: "Lower third, team purses, live status, sponsors and a sales ticker over your camera.",
    width: 1920, height: 1080,
    widgets: () => [
      W("tournament-title", { x: 48, y: 36, w: 820, h: 110 }),
      W("auction-status", { x: 1560, y: 48, w: 312, h: 64 }, { showViewers: true }),
      W("team-purses", { x: 1352, y: 140, w: 520, h: 560 }),
      W("sponsor-carousel", { x: 1452, y: 718, w: 420, h: 150 }),
      W("lower-third", { x: 48, y: 820, w: 1560, h: 170 }),
      W("sold-banner", { x: 460, y: 380, w: 1000, h: 250 }, { style: "banner" }),
      W("sales-ticker", { x: 0, y: 1016, w: 1920, h: 64 }),
    ],
  },
  {
    id: "camera-hud",
    name: "Camera + HUD",
    blurb: "A framed camera with the player card, bid and bid race beside it.",
    width: 1920, height: 1080,
    theme: { accent: "#22d3ee", accent2: "#a855f7" },
    widgets: () => [
      W("camera-frame", { x: 620, y: 140, w: 1240, h: 698 }),
      W("player-card", { x: 60, y: 140, w: 500, h: 700 }),
      W("current-bid", { x: 620, y: 870, w: 560, h: 170 }),
      W("bid-race", { x: 1210, y: 870, w: 650, h: 170 }, { maxTeams: 3, title: "" }),
      W("tournament-title", { x: 60, y: 30, w: 900, h: 90 }, { subtitle: "" }),
      W("auction-status", { x: 1560, y: 40, w: 300, h: 60 }),
      W("sold-banner", { x: 620, y: 140, w: 1240, h: 698 }, { style: "takeover" }),
    ],
  },
  {
    id: "starting-soon",
    name: "Starting soon / break",
    blurb: "Big title, countdown, a sponsor video and every sponsor logo.",
    width: 1920, height: 1080,
    theme: { accent: "#f97316", accent2: "#ec4899" },
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, { fill: "#0b0b1a", fill2: "#2a0b3d", angle: 140, radius: 0 }),
      W("tournament-title", { x: 160, y: 150, w: 1600, h: 220 }, { align: "center", subtitle: "Player Auction" }),
      W("divider", { x: 660, y: 400, w: 600, h: 8 }),
      W("countdown", { x: 610, y: 450, w: 700, h: 240 }),
      W("social", { x: 610, y: 720, w: 700, h: 80 }),
      W("sponsor-strip", { x: 0, y: 950, w: 1920, h: 130 }, { scroll: true }),
    ],
  },
  {
    id: "leaderboard",
    name: "Leaderboard",
    blurb: "Top buys, latest sales, team purses and headline numbers on one screen.",
    width: 1920, height: 1080,
    theme: { accent: "#a3e635", accent2: "#22c55e" },
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, { fill: "#06120a", fill2: "#0a1f2c", angle: 160, radius: 0 }),
      W("tournament-title", { x: 80, y: 50, w: 1200, h: 120 }, { subtitle: "Auction leaderboard" }),
      W("big-stat", { x: 80, y: 210, w: 400, h: 170 }, { stat: "spent" }),
      W("big-stat", { x: 510, y: 210, w: 400, h: 170 }, { stat: "sold" }),
      W("big-stat", { x: 940, y: 210, w: 400, h: 170 }, { stat: "top" }),
      W("top-buy-spotlight", { x: 80, y: 410, w: 840, h: 300 }),
      W("auction-progress", { x: 80, y: 740, w: 840, h: 170 }),
      W("top-buys", { x: 960, y: 410, w: 440, h: 500 }),
      W("team-purses", { x: 1430, y: 50, w: 420, h: 860 }),
      W("sales-ticker", { x: 0, y: 1000, w: 1920, h: 80 }),
    ],
  },
  {
    id: "vertical",
    name: "Vertical (reels / shorts)",
    blurb: "A 1080×1920 portrait layout for phone-first streams.",
    width: 1080, height: 1920,
    theme: { accent: "#ff4fd8", accent2: "#22d3ee" },
    widgets: () => [
      W("tournament-title", { x: 60, y: 80, w: 960, h: 130 }, { align: "center", subtitle: "Live auction" }),
      W("auction-status", { x: 380, y: 230, w: 320, h: 64 }),
      W("player-card", { x: 190, y: 340, w: 700, h: 900 }),
      W("current-bid", { x: 140, y: 1280, w: 800, h: 230 }),
      W("bid-race", { x: 140, y: 1540, w: 800, h: 260 }, { maxTeams: 3, title: "" }),
      W("sold-banner", { x: 40, y: 760, w: 1000, h: 300 }, { style: "stamp" }),
    ],
  },
];
