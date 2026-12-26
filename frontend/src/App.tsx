import { Suspense, lazy, useEffect } from "react";
import { useThemedChrome } from "@/lib/siteTheme";
import { toast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams, useLocation } from "react-router-dom";
import RouteMeta from "@/components/seo/RouteMeta";
import NormalizePath from "@/components/NormalizePath";
import { AnimatePresence, motion } from "framer-motion";
import { Navbar } from "./components/layout/Navbar";
import AnalyticsTracker from "./components/AnalyticsTracker";

/**
 * Eager: the pages scripts/prerender.mjs writes real markup for.
 *
 * main.tsx mounts with createRoot, not hydrateRoot, so React discards the
 * container's contents on its first commit. A lazy route commits `null` first
 * and only paints once its chunk has arrived, which would wipe the
 * pre-rendered markup and leave these pages blank for a network round trip —
 * the opposite of what pre-rendering them was for. They stay in the entry
 * chunk so the takeover is instant.
 */
import DemoPage from "./pages/demo/DemoPage";
import GuidesPage from "./pages/guides/GuidesPage";
import GuideClipPage from "./pages/guides/GuideClipPage";
import Home from "./pages/Home";

/**
 * Everything else is split out and fetched when its route is first opened.
 *
 * The entry bundle used to carry all 47 screens — the auction room, the OBS
 * overlays, the whole management workspace, and Leaflet, recharts, jspdf and
 * html2canvas behind them — so a visitor to the landing page downloaded the
 * admin analytics map before it could paint.
 *
 * None of these routes is pre-rendered, so there is no server markup for a
 * Suspense fallback to destroy.
 */
const GuideVideosPage = lazy(() => import("./pages/guides/GuideVideosPage"));
// The room a tournament gets (classic or broadcast) is chosen by the boss; the
// switch resolves it and lazy-loads only that room.
const AuctionRoomSwitch = lazy(() => import("./pages/AuctionRoomSwitch"));
// The five public tournament pages: classic, or the page theme the boss chose
// (Site Settings). Each switch lazy-loads only the version it renders.
const TournamentsSwitch = lazy(() => import("./pages/site-themes/real/SitePageSwitch").then((m) => ({ default: m.TournamentsSwitch })));
const TournamentSwitch = lazy(() => import("./pages/site-themes/real/SitePageSwitch").then((m) => ({ default: m.TournamentSwitch })));
const PlayersSwitch = lazy(() => import("./pages/site-themes/real/SitePageSwitch").then((m) => ({ default: m.PlayersSwitch })));
const TeamsSwitch = lazy(() => import("./pages/site-themes/real/SitePageSwitch").then((m) => ({ default: m.TeamsSwitch })));
const TeamSwitch = lazy(() => import("./pages/site-themes/real/SitePageSwitch").then((m) => ({ default: m.TeamSwitch })));
const LiveAuctionLobby = lazy(() => import("./pages/LiveAuctionLobby"));
const Teams = lazy(() => import("./pages/Teams"));
const Players = lazy(() => import("./pages/Players"));
const PlayerRegistration = lazy(() => import("./pages/PlayerRegistration"));
const PublicPlayerRegistration = lazy(() => import("./pages/PublicPlayerRegistration"));
const PublicTeamRegistration = lazy(() => import("./pages/PublicTeamRegistration"));
const AddPlayer = lazy(() => import("./pages/AddPlayer"));
const TournamentManagement = lazy(() => import("./pages/TournamentManagement"));
const TournamentWorkspace = lazy(() => import("./pages/workspace/TournamentWorkspace"));
const TournamentOverview = lazy(() => import("./pages/workspace/TournamentOverview"));
const TournamentRegistrationSection = lazy(() => import("./pages/workspace/TournamentRegistrationSection"));
const TournamentAuctionSection = lazy(() => import("./pages/workspace/TournamentAuctionSection"));
const TournamentSettingsSection = lazy(() => import("./pages/workspace/TournamentSettingsSection"));
const TournamentWhatsAppSection = lazy(() => import("./pages/workspace/TournamentWhatsAppSection"));
const TournamentCricHeroesSection = lazy(() => import("./pages/workspace/TournamentCricHeroesSection"));
const TournamentScheduleSection = lazy(() => import("./pages/workspace/TournamentScheduleSection"));
const TournamentDataSection = lazy(() => import("./pages/workspace/TournamentDataSection"));
const TournamentPlayerSheetSection = lazy(() => import("./pages/workspace/TournamentPlayerSheetSection"));
const TournamentBackupsSection = lazy(() => import("./pages/workspace/TournamentBackupsSection"));
const TournamentTopUpSection = lazy(() => import("./pages/workspace/TournamentTopUpSection"));
const UserManagement = lazy(() => import("./pages/UserManagement"));
const BulkUpload = lazy(() => import("./pages/BulkUpload"));
const Analytics = lazy(() => import("./pages/analytics/AnalyticsPage"));
const AssistantRequests = lazy(() => import("./pages/AssistantRequests"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CameraHudOverlay = lazy(() => import("./pages/overlays/CameraHudOverlay"));
const SplitScreenOverlay = lazy(() => import("./pages/overlays/SplitScreenOverlay"));
const CountdownOverlay = lazy(() => import("./pages/overlays/CountdownOverlay"));
const CustomOverlay = lazy(() => import("./pages/overlay-builder/CustomOverlay"));
const OverlayBuilder = lazy(() => import("./pages/overlay-builder/Builder"));
const OverlayBuilderSection = lazy(() => import("./pages/overlay-builder/OverlayBuilderSection"));
// Fullscreen and strip follow the tournament's room choice (classic or broadcast).
const OverlayLookSwitch = lazy(() => import("./pages/OverlayLookSwitch"));
// Theme review: a pretend auction per theme, no server involved.
const ThemeGallery = lazy(() => import("./pages/auction-themes/ThemeGallery"));
const ThemePreview = lazy(() => import("./pages/auction-themes/ThemePreview"));
const SiteThemeGallery = lazy(() => import("./pages/site-themes/SiteThemeGallery"));
const SiteThemePreview = lazy(() => import("./pages/site-themes/SiteThemePreview"));
const OwnerPlanner = lazy(() => import("./pages/OwnerPlanner"));
const PlannerLinks = lazy(() => import("./pages/PlannerLinks"));
const PlayerCard = lazy(() => import("./pages/PlayerCard"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const DeleteAccount = lazy(() => import("./pages/DeleteAccount"));
const SiteSettingsPage = lazy(() => import("./pages/SiteSettings"));
const RoleVisibilityPage = lazy(() => import("./pages/RoleVisibility"));

import { SiteSettingsProvider } from "@/lib/siteSettings";
import { clearSession, getSessionToken, installSessionExpiryHandler, useCurrentUser } from "@/lib/auth";
import { useVisibility, VISIBILITY_MANIFEST, type ResourceKey } from "@/lib/visibility";

const queryClient = new QueryClient();

// Redirect component for malformed WhatsApp URLs
const TournamentRedirect = () => {
  const { tournamentId } = useParams();
  return <Navigate to={`/tournament/${tournamentId}`} replace />;
};

// Protected Route Component - for admin features
// Installed before anything renders, so the very first failed request signs out.
installSessionExpiryHandler();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = localStorage.getItem("isAuthenticated") === "true";

  // A session from before tokens existed looks signed in but cannot prove it:
  // the flag is set, there is no token, and every API call comes back 401. That
  // reads as "the app is broken" rather than "please sign in again", so treat
  // it as signed out and clear it.
  if (isAuthenticated && !getSessionToken()) {
    clearSession();
    return <Navigate to="/login" replace />;
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

/**
 * For screens that manage a tournament.
 *
 * Being signed in is not enough now that anyone can sign in with Google and
 * land as a `player`. A player reaching the management workspace saw a real UI
 * they had no business seeing.
 *
 * The server enforces this too — this only keeps the wrong screen off theirs.
 */
const MANAGING_ROLES = ["boss", "super_user", "tournament_host"];
const ADMIN_ROLES = ["boss", "super_user"];

/**
 * A route only certain roles may open.
 *
 * Being signed in is not a permission. Everyone who signs in with Google is a
 * `player`, so every admin screen needs to say which roles it is for — a player
 * reaching tournament management, bulk upload or site analytics saw a real UI
 * that was never theirs.
 *
 * The server enforces the same rules; this only keeps the wrong screen off
 * their device.
 */
const RoleRoute = ({ allow, children }: { allow: string[]; children: React.ReactNode }) => {
  const { user, ready } = useCurrentUser();

  // Wait for the server's answer before turning anyone away. The stored role is
  // a snapshot from sign-in, so somebody promoted since then would otherwise be
  // bounced off a screen they now have every right to open.
  if (!ready) return null;

  if (!allow.includes(String(user?.role || ""))) {
    return <NotForYourRole />;
  }
  return <>{children}</>;
};

/**
 * Sends someone off a screen their role cannot use, and says so. A silent
 * bounce to /tournaments read as the link being broken.
 */
const NotForYourRole = ({ to = "/tournaments", description = "That page is for tournament organisers. Ask an administrator if you need access." }: { to?: string; description?: string }) => {
  useEffect(() => {
    toast({ title: "Not available for your account", description });
  }, [description]);
  return <Navigate to={to} replace />;
};

/**
 * A screen a boss can switch off per role on the Role visibility page.
 *
 * Sits inside the role guards, never instead of them: those say who could
 * ever open it, this says whether the boss currently lets them. Waits for the
 * answer rather than bouncing someone on a stale one.
 *
 * @param fallback - where to send someone it is switched off for
 */
const VisibleRoute = ({ k, fallback = "/tournaments", children }: { k: ResourceKey; fallback?: string; children: React.ReactNode }) => {
  const { ready, can } = useVisibility();
  if (!ready) return null;
  if (!can(k)) {
    return <NotForYourRole to={fallback} description={`${VISIBILITY_MANIFEST.resources[k].label} is turned off for your account. Ask an administrator if you need it.`} />;
  }
  return <>{children}</>;
};

/** A workspace tab: switched off means back to the workspace's Overview. */
const Tab = ({ k, children }: { k: ResourceKey; children: React.ReactNode }) => (
  <VisibleRoute k={k} fallback="..">{children}</VisibleRoute>
);

const ManageRoute = ({ children }: { children: React.ReactNode }) => (
  <RoleRoute allow={MANAGING_ROLES}>{children}</RoleRoute>
);

// Page transition wrapper — fades + slides each route in
const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -6 }}
    transition={{ duration: 0.25, ease: "easeOut" }}
  >
    {children}
  </motion.div>
);

// Layout with Navbar
const AppLayout = () => {
  const location = useLocation();
  // A themed tournament page brings its own header.
  const themed = useThemedChrome();
  return (
    <>
      {!themed && <Navbar />}
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </AnimatePresence>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <SiteSettingsProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteMeta />
        <NormalizePath />
        <AnalyticsTracker />
        <div className="min-h-screen bg-background text-foreground">
          {/* fallback={null} rather than a spinner: an OBS overlay is a
              transparent browser source over a live camera feed, and a
              centred spinner would be composited into the broadcast. */}
          <Suspense fallback={null}>
          <Routes>
            {/* Standalone pages — no navbar */}
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/delete-account" element={<DeleteAccount />} />
            {/* Landing Page - Standalone (No Navbar) */}
            <Route path="/" element={<Home />} />
            {/* Product demo — marketing page, standalone like the landing page */}
            <Route path="/demo" element={<DemoPage />} />
            {/* How-to clip library */}
            <Route path="/guides" element={<GuidesPage />} />
            {/* Unlisted: not linked anywhere, noindex — preview of the exported videos */}
            <Route path="/guide-videos" element={<GuideVideosPage />} />
            <Route path="/guides/:slug" element={<GuideClipPage />} />
            <Route path="/register/:tournamentId" element={<PublicPlayerRegistration />} />
            
            {/* Public Team Registration Page - Standalone */}
            <Route path="/team-register/:tournamentId" element={<PublicTeamRegistration />} />

            {/* Overlay Routes — No Navbar, standalone for OBS Browser Source */}
            <Route path="/overlay/:tournamentId/camera-hud" element={<CameraHudOverlay />} />
            <Route path="/overlay/:tournamentId/fullscreen" element={<OverlayLookSwitch layout="fullscreen" />} />
            <Route path="/overlay/:tournamentId/split-screen" element={<SplitScreenOverlay />} />
            {/* Pre-show holding card: "Auction is starting in MM:SS" */}
            <Route path="/overlay/:tournamentId/countdown" element={<CountdownOverlay />} />
            {/* Television-style bottom strip, for a full-bleed camera feed */}
            <Route path="/overlay/:tournamentId/broadcast" element={<OverlayLookSwitch layout="strip" />} />
            {/* A layout from the overlay builder, found by its random key. */}
            <Route path="/overlay/custom/:key" element={<CustomOverlay />} />

            {/* Auction theme review — unlisted, noindex, demo data only */}
            <Route path="/auction-themes" element={<ThemeGallery />} />
            <Route path="/auction-themes/:themeId/:view" element={<ThemePreview />} />
            <Route path="/site-themes" element={<SiteThemeGallery />} />
            <Route path="/site-themes/:themeId/:page" element={<SiteThemePreview />} />

            {/* Shareable player card — public by design, opened from the sold
                WhatsApp message. /c/ is the short form printed on the image;
                the /tournament/... form is what the approved WhatsApp button
                produces, since its base URL is fixed on the Meta dashboard. */}
            <Route path="/c/:code" element={<PlayerCard />} />
            <Route path="/card/:code" element={<PlayerCard />} />
            <Route path="/tournament/:tournamentId/card/:code" element={<PlayerCard />} />

            {/* Owner auction planner — standalone, token in the URL, no navbar.
                Read-only on the auction; it can never emit an auction event. */}
            <Route path="/plan/:token" element={<OwnerPlanner />} />

            {/* Overlay builder editor: full screen, no navbar. Same guards as the workspace. */}
            <Route
              path="/tournament/:tournamentId/overlay-builder/:layoutId"
              element={
                <ProtectedRoute>
                  <ManageRoute>
                    <VisibleRoute k="page.workspace.overlayBuilder"><OverlayBuilder /></VisibleRoute>
                  </ManageRoute>
                </ProtectedRoute>
              }
            />

            {/* App Routes - With Navbar */}
            <Route element={<AppLayout />}>
              <Route path="/tournaments" element={<TournamentsSwitch />} />
              <Route path="/tournament/:tournamentId" element={<TournamentSwitch />} />
              <Route path="/players" element={<PlayersSwitch />} />
              <Route path="/teams" element={<TeamsSwitch />} />
              <Route path="/team/:teamId" element={<TeamSwitch />} />
              {/* Host-side planner links; not linked from the workspace yet. */}
              <Route path="/tournament/:tournamentId/planner-links" element={<PlannerLinks />} />
              <Route path="/register" element={<PlayerRegistration />} />
              <Route path="/register/public/:tournamentId" element={<PublicPlayerRegistration />} />
              <Route
                path="/add-player"
                element={
                  <ProtectedRoute>
                    <ManageRoute>
                      <VisibleRoute k="page.addPlayer"><AddPlayer /></VisibleRoute>
                    </ManageRoute>
                  </ProtectedRoute>
                }
              />

              {/* Login Route */}
              <Route path="/login" element={<Login />} />

              {/* Protected Routes - Login required */}
              <Route
                path="/tournaments/manage"
                element={
                  <ProtectedRoute>
                    <ManageRoute>
                      <VisibleRoute k="page.manageTournaments"><TournamentManagement /></VisibleRoute>
                    </ManageRoute>
                  </ProtectedRoute>
                }
              />
              {/* Tournament Workspace - per-tournament management hub */}
              <Route
                path="/tournament/:tournamentId/manage"
                element={
                  <ProtectedRoute>
                    <ManageRoute>
                      <TournamentWorkspace />
                    </ManageRoute>
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="overview" replace />} />
                <Route path="overview" element={<Tab k="page.workspace.overview"><TournamentOverview /></Tab>} />
                <Route path="players" element={<Tab k="page.workspace.players"><Players /></Tab>} />
                <Route path="sheet" element={<Tab k="page.workspace.sheet"><TournamentPlayerSheetSection /></Tab>} />
                <Route path="teams" element={<Tab k="page.workspace.teams"><Teams /></Tab>} />
                <Route path="add-player" element={<Tab k="page.workspace.addPlayer"><AddPlayer /></Tab>} />
                <Route path="bulk-upload" element={<Tab k="page.workspace.bulkUpload"><BulkUpload /></Tab>} />
                <Route path="registration" element={<Tab k="page.workspace.registration"><TournamentRegistrationSection /></Tab>} />
                <Route path="cricheroes" element={<Tab k="page.workspace.cricheroes"><TournamentCricHeroesSection /></Tab>} />
                <Route path="whatsapp" element={<Tab k="page.workspace.whatsapp"><TournamentWhatsAppSection /></Tab>} />
                <Route path="schedule" element={<Tab k="page.workspace.schedule"><TournamentScheduleSection /></Tab>} />
                <Route path="auction" element={<Tab k="page.workspace.auction"><TournamentAuctionSection /></Tab>} />
                <Route path="overlay-builder" element={<Tab k="page.workspace.overlayBuilder"><OverlayBuilderSection /></Tab>} />
                <Route path="top-up" element={<Tab k="page.workspace.topUp"><TournamentTopUpSection /></Tab>} />
                <Route path="data" element={<Tab k="page.workspace.data"><TournamentDataSection /></Tab>} />
                <Route path="backups" element={<Tab k="page.workspace.backups"><TournamentBackupsSection /></Tab>} />
                <Route path="settings" element={<Tab k="page.workspace.settings"><TournamentSettingsSection /></Tab>} />
              </Route>

              {/* Public Auction Routes */}
              <Route path="/auction" element={<LiveAuctionLobby />} />
              <Route path="/auction/room/:tournamentId" element={<AuctionRoomSwitch />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute>
                    <RoleRoute allow={ADMIN_ROLES}>
                      <VisibleRoute k="page.users"><UserManagement /></VisibleRoute>
                    </RoleRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bulk-upload"
                element={
                  <ProtectedRoute>
                    <ManageRoute>
                      <VisibleRoute k="page.bulkUpload"><BulkUpload /></VisibleRoute>
                    </ManageRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <RoleRoute allow={ADMIN_ROLES}>
                      <VisibleRoute k="page.analytics"><Analytics /></VisibleRoute>
                    </RoleRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <RoleRoute allow={ADMIN_ROLES}>
                      <VisibleRoute k="page.assistant"><AssistantRequests /></VisibleRoute>
                    </RoleRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/site-settings"
                element={
                  <ProtectedRoute>
                    <RoleRoute allow={ADMIN_ROLES}>
                      <VisibleRoute k="page.siteSettings"><SiteSettingsPage /></VisibleRoute>
                    </RoleRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/site-settings/visibility"
                element={
                  <ProtectedRoute>
                    <RoleRoute allow={ADMIN_ROLES}>
                      <VisibleRoute k="page.visibility"><RoleVisibilityPage /></VisibleRoute>
                    </RoleRoute>
                  </ProtectedRoute>
                }
              />

              {/* Redirect for malformed WhatsApp URLs */}
              <Route path="/tournament/:placeholder/:tournamentId" element={<TournamentRedirect />} />

              {/* 404 Route */}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          </Suspense>
        </div>
      </BrowserRouter>
    </TooltipProvider>
    </SiteSettingsProvider>
  </QueryClientProvider>
);

export default App;
