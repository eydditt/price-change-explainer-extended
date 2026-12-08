# Developing Price Change Explainer Extended

## Toolchain

- Node.js 22.16.0 or later; Node 22 LTS recommended.
- Latest recorded developer verification: Node.js 26.13.0, npm 11.20.0.
- Nuxt 4.7.1.
- TypeScript 6.0.3 and vue-tsc 3.3.14.
- Docker Desktop for container deployment.
- Inno Setup 6 for the optional Windows installer.

Node 22.16+ is required because the application uses Node's built-in `node:sqlite` API.

## Clean checkout

```cmd
git clone <your-public-or-private-repository-url>
cd price-change-explainer-extended
npm ci
copy .env.example .env
```

Do not commit `.env`, settings JSON, SQLite databases, supplier source files or API keys.

## Local sample

```cmd
set APP_DB_PATH=.\data\local.sqlite
npm run import:sample
npm run verify:import
set DEMO_MODE=true
set NODE_ENV=development
npm run seed:demo
npm run dev
```

Open `http://127.0.0.1:3000`.

The demo accounts are local-only and are listed in `README.md`. The seed script refuses to run with `NODE_ENV=production`.

## Full lecturer-data import

The full-source validation script reads the original sibling `Capstone1_student` folder and creates an isolated validation database:

```cmd
RUN_FULL_SOURCE_VALIDATION.cmd
```

The recorded 8 December result passed for all 12 products, 61 materials, 19 suppliers, 30 FX rates, 130 supplier/material mappings, 214 current BOM lines and 214 FY2025 BOM lines. All 12 SAP baselines reproduced; no warnings, foreign-key errors or duplicate BOM keys were found.

This isolated validation is separate from the database used by the running application. To populate a runtime database, back it up first and run:

```cmd
set APP_DB_PATH=.\data\full-data.sqlite
npm run import:data -- --exports "C:\path\to\Capstone1_student\exports" --company "C:\path\to\Capstone1_student\company_files"
npm run verify:import
```

Use the same `APP_DB_PATH` for the application that will use that database. The importer reads source files; it does not modify them or connect to SAP.

## Quality checks

```cmd
npm run lint
npm run typecheck
npm run security:preflight
npm audit
npm test
```

Recorded Windows CMD results on 8 December 2026:
- ESLint passed.
- Nuxt typecheck passed.
- Security preflight passed with 0 errors and 0 warnings.
- `npm audit` found 0 vulnerabilities.
- `npm test` passed all five stages, including 18/18 unit/SQLite tests, production build, sample import, baseline checks, production-server health and HTTP end-to-end workflow.

The build printed non-blocking dependency annotation/deprecation warnings, but completed successfully.

## Standalone HTTP end-to-end test

Start the production build with a seeded local test database. Then set the actual server address:

```cmd
set E2E_BASE_URL=http://127.0.0.1:3000
npm run test:e2e
```

The test covers supplier submission, cross-supplier isolation, item-manager approval, procurement re-costing and SAP CSV export. The recorded standalone run passed using `E2E_BASE_URL=http://127.0.0.1:4331`.

## 20-user load test

Start the application with the local demo seed and 20 load-test accounts:

```cmd
set LOADTEST_USER_PREFIX=loadtest-
set LOADTEST_PASSWORD=LoadTestUser!2026
set LOADTEST_BASE_URL=http://127.0.0.1:3000
node scripts\load-test.mjs 200004
```

The recorded final run used 20 unique accounts and passed:
- Procurement page: p50 313.8 ms, p95 314.5 ms, max 314.5 ms.
- Product-cost API: p50 316.8 ms, p95 318.1 ms, max 318.2 ms.

The login endpoint allows 20 attempts per IP per 15-minute window. Previous manual logins can consume that bucket. Use a fresh test database or wait for the rate-limit window to clear before running the 20-account test. An earlier attempt returned HTTP 429; the final recorded run completed successfully.

## Backup and restore

```cmd
npm run db:backup -- .\backups\before-change.sqlite
npm run db:restore -- .\backups\before-change.sqlite
```

The automated SQLite backup/restore unit test passed as part of `npm test`. A real restore drill against the final deployment environment remains required.

## Code map

| Area | Location |
|---|---|
| UI pages | `app/pages/` |
| Authentication and session | `server/api/auth/`, `server/utils/http.js` |
| Supplier submission | `server/api/supplier/` |
| Item-manager decision | `server/api/manager/` |
| Procurement costing | `server/api/procurement/`, `server/utils/data.js` |
| Decimal and domain rules | `shared/decimal.mjs`, `shared/domain.mjs`, `shared/schemas.mjs` |
| AI explanation | `server/utils/ai.js`, `prompts/` |
| Administration | `server/api/admin/` |
| SQLite schema | `database/migrations/` |
| Import and verification | `scripts/import-data.mjs`, `scripts/verify-import.mjs`, `scripts/verify-full-source.mjs` |
| Load test | `scripts/load-test.mjs` |
| Docker | `Dockerfile`, `docker-compose.yml` |
| Windows installer | `installer/windows/` |

## Working rules

- Keep Scenario 1 and Scenario 2 separate.
- Do not commit `.env`, settings JSON, database files, backups, installer binaries, full lecturer source exports/workbooks or real API keys.
- Keep only the limited three-product sample in the public repository.
- Do not use `npm audit fix --force`.
- Review `git diff` and `git status` before committing.
- Run GitHub Actions after the remote repository is configured.
- Do not claim Docker, installer, accessibility, live AI evaluation, video or time-saved results until evidence exists.
