import type { Category, WidgetDef } from "../types";
import { AUCTION_WIDGETS } from "./auction";
import { MEDIA_WIDGETS } from "./media";
import { TEAM_WIDGETS } from "./teams";
import "./widgets.css";

export const WIDGETS: WidgetDef[] = [...AUCTION_WIDGETS, ...TEAM_WIDGETS, ...MEDIA_WIDGETS];

const byType = new Map(WIDGETS.map((w) => [w.type, w]));
export const widgetDef = (type: string) => byType.get(type);

export const CATEGORIES: Category[] = ["Auction", "Teams & results", "Branding & media", "Text", "Utility"];
