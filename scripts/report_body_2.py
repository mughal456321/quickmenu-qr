"""Chapters 5 to 8 and references for the QuickMenu QR final report."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build(r):
    # ---------------------------------------------------------------- chapter 5
    r.h1("5  Implementation")

    r.h2("5.1  Technology Stack")
    r.p(
        "The implementation follows the stack mandated by the course and the choices recorded in Chapter "
        "2. Table 5.1 lists the exact technologies and versions used in the final build. Versions are the "
        "ones declared in the workspace `package.json` files; the lockfile pins the resolved versions."
    )
    r.table(
        "Table 5.1: Technology stack of the final build",
        ["Layer", "Technology", "Version", "Purpose"],
        [
            ["Frontend", "Next.js (App Router), React, TypeScript, Tailwind CSS", "14.2, 18.3, 5.5, 3.4", "Customer PWA, owner dashboard, kitchen display"],
            ["Backend", "Node.js LTS, Express, TypeScript", "20 LTS, 4.19, 5.5", "REST API and business logic"],
            ["Real-time", "Socket.IO", "4.8", "Live orders, status updates and reconnect sync"],
            ["Database", "PostgreSQL, `pg`", "16, 8.13", "System of record, transactions, indexes"],
            ["Jobs", "pg-boss", "12.38", "Email, translation pre-warm, cache purge"],
            ["Media", "Cloudinary SDK", "2.11", "Signed uploads and CDN delivery"],
            ["Translation", "Google Gemini API (gemini-2.0-flash)", "v1beta", "Menu translation with caching and fallback"],
            ["Auth", "jsonwebtoken, bcrypt", "9.0, 5.1", "JWT sessions and password hashing"],
            ["Validation", "zod, shared schemas", "3.23", "Request, response and environment validation"],
            ["QR codes", "qrcode, pdfkit", "1.5, 0.20", "PNG and PDF table codes"],
            ["Email", "nodemailer", "10.6", "SMTP mailer with console fallback"],
            ["Hosting", "Vercel, Render, managed PostgreSQL", "blueprint", "Web, API, database"],
            ["Quality", "Vitest, Supertest, Playwright, ESLint, Prettier, GitHub Actions", "1.6, 7.1, 1.64, 8.57, 3.3", "Testing, linting, formatting and CI"],
        ],
        widths=[2.4, 5.8, 2.8, 4.9],
        font_size=8.2,
    )
    r.p(
        "The stack is intentionally conservative. Each dependency has a clear role, and the few external "
        "services sit behind interfaces: `TranslationProvider`, `MediaStorage`, `Mailer` and "
        "`PaymentProvider`. That makes the system testable offline and prevents a vendor outage from "
        "taking down ordering."
    )

    r.h2("5.2  Repository Structure")
    r.p(
        "The project is an npm-workspaces monorepo. Shared zod schemas and TypeScript types live in "
        "`packages/shared`, so the browser and the API validate the same contract. The API follows a "
        "strict `routes → controllers → services → repositories` layering; SQL appears only in "
        "repositories, and business rules appear only in services and the pure domain modules."
    )
    r.code(
        """QuickMenuQR/
├── apps/
│   ├── api/                    Express + TypeScript + Socket.IO
│   │   ├── src/routes/         URL + guard + zod validation
│   │   ├── src/controllers/    envelope, status code, headers
│   │   ├── src/services/       business rules and transactions
│   │   ├── src/repositories/   all SQL, snake_case -> camelCase
│   │   ├── src/domain/         pricing, status machine, tracking
│   │   ├── src/realtime/       socket auth, rooms, kot:sync
│   │   ├── src/integrations/   timeout, retry, circuit breaker
│   │   ├── src/jobs/           pg-boss queues and workers
│   │   ├── src/mail/           Mailer interface (SMTP + console)
│   │   └── src/lib/            tokens, media, translation, cache
│   └── web/                    Next.js App Router + Tailwind + PWA
│       ├── src/app/            login, register, dashboard, kitchen, /m/[qrToken]
│       ├── src/components/     shared UI, toast, dialogs
│       ├── src/lib/            API client, cart, filters, realtime
│       └── public/             manifest, service worker, demo photos
├── packages/shared/            zod schemas and shared types
├── db/migrations/              001_init.sql, 002_restaurant_location.sql
├── e2e/                        Playwright order, dashboard, kitchen flows
├── load/                       local load probe and k6 script
├── docs/                       SRS, architecture, API contract, runbook, reports
├── scripts/                    database helpers and report generator
├── .github/workflows/ci.yml    lint, typecheck, migrate, test, build, e2e
└── render.yaml                 Render blueprint (API + PostgreSQL)""",
        size=7.6,
    )

    r.h2("5.3  Key Modules")
    r.h3("Authentication and sessions")
    r.p(
        "Registration creates a restaurant and its owner in one transaction, hashes the password with "
        "bcrypt cost 10 and signs the owner in. Login issues a 60-minute JWT access token and a 7-day "
        "refresh JWT in an HttpOnly, Secure, SameSite cookie; logout clears the cookie. Five consecutive "
        "failures lock the account for 15 minutes, and unknown email, wrong password and inactive account "
        "all return the same `401 INVALID_CREDENTIALS` message so the endpoint does not enumerate users "
        "(D-38). Password reset stores only the SHA-256 hash of a single-use token and sends the link "
        "through the `Mailer` interface; the default transport logs to the console, and SMTP is enabled "
        "with environment variables."
    )
    r.h3("Order engine")
    r.p(
        "Prices and totals are always calculated on the server from database values; client prices are "
        "ignored. Money is handled in whole paisa inside services to avoid floating-point drift, stored as "
        "`numeric(10,2)` and returned as a number with two decimals plus a currency code (D-18, D-46). "
        "An order, its lines, its first status-history row and the per-restaurant counter increment are "
        "written in one transaction. The tracking token is derived from the order id with HMAC-SHA256, so "
        "an idempotent replay can return the same token even though only its hash is stored (D-1, D-50). "
        "A unique `client_request_id` makes a repeated submission return the original order with `200`; a "
        "key reused with a different table is rejected with `409` (D-47)."
    )
    r.h3("Menu management and the public menu")
    r.p(
        "The owner dashboard supports categories with drag ordering, items with up to ten variants and "
        "three images, dietary tags and allergens, availability toggles and batch price/availability/move "
        "operations. The public menu is server-rendered for the first paint and hydrated for search, "
        "filters, language, cart and live availability. Responses are cached for five seconds per "
        "`restaurantId:tableId|lang|dietary|exclude|q`, and any owner write invalidates the restaurant "
        "namespace (D-57). Search uses a `pg_trgm` GIN index; dietary tags and allergens use array GIN "
        "indexes; the kitchen board uses a partial index for active orders. CSV export and import reuse "
        "the same item validation and protect against spreadsheet formula injection (D-88)."
    )
    r.h3("Translation and fallbacks")
    r.p(
        "Translation sits behind the `TranslationProvider` interface. The production adapter calls Gemini "
        "2.0 Flash [7] with batches of at most 40 strings, temperature 0 and a JSON response schema, and "
        "validates the response with zod. Results are cached in the `translations` table and reused across "
        "requests; a daily call limit controls cost. A failure returns the original text with a "
        "`TRANSLATIONS_UNAVAILABLE` warning instead of failing the menu (D-23). The default provider in "
        "development and automated tests is a deterministic fake, which keeps CI offline and avoids "
        "charges during evaluation (D-24, D-62)."
    )
    r.h3("Real-time layer")
    r.p(
        "One Socket.IO server shares the API's HTTP server and authenticates every socket. Staff send an "
        "access token, customers send an order id plus tracking token, and the menu joins with a QR token; "
        "a socket can only join a room it can prove access to (D-63). New orders are emitted to "
        "`restaurant:{id}` after the database commit, so a client can never see an order that was rolled "
        "back. The kitchen board acknowledges status changes over the socket and falls back to REST after "
        "three seconds. Heartbeats are set to five seconds plus five seconds, so a dead link is detected "
        "within ten seconds, and `kot:sync` repairs the board after any reconnect (D-78)."
    )
    r.h3("Role-based access control")
    r.p(
        "Two roles exist: `owner` and `kitchen`. The API enforces them with `authenticate` and "
        "`requireRole` middleware on every protected route, and the dashboard layout redirects kitchen "
        "accounts to `/kitchen`. Kitchen accounts cannot read analytics, manage staff or change the menu. "
        "Staff creation always produces a kitchen role; a client cannot send a role, delete the owner or "
        "deactivate itself (D-40)."
    )
    r.h3("Analytics and governance")
    r.p(
        "The owner analytics view aggregates seven days of order and revenue data with PostgreSQL "
        "`generate_series`, shows the live order-status breakdown, lists the top five ordered dishes and "
        "summarises governance data: active kitchen staff, active tables, in-stock items, cached "
        "translations and background-job counts. The endpoint is owner-only and tenant-scoped; kitchen "
        "requests receive `403`, unauthenticated requests `401`."
    )
    r.h3("Background jobs")
    r.p(
        "pg-boss runs on the existing PostgreSQL database, so the pilot needs no Redis service (D-84). "
        "Four queues are implemented: `email.send` with five retries and exponential backoff, "
        "`translation.prewarm` after menu text changes (debounced for 30 seconds), "
        "`translation.purge-stale` for daily cache maintenance, and `media.cleanup`, which is log-only in "
        "this version because deleting Cloudinary assets is hard to reverse (D-87). A standalone worker "
        "entry point (`npm run start:worker`) can run the queues separately from the API."
    )
    r.h3("PWA and interface")
    r.p(
        "The web app ships a manifest, SVG icons and a service worker, so the customer menu can be "
        "installed on a phone home screen and cached for repeat visits (NFR-C2). The customer flow is four "
        "taps from menu to order confirmation, the cart bar is sticky, and the kitchen board uses a dark "
        "canvas with three columns, an audible alert and a wake lock. Urdu and Arabic switch the menu to "
        "right-to-left layout."
    )

    r.h2("5.4  Deployment")
    r.p(
        "The repository contains a Render blueprint (`render.yaml`) with separate staging and production "
        "API services and two managed PostgreSQL databases in the Singapore region. Each service runs "
        "`npm run db:migrate` as a pre-deploy command, starts `node apps/api/dist/server.js`, and uses "
        "`/api/v1/health` as its health check. `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and "
        "`TRACKING_SECRET` are generated by the platform and injected as environment variables. The web "
        "app is configured for Vercel with `NEXT_PUBLIC_API_URL` pointing at the HTTPS API origin."
    )
    r.p(
        "The production build was verified locally: `build:shared`, `build:api` and `build:web` all pass, "
        "and the Next.js build generates the expected routes. GitHub Actions runs on every push and pull "
        "request with a PostgreSQL 16 service container and executes `npm ci`, lint, typecheck, "
        "migrations, unit and integration tests, coverage, both builds and the Playwright flows. The "
        "pipeline passed on the Week 8 commit (run 47643760373). Live staging and production URLs were "
        "not provisioned before submission because they require the owner's Render and Vercel accounts; "
        "the blueprint removes the remaining manual steps. Uptime monitoring, error tracking and a "
        "managed-backup restore drill are therefore listed as pending in Chapter 6 rather than claimed as "
        "complete."
    )

    r.h2("5.5  Challenges and Solutions")
    r.table(
        "Table 5.2: Engineering challenges and their solutions",
        ["Challenge", "Solution", "Decision"],
        [
            ["A replayed order must return the same tracking token although only its hash is stored", "Derive the token from the order id with HMAC-SHA256, so a replay recomputes it deterministically", "D-1, D-50"],
            ["Customers on slow networks tap Place order twice", "Idempotency key per attempt plus a unique database constraint; replay returns the original order", "D-11, D-47"],
            ["Translation provider outage or rate limit", "Cache first, provider within a time budget, then original text with a warning; circuit breaker", "D-23, D-24"],
            ["Allergen safety", "AI never fills in allergens; the owner enters and confirms them", "D-90"],
            ["Scanning a QR code on a phone opened `localhost`", "QR links use the machine's LAN address; the API accepts that origin in development", "Week 7 fix"],
            ["Docker on an 8 GB laptop killed PostgreSQL during a demo", "Optional `npm run db:local` runs PostgreSQL 18 from `node_modules` on the same port", "D-81"],
            ["Next.js moved to port 3001 and CORS rejected every call", "Accept any localhost port in development while production stays strict", "D-82"],
            ["No Cloudinary credentials in local or CI runs", "Deterministic fake storage for tests and a signed URL flow for real credentials", "D-61, D-95"],
            ["A 360 px viewport widened the page and broke E2E clicks", "Wrap price ranges, use `min-w-0` and fix the real responsive bug instead of forcing clicks", "D-77"],
            ["A dead Wi-Fi link took up to 45 s to detect", "Five-second heartbeat plus browser offline/online events and snapshot reload", "D-78"],
            ["A batch operation fails halfway", "Run all batch writes in one transaction and roll back on any error", "D-88"],
            ["Large dependency advisories require major upgrades", "Patch non-breaking advisories; record the remaining major-version upgrades as future work", "Chapter 6, Chapter 7"],
        ],
        widths=[6.4, 7.6, 1.8],
        font_size=8.2,
    )

    # ---------------------------------------------------------------- chapter 6
    r.h1("6  Testing and Evaluation")

    r.h2("6.1  Test Strategy")
    r.p(
        "Testing is layered so that a failure points to the smallest responsible part:"
    )
    r.bullets(
        [
            "**Unit tests** for pure domain logic: integer money arithmetic, pricing, the status machine, "
            "idempotency rules and tracking-token derivation, including property-based tests with fast-check.",
            "**Integration tests** against a real PostgreSQL test database for repositories, transactions, "
            "migrations, triggers, indexes and rollback behaviour.",
            "**API tests** with Supertest for validation, status codes, the error envelope, pagination and "
            "the documented error codes.",
            "**Tenant-isolation and authorization tests** that call every sensitive endpoint as another "
            "restaurant or as the kitchen role and expect 404 or 403.",
            "**End-to-end browser tests** with Playwright for the owner, customer and kitchen journeys, "
            "including a double-tap order and an offline kitchen reconnect.",
            "**Performance and load tests** with a Node probe that models 500 customer sessions, 25 "
            "kitchen sockets and think time, plus a k6 script for staging.",
            "**Security checks**: a static scan for dangerous DOM/eval sinks, OWASP Top 10 review, "
            "`npm audit`, and automated tests for lockout, rate limits and cross-tenant access.",
            "**A 16-step manual smoke test** that exercises the complete journey and checks the database rows.",
        ]
    )

    r.h2("6.2  Results")
    r.p(
        "Table 6.1 summarises the automated results on the final build. The numbers are the totals reported "
        "in the Week 10 verification and remain the current suite totals: 265 API tests across 25 files, "
        "4 shared contract tests and 21 web unit tests, for 290 automated tests, plus 5 Playwright flows."
    )
    r.table(
        "Table 6.1: Automated test results",
        ["Test type", "Result", "Tool"],
        [
            ["API unit and integration tests", "265 passing (25 files)", "Vitest, Supertest"],
            ["Shared contract tests", "4 passing", "Vitest"],
            ["Web unit tests", "21 passing", "Vitest"],
            ["Total automated tests", "290 passing, 0 failing", "npm test"],
            ["End-to-end browser flows", "5 passing (order, dashboard, kitchen, offline, double tap)", "Playwright"],
            ["16-step smoke test", "16 of 16 passed (build 75c10c4, 16 Nov 2026)", "Manual + API log"],
            ["API statement coverage", "96.05% (target 70%)", "Vitest V8"],
            ["API branch coverage", "86.07% (target 70%)", "Vitest V8"],
            ["API function coverage", "100%", "Vitest V8"],
            ["Service layer statement coverage", "95.34%", "Vitest V8"],
            ["Order domain coverage", "100% statements, branches and functions (target 90%)", "Vitest V8"],
            ["Static dangerous-sink scan", "0 occurrences of `dangerouslySetInnerHTML`, `.innerHTML`, `eval(` or `new Function(`", "Repository scan"],
            ["Tenant-isolation tests", "0 cross-tenant leaks across the endpoint matrix", "Supertest"],
        ],
        widths=[5.4, 7.7, 2.7],
        font_size=8.5,
    )
    r.p(
        "Coverage alone is not treated as quality. The order engine tests include property-based checks "
        "that generate random carts and assert that the server total equals the independently computed "
        "integer-paisa total. The status machine is tested for every allowed transition and a representative "
        "set of invalid jumps. The order API is tested for a double submission, a reused key from another "
        "table, an unavailable item, a foreign item and a failed transaction that must leave no rows behind."
    )

    r.h2("6.3  Non-Functional Evaluation")
    r.p(
        "Measurements marked **met locally** were taken on this repository with a production build of the "
        "API and the web app, PostgreSQL 16 on the same laptop, and the Node load probe described in "
        "Appendix D. They are a lower bound for a single-region cloud deployment and should be repeated on "
        "staging. Targets that need cloud accounts, real users or extra hardware are marked **not verified** "
        "rather than assumed."
    )
    r.table(
        "Table 6.2: Non-functional targets and measured results",
        ["Target", "Result", "Method", "Status"],
        [
            ["Menu LCP ≤ 2.5 s on 4G", "Not measured", "Lighthouse (pending)", "Not verified"],
            ["API p95 ≤ 300 ms, p99 ≤ 800 ms", "p95 90.6 ms, p99 234.8 ms; menu p95 215.5 ms; orders p95 66.3 ms", "1,000 requests, 0 errors, 56.2 req/s", "Met locally"],
            ["Order to kitchen ≤ 2 s for 95%", "p95 46.1 ms, p99 46.7 ms, max 46.7 ms", "20 timed samples + Playwright", "Met locally"],
            ["500 customers + 25 kitchen sockets, ≤ 1% errors", "500 + 25, 0% errors; 500 menu reads, 500 order writes", "Node load probe, 50 concurrency", "Met locally"],
            ["No lost orders; persist before confirming", "Order, lines, history and counter commit in one transaction; rollback tests pass", "Integration tests", "Met"],
            ["No duplicate orders", "Repeated key returns the original order; unique constraint; 0 duplicates in tests", "Concurrency and API tests", "Met"],
            ["bcrypt cost ≥ 10, no plaintext", "Cost 10 everywhere; hashes only", "Code review and tests", "Met"],
            ["60-minute access token, 7-day refresh", "60 min / 7 days in HttpOnly SameSite cookie", "Auth tests", "Met"],
            ["Lockout after 5 failures for 15 minutes", "5th failure sets 15-minute lock; `423 ACCOUNT_LOCKED`", "Auth tests", "Met"],
            ["Zero cross-tenant leaks", "0 leaks in the endpoint matrix", "Authorization tests", "Met"],
            ["No personal data in ordering", "Only QR token, items and optional note", "Design review", "Met"],
            ["Rate limits 100/min, 10/min login, 5/min order", "101st request returns `429 RATE_LIMITED`", "Security tests", "Met"],
            ["At least 5 languages", "English, Urdu, Arabic, Chinese, French; RTL for Urdu and Arabic", "Functional tests", "Met"],
            ["Touch targets ≥ 44 × 44 px", "Primary actions 44–48 px; chips reviewed", "UI review", "Met (review)"],
            ["Backend coverage ≥ 70%", "96.05% statements; 95.34% services; 100% domain", "Coverage report", "Met"],
            ["Scale to 50 restaurants by adding resources", "Stateless REST API; PostgreSQL is the only shared state", "Design review", "Met (design)"],
            ["HTTPS, SSL Labs A", "HSTS set locally; live TLS not provisioned", "SSL Labs (pending)", "Not verified"],
            ["99.5% uptime", "No live monitor yet", "UptimeRobot (pending)", "Not verified"],
            ["Daily backups, RPO 24 h, RTO 4 h", "No managed database yet", "Restore drill (pending)", "Not verified"],
            ["KOT reconnects within 10 s", "5 s + 5 s heartbeat; offline/online events; `kot:sync`; offline E2E test passes", "Playwright, design", "Met"],
            ["Image ≤ 200 KB after optimisation", "Delivery URLs request `f_auto,q_auto,w_800`; bytes not measured", "Network inspection (pending)", "Partial"],
            ["WCAG 2.1 AA, Lighthouse ≥ 90", "Manual review only; no Lighthouse run", "Lighthouse (pending)", "Not verified"],
            ["SUS ≥ 70", "No pilot survey was completed", "Pilot survey (pending)", "Not verified"],
            ["Lighthouse PWA/Performance ≥ 90", "Not measured", "Lighthouse (pending)", "Not verified"],
            ["Onboarding ≤ 15 minutes", "Scripted in the pilot kit; not timed with an owner", "Pilot (pending)", "Not verified"],
            ["Security scan with no high findings", "Application controls pass, but 11 production dependency advisories remain (3 moderate, 6 high, 2 critical) requiring major upgrades", "npm audit, OWASP review", "Partial"],
        ],
        widths=[4.6, 7.4, 3.4, 2.1],
        font_size=7.6,
    )
    r.p(
        "Three results deserve comment. First, the order-to-kitchen p95 of 46 ms is far below the 2 s target "
        "because the event is emitted immediately after the commit and the kitchen payload is complete, so "
        "the board renders without a follow-up fetch. Second, the concurrency result (500 sessions and 25 "
        "sockets with no errors) was produced with a connection pool of 50 and a production build, but on "
        "one laptop; a cloud run is still required before the target can be called verified. Third, the "
        "remaining dependency advisories are real. Non-breaking updates were applied in Week 10, reducing "
        "production advisories from 29 to 11, and the remaining fixes require major-version upgrades "
        "(Next 16, zod 4, uuid 14). They are recorded as a limitation and as future work, not hidden."
    )
    r.p(
        "Security testing found no application-level cross-tenant leak, no SQL-injection path and no "
        "dangerous DOM sink. The OWASP Top 10 review in Week 10 verified access control, injection and "
        "input validation, security misconfiguration and headers, and the rate limits. The one unresolved "
        "class is dependency age, described above."
    )

    r.h2("6.4  Usability and Pilot")
    r.p(
        "A complete pilot kit was prepared for five restaurants over ten service days, with an onboarding "
        "script, owner and kitchen one-pagers, a printable QR stand, a three-question customer survey and "
        "the ten-item System Usability Scale (SUS) [15], [16], including the scoring formula and a pilot "
        "log (`docs/PILOT_KIT.md`). The kit targets SUS ≥ 70, zero lost orders, an order-to-kitchen p95 "
        "≤ 2 s and ≤ 1% API errors."
    )
    r.p(
        "The formal pilot was **not completed** before the submission deadline: recruiting five "
        "restaurants and running ten service days requires access and time that were not available, and "
        "the live cloud deployment was not provisioned. As a result, this report does **not** claim a SUS "
        "score, a number of real orders or quotes from pilot owners. What can be reported is the usability "
        "evidence gathered during engineering: the happy path is four taps from menu to confirmation, the "
        "customer flow was exercised at a 360 × 740 px viewport in Playwright, the kitchen board was tested "
        "for an offline reconnect, and the interface uses labelled controls, `aria-live` toasts, visible "
        "focus rings and 44 px touch targets. The pilot remains the main evaluation gap and the first item "
        "of future work in Chapter 8."
    )

    # ---------------------------------------------------------------- chapter 7
    r.h1("7  Results and Discussion")

    r.h2("7.1  Objectives Achieved")
    r.table(
        "Table 7.1: Objectives and evidence",
        ["Objective", "Result", "Evidence"],
        [
            ["1. QR digital menu with photos, prices, variants and availability", "Achieved", "Chapter 4.3–4.6, Appendix E; smoke-test steps 5–9"],
            ["2. Multi-language viewing and dietary/allergen filtering", "Achieved in code and tests; live provider call not made", "NFR-U4, translation and filter tests, Chapter 5.3"],
            ["3. Real-time ordering to a live kitchen screen", "Achieved locally", "Order-to-kitchen p95 46.1 ms; kitchen and offline E2E flows"],
            ["4. Secure owner dashboard with roles and analytics", "Achieved except the audit log", "RBAC tests, analytics endpoint, Chapter 5.3; audit log deferred"],
            ["5. Security, reliability and performance targets", "Partly achieved: local targets met, cloud-only targets not verified", "Table 6.2; 290 tests; tenant isolation; coverage"],
            ["6. Pilot validation in local cafes", "Not achieved; kit prepared, pilot not run", "Section 6.4, `docs/PILOT_KIT.md`"],
        ],
        widths=[5.3, 5.6, 5.0],
        font_size=8.5,
    )

    r.h2("7.2  Discussion")
    r.p(
        "The strongest result is the order path. Server-side pricing, integer money, a single transaction, "
        "a unique idempotency key and a derived tracking token combine into a flow that is simple for the "
        "customer and difficult to abuse. The double-tap end-to-end test and the reuse-from-another-table "
        "test are the evidence: a repeated submission returns the original order, and a key cannot be "
        "replayed across tables to leak an order. This is the part of the system that most clearly "
        "distinguishes an engineered product from a demo."
    )
    r.p(
        "The second strong result is the real-time design. Emitting after the commit, sending a complete "
        "kitchen payload, acknowledging status changes and repairing the board with `kot:sync` produced a "
        "p95 of 46 ms and a reconnect flow that loses nothing. The decision to poll while disconnected and "
        "to reduce heartbeats to five seconds came from a real failure mode observed during testing, not "
        "from a theoretical checklist."
    )
    r.p(
        "The comparison with related systems in Chapter 2 is favourable on cost and language support, but "
        "the project does not compete with Toast or Square on breadth. It has no payments, no inventory, no "
        "loyalty and no POS integration, and those omissions are deliberate. Its advantage is a focused "
        "dine-in journey that a small cafe can run from a browser with no new hardware, plus a data model "
        "that keeps many restaurants safely separate. The analytics view and CSV tools are small but "
        "practical additions that make the owner dashboard useful after the novelty of a digital menu wears off."
    )
    r.p(
        "The evaluation also exposed the difference between code completeness and operational proof. The "
        "code, tests and documents are complete enough to deploy, but uptime, backup restore, Lighthouse "
        "and SUS are proof tasks that require accounts and users. Reporting them as pending is less "
        "satisfying than a table of green ticks, but it is the honest position and it defines a clear "
        "handover path."
    )

    r.h2("7.3  Limitations")
    r.bullets(
        [
            "**No online payments.** The scope excludes them; a payment interface with a cash-at-counter "
            "provider is present as an extension point.",
            "**No live pilot.** The usability score and real-order evidence remain future work.",
            "**Translation quality depends on an external provider.** The default provider in evaluation "
            "is a deterministic fake, and no professional review of Urdu or Arabic translations was done.",
            "**Allergen data depends on the owner.** AI is deliberately not allowed to fill it in, so an "
            "incorrect owner entry remains a risk.",
            "**Cloud-only targets are unverified.** HTTPS grade, uptime, backups, Lighthouse and the "
            "managed database restore drill need a deployed environment.",
            "**Dependency advisories remain.** Eleven production advisories need major-version upgrades.",
            "**Single API instance for real-time.** Socket.IO rooms need a Redis adapter to scale "
            "WebSocket traffic horizontally.",
            "**No offline ordering.** The PWA caches the shell and menu, but an order requires connectivity.",
            "**No audit log or platform-administrator role.** Governance is covered by owner analytics and "
            "structured logs only.",
            "**No per-restaurant theming, custom domain or bulk photo import.** The pilot scope assumed a "
            "small number of tables and a simple menu.",
        ]
    )

    # ---------------------------------------------------------------- chapter 8
    r.h1("8  Conclusion and Future Work")

    r.h2("8.1  Conclusion")
    r.p(
        "This project set out to replace the paper menu and the manual table-to-kitchen relay with a "
        "low-cost, app-free digital menu that a small restaurant can operate from a browser. QuickMenu QR "
        "now provides a QR menu, five languages with right-to-left support, dietary and allergen filters, "
        "a cart with server-side pricing, an idempotent order transaction, a live kitchen display with "
        "reconnect recovery, role-protected owner tools, batch menu operations, CSV import/export, "
        "analytics and background jobs. It was specified with an IEEE 830 SRS, designed with a 12-table "
        "schema and a 50-operation REST API, and built as a three-tier TypeScript system with PostgreSQL, "
        "Socket.IO, Cloudinary and Gemini behind replaceable interfaces."
    )
    r.p(
        "The final build passes 290 automated tests and 5 end-to-end flows, covers 96.05% of API "
        "statements and 100% of the order domain, passes a 16-step smoke test, meets the API, "
        "order-to-kitchen and concurrency targets on a local production build, and keeps tenant data "
        "isolated under test. Cloud-only targets and the pilot were not completed, and the report states "
        "that plainly. The contribution is a tested, documented and honestly evaluated implementation of "
        "a realistic small-restaurant product, plus a clear path to finish the operational proof."
    )

    r.h2("8.2  Future Work")
    r.bullets(
        [
            "Run the two-week pilot in five local cafes, collect SUS and real-order data, and act on the "
            "feedback.",
            "Provision staging and production on Render and Vercel, run SSL Labs, Lighthouse, OWASP ZAP and "
            "a backup restore drill, and record the results in `docs/NFR_RESULTS.md`.",
            "Upgrade Next.js, zod and uuid to their next major versions to clear the remaining dependency advisories.",
            "Add online payment through the existing `PaymentProvider` interface, starting with local "
            "wallets and cards.",
            "Add a Redis adapter for Socket.IO so real-time traffic can scale across API instances.",
            "Implement an audit log and a platform-administrator role for multi-restaurant operations.",
            "Add POS and accounting integration, and a bulk menu/photo import for owners with an existing catalogue.",
            "Extend analytics with busy-hour forecasting and dish performance, and add customer accounts, "
            "loyalty and reorder features.",
            "Support multi-branch restaurants, per-restaurant branding and a platform billing model.",
            "Add more languages and commission a professional review of Urdu and Arabic translations.",
            "Add offline order queuing and a native/installable wrapper if customer demand justifies it.",
        ]
    )

    # ---------------------------------------------------------------- references
    r.h1("References")
    refs = [
        "[1]  IEEE, *IEEE Recommended Practice for Software Requirements Specifications*, IEEE Std 830-1998, 1998.",
        "[2]  ISO/IEC/IEEE, *Systems and software engineering — Life cycle processes — Requirements engineering*, ISO/IEC/IEEE 29148:2018, 2018.",
        "[3]  OWASP Foundation, *OWASP Top 10:2021 — The Ten Most Critical Web Application Security Risks*. [Online]. Available: https://owasp.org/Top10/. [Accessed: 13 Dec. 2026].",
        "[4]  W3C, *Web Content Accessibility Guidelines (WCAG) 2.1*, W3C Recommendation, 2018. [Online]. Available: https://www.w3.org/TR/WCAG21/. [Accessed: 13 Dec. 2026].",
        "[5]  PostgreSQL Global Development Group, *PostgreSQL 16 Documentation*. [Online]. Available: https://www.postgresql.org/docs/16/. [Accessed: 13 Dec. 2026].",
        "[6]  Vercel, *Next.js Documentation*. [Online]. Available: https://nextjs.org/docs. [Accessed: 13 Dec. 2026].",
        "[7]  Google, *Gemini API Documentation*. [Online]. Available: https://ai.google.dev/gemini-api/docs. [Accessed: 13 Dec. 2026].",
        "[8]  Cloudinary, *Image and Video Upload, Storage, Optimization and Delivery Documentation*. [Online]. Available: https://cloudinary.com/documentation. [Accessed: 13 Dec. 2026].",
        "[9]  Toast, *Restaurant Point of Sale and Online Ordering*. [Online]. Available: https://pos.toasttab.com/. [Accessed: 13 Dec. 2026].",
        "[10] Square, *Square for Restaurants*. [Online]. Available: https://squareup.com/us/en/restaurants. [Accessed: 13 Dec. 2026].",
        "[11] Mr Yum, *Mobile Ordering and Digital Menus for Hospitality*. [Online]. Available: https://www.mryum.com/. [Accessed: 13 Dec. 2026].",
        "[12] Flipdish, *Online Ordering and Restaurant Websites*. [Online]. Available: https://www.flipdish.com/. [Accessed: 13 Dec. 2026].",
        "[13] MenuTiger, *Digital Menu and QR Code Menu*. [Online]. Available: https://www.menutiger.com/. [Accessed: 13 Dec. 2026].",
        "[14] Foodpanda, *Food Delivery and Restaurant Partner Platform*. [Online]. Available: https://www.foodpanda.com/. [Accessed: 13 Dec. 2026].",
        "[15] J. Brooke, “SUS: A quick and dirty usability scale,” in *Usability Evaluation in Industry*, P. W. Jordan et al., Eds. London: Taylor & Francis, 1996, pp. 189–194.",
        "[16] A. Bangor, P. T. Kortum, and J. T. Miller, “An empirical evaluation of the System Usability Scale,” *International Journal of Human–Computer Interaction*, vol. 24, no. 6, pp. 574–594, 2008.",
        "[17] R. T. Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, Ph.D. dissertation, University of California, Irvine, 2000.",
        "[18] M. Kleppmann, *Designing Data-Intensive Applications*. Sebastopol, CA: O'Reilly Media, 2017.",
        "[19] Socket.IO, *Socket.IO Documentation: Rooms, Acknowledgements and Reconnection*. [Online]. Available: https://socket.io/docs/v4/. [Accessed: 13 Dec. 2026].",
        "[20] Google, *Google Maps URLs — Build a Directions URL*. [Online]. Available: https://developers.google.com/maps/documentation/urls/get-started. [Accessed: 13 Dec. 2026].",
        "[21] OpenJS Foundation, *Node.js Documentation*. [Online]. Available: https://nodejs.org/docs/latest-v20.x/. [Accessed: 13 Dec. 2026].",
        "[22] pg-boss, *pg-boss Documentation: Queue-based jobs on PostgreSQL*. [Online]. Available: https://timgit.github.io/pg-boss/. [Accessed: 13 Dec. 2026].",
    ]
    for ref in refs:
        r.reference(ref)
