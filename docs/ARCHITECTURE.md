# CricBid architecture — as built

*Checked against the code on 2026-11-26, branch `sql-migration` @ `43dbb0b`. Describes what
the code does today, not what it should do; the direction for changes is in
[`TARGET_ARCHITECTURE.md`](TARGET_ARCHITECTURE.md). `CLAUDE.md` is the short working guide;
this file has the diagrams and the detail behind it.*

Diagrams are Mermaid (render on GitHub and in most Markdown viewers).

---

## 1. System context

```mermaid
flowchart LR
  subgraph Clients
    W[cricbid.online<br/>frontend/ React 18]
    S[scoring.cricbid.online<br/>scoring/ React 19]
    B[cricbook/ React 19<br/>venue booking]
    O[OBS browser sources<br/>/overlay/:id/*]
  end

  subgraph EC2["EC2 box (ap-south-1)"]
    N[nginx]
    API[Node backend<br/>pm2 server-sql :3002<br/>Express 5 + Socket.io]
    FS[(backend/uploads<br/>local fallback)]
  end

  PG[(Postgres<br/>Prisma)]
  MG[(MongoDB<br/>legacy, 1 consumer)]
  S3[(AWS S3<br/>uploads)]
  META[Meta WhatsApp<br/>Business API]
  GS[Google Sheets API]
  GA[Google OAuth]
  CH[CricHeroes]
  RUN[Assistant runner<br/>AGENT_RUNNER_TOKEN]

  W & S & B & O --> N
  N -- static dist/ --> W
  N -- /api, /socket.io --> API
  API --> PG
  API --> MG
  API --> S3
  API --> FS
  API --> META
  API --> GS
  API --> GA
  API --> CH
  RUN -- /api/agent-request --> API
```

One backend process serves every client. All live state that is not in Postgres lives in
that one process's memory (auction rooms, presence counts, rate-limit counters, team cache),
which is why pm2 runs it with `instances: 1`.

---

## 2. Repository map

| Path | Role |
|---|---|
| `backend/server/index.js` | Boot: Express, Socket.io, `/api`, `/uploads`, restore auctions, crons |
| `backend/routes/` → `controller/` → `services/` → `db/prisma.js` | Strict request layering |
| `backend/sockets/auctionSocket.js` | `/auction` namespace, every auction handler (~1,040 lines) |
| `backend/sockets/scoringSocket.js` | `scoring:<matchId>` rooms on the default namespace |
| `backend/services/auctionStateManager.js` | In-memory auction rooms + `auction_live_state` mirror |
| `backend/services/auctionService.js` | `nextAuctionPlayer` — who may be called next |
| `backend/services/teamService.js` | Budgets, `computeMaxBiddableAmount` |
| `backend/utils/authMiddleware.js` | Session-token auth, `roleMiddleware` |
| `backend/utils/tournamentAccess.js` | `canManage/ViewTournament`, `requireTournamentAccess` |
| `backend/utils/requireVisible.js` + `services/visibilityService.js` | Role-visibility enforcement |
| `backend/jobs/` | `geoCleanup` (daily), `cricHeroesSync` (06:00) |
| `backend/prisma/` | Schema (source of truth) + migrations |
| `backend/models/`, `backend/db/index.js` | Legacy Mongoose — only `whatsappLog` still used |
| `shared/visibility-manifest.json` | Visibility defaults/ceilings/locks, read by both sides |
| `frontend/src/App.tsx` | Route map (44 lazy routes) |
| `frontend/src/pages/workspace/` | Tournament workspace tabs |
| `frontend/src/pages/overlays/` | OBS overlays |
| `frontend/src/lib/{auth,socket,visibility}.ts` | Client auth, socket singleton, `useCan`/`<Gate>` |
| `scoring/`, `cricbook/` | Separate Vite apps, not in the npm workspace |
| `mobile/` | Expo stub |

### API surface (`/api/*`)

| Mount | Area | Notes |
|---|---|---|
| `user` | Login, Google sign-in/link, sessions, user admin | Rate-limited login |
| `tournament`, `team`, `player`, `player-profile` | Core domain | `requireTournamentAccess` on host-reachable writes |
| `auction`, `auction-log` | Auction REST (lists, logs, reports) | Live actions are on the socket |
| `match`, `scoring` | Fixtures and ball-by-ball | Emits to `scoring:<matchId>` |
| `whatsapp` | Templates, logs, sends | |
| `event` | Telemetry, analytics | `user_event` |
| `backup` | Tournament backups | No rows in prod — feature unused |
| `booking` | cricbook | |
| `site-settings`, `visibility` | Site flags, role visibility | Boss-only writes |
| `agent-request` | Assistant queue + runner endpoints | Inert without token |
| `cricheroes` | Link/resolve CricHeroes profiles | |
| `planner` | Owner wishlists via token link | Isolated tables |
| `player-card` | Shareable sold cards | `Player.shareCode` |

---

## 3. Live auction

### 3.1 State and persistence

```mermaid
flowchart LR
  H[socket handlers<br/>auctionSocket.js] -->|mutate| M[(activeAuctions Map<br/>per tournamentId)]
  M -->|persist() debounced 250ms<br/>fire-and-forget| L[(auction_live_state<br/>JSON snapshot)]
  L -->|restoreFromDatabase()<br/>on boot, rows < 12h| M
  H -->|after sold/unsold| P[(player, team,<br/>auction_log, auction_log_bid)]
  H -->|trackEvent| E[(user_event)]
  H -->|recordAuctionActivity| R[(auction_room_session)]
```

The snapshot holds mode, category, current player, bid, leading team, bid history, team
bids and budgets, slabs, `auctioneerUserId` and `presetOrder`. It does **not** hold socket
ids or viewers: after a restart the auctioneer seat is empty until the same user reconnects
and `join` re-seats them via `mayManage`.

Modes: `category` (walk a category), `serial` (walk by serial number), `manual` (host picks
any eligible player). With the `presetRandomOrder` feature on and Random chosen, a shuffled
id list is drawn once and walked by cursor; the host can download it as CSV.

### 3.2 Lifecycle of one lot

```mermaid
sequenceDiagram
  autonumber
  actor Host as Host (auctioneer)
  participant FE as Auction room (frontend)
  participant SK as auctionSocket.js
  participant SM as auctionStateManager
  participant DB as Postgres
  participant WA as WhatsApp
  actor V as Viewers / OBS overlays

  Host->>FE: open /auction/room/:id
  FE->>SK: auction:join {tournamentId} (+ auth.token)
  SK->>SK: mayView? re-seat if same user & mayManage
  SK-->>FE: auction:state, auction:role
  Host->>SK: auction:start {mode, category, sessionToken}
  SK->>SK: mayManage (session token → canManageTournament)
  SK->>DB: load teams, slabs, tournament
  SK->>SM: startAuction + setAuctioneer(socket.id, userId)
  SK-->>V: auction:state
  Host->>SK: auction:selectPlayer {playerId | next}
  SK->>SK: isAuctioneer(socket.id)?
  SK->>DB: nextAuctionPlayer (paymentVerified, unsold, mode/order)
  SK->>SM: selectPlayer
  SK-->>V: auction:playerSelected, auction:state
  loop bidding
    Host->>SK: auction:bid {teamId}
    SK->>SK: isAuctioneer?
    SK->>SM: placeBid (slab increment, max biddable cap)
    SK-->>V: auction:bidPlaced, auction:state
  end
  Host->>SK: auction:sold
  SK->>SM: markSold (clears lot)
  SK-->>V: auction:sold (animation, broadcast FIRST)
  SK->>DB: updatePlayer(sold, teamId, amtSold)
  SK->>DB: refresh team budgets
  SK-->>V: auction:state
  SK->>DB: saveAuctionLog (+ bids)
  SK->>WA: sold message, team summary, budget warning (async)
```

`auction:unsold` follows the same shape without the team/budget writes. `undoBid` pops the
last bid; `updateSlabs` writes `bidIncrementSlabs` to the tournament and the live room;
`resetMode` returns to mode selection; `delete` (host/admin via `mayManage`) ends the room,
clears `auction_live_state` and broadcasts `auction:ended`.

### 3.3 Socket authorisation model

```mermaid
flowchart TD
  A[event arrives] --> B{seat-granting?<br/>start / join re-seat / delete}
  B -- yes --> C[resolveActor: payload token or handshake.auth.token<br/>→ user_session → user]
  C --> D{canManageTournament?}
  D -- no --> X[emit auction:error<br/>audit via trackEvent<br/>seat untouched]
  D -- yes --> S[setAuctioneer socket.id, userId<br/>audit]
  B -- no, per-lot action --> F{isAuctioneer<br/>tournamentId, socket.id?}
  F -- no --> X2[emit auction:error]
  F -- yes --> G[mutate state<br/>attribute to seat's auctioneerUserId]
```

Consequence worth knowing: permission is checked when the seat is granted, not on every
bid. Revoking a host's access or deactivating their account does not remove them from a seat
they already hold until they disconnect or the process restarts.

---

## 4. Authentication and authorisation

### 4.1 Sign-in paths

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant FE as frontend /login
  participant API as /api/user
  participant G as Google
  participant DB as user, user_session

  alt Password
    U->>FE: email + password
    FE->>API: POST /login (rate-limited)
    API->>DB: bcrypt verify, isActive?
    API->>DB: insert user_session (32-byte token, 90 days)
    API-->>FE: sessionToken → localStorage cricbid_session_token
  else Google popup (desktop)
    FE->>G: GIS popup
    G-->>FE: ID token
    FE->>API: POST /google-login
    API->>G: verify ID token (GOOGLE_CLIENT_ID)
    API->>DB: find by googleSub / email; create player or auto-link (Gmail/hd only)
    API-->>FE: sessionToken
  else Google redirect (mobile, GOOGLE_REDIRECT_MODE)
    FE->>G: redirect with nonce stored in tab
    G->>API: POST /google-callback
    API-->>FE: 302 /login#code=one-time
    FE->>API: POST /google-exchange {code, nonce}
    API-->>FE: sessionToken
  end
```

### 4.2 Request authorisation

```mermaid
flowchart LR
  R[HTTP request<br/>x-session-token] --> AM[authMiddleware<br/>token → session → user<br/>isActive, expiry]
  AM --> RM[roleMiddleware<br/>role from DB]
  RM --> RV[requireVisible key<br/>manifest + role_visibility]
  RV --> TA[requireTournamentAccess<br/>every tournament touched]
  TA --> C[controller → service]
```

Layers are optional per route; each route mounts what it needs. Roles: `boss` >
`super_user` > `tournament_host` > `player`; `player` manages nothing. Tournament access is
the host or a `tournament_access` grant; for private tournaments the admin shortcut does not
apply. Visibility is restriction-only — it never grants what `requireTournamentAccess` denies.

Other credentials in the system: `PlayerProfile` mobile auth
(`playerProfileAuthMiddleware.js`), planner bearer links (`/plan/:token`), player-card share
codes, and the Assistant runner token. Known open issues: see
`GOOGLE_AUTH_TEST_PLAN_AND_ROLE_VISIBILITY.md` (R2, R4, R5, R7).

---

## 5. Integrations

| Integration | Code | Trigger | Failure behaviour |
|---|---|---|---|
| WhatsApp (Meta) | `services/whatsappService.js`; logs written to `WhatsappLog` (Postgres), stats still aggregated from **Mongo** | Sold/unsold, team summary, budget warning, post-auction summaries, reminders | Async, logged; never blocks the room |
| Google Sheets | `utils/googleService.js`, `utils/sheetColumns.js` | `googleSheetsSync` feature, export | Logged |
| S3 | `utils/uploadMiddleware.js` | Registration photos, payment proof, logos | Local `uploads/` fallback |
| CricHeroes | `cricHeroesService`, `cricHeroesSyncService`, `jobs/cricHeroesSync.js` | Daily 06:00 if enabled; host resolves ambiguous | Ambiguous matches parked, never guessed |
| Google OAuth | `userService.loginWithGoogle` | Sign-in | Off when `GOOGLE_CLIENT_ID` unset |
| IP geo | `geoService`, `IpGeoCache` | Telemetry | TTL cache, daily cleanup |

---

## 6. Frontend structure

```mermaid
flowchart TD
  App[App.tsx] --> Pub[Public<br/>/, guides, demo, legal,<br/>/register/:id, /team-register/:id,<br/>/c/:code, /plan/:token]
  App --> Ov[Overlays — no chrome<br/>/overlay/:id/camera-hud · fullscreen ·<br/>split-screen · countdown · broadcast]
  App --> Auc[Auction<br/>/auction lobby · /auction/room/:id]
  App --> Ws[Workspace /tournament/:id/manage/*<br/>overview players sheet teams add-player<br/>bulk-upload registration cricheroes whatsapp<br/>schedule auction top-up data backups settings]
  App --> Adm[Admin<br/>/users /bulk-upload /analytics<br/>/assistant /site-settings /site-settings/visibility]
  Ws -. each tab .-> Gate[VisibleRoute / Tab k=page.workspace.*]
  Adm -. guarded .-> Gate
```

Data access is per-page `fetch`/axios against `VITE_API_URL`; the auction room and overlays
share the `/auction` socket singleton (`lib/socket.ts`). Largest files:
`TournamentPlayerSheetSection.tsx` (1,298 lines), `RegistrationConfigDialog.tsx` (1,116),
`PublicPlayerRegistration.tsx` (1,061), `TournamentScheduleSection.tsx` (931), `Auction.tsx`
(823). Home and guide pages are pre-rendered at build for SEO.

---

## 7. Deploy

```mermaid
sequenceDiagram
  autonumber
  participant Mac as Mac (cricbid-deploy skill)
  participant EC2 as EC2 cricbid-v0-sql
  participant GH as GitHub
  participant PM as pm2 server-sql

  Mac->>Mac: branch check: rev-list origin/sql-migration...HEAD
  Mac->>EC2: record rollback SHA
  Mac->>EC2: ship commits (Mac has no GitHub auth)
  EC2->>GH: push sql-migration (deploy key)
  EC2->>EC2: reset to origin/sql-migration
  EC2->>EC2: npm install backend · prisma migrate deploy
  EC2->>EC2: build frontend (+ scoring if changed)
  EC2->>PM: pm2 restart server-sql --update-env
  PM->>PM: boot → restoreFromDatabase()
  Mac->>EC2: curl cricbid.online, check bundle strings
```

The skill is the runbook (`.claude/skills/cricbid-deploy/SKILL.md`), including rollback.
`scripts/deploy-ec2.sh` is older (no branch check, no migrations, builds on the Mac). The
legacy `cricbid-v0` checkout (pm2 `server`, port 3000) is still running but not served.

A restart mid-auction now restores the room; what is lost is the auctioneer's seat (they
must reconnect) and any bids in the last debounce window (~250 ms), since there is no
shutdown flush.

---

## 8. Known design problems

Ranked by risk to a live event. Each has a planned fix in `TARGET_ARCHITECTURE.md`.

1. **Sale is broadcast before it is written.** `auction:sold` goes out, then
   `playerService.updatePlayer` runs; a failure is `console.error`ed and the room moves on.
   Player, budget and log can disagree with what the room saw. The handler also still carries
   a block of stale draft comments about lost bid history.
2. **Per-lot socket actions trust the seat, not the session.** See §3.3.
3. **Single-process state.** Auction rooms, presence, rate limits and caches are in memory;
   no horizontal scaling or zero-downtime restart. No graceful shutdown flush.
4. **`auctionSocket.js` is ~1,040 lines with no middleware**, mixing transport, authz,
   persistence, analytics and notifications. Every new handler re-implements authorisation.
5. **No automated tests** for the backend, including bid caps and `nextAuctionPlayer`.
6. **Legacy Mongo still on the boot path.** `db/index.js` connects at boot and `console.log`s
   `MONGO_DB_URI` (credentials into pm2 logs). `whatsappLogService` is the last consumer:
   it **writes** logs to Postgres but its three **stats aggregations** still query Mongo,
   so WhatsApp stats reflect pre-migration data only, and would throw if Mongo went away.
   `mongoose` and `mongodb` remain dependencies.
7. **Local env points at production** (`backend/.env`, `frontend/.env`).
8. **Three web frontends, two stacks** (React 18 + eslint vs React 19 + oxlint), two outside
   the workspace; scoring/cricbook dev proxies target 3001 while the backend runs on 3002.
9. **Open CORS** (`origin: "*"`) on REST and Socket.io; 50 MB JSON body limit.
10. **`Team.touranmentId`** misspelling baked into the API contract.
11. **Oversized UI files** (§6) and per-page data fetching with no shared client layer.
12. Two deploy paths; root `npm run backend` is broken (`start` script missing).

---

## 9. Docs index

| Doc | Status |
|---|---|
| `ARCHITECTURE.md` (this) | Current |
| `TARGET_ARCHITECTURE.md` | Current — proposal and phased plan |
| `GOOGLE_AUTH_TEST_PLAN_AND_ROLE_VISIBILITY.md` | Current (2026-11-25) |
| `whatsapp-meta-templates.md` | Current reference |
| `MAX_BIDDABLE_AMOUNT_IMPLEMENTATION.md`, `FORMULA_CORRECTION.md` | Current for the formula; read both |
| `MAX_BID_IMPLEMENTATION_README.md`, `CHANGES_SUMMARY.md`, `QUICK_REFERENCE.md`, `TESTING_REPORT.md` | Historical, overlap the two above |
| `SECURITY_TESTING_GUIDE.md`, `USER_MANAGEMENT_FIXES.md` | **Historical** — predate the monorepo and session-token auth; do not follow |
