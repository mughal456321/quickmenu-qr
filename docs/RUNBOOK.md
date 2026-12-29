# Runbook — QuickMenu QR

Operational procedures for the live pilot deployment. Written for the pilot team
(two engineers, one on-call). Keep this file next to `railway.json` and update
it after every incident.

## 1. Topology

| Component | Host | Notes |
|---|---|---|
| Web (Next.js) | Vercel project `quickmenu-web`, root `apps/web` | Environment `NEXT_PUBLIC_API_URL` |
| API (Express + Socket.IO) | Railway service `quickmenu-api` (project `quickmenu-qr`), GitHub auto-deploy from `master` | Health check `/api/v1/health`, WebSocket path `/ws`, App Sleeping on |
| Database | Railway `Postgres` 18 in the same project (Free plan, 500 MB volume) | Manual `pg_dump` backups; sleeps when idle |
| Media | Cloudinary (signed uploads) | Folder `quickmenu/{restaurantId}` |
| DNS / WAF / TLS | Vercel and Railway domains (optional Cloudflare in front) | Full (strict) TLS |
| Uptime | UptimeRobot on `/api/v1/health` | 1-minute interval, email/SMS alert |
| Errors | Sentry (web and API) | `SENTRY_DSN` (optional) |

Canonical hostnames:

- `https://quickmenu-web.vercel.app` → Vercel
- `https://quickmenu-api-production.up.railway.app` → Railway
- `wss://quickmenu-api-production.up.railway.app/ws` → Socket.IO

## 2. Environment variables

Never commit real values. `.env.example` is the template; Railway and Vercel
hold the secrets.

| Variable | Where | Required | Purpose |
|---|---|---|---|
| `NODE_ENV` | API | yes | `staging` or `production` |
| `PORT` | API | yes | HTTP port; pinned to `8080` (matches the Railway domain target port) |
| `DATABASE_URL` | API | yes | PostgreSQL reference `${{Postgres.DATABASE_URL}}` |
| `DB_POOL_MAX` | API | no (default 20) | Pool size; `10` on the Free plan |
| `NIXPACKS_NODE_VERSION` | API | no | `22` (Nixpacks lacks `nodejs_24`); `.node-version` pins the same |
| `JWT_ACCESS_SECRET` | API | yes | ≥ 32 random chars |
| `JWT_REFRESH_SECRET` | API | yes | ≥ 32 random chars, different from access |
| `TRACKING_SECRET` | API | yes | ≥ 32 random chars |
| `FRONTEND_ORIGIN` | API | yes | Comma-separated allow-list, e.g. `https://quickmenu-web.vercel.app` |
| `PUBLIC_MENU_BASE_URL` | API | yes | `https://quickmenu-web.vercel.app/m` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | API | yes for photos | Leave empty to use the fake storage in local/dev |
| `TRANSLATION_PROVIDER` | API | no | `fake`, `libretranslate`, `google` |
| `TRANSLATION_API_KEY` | API | for Google/LibreTranslate | Provider key |
| `MAIL_TRANSPORT` | API | no | `console` or `smtp` |
| `SMTP_HOST` / `_PORT` / `_USER` / `_PASSWORD` | API | when `MAIL_TRANSPORT=smtp` | Password-reset mail |
| `SENTRY_DSN` | API | recommended | Error reporting |
| `REDIS_URL` | API | no | Reserved; not required for a single instance |
| `NEXT_PUBLIC_API_URL` | Web | yes | `https://quickmenu-api-production.up.railway.app/api/v1` (baked into the build and CSP; rebuild the web after changing) |

## 3. First deployment

The active deployment is Vercel + Railway (Free plan, no card). `render.yaml`
is kept as an alternative for Render paid plans only.

1. **Project.** Link the repo with `railway link`; the Free plan allows one
   project, so the dormant project was renamed to `quickmenu-qr` (services
   `quickmenu-api` and `Postgres`).
2. **Database.** `railway add --database postgres`. The API references
   `DATABASE_URL=${{Postgres.DATABASE_URL}}` (internal network only).
3. **API service.** `railway add --service quickmenu-api`, then
   `railway service source connect --repo mughal456321/quickmenu-qr --branch master --service quickmenu-api`.
   Service settings (also in `railway.json`): builder Nixpacks, build
   `npm install --include=dev --no-audit --no-fund && npm run build:shared && npm run build:api`,
   start `node apps/api/dist/server.js`, health check `/api/v1/health` (120 s),
   restart `ON_FAILURE` (3 retries), App Sleeping **on** (required by the Free
   plan), region us-west2.
4. **Domain and port.** `railway domain --service quickmenu-api --port 8080`
   creates `quickmenu-api-production.up.railway.app`; keep `PORT=8080` on the
   service. The first deploy also generates `SECRET_PTUT_ONLINE_QUIZ_SYSTEM_URL`
   (leftover from the project's previous service; ignored).
5. **Variables.** Set every required variable from §2 in Railway, including
   `NODE_ENV=production`, `FRONTEND_ORIGIN=https://quickmenu-web.vercel.app`,
   `PUBLIC_MENU_BASE_URL=https://quickmenu-web.vercel.app/m`,
   `TRANSLATION_PROVIDER=fake`, `MAIL_TRANSPORT=console` and the three random
   secrets (generate with
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`).
   Node 22 is pinned because pg-boss needs ≥ 22.12 and Nixpacks' pinned nixpkgs
   has no `nodejs_24`.
6. **Web.** In Vercel, the `quickmenu-web` project uses **Root Directory**
   `apps/web`, Node 24.x, GitHub integration on `master`, and
   `NEXT_PUBLIC_API_URL=https://quickmenu-api-production.up.railway.app/api/v1`
   in Production + Preview. After changing it, redeploy
   (`npx vercel redeploy quickmenu-web.vercel.app`) because the URL is baked
   into the CSP.
7. **Seed.** The live demo was populated once from a machine with the Railway
   CLI: temporarily create a TCP proxy for `Postgres` (`tcpProxyCreate` with
   `applicationPort: 5432`), run `DATABASE_URL=postgresql://postgres:<password>@<proxy-host>:<port>/railway npm run db:seed`,
   then delete the proxy (`tcpProxyDelete`). The seed is idempotent and rebuilds
   Cafe Aroma.
8. **Smoke test.** Run the checklist in §4, then place one real order from a
   phone.
9. **Monitoring.** Add the UptimeRobot monitor and confirm a Sentry test event.
   Railway Free has no managed daily backups; schedule the manual dump in §6.

### Migration policy

Migrations are plain SQL in `db/migrations/` and run automatically at API
startup (`runMigrations()` in `apps/api/src/server.ts`) before the server
listens; there is no pre-deploy hook on Railway. They are additive and
idempotent (`schema_migrations` tracks what has run). Never edit a migration
that has already run in staging or production; add a new numbered file instead.
If PostgreSQL is asleep, the API retries until it wakes and migrations finish.

## 4. Release process

```
feature branch → PR → CI (lint, typecheck, api/shared/web tests, build) → merge to master
master → Vercel production build + Railway deploy (automatic, GitHub integration)
live smoke test
```

There is no separate staging environment on the Free plan; treat `master` as
production and test risky changes on a Vercel preview deployment first. Do not
merge on a Friday evening or during lunch/dinner service.

### Pre-deploy checklist

- [ ] CI green on `master`.
- [ ] `npm run test:e2e` green locally.
- [ ] New migrations reviewed; a rollback statement exists in the PR.
- [ ] `docs/NFR_RESULTS.md` / `README.md` updated if behaviour changed.
- [ ] No new secret committed (`git diff` review).
- [ ] Order flow works from a phone against a preview or local stack.

### Post-deploy checklist

- [ ] `GET https://quickmenu-api-production.up.railway.app/api/v1/health` returns `{ "data": { "status": "ok", "db": "up" } }`.
- [ ] `GET /api/v1/public/languages` returns five languages.
- [ ] Login as owner and as kitchen.
- [ ] Place an order; the KOT card appears in under 2 s.
- [ ] Advance the order to served; the customer page updates.
- [ ] `wss://quickmenu-api-production.up.railway.app/ws` handshake succeeds (browser console: no CORS error).

## 5. Rollback

**Web (Vercel).** *Deployments → previous deployment → Promote to Production.*
Takes seconds; no database change. If `NEXT_PUBLIC_API_URL` changed, redeploy so
the CSP matches.

**API (Railway).** Service → *Deployments* → previous successful deployment →
*Redeploy*, or `railway redeploy` from a linked checkout. Because migrations
are additive, an older API can run against the newer schema as long as the
migration only added columns/tables. If a migration was destructive, restore the
database instead (§6).

**Database.** Railway Free has no point-in-time recovery or managed backups.
Restore the latest manual `pg_dump` (§6) into a fresh Railway PostgreSQL service,
verify it, then point `DATABASE_URL` at the new service and redeploy the API.
A destructive migration requires a maintenance window: put the web app in a
"menu unavailable" state only if the API is also down; otherwise the 5 s menu
cache and read-only endpoints keep working.

**Feature flags.** There is no flag service. The kill switches are the
environment variables (`TRANSLATION_PROVIDER=fake` to stop provider calls,
empty Cloudinary variables to fall back to the fake storage in non-production).

## 6. Backup and restore drill (NFR-R2)

Railway Free does **not** include managed backups. Take a manual dump before
every risky change and at least on the pilot's agreed schedule:

```bash
# Public proxy URL: Railway dashboard → Postgres → Settings → TCP Proxy, or
# temporarily create one with tcpProxyCreate (delete it after the dump).
pg_dump "postgresql://postgres:<password>@<proxy-host>:<port>/railway" \
  --format=custom --file=quickmenu-$(date +%F).dump
```

To recover from a failure (e.g. dropped table), create a new Railway PostgreSQL service,
restore with `pg_restore --dbname "<new DATABASE_URL>" quickmenu-<date>.dump`,
switch `DATABASE_URL` to the new service, and redeploy the API. RPO is the age
of the latest dump; RTO target is 4 h.

1. Restore the latest dump into a new PostgreSQL instance.
2. Point a temporary API instance at it (`DATABASE_URL=…`, `NODE_ENV=staging`).
3. Run `curl https://temp-api/api/v1/health` and log in as the demo owner.
4. Place an order and confirm the row exists:
   `SELECT count(*) FROM orders;`
5. Record the elapsed time from step 1 to step 4 in this file.
6. Destroy the temporary instance.

| Drill date | Backup age | Restore time | Verified by |
|---|---|---|---|
| _(pending first drill)_ | | | |

## 7. Load test

```bash
# 1. Pick an active table and an available item.
curl -s https://quickmenu-api-production.up.railway.app/api/v1/public/menu/<qrToken> | jq '.data.categories[0].items[0].id'

# 2. Run k6 (500 VUs, p95/p99 thresholds enforced).
k6 run loadtest/k6.js \
  -e BASE_URL=https://quickmenu-api-production.up.railway.app \
  -e QR_TOKEN=<qrToken> \
  -e ITEM_ID=<itemId>
```

Thresholds fail the run when p95 > 300 ms, p99 > 800 ms, or errors > 1%. Save
the summary next to `docs/NFR_LOAD_RESULTS.json` and update
`docs/NFR_RESULTS.md`. Note: the per-IP limits are intentionally bypassed in
`k6.js` with `X-Forwarded-For`; production keeps `trust proxy = 1` so the real
client IP is used.

## 8. Rotating secrets

1. Generate a new value.
2. Update it in Railway (API service variables) or Vercel (web) **and** in the
   password manager.
3. Redeploy the API (`railway redeploy` or dashboard).
4. Rotating `JWT_ACCESS_SECRET` logs everyone out within 60 minutes.
   Rotating `JWT_REFRESH_SECRET` invalidates refresh cookies immediately;
   rotating `TRACKING_SECRET` invalidates existing customer tracking links
   (customers must rescan the table QR code). Announce this before rotating
   during service.
5. Rotate Cloudinary and SMTP credentials in their consoles first, then in
   Railway.
6. Revoke the old values in the provider console.
7. Never rotate more than one secret class at a time; run the smoke test after
   each.

## 9. Kitchen screen is offline

Symptoms: the board shows **Reconnecting…**, cards stop moving, the customer
page still works.

1. **Do not restart the API first.** The socket reconnects automatically and
   `kot:sync` restores the board; while offline the board polls every 5 s.
2. Confirm the API is healthy: `GET /api/v1/health`. If it is down, follow §5.
3. Check the tablet: Wi-Fi, screen wake lock, battery, browser tab still open.
   Reload the page; the board reloads the active orders from `GET /orders`.
4. If only the kitchen tablet is affected, open `/kitchen` on a phone or another
   tablet and log in with the kitchen account.
5. If the API is up but sockets fail, check Railway (or Cloudflare, if used) for
   blocked WebSocket upgrades, the API logs, and `FRONTEND_ORIGIN` (CORS).
6. Paper fallback: read the last visible tickets from the board, write new ones
   on paper, and reconcile with `GET /orders` when the screen returns.

## 10. Common incidents

| Symptom | Likely cause | Action |
|---|---|---|
| `429 RATE_LIMITED` for everyone | Reverse proxy not forwarding the client IP, so every request shares one bucket | Set `trust proxy` correctly and confirm `X-Forwarded-For` at the edge |
| `401` right after login | Access secret rotated or clock skew | Redeploy, re-login |
| `423 ACCOUNT_LOCKED` | Five failed logins | Wait 15 minutes or reset the password as owner |
| Menu shows old prices | 5 s cache plus browser cache | Wait 5 s; owner writes invalidate the restaurant namespace |
| QR code opens a 404 | Table deleted or token rotated | Re-download the QR from `/dashboard/tables` |
| Images missing | Cloudinary variables empty or asset deleted | Check `CLOUDINARY_*`; re-upload |
| Translation falls back to English | Provider timeout or missing key | Expected graceful degradation; check `TRANSLATION_PROVIDER` and logs |
| Orders duplicate | Client retried without the same `Idempotency-Key` | The API deduplicates by key; fix the client retry to reuse it |
| Database connections exhausted | `DB_POOL_MAX` × instances > plan limit | Lower the pool or upgrade the instance |

## 11. Logs and alerts

- **API logs:** Railway service logs (`railway logs --service quickmenu-api`),
  structured JSON (`pino`). Every request has `X-Request-Id`; search by it when
  a customer reports an error. A Free service sleeps when idle; the first
  request wakes it via its public domain.
- **Sentry:** group by release; the request id is attached to API events.
- **UptimeRobot:** one monitor, 1-minute interval, two alert contacts.
- **Disk/DB:** Railway shows the 500 MB volume usage for `Postgres`; monitor it
  in the dashboard (the Free plan has no managed backup alerts).

Escalation for the pilot: on-call engineer → project lead → hosting support. If
the database is unavailable for more than 15 minutes during service, switch the
web app to a static "menu temporarily unavailable" notice and take orders on
paper.

## 12. Onboarding and offboarding a restaurant

Onboarding is the same flow the owner uses: register, build the menu, add
tables, print QR codes. See `docs/PILOT_KIT.md` §2. Offboarding: export the
orders with a `SELECT` for the pilot report, then deactivate the tables and the
users. Do not delete the restaurant during the pilot; the data is needed for the
evaluation.
