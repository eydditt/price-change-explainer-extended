# Data protection and PDPA notes — Scenario 2

This is an implementation proposal for the lecturer's fictional training company. The organisation must review and approve the policy before production use.

## Data collected

| Data | Purpose | Minimisation |
|---|---|---|
| Supplier ID and supplier business name | Link account and submission to SAP supplier master | Imported from the LFA1 export; no personal contact fields imported |
| Supplier user name and email | Authentication and account administration | Required only for a named account; no phone number, home address or identity number |
| Password hash | Authentication | bcrypt hash only; raw password is never stored |
| Supplier price, currency, price-per, effective date and reason | Submission and cost comparison | Required business fields only |
| Approval/rejection actor, time, reason and old/new price | Accountability and audit | Append-only application audit event |
| AI call metadata | Cost control and debugging | Model, prompt version, tokens, latency, estimated cost and bounded input/output summaries; no key, password or email |

## Proposed retention schedule

The following is a proposed schedule, not a claim of legal approval:

- Active supplier account name/email: retained while the account is active.
- Disabled supplier account contact fields: retain for up to 90 days after disablement for operational follow-up, then anonymise/delete under the organisation's approved process.
- Submission and approval history: retain for 24 months after the effective date, subject to finance/procurement recordkeeping requirements.
- Audit records: retain for 24 months minimum or longer if the organisation's approved financial/audit schedule requires it.
- Login attempts and transient rate-limit records: the application stores a SHA-256 pseudonymous IP identifier rather than the raw IP address and purges records older than three rate-limit windows during API activity.
- AI call metadata: retain for 90 days for cost/security review, then delete under the approved retention process.
- Backups: retain according to the organisation's backup rotation and securely destroy expired backup media.

The current source implements audit append-only triggers, account disablement/session revocation, and hashed IP identifiers for rate limiting. Automated retention/anonymisation jobs and a production retention schedule approval remain future operational work; do not state that the above periods are automatically enforced.

## PDPA considerations

Before real deployment, the organisation should:

1. Provide a clear privacy notice explaining why supplier account names/emails and submission data are collected.
2. Limit account access to authorised supplier users and staff with a business need.
3. Keep the AI provider key on the server and disclose that supplier-stated reasons may be sent to the selected AI provider when procurement requests an explanation.
4. Review the provider's data processing, retention, security and cross-border transfer terms before enabling AI for real supplier data.
5. Provide a process for access/correction requests and account deactivation.
6. Define a breach response, incident escalation and backup restore procedure.
7. Avoid collecting personal information in the supplier reason field; supplier reasons should describe business cost drivers only.
8. Review retention periods with legal, finance and procurement owners.

This document is a practical checklist, not legal advice or a formal PDPA compliance certification.
