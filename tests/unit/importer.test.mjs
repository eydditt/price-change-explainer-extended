import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readOldBomWorkbook } from '../../server/utils/importer.js';

const projectRoot = resolve(import.meta.dirname, '../..');
const oldBomDir = join(projectRoot, 'sample_data', 'company_files', 'Old Product Bom');

test('FY2025 merged supplier rows are not duplicated as old BOM components', async () => {
  const files = readdirSync(oldBomDir).filter(file => file.toLowerCase().endsWith('.xlsx') && !file.startsWith('~$')).sort();
  assert.equal(files.length, 3, 'the sample fixture should contain three FY2025 BOM workbooks');

  const seen = new Map();
  let lineCount = 0;
  for (const file of files) {
    const { sheet, rows } = await readOldBomWorkbook(join(oldBomDir, file));
    assert.match(sheet, /Costing FY2025/i);
    const productId = String(rows[1]?.[2] ?? '').trim().replace(/\.0$/, '').replace(/^0+(?=\d)/, '');
    assert.match(productId, /^\d+$/, `product ID must be readable in ${file}`);

    for (let index = 8; index < rows.length; index += 1) {
      const row = rows[index] || [];
      if (!row[1] || !row[0] || !/^\d+$/.test(String(row[0]).trim())) continue;
      const itemNo = String(row[0]).trim().padStart(4, '0');
      const materialId = String(row[1]).trim().replace(/\.0$/, '').replace(/^0+(?=\d)/, '');
      const key = `${productId}|${itemNo}|${materialId}`;
      assert.equal(seen.has(key), false, `duplicate BOM key ${key} in ${file}; first seen in ${seen.get(key) || 'unknown source'}`);
      seen.set(key, `${file} worksheet row ${index + 1}`);
      lineCount += 1;
    }
  }
  assert.equal(lineCount, 53, 'the three sample workbooks should yield 53 distinct FY2025 component lines');
});
