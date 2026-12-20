# CricBid

Cricket tournament + player-auction platform. Organizers create a tournament, collect
player/team registrations, run a **live real-time auction** (socket-driven, with OBS
broadcast overlays), then schedule matches and do **ball-by-ball scoring**. A separate,
smaller venue-booking app (`cricbook/`) shares the same backend.

Read this file before exploring. `docs/ARCHITECTURE.md` has the diagrams (auction lifecycle,
auth, deploy) and the module map; `docs/TARGET_ARCHITECTURE.md` is the agreed direction for
refactors. Only open the repo when you need detail neither covers.

*Last checked against the code: 2026-11-26, `sql-migration` @ `43dbb0b`.*

## Layout

| Dir | What | Stack | Dev port |
|---|---|---|---|
| `backend/` | REST API + Socket.io (auction + scoring) | Node CJS, Express 5, Prisma/Postgres | **3002** |
| `frontend/` | Main app: tournaments, workspace, auction room, overlays, player cards, admin | React 18 + Vite + TS, shadcn/ui + Tailwind | 8080 |
| `scoring/` | Scorer app: tournament picker, matches, points, stats, scorer panel | React 19 + Vite + TS, Tailwind, oxlint | 5173 |
| `cricbook/` | Venue/court booking app (Venue, Court, Booking) | React 19 + Vite + TS, Tailwind, oxlint | 5174 |
| `mobile/` | Android app: activity dashboard + notifications, tournaments, auction room | React Native / Expo SDK 54 | 8081 |
| `shared/` | `visibility-manifest.json` (read by backend and frontend) | JSON | |
| `docs/` | Architecture, target design, feature write-ups (see `docs/ARCHITECTURE.md` §9 for which are current) | | |
| `scripts/` | `deploy-ec2.sh` — older deploy script; **use the `cricbid-deploy` skill instead** | | |

Root is an npm workspace of `backend`, `frontend`, `mobile` only — **`scoring` and `cricbook`
are not in it** and need their own `npm install`. `.claude/launch.json` defines the launch
configs (`backend`, `frontend`, `scoring-frontend`, `cricbook-frontend`, `mobile`, plus the
isolated `backend-authtest` / `frontend-authtest` pair); prefer `preview_start` over raw `npm`.

**Port note:** the backend listens on `PORT` from `backend/.env` (3002 locally and in prod).
The `scoring/` and `cricbook/` Vite proxies still target `localhost:3001` — change the proxy
or run the backend with `PORT=3001` when developing them.

## Local development is wired to production — read this first

`backend/.env` `DATABASE_URL` points at the **production** database, and `frontend/.env`
`VITE_API_URL` is `https://cric-bid.com`. Running the local backend or frontend as-is reads
and writes production. For experiments use the isolated local databases (`cricbid_test`,
`cricbid_auth_test` on local Postgres) via the `backend-authtest` launch config, which
overrides the env (dotenv and Vite do not override variables already set in the shell).

## Backend architecture

Strict layering — follow it:

```
routes/*Routes.js  →  controller/*Controller.js  →  services/*Service.js  →  db/prisma.js
```

- Entry: `backend/server/index.js` — mounts `/api`, serves `/uploads`, boots Socket.io
  (`/auction` namespace + scoring rooms on the default namespace), then on listen:
  restores live auctions from `auction_live_state`, starts presence sampling, runs the
  `geoCleanup` cron, schedules the `cricHeroesSync` cron (06:00, no-op unless enabled).
- Router index: `backend/routes/index.js`. Mount paths under `/api`:
  `user, tournament, team, player, player-profile, auction, whatsapp, event, auction-log,
  backup, match, scoring, booking, site-settings, agent-request, cricheroes, planner,
  player-card, visibility`.
- **Responses**: always via `backend/utils/index.js` → `sendSuccess(res, code, msg, data)` /
  `sendError(...)`. Shape is `{ success, message, data }`. Don't hand-roll `res.json`.
- Config: `backend/config/index.js` reads `backend/.env` (`PORT`, `MONGO_DB_URI`,
  `META_API_KEY`, `GOOGLE_CLIENT_ID`, `APP_URL`, `GOOGLE_REDIRECT_MODE`, `AGENT_RUNNER_TOKEN`).
  Prisma reads `DATABASE_URL` directly; S3, Google service account and CricHeroes flags are
  read where used.
- Single process by design: pm2 `instances: 1`. Live auction state is per-process memory,
  so do not cluster the backend without first moving that state (see target design).

### Data layer

`backend/prisma/schema.prisma` is the source of truth; `db/prisma.js` is the shared
singleton (`@prisma/adapter-pg` + `pg.Pool`, WASM driver-adapter mode — no native engine).
Migrations live in `backend/prisma/migrations/` and are applied on deploy with
`prisma migrate deploy`. **Write all new code against Prisma.**

Legacy Mongo is nearly gone but not removed:
- `db/index.js` still `mongoose.connect`s at boot (and logs the URI — see target design).
- The only live Mongoose consumer is `services/whatsappLogService.js`: it writes logs to
  Postgres, but its three stats `aggregate`s still read `models/whatsappLog` in Mongo.
  Everything else in `backend/models/` is dead; don't add to it.
- IDs are `String` — old Mongo ObjectId hex values were carried over, new rows get `cuid()`.

Models by area:
- **Identity/access:** `User`, `UserSession`, `TournamentAccess`, `RoleVisibility`, `SiteSettings`
- **Tournament:** `Tournament`, `Team`, `TeamBudgetTopup`, `Player`, `PlayerChange`,
  `PlayerProfile`, `RegistrationError`, `TournamentBackup`
- **Auction:** `AuctionLiveState`, `AuctionLog` + `AuctionLogBid`, `AuctionRoomSession`,
  `TeamPlanner` + `PlannerPick`
- **Scoring:** `Match`, `Innings`, `BallEvent`, `BatsmanInnings`, `BowlerInnings`,
  `Partnership`, `FallOfWicket`
- **Integrations/telemetry:** `WhatsappLog`, `WhatsappIncoming`, `CricHeroesLink`,
  `CricHeroesStat`, `UserEvent`, `IpGeoCache`, `AgentRequest`
- **Booking (cricbook):** `Venue`, `Court`, `Booking`

**Known wart:** `Team.touranmentId` is misspelled in the DB and API contract (and the
controller file is `touranmentController.js`). Deliberate — do not "fix" it casually; it
would break the frontend. The target design has a staged plan for it.

`Tournament` carries JSON blobs: `categoryBasePrices`, `bidIncrementSlabs`,
`registrationFormConfig`, `features` (per-tournament flags: whatsappNotifications,
obsOverlays, publicPlayerRegistration, publicTeamRegistration, googleSheetsSync, dataExport,
presetRandomOrder, …), `whatsappConfig`, `playerSheetConfig`.

### Live auction (the core feature)

- `backend/sockets/auctionSocket.js` (~1,040 lines) — namespace **`/auction`**, all handlers.
- `backend/services/auctionStateManager.js` — in-memory `Map` keyed by `tournamentId`, one
  live session per tournament, **mirrored to `auction_live_state`** (debounced 250 ms,
  fire-and-forget) and **restored on boot** (rows older than 12 h are dropped). The
  auctioneer's socket is not restored; the same user re-claims the seat on reconnect.
- `backend/services/auctionService.js` — `nextAuctionPlayer`, the gate deciding who can be
  called (`paymentVerified`, unsold/unauctioned, category, preset order).
- Modes: `category`, `manual`, **`serial`**. Optional **preset random order**
  (`presetOrder` in state, behind the `presetRandomOrder` feature, off by default): a
  shuffled list drawn once, walked by cursor, downloadable as CSV by the host.
- Bid increments come from `bidIncrementSlabs` (`{ minBid, maxBid, increment }`).
- Inbound events (`auction:` prefix): `join`, `list`, `start`, `selectPlayer`, `bid`,
  `undoBid`, `sold`, `unsold`, `updateSlabs`, `resetMode`, `delete`.
  Outbound: `state`, `role`, `bidPlaced`, `undoBid`, `playerSelected`, `sold`, `unsold`,
  `ended`, `list`, `viewerCount`, `info`, `error`. Plus `overlay:layout_change` for OBS.
- On `sold`: state is cleared, `auction:sold` is broadcast **first**, then the player row,
  team budgets, `AuctionLog`, and WhatsApp messages are written. A failed DB write after the
  broadcast is only logged today — see target design §risks.
- "Max biddable amount" is a real formula with history — `computeMaxBiddableAmount` in
  `teamService.js`; read `docs/MAX_BIDDABLE_AMOUNT_IMPLEMENTATION.md` and
  `docs/FORMULA_CORRECTION.md` before touching bid-cap logic.

### Other backend subsystems

- **Scoring:** `matchService` / `scoringService`; `scoringController` emits `scoring:ball` /
  `scoring:undo` to room `scoring:<matchId>` (`sockets/scoringSocket.js`, default namespace).
- **Owner planner** (`/api/planner`, page `/plan/:token`): per-team ranked wishlists. Isolated
  on purpose — reads Team/Player/Tournament, writes only its own two tables.
- **Player cards** (`/api/player-card`, pages `/c/:code`, `/card/:code`): shareable sold cards
  linked from the WhatsApp sold message; `Player.shareCode`.
- **Assistant** (`/api/agent-request`, page `/assistant`): a queue of typed requests; an
  external runner (authenticated by `AGENT_RUNNER_TOKEN`, `utils/runnerAuth.js`) plans, a
  human approves, the runner executes. Inert when the token is unset.
- **Booking** (`/api/booking`) serves `cricbook/`. Slot grid anchored to IST.
- **Site settings / visibility** (`/api/site-settings`, `/api/visibility`).
- **Telemetry:** `eventService.trackEvent` → `user_event`; `presenceService` live counts;
  `geoService` + `IpGeoCache`.
- **Activity feed** (`/api/activity`, admin-only): `activityService` shapes the domain
  events already in `user_event` — `tournament_created`, `team_created`, `player_created`
  (tagged `public_form` vs manual), `auction_started/ended`, `auction_player_sold`
  (carries `finalPrice`) — into a feed, and computes auction spend, top sale, team
  purses and registration counts. Nothing new is instrumented; the events were always
  written and simply had no reader. `activityBus.publish` is called from
  `eventService.trackEvent` beside `alertService.onEvent` and fans out to the
  **`activity` socket room** (default namespace, `sockets/activitySocket.js`), which
  checks boss/super_user on join. High-volume events are deliberately excluded —
  `auction_bid_placed` alone was 9,631 rows in 90 days.

  The purse figures also flag **limit breaches**, because the auction enforces neither:
  `computeMaxBiddableAmount` is advisory and `placeBid` never rejects an over-cap bid,
  and squad size is unchecked. Both have happened in production (one team 100 Pts over
  its purse, four teams at 11 players against a limit of 10).

### Integrations

- **WhatsApp** via Meta Business API (`services/whatsappService.js`; templates in
  `docs/whatsapp-meta-templates.md`). Sends player sold (with card link) / unsold, team
  purchase summary, budget warning, post-auction player and owner summaries, and auction
  reminder broadcasts; gated by `features.whatsappNotifications`. Incoming messages land in
  `WhatsappIncoming`.
- **Google Sheets** sync (`utils/googleService.js` + `utils/sheetColumns.js` — one column plan
  drives headers and rows).
- **S3** uploads (`utils/uploadMiddleware.js`, multer-s3, local fallback to `backend/uploads/`).
- **CricHeroes** (`cricHeroesService` fetch, `cricHeroesSyncService` matching — auto-links
  only on a single unambiguous candidate; `jobs/cricHeroesSync.js` daily cron).
- **IP geolocation** with a TTL cache + daily cleanup cron.

## Frontend (`frontend/`)

- `src/App.tsx` is the route map — read it first for any UI question. Routes are lazy-split.
- Alias `@/` → `frontend/src`.
- API base: `src/config/apiConfig.ts` → `VITE_API_URL`, defaulting to `https://cric-bid.com`.
- Socket: `src/lib/socket.ts` singleton connecting to `${baseUrl}/auction`, sending the session
  token in `auth.token`. Hooks: `useAuctionSocket.ts`, `useOverlaySocket.ts`.
- Auth client: `src/lib/auth.ts` (localStorage keys `cricbid_session_token`,
  `cricbid_player_token`). Visibility: `src/lib/visibility.ts` (`useCan`, `<Gate>`, `VisibleRoute`).
- Route groups:
  - public: `/`, `/demo`, `/guides`, `/guides/:slug`, `/guide-videos`, legal pages,
    `/register/:tournamentId`, `/team-register/:tournamentId`, player cards, `/plan/:token`
  - **OBS overlays** (standalone, no navbar, used as browser sources):
    `/overlay/:tournamentId/{camera-hud, fullscreen, split-screen, countdown, broadcast}`
  - auction: `/auction` (lobby), `/auction/room/:tournamentId`
  - **tournament workspace** `/tournament/:tournamentId/manage/*` (`src/pages/workspace/`):
    overview, players, sheet, teams, add-player, bulk-upload, registration, cricheroes,
    whatsapp, schedule, auction, top-up, data, backups, settings — each wrapped in a
    visibility `Tab`
  - admin: `/users`, `/bulk-upload`, `/analytics`, `/assistant`, `/site-settings`,
    `/site-settings/visibility`
- Homepage and guide pages are pre-rendered at build (`src/prerender/`) for SEO.
- `src/components/ui/` is generated shadcn/ui — don't hand-edit; regenerate. Import Select
  from `components/form/select.tsx`, not `components/ui/select`.
- Scaffolded by Lovable (`lovable-tagger` in dev mode).

## Scoring app (`scoring/`)

Independent from `frontend/` — React 19, Vite, oxlint, plain `fetch` in `src/lib/api.ts`
against a relative `/api` (Vite proxy, see port note). Routes: `/` tournament picker,
`/t/:tid/{matches,points,stats}`, `/match/:matchId/:tab` match centre, `/login`, and the
protected `/schedule-builder` and `/score/:matchId`. Backs onto `/api/match` and
`/api/scoring`. Deployed at `scoring.cric-bid.com`.

## Android app (`mobile/`)

Expo SDK 54, React Native 0.81, TypeScript. Built and sideloaded **locally** — there is
no EAS account and no Firebase project.

- Entry `App.tsx`: bottom tabs (Activity, Tournaments, Live, Account) inside a native
  stack (tournament/team/player detail, auction room), gated on `AuthProvider`.
- `src/lib/api.ts` — `post()` and `get()` against `/api`, session token in
  `x-session-token`, `{ success, message, data }` unwrapped. `API_BASE` defaults to
  `https://cric-bid.com`; override with `EXPO_PUBLIC_API_URL`.
- `src/lib/socket.ts` — two sockets: the auction one on `/auction`, and
  `getActivitySocket()` on the **default** namespace for the `activity` room.
- `src/lib/notifications.ts` — **local** notifications raised by an
  `expo-background-task` poll of `/api/activity/feed`, not remote push. Android decides
  when that runs and the floor is ~15 minutes, so a milestone arrives within about a
  quarter of an hour rather than instantly. Only milestones and record-beating sales
  notify; ordinary sales and registrations never do. While the app is open the socket
  makes all of this moot.
  Instant push would need FCM — a Firebase project, `google-services.json` and a server
  key. The server hook already exists (`activityBus.publish`), so only the transport is
  missing.

**Build and install** (Android SDK at `~/Library/Android/sdk`, Java 17, no Android Studio
needed):

```bash
cd mobile && npx expo prebuild --platform android && cd android && ./gradlew assembleRelease
```

`/android` and `/ios` are gitignored generated folders — `prebuild --clean` is safe.
Release is signed with the generated debug keystore, which is fine for sideloading and
not fine for Play.

**Dependency trap:** `@expo/vector-icons` declares `expo-font` as a *peer* (`>=14.0.4`)
with no hard dependency, so npm auto-installs the newest match — 58.x — which hoists over
Expo 54's `expo-font@14`. Autolinking then reads a publication block with no `version`
field and Gradle fails with *"Field 'version' is required ... Publication"*. Keeping
`expo-font` as an explicit dependency pinned to the SDK's version is what holds the
dedupe. `expo install --fix` does **not** catch this.

## Auth — read before touching anything security-adjacent

**REST is authenticated by session token.** The old spoofable `x-user-id` scheme is gone.
Full flow diagram: `docs/ARCHITECTURE.md` §4.

- `backend/utils/authMiddleware.js` authenticates by **session token** — a 32-byte random
  value in the `user_session` table (90-day expiry), sent as `x-session-token` (or
  `x-player-token`, the same token). `req.userId` always comes from the token. A body's
  `userId` is still read by some services for business logic but **establishes nothing
  about identity**. `isActive` is checked on every request.
- `roleMiddleware` checks the role **read from the database** for that session.
- Login (`userService.loginUser`) verifies the password (bcrypt), refuses inactive accounts,
  and is rate-limited. Sessions are per device; `/api/user/sessions` and `/logout-all` exist.
- Roles: `boss`, `super_user`, `tournament_host`, `player` (`Role` enum). `MANAGING_ROLES`
  (the first three) is the line that matters; **`player` can manage nothing**.
  Bootstrap: `scripts/createBossUser.js`.
- Tournament-level permission is `canManageTournament` / `canViewTournament` in
  `utils/tournamentAccess.js`: the host, or a `tournament_access` grant (granted hosts get
  the same controls as the creator). For a **private** tournament the boss/super_user
  shortcut deliberately does **not** apply. `requireTournamentAccess` checks **every**
  tournament a request touches: the claimed id plus the real tournament of any `playerId`,
  `teamId`, `teamAId`/`teamBId`, `topupId`, `matchId` or `matches[]`. Mount it on any new
  route a `tournament_host` can reach, after any multer middleware. Never record a body
  `userId` as the actor; use `req.userId`.
- **Role visibility** (page `/site-settings/visibility`, API `/api/visibility`, boss-only to
  change): which roles see each admin page, workspace tab and action. Source of truth is
  `shared/visibility-manifest.json` (defaults, a per-role **ceiling** no override can exceed,
  locks; no ceiling may contain `player`); boss overrides live in `role_visibility`.
  Frontend: `useCan` / `<Gate>` / `VisibleRoute`. Backend: `requireVisible(key)` after the
  role guard for entries marked `enforced` (403 `FEATURE_HIDDEN`). A new admin page or tab
  needs a manifest entry plus a route guard; it is restriction-only and never replaces
  `requireTournamentAccess`.
- Google sign-in (`userService.loginWithGoogle`): a first sign-in creates a `player`.
  Auto-link to an existing admin account happens only for Gmail or Workspace (`hd`)
  addresses; otherwise `LINK_REQUIRES_PASSWORD`. Popup on desktop; redirect mode on mobile
  (`GOOGLE_REDIRECT_MODE`) never signs in at the callback: it issues a one-time `#code=`
  that `/login` exchanges with the tab's nonce (`/google-exchange`). Open issues from the
  test plan (R2 mobile token key mismatch, R4, R5, R7) are listed in
  `docs/GOOGLE_AUTH_TEST_PLAN_AND_ROLE_VISIBILITY.md`. Test harness:
  `backend/scripts/auth-test/` (local DB only; §9–10 of that doc).
- `PlayerProfile` has its own mobile-based auth path (`playerProfileAuthMiddleware.js`).
- Planner links (`/plan/:token`) and player cards are bearer-token/share-code URLs, not
  sessions.

### The socket layer is the one that bit us

`sockets/auctionSocket.js` has no middleware, so each handler authorises itself. A
player-role account once conducted three results in a live auction because the handlers
took `userId` straight from the event payload and the permission check was skippable.

How it works now: `resolveActor` / `mayManage` resolve the session token (payload or
`handshake.auth.token`) and check `canManageTournament` at **seat-granting** actions
(`start`, `join` re-seat, `delete`). Per-lot actions (`selectPlayer`, `bid`, `undoBid`,
`sold`, `unsold`, `updateSlabs`, `resetMode`) check only that **this socket holds the
seat** (`isAuctioneer(tournamentId, socket.id)`); attribution uses the seat's
`auctioneerUserId`, never a payload id.

**Rules for anything added there:** grant or re-grant the seat only through `mayManage`;
never authorise on a payload `userId`; check permission **before** mutating state, never
after; never let a failed check clear the auctioneer seat; and audit the attempt via
`eventService.trackEvent`, because pm2 logs rotate.

The auctioneer seat empties on every restart and on any auctioneer disconnect, so "the seat
is free" is a normal condition, not proof that the claimant is the host.

## Conventions

- Backend is **CommonJS** (`require`), frontends are **ESM + TypeScript**.
- Backend has **no test suite** (`npm test` exits 1). Verify by running the server against a
  local test database, never production.
- `git log` uses conventional commits (`feat:`, `fix:`, `perf:`, `chore:`, with scopes).
- Secrets live in `.env` files, gitignored. Never commit `backend/.env` or `backups/`.

## Running

```bash
cd backend && node ./server/index.js
```
```bash
npm run frontend
```
```bash
cd scoring && npm run dev
```

Note: root `npm run backend` calls `npm run start`, which `backend/package.json` does not
define (it has `start:dev`), so use the command above or the `backend` launch config.

## Production — verified on the box 2026-08-02

### The domain moved on 2026-12-20

The site is **`cric-bid.com`**. `cricbid.online` was not expiring (it runs to
2027-12-16) — the move was for renewal cost.

`cricbid.online` and `scoring.cricbid.online` now **301 to the new hostnames**,
path preserved, one hop. Keep that domain renewed: it carries the search
ranking and every link already handed out — OBS browser sources saved inside
organisers' installs, WhatsApp template buttons, player-card share codes. The
301 is what keeps those working, and a 301 needs the domain alive.

Two things in `sites-available/cricBid` are deliberate and easy to undo:

- The redirect sits inside `location /`, **not** at server level. A top-level
  `return 301` short-circuits location matching, including the one certbot
  injects for the ACME challenge, so the cert could never renew — and an
  expired cert turns every `https://` link in circulation into a certificate
  warning rather than a redirect.
- `/api` and `/socket.io` still **proxy** on the old hostnames rather than
  redirecting. Meta delivers the WhatsApp webhook by POST to
  `/api/whatsapp/incoming/webhook`, and webhook senders generally do not follow
  redirects; a 301 also turns POST into GET.

All four files in `sites-enabled/` are symlinks now. `cricBid` used to be a
standalone real file that had drifted from its `sites-available` copy, so
editing `sites-available/cricBid` changed nothing live. That is fixed.


**There are multiple checkouts on the EC2 server. Only one is live.** Getting this
wrong means deploying to a directory nobody is serving, or restarting the wrong app.

Host: `ubuntu@ec2-13-234-118-199.ap-south-1.compute.amazonaws.com`

| | **LIVE — the website** | Legacy — do not touch |
|---|---|---|
| Directory | `/home/ubuntu/cricBid/cricbid-v0-sql` | `/home/ubuntu/cricBid/cricbid-v0` |
| PM2 app | `server-sql` | `server` |
| Port | **3002** | 3000 |
| Branch | **`sql-migration`** (not `main`) | — |
| Stack | Postgres/Prisma | legacy Mongo |
| nginx | serves it | **no config references it** |

nginx serves the built assets directly out of the live repo — there is no separate
web root, so a rebuild is all that's needed:

- `cric-bid.com` → `cricbid-v0-sql/frontend/dist`
- `scoring.cric-bid.com` → `cricbid-v0-sql/scoring/dist` — **the scoring app is
  deployed too.** It is not in the npm workspace, so it needs its own
  `npm install && npm run build`; easy to forget.
- `/api` and `/socket.io/` → `localhost:3002`
- Whether `cricbook/` is served is **not verified** — `scripts/deploy-ec2.sh` can build it,
  the deploy skill does not. Check nginx on the box before assuming either way.

Server-only state, never overwrite: `backend/.env`, `frontend/.env`,
`backend/uploads/`. Never run `git clean` on the server — it would delete uploads.

**Production tracks `sql-migration`, and `main` is far behind it.** Check
`git rev-list --left-right --count origin/sql-migration...HEAD` before deploying;
if the left number is non-zero you would roll the live site backwards.

A restart no longer loses a running auction outright: state is restored from
`auction_live_state`, but the auctioneer must reconnect to re-take the seat, and up to
~250 ms of the newest bids can be lost (no flush on shutdown).

**To deploy, use the `cricbid-deploy` skill** (`.claude/skills/cricbid-deploy/`),
which encodes all of the above plus verification and rollback. Config and the SSH
key live in `.claude/deploy.env` and `.claude/cricBid.pem` (both gitignored).
`scripts/deploy-ec2.sh` predates it (no branch check, no migrations) — don't use it.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
