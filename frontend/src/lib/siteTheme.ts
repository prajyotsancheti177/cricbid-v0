import { useSyncExternalStore } from "react";
import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";
import { THEME_IDS } from "@/lib/auctionRoomConfig";

/**
 * Page themes for the public tournament pages (/tournaments, /tournament/:id,
 * /players, /teams, /team/:id).
 *
 * The server decides which theme a tournament's pages wear
 * (auctionRoomConfigService.resolvePageTheme); this file only asks. Any
 * failure resolves to "classic", the pages as they have always been.
 */

export type PageThemeId = string; // "classic" or a theme id

const CACHE_MS = 60_000;
const cache = new Map<string, { at: number; value: Promise<PageThemeId> }>();

/** The page theme for a tournament, or for the tournament list when no id is given. */
export const resolvePageTheme = (tournamentId?: string | null): Promise<PageThemeId> => {
  const key = tournamentId || "";
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = fetch(`${apiConfig.baseUrl}/api/site-theme/resolve`, {
    method: "POST",
    headers: jsonAuthHeaders(),
    body: JSON.stringify(tournamentId ? { tournamentId } : {}),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((body) => {
      const id = body?.data?.themeId;
      return typeof id === "string" && THEME_IDS.includes(id) ? id : "classic";
    })
    .catch(() => "classic");
  cache.set(key, { at: Date.now(), value });
  return value;
};

/** Forget cached answers, after the boss changes a page theme. */
export const clearPageThemeCache = () => cache.clear();

/* ---- "Classic view": a viewer's own choice to see the plain pages ---------
 * Hosts need the classic pages for their tools (announce, edit), so a themed
 * page offers to switch back. The choice lasts for the browser tab. */

const CLASSIC_KEY = "cricbid_classic_pages";
const classicListeners = new Set<() => void>();

const readClassic = () => {
  try {
    return sessionStorage.getItem(CLASSIC_KEY) === "1";
  } catch {
    return false;
  }
};

export const setPreferClassic = (on: boolean) => {
  try {
    if (on) sessionStorage.setItem(CLASSIC_KEY, "1");
    else sessionStorage.removeItem(CLASSIC_KEY);
  } catch {
    /* private mode: the choice just doesn't stick */
  }
  classicListeners.forEach((l) => l());
};

export const usePreferClassic = () =>
  useSyncExternalStore(
    (l) => {
      classicListeners.add(l);
      return () => classicListeners.delete(l);
    },
    readClassic,
    () => false,
  );

/* ---- Site navbar --------------------------------------------------------
 * A themed page brings its own header, so the site navbar steps aside while
 * one is on screen. AppLayout reads this; the themed page sets it. */

let themedChrome = 0;
const chromeListeners = new Set<() => void>();

export const claimThemedChrome = () => {
  themedChrome += 1;
  chromeListeners.forEach((l) => l());
  return () => {
    themedChrome = Math.max(0, themedChrome - 1);
    chromeListeners.forEach((l) => l());
  };
};

export const useThemedChrome = () =>
  useSyncExternalStore(
    (l) => {
      chromeListeners.add(l);
      return () => chromeListeners.delete(l);
    },
    () => themedChrome > 0,
    () => false,
  );
