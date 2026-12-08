# Suggested three-minute Scenario 2 demonstration

**Recording status:** not yet recorded.
**Target duration:** 2:45–3:00.
**Important:** use the actual running application. Clearly identify the MYR 1.50 MESH FILTER record as simulated acceptance-test data, not a real commercial price change.

| Time | Screen/action | Suggested narration |
|---|---|---|
| 0:00–0:15 | Login page | “This is Capstone 1, Scenario 2 for Randicor Epic. It introduces a supplier price submission and approval workflow. It is separate from Scenario 1.” |
| 0:15–0:45 | Supplier workspace | Show assigned materials. Submit or open the test submission for material `100019` (MESH FILTER): MYR 1.50 per EA, effective 10 December 2026. State that this is simulated acceptance-test data. |
| 0:45–1:10 | Item Manager queue/history | Show the supplier, previous/new price, effective date, stated reason and approval. Explain that rejection requires a reason and decisions are audited. |
| 1:10–2:10 | Procurement workspace | Select product `200004` (AIR FRYER 4L). Show the SAP baseline and approved scenario. Explain the date logic: 8 Dec baseline MYR 56.139000; 9 Dec earlier approved MYR 1.47 submission produces MYR 56.162333; 10 Dec MYR 1.50 submission produces MYR 56.172333. |
| 2:10–2:40 | Component breakdown and export | Highlight MESH FILTER and its supplier evidence. Download the approved-price CSV and show the matching submission ID, MYR 1.50 and 10 Dec 2026 effective date. |
| 2:40–3:00 | Closing screen | “The application exports approved prices for a human SAP operator. It does not write directly to SAP. AI explanations are optional; the cost arithmetic remains deterministic.” |

## Recording checklist

- Use a clean browser window and hide unrelated desktop notifications.
- Do not show real credentials, API keys, personal emails or private source files.
- Do not present simulated acceptance-test reasons as real supplier evidence.
- Keep the export row readable; widen the Effective Date column if Excel shows `########`.
- Verify audio, video and public playback after upload.
- Embed the public video link in `README.md` only after the upload works.
