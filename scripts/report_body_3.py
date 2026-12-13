"""Appendices for the QuickMenu QR final report."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
W6 = ROOT / "docs" / "week6"


FR_ROWS = [
    ("FR-01", "The system shall allow a restaurant owner to register an account with name, email, password and restaurant name.", "H"),
    ("FR-02", "The system shall authenticate owners using email and password and issue a session token (JWT).", "H"),
    ("FR-03", "The system shall allow owners to log out and shall expire sessions after inactivity.", "H"),
    ("FR-04", "The system shall allow owners to reset a forgotten password via email.", "M"),
    ("FR-05", "The system shall restrict dashboard and KOT access to authenticated users only.", "H"),
    ("FR-06", "The system shall allow the owner to create, edit, reorder and delete menu categories.", "H"),
    ("FR-07", "The system shall allow the owner to create, edit and delete menu items with name, description, price and category.", "H"),
    ("FR-08", "The system shall allow the owner to define item variants (for example size or add-ons) with individual prices.", "H"),
    ("FR-09", "The system shall allow the owner to upload up to three photos per item, stored via Cloudinary.", "H"),
    ("FR-10", "The system shall allow the owner to tag items with dietary labels and allergens.", "H"),
    ("FR-11", "The system shall allow the owner to mark an item available or out of stock, and out-of-stock items shall be disabled for customers.", "H"),
    ("FR-12", "The system shall allow the owner to update prices, with changes reflected on customer menus immediately.", "H"),
    ("FR-13", "The system shall warn the owner before deleting a category that contains items.", "M"),
    ("FR-14", "The system shall let the owner create tables (name or number) for the restaurant.", "H"),
    ("FR-15", "The system shall generate a unique QR code per table that links to the menu with a table identifier.", "H"),
    ("FR-16", "The system shall allow the owner to download QR codes as PNG or PDF for printing.", "H"),
    ("FR-17", "The system shall open the restaurant menu when a customer scans a table QR code, without login or app installation.", "H"),
    ("FR-18", "The system shall display menu items grouped by category with photos, descriptions, prices and variants.", "H"),
    ("FR-19", "The system shall allow the customer to search items by name.", "M"),
    ("FR-20", "The system shall allow the customer to select a display language, and the menu content shall be translated accordingly.", "H"),
    ("FR-21", "The system shall remember the customer's selected language for the session.", "M"),
    ("FR-22", "The system shall allow customers to filter by dietary labels and exclude items containing selected allergens.", "H"),
    ("FR-23", "The system shall allow the customer to add items (with chosen variant and quantity) to a cart.", "H"),
    ("FR-24", "The system shall allow the customer to edit quantities, remove items and add special instructions per order.", "H"),
    ("FR-25", "The system shall display the cart total before the order is submitted.", "H"),
    ("FR-26", "The system shall allow the customer to submit the order, associating it with the table identifier.", "H"),
    ("FR-27", "The system shall validate at submission that all ordered items are still available and notify the customer otherwise.", "H"),
    ("FR-28", "The system shall show the customer an order confirmation with an order number.", "H"),
    ("FR-29", "The system shall let the customer view the live status of the order (Received, Preparing, Ready, Served).", "M"),
    ("FR-30", "The system shall push each new order to the KOT screen in real time via WebSocket without page refresh.", "H"),
    ("FR-31", "The KOT screen shall show table, items, variants, quantities, special instructions and order time.", "H"),
    ("FR-32", "The system shall play an audible or visual alert on the KOT screen when a new order arrives.", "M"),
    ("FR-33", "Kitchen staff shall be able to update order status (New, Preparing, Ready, Served, Cancelled).", "H"),
    ("FR-34", "The system shall automatically reconnect the KOT screen if the connection drops and load any missed orders.", "H"),
    ("FR-35", "The system shall let the owner view the order history filtered by date.", "L"),
]

API_ROWS = [
    ("GET", "/health", "Public", "Health, database and job-queue status"),
    ("POST", "/auth/register", "Public", "Create restaurant and owner account"),
    ("POST", "/auth/login", "Public, 10/min", "Authenticate and issue tokens"),
    ("POST", "/auth/refresh", "Cookie", "Rotate the access token"),
    ("POST", "/auth/logout", "Owner/kitchen", "Clear the refresh cookie"),
    ("POST", "/auth/forgot-password", "Public", "Queue a reset link"),
    ("POST", "/auth/reset-password", "Public", "Consume a reset token"),
    ("GET", "/me", "Owner/kitchen", "Current user and restaurant"),
    ("GET", "/staff", "Owner", "List kitchen accounts"),
    ("POST", "/staff", "Owner", "Create a kitchen account"),
    ("PATCH", "/staff/{id}", "Owner", "Reset password or deactivate"),
    ("DELETE", "/staff/{id}", "Owner", "Remove a kitchen account"),
    ("GET", "/restaurant", "Owner", "Read restaurant profile and location"),
    ("PATCH", "/restaurant", "Owner", "Update profile, currency, location"),
    ("GET", "/restaurant/analytics", "Owner", "Seven-day telemetry and governance"),
    ("GET", "/categories", "Owner", "List categories"),
    ("POST", "/categories", "Owner", "Create a category"),
    ("PUT", "/categories/order", "Owner", "Reorder all categories"),
    ("PATCH", "/categories/{id}", "Owner", "Rename or reorder a category"),
    ("DELETE", "/categories/{id}", "Owner", "Delete, optionally with items"),
    ("GET", "/items", "Owner", "List and filter menu items"),
    ("POST", "/items", "Owner", "Create an item with variants"),
    ("GET", "/items/{id}", "Owner", "Read one item"),
    ("PATCH", "/items/{id}", "Owner", "Update item and replace variants"),
    ("DELETE", "/items/{id}", "Owner", "Delete an item"),
    ("PATCH", "/items/{id}/availability", "Owner", "Toggle in-stock state"),
    ("POST", "/items/{id}/variants", "Owner", "Add a variant"),
    ("PATCH", "/variants/{id}", "Owner", "Update a variant"),
    ("DELETE", "/variants/{id}", "Owner", "Delete a variant"),
    ("POST", "/media/upload-signature", "Owner", "Signed Cloudinary upload"),
    ("POST", "/items/{id}/images", "Owner", "Register an uploaded image"),
    ("DELETE", "/images/{id}", "Owner", "Delete an image"),
    ("PUT", "/items/batch/availability", "Owner", "Batch availability"),
    ("PATCH", "/items/batch/price", "Owner", "Batch price delta"),
    ("POST", "/items/batch/move", "Owner", "Batch move category"),
    ("DELETE", "/items/batch", "Owner", "Batch delete"),
    ("GET", "/menu/export.csv", "Owner", "Export the menu as CSV"),
    ("POST", "/menu/import", "Owner", "Import CSV with dry run"),
    ("GET", "/tables", "Owner", "List tables"),
    ("POST", "/tables", "Owner", "Create a table"),
    ("PATCH", "/tables/{id}", "Owner", "Rename or deactivate"),
    ("DELETE", "/tables/{id}", "Owner", "Delete an unused table"),
    ("GET", "/tables/{id}/qr", "Owner", "Download PNG or PDF QR code"),
    ("GET", "/public/menu/{qrToken}", "QR token", "Public menu with filters and language"),
    ("GET", "/public/languages", "Public", "Supported languages"),
    ("POST", "/public/orders", "QR token, 5/min", "Place an order idempotently"),
    ("GET", "/public/orders/{id}", "Tracking token", "Track one order"),
    ("GET", "/orders", "Owner/kitchen", "Active orders or history"),
    ("GET", "/orders/{id}", "Owner/kitchen", "Order detail and timeline"),
    ("PATCH", "/orders/{id}/status", "Owner/kitchen", "Validate and apply a transition"),
]


def build(r):
    # ---------------------------------------------------------------- appendix a
    r.h1("Appendix A: Software Requirements Specification")
    r.p(
        "The complete IEEE 830 Software Requirements Specification is maintained in the repository as "
        "`docs/01_SRS.md` (version 1.0, Week 2) with the addenda recorded in `DECISIONS.md`. This appendix "
        "reproduces the functional requirements, the use case catalogue and the quantified non-functional "
        "requirements so that the report is self-contained."
    )

    r.h2("A.1  Functional Requirements")
    r.table(
        "Table A.1: Functional requirements FR-01 to FR-35",
        ["ID", "Requirement", "Priority"],
        [[fid, text, priority] for fid, text, priority in FR_ROWS],
        widths=[1.6, 13.0, 1.4],
        font_size=7.8,
    )
    r.p(
        "Priority key: H = high (MVP), M = medium, L = low. The role-based access control, analytics, "
        "batch, CSV, location and background-job capabilities added after Week 2 are recorded in Table 3.3 "
        "and in the decisions log."
    )

    r.h2("A.2  Use Case Specifications")
    r.p(
        "Twelve use cases are specified in `docs/01_SRS.md` section 3.3 with actor, preconditions, main "
        "flow, alternative flows, exceptions and postconditions. Table A.2 lists them with their actors; "
        "Table 3.6 in the main report reproduces UC-09 in detail."
    )
    r.table(
        "Table A.2: Use cases UC-01 to UC-12",
        ["ID", "Use case", "Actor"],
        [
            ["UC-01", "Register and log in", "Restaurant owner"],
            ["UC-02", "Manage menu categories", "Restaurant owner"],
            ["UC-03", "Manage menu items and variants", "Restaurant owner"],
            ["UC-04", "Update item availability", "Restaurant owner"],
            ["UC-05", "Generate table QR code", "Restaurant owner"],
            ["UC-06", "Browse menu via QR", "Customer"],
            ["UC-07", "Switch menu language", "Customer"],
            ["UC-08", "Filter by dietary and allergens", "Customer"],
            ["UC-09", "Place order", "Customer"],
            ["UC-10", "Track order status", "Customer"],
            ["UC-11", "View live orders (KOT)", "Kitchen staff"],
            ["UC-12", "Update order status", "Kitchen staff"],
        ],
        widths=[2.0, 8.8, 5.0],
        font_size=9,
    )

    r.h2("A.3  Non-Functional Requirements")
    r.p(
        "The quantified non-functional requirements are summarised in Table 3.4 and their measured "
        "results appear in Table 6.2. Each requirement names a measurement method, so a target is never "
        "declared met without evidence. Requirements that depend on cloud accounts, real users or extra "
        "hardware are explicitly marked pending in Chapter 6."
    )

    # ---------------------------------------------------------------- appendix b
    r.h1("Appendix B: Architecture and API Documents")
    r.p(
        "The architecture document (`docs/02_ARCHITECTURE.md`) and the database, API and wireframe "
        "document (`docs/03_DATABASE_API_WIREFRAMES.md`) were updated during implementation; the "
        "differences are listed in `docs/ARCHITECTURE_AS_BUILT.md` and in `DECISIONS.md`. The API is "
        "documented as OpenAPI 3.0.3 in `docs/openapi.yaml`. Table B.1 is the final endpoint catalogue: "
        "50 operations across 39 paths, including the Week 8 batch, CSV and analytics additions."
    )
    r.table(
        "Table B.1: Final REST endpoint catalogue",
        ["Method", "Path", "Access", "Purpose"],
        [[method, path, access, purpose] for method, path, access, purpose in API_ROWS],
        widths=[1.5, 4.8, 2.8, 6.7],
        font_size=7.4,
    )
    r.p(
        "All routes are mounted under `/api/v1`. The success envelope is `{ \"data\": ... }`; lists add "
        "`meta`; errors are `{ \"error\": { \"code\", \"message\", \"requestId\", \"details\"? } }`. "
        "Authentication uses a bearer access token except for public menu, public order and health "
        "endpoints. Tenant identity is never read from a request body."
    )

    # ---------------------------------------------------------------- appendix c
    r.h1("Appendix C: Database Schema")
    r.p(
        "The approved schema is in `db/migrations/001_init.sql` and the location extension is in "
        "`db/migrations/002_restaurant_location.sql`. The migration runner applies files in order and is "
        "idempotent. The schema has twelve tables, 25 secondary and unique indexes plus primary-key "
        "indexes, one trigger for the three-image limit, and check constraints for prices, coordinates "
        "and variant limits."
    )
    r.table(
        "Table C.1: Tables, keys and indexes",
        ["Table", "Primary key", "Important constraints and indexes"],
        [
            ["restaurants", "id UUID", "slug unique; order_counter; check currency"],
            ["users", "id UUID", "email citext unique; role enum; locked_until; ix_users_restaurant"],
            ["password_reset_tokens", "id UUID", "token_hash unique; used_at; ix_prt_user"],
            ["categories", "id UUID", "unique (restaurant_id, name); ix_categories_order"],
            ["menu_items", "id UUID", "price numeric(10,2) check >= 0; arrays for tags/allergens; GIN indexes; partial available index; trigram name index"],
            ["item_variants", "id UUID", "price check; ix_variants_item; maximum 10 enforced in service"],
            ["item_images", "id UUID", "ix_images_item; maximum 3 enforced by trigger"],
            ["restaurant_tables", "id UUID", "qr_token unique; unique (restaurant_id, table_number); is_active"],
            ["orders", "id UUID", "client_request_id unique; unique (restaurant_id, order_number); status enum; totals numeric; active and history indexes"],
            ["order_items", "id UUID", "order_id FK cascade; name, variant and price snapshots; ix_order_items_order"],
            ["order_status_history", "id UUID", "from_status, to_status, changed_at; ix_history_order"],
            ["translations", "id UUID", "unique (entity_type, entity_id, field, language); source_hash; ix_translations_restaurant"],
        ],
        widths=[3.2, 2.2, 10.4],
        font_size=8.2,
    )
    r.p("The two core order tables are reproduced below; the remaining DDL is in the migration file.")
    r.code(
        """CREATE TABLE orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id       UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id            UUID NOT NULL REFERENCES restaurant_tables(id) ON DELETE RESTRICT,
  order_number        INTEGER NOT NULL,
  status              order_status NOT NULL DEFAULT 'new',
  subtotal            NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  total               NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  currency            CHAR(3) NOT NULL,
  notes               TEXT,
  client_request_id   UUID NOT NULL UNIQUE,
  tracking_token_hash CHAR(64) NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ux_orders_restaurant_number UNIQUE (restaurant_id, order_number)
);

CREATE TABLE order_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id      UUID NOT NULL,
  variant_id   UUID,
  item_name    TEXT NOT NULL,
  variant_name TEXT,
  unit_price   NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  line_total   NUMERIC(10,2) NOT NULL CHECK (line_total >= 0),
  notes        TEXT
);""",
        size=7.8,
    )
    r.p(
        "Indexes: `ix_users_restaurant`, `ix_prt_user`, `ix_categories_order`, `ix_items_restaurant_category`, "
        "`ix_items_available` (partial), `ix_items_dietary` (GIN), `ix_items_allergens` (GIN), "
        "`ix_items_name_trgm` (GIN trigram), `ix_variants_item`, `ix_images_item`, `ix_orders_active` "
        "(partial), `ix_orders_history`, `ix_orders_table`, `ix_order_items_order`, `ix_history_order` and "
        "`ix_translations_restaurant`, plus nine unique constraints. The partial active-order index is "
        "verified with `EXPLAIN` in the test suite (D-34)."
    )

    # ---------------------------------------------------------------- appendix d
    r.h1("Appendix D: Test Reports")

    r.h2("D.1  Smoke Test Run")
    r.p(
        "The 16-step smoke test was executed on build `75c10c4` on 16 November 2026 against a freshly "
        "seeded local database. Every step passed; the committed log is `docs/week7/smoke-test-run.txt`."
    )
    r.code(
        """PASS  step 1: Open /api/v1/health - 200 {status:ok, db:up}
PASS  step 2: Register a new restaurant owner - 201, user smoke+...@example.com
PASS  step 3: Log in with the wrong password - 401, generic "Invalid email or password."
PASS  step 4: Log in with the correct password - 200, dashboard session
PASS  step 5: Create a category and an item with a variant and price - Rs 250 + Rs 100 items
PASS  step 6: Create a table and download its QR code - table S1, 4329 byte PNG
PASS  step 7: Open the menu from the QR link - API and web render table S1
PASS  step 8: Mark an item out of stock and reload - public menu reports isAvailable:false
PASS  step 9: Add two items (one with a variant) - order #1, 3 units, total Rs 550
PASS  step 10: Change quantity and add an instruction - quantity 3, note kept, total Rs 1050
PASS  step 11: Place order and double-tap - both taps return order #cb29fb94..., one row
PASS  step 12: Check the staff orders page - order #1 with 2 lines and table S1
PASS  step 13: Preparing -> Ready -> Served - invalid served -> preparing rejected with 409
PASS  step 14: Customer status page - served, timeline new -> preparing -> ready -> served
PASS  step 15: Check saved rows - 1 order, 2 snapshot lines, 4 history rows
PASS  step 16: Invalid actions - 400 empty cart, 400 quantity 0, 400 missing size, 404 bad table
SUMMARY 16/16 steps passed""",
        size=7.8,
    )

    r.h2("D.2  Load Test")
    r.p(
        "The load probe (`load/node-load.mjs`) ran against a production API build with PostgreSQL 16 on "
        "the same laptop, a pool of 50 connections, 500 customer sessions, 25 kitchen sockets, "
        "concurrency 50 and think time up to 1.5 seconds. The raw result is `docs/NFR_LOAD_RESULTS.json`."
    )
    r.table(
        "Table D.1: Load-test summary (13 November 2026)",
        ["Metric", "Value"],
        [
            ["Requests", "1,000 (500 menu reads, 500 order writes)"],
            ["Duration and throughput", "17.79 s, 56.2 requests/second"],
            ["Status codes", "500 × 200, 500 × 201"],
            ["Error rate", "0%"],
            ["All requests p50 / p95 / p99", "19.7 ms / 90.6 ms / 234.8 ms"],
            ["Menu requests p50 / p95 / p99", "8.0 ms / 215.5 ms / 241.0 ms"],
            ["Order requests p50 / p95 / p99", "31.2 ms / 66.3 ms / 86.2 ms"],
            ["Order-to-kitchen samples", "20 samples; p50 24.9 ms, p95 46.1 ms, max 46.7 ms"],
        ],
        widths=[6.0, 9.8],
        font_size=9,
    )

    r.h2("D.3  Coverage and End-to-End Tests")
    r.p(
        "Coverage is produced by `npm run test:coverage` (Vitest V8). The API total is 96.05% statements, "
        "86.07% branches, 100% functions and 96.05% lines across 25 test files and 265 tests. The service "
        "layer is 95.34% statements; the pure domain modules (`errors`, `idempotency`, `money`, `payment`, "
        "`pricing`, `statusMachine`, `tracking`) are at 100% for statements, branches and functions. The "
        "shared package contributes 4 tests and the web package 21, for 290 automated tests."
    )
    r.p(
        "The Playwright suite contains five flows: owner menu and QR download, kitchen order and status "
        "advance, offline kitchen recovery, customer order and staff transition, and double-tap "
        "idempotency. All five passed in CI (run 47643760373) and locally in Chromium and Microsoft Edge."
    )

    r.h2("D.4  Security Checks")
    r.table(
        "Table D.2: Security verification",
        ["Check", "Result"],
        [
            ["Static dangerous sinks", "0 instances of `dangerouslySetInnerHTML`, `.innerHTML`, `eval(` or `new Function(` in `apps/api/src` and `apps/web/src`"],
            ["Tenant isolation", "0 cross-tenant leaks; menu, tables, orders, staff and public order endpoints return 404/400 for another tenant"],
            ["Role enforcement", "Kitchen role receives 403 on owner analytics and staff routes; unauthenticated requests receive 401"],
            ["Lockout and rate limits", "5 failures lock for 15 minutes; 101st request/min returns 429; order limit 5/min per table+IP"],
            ["SQL injection review", "All business SQL uses `$1...$n` bindings; no concatenated user input"],
            ["XSS review", "React escapes rendered text; API sends a deny-all CSP; uploads are scoped by restaurant prefix"],
            ["Dependency audit", "Production advisories reduced from 29 to 11 (3 moderate, 6 high, 2 critical); remaining fixes need major upgrades"],
        ],
        widths=[4.6, 11.2],
        font_size=8.4,
    )
    r.p(
        "Reproduction commands: `npm test`, `npm run test:coverage`, `npm run test:e2e`, `npm run lint`, "
        "`npm run typecheck`, `npm run db:reset && npm run db:seed`, and `node load/node-load.mjs` with "
        "`API_URL` set. The README documents the environment and demo accounts."
    )

    # ---------------------------------------------------------------- appendix e
    r.h1("Appendix E: User Manual")

    r.h2("E.1  Restaurant Owner")
    r.p("**Sign in.** Open `/login` and use the owner account. The seeded demo account is "
        "`owner@cafearoma.pk` with password `CafeAroma2026!`. The owner lands on the dashboard.")
    r.p("**Menu.** Open Dashboard → Menu. Add a category with Add, then add a dish with Add item. Enter a "
        "name, description, base price, dietary tags and allergens. If the dish has sizes, add variants with "
        "their own prices. Upload up to three photos; they are stored by Cloudinary. Use the availability "
        "toggle to stop selling a dish for the day. Use Edit to change a price.")
    r.p("**Tables and QR.** Open Dashboard → Tables & QR. Add a table, then download the PNG for a "
        "table stand or the PDF for a full-page print. Deactivate a table to stop accepting orders from it.")
    r.p("**Staff.** Open Dashboard → Staff. Create a kitchen account, reset its password or deactivate a "
        "leaver. Kitchen accounts cannot open the owner dashboard.")
    r.p("**Analytics and settings.** The Analytics page shows seven-day orders and revenue, the status "
        "breakdown, top dishes and governance counts. Settings holds the restaurant name, currency, default "
        "language and address; the address produces a Directions link on the customer menu.")
    r.figure(W6 / "04-staff-orders.png", "Figure E.1: Staff order list used by the owner and kitchen", 4.4)

    r.h2("E.2  Kitchen Staff")
    r.p("**Open the board.** On the kitchen tablet, open `/kitchen` and sign in with the kitchen account "
        "(`kitchen@cafearoma.pk` / `KitchenCafe2026!` in the demo). The status pill turns green and reads Live.")
    r.p("**Enable sound.** Tap Enable sound once; browsers require a tap before audio. The toggle stays on "
        "for that tablet. New tickets appear in the New column with the order number, table, items, variants "
        "and notes in yellow.")
    r.p("**Advance the order.** Tap Start preparing, then Mark ready, then Mark served. Use Cancel only when "
        "the order cannot be made. Served and cancelled tickets remain for ten seconds.")
    r.p("**If the screen says Reconnecting.** Keep taking orders. The board polls every five seconds while "
        "disconnected and reloads all active tickets when the connection returns; nothing is lost.")
    r.figure(W6 / "05-customer-preparing.png", "Figure E.2: Customer status page during preparation", 3.2)

    r.h2("E.3  Customer")
    r.p("**Scan and browse.** Scan the QR code on the table. The menu opens in the browser with no app and "
        "no login. Use the language selector for English, Urdu, Arabic, Chinese or French; Urdu and Arabic "
        "switch the layout to right to left.")
    r.p("**Search and filter.** Type in the search box to find a dish. Open Filters to choose dietary tags "
        "and to exclude allergens; Clear all filters resets the view.")
    r.p("**Order.** Add a dish, choose a size if offered, then open the cart. Change quantities, add a note "
        "for the kitchen and check the total. Tap Place order once; the confirmation shows the order number "
        "and a tracking link.")
    r.p("**Track.** The status page updates live through Received, Preparing, Ready and Served. Keep the "
        "link to reopen the status later; it contains a private tracking token, so do not share it.")
    r.figure(W6 / "01-menu.png", "Figure E.3: Customer menu on a phone viewport", 2.7)
    r.figure(W6 / "02-cart.png", "Figure E.4: Cart and order screen", 2.7)
    r.figure(W6 / "03-order-status.png", "Figure E.5: Order confirmation and status", 2.7)

    # ---------------------------------------------------------------- appendix f
    r.h1("Appendix F: Weekly Progress Summary")
    r.table(
        "Table F.1: Twelve-week project summary",
        ["Week", "Milestone", "Outcome"],
        [
            ["1", "Problem discovery and personas", "Five interviews, two personas, problem statement, five MVP features"],
            ["2", "Requirements", "IEEE 830 SRS: 35 functional requirements, 12 use cases, quantified NFRs"],
            ["3", "Architecture", "Three-tier design, DFD level 0 and 1, cloud stack justification"],
            ["4", "Database, API and wireframes", "12-table schema, 25 indexes, 43 endpoints, six wireframes"],
            ["5", "Scaffolding and authentication", "Monorepo, CI, multi-tenant register and login"],
            ["6", "Core logic and vertical slice", "Order engine, validation, first end-to-end journey"],
            ["7", "Working prototype gate", "16/16 smoke test, mid-term report and live demonstration"],
            ["8", "Secondary modules and third-party APIs", "Gemini translation, email, maps link, background jobs, fallbacks, search, filters, batch and CSV"],
            ["9", "Admin portal and UX polish", "RBAC, owner analytics, responsive layouts, toast notifications"],
            ["10", "Automated testing and security audits", "290 tests, 96.05% coverage, 0 dangerous DOM sinks, dependency patching"],
            ["11", "Zero-cost cloud deployment and CI/CD", "Render blueprint, Vercel configuration, production builds, GitHub Actions pipeline"],
            ["12", "Final report and defense", "Final report, codebase cleanup, release preparation and presentation"],
        ],
        widths=[1.4, 5.0, 9.4],
        font_size=8.6,
    )

    # ---------------------------------------------------------------- appendix g
    r.h1("Appendix G: Source Code and Online Resources")
    r.table(
        "Table G.1: Project resources",
        ["Resource", "Location"],
        [
            ["Source repository", "https://github.com/mughal456321/quickmenu-qr"],
            ["Final commit", "`f08e5d9` — fix(web): demo passwords and local photo display (FR-01, FR-09, D-95)"],
            ["Release tag", "`v1.0.0` to be created at submission; the repository history to the final commit is the release candidate"],
            ["Live system", "Not provisioned before submission; the Render and Vercel blueprints are in the repository"],
            ["Requirements specification", "`docs/01_SRS.md`"],
            ["Architecture", "`docs/02_ARCHITECTURE.md`, `docs/ARCHITECTURE_AS_BUILT.md`"],
            ["Database, API and wireframes", "`docs/03_DATABASE_API_WIREFRAMES.md`, `docs/openapi.yaml`"],
            ["Runbook and pilot kit", "`docs/RUNBOOK.md`, `docs/PILOT_KIT.md`"],
            ["Test evidence", "`docs/week7/smoke-test-run.txt`, `docs/NFR_LOAD_RESULTS.json`, `docs/NFR_RESULTS.md`"],
            ["Demo accounts", "Owner `owner@cafearoma.pk` / `CafeAroma2026!`; kitchen `kitchen@cafearoma.pk` / `KitchenCafe2026!`"],
        ],
        widths=[4.2, 11.6],
        font_size=8.8,
    )

    # ---------------------------------------------------------------- appendix h
    r.h1("Appendix H: AI-Assistance Disclosure")
    r.p(
        "AI assistants were used throughout the project as productivity and review tools. They were not "
        "used to fabricate results, and every output was treated as a draft that had to be verified by "
        "running the code and the tests."
    )
    r.table(
        "Table H.1: AI use by task",
        ["Task", "How AI was used", "Verification"],
        [
            ["Requirements and design documents", "Drafting structure, consistency checks, rewriting for clarity", "Reviewed against the SRS, architecture and API contract; decisions recorded with identifiers"],
            ["Code scaffolding and refactoring", "Proposing file layout, boilerplate, zod schemas and repository patterns", "Compiled with `tsc`, linted, reviewed line by line, covered by tests"],
            ["Tests", "Suggesting edge cases, property-based generators and Playwright selectors", "Tests were executed; failures were fixed and re-run"],
            ["Debugging", "Analysing logs and proposing fixes for CORS, offline detection, responsive layout and uploads", "Each fix reproduced the failure first and passed afterwards; recorded as D-77, D-78, D-81, D-82, D-94, D-95"],
            ["Documentation and this report", "Drafting chapters and tables from repository evidence", "All numbers checked against test output, coverage, load results and the smoke log; pending items marked as not verified"],
        ],
        widths=[4.0, 6.7, 5.1],
        font_size=8.4,
    )
    r.p(
        "The tools used included Claude-based coding assistants and a DeepSeek-based assistant for drafting "
        "and review. No API keys, credentials or personal data were shared with these tools. Allergen and "
        "dietary data is never generated by AI in the product; it is entered and confirmed by the restaurant "
        "owner. Where a result could not be measured in this environment, the report says so explicitly."
    )
