# Scenario 2 Administrator Guide

## 1. First-run setup

The first-run setup page is intended for local setup. It:
- creates the first administrator account;
- lets the operator select the built-in three-product sample or import SAP exports and company workbooks;
- optionally configures an AI provider.

There is no default production administrator password. Choose a unique password of at least 12 characters. Do not reuse a demo password.

### Data source choices

**Built-in sample:** use this for a quick local demonstration. It contains three finished products.

**Full lecturer/company source:** select both:
- the SAP `exports` folder, containing the BOM, costed BOM, price conditions and SE16 exports;
- the company `company_files` folder, containing FY2025 Old Product BOM workbooks and supplier price lists.

Review the import summary and all warnings before starting. The import reads the selected source files; it does not modify the original workbooks or connect to the legacy SAP database.

The separate `RUN_FULL_SOURCE_VALIDATION.cmd` is a validation tool. It creates an isolated validation database and does not populate the normal application database.

## 2. Account administration

Open **Administration → Accounts and access**.

To create an account:
1. Enter the user's full name and email.
2. Select one role: Supplier, Item Manager, Procurement or Administrator.
3. For a Supplier role, select the matching active supplier record.
4. Enter a unique temporary password of at least 12 characters.
5. Select **Create account**.
6. Deliver the temporary password through a separate secure channel.

To disable an account, select **Disable** beside the account. Disabling an account revokes its active sessions. An administrator cannot disable their own currently signed-in administrator account.

Review supplier-to-supplier access carefully. Supplier accounts must be linked to the correct supplier ID. Do not share one supplier login between different companies.

## 3. AI provider settings

AI is optional. The costing calculation is deterministic and does not depend on AI.

In **AI provider settings**:
1. Enter the HTTPS API endpoint and model name.
2. Enter the provider's published input and output prices per one million tokens.
3. Set the daily budget and per-user call limit.
4. Enter the service key.
5. Select **Test AI settings**. This sends a short request and may incur a provider charge.
6. Only after a successful test, select **Save AI settings**.

The key is stored server-side and masked in the browser. Never put it in source control, screenshots, email or logs. Environment-managed settings must be changed in the deployment environment and the service restarted.

Default application controls include a USD 0.50 daily budget and five successful calls per user per day. Do not increase limits without approval. If token prices are blank or AI is unavailable, the deterministic explanation remains available.

No live model benchmark or actual provider cost is included in the current acceptance evidence.

## 4. Import status and warnings

Use **Data import status** to review the latest import and warning count.

Investigate:
- unmatched supplier or material identifiers;
- missing FX rates;
- missing current or FY2025 BOM costs;
- source workbook or worksheet references.

Do not suppress or manually delete warnings to make the import appear clean. Correct the source mapping or document the accepted exception and rerun validation.

Before importing into a database containing user accounts or submissions, create a backup. The importer's intended behavior is to refresh imported master/BOM data while preserving user and approval history; still verify the target database and backup before running.

## 5. Audit events

The administrator workspace shows recent audit events. Events record actions such as sign-in, account creation/disablement and submission decisions, with actor, timestamp, entity and relevant old/new values or reason.

SQLite triggers reject application-level update/delete operations against the audit table. This is an application-level audit control, not a claim that an administrator with direct filesystem/database access cannot tamper with the database file.

## 6. Backup and restore

See [`runbook.md`](runbook.md) for the complete operator procedure.

Before an import, upgrade or major approval batch:
1. Back up the application SQLite database.
2. Store the backup in protected storage outside the source repository.
3. Record the backup filename and time.
4. Stop the application before restoring.
5. Preserve the current database before replacement.
6. Restore and verify `/api/health` and a known submission.

The automated backup/restore test passed. A real deployment restore drill remains to be recorded.

## 7. Deployment security

- Keep the app bound to localhost unless a secured reverse proxy is configured.
- Use HTTPS for remote access and set `APP_COOKIE_SECURE=true`.
- Keep `.env`, settings files and SQLite databases outside source control.
- Do not publish the full lecturer source dataset or supplier workbooks.
- Rotate exposed AI keys immediately.
- Review account access periodically and disable accounts no longer required.
- Do not use the local demo accounts in production.
- Run dependency audits and security preflight before release.

The recorded 8 December 2026 checks were: `npm audit` reported zero vulnerabilities and `npm run security:preflight` reported zero errors and zero warnings. These checks do not replace a deployment penetration test or organisational security review.

## 8. Operational boundaries

- External email is not implemented; status/outbox events are internal.
- SSO is not implemented.
- The application does not write to SAP.
- Cloud hosting and TLS termination are deployment responsibilities.
- The retention schedule in `submission/data_protection.md` is a proposal and is not automatically enforced or legally approved.
