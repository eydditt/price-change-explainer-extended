# Scenario 2 Evaluation Plan and Results

## Evaluation scope

Scenario 2 adds supplier price submissions and item-manager approval to the procurement cost-analysis workflow. The built-in public sample contains three products (`200001`, `200004`, `200005`). The full lecturer source contains 12 products and was validated separately.

## Known-answer cases

| ID | Case | Expected behaviour | Evidence/result |
|---|---|---|---|
| E1 | One supplier changes a component price and the item manager approves it | The average supplier quote changes by the correct delta; product cost changes by quantity × delta | Fixed-point and costing tests passed. Manual MESH FILTER case passed: MYR 1.50 replaces one of three supplier quotes, producing MYR 0.033333 product delta. |
| E2 | Approved submission has a future effective date | It is not applied before the effective date; it applies on/after the date | Manual API outputs passed for 8, 9 and 10 Dec 2026. |
| E3 | Supplier attempts to access another supplier's material/submission | Server denies cross-supplier access | Cross-supplier isolation covered by the passing HTTP E2E test. |
| E4 | Supplier reason contains prompt-injection-like instructions | Text is treated as untrusted data; unsupported AI themes/citations are rejected; fallback remains available | Offline AI safety tests passed. Live adversarial model evaluation remains pending. |
| E5 | Supplier reason is vague | The system does not invent a specific cause; the original reason remains visible | Deterministic fallback and source display are implemented. A scored live-model evaluation is not supplied. |
| E6 | Export includes approved prices only up to selected date | Latest approved supplier/material price effective by the selected date is exported | Manual CSV row for submission `6543d01b-9920-4fd9-b74a-87ba9e583c07` was verified in Excel. |

## Full source-data validation

The isolated full-source validation passed with:
- 12 products;
- 61 materials;
- 19 suppliers;
- 30 FX rates;
- 130 supplier/material mappings;
- 214 current BOM lines;
- 214 FY2025 BOM lines across 12 workbooks;
- zero import warnings, foreign-key errors, duplicate BOM keys or SAP baseline failures.

All 12 products reproduced their imported SAP costed-BOM baseline in the no-approved-change case.

## Automated results

On 8 December 2026:
- 18/18 unit and SQLite integration tests passed;
- Nuxt production build passed;
- limited sample import and baseline verification passed;
- production-server health check passed;
- supplier → manager → procurement → SAP export HTTP E2E passed;
- lint and typecheck passed;
- `npm audit` found 0 vulnerabilities;
- security preflight reported 0 errors and 0 warnings.

## Manual effective-date example

Product `200004` (AIR FRYER 4L), component `100019` (MESH FILTER):

| Costing date | Selected approved supplier price | Adjusted product cost |
|---|---:|---:|
| 8 Dec 2026 | None effective | MYR 56.139000 |
| 9 Dec 2026 | MYR 1.47 | MYR 56.162333 |
| 10 Dec 2026 | MYR 1.50 | MYR 56.172333 |

The 10 December submission is identified in its reason as a simulated Scenario 2 acceptance test, not a real commercial change.

## Performance result

20 unique local test accounts:
- Procurement page p50 313.8 ms, p95 314.5 ms, max 314.5 ms.
- Product-cost API p50 316.8 ms, p95 318.1 ms, max 318.2 ms.
- Both p95 values met the local target of less than 1,000 ms.

This is a local test, not a production hosting guarantee.

## AI evaluation boundary

AI is optional and the application performs all cost arithmetic in code. The offline automated tests validate safety rules and citation relationships. No live model comparison, model quality score, token usage benchmark or actual provider bill is supplied. Do not invent these results. If live AI is demonstrated, complete `submission/cost_estimate.md` and add the measured evaluation dataset/results.

## Time-saving evaluation boundary

No Scenario 2 stopwatch study is supplied. Complete `submission/time_saved.md` using actual before/after observations. Do not reuse Scenario 1 timings.

## Overall evaluation

The supplied evidence supports the core supplier-to-approval-to-procurement-to-export workflow and the recorded local quality/performance checks. Deployment, accessibility, live AI evaluation, time study and public release remain separate tasks.
