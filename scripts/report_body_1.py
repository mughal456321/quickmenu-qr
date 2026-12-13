"""Chapters 1 to 4 of the QuickMenu QR final report."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / "docs" / "diagrams"


def build(r):
    # ---------------------------------------------------------------- chapter 1
    r.h1("1  Introduction", new_page=False)

    r.h2("1.1  Background")
    r.p(
        "Restaurants and cafes are small businesses with tight margins. Printed menus are expensive to "
        "update, cannot show photos or availability in real time, and are usually written in a single "
        "language. Customers wait for staff to take orders, and errors between the table and the kitchen "
        "cause delays and waste. Smartphones and QR codes make it possible to deliver a live menu and an "
        "ordering channel without any app installation. QR-based ordering moved from an experiment to a "
        "common restaurant pattern after 2020, and the same period made customers comfortable with "
        "scanning a code to open a web page [9], [11], [12]."
    )
    r.p(
        "In Pakistan the economics are particularly sharp. A small cafe may change prices several times a "
        "year when ingredient costs move, and every change means reprinting every menu. Campus cafes and "
        "neighbourhood restaurants also serve tourists, international students and families who read "
        "Urdu, Arabic, Chinese, French or English, but a paper menu is normally printed in one language "
        "only. When a dish runs out, the paper menu continues to advertise it until the next print run. "
        "The five interviews conducted in Week 1 with cafe owners, kitchen staff and customers confirmed "
        "these three pain points: reprinting cost, language barriers, and miscommunication between the "
        "table and the kitchen."
    )
    r.p(
        "At the same time, the technical building blocks are now cheap and well understood. A progressive "
        "web app (PWA) runs in the customer's browser, a QR code with an unguessable token identifies the "
        "table, WebSockets push an order to a kitchen screen in well under a second, and a relational "
        "database can keep the menu, orders and status history consistent. Cloud services such as "
        "Cloudinary and Google Gemini provide image delivery and translation through small, replaceable "
        "integrations. This project combines those blocks into a multi-tenant product that a small "
        "restaurant can adopt without installing an app or buying new hardware."
    )

    r.h2("1.2  Problem Statement")
    r.p(
        "Cafes and restaurants rely on printed paper menus that are costly to reprint whenever prices "
        "change, quickly become outdated when items run out, and offer no support for multilingual "
        "customers or those with dietary restrictions. Manual order-taking also causes delays and "
        "miscommunication between staff and the kitchen. There is a need for a low-cost, app-free "
        "digital menu and ordering system, accessible through a QR code, that lets owners update menus "
        "instantly and lets customers browse, translate, filter and order directly from their phones."
    )

    r.h2("1.3  Objectives")
    r.p("The project set out to achieve six objectives, each with evidence in this report:")
    r.numbered(
        [
            "Provide a QR-based digital menu with photos, prices, variants and availability (FR-14 to "
            "FR-18, Chapter 4, smoke-test steps 5 to 9).",
            "Support multi-language viewing and dietary and allergen filtering for at least five languages "
            "(FR-19 to FR-22, NFR-U4, Chapter 5).",
            "Let customers place orders that reach the kitchen in real time, without duplicate or lost "
            "orders (FR-23 to FR-34, NFR-P3, NFR-R4, NFR-R5).",
            "Give owners a secure dashboard for menu, tables, QR codes, staff, roles and analytics "
            "(FR-01 to FR-13, Chapter 5, Appendix E).",
            "Ensure security, reliability and performance against quantified targets (NFR-P1 to NFR-M3, "
            "Chapter 6).",
            "Validate the system with a pilot in local cafes or restaurants (Chapter 6, Section 6.4).",
        ]
    )

    r.h2("1.4  Scope")
    r.p(
        "**In scope:** owner registration and authentication; menu management with categories, items, "
        "variants, photos, dietary tags, allergens and availability; tables and printable QR codes; the "
        "customer PWA with search, translation, filters, cart and order tracking; real-time kitchen "
        "display and order status updates; role-based access control; order history and a dashboard "
        "analytics view; background jobs for email, translation pre-warm and cache maintenance; batch "
        "menu operations and CSV import/export; and a deployment blueprint for Vercel, Render and managed "
        "PostgreSQL."
    )
    r.p(
        "**Out of scope:** online payment processing, delivery management, inventory and supplier "
        "management, loyalty programmes, native mobile applications and POS integration. These exclusions "
        "come from the approved SRS and are treated as future work in Chapter 8. A payment interface is "
        "present in the domain layer with a cash-at-counter implementation, so payment can be added later "
        "without changing the ordering contract."
    )

    r.h2("1.5  Significance")
    r.p(
        "For a small restaurant in Pakistan, the immediate benefit is economic: a price change is a "
        "single edit rather than a print run, and an out-of-stock dish can be hidden in seconds. The "
        "second benefit is service quality. Customers order without waiting for a waiter, the kitchen "
        "receives a structured ticket with table, variant, quantity and notes, and the order history "
        "gives the owner a factual view of what sells. The third benefit is inclusion: a tourist or a "
        "student can read the menu in their own language, and a customer with a nut allergy can exclude "
        "dishes that contain nuts before ordering."
    )
    r.p(
        "The project is deliberately inexpensive to operate. It uses an open-source stack, a single "
        "PostgreSQL database for data and job queues, and free or low-cost deployment tiers. That makes "
        "it realistic for independent cafes rather than only for chains that can afford a full restaurant "
        "management suite. The same multi-tenant design lets one deployment serve many restaurants while "
        "keeping each restaurant's data isolated."
    )

    r.h2("1.6  Report Organization")
    r.p(
        "Chapter 2 reviews related systems and the technology alternatives considered. Chapter 3 presents "
        "the requirements, personas and use cases. Chapter 4 describes the architecture, database, API, "
        "security and interface design. Chapter 5 explains the implementation and deployment. Chapter 6 "
        "reports testing and evaluation against the non-functional targets. Chapter 7 discusses results, "
        "objectives and limitations, and Chapter 8 concludes with future work. The appendices contain the "
        "requirements specification, endpoint catalogue, database schema, test evidence, user manual, "
        "weekly progress summary, source-code links and the AI-assistance disclosure."
    )

    # ---------------------------------------------------------------- chapter 2
    r.h1("2  Literature Review and Related Systems")

    r.h2("2.1  Existing Solutions")
    r.p(
        "Restaurant technology is a crowded market, but the products fall into three groups: full "
        "restaurant management platforms, QR-ordering specialists, and delivery marketplaces. Toast [9] "
        "and Square for Restaurants [10] are broad platforms that combine point of sale, kitchen display, "
        "online ordering and payments. They are mature and well integrated, but they are priced for "
        "businesses that can commit to hardware and a subscription, and their menu translation and "
        "allergen filtering are plan-dependent. Mr Yum [11] and Flipdish [12] specialise in mobile "
        "ordering and branded ordering sites; both support QR entry and rich menu presentation, and both "
        "assume online payment. MenuTiger [13] targets smaller venues with a low-cost digital menu and "
        "QR code, but its ordering and kitchen workflow are narrower. Delivery marketplaces such as "
        "Foodpanda [14] solve discovery and delivery rather than the dine-in table journey."
    )
    r.p(
        "The comparison below is a feature-level summary compiled from the vendors' public documentation "
        "in December 2026. Vendor plans change and features differ by country, so the table should be read "
        "as a snapshot rather than a procurement decision. The last column is the system described in "
        "this report."
    )
    r.table(
        "Table 2.1: Feature comparison of related systems and QuickMenu QR",
        ["Feature", "Toast [9]", "Square [10]", "Mr Yum [11]", "QuickMenu QR"],
        [
            ["QR code table menu", "Yes (Order & Pay)", "Yes", "Yes", "Yes"],
            ["No app installation", "Yes", "Yes", "Yes", "Yes"],
            ["Multi-language menu", "Plan-dependent", "Plan-dependent", "Yes", "Yes (5 languages, RTL)"],
            ["Dietary and allergen filters", "Allergen notes", "Partial", "Dietary tags", "Yes, with exclusion"],
            ["Live kitchen display", "Yes", "Yes", "Integrates with POS", "Yes, built in"],
            ["Multi-restaurant (multi-tenant)", "Yes", "Yes", "Yes", "Yes"],
            ["Online payments", "Yes", "Yes", "Yes", "Not included (scope)"],
            ["Cost model", "Subscription + hardware", "Subscription + hardware", "Subscription / commission", "Open-source stack, low-cost hosting"],
        ],
        widths=[2.4, 2.1, 2.1, 2.2, 2.5],
        font_size=8.5,
    )
    r.p(
        "The comparison shows the gap clearly. The full platforms are powerful but expensive and oriented "
        "towards card payments and hardware. The QR specialists are strong on presentation and payment but "
        "weaker on a free, table-level kitchen workflow with no payment step. None of the products "
        "reviewed offers a clear, low-cost combination of Urdu and Arabic menus, explicit allergen "
        "exclusion, a live kitchen board and a per-table QR code that a small cafe can run without a "
        "hardware purchase."
    )

    r.h2("2.2  Technologies Considered")
    r.p(
        "Every major architectural choice had at least one credible alternative. Table 2.2 records the "
        "alternatives and the reason for the chosen option; the same reasoning is recorded in the "
        "decisions log (`DECISIONS.md`) so that later changes can be traced."
    )
    r.table(
        "Table 2.2: Technology alternatives and the selected stack",
        ["Decision", "Alternatives considered", "Selected", "Reason"],
        [
            ["Web delivery", "Native iOS/Android app; responsive web; PWA", "Next.js PWA", "One codebase, instant QR entry, no store review, installable and offline-cacheable"],
            ["API style", "REST; GraphQL; tRPC", "REST/JSON", "Fixed screen data, simple caching and rate limiting, easy to document and test [17]"],
            ["Database", "PostgreSQL; MySQL; MongoDB", "PostgreSQL 16", "Strong relations, ACID transactions, arrays, GIN and partial indexes [5]"],
            ["Real-time", "Polling; Server-Sent Events; WebSockets", "Socket.IO WebSockets", "Sub-second push, rooms per restaurant, reconnect recovery, polling fallback [19]"],
            ["Media", "Local disk; S3; Cloudinary", "Cloudinary + fake adapter", "Signed uploads, CDN delivery, on-the-fly resizing; fake keeps CI offline [8]"],
            ["Translation", "Google Cloud Translation; LibreTranslate; Gemini", "Provider interface with Gemini 2.0 Flash", "Batch translation with structured JSON; replaceable; offline fake for tests [7]"],
            ["Background jobs", "Redis + BullMQ; cron; pg-boss", "pg-boss 12", "Reuses PostgreSQL, no extra service to operate"],
            ["Hosting", "Single VPS; serverless functions; containers", "Vercel + Render blueprint", "Next.js on Vercel, persistent Node process for Socket.IO, managed PostgreSQL"],
        ],
        widths=[2.0, 3.4, 2.8, 5.4],
        font_size=8.5,
    )
    r.p(
        "The PWA decision is the most visible one for customers. A native app would give deeper device "
        "integration, but it would also add an install step at the table, two codebases and an app-store "
        "release cycle. A PWA opens from a QR scan in one tap, can be installed on the home screen, and "
        "shares the same React components as the owner dashboard. The trade-off is reduced access to some "
        "native APIs, which the product does not need."
    )
    r.p(
        "PostgreSQL was selected over a document database because the domain is strongly relational: an "
        "order belongs to a restaurant and a table, has lines that snapshot menu items, and has a status "
        "history. The order write must be atomic, and the menu filters benefit from array columns with GIN "
        "indexes and from partial indexes for active kitchen orders [5]. REST was preferred to GraphQL "
        "because the screens have predictable data needs, and plain HTTP endpoints are easier to protect "
        "with rate limits, cache headers and tenant-scoped tests."
    )

    r.h2("2.3  Research Gap")
    r.p(
        "The reviewed systems demonstrate that digital ordering works, but they leave a gap for small "
        "local restaurants:"
    )
    r.bullets(
        [
            "**Affordability without hardware lock-in.** Full platforms require terminals and a monthly "
            "subscription; a browser-based system can run on the owner's existing phone and a cheap tablet.",
            "**Multilingual menus with right-to-left support.** Urdu and Arabic are first-class languages "
            "for many local customers, not an afterthought; the layout must flip direction, not just swap words.",
            "**Explicit allergen exclusion.** A dietary tag is not enough for a customer with an allergy; "
            "the menu must let them remove dishes that contain a selected allergen, and the owner must "
            "remain the source of truth for allergen data.",
            "**A live kitchen screen without online payment.** Many small cafes take cash at the counter. "
            "The ordering and kitchen workflow should not depend on card acceptance.",
            "**Tenant isolation that a small operator can trust.** One deployment should serve several "
            "restaurants while guaranteeing that one restaurant can never read another's menu or orders.",
        ]
    )
    r.p(
        "QuickMenu QR addresses these points with a low-cost stack, five languages including Urdu and "
        "Arabic, allergen exclusion, a built-in kitchen display and server-enforced tenant isolation. "
        "The contribution is not a new algorithm; it is a carefully engineered, tested and documented "
        "combination of known techniques that fits the constraints of a small restaurant."
    )

    # ---------------------------------------------------------------- chapter 3
    r.h1("3  Requirements Analysis")

    r.h2("3.1  Methodology")
    r.p(
        "Requirements were gathered through **five interviews** in Week 1 with cafe owners, kitchen staff "
        "and customers. The interviews used a short, open-ended script: how menus are updated, what "
        "happens when a dish runs out, how orders reach the kitchen, which languages customers speak, and "
        "which parts of the current process cause mistakes. The notes were grouped into pain points and "
        "then into the five MVP features in the project brief: a menu builder, a QR mobile menu, "
        "translation, dietary and allergen filters, and a live kitchen order ticket."
    )
    r.p(
        "The requirements were then specified using the IEEE 830 structure [1], [2]: introduction, "
        "overall description, specific functional requirements (FR-01 to FR-35), twelve use case "
        "specifications (UC-01 to UC-12), and quantified non-functional requirements. Each functional "
        "requirement has a priority and each non-functional requirement has a measurement method, so the "
        "test plan in Chapter 6 can be traced back to the specification. Fixed course constraints were "
        "Next.js, Node.js with WebSockets, PostgreSQL and Cloudinary."
    )
    r.p(
        "The specification did not remain frozen. Features added after Week 2 were recorded in the "
        "decisions log with an identifier: role-based access control (D-40), owner analytics, batch "
        "operations and CSV import/export (D-88 to D-93), restaurant location fields (migration 002), and "
        "background jobs (D-84). These additions extend the baseline requirements rather than replacing "
        "them; Section 3.3 lists them explicitly."
    )

    r.h2("3.2  Users and Personas")
    r.table(
        "Table 3.1: Users, personas and main needs",
        ["Role", "Description", "Main needs", "Access"],
        [
            ["Restaurant owner", "Manages the business, menu and staff", "Update prices fast, reduce printing, fewer order errors, see sales", "Owner dashboard, JWT + role"],
            ["Customer", "Dines in and uses their own phone", "Quick menu, understandable language, no app, order without waiting", "Public QR link, anonymous"],
            ["Kitchen staff", "Prepares orders on a tablet", "Clear live order screen with variants and notes, one-tap status", "Kitchen board, JWT + role"],
            ["Platform administrator", "Oversees the service", "Monitor restaurants, jobs and security", "Not implemented as a separate role; operational health is exposed through `/health` and owner analytics"],
        ],
        widths=[2.4, 3.3, 5.3, 4.0],
        font_size=8.5,
    )
    r.p(
        "The customer persona is deliberately account-free. Requiring a name, phone number or email at the "
        "table would add friction and personal-data risk, so the ordering path collects only the QR token, "
        "the chosen items and optional notes (NFR-S7). The owner persona needs speed and confidence: the "
        "dashboard must make a price or availability change a few seconds of work. The kitchen persona "
        "works with wet hands and a loud environment, so the board uses large touch targets, colour-coded "
        "columns and an audible alert."
    )

    r.h2("3.3  Functional Requirements")
    r.p(
        "The SRS defines 35 functional requirements (FR-01 to FR-35). Table 3.2 groups them; the full "
        "statements and priorities are reproduced in Appendix A."
    )
    r.table(
        "Table 3.2: Functional requirement groups",
        ["Group", "Requirements", "Summary"],
        [
            ["Accounts", "FR-01 to FR-05", "Register, log in, session, password reset, restricted access"],
            ["Menu management", "FR-06 to FR-13", "Categories, items, variants, photos, tags, availability, price updates"],
            ["QR codes", "FR-14 to FR-16", "Tables and downloadable QR codes"],
            ["Customer browsing", "FR-17 to FR-22", "Open by QR, translate, search, filter"],
            ["Ordering", "FR-23 to FR-29", "Cart, instructions, submit, confirmation, status"],
            ["Kitchen", "FR-30 to FR-34", "Live orders, alerts, status changes, reconnect"],
            ["History", "FR-35", "Order history by date"],
        ],
        widths=[3.2, 3.0, 9.5],
        font_size=9,
    )
    r.table(
        "Table 3.3: Requirements and capabilities added after the Week 2 baseline",
        ["Addition", "Description", "Decision"],
        [
            ["Role-based access control", "Owner and kitchen roles enforced on the server; kitchen cannot open owner routes", "D-40"],
            ["Owner analytics", "Seven-day orders and revenue, status breakdown, top dishes, governance cards", "Week 9"],
            ["Batch menu operations", "Availability, price, move and delete for up to 200 items in one transaction", "D-88, D-89"],
            ["CSV import/export", "Round-trip menu export, import with dry-run errors, formula-injection protection", "D-88"],
            ["Restaurant location", "Address, latitude and longitude with a Directions link", "Migration 002, D-93"],
            ["Background jobs", "Email, translation pre-warm, stale-cache purge, media cleanup audit", "D-84 to D-87"],
            ["Audit log", "Not implemented; analytics and structured logs cover governance in this version", "Future work"],
        ],
        widths=[3.4, 9.8, 3.0],
        font_size=8.5,
    )

    r.h2("3.4  Non-Functional Requirements")
    r.p(
        "Non-functional requirements are quantified so that they can be tested rather than asserted. "
        "Table 3.4 summarises the categories and targets; the measured results are in Chapter 6 and the "
        "complete statements are in Appendix A."
    )
    r.table(
        "Table 3.4: Quantified non-functional requirements",
        ["ID", "Category", "Target", "Verification"],
        [
            ["NFR-P1", "Performance", "Menu LCP ≤ 2.5 s and interactive ≤ 3 s on 4G for 95% of loads", "Lighthouse, WebPageTest"],
            ["NFR-P2", "Performance", "API p95 ≤ 300 ms and p99 ≤ 800 ms", "Load test"],
            ["NFR-P3", "Performance", "New order on KOT ≤ 2 s for 95% of orders", "Timestamp comparison"],
            ["NFR-P4", "Performance", "Language switch ≤ 1.5 s cached, ≤ 3 s uncached", "Timing"],
            ["NFR-P5", "Performance", "Product images ≤ 200 KB after optimisation", "Network inspection"],
            ["NFR-P6", "Capacity", "500 customer sessions and 25 KOT sockets, ≤ 1% errors", "Load test"],
            ["NFR-S1", "Security", "HTTPS/TLS 1.2+, HTTP redirects, SSL Labs A", "SSL Labs"],
            ["NFR-S2", "Security", "bcrypt cost ≥ 10, no plaintext passwords", "Code review, tests"],
            ["NFR-S3", "Security", "Access token 60 min, refresh ≤ 7 days", "Functional test"],
            ["NFR-S4", "Security", "Lock account 15 min after 5 failed logins", "Functional test"],
            ["NFR-S5", "Security", "Parameterised SQL, no SQL injection or XSS", "OWASP ZAP, review"],
            ["NFR-S6", "Security", "Zero cross-tenant leaks", "Authorization tests"],
            ["NFR-S7", "Privacy", "No name, phone or email required for ordering", "Design review"],
            ["NFR-S8", "Security", "100 req/min/IP; 10/min login; 5/min per table+IP", "Tests, load test"],
            ["NFR-R1", "Reliability", "99.5% monthly uptime", "Uptime monitor"],
            ["NFR-R2", "Reliability", "Daily backups, RPO ≤ 24 h, RTO ≤ 4 h", "Restore test"],
            ["NFR-R3", "Reliability", "KOT reconnects within 10 s and recovers missed orders", "Network test"],
            ["NFR-R4", "Reliability", "No lost orders; persist before confirmation", "Integration tests"],
            ["NFR-R5", "Reliability", "No duplicate orders; idempotent submission", "Concurrency tests"],
            ["NFR-U1", "Usability", "First order ≤ 3 min and ≤ 6 taps", "Usability test"],
            ["NFR-U2", "Usability", "Add a menu item ≤ 2 min", "Usability test"],
            ["NFR-U3", "Accessibility", "WCAG 2.1 AA, Lighthouse accessibility ≥ 90", "Lighthouse, review"],
            ["NFR-U4", "Usability", "At least 5 languages", "Functional test"],
            ["NFR-U5", "Usability", "Touch targets ≥ 44 × 44 px", "UI review"],
            ["NFR-U6", "Usability", "SUS ≥ 70", "Pilot survey"],
            ["NFR-C1", "Compatibility", "Chrome, Safari, Firefox, Samsung Internet; Android 9+, iOS 14+", "Cross-browser test"],
            ["NFR-C2", "Compatibility", "Lighthouse PWA/Performance ≥ 90", "Lighthouse"],
            ["NFR-C3", "Compatibility", "Usable from 320 px to 1280 px", "Responsive test"],
            ["NFR-M1", "Maintainability", "≥ 70% backend business-logic coverage", "Coverage report"],
            ["NFR-M2", "Maintainability", "Onboard a restaurant in ≤ 15 min, no code changes", "Pilot timing"],
            ["NFR-M3", "Scalability", "Scale to 50 restaurants by adding resources", "Design review"],
        ],
        widths=[1.7, 2.5, 8.2, 3.8],
        font_size=8,
    )

    r.h2("3.5  Use Cases")
    r.p(
        "Twelve use cases describe the system from the actor's point of view. They are specified in full "
        "in Appendix A; Table 3.5 lists them and Figure 3.1 shows the actors and their relationships."
    )
    r.table(
        "Table 3.5: Use case catalogue",
        ["ID", "Use case", "Primary actor", "Related requirements"],
        [
            ["UC-01", "Register and log in", "Restaurant owner", "FR-01 to FR-05"],
            ["UC-02", "Manage menu categories", "Restaurant owner", "FR-06, FR-13"],
            ["UC-03", "Manage menu items and variants", "Restaurant owner", "FR-07 to FR-09"],
            ["UC-04", "Update item availability", "Restaurant owner", "FR-11, FR-12"],
            ["UC-05", "Generate table QR code", "Restaurant owner", "FR-14 to FR-16"],
            ["UC-06", "Browse menu via QR", "Customer", "FR-17, FR-18"],
            ["UC-07", "Switch menu language", "Customer", "FR-20, FR-21"],
            ["UC-08", "Filter by dietary and allergens", "Customer", "FR-19, FR-22"],
            ["UC-09", "Place order", "Customer", "FR-23 to FR-28"],
            ["UC-10", "Track order status", "Customer", "FR-29"],
            ["UC-11", "View live orders (KOT)", "Kitchen staff", "FR-30 to FR-32, FR-34"],
            ["UC-12", "Update order status", "Kitchen staff", "FR-33"],
        ],
        widths=[1.6, 5.2, 3.4, 5.8],
        font_size=8.5,
    )
    r.figure(D / "QuickMenuQR_UseCase_Diagram.png", "Figure 3.1: System use case diagram", 6.0)
    r.p(
        "The most important use case is UC-09, placing an order, because it combines pricing, validation, "
        "idempotency and real-time notification. Table 3.6 summarises its specification."
    )
    r.table(
        "Table 3.6: Use case UC-09, place an order",
        ["Element", "Specification"],
        [
            ["Actor", "Customer (anonymous, QR-authenticated table)"],
            ["Preconditions", "The table QR token is valid and the table is active; the cart contains at least one item"],
            ["Main flow", "1. Customer reviews cart and total. 2. Customer optionally adds a note. 3. Customer taps Place order. 4. Server resolves the QR token and reloads every price. 5. Server validates availability and variants. 6. Server writes order, lines, history and counter in one transaction. 7. Server returns order number and tracking token. 8. Customer sees confirmation and live status page."],
            ["Alternative flows", "Item became unavailable → 409 AVAILABILITY_CHANGED with the affected item; invalid quantity → 400 VALIDATION_ERROR; wrong or inactive table → 404 NOT_FOUND; repeated idempotency key → 200 with the original order"],
            ["Postconditions", "Exactly one order exists; a duplicate tap creates no second order; the kitchen receives order:new after commit; the tracking token grants read access to this order only"],
            ["Requirements", "FR-23 to FR-29, FR-30; NFR-R4, NFR-R5, NFR-S6, NFR-S7"],
        ],
        widths=[3.0, 12.8],
        font_size=8.5,
    )

    # ---------------------------------------------------------------- chapter 4
    r.h1("4  System Design")

    r.h2("4.1  Architecture")
    r.p(
        "The system follows a three-tier architecture. The presentation tier is a Next.js 14 App Router "
        "application that serves the customer PWA, the owner dashboard and the kitchen display. The "
        "application tier is a stateless Node.js and Express API that also hosts a Socket.IO server on the "
        "same HTTP server. The data tier is PostgreSQL 16 plus Cloudinary for images. The browser never "
        "talks to the database; every read and write goes through `/api/v1`."
    )
    r.figure(D / "QuickMenuQR_3Tier_Architecture.png", "Figure 4.1: Three-tier architecture and cloud topology", 6.1)
    r.p(
        "Statelessness is deliberate. The API keeps no user session in memory: identity travels in a "
        "short-lived JWT, and the only shared state is PostgreSQL. A five-second public-menu cache exists "
        "per API instance, and duplicating it across instances is safe because every entry has the same "
        "key and owner writes invalidate the whole restaurant namespace (D-57, D-74). This means a second "
        "API instance can be added behind a load balancer for REST traffic without a redesign. Socket.IO "
        "rooms would need a Redis adapter if more than one instance served WebSocket traffic, which is "
        "documented as a scaling step rather than a hidden assumption."
    )
    r.p(
        "Tenant isolation is enforced by construction. The restaurant identifier comes only from the JWT "
        "or from the QR token, never from a request body. Every repository function that touches a "
        "business table takes `restaurantId` as its first argument and filters by `restaurant_id`. A "
        "resource that belongs to another restaurant is reported as `404 NOT_FOUND`, because a `403` would "
        "confirm that the resource exists."
    )

    r.h2("4.2  Data Flow")
    r.p(
        "Figure 4.2 shows the context-level data flow. The customer, owner and kitchen interact with the "
        "web app; the API coordinates authentication, menu data, orders and real-time events; PostgreSQL "
        "is the system of record; Cloudinary stores images; and the translation provider returns "
        "translated text that is cached in the database."
    )
    r.figure(D / "QuickMenuQR_DFD_Level0.png", "Figure 4.2: Data flow diagram, level 0 (context)", 5.9)
    r.p(
        "Figure 4.3 decomposes the API into its main processes. The ordering process is the critical path: "
        "it validates the QR token, recalculates prices from the database, writes the order and its lines "
        "in one transaction, and only after the commit publishes the event that the kitchen consumes."
    )
    r.figure(D / "QuickMenuQR_DFD_Level1.png", "Figure 4.3: Data flow diagram, level 1", 6.1)
    r.p("The order path can be read as a sequence:")
    r.numbered(
        [
            "The customer taps Place order; the web client sends `POST /public/orders` with item ids, "
            "quantities, optional variant ids, an optional note and an `Idempotency-Key`.",
            "The route validates the body with a zod schema; the controller resolves the QR token to an "
            "active table and its restaurant.",
            "The order service loads the current menu items and variants, recomputes every line total in "
            "integer paisa and rejects unavailable items or foreign items.",
            "Inside one transaction the service inserts the order, the order lines with name and price "
            "snapshots, the first status-history row and the increment of `restaurants.order_counter`.",
            "After the commit the service responds `201` with the order number and a derived tracking "
            "token, then emits `order:new` to the room `restaurant:{id}`.",
            "A repeated idempotency key returns `200` with the original order and emits nothing; a failed "
            "transaction leaves no order and no counter increment (NFR-R4, NFR-R5).",
        ]
    )

    r.h2("4.3  Database Design")
    r.p(
        "The relational schema has twelve tables in third normal form, UUID primary keys, and a "
        "`restaurant_id` on every business table. Order lines store a snapshot of the item name, variant "
        "name and unit price, so a past order never changes when the menu changes. The schema contains "
        "25 secondary and unique indexes plus the primary-key indexes: partial and GIN indexes support the "
        "kitchen board, allergen exclusion and trigram name search. A trigger enforces the three-image "
        "limit per item, and a check constraint rejects negative prices. Migration 002 adds the "
        "restaurant address, latitude and longitude for the Directions link."
    )
    r.figure(D / "QuickMenuQR_ERD.png", "Figure 4.4: Entity-relationship diagram", 6.2)
    r.table(
        "Table 4.1: Database tables and their purpose",
        ["Table", "Purpose", "Key constraints and indexes"],
        [
            ["restaurants", "Tenant root: name, slug, currency, default language, order counter, location", "Unique slug; per-restaurant order number"],
            ["users", "Owner and kitchen accounts with bcrypt hash, role and lockout state", "Unique email; `ix_users_restaurant`"],
            ["password_reset_tokens", "Single-use reset tokens stored as SHA-256 hashes", "Unique token hash; `ix_prt_user`"],
            ["categories", "Menu categories with display order", "Unique (restaurant, name); `ix_categories_order`"],
            ["menu_items", "Dishes with price, description, dietary tags, allergens and availability", "GIN on tags, allergens and name trigram; partial available index"],
            ["item_variants", "Sizes or add-ons with their own price", "At most 10 per item (trigger/check); `ix_variants_item`"],
            ["item_images", "Cloudinary public id, URL and order", "At most 3 per item (trigger); `ix_images_item`"],
            ["restaurant_tables", "Table number and unguessable QR token", "Unique QR token; unique (restaurant, table number)"],
            ["orders", "Order header, status, totals, idempotency key and tracking hash", "Unique client request id; active and history indexes"],
            ["order_items", "Line snapshots: name, variant, unit price, quantity, note", "`ix_order_items_order`"],
            ["order_status_history", "Append-only status transitions with timestamps", "`ix_history_order`"],
            ["translations", "Cached translations keyed by entity, field and language", "Unique translation key; source hash for staleness"],
        ],
        widths=[3.1, 7.2, 5.5],
        font_size=8.2,
    )
    r.p(
        "Two design choices deserve emphasis. First, the idempotency key is a unique column on `orders`, "
        "so the database itself guarantees one order per submission attempt even under a race. Second, "
        "the tracking token is derived from the order id with HMAC-SHA256 and only its SHA-256 hash is "
        "stored; a replay can recompute the same token, and a database leak does not reveal the token "
        "(D-1, D-50). Both choices are tested rather than assumed."
    )

    r.h2("4.4  API Design")
    r.p(
        "The API is a REST/JSON interface under `/api/v1`. The final build exposes **39 paths and 50 "
        "operations**: the 43 baseline operations documented in Week 4 plus four batch operations, CSV "
        "export and import, and owner analytics. Every response uses the envelope `{ \"data\": ... }`; "
        "lists add `meta`; errors use `{ \"error\": { \"code\", \"message\", \"requestId\", \"details\"? } }`. "
        "The full OpenAPI 3.0.3 description is in `docs/openapi.yaml` and the endpoint catalogue is "
        "reproduced in Appendix B."
    )
    r.table(
        "Table 4.2: API areas and operation counts",
        ["Area", "Operations", "Examples"],
        [
            ["Health", "1", "`GET /health` with database and job-queue status"],
            ["Authentication and account", "7", "Register, login, refresh, logout, forgot/reset password, me"],
            ["Restaurant and staff", "6", "Profile, analytics, kitchen account management"],
            ["Categories and items", "19", "CRUD, availability, variants, images, batch, CSV"],
            ["Tables and QR", "5", "Create table, download PNG/PDF QR, deactivate"],
            ["Public menu and orders", "4", "Menu by QR token, languages, place order, track order"],
            ["Kitchen orders", "3", "List active/history, detail, status transition"],
            ["Media", "2", "Signed upload signature, item image registration"],
            ["Total", "50", "39 paths"],
        ],
        widths=[4.0, 2.2, 9.6],
        font_size=8.5,
    )
    r.p(
        "Orders follow an explicit state machine. Invalid transitions are rejected with `409 INVALID_STATUS_TRANSITION`, "
        "which protects the kitchen from skipping a step or reviving a served order. Table 4.3 lists the "
        "allowed transitions, and Table 4.4 lists the WebSocket events that keep the kitchen and the "
        "customer status page live."
    )
    r.table(
        "Table 4.3: Order status transitions",
        ["Order status", "Allowed next status"],
        [
            ["new", "preparing, cancelled"],
            ["preparing", "ready, cancelled"],
            ["ready", "served, cancelled"],
            ["served", "cancelled"],
            ["cancelled", "None (final)"],
        ],
        widths=[6.0, 9.8],
        font_size=9,
    )
    r.table(
        "Table 4.4: WebSocket events and rooms",
        ["Event", "Direction", "Room", "Purpose"],
        [
            ["`order:new`", "Server → staff", "`restaurant:{id}`", "New ticket with full kitchen payload"],
            ["`order:status`", "Server → staff/customer", "`restaurant:{id}`, `order:{id}`", "Status changed"],
            ["`kot:sync`", "Server → staff", "socket", "Full active snapshot on connect or reconnect"],
            ["`order:update_status`", "Staff → server (ack)", "—", "One-tap status change with acknowledgement"],
            ["`menu:updated`", "Server → customers", "`menu:{restaurantId}`", "Availability changed"],
            ["`menu:join`", "Customer → server", "—", "Join menu room with a QR token"],
        ],
        widths=[3.4, 3.6, 4.6, 4.4],
        font_size=8.3,
    )
    r.p(
        "The kitchen board uses the socket as the fast path and REST as the safe path. A status change is "
        "sent over the socket with an acknowledgement; if no acknowledgement arrives within three "
        "seconds, the client falls back to `PATCH /orders/{id}/status`. While disconnected, the board "
        "polls every five seconds, and on reconnect `kot:sync` replaces its snapshot, so a missed event "
        "cannot lose an order (NFR-R3)."
    )

    r.h2("4.5  Security Design")
    r.p(
        "Security is treated as a set of enforceable controls rather than a checklist. Table 4.5 maps the "
        "main threats to the control that addresses them in the implementation."
    )
    r.table(
        "Table 4.5: Threat and control matrix",
        ["Threat", "Control", "Where"],
        [
            ["Password theft from a database dump", "bcrypt with cost 10; passwords never logged", "`lib/password.ts`"],
            ["Session theft or long-lived tokens", "60-minute JWT access token; 7-day refresh token in an HttpOnly, Secure, SameSite cookie", "`lib/tokens.ts`, auth routes"],
            ["Brute-force login", "Lockout for 15 minutes after 5 failures; 10 login attempts/min/IP; generic error message", "Auth service, rate limiter"],
            ["Privilege escalation", "Server-side owner/kitchen guards; client cannot send a role; kitchen cannot open owner routes", "`middleware/auth.ts`, dashboard guard"],
            ["Cross-tenant access", "`restaurant_id` from JWT or QR token only; every query filtered; foreign resources return 404", "Repositories, `security.test.ts`"],
            ["SQL injection and XSS", "Parameterised queries; zod validation; React escaping; deny-all CSP on the API", "Repositories, middleware"],
            ["Card/order tampering", "Only item ids and quantities accepted; prices reloaded and totals recalculated on the server", "`services/orderService.ts`"],
            ["Duplicate order from a double tap", "Idempotency key with a unique database constraint; replay returns the original order", "`orders.client_request_id`"],
            ["Order tracking token guessing", "HMAC-derived token; SHA-256 stored; constant comparison; 404 on mismatch", "`domain/tracking.ts`"],
            ["Abuse and scraping", "100 req/min/IP overall, 5/min per table+IP for orders; proxy-aware IP handling", "`server.ts`, `middleware/orderRateLimit.ts`"],
            ["Image upload abuse", "Signed Cloudinary uploads scoped to `quickmenu/{restaurantId}`; public id prefix checked", "`lib/mediaStorage.ts`"],
            ["Secret leakage", "All secrets in environment variables; `.env.example` is the only committed template", "Config, repository"],
        ],
        widths=[4.2, 8.7, 3.0],
        font_size=8.2,
    )
    r.p(
        "The public ordering path is intentionally anonymous: there is no name, phone number or email, so "
        "the privacy exposure of a QR order is limited to the table, the items and an optional note "
        "(NFR-S7). The tracking capability is a bearer token held by the customer's browser; the API "
        "never lists orders publicly."
    )

    r.h2("4.6  User Interface Design")
    r.p(
        "Six primary screens were designed as wireframes in Week 4 and implemented as the final "
        "interface: the customer menu, the cart and order screen, the order status page, the menu builder, "
        "the tables and QR screen, and the kitchen display. The final screens are shown in Appendix E; "
        "Figures 4.5 to 4.10 reproduce the design wireframes."
    )
    r.p(
        "The visual system was rebuilt in Week 9 rather than left at the default component-library look "
        "(D-79). It uses a warm cream canvas, ink-coloured text, a persimmon accent, hairline borders, "
        "Instrument Serif for display headings and Inter for body text, with tabular numerals for prices. "
        "The kitchen board uses a dark canvas so that the three status columns and the yellow notes stand "
        "out in a bright kitchen. Shared primitives live in `apps/web/src/components/ui.ts`, so buttons, "
        "inputs, cards and badges are consistent across the customer, owner and kitchen experiences."
    )
    for path, caption, width in (
        ("QuickMenuQR_Wireframe_1_CustomerMenu.png", "Figure 4.5: Customer menu wireframe (FR-17 to FR-22)", 3.9),
        ("QuickMenuQR_Wireframe_2_CartOrder.png", "Figure 4.6: Cart and order wireframe (FR-23 to FR-28)", 3.9),
        ("QuickMenuQR_Wireframe_3_OrderStatus.png", "Figure 4.7: Order status wireframe (FR-29)", 3.9),
        ("QuickMenuQR_Wireframe_4_MenuBuilder.png", "Figure 4.8: Menu builder wireframe (FR-06 to FR-13)", 5.4),
        ("QuickMenuQR_Wireframe_5_TablesQR.png", "Figure 4.9: Tables and QR wireframe (FR-14 to FR-16)", 5.4),
        ("QuickMenuQR_Wireframe_6_KitchenDisplay.png", "Figure 4.10: Kitchen display wireframe (FR-30 to FR-34)", 5.4),
    ):
        r.figure(D / path, caption, width)
    r.p(
        "Accessibility choices are part of the design, not a later audit. Every input has a label, "
        "interactive toggles expose `aria-pressed`, toast messages use `aria-live=\"polite\"`, primary "
        "buttons use at least 44 px of touch height, focus rings remain visible, and text contrast targets "
        "WCAG 2.1 AA [4]. The customer layout keeps the device width at 360 px by wrapping price ranges and "
        "by allowing the dashboard grid to shrink (D-77). Urdu and Arabic set `dir=\"rtl\"` on the menu "
        "container, so the reading order and alignment flip rather than only the strings."
    )
