# Scenario 2 importer correction: merged FY2025 BOM cells

## Root cause

The FY2025 `Costing FY2025` worksheets merge component columns vertically across supplier quote rows. ExcelJS exposes the merged master cell's value through merged continuation cells. The previous importer copied `row.values` without checking whether a cell was a merged continuation. It therefore interpreted supplier quote rows as repeated component rows and attempted to insert duplicate `(product_id, item_no, material_id)` keys into `old_bom_lines`.

## Correction

The importer now checks `cell.isMerged` and `cell.master`. If the current cell is not the master cell, that column value is normalised to `null` for that worksheet row. This preserves the original worksheet row numbers and only treats the actual BOM component row as a component record.

The importer also checks old-BOM keys before writing to SQLite. If a duplicate remains, it raises an actionable error with both source references. The unique database constraint remains intact.

## Regression coverage

`tests/unit/importer.test.mjs` reads all three bundled FY2025 sample workbooks through the actual ExcelJS importer and asserts that they yield 53 distinct component keys. The test is included in stage 1 of `npm test`.

## Source-data cross-check

Independent inspection of the three bundled workbooks confirms 53 actual component rows. Simulating ExcelJS-style merged-value propagation would make the previous parser see 136 candidate rows and 44 duplicated keys. This supports the merged-cell diagnosis. The original workbooks are not changed.

## Verification boundary

Static JavaScript syntax checks passed when this patch was prepared. The complete npm test suite, import and HTTP workflow still need to be run on the user's Windows environment after applying the patch.
