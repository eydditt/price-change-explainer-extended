import ExcelJS from 'exceljs';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { getDb } from './db.js';

function parseDecimal(value) {
  if (value === null || value === undefined || value === '') return null;
  const text = String(value).trim().replaceAll(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  if (fraction.length > 8) return null;
  const normalWhole = whole.replace(/^(-?)0+(?=\d)/, '$1');
  const normalFraction = fraction.replace(/0+$/, '');
  return normalFraction ? `${normalWhole}.${normalFraction}` : normalWhole;
}

function isPositiveDecimal(value) {
  return typeof value === 'string' && !value.startsWith('-') && /[1-9]/.test(value);
}

function normaliseId(value) {
  return String(value ?? '').trim().replace(/\.0$/, '').replace(/^0+(?=\d)/, '');
}

function splitDelimited(line, delimiter) {
  const values = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      values.push(value.trim());
      value = '';
    } else {
      value += char;
    }
  }
  values.push(value.trim());
  return values;
}

function readSemicolonTable(file) {
  const lines = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const headerIndex = lines.findIndex(line => /^(Vendor|Material|Product);/.test(line.trim()));
  if (headerIndex < 0) throw new Error(`Semicolon table header not found in ${file}`);
  const headers = splitDelimited(lines[headerIndex], ';');
  return lines.slice(headerIndex + 2).map((line, offset) => ({ line, lineNumber: headerIndex + 3 + offset }))
    .filter(entry => entry.line.trim())
    .map(({ line, lineNumber }) => ({
      ...Object.fromEntries(splitDelimited(line, ';').map((value, index) => [headers[index], value])),
      __sourceLine: lineNumber
    }));
}

function readTabTable(file, headerStart) {
  const lines = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const headerIndex = lines.findIndex(line => line.trim().startsWith(headerStart));
  if (headerIndex < 0) throw new Error(`Table header ${headerStart} not found in ${file}`);
  const headers = lines[headerIndex].split('\t').map(value => value.trim());
  return lines.slice(headerIndex + 1)
    .filter(line => line.trim() && !/^[-\s]+$/.test(line))
    .map(line => Object.fromEntries(line.split('\t').map((value, index) => [headers[index], value?.trim() ?? ''])))
    .filter(row => Object.values(row).some(Boolean));
}

function toIsoDate(value) {
  const text = String(value ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = text.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
}

function getRunDate(lines) {
  const line = lines.find(value => /Run date:/i.test(value));
  const match = line?.match(/Run date:\s*([\d.]+)/i);
  if (!match) return '2026-12-01';
  const [day, month, year] = match[1].split('.');
  return `${year}-${month}-${day}`;
}

export async function readOldBomWorkbook(file) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(file);
  const sheet = workbook.worksheets.find(item => /Costing FY2025/i.test(item.name)) || workbook.worksheets[0];
  if (!sheet) throw new Error(`No worksheet found in ${basename(file)}`);
  const rows = [];
  // Preserve worksheet row numbers, including blank rows, because source references use Excel coordinates.
  // ExcelJS exposes the master value through every cell in a merged range. Supplier quote rows often
  // merge the BOM item/material/description and cost columns vertically, so blindly reading row.values
  // repeats the same BOM component for every supplier row and violates the old_bom_lines unique key.
  // Keep only the value physically owned by the current row; merged continuation cells become null.
  sheet.eachRow({ includeEmpty: true }, row => {
    const values = row.values.slice(1);
    for (let column = 1; column <= sheet.columnCount; column += 1) {
      const cell = row.getCell(column);
      if (cell.isMerged && cell.master && cell.master.address !== cell.address) {
        values[column - 1] = null;
      }
    }
    rows[row.number - 1] = values;
  });
  return { sheet: sheet.name, rows };
}

export async function importData({ exportsDir, companyDir }) {
  const exportsRoot = resolve(exportsDir);
  const companyRoot = resolve(companyDir);
  const oldBomRoot = join(companyRoot, 'Old Product Bom');

  for (const [label, directory] of [['SAP export', exportsRoot], ['company workbook', companyRoot], ['Old Product Bom', oldBomRoot]]) {
    try {
      if (!readdirSync(directory).length) throw new Error('empty');
    } catch {
      throw new Error(`${label} folder is missing or empty: ${directory}`);
    }
  }

  const requiredFiles = [
    'SAP_EXPORT_BOM.csv', 'SAP_EXPORT_COSTED_BOM.csv', 'SAP_EXPORT_PRICE_CONDITIONS.csv',
    'SE16_LFA1.txt', 'SE16_MARA.txt', 'SE16_TCURR.txt'
  ];
  for (const file of requiredFiles) {
    try { readFileSync(join(exportsRoot, file)); }
    catch { throw new Error(`Required source file is missing: ${file}`); }
  }

  const startedAt = new Date().toISOString();
  const runId = randomUUID();
  const db = getDb();
  db.prepare('INSERT INTO import_runs(id,started_at,status,source_summary_json) VALUES(?,?,?,?)')
    .run(runId, startedAt, 'running', JSON.stringify({ exportsDir: basename(exportsRoot), companyDir: basename(companyRoot) }));

  try {
    const materialsFromSap = readTabTable(join(exportsRoot, 'SE16_MARA.txt'), 'MATNR');
    const vendorsFromSap = readTabTable(join(exportsRoot, 'SE16_LFA1.txt'), 'LIFNR');
    const exchangeRows = readTabTable(join(exportsRoot, 'SE16_TCURR.txt'), 'KURST');
    const fxRates = exchangeRows
      .filter(row => row.TCURR === 'MYR' && row.KURST === 'M')
      .map(row => ({
        currency: row.FCURR,
        date: String(99999999 - Number(row.GDATU)),
        rate: parseDecimal(row.UKURS)
      }))
      .filter(row => row.currency && /^\d{8}$/.test(row.date) && row.rate);

    const priceFile = join(exportsRoot, 'SAP_EXPORT_PRICE_CONDITIONS.csv');
    const priceLines = readFileSync(priceFile, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
    const asOfDate = getRunDate(priceLines);
    const conditions = readSemicolonTable(priceFile);
    const bom = readSemicolonTable(join(exportsRoot, 'SAP_EXPORT_BOM.csv'));
    const costedBom = readSemicolonTable(join(exportsRoot, 'SAP_EXPORT_COSTED_BOM.csv'));

    const costByKey = new Map(costedBom.filter(row => /^\d+$/.test(String(row.Product || '').trim()) && /^\d+$/.test(String(row.Item || '').trim()) && /^\d+$/.test(normaliseId(row.Component))).map(row => [
      `${normaliseId(row.Product)}|${String(row.Item).padStart(4, '0')}|${normaliseId(row.Component)}`,
      row
    ]));

    const suppliers = vendorsFromSap.map(row => ({
      id: normaliseId(row.LIFNR), name: row.NAME1, country: row.LAND1, city: row.ORT01,
      currency: row.WAERS, sapKnown: 1, sourceRef: 'SE16_LFA1.txt'
    })).filter(row => row.id && row.name);
    const knownSupplierIds = new Set(suppliers.map(row => row.id));

    const materials = materialsFromSap.map(row => ({
      id: normaliseId(row.MATNR), description: row.MAKTX || row.MATNR,
      uom: row.MEINS || 'EA', group: row.MATKL || '', sapKnown: 1, sourceRef: 'SE16_MARA.txt'
    })).filter(row => row.id);
    const knownMaterialIds = new Set(materials.map(row => row.id));

    const productsById = new Map();
    for (const row of bom) {
      const id = normaliseId(row.Product);
      if (/^\d+$/.test(id) && /^\d+$/.test(String(row.Item || '').trim()) && /^\d+$/.test(normaliseId(row.Component)) && !productsById.has(id)) {
        productsById.set(id, { id, description: row['Product description'] || id, plant: '1000', sourceRef: `SAP_EXPORT_BOM.csv#L${row.__sourceLine}` });
      }
    }

    const conditionRows = conditions.map(row => ({
      supplierId: normaliseId(row.Vendor), supplierName: row['Vendor name'] || '',
      materialId: normaliseId(row.Material), materialDescription: row['Material description'] || '',
      price: parseDecimal(row['Net price']), currency: row.Crcy,
      pricePer: Number(row.Per), uom: row.UoM,
      validFrom: toIsoDate(row['Valid from']), validTo: toIsoDate(row['Valid to']),
      sourceRef: `SAP_EXPORT_PRICE_CONDITIONS.csv#L${row.__sourceLine}`
    })).filter(row => /^\d+$/.test(row.supplierId) && /^\d+$/.test(row.materialId) && isPositiveDecimal(row.price) && row.validFrom && row.validTo && Number.isInteger(row.pricePer) && [1, 100, 1000].includes(row.pricePer));

    for (const row of conditionRows) {
      if (!knownSupplierIds.has(row.supplierId) && !suppliers.some(item => item.id === row.supplierId)) {
        suppliers.push({ id: row.supplierId, name: `[UNMATCHED SAP SUPPLIER] ${row.supplierName || row.supplierId}`, country: '', city: '', currency: row.currency, sapKnown: 0, sourceRef: row.sourceRef });
      }
      if (!knownMaterialIds.has(row.materialId) && !materials.some(item => item.id === row.materialId)) {
        materials.push({ id: row.materialId, description: `[UNMATCHED SAP MATERIAL] ${row.materialDescription || row.materialId}`, uom: row.uom || 'EA', group: 'UNMATCHED', sapKnown: 0, sourceRef: row.sourceRef });
      }
    }

    const bySupplierMaterial = new Map();
    for (const row of conditionRows) {
      const key = `${row.supplierId}|${row.materialId}`;
      if (!bySupplierMaterial.has(key)) bySupplierMaterial.set(key, []);
      bySupplierMaterial.get(key).push(row);
    }

    const supplierMaterials = [];
    for (const [key, rows] of bySupplierMaterial) {
      const validNow = rows.filter(row => row.validFrom <= asOfDate && row.validTo >= asOfDate)
        .sort((a, b) => b.validFrom.localeCompare(a.validFrom));
      const prior = rows.filter(row => row.validFrom <= asOfDate)
        .sort((a, b) => b.validFrom.localeCompare(a.validFrom));
      const selected = validNow[0] || prior[0] || [...rows].sort((a, b) => a.validFrom.localeCompare(b.validFrom))[0];
      const [supplierId, materialId] = key.split('|');
      supplierMaterials.push({ ...selected, supplierId, materialId, isActive: validNow.length > 0 && knownSupplierIds.has(supplierId) && knownMaterialIds.has(materialId) ? 1 : 0 });
    }

    const bomRows = bom.map(row => {
      const productId = normaliseId(row.Product);
      const itemNo = String(row.Item || '').padStart(4, '0');
      const materialId = normaliseId(row.Component);
      const cost = costByKey.get(`${productId}|${itemNo}|${materialId}`);
      return {
        productId, itemNo, materialId, materialDescription: row['Component description'] || materialId, quantity: parseDecimal(row.Qty), uom: row.UoM || '',
        unitCost: parseDecimal(cost?.['Unit cost']), extendedCost: parseDecimal(cost?.Value),
        validFrom: toIsoDate(row['Valid from']),
        sourceRef: `SAP_EXPORT_BOM.csv#L${row.__sourceLine}${cost ? `; SAP_EXPORT_COSTED_BOM.csv#L${cost.__sourceLine}` : ''}`
      };
    }).filter(row => /^\d+$/.test(row.productId) && /^\d+$/.test(row.itemNo) && /^\d+$/.test(row.materialId) && row.quantity);

    const oldFiles = readdirSync(oldBomRoot).filter(file => file.toLowerCase().endsWith('.xlsx') && !file.startsWith('~$')).sort();
    if (!oldFiles.length) throw new Error('No FY2025 Old Product Bom .xlsx workbooks were found.');
    const oldRows = [];
    for (const file of oldFiles) {
      const { sheet, rows } = await readOldBomWorkbook(join(oldBomRoot, file));
      const productId = normaliseId(rows[1]?.[2]);
      if (!productId) continue;
      if (!productsById.has(productId)) productsById.set(productId, { id: productId, description: `[OLD BOM ONLY] ${productId}`, plant: '1000', sourceRef: file });
      for (let index = 8; index < rows.length; index += 1) {
        const row = rows[index] || [];
        if (!row[1] || !row[0] || !/^\d+$/.test(String(row[0]).trim())) continue;
        oldRows.push({
          productId, itemNo: String(row[0]).padStart(4, '0'), materialId: normaliseId(row[1]),
          description: String(row[2] || ''), quantity: parseDecimal(row[3]), uom: String(row[4] || ''),
          unitCost: parseDecimal(row[11]), extendedCost: parseDecimal(row[12]),
          sourceRef: `${file}#${sheet}!A${index + 1}:N${index + 1}`
        });
      }
    }

    const missingCurrentCosts = bomRows.filter(row => row.unitCost === null || row.extendedCost === null);
    if (missingCurrentCosts.length) {
      const examples = missingCurrentCosts.slice(0, 5).map(row => `${row.productId}/${row.itemNo}/${row.materialId}`).join(', ');
      throw new Error(`${missingCurrentCosts.length} current SAP BOM line(s) have no matching unit/value in SAP_EXPORT_COSTED_BOM.csv. Examples: ${examples}. Correct the export before importing.`);
    }
    const missingOldCosts = oldRows.filter(row => row.unitCost === null || row.extendedCost === null);
    if (missingOldCosts.length) {
      throw new Error(`${missingOldCosts.length} FY2025 Old Product Bom line(s) have no unit or extended cost. Correct the workbook before importing.`);
    }

    // Fail with source-level detail before SQLite reports an opaque UNIQUE constraint error.
    const oldBomKeys = new Map();
    for (const row of oldRows) {
      const key = `${row.productId}|${row.itemNo}|${row.materialId}`;
      const firstSource = oldBomKeys.get(key);
      if (firstSource) {
        throw new Error(`Duplicate FY2025 Old Product BOM key ${key}. First source: ${firstSource}; duplicate source: ${row.sourceRef}. Check merged worksheet rows and source item numbers; no source workbook was modified.`);
      }
      oldBomKeys.set(key, row.sourceRef);
    }

    const knownMaterialSet = new Set(materials.map(row => row.id));
    for (const row of [...bomRows, ...oldRows]) {
      if (row.materialId && !knownMaterialSet.has(row.materialId)) {
        materials.push({ id: row.materialId, description: `[UNMATCHED BOM MATERIAL] ${row.materialDescription || row.description || row.materialId}`, uom: row.uom || 'EA', group: 'UNMATCHED', sapKnown: 0, sourceRef: row.sourceRef });
        knownMaterialSet.add(row.materialId);
      }
    }

    const warnings = [];
    for (const row of supplierMaterials) {
      if (!knownSupplierIds.has(row.supplierId)) warnings.push({ code: 'SUPPLIER_NOT_IN_SAP', severity: 'warning', message: `Supplier ${row.supplierId} from price conditions is not in the vendor master; mapping is inactive pending review.`, sourceRef: row.sourceRef });
      if (!knownMaterialIds.has(row.materialId)) warnings.push({ code: 'MATERIAL_NOT_IN_SAP', severity: 'warning', message: `Material ${row.materialId} from price conditions is not in the material master; mapping is inactive pending review.`, sourceRef: row.sourceRef });
    }
    for (const row of bomRows) {
      if (!knownMaterialIds.has(row.materialId)) warnings.push({ code: 'MATERIAL_NOT_IN_MASTER', severity: 'warning', message: `BOM material ${row.materialId} is not in the material master; a placeholder was retained.`, sourceRef: row.sourceRef });
    }
    for (const row of oldRows) {
      if (!knownMaterialIds.has(row.materialId)) warnings.push({ code: 'OLD_BOM_MATERIAL_NOT_IN_MASTER', severity: 'warning', message: `FY2025 BOM material ${row.materialId} is not in the current material master; a placeholder was retained.`, sourceRef: row.sourceRef });
    }
    for (const id of productsById.keys()) {
      if (!bomRows.some(row => row.productId === id)) warnings.push({ code: 'PRODUCT_WITHOUT_CURRENT_BOM', severity: 'error', message: `Product ${id} has an old BOM but no current SAP BOM.`, sourceRef: id });
    }

    const summary = {
      products: productsById.size, materials: materials.length, suppliers: suppliers.length,
      fxRates: fxRates.length, supplierMaterials: supplierMaterials.length,
      bomLines: bomRows.length, oldBomLines: oldRows.length, warnings: warnings.length, asOfDate
    };

    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec('DELETE FROM supplier_materials; DELETE FROM bom_lines; DELETE FROM old_bom_lines; DELETE FROM fx_rates;');

      const putSupplier = db.prepare(`INSERT INTO suppliers(id,name,country,city,currency,active,sap_known,source_ref,created_at)
        VALUES(?,?,?,?,?,1,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,country=excluded.country,city=excluded.city,currency=excluded.currency,sap_known=excluded.sap_known,source_ref=excluded.source_ref`);
      for (const row of suppliers) putSupplier.run(row.id, row.name, row.country, row.city, row.currency, row.sapKnown, row.sourceRef || 'SE16_LFA1.txt', startedAt);

      const putMaterial = db.prepare(`INSERT INTO materials(id,description,uom,material_group,active,sap_known,source_ref,created_at)
        VALUES(?,?,?,?,1,?,?,?) ON CONFLICT(id) DO UPDATE SET description=excluded.description,uom=excluded.uom,material_group=excluded.material_group,sap_known=excluded.sap_known,source_ref=excluded.source_ref`);
      for (const row of materials) putMaterial.run(row.id, row.description, row.uom, row.group || '', row.sapKnown ?? 0, row.sourceRef || 'SE16_MARA.txt', startedAt);

      const putProduct = db.prepare(`INSERT INTO products(id,description,plant,active,source_ref,created_at)
        VALUES(?,?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET description=excluded.description,plant=excluded.plant,source_ref=excluded.source_ref`);
      for (const row of productsById.values()) putProduct.run(row.id, row.description, row.plant || '1000', row.sourceRef, startedAt);

      const putFx = db.prepare('INSERT OR REPLACE INTO fx_rates(currency,valid_from,rate_to_myr,source_ref) VALUES(?,?,?,?)');
      for (const row of fxRates) putFx.run(row.currency, `${row.date.slice(0, 4)}-${row.date.slice(4, 6)}-${row.date.slice(6, 8)}`, row.rate, 'SE16_TCURR.txt');

      const putMap = db.prepare(`INSERT INTO supplier_materials(supplier_id,material_id,baseline_price,currency,price_per,uom,valid_from,valid_to,is_active,source_ref)
        VALUES(?,?,?,?,?,?,?,?,?,?)`);
      for (const row of supplierMaterials) putMap.run(row.supplierId, row.materialId, row.price, row.currency, row.pricePer, row.uom, row.validFrom, row.validTo, row.isActive, row.sourceRef || 'SAP_EXPORT_PRICE_CONDITIONS.csv');

      const putBom = db.prepare(`INSERT INTO bom_lines(product_id,item_no,material_id,qty,uom,current_unit_cost_myr,current_value_myr,valid_from,source_ref)
        VALUES(?,?,?,?,?,?,?,?,?)`);
      for (const row of bomRows) {
        putBom.run(row.productId, row.itemNo, row.materialId, row.quantity, row.uom, row.unitCost, row.extendedCost, row.validFrom || asOfDate, row.sourceRef);
      }

      const putOld = db.prepare(`INSERT INTO old_bom_lines(product_id,item_no,material_id,description,qty,uom,old_unit_cost_myr,old_ext_cost_myr,source_ref)
        VALUES(?,?,?,?,?,?,?,?,?)`);
      for (const row of oldRows) {
        putOld.run(row.productId, row.itemNo, row.materialId, row.description, row.quantity, row.uom, row.unitCost, row.extendedCost, row.sourceRef);
      }

      const putWarning = db.prepare('INSERT INTO data_import_warnings(import_run_id,code,severity,message,source_ref,created_at) VALUES(?,?,?,?,?,?)');
      for (const warning of warnings) putWarning.run(runId, warning.code, warning.severity, warning.message, warning.sourceRef, startedAt);

      db.prepare('UPDATE import_runs SET status=?,finished_at=?,summary_json=?,error_text=NULL WHERE id=?')
        .run(warnings.some(row => row.severity === 'error') ? 'completed_with_errors' : warnings.length ? 'completed_with_warnings' : 'completed', new Date().toISOString(), JSON.stringify(summary), runId);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return { runId, summary, warnings };
  } catch (error) {
    db.prepare('UPDATE import_runs SET status=?,finished_at=?,summary_json=?,error_text=? WHERE id=?')
      .run('failed', new Date().toISOString(), JSON.stringify({ error: String(error.message) }), String(error.message), runId);
    throw error;
  }
}
