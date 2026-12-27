import type { Category, WidgetDef } from "../types";
import { AUCTION_WIDGETS } from "./auction";
import { CARD_WIDGETS } from "./cards/cards";
import { MEDIA_WIDGETS } from "./media";
import { TEAM_WIDGETS } from "./teams";
import "./widgets.css";

export const WIDGETS: WidgetDef[] = [...CARD_WIDGETS, ...AUCTION_WIDGETS, ...TEAM_WIDGETS, ...MEDIA_WIDGETS];

const byType = new Map(WIDGETS.map((w) => [w.type, w]));
export const widgetDef = (type: string) => byType.get(type);

export const CATEGORIES: Category[] = ["Card theme", "Auction", "Teams & results", "Branding & media", "Text", "Utility"];
