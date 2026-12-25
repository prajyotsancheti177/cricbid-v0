import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType, type LazyExoticComponent } from "react";
import { useParams } from "react-router-dom";
import apiConfig from "@/config/apiConfig";
import { jsonAuthHeaders } from "@/lib/auth";
import { resolvePageTheme, setPreferClassic, usePreferClassic } from "@/lib/siteTheme";
import { getSelectedTournamentId } from "@/lib/tournamentUtils";
import type { SitePage } from "../contract";

/**
 * Picks classic or themed for each public tournament page, like
 * AuctionRoomSwitch does for the auction room.
 *
 * Classic is the original page, imported and rendered as it always was, so
 * a tournament left on classic changes nothing. A themed page is its own lazy
 * chunk; the classic page's code is not downloaded until it is needed.
 *
 * The theme is resolved per tournament: /tournament/:id from the URL,
 * /players and /teams from the selected tournament (as the classic pages
 * read it), /team/:id from the team's tournament, and the list page from the
 * site-wide default. Any failure, at any point, falls back to classic.
 */

const ThemedSitePage = lazy(() => import("./ThemedSitePage"));
const ClassicTournaments = lazy(() => import("@/pages/Tournaments"));
const ClassicTournament = lazy(() => import("@/pages/TournamentDetail"));
const ClassicPlayers = lazy(() => import("@/pages/Players"));
const ClassicTeams = lazy(() => import("@/pages/Teams"));
const ClassicTeam = lazy(() => import("@/pages/TeamDetail"));

type Classic = LazyExoticComponent<ComponentType>;

/** The tournament a team belongs to, for the team page. Cached: the themed page asks again. */
const teamTournament = new Map<string, Promise<string | null>>();
const tournamentOfTeam = (teamId: string) => {
  if (!teamTournament.has(teamId)) {
    teamTournament.set(
      teamId,
      fetch(`${apiConfig.baseUrl}/api/team/detail`, {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({ teamId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((b) => {
          const team = Array.isArray(b?.data) ? b.data[0] : null;
          const id = team?.tournament?._id || team?.touranmentId;
          return id ? String(id) : null;
        })
        .catch(() => null),
    );
  }
  return teamTournament.get(teamId)!;
};

type Resolved = { themeId: string; tournamentId: string | null } | null;

const useResolved = (page: SitePage, routeTournamentId?: string, teamId?: string): Resolved => {
  const [resolved, setResolved] = useState<Resolved>(null);
  useEffect(() => {
    let cancelled = false;
    setResolved(null);
    (async () => {
      let tournamentId: string | null = null;
      if (page === "tournament") tournamentId = routeTournamentId || null;
      else if (page === "players" || page === "teams") tournamentId = getSelectedTournamentId();
      else if (page === "team") tournamentId = teamId ? await tournamentOfTeam(teamId) : null;

      const themeId = page !== "tournaments" && !tournamentId ? "classic" : await resolvePageTheme(tournamentId);
      if (!cancelled) setResolved({ themeId, tournamentId });
    })();
    return () => { cancelled = true; };
  }, [page, routeTournamentId, teamId]);
  return resolved;
};

const Switch = ({ page, classic: ClassicPage }: { page: SitePage; classic: Classic }) => {
  const params = useParams<{ tournamentId?: string; teamId?: string }>();
  const resolved = useResolved(page, params.tournamentId, params.teamId);
  const preferClassic = usePreferClassic();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);

  useEffect(() => setFailed(false), [page, params.tournamentId, params.teamId]);

  if (!resolved) return null;
  const themed = resolved.themeId !== "classic";

  if (!themed || failed || preferClassic) {
    return (
      <Suspense fallback={null}>
        <ClassicPage />
        {themed && preferClassic && !failed && <BackToThemed />}
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07080c]" />}>
      <ThemedSitePage
        themeId={resolved.themeId}
        page={page}
        tournamentId={resolved.tournamentId}
        teamId={params.teamId}
        onFail={fail}
      />
    </Suspense>
  );
};

const BackToThemed = () => (
  <button
    type="button"
    onClick={() => setPreferClassic(false)}
    className="fixed bottom-3 left-3 z-[900] rounded-full border border-border bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur hover:bg-muted"
  >
    Themed view
  </button>
);

export const TournamentsSwitch = () => <Switch page="tournaments" classic={ClassicTournaments} />;
export const TournamentSwitch = () => <Switch page="tournament" classic={ClassicTournament} />;
export const PlayersSwitch = () => <Switch page="players" classic={ClassicPlayers} />;
export const TeamsSwitch = () => <Switch page="teams" classic={ClassicTeams} />;
export const TeamSwitch = () => <Switch page="team" classic={ClassicTeam} />;
