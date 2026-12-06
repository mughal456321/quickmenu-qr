# Week 8 Progress Report: QuickMenu QR

**Project:** #031 QuickMenu QR – Dynamic Multi-Language Restaurant Menu & Ordering
**Student:** Muhammad Haroon
**Faculty Advisor:** Dr. Zaigham Mushtaq
**Milestone:** Week 8 of 12 – Secondary Modules & Third-Party APIs
**Repository:** https://github.com/mughal456321/quickmenu-qr
**Live prototype:** Runs locally (API on `:4000`, web on `:3000`); the env files are configured for the lab Wi-Fi address `http://10.10.102.80:3000/m/<qrToken>` (update both env files if the laptop's IP changes).

### 1. Work Completed

**Third-party API integrations**

Every external service sits behind a small interface in the code, so a provider can be replaced and the core ordering flow keeps working when a service fails.

| Service | Purpose in QuickMenu QR | How it is integrated | Status |
|---|---|---|---|
| **Google Gemini AI** | Translates the menu into other languages (English, Urdu, Arabic, Chinese, French). The optional owner-only "suggest a description" helper was **not built** (it is optional in 08A; recorded as D-90). | Server-side `GeminiTranslationProvider` behind the `TranslationProvider` interface; batches of at most 40 strings, temperature 0, JSON output; zod-validated; results cached in the `translations` table | Done in code and tests. No live call was made because no Gemini key was available in this environment. |
| **Email (SMTP)** | Password reset and welcome emails | `Mailer` interface with a nodemailer `SmtpMailer` and a `ConsoleMailer`; emails go through the `email.send` job queue with retries | Done |
| **Maps** | Customers can open the restaurant's location from the menu | Address and coordinates stored per restaurant; a "Directions" link uses the Google Maps URL scheme (no API key needed) | Done |
| **Cloudinary** | Food photo storage and optimization | Signed uploads; delivery through its CDN (from Week 6/7 work) | Done |
| **Payment processing** | **Not integrated by design.** Online payment is out of scope in the approved SRS (section 1.2); customers pay at the counter | A `PaymentProvider` interface with a `CashAtCounterProvider` default and `docs/adr/payment-extension.md` as the extension point | Done as an interface only, matching the scope decision |

**Reliability layer for external calls**
- A reusable wrapper (`apps/api/src/integrations/`) for outbound calls: 3 s timeout, retries with exponential backoff and jitter for idempotent calls, and a **circuit breaker** (opens after 5 failures in 60 seconds, stays open for 60 seconds, then half-open)
- Typed errors: `ExternalTimeout`, `ExternalRateLimited`, `ExternalUnavailable`, `ExternalBadResponse`
- API keys are read from environment variables on the server only; a missing key switches the integration to a safe fallback mode
- Logs contain the service, attempt and failure type, never secrets or customer data
- Daily call limit for Gemini to control cost (`GEMINI_DAILY_CALL_LIMIT`, counted per UTC day)

**Error fallbacks (the menu and ordering never stop working)**

| If this fails | The system does this |
|---|---|
| Gemini is slow, rate limited, or down | Serves the cached translation, or the original text with `warnings: ["TRANSLATION_UNAVAILABLE"]` |
| Gemini returns a malformed answer | Retries once, otherwise falls back; bad output is never cached |
| Daily Gemini limit reached | Falls back to the original language and logs a warning |
| Email server is down | The job retries up to 5 times with backoff; the request already returned `202` |
| Image upload service is down | The owner sees a clear message and can save the item without a photo |
| Background worker crashes | Jobs stay queued in PostgreSQL and resume after restart |
| A batch operation fails halfway | The database transaction rolls back and nothing is changed |

**Background tasks**
- Job queue built on PostgreSQL with **pg-boss 12**, so no Redis or extra infrastructure is needed
- `email.send`: queued emails with 5 retries and exponential backoff
- `translation.prewarm`: after the owner changes menu text, translations for the restaurant's existing languages are prepared in the background; repeated changes are debounced for 30 seconds
- `translation.purge-stale`: daily cleanup of cached translations whose `source_hash` no longer matches the source text
- `media.cleanup`: daily check of unused images. It is **log-only** in this version (counts referenced images and deletes nothing), as allowed by Part F
- `GET /health` extended with `jobs: { queued, failed }`
- A standalone worker entry point exists (`npm run start:worker`); in development the API process also starts the same workers

**Secondary features**
- **Search:** typo-tolerant search by dish name (PostgreSQL `pg_trgm` GIN index)
- **Filters:** dietary filters (vegetarian, vegan, halal, gluten-free) and allergen exclusion (nuts, dairy, gluten, eggs, seafood, soy) with a visible "Clear all filters" button and the empty-result message "No dishes match your search or filters."
- **Batch operations for the owner** (all-or-nothing transactions, maximum 200 items per request, tenant-isolated):
  - mark many items available or out of stock
  - change prices by a percentage or a fixed amount (both are deltas; results rounded to 2 decimals and rejected below 0)
  - move items to another category
  - delete several items with confirmation
  - **CSV export** of the whole menu and **CSV import** with a dry-run preview of row errors
- CSV safety: formula-injection protection on export (`=`, `+`, `-`, `@` prefixed with `'`), validation identical to single-item rules via `itemCreateSchema`, maximum 1,000 rows, all-or-nothing import

**Safety decision on AI use:** AI is used only to translate existing menu text. The optional description helper was deliberately not built (D-90), and allergen and dietary information is **never** filled in or changed by AI, because incorrect allergen data could harm customers. The owner always enters and confirms it.

**Design changes recorded**
- New database migration `002_restaurant_location.sql` (address, latitude, longitude, with range checks)
- Batch and CSV endpoints added to the API contract as an addendum (3.4.2a/3.4.2b) to the Week 4 document and logged in `DECISIONS.md` (D-84..D-93)
- `docs/INTEGRATIONS.md` created: one row per external service with purpose, authentication, limits, fallback, cost note, and where the secret lives

### 2. Verified Deliverables
- Automated tests: **287 passing** (262 API, 4 shared, 21 web); API business-logic coverage **96.08 % statements, 86.01 % branches, 100 % functions, 96.08 % lines** (target 70 % or higher)
- Tests prove: circuit breaker and retry behavior; Gemini provider handles wrong-length, empty, over-long, and malicious (prompt-injection) text; the public menu still returns `200` with `TRANSLATION_UNAVAILABLE` when translation fails; email retries and the reset flow still returns `202` when SMTP is down; Directions URL built correctly and hidden without a location; batch all-or-nothing rollback; other restaurants' items rejected with `404`; CSV round trip, formula-injection escaping, per-row import errors, and the 1,000-row cap
- Live check with a real Gemini key: **not run** — no Gemini key was available in this environment. The provider is covered by mocked-HTTP tests (valid batch, wrong length, empty string, timeout, rate limit, retry-once, daily limit, prompt injection).
- Failure check: verified by automated fallback tests; with the provider unavailable the menu loads in the original language with the warning and ordering continues.
- Email check: verified by automated tests; the console transport prints reset emails locally, and `POST /auth/forgot-password` still returns `202` when the mailer throws.
- Evidence: no screenshots are attached to this submission. The verifiable evidence is in the repository:
  - provider and fallback tests: `apps/api/src/lib/translation.test.ts`, `apps/api/src/routes/tables.test.ts`
  - integration wrapper: `apps/api/src/integrations/http.test.ts`
  - mail and jobs: `apps/api/src/mail/mailer.test.ts`, `apps/api/src/jobs/*.test.ts`
  - location/Directions: `apps/api/src/routes/restaurant.test.ts`
  - batch/CSV: `apps/api/src/routes/menuBatch.test.ts`
- CI pipeline: passing — lint, typecheck, migrations, unit/integration tests, coverage, API and web builds, and all 5 Playwright end-to-end flows ([GitHub Actions run 47643760373](https://github.com/mughal456321/quickmenu-qr/actions/runs/47643760373))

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
- Run one real Gemini call with a key and record the Urdu/Arabic/Chinese/French output and the cache hit on the second load (acceptance criterion 2).
- Capture the evidence set for the Week 8 review: translated menu, batch price change, CSV import error preview, pg-boss rows, and `/health` with queue stats.
- Deploy the Week 8 changes to staging and re-run the smoke test there.
- Review the batch and CSV workflow with the pilot owner and fix any usability issues.
- Triage the open `npm audit` advisories (22 known: 10 moderate, 7 high, 5 critical) and upgrade the affected packages.
- Keep all automated tests and the smoke test passing in CI after every change.
