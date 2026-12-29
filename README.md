# QuickMenu QR

Multi-tenant digital menu and ordering system for cafes and restaurants.
Customers scan a table QR code, browse a translated menu, and order from their
phone. Orders appear instantly on a kitchen screen.

- **Customer PWA** — translated menu, dietary/allergen filters, search, cart,
  live order status, installable on a phone.
- **Owner dashboard** — menu builder, variants, photos, tables and printable QR
  codes, staff accounts, settings.
- **Kitchen display** — three-column real-time board with sound, reconnect
  recovery and a screen wake lock.

## Repository layout

```
QuickMenuQR/
├── apps/
│   ├── api/                       # Express + TypeScript + Socket.IO
│   │   ├── src/server.ts          # app, security middleware, graceful shutdown
│   │   ├── src/config.ts          # zod-validated environment
│   │   ├── src/db.ts              # pg pool, transactions, migrations
│   │   ├── src/routes/            # auth, staff, restaurant, menu, tables,
│   │   │                          # public, orders, health
│   │   ├── src/controllers/       # request -> service -> envelope
│   │   ├── src/services/          # business rules and transactions
│   │   ├── src/repositories/      # all SQL, one module per table
│   │   ├── src/domain/            # pricing, status machine, tracking tokens
│   │   ├── src/integrations/      # outbound HTTP: timeout, retry, breaker
│   │   ├── src/jobs/              # pg-boss queues and workers
│   │   ├── src/mail/              # Mailer interface (SMTP + console)
│   │   ├── src/realtime/          # Socket.IO auth, rooms, kot:sync
│   │   ├── src/lib/               # tokens, media, translation, cache
│   │   ├── src/middleware/        # auth, CORS, rate limits, error handler
│   │   └── src/worker.ts          # standalone background worker
│   └── web/                       # Next.js App Router + Tailwind + PWA
│       ├── src/app/               # login, register, dashboard, kitchen,
│       │                          # customer menu (/m/[qrToken]), order status
│       ├── src/components/        # shared UI, toast, confirm dialog
│       ├── src/lib/               # API client, auth, cart, filters, realtime
│       └── public/                # manifest, service worker, icons
├── packages/shared/               # zod schemas + TS types shared by web & api
├── db/migrations/001_init.sql     # approved schema (12 tables + trigger)
├── db/migrations/002_restaurant_location.sql  # address, latitude, longitude
├── docs/                          # SRS, architecture, API contract, runbook
├── e2e/                           # Playwright flows
├── loadtest/                      # local and k6 load probes
├── railway.json (repo root)       # Railway config for the API
└── render.yaml (repo root)        # Render blueprint (alternative, not active)
```

## Prerequisites

- Node.js LTS (20 or newer)
- Git
- Docker Desktop (for the local database)

## Setup (about 15 minutes)

1. `docker compose up -d` — starts PostgreSQL on `localhost:5432`.
2. `npm install`
3. `cp .env.example apps/api/.env` and `cp .env.example apps/web/.env.local`
   (remove `NEXT_PUBLIC_API_URL` from the web file for local development; the
   app then calls port 4000 on whichever host served the page).
4. `npm run db:migrate` — applies `db/migrations/001_init.sql`.
5. `npm run db:seed` — populates the Cafe Aroma demo restaurant.
6. `npm run dev` — API on `:4000`, web on `:3000`.

Open `http://localhost:3000` for the entry page, or log in directly:

| Role | URL | Email | Password |
|---|---|---|---|
| Owner | `/login` | `owner@cafearoma.pk` | `CafeAroma2026!` |
| Kitchen | `/login` → `/kitchen` | `kitchen@cafearoma.pk` | `KitchenCafe2026!` |

The seed prints a table QR token. Open `http://localhost:3000/m/<qrToken>` on a
phone-sized viewport to use the customer app.

If Docker Desktop does not fit in the machine's memory, or it keeps getting
killed while the dev servers run, start the same PostgreSQL without Docker:

```sh
npm run db:local   # starts PostgreSQL 18 from node_modules, data in .pgdata/
```

Run it in its own terminal and use `npm run db:migrate` / `npm run db:seed` /
`npm run dev` in the others. It listens on the same `localhost:5432` with the
same `quickmenu` / `quickmenu` credentials, so nothing else changes; Compose
remains the default path and CI still uses it.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start API (`:4000`) and web (`:3000`) |
| `npm run build` | Build shared, API, and web |
| `npm run start:api` | Run the built API (`node apps/api/dist/server.js`) |
| `npm run start:worker` | Run only the background worker (`node apps/api/dist/worker.js`) |
| `npm run start:web` | Run the built Next.js app |
| `npm run db:migrate` | Apply all migrations in order (idempotent) |
| `npm run db:reset` | Drop all public tables and re-apply migrations |
| `npm run db:seed` | Populate the demo restaurant (idempotent) |
| `npm run db:local` | Run PostgreSQL from node_modules instead of Docker |
| `npm run db:stats` | Row counts for every table plus the latest orders |
| `npm run db:console -- "select …"` | Run one SQL statement and print a table |
| `npm run lint` | ESLint across all packages |
| `npm run typecheck` | `tsc --noEmit` across all packages |
| `npm test` | API + shared + web unit tests |
| `npm run test:coverage` | API tests with V8 coverage |
| `npm run test:e2e` | Playwright flows (order, dashboard, kitchen) |

### Viewing the database

Two scripts use the `pg` driver that is already installed, so no `psql`, pgAdmin or Docker is needed.

```powershell
npm run db:stats
```
prints every table with its row count plus the latest orders.

```powershell
npm run db:console -- "select table_number, qr_token from restaurant_tables order by table_number"
npm run db:console -- "select order_number, status, total from orders order by created_at desc limit 5"
```
runs one SQL statement against the same `DATABASE_URL` the API uses and prints the rows. Run `npm run db:console` with no SQL to list the tables.

Both read `apps/api/.env`, so they connect to the same database as the API. They fail with a clear message if `npm run db:local` (or Docker) is not running. A GUI client (HeidiSQL, Beekeeper, DBeaver) also works with host `localhost`, port `5432`, database `quickmenu`, user/password `quickmenu`/`quickmenu`.

#### View the data in VS Code

`.vscode/extensions.json` recommends **SQLTools** (`mtxr.sqltools`) and its
**PostgreSQL driver** (`mtxr.sqltools-driver-pg`), both free. VS Code offers to
install them when the folder is opened, or install them from the Extensions
panel. Note that a SQLite extension cannot open this data: PostgreSQL is a
server, not a single file.

Then, with `npm run db:local` running:

1. Open the SQLTools icon in the sidebar, then **Add New Connection** → PostgreSQL.
2. Enter `localhost`, port `5432`, database `quickmenu`, user `quickmenu`,
   password `quickmenu`, SSL off.
3. Save and connect, then expand `quickmenu → public → tables` and click a table
   to see its rows.

The password lives only in the extension's local storage — do not commit a
connection profile to `.vscode/settings.json`. This is a read-only view by
choice: editing `orders` or `order_status_history` by hand bypasses the status
machine and the price snapshots the API enforces.

Local Playwright can use an installed browser instead of the bundled one:
`PLAYWRIGHT_CHANNEL=msedge npm run test:e2e` (PowerShell:
`$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:e2e`).

## API

All routes are under `/api/v1`. Success is `{ "data": ... }` (lists add `meta`);
errors are `{ "error": { "code", "message", "requestId", "details"? } }`.
`docs/openapi.yaml` is the full contract.

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `GET /me` |
| Staff | `GET/POST /staff`, `PATCH/DELETE /staff/{id}` |
| Restaurant | `GET/PATCH /restaurant` |
| Menu | `GET/POST /categories`, `PATCH/DELETE /categories/{id}`, `PUT /categories/order`, `GET/POST /items`, `GET/PATCH/DELETE /items/{id}`, `PATCH /items/{id}/availability`, `POST /items/{id}/variants`, `PATCH/DELETE /variants/{id}`, `POST /media/upload-signature`, `POST /items/{id}/images`, `DELETE /images/{id}`, `PATCH /items/batch/availability`, `PATCH /items/batch/price`, `POST /items/batch/move`, `DELETE /items/batch`, `GET /menu/export.csv`, `POST /menu/import` |
| Tables | `GET/POST /tables`, `PATCH/DELETE /tables/{id}`, `GET /tables/{id}/qr?format=png\|pdf` |
| Public | `GET /public/menu/{qrToken}`, `GET /public/languages`, `POST /public/orders`, `GET /public/orders/{id}` |
| Orders | `GET /orders`, `GET /orders/{id}`, `PATCH /orders/{id}/status` |

Auth is a 60-minute access token in the `Authorization: Bearer` header plus a
7-day refresh token in the `qm_refresh` HttpOnly cookie. Rate limits: 100
req/min/IP overall, 10/min on login, 5/min per table+IP on order creation.

Order statuses: `new → preparing → ready → served`, with `cancelled` allowed from
the three active states. The transition matrix lives in
`apps/api/src/domain/statusMachine.ts`.

### WebSocket

Socket.IO is served at `/ws` with rooms `restaurant:{id}`, `order:{id}` and
`menu:{restaurantId}`. Staff authenticate with `auth.token`; customers with
`{ orderId, trackingToken }`; the menu room with `menu:join { qrToken }`.
Events: `order:new`, `order:status`, `order:update_status` (ack), `kot:sync`,
`menu:updated`.

## Integrations and background jobs

All keys are server-side environment variables; see `docs/INTEGRATIONS.md` for
the full table. Defaults keep a fresh clone working offline:

| Integration | Default | To enable |
|---|---|---|
| Translation | `TRANSLATION_PROVIDER=fake` (adds a language suffix) | `TRANSLATION_PROVIDER=gemini` + `GEMINI_API_KEY`; optional `GEMINI_MODEL`, `GEMINI_DAILY_CALL_LIMIT` |
| Email | `MAIL_TRANSPORT=console` (prints to the API log) | `MAIL_TRANSPORT=smtp` + `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (or `SMTP_PASSWORD`), `MAIL_FROM` |
| Maps | Directions hidden until a location is set | Add address and/or coordinates in **Dashboard → Settings** |
| Cloudinary | `FakeMediaStorage` in tests and without keys | Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |

Background jobs run inside the API process in development (`startJobs()` in
`server.ts`). For a dedicated worker run `npm run start:worker` after
`npm run build:api`; both can run at once because pg-boss leases each job to one
worker. `GET /health` reports `jobs: { queued, failed }`.

## Documentation

| Document | Purpose |
|---|---|
| `docs/01_SRS.md` | Requirements FR-01..FR-35, UC-01..UC-12, NFRs |
| `docs/02_ARCHITECTURE.md` | 3-tier design, DFDs, real-time design |
| `docs/03_DATABASE_API_WIREFRAMES.md` | ERD, DDL, 43 endpoints, wireframes |
| `docs/openapi.yaml` | OpenAPI 3 contract for the implemented API |
| `docs/ARCHITECTURE_AS_BUILT.md` | What was built and deviations (with decision ids) |
| `docs/NFR_RESULTS.md` | Every NFR with measured result, evidence, or plan |
| `docs/RUNBOOK.md` | Deploy, rollback, restore, rotate secrets, kitchen offline |
| `docs/INTEGRATIONS.md` | External services: purpose, auth, limits, fallback, cost, secret location |
| `docs/PILOT_KIT.md` | Onboarding script, owner/kitchen guides, QR stand, SUS survey |
| `DECISIONS.md` | Every ambiguity and the choice made |

## Design system and demo content

The web app uses a warm editorial palette instead of default utility colours:
cream `canvas` `#FAF7F2`, ink `#151412`, persimmon `accent` `#C2441D`, hairline
`line` `#E9E2D8`, and a dark `night` canvas for the kitchen board. Inter is the
body face and Instrument Serif (`display` class) carries headings and numbers;
both are loaded with `next/font/google`. Tokens live in
`apps/web/tailwind.config.js`, utilities (`display`, `tabular`, `no-scrollbar`,
`safe-bottom`) in `apps/web/src/app/globals.css`, and primitives in
`apps/web/src/components/ui.ts`.

The seeded Cafe Aroma menu uses twelve dish photos that ship with the web app in
`apps/web/public/demo/`. Each is an openly licensed image from Wikimedia
Commons, square-cropped to 1000x1000; author, licence and source links are in
`apps/web/public/demo/ATTRIBUTION.md`. Re-download them with
`node scripts/fetch-demo-images.mjs` (it needs Wikipedia API access and
PowerShell's `System.Drawing` for the crop). Production uploads still go to
Cloudinary; the seed only needs URLs that work offline.

## Scanning a table QR from a phone

The QR code encodes `PUBLIC_MENU_BASE_URL`, which must be an address the phone
can reach. The browser bundle uses `NEXT_PUBLIC_API_URL` when it is set;
without it (the local default) it calls port 4000 on the same host that served
the page, so desktop and phone both work without a second setting.

1. Find the PC's LAN IPv4 address (`ipconfig`, usually `192.168.x.x`).
2. In `apps/api/.env` set
   `PUBLIC_MENU_BASE_URL=http://<lan-ip>:3000/m`. `FRONTEND_ORIGIN` accepts a
   comma-separated list; in development any private-network origin is also
   accepted, so adding the LAN host there is optional.
3. Restart both dev servers, allow inbound TCP 3000 and 4000 through the Windows
   firewall, then download the QR again from **Dashboard -> Tables & QR codes**;
   previously downloaded images still contain the old address.
4. Keep the phone on the same network and open `http://<lan-ip>:3000/m/<token>`
   to test without scanning.

## "We could not reach the server" on login

The web page is up but the API (or its database) is not. Check
`http://localhost:4000/api/v1/health`; it should return `"db":"up"`. If it does
not, start the database (`npm run db:local` or `docker compose up -d`) and run
`npm run dev`. When the page was opened from a phone at
`http://<lan-ip>:3000`, also allow inbound TCP 4000 through the Windows
firewall: the browser calls the API on the same host at port 4000.

## A photo shows a letter instead of the image

Each `DishImage` falls back to a warm card with the dish's first letter when the
stored URL cannot load. With `CLOUDINARY_*` empty the API has no Cloudinary
account to sign for, so in development the file is now kept in
`apps/web/.dev-media` (gitignored) and served from `/api/dev-media/<file>`; new
uploads display normally. Photos saved before that change still point at
`res.cloudinary.com/fake/...` and cannot load — delete and re-upload them. To use
the real uploader, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET` in `apps/api/.env` and restart the API; production always
uploads to Cloudinary and never writes to `.dev-media`.

## When a dev port is already in use

`npm run dev` starts two processes: the API on `:4000` and Next on `:3000`. If a
port is taken (usually by an earlier run that never exited), Next prints
`Port 3000 is in use, trying 3001 instead` and the API dies with
`EADDRINUSE :::4000` — then the browser shows a login failure because there is no
API to talk to. Stop the stray processes and start one copy:

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match 'QuickMenuQR' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

In development the API also accepts any `http://localhost:<port>` or
private-network origin (`10.x`, `192.168.x`, `172.16-31.x`), so a Next fallback
to `:3001` and a phone on the Wi-Fi still log in; production keeps the strict
`FRONTEND_ORIGIN` allow-list. Run only one `npm run dev` and one
`npm run db:local` at a time.

## Deployment

- **API + database:** Railway project `quickmenu-qr` (Free plan):
  `quickmenu-api` service from `railway.json` and `Postgres` 18 (500 MB volume).
  Node 22 (`.node-version`); build
  `npm install --include=dev --no-audit --no-fund && npm run build:shared && npm run build:api`;
  start `node apps/api/dist/server.js`; health check `/api/v1/health`;
  migrations run at startup. Pushes to `master` auto-deploy via the GitHub
  integration. Live at `https://quickmenu-api-production.up.railway.app`.
- **Web:** Vercel project `quickmenu-web` with root directory `apps/web` and
  `NEXT_PUBLIC_API_URL=https://quickmenu-api-production.up.railway.app/api/v1`
  (Production and Preview). Live at `https://quickmenu-web.vercel.app`.
- **Seed:** the live demo is seeded with `npm run db:seed` (Cafe Aroma).
- Railway Free services sleep when idle and wake on the first request, so the
  first load after a quiet period can take a few seconds.
- `render.yaml` is kept as an alternative blueprint for Render paid plans; the
  active deployment is Vercel + Railway.
- Set every variable in `.env.example`; never commit secrets.

`docs/RUNBOOK.md` has the full checklist, rollback and restore drill.

## Verification

- `GET /api/v1/health` returns `{ "data": { "status": "ok", "db": "up", "jobs": { "queued": 0, "failed": 0 } } }`.
- Migrations create all 12 tables, indexes, and the `trg_limit_item_images`
  trigger; `npm run db:reset && npm run db:seed` is repeatable.
- API: 290 tests (265 API, 4 shared, 21 web) covering FR-01..FR-35, NFR-S2..S8,
  NFR-R4/R5, with coverage above 96% statements (86% branches).
- Web: 21 unit tests for the cart, filters, kitchen board and image delivery.
- Playwright: customer order flow, owner menu/table/QR flow, kitchen real-time
  and offline recovery.
- Load: 500 customer sessions + 25 kitchen sockets, 0% errors; p95 90.6 ms,
  p99 234.8 ms, order-to-kitchen p95 46.1 ms (`docs/NFR_LOAD_RESULTS.json`).
- Security: headers, safe errors, tenant-isolation matrix and 429 rate limiting
  (`apps/api/src/routes/security.test.ts`).
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass.
- CI: `.github/workflows/ci.yml` at the repository root; the application lives
  at the root too, so no nested working directory is needed.

## Final report

The final year project report is generated from the repository evidence with
`python scripts/build_final_report.py`. It writes
`docs/deliverables/QuickMenuQR_Final_Report.docx`; the PDF beside it is exported
from Word. The generator reads the diagrams in `docs/diagrams/`, the screenshots
in `docs/week6/`, and the measured results in `docs/NFR_RESULTS.md` and
`docs/NFR_LOAD_RESULTS.json`.

## Phases

See `docs/history/prompts/00_MASTER_PROMPT.md`; each phase is a separate prompt in
`docs/history/prompts/01_*.md` … `docs/history/prompts/10_*.md`.
