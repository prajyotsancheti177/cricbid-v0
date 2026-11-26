# CricBid target architecture and phased migration plan

*Proposal, 2026-11-26, against `sql-migration` @ `43dbb0b`. Current state is in
[`ARCHITECTURE.md`](ARCHITECTURE.md); problem numbers below (P1…P12) refer to its §8.
Nothing here has been implemented.*

## Guiding constraints

- **Real auctions run on this system.** A bad change loses money in the room. Every phase
  must ship in small, independently deployable steps, each revertible by redeploying the
  previous SHA, and none may change behaviour seen in a running room without a feature flag.
- **One small team, one EC2 box.** Prefer boring, in-process fixes over new infrastructure.
  No new service is introduced unless a phase cannot be done without it.
- **Schema changes are expand → migrate → contract**, never a rename in one step.
  `prisma migrate deploy` runs on every deploy, so a destructive migration is a production
  incident; every migration must be additive until a separate, later contract step.
- **Deploy outside auction hours.** Check `auction_live_state` (any row < 12 h old) before a
  restart; the deploy skill should refuse by default when one exists.

## Target design in one picture

```mermaid
flowchart TB
  subgraph transport["Transport (thin)"]
    R[REST routes + controllers]
    SKT[auction socket: one file per event group<br/>wrapped by withSeat / withManage middleware]
  end
  subgraph domain["Domain (pure, unit-tested)"]
    AE[auction engine<br/>placeBid · markSold · undo · next player · max bid<br/>no I/O]
  end
  subgraph app["Application services"]
    AS[auctionCommands<br/>authorise → engine → persist (tx) → broadcast → side effects]
    OUT[outbox: whatsapp, sheets, analytics]
  end
  subgraph infra["Infrastructure"]
    PG[(Postgres only)]
    ST[state store interface<br/>memory+PG mirror today · Redis later if ever]
  end
  R --> AS
  SKT --> AS
  AS --> AE
  AS --> PG
  AS --> ST
  AS --> OUT
  OUT --> PG
```

Key ideas:

1. **Persist, then broadcast.** A sale is a single Postgres transaction (player, team budget,
   auction log + bids, live-state snapshot). Only after it commits is `auction:sold` emitted.
   Side effects (WhatsApp, Sheets, analytics) are written to an outbox row in the same
   transaction and sent by a worker loop, so a Meta outage can never block or corrupt a sale.
   Fixes P1.
2. **A pure auction engine.** Move the rules (`placeBid`, increments, max biddable, undo,
   `nextAuctionPlayer` ordering, preset order) into functions that take state and return
   new state plus events, with no sockets or Prisma. This is what gets unit tests first.
   Fixes P4, P5.
3. **Socket middleware instead of hand-rolled checks.** `withManage(handler)` for
   seat-granting events and `withSeat(handler)` for per-lot events. `withSeat` also
   re-validates the seat holder's session against a short cache (e.g. 15 s), so revocation
   or deactivation takes effect mid-auction. Every denial is audited in one place. Fixes P2.
4. **A state-store interface.** Keep the in-memory Map + Postgres mirror, behind
   `get/put/forget/restore`, and add a flush on `SIGTERM`/`SIGINT`. This closes the 250 ms
   loss window now and leaves the door open to Redis if the product ever needs more than one
   process — not before. Fixes most of P3.
5. **Postgres only.** Remove Mongo entirely. Fixes P6.
6. **Safe local development by default.** Local `.env` points at a local database; production
   access is an explicit, separate profile. Fixes P7.

Out of scope on purpose: microservices, a message broker, moving off EC2, merging the three
frontends into one app. They cost more than they return at this scale.

## Phased plan

Each step is one PR/deploy. "Verify" is what proves it before the next step.

### Phase 0 — Safety net (no behaviour change)

| # | Step | Verify |
|---|---|---|
| 0.1 | Stop logging `MONGO_DB_URI` in `db/index.js` | Boot log no longer shows URI; rotate the Mongo password if old logs are retained |
| 0.2 | Local `.env.example` files pointing at local Postgres; move prod values to `.env.production.local` used only by deploy tooling | Fresh checkout + `backend` launch config does not reach prod |
| 0.3 | Add a test runner to `backend/` (`node:test`, no new deps) and a `cricbid_test` reset script | `npm test` runs green in CI-less local use |
| 0.4 | Characterisation tests for `computeMaxBiddableAmount`, slab increments, `placeBid`, `undoBid`, `nextAuctionPlayer` for all three modes and preset order — against current code | Tests pin today's behaviour, including any oddities |
| 0.5 | Socket smoke test: script that boots the backend on the test DB, opens host + viewer sockets, runs join → start → select → bid → sold → unsold | Passes against current code |
| 0.6 | Deploy skill: refuse to restart when a fresh `auction_live_state` row exists unless told to | Dry run against prod reads only |
| 0.7 | Fix root `npm run backend`; point scoring/cricbook proxies at 3002; retire or fix `scripts/deploy-ec2.sh` | Each app runs from its documented command |

### Phase 1 — Live-auction correctness

| # | Step | Verify |
|---|---|---|
| 1.1 | Graceful shutdown: flush pending `auction_live_state` writes on `SIGTERM`/`SIGINT` | Kill during bidding on test DB; restored bid equals last bid |
| 1.2 | Sold/unsold as one Prisma `$transaction` (player, budget, log, bids, snapshot); emit `auction:sold` only after commit; on failure emit `auction:error` and leave the lot open. Behind a `transactionalSale` site setting, default off | Smoke test with injected DB failure: room shows error, nothing half-written |
| 1.3 | Outbox table + in-process worker for WhatsApp/Sheets sends from sales | Meta stubbed failing: sale completes, outbox retries |
| 1.4 | `withSeat` re-validates the session (cached) on per-lot events | Deactivate host mid-test: next bid refused, audited |
| 1.5 | Turn `transactionalSale` on for one small tournament, then all; delete the old path and the stale comments | Two real auctions run clean; logs show no errors |

### Phase 2 — Split the socket layer

| # | Step | Verify |
|---|---|---|
| 2.1 | Extract the pure engine from `auctionStateManager` (state in, state + events out); state manager becomes a thin store | Phase 0 tests unchanged and green |
| 2.2 | `sockets/auction/` folder: `index.js` (namespace, middleware), `room.js` (join/list/delete), `lifecycle.js` (start/resetMode/updateSlabs), `lot.js` (select/bid/undo/sold/unsold) | Smoke test green; no event name or payload changes |
| 2.3 | `withManage` / `withSeat` wrappers; delete per-handler checks | Grep shows no handler calling `isAuctioneer` directly |

Event names and payloads do not change in this phase, so the frontend and overlays need no
release.

### Phase 3 — Remove Mongo

| # | Step | Verify |
|---|---|---|
| 3.1 | Rewrite the three `whatsappLogService` aggregations on Prisma (`groupBy` / raw SQL) | Compare outputs against Mongo for a past tournament (read-only) |
| 3.2 | One-off check that every pre-migration WhatsApp log is in Postgres; backfill if not (ship → dry run → `--confirm`, snapshot first) | Row counts match |
| 3.3 | Remove `db/index.js` from boot, delete `models/`, drop `mongoose`/`mongodb` deps, drop `AUTH_TEST_STUB_MONGO` | Boot with no `MONGO_DB_URI` set |
| 3.4 | Decommission the legacy `cricbid-v0` pm2 app after confirming nginx never references it | Separate, explicitly approved server change |

### Phase 4 — Hardening and contract clean-up

| # | Step | Verify |
|---|---|---|
| 4.1 | CORS allow-list (`cricbid.online`, `scoring.`, `cricbook` host, localhost in dev) for REST and Socket.io; lower JSON limit to what uploads need | OBS overlays and all three apps still connect |
| 4.2 | Close auth test-plan items R2, R4, R5, R7 | Auth harness cases pass |
| 4.3 | Hash session tokens at rest (store SHA-256, compare on lookup); one-time re-login or dual-read window | Existing sessions keep working through the window |
| 4.4 | `touranmentId` → `tournamentId`: add column + dual-write, API returns both, frontend switches, then stop writing old, then drop. Five deploys over weeks | Each step deploys independently; old clients keep working until the last step |

### Phase 5 — Frontend maintainability (lower risk, any time after Phase 0)

| # | Step | Verify |
|---|---|---|
| 5.1 | A typed API client module (`lib/api/`) shared by pages; React Query for caching | Pages migrated one at a time |
| 5.2 | Split the four 900–1,300-line files into section components with no behaviour change | Visual check of each page |
| 5.3 | Align `scoring/` and `cricbook/` tooling (both already React 19 + oxlint); add them to the workspace or document why not | `npm install` at root covers them |
| 5.4 | Decide on `mobile/`: build it or delete the stub | Explicit decision |

## Risks

| Risk | Where | Mitigation |
|---|---|---|
| Transactional sale is slower than fire-and-forget; visible lag on SOLD | 1.2 | Measure on test DB; the transaction is a handful of row writes, expect tens of ms. Flag lets it be turned off mid-event |
| Engine extraction changes a bid rule unnoticed | 2.1 | Phase 0 characterisation tests must exist first; no rule edits in the same PR |
| Session re-validation adds a DB hit per bid | 1.4 | Short in-process cache; one indexed lookup at most every 15 s per seat |
| Mongo stats rewrite gives different numbers | 3.1 | Compare against Mongo before deleting; accept and document real differences |
| Rename migration breaks a cached old frontend bundle | 4.4 | Dual-read/dual-write until a full release cycle has passed |
| CORS allow-list blocks an OBS setup on an unexpected origin | 4.1 | Log rejected origins for a week before enforcing |
| Restart during an auction | all | Phase 0.6 guard; schedule deploys outside events |

## Suggested order and size

Phase 0 and 1 are the ones that protect money in the room; do them first and in order.
Phase 2 depends on 0.4/0.5. Phase 3 is independent after Phase 0 and is the quickest win.
Phases 4 and 5 can interleave with anything else. Roughly: Phase 0 ≈ 1 week, Phase 1 ≈ 1–2
weeks including two observed live auctions, Phase 2 ≈ 1 week, Phase 3 ≈ 2–3 days, Phase 4
spread over a month because of the rename, Phase 5 ongoing.
