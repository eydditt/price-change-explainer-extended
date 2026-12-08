import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { productCosting } from '../server/utils/data.js';
import { readOldBomWorkbook } from '../server/utils/importer.js';

const file=path.resolve(process.env.APP_DB_PATH||'./data/app.sqlite');
const sourceCompany=path.resolve(process.env.SOURCE_COMPANY_DIR||'../Capstone1_student/company_files');
const oldBomDir=path.join(sourceCompany,'Old Product Bom');
const oldFiles=readdirSync(oldBomDir).filter(name=>name.toLowerCase().endsWith('.xlsx')&&!name.startsWith('~$')).sort();
const sourceOldKeys=new Map(),sourceOldProducts=new Set();
let sourceOldLineCount=0;
for(const name of oldFiles){
  const {rows}=await readOldBomWorkbook(path.join(oldBomDir,name));
  const productId=String(rows[1]?.[2]??'').trim().replace(/\.0$/,'').replace(/^0+(?=\d)/,'');
  if(!/^\d+$/.test(productId))throw new Error(`Cannot read FY2025 product ID from ${name}`);
  sourceOldProducts.add(productId);
  for(let index=8;index<rows.length;index+=1){
    const row=rows[index]||[];
    if(!row[1]||!row[0]||!/^\d+$/.test(String(row[0]).trim()))continue;
    const itemNo=String(row[0]).trim().padStart(4,'0');
    const materialId=String(row[1]).trim().replace(/\.0$/,'').replace(/^0+(?=\d)/,'');
    const key=`${productId}|${itemNo}|${materialId}`;
    if(sourceOldKeys.has(key))throw new Error(`Duplicate source FY2025 key ${key}: ${sourceOldKeys.get(key)} and ${name} worksheet row ${index+1}`);
    sourceOldKeys.set(key,`${name} worksheet row ${index+1}`);
    sourceOldLineCount+=1;
  }
}

const db=new DatabaseSync(file);
const counts={
  products:db.prepare('SELECT COUNT(*) AS n FROM products').get().n,
  materials:db.prepare('SELECT COUNT(*) AS n FROM materials').get().n,
  suppliers:db.prepare('SELECT COUNT(*) AS n FROM suppliers').get().n,
  fxRates:db.prepare('SELECT COUNT(*) AS n FROM fx_rates').get().n,
  supplierMaterialPairs:db.prepare('SELECT COUNT(*) AS n FROM supplier_materials').get().n,
  bomLines:db.prepare('SELECT COUNT(*) AS n FROM bom_lines').get().n,
  oldBomLines:db.prepare('SELECT COUNT(*) AS n FROM old_bom_lines').get().n
};
const expectedExact={products:12,fxRates:30,bomLines:214};
const expectedMinimum={materials:61,suppliers:19};
const countMismatches=[
  ...Object.entries(expectedExact).filter(([key,value])=>counts[key]!==value).map(([key,value])=>({field:key,expected:value,actual:counts[key]})),
  ...Object.entries(expectedMinimum).filter(([key,value])=>counts[key]<value).map(([key,value])=>({field:key,minimum:value,actual:counts[key]})),
  ...(counts.oldBomLines!==sourceOldLineCount?[{field:'oldBomLines',expectedSourceWorkbookRows:sourceOldLineCount,actual:counts.oldBomLines}]:[])
];
const foreignKeyErrors=db.prepare('PRAGMA foreign_key_check').all();
const duplicateCurrent=db.prepare('SELECT product_id,item_no,material_id,COUNT(*) AS n FROM bom_lines GROUP BY product_id,item_no,material_id HAVING n>1').all();
const duplicateOld=db.prepare('SELECT product_id,item_no,material_id,COUNT(*) AS n FROM old_bom_lines GROUP BY product_id,item_no,material_id HAVING n>1').all();
const latestRun=db.prepare('SELECT status,summary_json,error_text FROM import_runs ORDER BY started_at DESC LIMIT 1').get();
const errorWarnings=db.prepare("SELECT COUNT(*) AS n FROM data_import_warnings WHERE severity='error'").get().n;
const productIds=db.prepare('SELECT id FROM products ORDER BY id').all().map(row=>row.id);
const sourceProductsMissingFromDb=[...sourceOldProducts].filter(id=>!productIds.includes(id));
db.close();

const baselineChecks=[];
for(const productId of productIds){
  try{
    const result=productCosting(productId);
    baselineChecks.push({productId,currentCost:result.currentCost,withoutApprovedPrices:result.adjustedCost,reproducesSap:result.currentCost===result.adjustedCost});
  }catch(error){
    baselineChecks.push({productId,error:String(error.message)});
  }
}
const baselineFailures=baselineChecks.filter(row=>row.reproducesSap!==true);
const report={
  database:file,
  source:{oldBomWorkbookCount:oldFiles.length,oldBomProductCount:sourceOldProducts.size,oldBomComponentRows:sourceOldLineCount,sourceProductsMissingFromDb},
  counts,expectedExactCounts:expectedExact,expectedMinimumCounts:expectedMinimum,countMismatches,
  latestImport:latestRun?{status:latestRun.status,error:latestRun.error_text}:null,
  foreignKeyErrors:foreignKeyErrors.length,duplicateCurrentBomKeys:duplicateCurrent.length,
  duplicateOldBomKeys:duplicateOld.length,errorWarnings,baselineChecks,baselineFailures:baselineFailures.length
};
console.log(JSON.stringify(report,null,2));
if(oldFiles.length!==12||sourceOldProducts.size!==12||sourceProductsMissingFromDb.length||countMismatches.length||!latestRun||!['completed','completed_with_warnings'].includes(latestRun.status)||foreignKeyErrors.length||duplicateCurrent.length||duplicateOld.length||errorWarnings||baselineFailures.length)process.exitCode=1;
else console.log('FULL LECTURER DATASET VERIFICATION PASSED — 12 products, at least 61 materials and 19 suppliers, 30 FX rates, 214 current BOM lines, every FY2025 workbook row imported, all SAP baselines reproduced.');
