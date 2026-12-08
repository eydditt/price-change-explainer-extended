# Scenario 2 Source Review — 8 December 2026

## Archive reviewed

`Scenario2_Source_Review.zip` was inspected as a source archive. It contains the Nuxt application, server API routes, SQLite migrations, scripts, tests, sample data, Docker configuration, Windows installer configuration and documentation.

The archive does not contain:
- `.env`;
- a local SQLite application database;
- `node_modules`;
- `.nuxt` or `.output`;
- the full original `Capstone1_student` lecturer source folder;
- a compiled Windows installer;
- a Git repository history.

The archive contains a limited three-product sample. The full lecturer source remains external and must not be added to a public repository.

## Current dependency state

The root `package.json` and `package-lock.json` are the updated dependency set used for the developer's 8 December checks. The recorded `npm audit` output reports zero vulnerabilities. The root lockfile includes Nuxt 4.7.1, tar 8.1.5, unzipper 0.12.5, uuid 11.1.1, glob 14.0.8, minimatch 11.0.11, TypeScript 6.0.3 and vue-tsc 3.3.14.

The uploaded archive also contained `security-backup/`, which held an older package/lockfile (including Nuxt 4.6.3, tar 7.5.24, unzipper 0.10.14 and uuid 8.3.2). That backup is excluded from the clean documented source package and should not be committed publicly. Preserve it outside the repository if a local rollback copy is desired.

Obsolete `APPLY_*.txt` patch instructions and the earlier source-review overlay note were removed from the clean package to avoid conflicting setup/test instructions.

## Developer-provided verification captured

The developer's Windows CMD output on 8 December 2026 records:
- `npm run lint`: passed;
- `npm run typecheck`: passed;
- `npm audit`: 0 vulnerabilities;
- `npm run security:preflight`: 0 errors, 0 warnings;
- `npm test`: all five stages passed, including 18/18 unit/SQLite tests, production build, sample import, baseline verification, production-server health and HTTP E2E;
- `RUN_FULL_SOURCE_VALIDATION.cmd`: full 12-product validation passed in a separate database;
- standalone E2E: passed with `E2E_BASE_URL=http://127.0.0.1:4331`;
- 20-user load test: p95 314.5 ms for procurement page and 318.1 ms for product-cost API;
- manual supplier submission, item-manager approval, effective-date costing and SAP CSV export passed for product `200004`, material `100019`.

The full-source validation reported 12 products, 61 materials, 19 suppliers, 30 FX rates, 130 supplier/material pairs, 214 current BOM lines and 214 FY2025 BOM lines. It reported zero warnings, foreign-key errors, duplicate keys and baseline failures.

## Important distinction

The automated `npm test` suite imports the built-in three-product sample into a temporary database. The full 12-product validation script creates a different isolated database. Neither result alone proves that the normal runtime database used by the final demonstration contains all 12 products. That runtime database must be backed up and populated separately if required for the demonstration.

## Manual business evidence

For product `200004` / AIR FRYER 4L and material `100019` / MESH FILTER:
- 8 December costing retained the SAP baseline at MYR 56.139000.
- 9 December selected an earlier approved MYR 1.47 submission and produced MYR 56.162333.
- 10 December selected submission `6543d01b-9920-4fd9-b74a-87ba9e583c07` at MYR 1.50 and produced MYR 56.172333.
- The downloaded CSV row and effective date were checked in Excel.

The MYR 1.50 submission reason explicitly labels it as simulated acceptance-test data, not a real commercial price change.

## Remaining release work

Docker deployment, a real restore drill, Windows installer clean-machine testing, accessibility review, direct SAP costing-screen cross-check, actual runtime DB full-data confirmation, GitHub Actions/publication, demo video, live AI evaluation, time study and organisational privacy/retention approval remain pending.

This review records source and supplied evidence. It is not a penetration test, independent production certification or deployment sign-off.
