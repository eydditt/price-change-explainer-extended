# Scenario 2 Acceptance and Verification Report

**Project:** Price Change Explainer Extended
**Company scenario:** Randicor Epic Sdn Bhd
**Evidence date:** 8 December 2026
**Evidence basis:** Windows CMD output and manual application results supplied by the developer, plus the load-test JSON included in the source archive.

> This report records evidence supplied by the developer. The commands were not re-executed on the developer's Windows machine while preparing this document. Do not interpret the report as an independent certification or a production deployment sign-off.

## 1. Executive result

The main Scenario 2 application workflow has been implemented and exercised. The recorded local checks show:
- all 18 unit/SQLite tests passed;
- Nuxt production build passed;
- the limited three-product sample imported with zero warnings;
- the production-server health check and HTTP end-to-end workflow passed;
- the complete 12-product lecturer source was validated in a separate database;
- lint, typecheck, security preflight and npm audit passed;
- the 20-user local load test met the stated p95 target;
- the developer manually completed supplier submission, item-manager approval, effective-date costing and SAP CSV export for product `200004`.

The project still has operational and publication work. Docker, clean-machine installer, accessibility, GitHub Actions/public release, video, live AI evaluation and stopwatch time study are not claimed as complete.

## 2. Automated verification

### 2.1 Quality commands

| Command | Recorded result |
|---|---|
| `npm run lint` | Passed; ESLint returned no findings |
| `npm run typecheck` | Passed in 4.85 seconds |
| `npm audit` | Found 0 vulnerabilities |
| `npm run security:preflight` | Passed; 0 errors and 0 warnings |
| `npm test` | All five stages passed |
| `npm run test:e2e` | Passed when `E2E_BASE_URL=http://127.0.0.1:4331` |

The root dependency lockfile used in the recorded checks includes Nuxt 4.7.1, tar 8.1.5, unzipper 0.12.5, uuid 11.1.1, glob 14.0.8, minimatch 11.0.11, TypeScript 6.0.3 and vue-tsc 3.3.14. The old `security-backup/` lockfile is excluded from this clean source package.

### 2.2 `npm test` result

The recorded test run completed all five stages:

1. **Offline unit and SQLite integration:** 18 tests passed, 0 failed.
2. **Nuxt production build:** completed successfully. The build emitted non-blocking CSS sourcemap deprecation and third-party Rollup annotation warnings.
3. **Sample import and baseline verification:** 3 products, 36 materials, 19 suppliers, 30 FX rates, 93 supplier/material pairs, 53 current BOM lines and 53 FY2025 BOM lines; 0 warnings. SAP baseline reproduced for `200001`, `200004` and `200005`.
4. **Test setup:** local-only test users seeded and temporary production server started.
5. **HTTP end-to-end:** supplier submission → manager approval → procurement re-cost → SAP export passed.

The automated suite uses a temporary database and built-in three-product sample. It does not prove that the live demonstration database contains the full lecturer dataset. The suite does not call a live AI provider.

### 2.3 Full lecturer-source validation

`RUN_FULL_SOURCE_VALIDATION.cmd` passed against the original sibling `Capstone1_student` files. It created a separate validation database and left the original source files and normal application database unchanged.

| Dataset element | Verified |
|---|---:|
| FY2025 workbooks | 12 |
| Products | 12 |
| Materials | 61 |
| Suppliers | 19 |
| FX rates | 30 |
| Supplier/material pairs | 130 |
| Current BOM lines | 214 |
| FY2025 BOM lines | 214 |

Validation checks:
- 0 import warnings;
- 0 foreign-key errors;
- 0 duplicate current BOM keys;
- 0 duplicate FY2025 BOM keys;
- 0 baseline failures;
- all 12 products reproduced the SAP baseline when no approved price change applied.

**Scope limitation:** this is a separate validation database. If the final demonstration must use all 12 products, import the full source into the actual application database after backing it up and verify the running app against that database.

## 3. Manual business acceptance test

### 3.1 Test subject

- Finished product: `200004` — AIR FRYER 4L.
- Component: `100019` — MESH FILTER.
- Supplier: `100001` — MAJU TRADING SDN BHD.
- Currency: MYR.
- Unit of measure: EA.
- Supplier mapping count for the component: 3.

### 3.2 Effective-date results

| Costing date | Approved record selected | Approved quote | Adjusted product cost | Delta vs SAP |
|---|---|---:|---:|---:|
| 8 Dec 2026 | No update effective on that date | — | MYR 56.139000 | MYR 0.000000 |
| 9 Dec 2026 | Earlier approved record `c6cab048-0995-47c6-a63c-4ae5f1823fb6` | MYR 1.47 | MYR 56.162333 | MYR 0.023333 |
| 10 Dec 2026 | Acceptance-test record `6543d01b-9920-4fd9-b74a-87ba9e583c07` | MYR 1.50 | MYR 56.172333 | MYR 0.033333 |

The 10 December record states: “Scenario 2 acceptance test only: simulated 7.14% increase in production input costs. This is a test submission and not a real commercial price change.”

The component-level API response for 10 December reported:
- current SAP unit cost: MYR 1.448840;
- adjusted unit cost: MYR 1.482173;
- current extended cost: MYR 1.4488;
- adjusted extended cost: MYR 1.482133;
- component delta: MYR 0.033333;
- applied submission price: MYR 1.50;
- effective date: 2026-12-10;
- no component warnings.

The 9 December response selected the earlier MYR 1.47 approved record. The 10 December response selected the later MYR 1.50 record. This demonstrates date-based selection in the supplied acceptance outputs.

### 3.3 SAP export verification

The developer downloaded the approved-price CSV and opened it in Excel. The checked row contained:

| Field | Exported value |
|---|---|
| Submission ID | `6543d01b-9920-4fd9-b74a-87ba9e583c07` |
| Supplier ID | `100001` |
| Material ID | `100019` |
| Price | `1.5` |
| Currency | `MYR` |
| Price Per | `1` |
| UoM | `EA` |
| Effective Date | `2026-12-10` |
| Approved At | `2026-12-08T13:17:03.259Z` |

Excel initially showed `########` in the Effective Date column because the column was too narrow. The developer widened the column and confirmed `2026-12-10`.

The export is a human-reviewed SAP handoff. No direct SAP write-back is implemented or claimed.

## 4. 20-user performance test

The final recorded result is stored in `logs/scenario2-loadtest-20261208.json`.

| Endpoint | Concurrent accounts | p50 | p95 | Maximum | Target |
|---|---:|---:|---:|---:|---|
| Procurement page | 20 unique users | 313.8 ms | 314.5 ms | 314.5 ms | p95 < 1,000 ms — pass |
| Product-cost API for `200004` | 20 unique users | 316.8 ms | 318.1 ms | 318.2 ms | p95 < 1,000 ms — pass |

An earlier attempt was rejected with HTTP 429 at the login endpoint. The final recorded run completed and wrote the JSON evidence. The login limiter is 20 attempts per IP per 15-minute window; prior manual sign-ins can consume that window. For repeatability, use a fresh test database or wait for the window to clear.

This is a local developer-machine test, not a production-host capacity guarantee.

## 5. Security and source review

Recorded:
- `npm audit`: 0 vulnerabilities.
- `npm run security:preflight`: 0 errors, 0 warnings.
- `npm ls` showed the updated root dependency tree.
- `.gitignore` covers environment files, database files, backups, installer output and full source folders.
- The clean source archive excludes `.env`, local SQLite databases, `node_modules`, `.nuxt`, `.output` and the old vulnerable `security-backup/` lockfile.

The security preflight is a static release check, not a penetration test. The public repository must still be reviewed after Git is initialized.

## 6. Evidence still required

| Item | Status |
|---|---|
| Full source validation in isolated DB | Passed |
| Full lecturer data in actual runtime DB | Not confirmed |
| Direct SAP costing-screen cross-check | Pending |
| Docker build/run and persistence test | Pending |
| Real deployment backup/restore drill | Pending |
| Windows installer build and clean-machine test | Pending |
| Keyboard/contrast/screen-reader review | Pending |
| GitHub Actions run and public repository | Pending |
| Demo video recording/upload | Pending |
| Live AI model comparison and measured provider cost | Pending |
| Scenario 2 stopwatch time study | Pending |
| Organisational approval of retention/privacy policy | Pending |

## 7. Conclusion

The recorded evidence supports that the Scenario 2 core workflow and the stated local quality/performance checks passed. It does not support claiming that the system is fully deployed, externally integrated with SAP, production-certified or fully published. Complete the remaining evidence items before final public release.
