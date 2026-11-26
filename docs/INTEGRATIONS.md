# External integrations

One row per external service. Every service sits behind an interface in
`apps/api/src`, so it can be replaced or switched off without touching the
ordering flow. Secrets are read from environment variables on the server only;
nothing secret is exposed through `NEXT_PUBLIC_*` or shipped to the browser.

| Service | Purpose | Authentication | Limits we respect | Fallback when it fails or is not configured | Cost note | Where the secret lives |
|---|---|---|---|---|---|---|
| **Google Gemini** (`generativelanguage.googleapis.com`, model from `GEMINI_MODEL`) | Translates menu names, descriptions and variant names for FR-20/FR-21. Batches of at most 40 strings, temperature 0, JSON array output. | `x-goog-api-key` header built from `GEMINI_API_KEY`. | `GEMINI_DAILY_CALL_LIMIT` (default 500) counted per UTC day; 3 s timeout per batch; one retry only for a malformed answer; a circuit breaker opens after 5 failures in 60 s. | The `translations` cache first; if the call fails, the original text is served with `warnings: ["TRANSLATION_UNAVAILABLE"]`. Empty key = disabled mode. | Free tier exists; paid usage is billed per token. The daily cap bounds the worst case. | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_CALL_LIMIT` in the API environment (`.env`, Render environment). |
| **SMTP mail server** (any provider; `nodemailer`) | Password-reset (FR-04) and welcome email. Plain text plus simple HTML, sender from `MAIL_FROM`. | `SMTP_USER` + `SMTP_PASS` (`SMTP_PASSWORD` is accepted as a legacy alias). | One email per job; `email.send` retries 5 times with exponential backoff and a 60 s job expiry. | `MAIL_TRANSPORT=console` prints the message to the API log. With SMTP selected and down, the request still returns `202` and the job retries; a direct-send fallback is used when no worker is running. | Depends on the mail provider; the console transport costs nothing. | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MAIL_TRANSPORT`. |
| **Google Maps URL scheme** | Directions button on the customer menu (FR-19 area). | None. Uses `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>` (or the address text). | No API calls from our servers; the customer's browser opens the link. | The button is hidden when the restaurant has no address and no coordinates. | Free; no API key and no billing account. | No secret. Address/latitude/longitude are restaurant data (`002_restaurant_location.sql`). |
| **Cloudinary** | Food-photo storage and CDN delivery (FR-09, FR-11, NFR-P5). | Signed uploads: `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` sign a short-lived server-side signature; the browser uploads with `CLOUDINARY_CLOUD_NAME`. | 3 images per item; upload signature expires quickly; delivery URLs request `f_auto,q_auto,w_<width>`. | `FakeMediaStorage` is used in tests and whenever the three variables are empty, returning deterministic local demo URLs. An upload failure shows the owner an error and the item saves without a photo. | Free plan is enough for a pilot; paid plans scale by transformations and bandwidth. | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (API only). |
| **Payment gateway** | **Not integrated by design.** The SRS (section 1.2) keeps online payment out of scope; customers pay at the counter. | — | — | `CashAtCounterProvider` always reports "pay at counter". `docs/adr/payment-extension.md` describes how a real gateway would implement `PaymentProvider`. | Zero, because no gateway is called. | None. |

## Supporting infrastructure (not a third party)

| Component | Purpose | Notes |
|---|---|---|
| **pg-boss on PostgreSQL** | Durable background queue for `email.send`, `translation.prewarm`, `translation.purge-stale`, `media.cleanup`. | Jobs live in the same database as the app, so no Redis is needed and a worker crash does not lose work. `GET /health` reports `jobs: { queued, failed }`. |
| **Wikimedia Commons demo photos** | Offline demo menu imagery for local installs. | Files ship in `apps/web/public/demo/` and are credited in `ATTRIBUTION.md`; production uses Cloudinary. |

## Failure matrix

| Failure | Behaviour |
|---|---|
| Gemini timeout / rate limit / 5xx | Cached text, else the original text plus `TRANSLATION_UNAVAILABLE`; the breaker opens after repeated failures. |
| Gemini malformed JSON, wrong array length, empty or over-long string | Retried once; still bad = fallback; nothing bad is written to the cache. |
| Gemini daily cap reached | Fallback and a logged warning. |
| SMTP down | `202` already returned; the job retries with backoff and ends in the failed state after 5 attempts. |
| Cloudinary down | Clear owner-facing error; the item can be saved without an image. |
| Worker crash | Jobs stay in PostgreSQL and resume when a worker starts. |
| Batch/CSV failure halfway | The transaction rolls back; nothing changes. |
