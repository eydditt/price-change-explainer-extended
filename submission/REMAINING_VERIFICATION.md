# Scenario 2 — Remaining Verification

## Evidence already captured

- [x] Windows `npm run lint` passed.
- [x] Windows `npm run typecheck` passed.
- [x] `npm audit` reported 0 vulnerabilities.
- [x] `npm run security:preflight` passed with 0 errors and 0 warnings.
- [x] `npm test` passed all five stages.
- [x] 18/18 unit and SQLite integration tests passed.
- [x] Nuxt production build completed.
- [x] Three-product sample import completed with zero warnings.
- [x] Sample SAP baseline reproduced for products `200001`, `200004` and `200005`.
- [x] Temporary production server health check passed.
- [x] Supplier → manager → procurement → SAP export HTTP E2E passed.
- [x] Standalone `npm run test:e2e` passed with `E2E_BASE_URL=http://127.0.0.1:4331`.
- [x] Full 12-product lecturer source validation passed in a separate validation database.
- [x] All 12 imported SAP baselines reproduced; zero warnings, foreign-key errors, duplicate keys or baseline failures.
- [x] Manual supplier submission and item-manager approval completed for product `200004` / material `100019`.
- [x] Costing outputs checked for 8, 9 and 10 December 2026.
- [x] Approved-price CSV downloaded and the MYR 1.50 / 10 December row verified in Excel.
- [x] 20-user load test passed locally; p95 314.5 ms page and 318.1 ms product-cost API.

## Still required before final public submission

### Application/data

- [ ] Confirm the normal runtime database used by the final demo contains the intended full 12-product dataset. The full-source validation command created a separate validation database; it did not populate the normal application DB.
- [ ] Back up the runtime DB before importing full source data.
- [ ] Cross-check product `200004` against the relevant SAP costing screen (CS03/costed-BOM source) with an authorised operator. The app does not connect to SAP.
- [ ] Complete a manual Administrator role walkthrough: create supplier account, link supplier ID, disable account and verify session revocation.
- [ ] Complete a manual rejection workflow and verify the supplier sees the rejection reason.

### Deployment and operations

- [ ] Build and run Docker Compose from a clean checkout.
- [ ] Verify health, persistent data after container restart and log output.
- [ ] Perform a real backup/restore drill against the intended deployment database.
- [ ] Compile the Windows installer on Windows with Inno Setup 6.
- [ ] Install, launch, sign in, stop, uninstall and verify data-retention behavior on a clean Windows account/machine.
- [ ] Review installer checksum and Windows security warnings before distribution.

### Quality and governance

- [ ] Complete keyboard-only navigation, focus visibility, contrast and screen-reader checks. Do not claim WCAG conformance without an actual review.
- [ ] Review the retention and privacy draft with the organisation's responsible owner/legal reviewer.
- [ ] If AI is to be demonstrated as a live feature, configure approved provider/model/rates and run a controlled evaluation. Record model, version, prompt version, supported/unsupported reasons, latency, token use and actual cost. Do not invent model scores.
- [ ] Complete a Scenario 2 stopwatch time study with at least five representative submissions. Do not reuse Scenario 1 timings.

### GitHub and video

- [ ] Initialize Git in this folder; the earlier `git status` command reported that this folder was not yet a Git repository.
- [ ] Review the staged file list and confirm no `.env`, database, full lecturer exports/workbooks, old dependency backup, credentials or private files are included.
- [ ] Configure the intended GitHub remote and push the reviewed source.
- [ ] Confirm GitHub Actions passes on the remote.
- [ ] Record the actual application demonstration (maximum three minutes), upload it and test public playback.
- [ ] Add the working video link to README.

## Important caveats

- The automated `npm test` run uses a temporary database and only the three-product public sample.
- Full lecturer data validation passed in a separate database. This is not evidence that the running demo database has all 12 products.
- The 20-user result is a local developer-machine measurement, not a production hosting guarantee. The login rate limit is 20 attempts per IP per 15-minute window; previous sign-ins can make a load-test attempt return HTTP 429.
- The approved MYR 1.50 MESH FILTER record is explicitly simulated acceptance-test data, not a real commercial price change.
- No direct SAP write-back, external email, SSO or cloud deployment is implemented.
- The AI test suite is offline; no live AI benchmark or measured provider cost is included.
