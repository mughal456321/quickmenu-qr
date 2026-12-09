# Week 10 Progress Report: QuickMenu QR

**Project:** #031 QuickMenu QR � Dynamic Multi-Language Restaurant Menu & Ordering
**Student:** Muhammad Haroon
**Faculty Advisor:** Dr. Zaigham Mushtaq
**Milestone:** Week 10 of 12 � Automated Testing & Security Audits
**Repository:** https://github.com/mughal456321/quickmenu-qr
**Live prototype:** Runs locally (API on `:4000`, web on `:3000`); configured for the lab Wi-Fi at `http://10.10.102.80:3000/m/<qrToken>`.

### 1. Work Completed

**Automated Test Suite & Code Coverage (>= 70% Target)**
- **API Coverage (`npm run test:coverage` via Vitest v8):**
  - **All files:** **96.05% statements, 86.07% branches, 100% functions, 96.05% lines** (25 test files, 265 passing tests).
  - **Core domain logic (`apps/api/src/domain/`):** **100% statements, 100% branches, 100% functions, 100% lines** across `errors.ts`, `idempotency.ts`, `money.ts`, `payment.ts`, `pricing.ts`, `statusMachine.ts`, and `tracking.ts`.
  - **Application services (`apps/api/src/services/`):** **95.34% statements, 83.48% branches, 100% functions, 95.34% lines**.
- **Shared & Web Tests (`npm test`):**
  - `packages/shared`: 4 passing tests.
  - `apps/web`: 21 passing tests.
  - **Total automated unit/integration tests:** **290 passing**.

**Static Security Scans & OWASP Top 10 Input Sanitization**
- **Static Code & Lint Scans:**
  - `npm run lint` (ESLint + `@typescript-eslint` + `eslint-plugin-unicorn`) and `npm run typecheck` (`tsc --noEmit`) pass with 0 errors across `apps/api`, `apps/web`, and `packages/shared`.
  - Static pattern scan across `apps/api/src` and `apps/web/src` confirmed **0** occurrences of `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, or `new Function(`.
- **OWASP Top 10 Mitigations Verified (`apps/api/src/routes/security.test.ts` � 7 tests + route suites):**
  - **Broken Access Control (A01):** `authenticate` + `requireRole("owner")` RBAC gates and tenant-scoped SQL queries (`restaurant_id = $1`) reject cross-tenant access and `kitchen` role escalation with `403 Forbidden`.
  - **Injection & Input Validation (A03):** All API request bodies/params are validated with Zod schemas (`@quickmenu/shared`), PostgreSQL queries use parameterized bindings (`$1, $2, ...`), and CSV export prefixes formula-leading characters (`=`, `+`, `-`, `@`) with `'` to prevent spreadsheet formula injection.
  - **Security Misconfiguration & Headers (A05):** `helmet` deny-all CSP, `X-Powered-By` disabled, strict CORS allow-list, and `express-rate-limit` on `/api/` routes.

**Dependency Vulnerability Patching (`npm audit`)**
- Ran `npm audit fix` (non-breaking updates) to patch `body-parser`, `engine.io`, `glob`, and `tar`.
- **Production dependencies (`npm audit --omit=dev`):** Reduced from **29 vulnerabilities** (15 moderate, 8 high, 6 critical) to **11 remaining** (3 moderate, 6 high, 2 critical � all requiring major breaking-change upgrades: `next@16`, `zod@4`, `uuid@14`, `socket.io-client@4.2`).

### 2. Verified Deliverables
- `npm run lint` � **passing**
- `npm run typecheck` � **passing**
- `npm run test:coverage` � **265 API tests passing**, **96.05% statements / 86.07% branches / 100% functions / 96.05% lines** (`domain/` at **100%**)
- `npm test` � **290 tests passing** (265 API, 4 shared, 21 web)
- Static security scan � **0** dangerous DOM/eval sinks
- `npm audit --omit=dev` � patched non-breaking advisories (11 major-version-only advisories remaining)

**Documents and links (viewable online)**

| Document | Week | Link |
|---|---|---|
| Week 9 Progress Report | 9 | [Week9_Progress_Report.md](Week9_Progress_Report.md) |
| Week 8 Progress Report | 8 | [Week8_Progress_Report.md](Week8_Progress_Report.md) |
| Source code repository | 5 to 10 | [github.com/mughal456321/quickmenu-qr](https://github.com/mughal456321/quickmenu-qr) |

**Documents and links (viewable online)**

| Document | Week | Link |
|---|---|---|
| **Implementation specification 08A: integrations, background jobs, fallbacks, secondary features** | 8 | [Open](https://claude.ai/artifact/EYKVc2BzMWrT5JYP5Ni7F5) |
| Mid-Term Progress Report | 7 | [Open](https://claude.ai/artifact/45bnkzSfWMmP1G7J76WbWZ) |
| Smoke Test Checklist and Live Demo Guide | 7 | [Open](https://claude.ai/artifact/Ruhgfu1eL1waKdL98Rhm6P) |
| Implementation specification 06A: order engine and vertical slice | 6 | [Open](https://claude.ai/artifact/YDe17joZKx5cW2WzBJdQwA) |
| Engineering rules for the build (AGENTS.md) | 6 | [Open](https://claude.ai/artifact/73EFcoBj83tDQbHXHYzJft) |
| Database, API Contract and Wireframes | 4 | [Open](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx) |
| Architecture and Cloud Topology | 3 | [Open](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT) |
| Software Requirements Specification (IEEE 830) | 2 | [Open](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY) |
| Source code repository | 5 to 8 | [github.com/mughal456321/quickmenu-qr](https://github.com/mughal456321/quickmenu-qr) |

**Where this week's requirements come from**

| Topic | Source | Link |
|---|---|---|
| Search, dietary and allergen filters (FR-19, FR-22); multi-language menu (FR-20, FR-21); password reset (FR-04) | SRS functional requirements | [Section 3.2](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#32-functional-requirements) |
| Translation speed, reliability, and privacy targets | SRS non-functional requirements | [Section 3.4](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#34-non-functional-requirements-quantifiable) |
| Payment scope exclusion | SRS scope | [Section 1.2](https://claude.ai/artifact/M1eNnUTWyVoFcBg3g2ySwY#12-scope) |
| Cloud services and reasons | Architecture | [Section 7](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#7-cloud-topology-and-infrastructure-stack) |
| Security architecture | Architecture | [Section 8](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#8-security-architecture) |
| Scalability, reliability, monitoring | Architecture | [Section 9](https://claude.ai/artifact/Xi5fi2Gg9PGBu6Wn28qDuT#9-scalability-reliability-and-monitoring) |
| Translation cache table | Database design | [Section 2.5](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#25-data-dictionary) |
| Error codes (including translation unavailable) | API contract | [Section 3.3](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#33-error-format) |
| Menu management endpoints | API contract | [Section 3.4](https://claude.ai/artifact/K5bggkXJ8Aw1YjC45bdchx#34-endpoint-catalogue) |

### 3. Next Week Objectives
- Plan and execute major-version dependency upgrades (`next`, `zod`, `uuid`) in a dedicated branch if required before final submission.
- Run full Playwright E2E suite and push Week 9�10 changes to `origin/master`.
- Proceed to Week 11 milestone deliverables.