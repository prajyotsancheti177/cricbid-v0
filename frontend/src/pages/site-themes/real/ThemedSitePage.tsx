import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MotionConfig, useReducedMotion } from "framer-motion";
import apiConfig from "@/config/apiConfig";
import { getSessionToken, getStoredUser, jsonAuthHeaders } from "@/lib/auth";
import { useManagedTournaments } from "@/lib/managedTournaments";
import { isConductedAWeekAgoOrEarlier, shouldMaskPlayer } from "@/lib/privacyUtils";
import { useSiteSettings } from "@/lib/siteSettings";
import { claimThemedChrome, setPreferClassic } from "@/lib/siteTheme";
import { setSelectedTournamentId } from "@/lib/tournamentUtils";
import { trackEvent } from "@/lib/eventTracker";
import type { SitePage, SitePlayer } from "../contract";
import { buildHelpers } from "../kit";
import { useSiteTheme } from "../registry";
import {
  buildSiteData,
  featureOn,
  pickFeatured,
  type ApiPlayer,
  type ApiTeam,
  type ApiTournament,
  type RawSiteData,
  type TournamentFigures,
} from "./adapters";

/**
 * A real public page (/tournaments, /tournament/:id, /players, /teams,
 * /team/:id) drawn by a site theme, with live data.
 *
 * The theme gets the same props as in the /site-themes preview; only the data
 * and the navigation are real. Fetching, privacy (see adapters.ts) and photo
 * masking happen here. On any failure to load, `onFail` hands the page back
 * to the classic version.
 */

const MANAGING_ROLES = ["boss", "super_user", "tournament_host"];

const post = async <T,>(path: string, body: unknown): Promise<T> => {
  const res = await fetch(`${apiConfig.baseUrl}${path}`, {
    method: "POST",
    headers: jsonAuthHeaders(),
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.success === false) throw new Error(json?.message || `HTTP ${res.status}`);
  return json.data as T;
};

const viewerBody = () => {
  const user = getStoredUser();
  return { userId: user?._id, userRole: user?.role || "guest" };
};

const fetchList = () => post<ApiTournament[]>("/api/tournament/all", {}).then((d) => (Array.isArray(d) ? d : []));
const fetchTournament = (tournamentId: string) => post<ApiTournament>("/api/tournament/detail", { tournamentId, ...viewerBody() });
const fetchPlayers = (tournamentId: string) =>
  post<ApiPlayer[]>("/api/player/all", { touranmentId: tournamentId }).then((d) => (Array.isArray(d) ? d : []));
const fetchTeams = (tournamentId: string) =>
  post<Array<{ teams?: ApiTeam[] }>>("/api/team/all", { touranmentId: tournamentId }).then((d) => d?.[0]?.teams || []);
const fetchFigures = (ids: string[]) =>
  ids.length ? post<Record<string, TournamentFigures>>("/api/site-theme/summary", { tournamentIds: ids }).catch(() => ({})) : Promise.resolve({});

const loadTournamentScope = async (tournamentId: string) => {
  const [tournament, players, teams, figures] = await Promise.all([
    fetchTournament(tournamentId),
    fetchPlayers(tournamentId),
    fetchTeams(tournamentId),
    fetchFigures([tournamentId]),
  ]);
  return { tournament, players, teams, figures };
};

const loadRaw = async (page: SitePage, tournamentId: string | null, teamId?: string): Promise<RawSiteData> => {
  if (page === "tournaments") {
    const list = await fetchList();
    const figures = await fetchFigures(list.map((t) => String(t._id)));
    const featured = pickFeatured(list, figures);
    if (!featured) return { tournaments: [], figures, tournament: null, players: [], teams: [] };
    const [players, teams] = await Promise.all([fetchPlayers(String(featured._id)), fetchTeams(String(featured._id))]);
    return { tournaments: list, figures, tournament: featured, players, teams };
  }
  if (!tournamentId) throw new Error("No tournament");
  const scope = await loadTournamentScope(tournamentId);
  return { tournaments: [scope.tournament], figures: scope.figures, tournament: scope.tournament, players: scope.players, teams: scope.teams, teamId };
};

interface Props {
  themeId: string;
  page: SitePage;
  /** The page's tournament; null on the tournament list. */
  tournamentId: string | null;
  /** The team page's team. */
  teamId?: string;
  onFail: () => void;
}

const ThemedSitePage = ({ themeId, page, tournamentId, teamId, onFail }: Props) => {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const motionOn = !reduced;
  const { module, loading: themeLoading } = useSiteTheme(themeId);
  const { settings, loading: settingsLoading } = useSiteSettings();
  const { canManage } = useManagedTournaments();
  const [raw, setRaw] = useState<RawSiteData | null>(null);
  const [selected, setSelected] = useState<SitePlayer | null>(null);

  // The theme draws its own header: the site navbar steps aside.
  useEffect(() => claimThemedChrome(), []);

  useEffect(() => {
    let cancelled = false;
    setRaw(null);
    setSelected(null);
    loadRaw(page, tournamentId, teamId)
      .then((r) => { if (!cancelled) setRaw(r); })
      .catch(() => { if (!cancelled) onFail(); });
    return () => { cancelled = true; };
  }, [page, tournamentId, teamId, onFail]);

  useEffect(() => {
    window.scrollTo(0, 0);
    // As the classic tournament page does, so /players and /teams follow it.
    if (page === "tournament" && tournamentId) setSelectedTournamentId(tournamentId);
  }, [page, tournamentId, teamId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const subjectId = raw?.tournament ? String(raw.tournament._id) : null;
  const managesKnown = canManage(subjectId);
  const manages = managesKnown === true;

  // A tournament that hides its registered players shows the public the
  // classic page's "Player list hidden" notice rather than a themed list.
  useEffect(() => {
    if (page === "players" && raw?.tournament && managesKnown === false && !featureOn(raw.tournament, "showRegisteredPlayers")) onFail();
  }, [page, raw, managesKnown, onFail]);
  const data = useMemo(() => (raw ? buildSiteData(raw, { manages }) : null), [raw, manages]);

  // Female-player masking, as in the classic pages. While the site setting
  // is still loading, mask: a photo shown and then blurred has already been seen.
  const maskingEligible =
    (settingsLoading || settings.maskFemalePlayers) && isConductedAWeekAgoOrEarlier(raw?.tournament?.createdAt);

  const currentId = data?.tournament._id || tournamentId || "";
  const title = data?.tournament.name;

  const goTournament = useCallback(
    (id?: string) => {
      const target = id || currentId;
      if (!target) return navigate("/tournaments");
      const name = data?.tournaments.find((t) => t._id === target)?.name;
      trackEvent("tournament_view", { tournamentId: target, tournamentName: name }, target);
      setSelectedTournamentId(target);
      navigate(`/tournament/${target}`);
    },
    [currentId, data, navigate],
  );

  const helpers = useMemo(() => {
    const base = buildHelpers(
      {
        tournaments: () => navigate("/tournaments"),
        tournament: goTournament,
        players: () => {
          if (!currentId) return;
          setSelectedTournamentId(currentId);
          trackEvent("players_view", { tournamentId: currentId }, currentId);
          navigate("/players");
        },
        teams: () => {
          if (!currentId) return;
          setSelectedTournamentId(currentId);
          trackEvent("teams_view", { tournamentId: currentId }, currentId);
          navigate("/teams");
        },
        team: (id?: string) => {
          const target = id || data?.team._id;
          if (!target) return;
          if (currentId) setSelectedTournamentId(currentId);
          navigate(`/team/${target}`);
        },
      },
      setSelected,
    );
    return {
      ...base,
      photoUrl: (p: Parameters<typeof base.photoUrl>[0]) => (shouldMaskPlayer(p, maskingEligible) ? null : base.photoUrl(p)),
      // The same room the workspace's "Start auction" opens; the host claims
      // the seat there, and the server checks they may.
      auction: {
        open: (id: string) => {
          setSelectedTournamentId(id);
          trackEvent("auction_room_open", { tournamentId: id, from: "themed_page" }, id);
          navigate(`/auction/room/${id}`);
        },
        canHost: (id: string) => canManage(id) === true,
      },
    };
  }, [navigate, goTournament, currentId, data, maskingEligible, canManage]);

  const Page = module
    ? { tournaments: module.Tournaments, tournament: module.Tournament, players: module.Players, teams: module.Teams, team: module.Team }[page]
    : null;

  const role = getStoredUser()?.role;
  const offerClassic = page === "tournaments" ? Boolean(role && MANAGING_ROLES.includes(role)) : manages;

  if (!data || themeLoading || !Page) {
    return <div className="min-h-screen bg-[#07080c]" aria-busy="true" aria-label={title ? `Loading ${title}` : "Loading"} />;
  }

  return (
    <MotionConfig reducedMotion={motionOn ? "never" : "always"}>
      <Page
        key={`${themeId}-${page}-${currentId}-${teamId || ""}`}
        data={data}
        helpers={helpers}
        selectedPlayer={selected}
        motionOn={motionOn}
      />
      <SitePill offerClassic={offerClassic} signedIn={Boolean(getSessionToken())} />
    </MotionConfig>
  );
};

/**
 * The way back to the rest of the site, since the navbar is hidden: home,
 * sign in, and for hosts the classic page with their tools.
 */
const SitePill = ({ offerClassic, signedIn }: { offerClassic: boolean; signedIn: boolean }) => (
  <nav
    aria-label="CricBid"
    className="fixed bottom-3 left-3 z-[900] flex items-center gap-0.5 rounded-full border border-white/15 bg-black/75 p-1 text-[12px] font-medium text-white shadow-lg backdrop-blur"
    style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
  >
    <Link to="/" className="rounded-full px-3 py-1.5 hover:bg-white/15">CricBid</Link>
    {!signedIn && (
      <Link to="/login" className="rounded-full px-3 py-1.5 hover:bg-white/15">Sign in</Link>
    )}
    {offerClassic && (
      <button
        type="button"
        onClick={() => setPreferClassic(true)}
        className="rounded-full px-3 py-1.5 hover:bg-white/15"
        title="Show the plain page with your host tools"
      >
        Classic view
      </button>
    )}
  </nav>
);

export default ThemedSitePage;
