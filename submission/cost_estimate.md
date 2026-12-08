# AI Cost Estimate — Scenario 2

## Cost model

All price arithmetic is performed by application code. AI is optional and is used only to summarise relevant approved supplier reasons for a selected product. If AI is disabled, unavailable, slow, over budget or returns invalid citations, the application uses a deterministic summary and displays the original supplier reasons.

For each successful AI call:

\[
\text{Estimated call cost} =
\frac{T_{in} \times P_{in} + T_{out} \times P_{out}}{1,000,000}
\]

where:
- \(T_{in}\) = provider-reported input tokens;
- \(T_{out}\) = provider-reported output tokens;
- \(P_{in}\) = configured provider input price per 1M tokens in USD;
- \(P_{out}\) = configured provider output price per 1M tokens in USD.

The application estimates token use before a call and reconciles against provider-reported usage after a successful response. Provider rates are operator-supplied because model pricing changes.

## Controls implemented

- Default daily budget: USD 0.50.
- Default per-user limit: 5 successful calls per day.
- Default request timeout: 15 seconds; one retry is allowed.
- The API key stays server-side.
- Supplier email, account password and API key are not sent to the model.
- AI output must cite known approved submission IDs and components; invalid output falls back to deterministic explanation.

## Actual cost evidence

**No live provider benchmark, token-usage record or provider bill has been supplied for this submission. Do not claim an actual AI cost or model comparison.**

Complete this table only after an explicitly approved live evaluation:

| Field | Actual value |
|---|---|
| Provider | Not measured |
| Model/version | Not measured |
| Published input price per 1M tokens | Not measured |
| Published output price per 1M tokens | Not measured |
| Official pricing URL | Not recorded |
| Date checked | Not recorded |
| Test calls | Not recorded |
| Input/output tokens | Not recorded |
| Actual cost | Not recorded |

The automated `npm test` suite does not call a live AI provider.
