# Week 11 Progress Report: QuickMenu QR

**Project:** #031 QuickMenu QR – Dynamic Multi-Language Restaurant Menu & Ordering
**Student:** Muhammad Haroon
**Faculty Advisor:** Dr. Zaigham Mushtaq
**Milestone:** Week 11 of 12 – Zero-Cost Cloud Deployment & CI/CD
**Repository:** https://github.com/mughal456321/quickmenu-qr
**Live prototype:** Runs locally (API on `:4000`, web on `:3000`); deployment blueprints configured for Render (API + PostgreSQL) and Vercel (Next.js web).

### 1. Work Completed

**Cloud Deployment Blueprint & SSL Configuration**
- **Render API + PostgreSQL Blueprint (`render.yaml`):**
  - Configured `quickmenu-api-staging` (auto-deploy on push) and `quickmenu-api-production` (manual promotion) in Singapore region with `preDeployCommand: npm run db:migrate`, `startCommand: node apps/api/dist/server.js`, and `healthCheckPath: /api/v1/health`.
  - Provisioned managed PostgreSQL databases (`quickmenu-db-staging`, `quickmenu-db-production`) with `DATABASE_URL` injected automatically and `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `TRACKING_SECRET` auto-generated.
- **Vercel Web Deployment (`apps/web`):**
  - Configured Next.js 14.2.35 production build (`npm run build:web`, 16 routes generated) with `NEXT_PUBLIC_API_URL` pointing to the HTTPS Render API origin.
- **Production Build Verification (`npm run build`):**
  - `build:shared` (`tsup` ESM + CJS): **passed**
  - `build:api` (`tsup` `dist/server.js` + `dist/worker.js`): **passed**
  - `build:web` (`next build` — 16 routes): **passed**

**Automated GitHub Actions CI/CD Pipeline (`.github/workflows/ci.yml`)**
- Runs on every push and pull request against `ubuntu-latest` with a PostgreSQL 16 service container.
- Executes: `npm ci` -> `npm run lint` -> `npm run typecheck` -> `npm run db:migrate` -> `npm test` -> `npm run test:coverage` -> `npm run build:api` -> `npm run build:web` -> `npx playwright install --with-deps chromium` -> `npm run test:e2e`.

**Production Health Checks (`/api/v1/health`)**
- Verified `GET /api/v1/health` (`apps/api/src/routes/health.ts`) returns `{ data: { status: "ok", db: "up" | "down", jobs: { queued, failed } } }`, wired as Render's `healthCheckPath` for zero-downtime health verification.

### 2. Verified Deliverables
- `npm run build` (`build:shared`, `build:api`, `build:web`) — **passing**
- `render.yaml` — configured for staging and production API + PostgreSQL with SSL
- `.github/workflows/ci.yml` — automated CI pipeline configured and active
- **Note on live public URLs:** Deployment blueprints and production builds are verified; connecting the repository to your Render and Vercel dashboards will generate the live `https://` public URLs.

**Documents and links (viewable online)**

| Document | Week | Link |
|---|---|---|
| Week 10 Progress Report | 10 | [Week10_Progress_Report.md](Week10_Progress_Report.md) |
| Week 9 Progress Report | 9 | [Week9_Progress_Report.md](Week9_Progress_Report.md) |
| Source code repository | 5 to 11 | [github.com/mughal456321/quickmenu-qr](https://github.com/mughal456321/quickmenu-qr) |

### 3. Next Week Objectives
- Connect Render Blueprint and Vercel project to obtain live public HTTPS URLs and run smoke tests against production.
- Complete Week 12 final documentation and presentation deliverables.