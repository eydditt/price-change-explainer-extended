# Scenario 2 Requirement Traceability

**Evidence date:** 8 December 2026.
Status labels distinguish source implementation from executed evidence and deployment work.

| ID | Requirement | Implementation | Current evidence/status |
|---|---|---|---|
| PR-1 | Reproducible application/deployment package | `Dockerfile`, `docker-compose.yml`, `package.json`, `nuxt.config.ts` | Source present. Node 22.16+ stated. Docker clean build/run and clean checkout deployment remain pending. |
| PR-2 | Health, logs, start/stop | `server/api/health.get.js`, security middleware, test launcher | Production server health passed during `npm test`; Docker/installer lifecycle checks remain pending. |
| PR-3 | Persistent DB, migrations, exact decimals and effective dates | `database/migrations/`, `server/utils/db.js`, `shared/decimal.mjs`, `server/utils/date.js` | 18/18 unit/SQLite tests passed. Full lecturer import validation passed in isolated DB; actual runtime DB population with all 12 products is not confirmed. |
| PR-4 | Audit of login, submission, decisions and price changes | `server/utils/audit.js`, audit schema/triggers and API routes | Append-only application audit behavior covered by passing SQLite integration test. Direct file-level tamper resistance is not claimed. |
| PR-5 | Backup/restore | `scripts/db-maintenance.mjs`, `docs/runbook.md`, `tests/unit/backup.test.mjs` | Automated backup/restore recovery test passed. Real deployment restore drill remains pending. |
| PR-6 | Supplier, item manager, procurement and admin roles; secure accounts | `server/utils/http.js`, `server/api/auth/`, `server/api/admin/` | Role-protected routes and account lifecycle implemented. Supplier/manager/procurement E2E passed. Full manual admin account lifecycle review remains pending. |
| PR-7 | Server-side supplier isolation | Supplier API routes and `requireUser` checks | Cross-supplier isolation included in and passed by HTTP E2E. |
| PR-8 | Pending/approved/rejected workflow, reasons and effective dates | Supplier submission and manager decision routes | Unit tests passed. Manual supplier submission and manager approval passed. 8/9/10 Dec effective-date outputs verified for product 200004. |
| PR-9 | Read-only import and SAP export | `server/utils/importer.js`, import scripts, `server/api/exports/sap.get.js` | Full lecturer source validated: 12 products, 214 current BOM and 214 FY2025 BOM lines; all baselines reproduced. Validation used a separate DB. SAP CSV export row and date manually verified. SAP write-back is not implemented. |
| PR-10 | Server-side validation and safe output | `shared/schemas.mjs`, `shared/csv.mjs`, API utilities | Validation and CSV-safety tests passed within the 18-test suite. |
| PR-11 | Security headers, rate limits, secrets hygiene and dependency audit | Security middleware, rate-limit middleware, `.env.example`, `.gitignore` | `npm audit` reported 0 vulnerabilities; security preflight reported 0 errors and 0 warnings. No penetration test is claimed. |
| PR-12 | Optional AI with fallback, limits and citation checks | `server/utils/ai.js`, `prompts/`, AI tests | Offline AI safety tests passed. No live model comparison, quality score or measured provider cost is supplied. Deterministic fallback is available. |
| PR-13 | Automated tests and CI | `tests/unit/`, `tests/e2e/`, `.github/workflows/ci.yml` | `npm test`: 18/18 unit/SQLite tests, build, sample import, health and HTTP E2E passed. Standalone E2E also passed at port 4331. GitHub Actions has not yet been run. |
| PR-14 | Responsive and accessible UI | `app/pages/`, CSS and shared components | Responsive role pages and labelled controls are present in source. Keyboard-only, contrast and screen-reader review remain pending. |
| PR-15 | 20 concurrent users, p95 below 1 second | `scripts/load-test.mjs` | Passed locally with 20 unique accounts: procurement page p95 314.5 ms; product-cost API p95 318.1 ms. Not a production-host guarantee. |
| PR-16 | Operator runbook | `docs/runbook.md`, `docs/administrator_guide.md` | Documentation included. Clean deployment walk-through and real restore drill remain pending. |
| PR-17 | Data minimisation, retention and PDPA considerations | `submission/data_protection.md` | Draft policy included. Organisational/legal review and retention approval remain pending. |

## Overall status

The core Scenario 2 workflow and the listed local checks have evidence. The project is not yet a completed production deployment or public release. See `REMAINING_VERIFICATION.md` and `FINAL_SUBMISSION_CHECKLIST.md`.
