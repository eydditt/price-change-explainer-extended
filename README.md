# Price Change Explainer Extended — Capstone 1, Scenario 2

**Company scenario:** Randicor Epic Sdn Bhd  
**Application:** Supplier Price Submission and Procurement Cost Intelligence  
**Status date:** 8 December 2026

## Demo video

Scenario 2 demonstration of the running application using the public sample dataset, with English explanatory subtitles. The walkthrough shows supplier price submission, item-manager approval, procurement cost analysis, source evidence, CSV export and audit records. The explanation uses the deterministic offline fallback, not a live AI request.

https://github.com/user-attachments/assets/2386be51-b215-4fdd-bb00-1277f691b576

## 1. The problem we are trying to solve

Manufacturers depend on suppliers for the materials and components used in finished products. When a supplier changes the price of a material, the effect can extend beyond that individual purchase: it can change the material cost of every finished product that uses the component.

The difficult part is not simply calculating a new price. Procurement needs to establish a reliable chain of information:

- **Who** is submitting the revised price, and are they authorised to quote for that material?
- **What** material, currency, price-per quantity and unit of measure does the quote refer to?
- **When** does the new price become effective, and which price should apply to a particular costing date?
- **Has the change been reviewed?** Is it pending, approved or rejected, and is the decision traceable?
- **What is the cost impact?** How does the approved supplier-price change affect the component cost and the total cost of a finished product?
- **How is the approved change handed back to the existing SAP process** without bypassing the organisation's controls?

In this capstone scenario, the information needed to answer those questions comes from different sources: legacy SAP exports (including BOM, costed-BOM, supplier, material, price-condition and exchange-rate data), FY2025 Old Product BOM workbooks, and new supplier price submissions. When these records are reviewed separately, it can be difficult to connect a supplier's proposed price to the correct material, approval status, effective date and finished-product cost.

Without a controlled process, teams can face avoidable risks such as applying a price before it is approved, using a price on the wrong effective date, comparing inconsistent price units or currencies, missing the reason behind a change, or overlooking its impact on a finished product. These are the business risks the capstone workflow is designed to address; they are not claims of measured incidents at Randicor Epic Sdn Bhd.

**Problem statement:** Create a traceable supplier price-submission and approval process that validates the submitted information, shows the cost impact of approved changes at component and finished-product level, and provides procurement with a controlled handoff for updating SAP.

### What a useful solution must provide

1. A supplier can submit a revised price only for materials assigned to that supplier.
2. Each submission records the price, currency, price-per quantity, unit of measure, effective date and reason.
3. An item manager can review the evidence and approve or reject the submission, with the decision recorded.
4. Procurement can distinguish historical cost, the current SAP cost baseline and the scenario using approved supplier prices.
5. Costing respects effective dates and identifies missing source information rather than silently inventing a value.
6. Approved prices can be exported for a human SAP operator to review and enter through the existing SAP process.

This repository implements **Capstone 1, Scenario 2**. It is a separate implementation from **Scenario 1**; keep the two project folders and repositories separate.

## 2. What the application does

| Role | Workspace and responsibility |
|---|---|
| Supplier | View only assigned materials; submit a price, currency, price-per quantity, effective date and reason; review submission status/history |
| Item manager | Review pending submissions, inspect supplier evidence and large-change flags, approve or reject, and record a decision reason |
| Procurement | Compare FY2025 material cost, current SAP costed-BOM baseline and effective approved-price scenario; inspect component-level supplier evidence; export approved prices |
| Administrator | Create and disable named accounts, assign roles and supplier IDs, review import warnings and audit events, configure optional AI settings |

The system is a Nuxt 4 application with server-side API routes and an application-owned SQLite database. It does not connect directly to or write to the legacy SAP database.

## 3. Main workflow

1. An operator creates the first administrator account and imports either the built-in sample or SAP exports plus company workbooks.
2. The administrator creates named accounts and assigns each supplier account to the correct supplier ID.
3. A supplier submits a revised price with a reason and effective date.
4. The server validates the price and supplier/material assignment. Duplicate supplier/material/effective-date submissions are rejected. Large changes are flagged for review.
5. An item manager approves or rejects the pending submission. Rejection requires a reason.
6. Procurement selects a product and costing date. The application compares FY2025, SAP baseline and approved-price costs.
7. Procurement or an item manager exports approved prices as CSV. An authorised SAP operator reviews the file and enters the values into SAP manually.

**SAP handoff boundary:** the export is a human-reviewed handoff. This application does not write to SAP.

## 4. Costing method

The implementation follows these rules:

- The imported SAP costed-BOM export is the authoritative current material-cost baseline.
- The FY2025 Old Product BOM workbooks provide the historical comparison and document the simple-average supplier-price method.
- For each component, the system selects approved submissions for each mapped supplier whose effective date is on or before the requested costing date.
- A submitted price replaces that supplier's baseline quote for the effective date. Foreign-currency values are converted using the latest imported SAP FX rate on or before the costing date.
- The average supplier-price change is calculated and applied as a delta to the SAP baseline. This preserves exact SAP baseline reproduction when no approved supplier-price changes apply.
- Effective dates are calendar dates in `Asia/Kuala_Lumpur`; event timestamps are stored as UTC ISO timestamps.
- If a required supplier baseline or FX rate is unavailable, the application retains the SAP baseline for that component and displays a warning.

The method is an explanatory re-costing model based on the supplied exports and workbook assumptions. A direct operator cross-check against the relevant SAP costing screen (recommended product `200004`) is still a final operational verification item. The application does not connect to SAP.

## 5. Setup and local run (Windows CMD)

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

## 6. Full lecturer-data validation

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

## 7. Verification results

The following local results were recorded on 8 December 2026. The Windows-machine checks were supplied by the developer and were not re-executed on the developer's computer while preparing this documentation.

| Check | Recorded result |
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

### GitHub Actions verification

The public GitHub repository is available at [eydditt/price-change-explainer-extended](https://github.com/eydditt/price-change-explainer-extended).

The GitHub Actions CI run for commit `def17aa9865d3b8e425b522402c6eb295d5cc259` completed successfully on `ubuntu-latest`. The workflow passed dependency installation, security preflight, production dependency audit, lint, typecheck and the full automated test suite (including production build, sample import and HTTP E2E).

[View the successful GitHub Actions run](https://github.com/eydditt/price-change-explainer-extended/actions/runs/48081862747).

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

## 8. Security and data boundaries

- Passwords are bcrypt-hashed; session cookies are HTTP-only and same-site.
- Login attempts are rate-limited; five consecutive failed password attempts lock the account for 15 minutes.
- Server-side role checks protect API routes; supplier data is scoped to the authenticated supplier ID.
- Request bodies are size-limited and schema-validated. Security headers and API rate limits are applied.
- Audit records are append-only at the application database level; SQLite triggers reject application-level update/delete operations.
- AI is optional and server-side. It does not determine prices or perform arithmetic. The deterministic explanation remains available when AI is disabled or unavailable.
- The full lecturer source folder, `.env`, SQLite databases, `node_modules`, build output and installer binaries are not part of this source package.
- The public sample is limited to three products. Do not add the full lecturer dataset, real credentials, settings files or API keys to a public repository.

The current root lockfile has the updated dependency tree. Do not include the old `security-backup/` lockfile in a public repository; it is excluded from this cleaned package.

## 9. Explicit limitations and remaining verification

The following are not claimed as complete:

- Docker build/run, persistent-volume restart and real deployment restore drill.
- Windows installer compilation, clean-machine install/uninstall and antivirus/SmartScreen review.
- Keyboard-only, contrast and screen-reader accessibility review.
- Direct SAP costing-screen cross-check.
- Confirmation that the normal runtime database has the full 12-product dataset.
- Live AI model evaluation, model comparison and measured AI-provider cost.
- Scenario 2 stopwatch study and measured time saved.
- Formal organisational approval of retention and privacy policy.

The source repository has been pushed publicly and its GitHub Actions CI run passed. This does **not** mean that a production deployment, Windows installer release or every remaining submission-evidence item has been completed.

Email delivery is simulated through the application outbox/status history; external email is not sent. SSO is not implemented. Remote access requires an HTTPS reverse proxy. SAP write-back is a manual CSV handoff.

## 10. Documentation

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

## 11. Release status

The source code is publicly available on GitHub, and the CI workflow for the published commit has passed. The recorded local functional, data-validation and quality checks provide evidence for the implemented Scenario 2 workflow.

The project should **not** yet be described as a fully deployed production system, a direct SAP integration or a production-certified application. Complete the remaining operational and submission-evidence items listed above and in `submission/FINAL_SUBMISSION_CHECKLIST.md` before making those claims.

## Licence

MIT. See [`LICENSE`](LICENSE).
