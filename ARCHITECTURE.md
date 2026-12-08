# Architecture and data flow

## Overview

The application is a single Nuxt 4 project. Nuxt pages render the supplier, item-manager, procurement and administrator workspaces. Nuxt server API routes enforce authentication, role permissions, validation and costing. SQLite stores the application's own records; it is not the legacy SAP database.

## Data flow

1. The legacy SAP-style system exports BOM, costed BOM, supplier, material, exchange-rate and price-condition files. The company provides FY2025 Old Product BOM workbooks.
2. `scripts/import-data.mjs` reads those exported files and workbooks read-only. It creates/updates the application's own SQLite master data, supplier/material mappings, FX rates, current BOM and old BOM.
3. Suppliers sign in and submit a new price, currency, price-per quantity, effective date and mandatory reason. The server validates that the material is assigned to that supplier.
4. The item manager approves/rejects. The decision and old/new price are appended to the audit table. Rejections require a reason.
5. Procurement costing uses the SAP costed BOM as the current baseline and applies approved supplier price deltas from their effective dates.
6. The application exports the latest approved supplier/material prices as CSV. A human reviews the file and enters the prices into SAP. There is no application-to-SAP write path.
7. Optional AI explanations are called from the Nuxt server only. Only the product, changed component, supplier name, effective date, submission ID and stated reason are sent. The API key is stored server-side in the user's settings file or environment.

## Boundaries

- **Legacy SAP:** external source; exports only; no direct database access; no writes.
- **Nuxt application:** new workflow and UI; server-side validation and role enforcement.
- **SQLite:** application-owned persistent database, schema migrations and append-only audit table.
- **AI provider:** optional server-to-server call; deterministic fallback remains available.
- **SAP update:** human-controlled import of the approved-price CSV; not automated.

## Architecture diagram

See [`docs/architecture.png`](docs/architecture.png) and the editable [`docs/architecture.dot`](docs/architecture.dot).
