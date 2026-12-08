# Price Change Explainer Extended — Capstone 1, Scenario 2

**Company scenario:** Randicor Epic Sdn Bhd
**Application:** Supplier Price Submission and Procurement Cost Intelligence
**Status date:** 8 December 2026

Scenario 2 introduces a controlled supplier price-submission workflow. Suppliers submit revised prices, an item manager approves or rejects them, and procurement evaluates the effect on finished-product material costs.

This is a separate implementation from **Capstone 1, Scenario 1**. Keep the two project folders and repositories separate.

## 1. What the application does

| Role | Workspace and responsibility |
|---|---|
| Supplier | View only assigned materials; submit a price, currency, price-per quantity, effective date and reason; review submission status/history |
| Item manager | Review pending submissions, inspect supplier evidence and large-change flags, approve or reject, and record a decision reason |
| Procurement | Compare FY2025 material cost, current SAP costed-BOM baseline and effective approved-price scenario; inspect component-level supplier evidence; export approved prices |
| Administrator | Create and disable named accounts, assign roles and supplier IDs, review import warnings and audit events, configure optional AI settings |

The system is a Nuxt 4 application with server-side API routes and an application-owned SQLite database. It does not connect directly to or write to the legacy SAP database.

## 2. Main workflow

1. An operator creates the first administrator account and imports either the built-in sample or SAP exports plus company workbooks.
2. The administrator creates named accounts and assigns each supplier account to the correct supplier ID.
3. A supplier submits a revised price with a reason and effective date.
4. The server validates the price and supplier/material assignment. Duplicate supplier/material/effective-date submissions are rejected. Large changes are flagged for review.
5. An item manager approves or rejects the pending submission. Rejection requires a reason.
6. Procurement selects a product and costing date. The application compares FY2025, SAP baseline and approved-price costs.
7. Procurement or an item manager exports approved prices as CSV. An authorised SAP operator reviews the file and enters the values into SAP manually.

**SAP handoff boundary:** the export is a human-reviewed handoff. This application does not write to SAP.

## 3. Costing method

The implementation follows these rules:

- The imported SAP costed-BOM export is the authoritative current material-cost baseline.
- The FY2025 Old Product BOM workbooks provide the historical comparison and document the simple-average supplier-price method.
- For each component, the system selects approved submissions for each mapped supplier whose effective date is on or before the requested costing date.
- A submitted price replaces that supplier's baseline quote for the effective date. Foreign-currency values are converted using the latest imported SAP FX rate on or before the costing date.
- The average supplier-price change is calculated and applied as a delta to the SAP baseline. This preserves exact SAP baseline reproduction when no approved supplier-price changes apply.
- Effective dates are calendar dates in `Asia/Kuala_Lumpur`; event timestamps are stored as UTC ISO timestamps.
- If a required supplier baseline or FX rate is unavailable, the application retains the SAP baseline for that component and displays a warning.

The method is an explanatory re-costing model based on the supplied exports and workbook assumptions. A direct operator cross-check against the relevant SAP costing screen (recommended product `200004`) is still a final operational verification item. The application does not connect to SAP.

## 4. Setup and local run (Windows CMD)

**Toolchain:** Node.js 22.16.0 or later; npm. The latest developer-machine results were produced with Node.js `v26.13.0` and npm `11.20.0`.

Open CMD in this project folder:

```cmd
npm ci
copy .env.example .env
set APP_DB_PATH=.\data\demo.sqlite
npm run import:sample
set DEMO_MODE=true
set NODE_ENV=development
npm run seed:demo
npm run dev
```

Open `http://127.0.0.1:3000`.

The sample contains three finished products: `200001`, `200004` and `200005`. Demo accounts are local-only and must never be used as production accounts:

| Role | Email | Local demo password |
|---|---|---|
| Supplier | `supplier.demo@example.test` | `SupplierDemo!2026` |
| Second supplier | `supplier2.demo@example.test` | `Supplier2Demo!2026` |
| Item manager | `manager.demo@example.test` | `ManagerDemo!2026` |
| Procurement | `procurement.demo@example.test` | `ProcurementDemo!2026` |
| Administrator | `admin.demo@example.test` | `AdminDemo!2026` |

The seed script also creates 20 local-only load-test accounts. It refuses to run in production.

For a fresh installation, use the first-run setup page to create an administrator. There is no default production password. AI is optional; leave the key/model blank for deterministic offline explanations.

## 5. Full lecturer-data validation

The full lecturer source validation was completed on the developer's Windows machine on 8 December 2026. It ran through `RUN_FULL_SOURCE_VALIDATION.cmd` and created a **separate validation database**. It read the original sibling `Capstone1_student` source files without modifying them and did not overwrite the normal application database.

Verified full-source counts:

| Data | Verified count |
|---|---:|
| Finished products | 12 |
| Materials | 61 |
| Suppliers | 19 |
| FX rates | 30 |
| Supplier/material mappings | 130 |
| Current BOM lines | 214 |
| FY2025 BOM lines | 214 |
| FY2025 workbooks | 12 |

The validation reported zero import warnings, zero foreign-key errors, zero duplicate current/old BOM keys, and zero SAP baseline failures. All 12 product baselines reproduced the imported SAP costed-BOM values.

**Important distinction:** this proves the full source dataset imports and reconciles in the isolated validation database. It does not, by itself, prove that the normal database used by the running demonstration application has been populated with all 12 products. Import the full source into the exact runtime database selected for the final demonstration if the final demonstration must show all 12 products. Back up that database first.

## 6. Verification results captured on 8 December 2026

The following results are based on Windows CMD output supplied by the developer and the included load-test JSON. They were not re-executed on the developer's computer during preparation of this documentation.

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm audit` | Found 0 vulnerabilities |
| `npm run security:preflight` | Passed: 0 errors, 0 warnings |
| `npm test` | Passed all five stages; 18/18 unit and SQLite tests |
| Nuxt production build | Passed |
| Three-product sample import | Passed with zero warnings |
| Sample SAP baseline reproduction | Passed for products `200001`, `200004`, `200005` |
| Production-server health and HTTP E2E | Passed |
| Standalone `npm run test:e2e` | Passed with `E2E_BASE_URL=http://127.0.0.1:4331` |
| Full 12-product source validation | Passed in a separate validation database |
| 20-user load test | Passed; p95 314.5 ms for procurement page and 318.1 ms for product-cost API |
| Manual supplier → manager → procurement → export workflow | Passed for product `200004`, material `100019` |

The automated `npm test` run used the three-product sample and a temporary test database. It does not replace the separate full-source validation or operational deployment checks.

### 20-user load-test evidence

The recorded JSON is `logs/scenario2-loadtest-20261208.json`.

| Measurement | p50 | p95 | Maximum |
|---|---:|---:|---:|
| Procurement page | 313.8 ms | 314.5 ms | 314.5 ms |
| Product-cost API | 316.8 ms | 318.1 ms | 318.2 ms |

The test used 20 distinct local test accounts. Both p95 values were below the 1,000 ms target. An earlier attempt was rate-limited (HTTP 429); the final recorded run completed successfully. Because the login limit is 20 attempts per IP per 15-minute window, rerun from a clean test database or after the rate-limit window has cleared.

### Manual effective-date and export acceptance evidence

The developer manually tested product `200004` (AIR FRYER 4L), material `100019` (MESH FILTER), supplier `100001` (MAJU TRADING SDN BHD).

| Costing date | Selected approved price | Adjusted product cost | Delta vs SAP |
|---|---:|---:|---:|
| 8 Dec 2026 | No effective update | MYR 56.139000 | MYR 0.000000 |
| 9 Dec 2026 | MYR 1.47 | MYR 56.162333 | MYR 0.023333 |
| 10 Dec 2026 | MYR 1.50 | MYR 56.172333 | MYR 0.033333 |

The 10 December acceptance-test submission is `6543d01b-9920-4fd9-b74a-87ba9e583c07`, for supplier `100001`, material `100019`, MYR 1.50 per EA, effective 10 December 2026. Its reason explicitly states that it is a simulated Scenario 2 acceptance test, not a real commercial price change.

The downloaded SAP CSV contained the matching submission ID, supplier ID, material ID, price, currency, price-per, UoM, effective date, reason and approval timestamp. The Excel date column initially displayed `########` because it was too narrow; after widening the column, the developer confirmed `2026-12-10`.

## 7. Security and data boundaries

- Passwords are bcrypt-hashed; session cookies are HTTP-only and same-site.
- Login attempts are rate-limited; five consecutive failed password attempts lock the account for 15 minutes.
- Server-side role checks protect API routes; supplier data is scoped to the authenticated supplier ID.
- Request bodies are size-limited and schema-validated. Security headers and API rate limits are applied.
- Audit records are append-only at the application database level; SQLite triggers reject application-level update/delete operations.
- AI is optional and server-side. It does not determine prices or perform arithmetic. The deterministic explanation remains available when AI is disabled or unavailable.
- The full lecturer source folder, `.env`, SQLite databases, `node_modules`, build output and installer binaries are not part of this source package.
- The public sample is limited to three products. Do not add the full lecturer dataset, real credentials, settings files or API keys to a public repository.

The current root lockfile has the updated dependency tree. Do not include the old `security-backup/` lockfile in a public repository; it is excluded from this cleaned package.

## 8. Explicit limitations

The following are not claimed as complete:

- Docker build/run, persistent-volume restart and real deployment restore drill.
- Windows installer compilation, clean-machine install/uninstall and antivirus/SmartScreen review.
- GitHub repository initialization, remote configuration, public push and GitHub Actions run.
- Demonstration video recording/upload.
- Keyboard-only, contrast and screen-reader accessibility review.
- Direct SAP costing-screen cross-check.
- Confirmation that the normal runtime database has the full 12-product dataset.
- Live AI model evaluation, model comparison and measured AI-provider cost.
- Scenario 2 stopwatch study and measured time saved.
- Formal organisational approval of retention and privacy policy.

Email delivery is simulated through the application outbox/status history; external email is not sent. SSO is not implemented. Remote access requires an HTTPS reverse proxy. SAP write-back is a manual CSV handoff.

## 9. Documentation

- [`docs/user_guide.md`](docs/user_guide.md) — role-based user instructions.
- [`docs/administrator_guide.md`](docs/administrator_guide.md) — setup, accounts, import, AI and administration.
- [`docs/runbook.md`](docs/runbook.md) — operations, backup/restore and troubleshooting.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — architecture and data flow.
- [`DEVELOPING.md`](DEVELOPING.md) — development, test and build instructions.
- [`submission/SCENARIO2_ACCEPTANCE_REPORT.md`](submission/SCENARIO2_ACCEPTANCE_REPORT.md) — test evidence and acceptance results.
- [`submission/PR_TRACEABILITY.md`](submission/PR_TRACEABILITY.md) — requirement-to-implementation traceability.
- [`submission/REMAINING_VERIFICATION.md`](submission/REMAINING_VERIFICATION.md) — remaining checks.
- [`submission/FINAL_SUBMISSION_CHECKLIST.md`](submission/FINAL_SUBMISSION_CHECKLIST.md) — final packaging and publication checklist.
- [`submission/evaluation.md`](submission/evaluation.md) — evaluation plan and actual results.
- [`submission/cost_estimate.md`](submission/cost_estimate.md) — AI cost method and measurement fields.
- [`submission/time_saved.md`](submission/time_saved.md) — stopwatch study method.
- [`submission/data_protection.md`](submission/data_protection.md) — proposed data protection and retention considerations.
- [`docs/demo_script.md`](docs/demo_script.md) — suggested three-minute video.

## 10. Release status

The implementation and the listed local functional/quality checks have substantial evidence, but the project is **not yet ready to describe as a fully deployed production system or as a fully published submission**. Complete the remaining verification and publication items in `submission/FINAL_SUBMISSION_CHECKLIST.md` before public release.

## Licence

MIT. See [`LICENSE`](LICENSE).
