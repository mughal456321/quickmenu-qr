# Week 12 Progress Report: QuickMenu QR

**Project:** #031 QuickMenu QR — Dynamic Multi-Language Restaurant Menu & Ordering
**Student:** Muhammad Haroon
**Faculty Advisor:** Dr. Zaigham Mushtaq
**Milestone:** Week 12 of 12 — Final Project Report & Live Defense
**Repository:** https://github.com/mughal456321/quickmenu-qr (branch `master`, final commit `f08e5d9`; release tag `v1.0.0` prepared for the final push)
**Live system:** Local prototype (API on `:4000`, web on `:3000`). Public staging and production URLs were not provisioned before submission; the Render and Vercel blueprints are in the repository and require the owner's cloud accounts.
**Demo video:** Not recorded yet. The live defense will run from the local build with the Week 7 demo script, and a backup screen recording will be made before the defense.

### 1. Work Completed

**Final FYP Report**
- Consolidated all engineering documentation from Weeks 1 to 11 into one Final Year Project Report following the university rubric and format: Certificate, Declaration (with AI-assistance statement), Acknowledgements, Abstract, Introduction, Literature Review and Related Systems, Requirements Analysis, System Design, Implementation, Testing and Evaluation, Results and Discussion, Conclusion and Future Work, References, and Appendices A–H (SRS, API and database documents, test reports, user manual, weekly progress summary, source-code links, AI disclosure).
- The report is 66 pages and 14,474 words with 16 figures and 27 captioned tables. It includes the architecture, DFD, ERD, use case diagram, six wireframes and five final UI screenshots.
- Updated the Week 2 to 4 documents so they match the final system: the OpenAPI description now has 39 paths and 50 operations, migration 002 adds the restaurant location, and the role, batch, CSV, analytics and background-job additions are recorded in `DECISIONS.md` (D-1 to D-96) and `docs/ARCHITECTURE_AS_BUILT.md`.
- Added measured results against every non-functional target and an objectives-versus-results table. Targets that need cloud accounts, a pilot or extra hardware are explicitly marked **not verified / pending** instead of being claimed.
- **Similarity check:** not run before submission; the university tool was not available in this environment.
- **Proofreading and supervisor review:** the report was self-proofread for consistency against the codebase and test evidence. Formal supervisor review and sign-off are still pending.
- **Final report:** `docs/deliverables/QuickMenuQR_Final_Report.pdf` and `docs/deliverables/QuickMenuQR_Final_Report.docx`.

**Final production codebase**
- Feature freeze applied on **12 December 2026** at commit `f08e5d9`; remaining work is limited to bug fixes and submission packaging.
- Codebase cleanup completed: dead code and debug output removed, naming made consistent, and the README brought in line with the final implementation. The README documents the stack, setup, environment variables, scripts, test commands and demo accounts.
- **Clean-install verification:** the GitHub Actions pipeline starts from a clean checkout with `npm ci`, applies migrations to a fresh PostgreSQL 16 service, runs the full test suite and coverage, builds the API and web app, and runs all five Playwright flows. The latest run on `f08e5d9` passed. A separate manual clone on a second Windows machine was not repeated before submission.
- **Secrets scan of the full Git history completed:** no live API keys, private keys or production credentials were found. The only matches are the documented local placeholders and local database credentials in `.env.example`; real `.env` files are ignored by Git and never tracked.
- **CI pipeline (lint, typecheck, migrations, tests, coverage, builds, E2E) passing on `main`:** https://github.com/mughal456321/quickmenu-qr/actions/runs/48981308581 (commit `f08e5d9`, 12 December 2026).
- **Release:** the final commit is the release candidate. An annotated `v1.0.0` tag is prepared locally; it will be pushed with the final submission so the GitHub release page matches the submitted code.
- **Production deployment:** not completed. The Render blueprint (`render.yaml`) defines staging and production API services with managed PostgreSQL, pre-deploy migrations and a health check; the Vercel configuration is ready. Uptime monitoring, error tracking and a managed-backup restore drill therefore remain pending and are reported as such.

**Final testing and evidence**
- Automated tests: **290 passing** (265 API across 25 files, 4 shared contract tests, 21 web unit tests). The 5 Playwright end-to-end flows also pass.
- Backend business-logic coverage: **96.05% statements, 86.07% branches, 100% functions and 96.05% lines** (target 70% or higher). The service layer is at **95.34% statements**; the order domain is at **100%** statements, branches and functions (target 90%).
- Week 7 smoke test (16 steps): **16 of 16 passed** on build `75c10c4` on 16 November 2026 (`docs/week7/smoke-test-run.txt`). It was not re-run manually on `f08e5d9`; the automated equivalents (order, dashboard, kitchen, offline reconnect and double-tap idempotency) pass on the final commit in CI.
- Performance on the local production build: **API p95 90.6 ms** and p99 234.8 ms (target 300 ms / 800 ms); **order-to-kitchen p95 46.1 ms** (target 2 s); **500 customer sessions + 25 kitchen sockets with 0% errors** (target ≤ 1%). Menu LCP and Lighthouse were **not measured** because no deployed HTTPS URL was available; they remain pending.
- Security: `npm audit --omit=dev` reviewed. Non-breaking updates reduced production advisories from 29 to 11 (3 moderate, 6 high, 2 critical); the remaining fixes require major upgrades (Next 16, zod 4, uuid 14) and are recorded as future work. A static scan found 0 dangerous DOM/eval sinks. Tenant isolation, owner/kitchen role restrictions, lockout, rate limits and idempotency are verified by automated tests. OWASP ZAP against a deployed URL is pending.
- Accessibility and mobile: manual WCAG 2.1 AA review (labels, `aria-live` toasts, focus rings, 44 px touch targets, contrast); responsive layouts checked at 360 px and 1280 px. A Lighthouse accessibility score was **not measured**.
- Evidence folder prepared: `docs/NFR_RESULTS.md`, `docs/NFR_LOAD_RESULTS.json`, `docs/week7/smoke-test-run.txt`, five UI screenshots in `docs/week6/`, the coverage output from `npm run test:coverage`, the CI run above, and Appendix D of the final report. There are no survey results because the pilot was not run.

**Pilot and evaluation**
- Pilot with **0** cafes or restaurants over **0** service days; **0** real orders processed. The two-week pilot kit for five restaurants is complete in `docs/PILOT_KIT.md`.
- Usability survey (System Usability Scale): **no score** (target 70 or higher) from **0** respondents. No SUS number is claimed.
- Feedback received and changes made: no pilot feedback. The design was informed by the five Week 1 interviews, which identified reprinting cost, language barriers and order miscommunication; those findings drove the menu builder, the five-language menu and the live kitchen ticket.
- Pilot not possible: recruiting five restaurants for ten service days and provisioning the cloud environment required access and time that were not available before the submission deadline. Instead, the project was evaluated with the automated suite, the 16-step smoke test, the load probe, a security review and manual usability heuristics. The pilot remains the main evaluation gap and is the first item of future work.

**Presentation slide deck and live defense**
- Slide deck: **not produced yet**. The final report provides the content for a 16-slide defense covering problem, solution, requirements, architecture, database and API, engineering decisions, live demo, admin and security, integrations, testing results, pilot status, challenges, limitations and future work. The PowerPoint file will be exported before the defense.
- Prepared the demo script from the Week 7 guide, the local backup of the system, and answers to likely evaluator questions (architecture, security, multi-tenancy, duplicate-order protection, real-time design, AI use and allergen safety, testing, scalability).
- Completed **0** full timed rehearsals so far; rehearsal is scheduled before the defense.
- **Live defense:** not held yet; the date and time will be set by the department. Outcome and feedback will be added after the defense.

### 2. Verified Deliverables

| Deliverable | Status | Link or file |
|---|---|---|
| Final FYP Report (PDF and Word) | Ready for submission | `docs/deliverables/QuickMenuQR_Final_Report.pdf`, `.docx` |
| Final codebase (commit `f08e5d9`; `v1.0.0` tag pending push) | Ready | https://github.com/mughal456321/quickmenu-qr |
| Presentation slide deck | Pending (content outline ready) | Final report chapters 1–8 |
| Live defense demonstration | Not held yet | Local build; demo video to be recorded |
| User manual (owner, kitchen, customer) | Complete | Final report Appendix E; `docs/PILOT_KIT.md` |
| Evidence folder (tests, coverage, performance, security) | Complete (no survey data) | `docs/NFR_RESULTS.md`, `docs/NFR_LOAD_RESULTS.json`, `docs/week7/smoke-test-run.txt`, final report Appendix D |

**Objectives versus results**

| Objective | Result | Evidence |
|---|---|---|
| QR-based digital menu with photos, prices, variants, availability | Achieved | Final report Chapters 4–5 and Appendix E; smoke steps 5–9 |
| Multi-language menu with dietary and allergen filters | Achieved in code and tests; no live Gemini call | NFR-U4; translation/filter tests; five languages with RTL |
| Real-time ordering to a live kitchen screen | Achieved locally | Order-to-kitchen p95 46.1 ms; kitchen and offline E2E flows; CI run 48981308581 |
| Secure owner dashboard with roles, analytics and audit log | Achieved except audit log | RBAC and analytics tests; audit log deferred to future work |
| Security, reliability and performance targets met | Partly achieved: local targets met, cloud-only targets not verified | Table 6.2 of the final report; 290 tests; 0 tenant leaks; 96.05% coverage |
| Pilot validation with local cafes or restaurants | Not achieved; pilot kit prepared | `docs/PILOT_KIT.md`; Section 1 above |

**Project documents (in the repository)**

| Document | Week | Link |
|---|---|---|
| Software Requirements Specification (IEEE 830 structure) | 2 | [docs/01_SRS.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/01_SRS.md) |
| Architecture and Cloud Topology | 3 | [docs/02_ARCHITECTURE.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/02_ARCHITECTURE.md) |
| Database, API Contract and UI Wireframes | 4 | [docs/03_DATABASE_API_WIREFRAMES.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/03_DATABASE_API_WIREFRAMES.md) |
| Implementation specification 06A: order engine and vertical slice | 6 | [docs/deliverables/06A_WEEK6_VERTICAL_SLICE.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/deliverables/06A_WEEK6_VERTICAL_SLICE.md) |
| Engineering rules for the build (AGENTS.md) | 6 | [AGENTS.md](https://github.com/mughal456321/quickmenu-qr/blob/master/AGENTS.md) |
| Mid-Term Progress Report | 7 | [docs/deliverables/QuickMenuQR_MidTerm_Progress_Report.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/deliverables/QuickMenuQR_MidTerm_Progress_Report.md) |
| Smoke Test Checklist and Live Demo Guide | 7 | [docs/deliverables/QuickMenuQR_Smoke_Test_and_Live_Demo_Guide.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/deliverables/QuickMenuQR_Smoke_Test_and_Live_Demo_Guide.md) |
| Implementation specification 08A: integrations, background jobs, secondary features | 8 | [docs/deliverables/08A_WEEK8_INTEGRATIONS_AND_SECONDARY_FEATURES.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/deliverables/08A_WEEK8_INTEGRATIONS_AND_SECONDARY_FEATURES.md) |
| Final Year Project Report | 12 | [QuickMenuQR_Final_Report.pdf](QuickMenuQR_Final_Report.pdf) |

**Key sections referenced in the final report**

| Topic | Link |
|---|---|
| Functional requirements FR-01 to FR-35 | [SRS Section 3.2](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/01_SRS.md) |
| Quantified non-functional requirements | [SRS Section 3.4](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/01_SRS.md) |
| Three-tier architecture | [Architecture Section 4](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/02_ARCHITECTURE.md) |
| Data flow diagrams, Level 0 and 1 | [Architecture Section 5](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/02_ARCHITECTURE.md) |
| Security architecture | [Architecture Section 8](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/02_ARCHITECTURE.md) |
| Entity-relationship diagram | [Database document Section 2.2](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/03_DATABASE_API_WIREFRAMES.md) |
| REST API contract | [Database document Section 3](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/03_DATABASE_API_WIREFRAMES.md) and [openapi.yaml](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/openapi.yaml) |
| UI wireframes | [Database document Section 4](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/03_DATABASE_API_WIREFRAMES.md) |
| Measured NFR results | [docs/NFR_RESULTS.md](https://github.com/mughal456321/quickmenu-qr/blob/master/docs/NFR_RESULTS.md) |

### 3. Project Summary (Weeks 1 to 12)

| Week | Milestone | Outcome |
|---|---|---|
| 1 | Problem discovery and personas | Five interviews, two personas, problem statement, five MVP features |
| 2 | Requirements | IEEE 830 SRS: 35 functional requirements, 12 use cases, quantified non-functional requirements |
| 3 | Architecture | Three-tier design, DFD Level 0 and 1, cloud stack justification |
| 4 | Database, API, wireframes | 12-table schema, 25 indexes, 43 baseline endpoints, six wireframes |
| 5 | Scaffolding and authentication | Monorepo, CI, multi-tenant register and login |
| 6 | Core logic and vertical slice | Order engine, validation, first end-to-end journey |
| 7 | Working prototype gate | 16/16 smoke test, mid-term report, live demonstration |
| 8 | Secondary modules and third-party APIs | Gemini translation, email, maps link, background jobs, fallbacks, search, filters, batch and CSV |
| 9 | Admin portal and UX polish | Role-based access control, owner analytics, responsive layouts, toast notifications |
| 10 | Automated testing and security audits | 290 tests, 96.05% statement coverage, 0 dangerous DOM sinks, dependency advisories reduced from 29 to 11 |
| 11 | Zero-cost cloud deployment and CI/CD | Render blueprint, Vercel configuration, verified production builds, GitHub Actions pipeline |
| 12 | Final report and defense | Final report completed, code frozen at `f08e5d9`, CI green, submission package prepared; slide deck, demo recording and defense pending |

**Lessons learned**
- Writing the SRS, the API contract and the shared zod schemas before implementation made the frontend, backend and tests agree, and reduced rework when features were added.
- Idempotency and server-side pricing must be enforced by the database and the server, not by the client; a unique constraint and a transaction are stronger than a UI guard.
- Honest measurement matters: code can be complete while cloud, pilot and accessibility proof tasks remain, and reporting those as pending is more useful than inventing green ticks.
- AI assistants speed up drafting, scaffolding and debugging, but every output needs to be executed and reviewed; several fixes in the project only worked after reproducing the failure first.

### 4. Future Work and Next Steps
- Apply corrections requested by the evaluators and submit the revised report and code if required; update the `v1.0.0` tag if the code changes.
- Tag and push `v1.0.0`, attach release notes, and archive the repository, final report, slides, demo recording and a database backup.
- Provision staging and production on Render and Vercel; run SSL Labs, Lighthouse, OWASP ZAP and a managed-backup restore drill, then record the results in `docs/NFR_RESULTS.md`.
- Run the two-week pilot with five local cafes, collect the SUS survey and real order data, and act on the feedback.
- Future product work: online payment integration through the existing payment interface, POS integration, installable and offline-capable app, customer accounts and loyalty, richer analytics, multi-branch support, an audit log, and professional review of Urdu and Arabic translations.
- Continue with the pilot restaurants if they wish to keep using the system; keep the demo tenant (`Cafe Aroma`) seeded for the defense.
