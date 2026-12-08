# Scenario 2 User Guide

## 1. Sign in

1. Open the application URL provided by the administrator.
2. Enter your named email address and password.
3. Select **Sign in securely**.
4. The application opens the workspace associated with your role.

There are four roles: Supplier, Item Manager, Procurement and Administrator. If access is denied, contact the administrator rather than sharing another user's account.

## 2. Supplier workspace

The Supplier workspace contains **New submission**, **Your catalogue** and **Submission history**.

### Submit a revised price

1. Under **Submit a price update**, choose a material from the assigned-material list.
2. Enter the new price as a positive decimal.
3. Choose the currency: MYR, USD, EUR or CNY.
4. Choose the price basis: 1 unit, 100 units or 1,000 units.
5. Enter the date the new price should become effective.
6. Enter a reason of 10–1,000 characters. Describe the business cost driver; do not enter passwords, personal data or confidential information.
7. Select **Submit for approval**.

The server checks that the selected material is assigned to your supplier account. A large change may be flagged for additional review. A submission is not active in procurement costing until it has been approved and its effective date has arrived.

### Track a submission

Use **Previous submissions** to review:
- submitted date;
- material and ID;
- previous and submitted price;
- effective date;
- supplier reason;
- pending, approved or rejected status;
- decision note where one exists.

If a submission is rejected, read the decision reason and contact the item manager if clarification is needed. Do not submit a duplicate for the same supplier/material/effective date.

## 3. Item Manager workspace

The **Submission review queue** displays pending submissions.

For each submission:
1. Check the material, supplier and supplier ID.
2. Compare the previous approved price with the submitted price.
3. Review the percentage change and effective date.
4. Read the supplier's original reason.
5. Review the large-change flag, if present.
6. If approving, select **Approve submission**. A decision note is optional.
7. If rejecting, enter a reason of at least five characters and select **Reject with reason**.

A submission can be decided only once. The decision, actor and timestamp are recorded in the audit trail. The supplier can see the decision in submission history. The current implementation records an internal outbox event; it does not send an external email.

## 4. Procurement workspace

The **Product cost analysis** page compares:
- **FY2025 material cost** — historical Old Product BOM cost;
- **Current SAP material cost** — imported costed-BOM baseline;
- **Approved-price scenario** — the baseline adjusted for supplier prices approved and effective on the costing date.

### Review a product

1. Choose a finished product from the **Finished product** selector.
2. Select **Refresh costing** if you need to reload the current result.
3. Review the three summary values.
4. In **Component breakdown**, compare FY2025, current SAP and approved scenario values.
5. Review each component's impact and supplier evidence.
6. Check warnings. Do not act on a component with an unresolved supplier or FX warning until it is reviewed.

A supplier price is applied only when its submission is approved and its effective date is on or before the costing date. A future-dated approved submission does not affect an earlier costing date.

### Generate an explanation

Select **Generate explanation** to request an explanation of relevant supplier evidence.

- If a configured AI provider is available and passes validation, the result is labelled **AI-assisted**.
- If AI is disabled, unavailable, over budget or returns invalid evidence, the application uses a deterministic fallback.
- The AI does not calculate prices or approve supplier submissions.
- Always compare any AI paraphrase with the original supplier-stated reason and submission ID.

A vague supplier reason is not evidence of a specific cause. Procurement remains responsible for checking the source statement.

## 5. Approved-price CSV export

The procurement page has an **Export approved prices** link. Item managers and administrators also have permission to access the export endpoint.

The export contains the latest approved price per supplier/material effective on or before the selected date. It includes submission ID, supplier ID, material ID, price, currency, price-per, UoM, effective date, reason and approval timestamp.

The export is a handoff file:
1. Download the CSV.
2. Review the supplier/material IDs and effective dates.
3. Open it in Excel if needed. If a date cell displays `########`, widen the column; this is usually a display-width issue.
4. Have an authorised SAP operator review and enter the approved values in SAP.
5. Reconcile the next SAP export with the approved submission.

**The application does not write to SAP.** Do not import an unreviewed CSV into a live SAP environment.

## 6. Date-specific acceptance testing

The procurement API accepts an `asOfDate` query parameter. Example for product `200004` on 10 December 2026:

```text
http://127.0.0.1:3000/api/procurement/products/200004?asOfDate=2026-12-10
```

Example export for the same date:

```text
http://127.0.0.1:3000/api/exports/sap?asOfDate=2026-12-10
```

Use the actual host and port of the running application. These are useful for controlled acceptance tests; the regular procurement page uses the current business date by default.

## 7. Administrator workspace

Administrators manage accounts, AI settings, import status and audit events. See [`administrator_guide.md`](administrator_guide.md).

## 8. Common issues

| Symptom | Likely cause / action |
|---|---|
| No materials appear for a supplier | The administrator has not linked the account to the correct supplier ID/material mappings |
| Submission is pending | The item manager has not approved or rejected it |
| Approved price is not applied | The selected costing date is earlier than the effective date, or the supplier/material mapping or FX rate needs review |
| A large-change badge appears | The change exceeds the configured review threshold; the item manager should inspect the source evidence |
| Export shows no row for a submission | It may not be approved, or its effective date may be later than the export date |
| HTTP 401 | Sign in again; the session may have expired |
| HTTP 403 | The account role does not permit the action, or supplier ownership does not match |
| HTTP 429 | A rate limit has been reached; wait for the limit window to clear |
| AI explanation unavailable | Continue with deterministic costing and original supplier reasons; contact the administrator only if AI is required |

Never share account passwords, session cookies or AI keys with another user.
