import { useMemo, useState } from "react";
import { getTeamColor } from "@/lib/overlayUtils";
import { getDriveThumbnail } from "@/lib/imageUtils";
import { initials } from "../auction-themes/kit";
import type { PlayerState, SiteHelpers, SitePlayer, SiteTeam } from "./contract";

/**
 * Shared logic for site themes, so every theme filters, sorts and formats the
 * same way and only the look differs. Themes may also use, from
 * ../auction-themes/kit: PlayerPhoto (photo with face framing and initials
 * fallback), RollingNumber, useGoogleFonts, rgb.
 */

export const formatPts = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

export const formatDate = (iso: string) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "Date TBA";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export const buildHelpers = (go: SiteHelpers["go"], openPlayer: SiteHelpers["openPlayer"]): SiteHelpers => ({
  formatPts,
  formatDate,
  teamColour: (team) => getTeamColor(typeof team === "string" ? team : team?.name || "Team"),
  photoUrl: (p) => (p.photo ? getDriveThumbnail(p.photo as string) : null),
  initials,
  go,
  openPlayer,
});

/**
 * "Venue, City" from whatever the tournament has; "" when it has neither.
 * Real tournaments often have no venue or city, so themes print this rather
 * than the two fields with a comma between them.
 */
export const placeOf = (t: { venue?: string; city?: string }) => [t.venue, t.city].filter(Boolean).join(", ");

/** Joins the non-empty parts with a separator, so a missing part leaves no stray " · ". */
export const joinParts = (parts: Array<string | false | null | undefined>, sep = " · ") => parts.filter(Boolean).join(sep);

export type StateFilter = "all" | PlayerState;

/**
 * The player registry's search and filters: free text (name, skill, city,
 * team, serial number), category and state. `counts` are for the state tabs
 * and ignore the state filter itself.
 */
export const usePlayerFilters = (players: SitePlayer[]) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [state, setState] = useState<StateFilter>("all");

  const matchesText = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (p: SitePlayer) =>
      !q ||
      [p.name, p.skill, p.city, p.teamName ?? "", String(p.auctionSerialNumber)].some((s) => s.toLowerCase().includes(q));
  }, [query]);

  const base = useMemo(
    () => players.filter((p) => matchesText(p) && (category === "all" || p.playerCategory === category)),
    [players, matchesText, category],
  );
  const filtered = useMemo(() => base.filter((p) => state === "all" || p.state === state), [base, state]);
  const counts = useMemo(
    () => ({
      all: base.length,
      sold: base.filter((p) => p.state === "sold").length,
      unsold: base.filter((p) => p.state === "unsold").length,
      remaining: base.filter((p) => p.state === "remaining").length,
    }),
    [base],
  );

  return { query, setQuery, category, setCategory, state, setState, filtered, counts };
};

/** The team list's search (team name, owner, player names). */
export const useTeamSearch = (teams: SiteTeam[]) => {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.owner.name.toLowerCase().includes(q) ||
        t.players.some((p) => p.name.toLowerCase().includes(q)),
    );
  }, [teams, query]);
  return { query, setQuery, filtered };
};

export const STATE_LABEL: Record<PlayerState, string> = { sold: "Sold", unsold: "Unsold", remaining: "Yet to bid" };

/** Share of the squad filled, 0–1. */
export const squadFill = (t: SiteTeam) => Math.min(1, t.players.length / Math.max(1, t.maxPlayersPerTeam));

/** Share of the purse spent, 0–1. */
export const purseUsed = (t: SiteTeam) => Math.min(1, t.totalSpent / Math.max(1, t.totalSpent + t.remainingBudget));
