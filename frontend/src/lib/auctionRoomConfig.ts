import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";

/**
 * Auction room configurations — which room a tournament's auction renders.
 *
 *   classic    the original room, unchanged. No settings.
 *   broadcast  the motion-led room; its settings are edited by the boss.
 *   <theme id> one of the cinematic themes in shared/auction-room-themes.json;
 *              they share the broadcast settings.
 *
 * The server decides (backend/services/auctionRoomConfigService.js); this file
 * only asks. Any failure resolves to classic so a room is never stranded.
 */
import catalogue from "../../../shared/auction-room-themes.json";

/** "classic", "broadcast", or a theme id from shared/auction-room-themes.json. */
export type AuctionRoomConfigId = string;

export const THEME_IDS: string[] = catalogue.themes.map((t) => t.id);
export const isKnownConfig = (id: unknown): id is AuctionRoomConfigId =>
  id === "classic" || id === "broadcast" || (typeof id === "string" && THEME_IDS.includes(id));

export interface BroadcastSettings {
  motionForViewers: boolean;
  soldHoldMs: number;
  confetti: boolean;
  screenShake: boolean;
  recordSaleCelebration: boolean;
  bidSound: boolean;
  timerTicks: boolean;
  teamColours: boolean;
  bidFeed: boolean;
}

export const BROADCAST_DEFAULTS: BroadcastSettings = {
  motionForViewers: true,
  soldHoldMs: 3500,
  confetti: true,
  screenShake: true,
  recordSaleCelebration: true,
  bidSound: true,
  timerTicks: true,
  teamColours: true,
  bidFeed: true,
};

export interface ResolvedRoomConfig {
  configId: AuctionRoomConfigId;
  broadcast: BroadcastSettings;
}

export const CLASSIC: ResolvedRoomConfig = { configId: "classic", broadcast: BROADCAST_DEFAULTS };

export const resolveAuctionRoomConfig = async (tournamentId: string): Promise<ResolvedRoomConfig> => {
  try {
    const res = await fetch(`${apiConfig.baseUrl}/api/auction-room-config/resolve`, {
      method: "POST",
      headers: jsonAuthHeaders(),
      body: JSON.stringify({ tournamentId }),
    });
    if (!res.ok) return CLASSIC;
    const json = await res.json();
    const data = json?.data;
    if (!isKnownConfig(data?.configId) || data.configId === "classic") return CLASSIC;
    return { configId: data.configId, broadcast: { ...BROADCAST_DEFAULTS, ...(data.settings || {}) } };
  } catch {
    return CLASSIC;
  }
};

export interface AllRoomConfigs {
  defaultConfig: AuctionRoomConfigId;
  tournaments: Record<string, AuctionRoomConfigId>;
  broadcast: BroadcastSettings;
  broadcastDefaults: BroadcastSettings;
  tournamentList: Array<{ id: string; name: string; isPrivate: boolean; auctionDate: string | null }>;
  /** Page themes for the public tournament pages: "classic", "match" or a theme id. */
  pages: { defaultTheme: string; tournaments: Record<string, string> };
  updatedAt: string | null;
}

export interface RoomConfigPatch {
  defaultConfig?: AuctionRoomConfigId;
  tournaments?: Record<string, AuctionRoomConfigId | null>;
  broadcast?: Partial<BroadcastSettings>;
  pages?: { defaultTheme?: string; tournaments?: Record<string, string | null> };
}

const post = async <T,>(path: string, body: unknown): Promise<T> => {
  const res = await fetch(`${apiConfig.baseUrl}/api/auction-room-config/${path}`, {
    method: "POST",
    headers: jsonAuthHeaders(),
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.success === false) throw new Error(json?.message || "Request failed");
  return json.data as T;
};

/** Boss only — the server refuses anyone else. */
export const fetchAllRoomConfigs = () => post<AllRoomConfigs>("get", {});
export const saveRoomConfigs = (patch: RoomConfigPatch) => post<AllRoomConfigs>("update", patch);
