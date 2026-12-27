import { BASES, clone, uid } from "./lib";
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
  /** Where the template sits in the "new layout" picker. */
  group?: "Classic" | "Card theme";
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

const CARD = BASES.find((b) => b.id === "cardpack")!.theme;
const FOIL = BASES.find((b) => b.id === "foilrush")!.theme;
const velvet = (fill2 = "#2a0d3f") => ({ fill: "#07030c", fill2, angle: 160, radius: 0 });

/** Card theme layouts: built on the real Card Pack / Foil Rush graphics. */
export const CARD_TEMPLATES: Template[] = [
  {
    id: "card-broadcast",
    name: "Card broadcast",
    blurb: "The Card theme's stream layout over your camera: card lower third, corner bug, purse strip and a SOLD reveal.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("card-bug", { x: 1232, y: 36, w: 652, h: 70 }),
      W("card-lower-third", { x: 36, y: 744, w: 1000, h: 300 }),
      W("card-purse-strip", { x: 1064, y: 960, w: 820, h: 84 }, { perPage: 3 }),
      W("card-legendary", { x: 560, y: 120, w: 800, h: 120 }),
    ],
  },
  {
    id: "card-broadcast-right",
    name: "Card broadcast (right)",
    blurb: "The same broadcast mirrored: the card sits bottom right, purses bottom left, so your camera's subject stays clear.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("card-bug", { x: 36, y: 36, w: 652, h: 70 }, { align: "left" }),
      W("card-lower-third", { x: 884, y: 744, w: 1000, h: 300 }, { side: "right" }),
      W("card-purse-strip", { x: 36, y: 960, w: 820, h: 84 }, { perPage: 3 }),
    ],
  },
  {
    id: "card-pack-stage",
    name: "Pack opening stage",
    blurb: "A full-screen stage: every player is a pack pull in the middle, bid chips under it, purses along the bottom.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet()),
      W("card-bug", { x: 40, y: 36, w: 760, h: 70 }, { align: "left" }),
      W("card-player", { x: 660, y: 120, w: 600, h: 780 }, { rays: "persist" }),
      W("card-bid-chips", { x: 660, y: 896, w: 600, h: 48 }, { align: "left" }),
      W("current-bid", { x: 1310, y: 380, w: 560, h: 200 }, { skin: "glass" }),
      W("leading-team", { x: 1310, y: 600, w: 560, h: 150 }, { skin: "glass" }),
      W("card-top-pulls", { x: 40, y: 200, w: 580, h: 620 }, { layout: "grid", columns: 2, max: 4, title: "Top pulls" }),
      W("card-purse-strip", { x: 40, y: 976, w: 1840, h: 84 }, { perPage: 5 }),
      W("card-legendary", { x: 560, y: 36, w: 800, h: 110 }),
    ],
  },
  {
    id: "card-camera",
    name: "Camera + card HUD",
    blurb: "Your camera framed on the right, the live player card on the left, purses underneath.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet("#1d0a2e")),
      W("camera-frame", { x: 600, y: 130, w: 1280, h: 720 }),
      W("card-player", { x: 40, y: 150, w: 520, h: 700 }, { rays: "burst" }),
      W("card-bug", { x: 1228, y: 36, w: 652, h: 70 }),
      W("tournament-title", { x: 40, y: 30, w: 1100, h: 90 }, { subtitle: "" }),
      W("card-bid-chips", { x: 600, y: 874, w: 700, h: 44 }),
      W("card-purse-strip", { x: 600, y: 940, w: 1280, h: 84 }, { perPage: 4 }),
      W("card-shockwave", { x: 600, y: 130, w: 1280, h: 720 }, { edition: "foilrush" }),
    ],
  },
  {
    id: "card-sold-showcase",
    name: "Sold showcase",
    blurb: "A results screen: each sale lands as a stamped card with the buyer and price, beside the latest pulls.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet("#30110a")),
      W("tournament-title", { x: 60, y: 40, w: 1200, h: 110 }, { subtitle: "Auction results" }),
      W("card-sold-reveal", { x: 80, y: 170, w: 560, h: 860 }, { hold: 10 }),
      W("card-recent-pulls", { x: 700, y: 190, w: 1160, h: 430 }, { columns: 5, max: 5, title: "Just pulled" }),
      W("card-top-pulls", { x: 700, y: 640, w: 1160, h: 400 }, { layout: "fan", max: 5, title: "Top pulls" }),
    ],
  },
  {
    id: "card-starting-soon",
    name: "Starting soon (sealed pack)",
    blurb: "A sealed pack floating over velvet, the countdown, socials and a sponsor strip.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet("#3a0f4a")),
      W("card-pack", { x: 180, y: 190, w: 460, h: 640 }),
      W("tournament-title", { x: 720, y: 220, w: 1100, h: 200 }, { subtitle: "Player auction" }),
      W("countdown", { x: 720, y: 450, w: 760, h: 240 }),
      W("social", { x: 720, y: 720, w: 760, h: 80 }),
      W("sponsor-strip", { x: 0, y: 950, w: 1920, h: 130 }, { scroll: true }),
    ],
  },
  {
    id: "card-binders",
    name: "Team binders",
    blurb: "Four teams' squads as binders of player cards, for breaks and the end of the auction.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet()),
      W("tournament-title", { x: 60, y: 24, w: 1200, h: 90 }, { subtitle: "Squads so far" }),
      W("card-binder", { x: 40, y: 130, w: 910, h: 450 }, { columns: 5, max: 5 }),
      W("card-binder", { x: 970, y: 130, w: 910, h: 450 }, { columns: 5, max: 5 }),
      W("card-binder", { x: 40, y: 610, w: 910, h: 450 }, { columns: 5, max: 5 }),
      W("card-binder", { x: 970, y: 610, w: 910, h: 450 }, { columns: 5, max: 5 }),
    ],
  },
  {
    id: "card-leaderboard",
    name: "Top pulls leaderboard",
    blurb: "The most expensive cards as a fanned hand, with headline numbers and every team's purse.",
    width: 1920, height: 1080, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet("#2b1a05")),
      W("tournament-title", { x: 60, y: 40, w: 1200, h: 110 }, { subtitle: "Top pulls" }),
      W("big-stat", { x: 60, y: 180, w: 400, h: 160 }, { stat: "spent" }),
      W("big-stat", { x: 490, y: 180, w: 400, h: 160 }, { stat: "sold" }),
      W("big-stat", { x: 920, y: 180, w: 400, h: 160 }, { stat: "top" }),
      W("card-top-pulls", { x: 40, y: 380, w: 1320, h: 600 }, { layout: "fan", max: 6, title: "" }),
      W("team-purses", { x: 1400, y: 40, w: 480, h: 1000 }),
    ],
  },
  {
    id: "card-vertical",
    name: "Card vertical (reels / shorts)",
    blurb: "A 1080×1920 portrait card stage for phone-first streams.",
    width: 1080, height: 1920, group: "Card theme", theme: CARD,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1080, h: 1920 }, velvet()),
      W("card-bug", { x: 40, y: 60, w: 1000, h: 80 }, { align: "center" }),
      W("card-player", { x: 140, y: 190, w: 800, h: 1080 }),
      W("card-bid-chips", { x: 140, y: 1290, w: 800, h: 56 }),
      W("current-bid", { x: 140, y: 1370, w: 800, h: 220 }),
      W("card-team-sleeve", { x: 140, y: 1620, w: 800, h: 110 }),
      W("card-legendary", { x: 40, y: 1760, w: 1000, h: 120 }),
    ],
  },
  {
    id: "foil-broadcast",
    name: "Foil Rush broadcast",
    blurb: "The louder edition: a holographic foil frame that flares on bids, the foil lower third, and a SOLD shockwave.",
    width: 1920, height: 1080, group: "Card theme", theme: FOIL,
    widgets: () => [
      W("card-foil-frame", { x: 0, y: 0, w: 1920, h: 1080 }),
      W("card-shockwave", { x: 0, y: 0, w: 1920, h: 1080 }),
      W("card-bug", { x: 1232, y: 40, w: 648, h: 70 }),
      W("card-lower-third", { x: 40, y: 740, w: 1000, h: 300 }),
      W("card-purse-strip", { x: 1060, y: 956, w: 820, h: 84 }, { perPage: 3 }),
      W("card-legendary", { x: 560, y: 130, w: 800, h: 120 }),
    ],
  },
  {
    id: "foil-stage",
    name: "Foil Rush stage",
    blurb: "Full-screen Foil Rush: the pack pull in the centre, the foil frame, shockwave and sold card reveal.",
    width: 1920, height: 1080, group: "Card theme", theme: FOIL,
    widgets: () => [
      W("box", { x: 0, y: 0, w: 1920, h: 1080 }, velvet("#14062e")),
      W("card-foil-frame", { x: 0, y: 0, w: 1920, h: 1080 }),
      W("card-bug", { x: 60, y: 50, w: 760, h: 70 }, { align: "left" }),
      W("card-player", { x: 700, y: 140, w: 520, h: 720 }, { result: false }),
      W("card-sold-reveal", { x: 1320, y: 150, w: 520, h: 800 }, { unsold: false }),
      W("card-bid-chips", { x: 700, y: 880, w: 520, h: 46 }),
      W("leading-team", { x: 80, y: 420, w: 560, h: 150 }),
      W("current-bid", { x: 80, y: 600, w: 560, h: 200 }),
      W("card-purse-strip", { x: 60, y: 970, w: 1800, h: 80 }, { perPage: 5 }),
      W("card-shockwave", { x: 0, y: 0, w: 1920, h: 1080 }),
    ],
  },
];

TEMPLATES.push(...CARD_TEMPLATES);
