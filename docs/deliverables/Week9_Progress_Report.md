# Week 9 Progress Report: QuickMenu QR

**Project:** #031 QuickMenu QR � Dynamic Multi-Language Restaurant Menu & Ordering
**Student:** Muhammad Haroon
**Faculty Advisor:** Dr. Zaigham Mushtaq
**Milestone:** Week 9 of 12 � Admin Workstation & Consumer UX Polish
**Repository:** https://github.com/mughal456321/quickmenu-qr
**Live prototype:** Runs locally (API on `:4000`, web on `:3000`); configured for the lab Wi-Fi at `http://10.10.102.80:3000/m/<qrToken>`.

### 1. Work Completed

**Protected Admin Workstation & Role-Based Access Control (RBAC)**

- **Owner-only Analytics & Governance API (`GET /api/v1/restaurant/analytics`):**
  - Protected by `authenticate` and `requireRole("owner")` in `apps/api/src/routes/restaurant.ts` and `apps/api/src/controllers/restaurantController.ts`.
  - Unauthenticated requests return `401`, `kitchen` staff requests return `403 Forbidden`, and `owner` requests return tenant-scoped telemetry and governance data.
- **Dashboard RBAC Guard (`apps/web/src/app/dashboard/layout.tsx`):**
  - Enforces `owner` role on all `/dashboard/*` workstation routes (excluding the legacy `/dashboard/orders` staff view) and redirects `kitchen` accounts to `/kitchen`.
  - Added **Analytics** (`Telemetry & governance`) to the owner sidebar navigation.

**Telemetry Charts & Governance Analytics**

- **Backend Aggregation (`apps/api/src/services/analyticsService.ts`):**
  - **7-day order & revenue telemetry:** Daily order counts and non-cancelled revenue over the last 7 days using PostgreSQL `generate_series`.
  - **Order status breakdown:** Live counts grouped by order lifecycle status.
  - **Top 5 ordered dishes:** Aggregated from `order_items` and `orders` (excluding cancelled orders).
  - **Governance summary:** Active vs. total kitchen staff, active tables, in-stock vs. total menu items, cached translations count, and background job queue stats (`queued`, `failed`) via `getJobStats()`.
- **Admin Analytics UI (`apps/web/src/app/dashboard/analytics/page.tsx`):**
  - Governance summary cards (Kitchen Staff, Menu Availability, Tables & Cache, Background Jobs).
  - 7-Day Order Volume bar chart, Order Status Breakdown progress bars, and Top Ordered Dishes table.

**Consumer UX Polish (Responsive Mobile & Toast Notifications)**

- **Toast Notifications (`apps/web/src/app/m/[qrToken]/CustomerMenu.tsx`):**
  - Wired `useToast()` from `apps/web/src/components/Toast.tsx` so adding an item (or variant) to the cart triggers a non-intrusive, screen-reader-friendly (`aria-live="polite"`) confirmation toast.
  - Preserved responsive mobile layout (`360x740` viewport), sticky cart bar, and existing Playwright E2E selectors.

### 2. Verified Deliverables

- **Lint (`npm run lint`):** Passing across `apps/api`, `apps/web`, and `packages/shared`.
- **Typecheck (`npm run typecheck`):** Passing (`tsc --noEmit`) across `apps/api`, `apps/web`, and `packages/shared`.
- **Automated tests (`npm test`):** **290 passing** (`265` API across 25 test files, `4` shared, `21` web).
  - Includes 3 new RBAC & telemetry tests in `apps/api/src/routes/restaurant.test.ts` (`401` unauthenticated, `403` for `kitchen` role, `200` with 7-day telemetry and governance summary for `owner`).

**Documents and links (viewable online)**

| Document                 | Week   | Link                                                                                 |
| ------------------------ | ------ | ------------------------------------------------------------------------------------ |
| Week 8 Progress Report   | 8      | [Week8_Progress_Report.md](Week8_Progress_Report.md)                                 |
| Mid-Term Progress Report | 7      | [Week7_Progress_Report.md](Week7_Progress_Report.md)                                 |
| Source code repository   | 5 to 9 | [github.com/mughal456321/quickmenu-qr](https://github.com/mughal456321/quickmenu-qr) |

**Documents and links (viewable online)**

| Document                                                                                           | Week   | Link                                                                                 |
| -------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| **Implementation specification 08A: integrations, background jobs, fallbacks, secondary features** | 8      | [Open](https://claude.ai/artifact/EYKVc2BzMWrT5JYP5Ni7F5)                            |
| Mid-Term Progress Report                                                                           | 7      | [Open](https://claude.ai/artifact/45bnkzSfWMmP1G7J76WbWZ)                            |
| Smoke Test Checklist and Live Demo Guide                                                           | 7      | [Open](https://claude.ai/artifact/Ruhgfu1eL1waKdL98Rhm6P)                            |
| Implementation specification 06A: order engine and vertical slice                                  | 6      | [Open](https://claude.ai/artifact/YDe17joZKx5cW2WzBJdQwA)                            |
| Engineering rules for the build (AGENTS.md)                                                        | 6      | [Open](https://claude.ai/artifact/73EFcoBj83tDQbHXHYzJft)                            |
| Database, API Contract and Wireframes                                                              | 4      | [Open](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx)                            |
| Architecture and Cloud Topology                                                                    | 3      | [Open](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT)                            |
| Software Requirements Specification (IEEE 830)                                                     | 2      | [Open](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY)                            |
| Source code repository                                                                             | 5 to 8 | [github.com/mughal456321/quickmenu-qr](https://github.com/mughal456321/quickmenu-qr) |

**Where this week's requirements come from**

| Topic                                                                                                           | Source                          | Link                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Search, dietary and allergen filters (FR-19, FR-22); multi-language menu (FR-20, FR-21); password reset (FR-04) | SRS functional requirements     | [Section 3.2](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#32-functional-requirements)                  |
| Translation speed, reliability, and privacy targets                                                             | SRS non-functional requirements | [Section 3.4](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#34-non-functional-requirements-quantifiable) |
| Payment scope exclusion                                                                                         | SRS scope                       | [Section 1.2](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#12-scope)                                    |
| Cloud services and reasons                                                                                      | Architecture                    | [Section 7](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#7-cloud-topology-and-infrastructure-stack)     |
| Security architecture                                                                                           | Architecture                    | [Section 8](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#8-security-architecture)                       |
| Scalability, reliability, monitoring                                                                            | Architecture                    | [Section 9](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#9-scalability-reliability-and-monitoring)      |
| Translation cache table                                                                                         | Database design                 | [Section 2.5](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#25-data-dictionary)                          |
| Error codes (including translation unavailable)                                                                 | API contract                    | [Section 3.3](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#33-error-format)                             |
| Menu management endpoints                                                                                       | API contract                    | [Section 3.4](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#34-endpoint-catalogue)                       |

### 3. Next Week Objectives

- Run the full Playwright E2E suite against the updated Week 9 Admin Analytics and Consumer Menu views.
- Commit and push Week 9 changes to `origin/master` and verify GitHub Actions CI passes.
- Proceed to Week 10 milestone deliverables.
