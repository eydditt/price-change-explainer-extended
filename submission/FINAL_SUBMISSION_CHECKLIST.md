# Scenario 2 Final Submission Checklist

## Completed with recorded evidence

- [x] Application source and role-based workspaces included.
- [x] Supplier submission and item-manager approval workflow implemented.
- [x] Procurement comparison and component-level supplier evidence implemented.
- [x] Effective-date selection manually verified for 8, 9 and 10 December 2026.
- [x] Approved-price CSV downloaded and checked in Excel.
- [x] 18/18 unit/SQLite tests passed.
- [x] Production build and sample import/E2E passed.
- [x] Full 12-product lecturer source validation passed in a separate database.
- [x] Lint and typecheck passed.
- [x] npm audit reported 0 vulnerabilities.
- [x] Security preflight reported 0 errors and 0 warnings.
- [x] 20-user local load test met the p95 target.
- [x] User guide, administrator guide, runbook, acceptance report and traceability documents included.

## Do not mark complete yet

- [ ] Import the full 12-product source into the actual runtime database if required for the final live demonstration. The isolated validation DB is separate.
- [ ] Cross-check product `200004` with the SAP costing screen using an authorised operator.
- [ ] Complete a manual Administrator walkthrough and rejection workflow.
- [ ] Build/run Docker and test persistent data.
- [ ] Perform a real deployment backup/restore drill.
- [ ] Build Windows installer and test install/launch/stop/uninstall on a clean Windows machine.
- [ ] Complete keyboard, focus, contrast and screen-reader review.
- [ ] Review retention/privacy draft with the organisation.
- [ ] If live AI is part of the demonstration, run a controlled model evaluation and record actual cost/usage. No live AI benchmark is currently claimed.
- [ ] Complete a Scenario 2 stopwatch study. No time-saving percentage is currently claimed.
- [ ] Initialize Git and configure the intended GitHub remote. The earlier git status output showed this folder was not yet a Git repository.
- [ ] Review the staged public files for secrets, local data, full lecturer exports/workbooks and obsolete backups.
- [ ] Push to GitHub and verify GitHub Actions.
- [ ] Record and publish the maximum-three-minute demo video.
- [ ] Add the working video link to README and verify public playback.

## Public-release file hygiene

Before `git add`:
1. Keep `.env.example`; never add `.env`.
2. Keep only the limited three-product `sample_data`.
3. Do not add `data/`, backups, SQLite files, settings JSON, full lecturer exports/workbooks, `node_modules`, `.nuxt`, `.output` or installer binaries.
4. Do not add the old `security-backup/` folder.
5. Do not add obsolete `APPLY_*.txt` patch instructions.
6. Keep the current root `package-lock.json`.
7. Review `git status --short` and `git diff --cached --stat` before committing.

## Release statement

The current evidence supports the local Scenario 2 core workflow and the recorded local quality/performance checks. It does not support claiming full production deployment, direct SAP integration, public GitHub release, installer verification or video completion.
