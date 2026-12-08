# Operator runbook

This runbook covers the Scenario 2 application. It assumes an operator has access to the host, the repository or installer, and the application data directory.

## 1. Install and configure

### Docker deployment

1. Install Docker Desktop / Docker Engine with Compose v2.
2. Clone the repository and enter its directory.
3. Copy `.env.example` to `.env` with `copy .env.example .env`. Keep the real `.env` private.
4. Review `APP_COOKIE_SECURE`. Set it to `true` when the application is served behind an HTTPS reverse proxy. Keep the service bound to localhost unless a secured proxy is configured.
5. Build and start:

   ```cmd
   docker compose up --build -d
   ```

6. Check `http://127.0.0.1:3000/api/health`.
7. On first use, open the setup page from `http://127.0.0.1:3000`: create the first administrator, optionally configure and test an AI key, then choose the built-in sample or select the SAP `exports/` and company `company_files/` folders and import them. The first-run setup is local-only and accepts up to 10 MB of files.

For a full lecturer-data import, run the repeatable import job in a one-off container with read-only source mounts before first-run setup:

```cmd
docker compose run --rm -v "C:\path\to\exports:/imports/exports:ro" -v "C:\path\to\company_files:/imports/company:ro" app node scripts/import-data.mjs --exports /imports/exports --company /imports/company
```

Then open the setup page; it detects the imported products and keeps the built-in sample option off.

### Windows installer

1. Run `PriceChangeExplainerExtended-Setup-1.0.0.exe`.
2. Complete the installer wizard.
3. Launch from the Start menu or desktop shortcut.
4. Keep the launcher window open while using the application. Closing it stops the local server.
5. The first-run setup creates the first administrator and either imports the built-in three-product sample or lets the operator select the SAP `exports/` and company `company_files/` folders. AI is optional; leave the key and model blank for deterministic offline explanations. The upload is limited to 10 MB and is removed after import.

The intended local data directory is `%APPDATA%\PriceChangeExplainerExtended`. The installation folder contains application files only.

## 2. Start, stop and health

- Docker start: `docker compose up -d`
- Docker stop: `docker compose down` (the named data volume is retained)
- Docker logs: `docker compose logs -f app`
- Docker status: `docker compose ps`
- Health endpoint: `GET /api/health`

The health endpoint reports application status, SQLite quick-check status and basic record counts. Logs are structured JSON lines to stdout/stderr and include a request ID, method, path and timestamp. Request logs do not include email addresses, passwords, API keys or supplier reasons.

## 3. Create and disable users

1. Sign in as an administrator.
2. Open **Administration**.
3. Create a named account and choose one role: supplier, item manager, procurement or administrator.
4. For a supplier, link the account to the supplier ID imported from the SAP vendor export.
5. Set a unique temporary password of at least 12 characters and deliver it over a separate secure channel.
6. Disable an account when access is no longer required. Disabling also revokes its active sessions.

There is no default production password. The demo accounts are permitted only in local demo mode.

## 4. Supplier submission and approval

- Supplier signs in and sees only the supplier/material mappings assigned to that account.
- Supplier submits a positive decimal price, supported currency, price per 1/100/1000, effective date and mandatory reason.
- The server checks the supplier/material mapping and prevents a duplicate supplier/material/effective-date record.
- Changes above `APP_LARGE_CHANGE_PERCENT` (30% by default) are flagged for additional review.
- Item manager reviews the queue and approves or rejects. Rejection requires a decision reason.
- Supplier history shows pending/approved/rejected status and the decision reason.

## 5. Costing and SAP handoff

1. Import the current SAP BOM and costed BOM exports plus FY2025 Old Product BOM workbooks.
2. Procurement selects a product and costing date.
3. Compare the FY2025 material cost, current SAP costed-BOM baseline and approved-price scenario.
4. Review every component contribution and each approved submission's supplier, effective date and reason.
5. Download the approved-price CSV from the procurement/item-manager workspace.
6. A designated SAP operator reviews and enters the approved prices in SAP manually. The application does not write to SAP.

If the FX rate is unavailable or a supplier/material is unmatched, review the warning before acting.

## 6. Backup and restore

The SQLite database and settings are stored in the persistent data directory/volume. Back up regularly and before imports, upgrades or major approval batches.

### Backup

```cmd
npm run db:backup -- .\backups\pce-before-change.sqlite
```

For Docker, use the same persistent volume and stop writes during the backup/restore operation:

```cmd
docker compose run --rm app node scripts/db-maintenance.mjs backup /app/data/backups/pce-before-change.sqlite
```

A consistent SQLite online backup is created using Node's `node:sqlite` backup API. The backup file is inside the persistent data volume; copy it to protected backup storage according to the organisation's backup policy. The application settings file may contain the AI key: back it up separately using an approved encrypted secret-management process, or re-enter the key after restore. Never place it in the repository or an unencrypted backup.

### Restore

1. Stop the application so no process has the database open.
2. Preserve a copy of the current database before replacing it.
3. Restore the chosen backup. For a Docker deployment, use the backup path in the persistent volume:

   ```cmd
   docker compose run --rm app node scripts/db-maintenance.mjs restore /app/data/backups/pce-before-change.sqlite
   ```

   For a local developer run, use `npm run db:restore -- .\backups\pce-before-change.sqlite`.

4. Start the application and check `/api/health`.
5. Sign in and verify a known supplier submission made before the backup is present.
6. Record the backup file, restore date, operator and verification result.

The repository includes an automated SQLite backup/restore test. A real environment restore drill still needs to be executed and recorded.

## 7. Rotate secrets

- If an AI key is exposed, revoke it at the provider immediately and create a replacement.
- For Docker, update the `.env` value and restart the service. For an installed local app, sign in as administrator, open **AI provider settings**, test the replacement key and save it; never paste it into a ticket or log.
- Never commit `.env`, `settings.json`, API keys or database files.
- Rotate administrator passwords after suspected exposure and disable the affected account/session.

## 8. Read logs and audit

- Docker application logs: `docker compose logs -f app`.
- Every API request log includes a request ID. Use that ID to correlate the request with `audit_events` when a business event occurred.
- The administrator audit endpoint returns the latest audit events.
- Audit events include who, what, when, old/new values and reason. SQLite triggers reject application-level update/delete operations on the audit table.
- Do not log request bodies, cookies, passwords, AI keys or supplier contact details.

## 9. If AI is unavailable

- The procurement page still calculates and displays the SAP baseline, approved-price scenario and raw supplier reasons.
- The system displays a deterministic fallback explanation.
- Check the server-only AI endpoint, key, model, provider status, token price settings, per-user limit and daily budget.
- Do not raise the budget without approval. The daily cap is USD 0.50 by default.
- A slow or invalid AI response is not allowed to block the deterministic cost comparison.

## 10. If the database is unavailable

- Check `/api/health` and container/launcher logs.
- Check free disk space and write permissions for the data directory/volume.
- Do not delete the SQLite file or its WAL files while the application is running.
- Stop the service, make a copy of the database files, and restore from the latest verified backup if needed.
- Record the incident and the last verified backup timestamp.

## 11. Data retention and privacy

The application stores supplier company identifiers, supplier account names/emails, price submissions, reasons, approvals, audit records and limited AI call metadata. It does not import personal phone numbers or addresses from SAP. The proposed retention policy and PDPA considerations are in `submission/data_protection.md`. The organisation must approve the policy before production use.
