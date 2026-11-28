# Playin Backend: Live Cricket, Cricket Betting & Casino

Fastify 5 + TypeScript service that:

- **ingests live cricket data** from CricketData.org (or a mock feed) on a quota-aware schedule,
- **runs a cricket betting book**: it creates markets, prices them, suspends them, takes bets and settles them automatically from the feed,
- **serves the casino ledger**: coin balances, refill requests, admin tools and live Roulette / Andar Bahar tables,
- **authenticates users** with signed session cookies shared with the Next.js frontend (`g_frontend`),
- optionally blends in an **ML win-probability model** (`ml/ipl-win-predictor`) for IPL chases.

Postgres (via Prisma) is the source of truth for users, coins, bets and matches. Redis holds the live feed cache, odds boards, pub/sub for the real-time stream, and the daily API-call counter.

---

## Contents

1. [Architecture](#architecture)
2. [Quick start (local development)](#quick-start-local-development)
3. [The ML model (IPL win predictor)](#the-ml-model-ipl-win-predictor)
4. [Environment variables](#environment-variables)
5. [npm scripts](#npm-scripts)
6. [Project structure](#project-structure)
7. [How it works](#how-it-works)
8. [API reference](#api-reference)
9. [Deployment](#deployment)
10. [Troubleshooting](#troubleshooting)
11. [Known limitations](#known-limitations)

---

## Architecture

```
                      ┌──────────────────────────── g_frontend (Next.js, :3001) ────────────────────────────┐
 Browser ───────────► │ own routes: /api/casino/{auth,balance,presence,roulette/*,andar-bahar/*,winners,     │
 (cookie:             │             admin/users,admin/user/:id,admin/allot-coins,admin/live-games,me/*},     │
  playin_session)     │             /api/matches/today, /api/match/:id                                       │
                      │ everything else under /api/casino/*, /api/cricket/*, /api/matches/* is proxied ──┐   │
                      └──────────────────────────────────────────────────────────────────────────────────┼───┘
                                                                                                         ▼
 CricketData.org ◄── poll ── IngestionWorker ──► BettingEngine ──► Postgres  ◄──── g_backend (Fastify, :4001)
   (quota-aware)               │                    │   ▲                              routes: casino, cricket-betting,
                               ▼                    ▼   │ settle/void                  matches (+ SSE)
                             Redis  ◄── pub/sub ── odds board / settlement events ──► GET /api/matches/:id/events
                               ▲
 ml/ipl-win-predictor (FastAPI, :8765) ◄── POST /predict (T20 IPL chases only, optional)
```

- **Both apps share the same Postgres database.** `prisma/schema.prisma` here is the master copy. After changing it, copy it to `g_frontend/prisma/` and run `prisma db push` once.
- **The frontend proxies to this service** through Next.js rewrites (`g_frontend/next.config.mjs`, `BACKEND_URL`). Next's own route handlers take priority. The casino endpoints that live only here are `/api/casino/play`, `/api/casino/user/request-coins` and `/api/casino/admin/requests`, plus all of `/api/cricket/*`.
- **The live SSE stream** (`/api/matches/:id/events`) is reached directly at `NEXT_PUBLIC_REALTIME_URL`, because Next's proxy can buffer event streams.

---

## Quick start (local development)

### 1. Prerequisites

| Tool | Version | Used for |
|---|---|---|
| Node.js | 20+ | the server |
| Docker | any recent | local Postgres and Redis |
| [uv](https://docs.astral.sh/uv/) | 0.4+ | the ML model's Python environment (optional) |
| CricketData.org API key | free tier is 100 calls/day | live match data (or use `CRICKET_PROVIDER=mock`) |

### 2. Start Postgres and Redis

The defaults in `src/config.ts` expect Postgres on **5433** and Redis on **6379**:

```bash
docker run -d --name livecricket-postgres -e POSTGRES_USER=cricket -e POSTGRES_PASSWORD=cricket_secret -e POSTGRES_DB=livecricket -p 5433:5432 -v livecricket_pgdata:/var/lib/postgresql/data --restart unless-stopped postgres:15-alpine
```

```bash
docker run -d --name livecricket-redis -p 6379:6379 --restart unless-stopped redis:7-alpine
```

Redis is required. Without it the worker can't store the feed, matches are never saved and no betting markets appear.

### 3. Configure

```bash
cp .env.example .env
```

At minimum, check these in `.env`:

```dotenv
DATABASE_URL="postgresql://cricket:cricket_secret@localhost:5433/livecricket?schema=public"
REDIS_URL="redis://localhost:6379"
CRICKET_PROVIDER="cricketdata"          # or "mock" for offline development
CRICKET_API_KEYS="<your-key>"           # comma-separated; keep keys out of git and out of the frontend
PROVIDER_DAILY_BUDGET=100               # must match your plan's daily limit (free tier = 100)
AUTH_SECRET="<48+ random chars>"        # same value as g_frontend AUTH_SECRET
IPL_PREDICTOR_URL="http://127.0.0.1:8765"   # empty to disable the ML model
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 4. Install, create tables, seed

```bash
npm install
```

```bash
npx prisma db push
```

```bash
npm run seed
```

The seed creates three **development** accounts, with passwords stored as bcrypt hashes. Change or remove them for any shared deployment.

| User ID | Password | Role | Coins |
|---|---|---|---|
| `admin` | `admin123` | ADMIN | 999,999 |
| `vip_player` | `pass123` | USER | 3,400 |
| `rahul_luck` | `pass123` | USER | 0 (with a pending refill request) |

If you are upgrading a database that still has plaintext passwords, see [Password migration](#password-migration).

### 5. Run

```bash
npm run dev
```

The server listens on `http://localhost:4001`, and `GET /health` reports status and Redis connectivity. On startup the worker fetches matches immediately; after that it follows the [polling budget](#data-ingestion-and-the-api-quota).

Optionally, in a second terminal, start the ML model (see the [next section](#the-ml-model-ipl-win-predictor)):

```bash
npm run predictor
```

Then start the frontend (`g_frontend`, `npm run dev`, port 3001) with `BACKEND_URL=http://localhost:4001` and the same `AUTH_SECRET`.

> **Windows:** stop `npm run dev` before running `prisma db push` or `prisma generate`. A running server locks Prisma's query engine DLL, and generate fails with `EPERM: operation not permitted, rename …query_engine-windows.dll.node`.

---

## The ML model (IPL win predictor)

`ml/ipl-win-predictor/` contains a scikit-learn logistic-regression pipeline (`pipe.pkl`) trained on IPL ball-by-ball data. It predicts the chasing team's win probability.

| File | Purpose |
|---|---|
| `api.py` | **FastAPI JSON service used by the backend**: `GET /health`, `POST /predict` |
| `app.py` | Streamlit demo UI (not used by the backend) |
| `pipe.pkl` | the trained pipeline |
| `requirements.txt` | pinned dependencies (see below) |

### Setup (once)

`pipe.pkl` was saved with **scikit-learn 1.5.1** and can only be loaded with that version. scikit-learn 1.5.1 has no builds for Python 3.13+, so the model gets its own Python 3.12 virtual environment:

```bash
cd ml/ipl-win-predictor
uv venv --python 3.12 .venv
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
```

On macOS/Linux use `.venv/bin/python` instead of `.venv/Scripts/python.exe`. `.venv/` is git-ignored.

### Run

```bash
npm run predictor
```

This starts uvicorn on `127.0.0.1:8765`. Port 8000 is often taken by other local tools, so 8765 is used instead; if you change it, update `IPL_PREDICTOR_URL`.

```bash
curl -X POST http://127.0.0.1:8765/predict -H "Content-Type: application/json" -d "{\"batting_team\":\"Mumbai Indians\",\"bowling_team\":\"Chennai Super Kings\",\"city\":\"Mumbai\",\"target\":180,\"score\":95,\"balls_bowled\":66,\"wickets_out\":3}"
```

The response is `{"batting_team_win": 0.6158, "bowling_team_win": 0.3842}`. Unsupported teams or cities return 422.

### How the backend uses it

`src/betting/mlPredictor.ts` calls the model only when **all** of these hold:

- the match is a live **T20**, in the **2nd innings**, with 1–119 balls bowled;
- both teams map to one of the **8 IPL franchises** the model knows, and the venue city is in its city list;
- `IPL_PREDICTOR_URL` is set.

The result is blended into the Match Winner price as `ML_PREDICTOR_WEIGHT × model + (1 − weight) × resource model` (default weight 0.6). Results are cached for 60 s, and the client has a `ML_PREDICTOR_TIMEOUT_MS` timeout and a circuit breaker. If the model is down, slow, or the match isn't covered, the engine silently uses its resource-based model alone. The model is therefore **optional**, and betting works without it.

---

## Environment variables

All variables are validated at startup by `src/config.ts` (zod). The process exits if a value is invalid.

### Server and infrastructure

| Variable | Default | Notes |
|---|---|---|
| `BACKEND_PORT` | `4001` | **The port the server actually listens on** (`src/index.ts`). `PORT` is parsed but not used for `listen`. |
| `HOST` | `0.0.0.0` | |
| `NODE_ENV` | `development` | `production` enables Secure cookies and requires `AUTH_SECRET` |
| `DATABASE_URL` | `postgresql://cricket:cricket_secret@localhost:5433/livecricket?schema=public` | shared with the frontend |
| `REDIS_URL` | `redis://localhost:6379` | required |
| `WEB_ORIGIN` | `http://localhost:3001` | CORS: origins allowed to send credentials (comma-separated) |
| `FRONTEND_URL` | empty | additional credentialed CORS origin(s) |
| `INGESTION_ENABLED` | `true` | `false` disables the worker **and** the betting engine (no markets, no settlement) |

### Authentication

| Variable | Default | Notes |
|---|---|---|
| `AUTH_SECRET` | dev fallback | ≥ 32 chars, HMAC key for session tokens. **Must equal the frontend's `AUTH_SECRET`.** Required when `NODE_ENV=production`. |

`ADMIN_TOKEN` / `x-admin-token` is **no longer used**. Admin endpoints require an ADMIN session.

### Cricket data provider

| Variable | Default | Notes |
|---|---|---|
| `CRICKET_PROVIDER` | `cricketdata` | `cricketdata` \| `mock` \| `roanuz` \| `sportradar`. Roanuz and Sportradar are stubs. |
| `CRICKET_API_KEYS` | empty | comma-separated CricketData keys. When one hits its daily limit, the next is used. |
| `CRICKET_API_KEY`, `CRICKET_DATA_API_KEY` | empty | single-key alternatives |
| `PROVIDER_DAILY_BUDGET` | `300` | **Set to your plan's real daily limit** (free tier = `100`). The poll schedule is planned from it. |
| `PROVIDER_SAFETY_MARGIN` | `0.8` | fraction of the budget the worker allows itself (keeps a reserve) |
| `POLL_INTERVAL_LIVE_MS` | `2000` | lower bound on the live poll interval |
| `POLL_INTERVAL_MS` | `2000` | lower bound used by detail pollers (non-CricketData providers) |

### ML model

| Variable | Default | Notes |
|---|---|---|
| `IPL_PREDICTOR_URL` | empty | e.g. `http://127.0.0.1:8765`. Empty disables the model. |
| `ML_PREDICTOR_WEIGHT` | `0.6` | 0–1 blend weight |
| `ML_PREDICTOR_TIMEOUT_MS` | `2500` | per-request timeout |

### Betting

| Variable | Default | Meaning |
|---|---|---|
| `BETTING_MARGIN_PREMATCH` | `0.05` | house overround before the match |
| `BETTING_MARGIN_INPLAY` | `0.07` | overround in play |
| `BETTING_MARGIN_OVER` | `0.08` | overround on over-by-over markets |
| `BETTING_MIN_STAKE` / `BETTING_MAX_STAKE` | `10` / `50000` | coins per bet |
| `BETTING_MAX_PAYOUT` | `500000` | max return of a single bet |
| `BETTING_MAX_MARKET_LIABILITY` | `2000000` | new bets on an outcome are refused beyond this house exposure |
| `BETTING_LIABILITY_SCALE` / `BETTING_MAX_SKEW` | `200000` / `0.1` | prices shade against the heavily backed side, up to 10% at 200k net exposure |
| `BETTING_MAX_FEED_AGE_MS` | `240000` | in-play markets suspend when the feed is older than 4 min |
| `BETTING_EVENT_COOLDOWN_MS` | `20000` | suspension after a wicket, a new innings or a status change |
| `BETTING_PREMATCH_CLOSE_MS` | `2100000` | pre-match-only markets (toss) close 35 min before start |

---

## npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | `tsx watch src/index.ts`: dev server with reload on source changes (`.env` changes need a restart) |
| `npm run build` | `prisma generate && tsc` → `dist/` |
| `npm start` | `node dist/index.js` |
| `npm run seed` | creates the dev admin and players (`scripts/seed-casino.ts`) |
| `npm run auth:hash-passwords` | one-pass migration of plaintext passwords to bcrypt (idempotent) |
| `npm run predictor` | starts the ML model API on `127.0.0.1:8765` |
| `npm run prisma:push` | `prisma db push` (sync schema to the database) |
| `npm run prisma:generate` | regenerate the Prisma client |

---

## Project structure

```
g_backend/
├── prisma/schema.prisma          # master DB schema (copy to g_frontend/prisma after edits)
├── scripts/
│   ├── seed-casino.ts            # dev accounts + sample casino history
│   └── hash-passwords.ts         # plaintext → bcrypt migration
├── ml/ipl-win-predictor/         # Python model service (api.py, pipe.pkl, requirements.txt)
└── src/
    ├── index.ts                  # Fastify bootstrap, CORS, health, worker + engine start, shutdown
    ├── config.ts                 # env validation
    ├── db.ts / redis.ts          # Prisma client; Redis clients + key names (RedisKeys)
    ├── auth/session.ts           # session tokens, cookies, password hashing, login throttle, preHandlers
    ├── routes/
    │   ├── casino.ts             # login/logout/me, admin, coin requests, /play, live tables, presence
    │   ├── cricket-betting.ts    # odds board, place/list bets, admin market controls
    │   └── matches.ts            # today/live lists, snapshot, stats, SSE events
    ├── worker/match-ingestion.ts # polling loop, quota planning, Postgres persistence, settlement sweep
    ├── betting/
    │   ├── bettingEngine.ts      # per-match lock, market lifecycle, repricing, board publishing
    │   ├── markets.ts            # market catalogue: which markets exist, pricing inputs, settle rules
    │   ├── pricing.ts / oddsEngine.ts  # projections, margin + liability skew, Redis liability cache
    │   ├── settlement.ts         # idempotent settle / void with payouts and refunds
    │   ├── betService.ts         # bet placement (validation, atomic debit, idempotency) and history
    │   ├── snapshot.ts           # provider data → BettingSnapshot
    │   └── mlPredictor.ts        # client for the ML model
    ├── providers/                # CricketData adapter (+ key rotation, quota guard, circuit breaker), mock, stubs
    ├── analytics/win-probability.ts  # resource-based win-probability model
    ├── stats/                    # head-to-head / venue / form queries over the Hist* tables
    └── realtime/pubsub.ts        # Redis pub/sub helpers for SSE
```

---

## How it works

### Data ingestion and the API quota

`MatchIngestionWorker` (`src/worker/match-ingestion.ts`) drives everything.

1. **Each poll** makes one `currentMatches` call, which returns live, today's upcoming and recently finished matches. The result is written to Redis (`matches:today`, `matches:live:list`), upserted into Postgres (`Team`, `Series`, `Match`), and passed to the betting engine.
2. **The poll schedule is planned from the budget:**
   - **Usable budget:** `PROVIDER_DAILY_BUDGET × PROVIDER_SAFETY_MARGIN`. The worker counts its calls per UTC day in Redis (`provider:calls:YYYY-MM-DD`) and logs each one to `ProviderCallLog`.
   - **While a match is live:** 70% of the remaining calls are spread over an 8-hour window, and the interval is never shorter than `POLL_INTERVAL_LIVE_MS`. With a 100/day key that works out to roughly one poll every 10–20 minutes.
   - **When nothing is live:** 30% of the remaining calls are spread over 16 hours, with the interval kept between 5 and 40 minutes.
3. **Settlement sweep:** every 15 minutes, matches with open markets that started more than 3 hours ago and have dropped out of `currentMatches` are fetched individually (`match_info`, at most 2 calls per sweep). This stops their bets staying open.
4. **API failures never produce fake data.** When the quota is used up, a key is rejected or the network fails, the provider throws. The worker logs the error, reports it in `matches:today:meta`, and in-play markets suspend as `FEED_STALE` until data returns. The bundled sample responses (`providers/cricketdata/__fixtures__`) are only served in the explicit `useOfflineFixturesOnly` mode, which is off.
5. **Match status:** a result in the status text (`"X won by …"`, `tied`, `drawn`, `conceded`) marks a match completed, even while CricketData's `matchEnded` flag still says false. That flag often lags by a long time.

The CricketData free tier provides score summaries only (runs, wickets and overs per innings), not ball-by-ball data.

### Betting engine

`BettingEngine` (`src/betting/bettingEngine.ts`) processes each feed snapshot under a per-match lock:

1. **Create markets** that should exist (`marketSpecs` in `markets.ts`). They start `SUSPENDED` until priced.
2. **Evaluate** each open market and decide one of: OPEN with probabilities, SUSPEND with a reason, SETTLE with a winning outcome, or VOID.
3. **Price:** model probabilities get the phase margin, then a liability skew against heavily backed outcomes (`oddsEngine.ts`).
4. **Publish** the odds board to Redis (`cricket:<matchId>:board`) and the `cricket:<matchId>:odds` channel, which the SSE stream forwards.

A 5-second housekeeping tick re-evaluates tracked matches (upcoming ones once a minute), so markets still suspend on a stale feed and close at start time even between polls.

**Markets (T20 and ODI only):**

| Market | Outcomes | Open | Settles |
|---|---|---|---|
| Match Winner | Team A / Team B | pre-match and in play; suspends when one side is > 98.5% | on the result. A tie, no result or abandonment is **void**, and stakes are refunded |
| Toss Winner | Team A / Team B | pre-match until 35 min before start | when the toss is known |
| 1st / 2nd Innings Runs | Over / Under a .5 line | 1st: pre-match and during the innings; 2nd: during the chase (line kept below the target) | Over as soon as the line is passed, Under when the innings ends below it. Void if the innings isn't completed |
| Over N Runs | Over / Under | only when the provider sends ball-by-ball data (not on CricketData) | at the end of that over |

**In-play markets suspend when:**
- the feed is older than `BETTING_MAX_FEED_AGE_MS`;
- they're within `BETTING_EVENT_COOLDOWN_MS` after a wicket, a new innings or a status change;
- the result is imminent;
- an admin suspended them manually (`MANUAL`, which the engine never lifts).

### Placing a bet

Implemented in `POST /api/cricket/bets` → `betService.placeBet`:

- **Who bets:** the bettor is **always the session user**; a `userId` in the body is ignored. Suspended accounts are refused.
- **Pre-checks:** stake limits, the market must be `ACTIVE` and the selection not suspended, and for in-play markets the feed must be fresh and outside the cooldown.
- **Odds checks:**
  - **Price changes:** `acceptOddsChange` decides what happens if the price moved: `NONE` takes the exact price only, `HIGHER` (default) also accepts a better price, and `ANY` takes whatever is offered. Otherwise the bet fails with `409 ODDS_CHANGED` and the current price.
  - **Limits:** max payout and max market liability are enforced.
- **In one transaction:**
  - lock the market row (the same lock settlement takes);
  - debit the stake with a conditional update, so a balance can never go negative;
  - create the `CricketBet` with the locked-in price;
  - write a `CoinTransaction` (`CRICKET_BET_PLACED`);
  - update the outcome's staked total and liability.
- **Retries are safe:** an `idempotencyKey` per selection means a repeated request can never place a second bet.

### Settlement

`settlement.ts` settles or voids a market and every pending bet on it in **one transaction**:

- **Winning bets** are paid `potentialPayout`, which is stake × locked odds and includes the stake.
- **Losing bets** get nothing.
- **Voided bets** have their stake refunded.

Every coin movement is a `CoinTransaction` (`CRICKET_BET_WON`, `CRICKET_BET_REFUND`). The market row is locked `FOR UPDATE` and re-checked, so a second settlement (a retry, two instances, or an admin double-click) does nothing. Affected users get a `settlement` event on the match's SSE stream. Admins can settle or void manually when the feed can't resolve a result.

### Authentication and security

- **Sessions:**
  - **Token:** login (`POST /api/casino/auth`, normally handled by the Next app) sets the `playin_session` cookie: httpOnly, SameSite=Lax, Secure in production, 7-day TTL. It holds an HS256 JWT with the user's id and a fingerprint of their password hash.
  - **Shared format:** `src/auth/session.ts` here and `g_frontend/src/lib/auth/session.ts` implement the same format, so a cookie issued by either app is valid in both.
- **Every request is re-checked** against Postgres:
  - a missing or invalid session returns 401;
  - a suspended account returns 403;
  - changing a password revokes existing sessions, through the fingerprint.
- **Route guards:** `preHandler: requireSession` or `requireAdminSession` (role `ADMIN`). Handlers read the user with `sessionUser(request)`, never from the request body or query.
- **Passwords:** stored as bcrypt (cost 12). A legacy plaintext row still verifies once (constant-time compare) and is re-hashed on that login.
- **Login throttle:** 10 failed attempts per account or 30 per IP within 15 minutes returns `429` with `Retry-After`. It is kept in memory per process.
- **Account creation:** there is no self-registration. Unknown IDs get 401; accounts are created by admins.
- **CORS:** any origin can read public data. `Access-Control-Allow-Credentials` is sent only to `WEB_ORIGIN` / `FRONTEND_URL`.

#### Password migration

Plaintext rows are upgraded on their next successful login. To convert all of them at once:

```bash
npm run auth:hash-passwords
```

### Casino

- **Coin ledger:** coins live in `CasinoUser.coins`, shared with cricket betting. Every movement is a `CoinTransaction`.
- **Served here:**
  - login, logout and "me";
  - admin user management, allotments and refill-request approval;
  - user refill requests;
  - `POST /api/casino/play`: an instant single-player Roulette or Andar Bahar round with a server-side result;
  - the live Roulette and Andar Bahar round state, with bet registration (20-second rounds).
- **Served by the frontend:** live-table settlement runs in the Next app (`/api/casino/{roulette,andar-bahar}/settle`), which works out the outcome and payout on the server. The Fastify copies of those routes were removed because they trusted client-sent payouts.

### Real-time stream

`GET /api/matches/:id/events` is a Server-Sent Events stream. It forwards these events from Redis pub/sub, with a heartbeat comment every 15 s:

- `odds`: the full odds board, sent on connect and after each reprice;
- `settlement`: a market was settled or voided;
- `update`: score deltas from ball-by-ball providers.

### Data model (Prisma)

| Area | Models |
|---|---|
| Cricket | `Team`, `TeamAlias`, `Series`, `Match`, `MatchSquad`, `Player`, `Venue`, `VenueAlias` |
| Historical stats | `HistMatch`, `HistInnings`, `HistWicket`, `HistBowlerStat`, `ImportLog`, `UnmappedEntity` |
| Casino and coins | `CasinoUser`, `CasinoBet`, `CoinRequest`, `CoinTransaction` |
| Betting | `CricketMarket`, `CricketOdds`, `CricketBet` |
| Ops / notifications | `ProviderCallLog`, `PushSubscription`, `Follow` |

### Redis keys

| Key | Content |
|---|---|
| `matches:today`, `matches:live:list`, `matches:today:meta` | latest feed and worker status (budget, last fetch, last error, next poll) |
| `provider:calls:YYYY-MM-DD` | the worker's API-call counter for the day |
| `match:<id>:state` / `:events` / `:stream` | detailed state, pub/sub channel and replay stream (ball-by-ball providers) |
| `cricket:<id>:board` / `:feed` / `:odds` | cached odds board, feed freshness, odds pub/sub channel |
| `cricket:market:<marketId>:liability` | staked and payout totals per outcome |

---

## API reference

Auth column: **public** = no session needed, **user** = valid session, **admin** = session with role ADMIN. Errors are JSON (`{ success: false, error, message }` on betting routes).

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | status, environment, uptime, Redis connectivity |
| GET | `/healthz` | public | minimal liveness probe |

### Auth and casino (`/api/casino`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth` | public | log in `{ userId, password }` → sets the session cookie |
| DELETE | `/auth` | public | log out (clears the cookie) |
| GET | `/auth` | user | the session user, balance and pending refill request |
| POST | `/user/request-coins` | user | `{ requestedAmount, reason }`: one pending request at a time |
| POST | `/play` | user | `{ game: "ROULETTE"\|"ANDAR_BAHAR", betAmount, betChoice, selectedNumber? }` instant round |
| GET | `/roulette/live`, `/andar-bahar/live` | public | current live round state |
| POST | `/roulette/live`, `/andar-bahar/live` | user | register a live-table bet for the current round |
| POST | `/presence` | public | online counts (records presence only for a session user) |
| GET | `/admin/users` | admin | all users with stats (no passwords) |
| POST | `/admin/users` | admin | create a user `{ userId, password, initialCoins }` |
| POST | `/admin/allot-coins` | admin | `{ userId, amount, note }` |
| GET | `/admin/requests` | admin | refill requests |
| POST | `/admin/requests` | admin | `{ requestId, action: "APPROVE"\|"REJECT", amount?, adminNotes? }` |
| GET | `/admin/user/:userId` | admin | a user's bets, transactions and requests |
| GET | `/admin/live-games` | admin | live table bets and target outcomes |

### Cricket betting (`/api/cricket`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/matches/:matchId/markets` | public | odds board (markets, prices, feed freshness) |
| POST | `/bets` | user | `{ marketId, outcome, stake, expectedOdds, acceptOddsChange?, idempotencyKey? }` → `201` with the bet and new balance (`200` if it was a duplicate) |
| GET | `/bets?matchId=&status=&limit=&cursor=` | user | the session user's bets, balance and open-bet totals |
| GET | `/admin/markets?matchId=&status=` | admin | markets with house exposure per outcome |
| POST | `/admin/markets/:marketId/settle` | admin | `{ winningOutcome, note? }` manual settlement |
| POST | `/admin/markets/:marketId/void` | admin | `{ note? }` void and refund |
| POST | `/admin/markets/:marketId/suspend` | admin | `{ suspended: boolean }` manual suspend or resume |

Bet error codes include `UNAUTHORIZED`, `USER_SUSPENDED`, `MARKET_NOT_FOUND`, `MARKET_CLOSED`, `MARKET_SUSPENDED` (with `reason`), `ODDS_CHANGED` (with `currentOdds`), `INSUFFICIENT_COINS`, `STAKE_TOO_LOW`, `STAKE_TOO_HIGH`, `MAX_PAYOUT_EXCEEDED`, `LIABILITY_LIMIT` and `VALIDATION`.

### Matches (`/api/matches`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/today` | public | today's matches from the cache, plus worker meta |
| GET | `/live` | public | live matches |
| GET | `/:id/snapshot` | public | detailed state (ball-by-ball providers) |
| GET | `/:id/stats` | public | form, head-to-head, venue and pace-vs-spin stats from the `Hist*` tables |
| GET | `/:id/events` | public | SSE stream (`odds`, `settlement`, `update`) |

---

## Deployment

The `Dockerfile` (multi-stage, `node:20-alpine`) builds `dist/` and starts with `prisma db push && node dist/index.js`. `railway.json` uses it, with `/health` as the health check.

Checklist:

1. **Postgres and Redis:** provision both and set `DATABASE_URL` and `REDIS_URL`.
2. **Secrets:** set `NODE_ENV=production` and an `AUTH_SECRET` identical to the frontend's.
3. **Port:** the server listens on `BACKEND_PORT` (default 4001), not on the `PORT` variable Railway injects. Either set the Railway service's target port to 4001, or set `BACKEND_PORT=${{PORT}}`.
4. **CORS:** set `WEB_ORIGIN` (and/or `FRONTEND_URL`) to the frontend's URL so credentialed requests are allowed.
5. **Data provider:** set `CRICKET_API_KEYS` and a correct `PROVIDER_DAILY_BUDGET`. Don't reuse the same keys in another environment, because both would draw from one daily quota.
6. **ML model (optional):** the Docker image is Node only and doesn't include `ml/`. To use the model in production, deploy `ml/ipl-win-predictor` as its own Python 3.12 service (`uvicorn api:app --host 0.0.0.0 --port $PORT`) and point `IPL_PREDICTOR_URL` at it.
7. **Frontend:** in `g_frontend`, set `BACKEND_URL` to this service and `NEXT_PUBLIC_REALTIME_URL` to its public URL (for SSE).

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `Can't reach database server at localhost:5433` | Postgres isn't running. Start the container from [step 2](#2-start-postgres-and-redis). |
| "No betting markets for this match yet" | Redis is down (the poll aborts before saving matches), the format isn't T20/ODI, or the worker hasn't fetched yet. Check `matches:today:meta` in Redis and the `[IngestionWorker]` logs. |
| `Blocking since hits today exceeded hits limit` / `out of limit for today` | the CricketData daily quota is used up. The worker pauses and markets suspend until the quota resets. Use a key that nothing else shares and set `PROVIDER_DAILY_BUDGET` to its real limit. |
| Bets stay `PENDING` after a match ended | Settlement needs the feed to report the result. Check that the worker is running and has quota. If the feed can't resolve it, use `POST /api/cricket/admin/markets/:id/settle` or `/void`. |
| `EPERM … query_engine-windows.dll.node` | a running Node process holds the Prisma engine. Stop the server, then re-run `prisma generate` or `db push`. |
| `AttributeError … _RemainderColsList` when starting the model | wrong scikit-learn version. Rebuild `.venv` with Python 3.12 and `scikit-learn==1.5.1`. |
| `[Errno 10048]` / address in use on 8765 | another process owns the port. Change the port in the `predictor` script and in `IPL_PREDICTOR_URL`. |
| 401 on every bet | no session cookie. Log in through the frontend, and make sure both apps use the same `AUTH_SECRET`. |

---

## Known limitations

- **Feed latency:** on the CricketData free tier (100 calls/day) the feed is minutes old, so in-play markets are often suspended as `FEED_STALE`, and per-ball or over markets can't be offered. Real-time markets need a paid ball-by-ball feed with a sub-second "bet stop" signal.
- **Historical stats are empty:** nothing in this repo fills the `Hist*` tables (a Cricsheet import), so `/api/matches/:id/stats` returns mostly empty data.
- **Model coverage:** the ML model only covers T20 chases between the 8 IPL franchises it was trained on.
- **Per-process state:** the login throttle and the live casino table state are in memory. Running several instances gives each its own counters and rounds.
- **Provider stubs:** `roanuz` and `sportradar` are placeholders, not working integrations.
