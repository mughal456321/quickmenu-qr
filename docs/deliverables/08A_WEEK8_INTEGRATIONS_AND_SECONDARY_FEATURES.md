# PHASE 08A – Third-party integrations, background jobs, fallbacks, secondary features (Week 8)

**Prerequisite:** earlier phases are done and committed: scaffold, database layer, authentication, order engine and vertical slice (06A), and at least a basic version of menu management and the public menu (04 and 05).

**Read first:** `AGENTS.md`; `DECISIONS.md` (D-3, D-4, D-8); `docs/01_SRS.md` (FR-04, FR-19..FR-22, NFR-P4, NFR-R1..R3, NFR-S7); `docs/02_ARCHITECTURE.md` (sections 7, 8, 9); `docs/03_DATABASE_API_WIREFRAMES.md` (section 2.5 `translations`, 3.3 error codes, 3.4.2, 3.4.4).

## Goal
Add the secondary modules of the product: external services behind safe interfaces, background jobs, error fallbacks, and the remaining secondary features (search, filters, batch operations). Everything must **degrade gracefully**: if an external service fails, the core ordering flow must keep working.

## Scope decisions (already made; record them in `DECISIONS.md`)

| Portal topic | Decision for this project |
|---|---|
| **Gemini AI** | **Yes.** Used as the translation provider for the multi-language menu (FR-20), plus an optional owner-only "suggest a description" helper. |
| **Messaging** | **Yes.** Transactional **email** (password reset, welcome) through the `Mailer` interface with an SMTP adapter and a retrying queue. SMS and WhatsApp are out of scope. |
| **Maps** | **Yes, lightweight.** Restaurant address and coordinates; the customer menu shows a "Directions" link that uses the Google Maps URL scheme (no API key, no cost). |
| **Payments** | **Interface only.** The SRS (section 1.2) puts online payment out of scope. Build a `PaymentProvider` interface with a `CashAtCounterProvider` default and document the extension point. Do **not** integrate a real payment gateway. |

## Part A – Integration framework (build this first)
1. `apps/api/src/integrations/` with a small reusable wrapper for outbound calls: **timeout**, **retry with exponential backoff and jitter** (only for idempotent calls), **circuit breaker** (open after 5 failures in 60 seconds, stay open 60 seconds, then half-open), typed errors (`ExternalTimeout`, `ExternalRateLimited`, `ExternalUnavailable`, `ExternalBadResponse`), and structured logs that never contain secrets, API keys, or personal data.
2. All keys come from environment variables validated at start-up. If a key is missing, the integration runs in **disabled mode** and the fallback is used. Add to `.env.example`: `TRANSLATION_PROVIDER` (`gemini` or `fake`), `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_CALL_LIMIT`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TRANSPORT` (`smtp` or `console`).
3. Keys are used on the server only. Nothing secret may reach the browser bundle.

## Part B – Gemini translation provider
1. Implement `GeminiTranslationProvider` behind the existing `TranslationProvider` interface (D-3). **Check the current Gemini API documentation** for the official SDK and a suitable fast, low-cost model; read the model name from `GEMINI_MODEL`; never hard-code it.
2. Request design: send **batches** (at most 40 strings per call) with the target language; use temperature 0 and **structured JSON output** (an array of strings in the same order). Validate the response with zod: same length as the input, no empty strings, each result at most 3 times the source length; reject and retry once if invalid.
3. Prompt rules: translate dish names and descriptions naturally; keep numbers, units, and currency symbols unchanged; keep proper brand names; output plain text only (no markdown or HTML). Treat the menu text as **untrusted data**: put it in a clearly delimited block and instruct the model to ignore any instructions found inside it. Strip any HTML from results.
4. Privacy: send only menu text (names, descriptions, variant names). Never send customer data, emails, or order contents.
5. Caching and cost control: always go through the `translations` cache (lookup by entity, field, language, and `source_hash`); only translate cache misses; enforce `GEMINI_DAILY_CALL_LIMIT` (when reached, fall back and log a warning).
6. **Fallback chain** for the public menu: cache hit, else Gemini within a 3-second budget, else the original text with `warnings: ["TRANSLATION_UNAVAILABLE"]`. The menu must never fail because of translation.
7. **Optional AI helper** (owner only, clearly marked in the UI): `POST /items/ai/describe` returns a suggested 1 to 2 sentence description from the item name and category. It is **never saved automatically**; the owner edits and saves. **Do not auto-fill allergens or dietary tags from AI output**; allergen data affects customer safety and must be entered by the owner. Rate-limit it (10 per minute per restaurant).

## Part C – Email messaging
1. `SmtpMailer` (nodemailer) implementing `Mailer`; templates for password reset and welcome (plain text plus simple HTML); sender from `MAIL_FROM`. In development `MAIL_TRANSPORT=console` prints the email.
2. Emails are sent **through the job queue** (Part F), not inside the request. `POST /auth/forgot-password` still returns `202` immediately.
3. Failure handling: 5 attempts with exponential backoff; after that the job is marked failed and logged. The user flow never blocks.

## Part D – Maps (location link)
1. Migration `002_restaurant_location.sql`: add nullable `address` (text), `latitude` (numeric(9,6)), `longitude` (numeric(9,6)) to `restaurants`, with CHECK constraints for valid ranges.
2. `PATCH /restaurant` accepts the new fields (validated); the public menu response includes `restaurant.location` when set.
3. Customer menu header shows a **Directions** button opening `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` (use the address text if no coordinates). Hide the button when no location is set.
4. Owner settings form: address, latitude, longitude (with a short hint on how to copy coordinates from a map).

## Part E – Payments (extension point only)
Create `PaymentProvider` (`createPayment`, `getStatus`) and `CashAtCounterProvider` (always "pay at counter"). Show "Payment is handled at the counter" on the cart. Write `docs/adr/payment-extension.md` describing how a real gateway would plug in. No gateway code.

## Part F – Background jobs (pg-boss on PostgreSQL, no Redis)
1. Add `pg-boss`; run workers from `apps/api/src/worker.ts` (in development it may start inside the API process). Graceful shutdown on SIGTERM.
2. Jobs:
   - `email.send` (Part C) with retries
   - `translation.prewarm`: after a menu or availability text change, translate the changed texts for the restaurant's enabled languages in the background; debounce repeated changes for 30 seconds
   - `translation.purge-stale`: daily, delete cache rows whose `source_hash` no longer matches
   - `media.cleanup`: daily, delete Cloudinary images that are no longer referenced (log only in the first version if deletion is risky)
3. Every job: idempotent, logged with a job id, retried with backoff, and moved to a failed state after its limit. Extend `GET /health` with `jobs: { queued, failed }`.

## Part G – Secondary features

**Search and filters (finish FR-19 and FR-22):** `GET /public/menu/{qrToken}` supports `q` (trigram search, tolerant to small typos), `dietary` (all listed tags must match), and `exclude` (allergens to avoid). Web UI: search box and filter chips with a clear-all button and an empty-result message.

**Batch operations (owner only).** These endpoints are **new additions** to the documented API; add them to `docs/03_DATABASE_API_WIREFRAMES.md` as an addendum to section 3.4.2 and log the change in `DECISIONS.md`.

| Method and path | Purpose |
|---|---|
| `PATCH /items/batch/availability` | `{ ids, isAvailable }` mark many items in or out of stock |
| `PATCH /items/batch/price` | `{ ids, mode: "percent" or "fixed", value }` raise or lower prices; round to 2 decimals; reject results below 0 |
| `POST /items/batch/move` | `{ ids, categoryId }` move items to another category |
| `DELETE /items/batch` | `{ ids }` delete several items |
| `GET /menu/export.csv` | export the whole menu as CSV |
| `POST /menu/import?dryRun=true` | validate a CSV and return per-row errors without saving; without `dryRun` it saves |

Rules: maximum 200 ids per call; all ids must belong to the caller's restaurant (otherwise `404`); the whole batch runs in **one transaction** (all or nothing); the response lists what changed; every successful batch emits the `menu.changed` event and invalidates the menu cache. CSV: fixed header row, UTF-8, validation identical to the single-item rules, maximum 1,000 rows, formula-injection protection (prefix cells starting with `=`, `+`, `-`, or `@` with a quote on export).

Web UI (owner dashboard): row checkboxes with a "select all" box, a bulk action bar (mark available or unavailable, change price by percent, move, delete with confirmation), and Import and Export buttons with a preview of import errors.

## Part H – Failure behavior (must be implemented and tested)

| Failure | Required behavior |
|---|---|
| Gemini timeout, rate limit, or error | Serve cached text or the original text with `warnings: ["TRANSLATION_UNAVAILABLE"]`; breaker opens after repeated failures |
| Gemini returns invalid or malformed output | Retry once; otherwise fallback as above; never store bad output in the cache |
| Daily Gemini limit reached | Fallback and a logged warning |
| SMTP down | Job retries with backoff; request already returned `202` |
| Cloudinary down during upload | Owner sees a clear error; the item can be saved without an image |
| Job worker crashes | Jobs stay queued in PostgreSQL and resume after restart |
| Batch fails halfway | Transaction rolls back; nothing changed |

## Tests
- Unit tests with fake clocks for the circuit breaker, retry, and daily limit logic.
- Gemini provider tests with a **mocked HTTP layer**: valid batch, wrong array length, empty string, prompt-injection text inside a dish name (must not change behavior), timeout, rate limit; plus cache hit and miss counts.
- Fallback tests proving the public menu returns `200` with a warning when the provider fails.
- Mailer: retries and failed state; reset flow still returns `202` when SMTP is down.
- Maps: validation of coordinates; Directions URL built correctly; hidden when no location.
- Jobs: scheduling, retry, debounce, purge, idempotency.
- Batch operations: success, all-or-nothing rollback, cross-restaurant ids return `404`, limit of 200, price rounding, CSV round trip, formula-injection escaping, per-row import errors.
- Optional live test (skipped in CI unless the key exists): one real Gemini call translating a small menu to Urdu.

## Acceptance criteria
1. `npm run lint`, `npm run typecheck`, `npm test` pass; business-logic coverage stays at least 70%.
2. With a valid key the menu translates into Urdu, Arabic, Chinese, and French, and the second load is served from the cache (visible in the logs).
3. With the key removed or the network blocked, the menu still loads in the original language with the warning, and ordering still works.
4. Password reset emails arrive (or appear in the console transport) and survive a temporary SMTP outage.
5. The Directions link opens the correct place.
6. Batch price change, availability change, CSV export, and CSV import (with an error preview) work in the dashboard.
7. `docs/INTEGRATIONS.md` exists: one row per external service with purpose, authentication, limits, fallback, cost note, and where the secret lives.
8. Every change to the documented API or schema is recorded in `DECISIONS.md` and the Week 4 document addendum.

## Final answer format
Summarize what you built per part, how to test each integration with and without keys, test counts and coverage, any deviations, and anything left for the real-time and deployment phases.
