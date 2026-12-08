import { getDb } from './db.js';
import { toMicros, fromMicros, average, mul, convertToMyrMicros, percentChange } from '../../shared/decimal.mjs';
import { businessDate } from './date.js';

function fxAt(db,currency,date){if(currency==='MYR')return '1';const row=db.prepare('SELECT rate_to_myr FROM fx_rates WHERE currency=? AND valid_from<=? ORDER BY valid_from DESC LIMIT 1').get(currency,date);return row?.rate_to_myr ?? null;}
function convert(price,currency,per,date,db){const rate=fxAt(db,currency,date);if(!rate)return null;return convertToMyrMicros(toMicros(price),currency,per,currency==='MYR'?null:toMicros(rate));}
function roundMoney(n){return fromMicros(BigInt(n));}
export function productCosting(productId,asOfDate=businessDate()){
  const db=getDb();
  const product=db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(String(productId));
  if(!product)throw new Error('Product not found.');
  const lines=db.prepare(`SELECT b.*,m.description AS material_description FROM bom_lines b JOIN materials m ON m.id=b.material_id WHERE b.product_id=? ORDER BY b.item_no`).all(product.id);
  if(!lines.length)throw new Error('No current SAP BOM lines are imported for this product.');
  const oldLines=db.prepare('SELECT * FROM old_bom_lines WHERE product_id=? ORDER BY item_no').all(product.id);
  const oldByKey=new Map(oldLines.map(x=>[`${x.item_no}|${x.material_id}`,x]));const oldByMaterial=new Map();for(const x of oldLines){if(!oldByMaterial.has(x.material_id))oldByMaterial.set(x.material_id,x);}
  const detail=[];let currentTotal=0n,adjustedTotal=0n,oldTotal=0n;
  for(const line of lines){
    const currentUnit=toMicros(line.current_unit_cost_myr), qty=toMicros(line.qty), currentExt=toMicros(line.current_value_myr);
    const supplierRows=db.prepare(`SELECT sm.*,s.name AS supplier_name FROM supplier_materials sm JOIN suppliers s ON s.id=sm.supplier_id WHERE sm.material_id=? AND sm.is_active=1 ORDER BY sm.supplier_id`).all(line.material_id);
    const baselines=[];const updated=[];const applied=[];const warnings=[];
    for(const sm of supplierRows){
      const base=convert(sm.baseline_price,sm.currency,sm.price_per,asOfDate,db);
      if(base===null){warnings.push(`No ${sm.currency}/MYR rate for ${sm.supplier_name}`);continue;}
      baselines.push(base);
      const sub=db.prepare(`SELECT * FROM submissions WHERE supplier_id=? AND material_id=? AND status='approved' AND effective_date<=? ORDER BY effective_date DESC,submitted_at DESC LIMIT 1`).get(sm.supplier_id,line.material_id,asOfDate);
      if(sub){
        const next=convert(sub.price,sub.currency,sub.price_per,asOfDate,db);
        if(next===null){updated.push(base);warnings.push(`No FX rate for approved submission ${sub.id}`);}
        else {updated.push(next);applied.push({id:sub.id,supplierId:sm.supplier_id,supplierName:sm.supplier_name,effectiveDate:sub.effective_date,reason:sub.reason,price:sub.price,currency:sub.currency,pricePer:sub.price_per,convertedMyr:roundMoney(next)});}
      } else updated.push(base);
    }
    let deltaAvg=0n;
    if(supplierRows.length && baselines.length===supplierRows.length && updated.length===supplierRows.length){const oldAvg=average(baselines),newAvg=average(updated);deltaAvg=newAvg-oldAvg;}
    else if(supplierRows.length)warnings.push('Supplier baseline could not be fully re-costed; this component keeps the SAP baseline.');
    const adjustedUnit=currentUnit+deltaAvg;
    const calculatedExt=mul(adjustedUnit,qty);
    // Preserve the SAP-exported extended value when there are no approved price changes.
    const appliedDelta=deltaAvg===0n?0n:calculatedExt-mul(currentUnit,qty);
    const adjustedExt=currentExt+appliedDelta;
    const old=oldByKey.get(`${line.item_no}|${line.material_id}`)??oldByMaterial.get(line.material_id);
    const oldExt=old?toMicros(old.old_ext_cost_myr):0n;
    currentTotal+=currentExt;adjustedTotal+=adjustedExt;oldTotal+=oldExt;
    detail.push({itemNo:line.item_no,materialId:line.material_id,description:line.material_description,quantity:line.qty,uom:line.uom,currentUnitCost:roundMoney(currentUnit),adjustedUnitCost:roundMoney(adjustedUnit),currentExtended:roundMoney(currentExt),adjustedExtended:roundMoney(adjustedExt),delta:roundMoney(adjustedExt-currentExt),direction:adjustedExt>currentExt?'up':adjustedExt<currentExt?'down':'unchanged',oldUnitCost:old?.old_unit_cost_myr??null,oldExtended:old?.old_ext_cost_myr??null,oldSource:old?.source_ref??null,supplierCount:supplierRows.length,appliedSubmissions:applied,warnings});
  }
  const oldCoverage=oldLines.length;
  return {product:{id:product.id,description:product.description},asOfDate,currency:'MYR',currentCost:roundMoney(currentTotal),adjustedCost:roundMoney(adjustedTotal),oldCost:roundMoney(oldTotal),delta:roundMoney(adjustedTotal-currentTotal),deltaPercent:currentTotal===0n?null:percentChange(currentTotal,adjustedTotal),currentVsOldDelta:roundMoney(currentTotal-oldTotal),oldBomAvailable:oldCoverage>0,oldBomLineCount:oldCoverage,lines:detail,assumptions:['The SAP costed BOM export is the authoritative current baseline.','New approved supplier prices replace that supplier’s baseline quote for the effective date.','The FY2025 workbook documents a simple average of supplier prices; the same average-price change is applied as a delta to the SAP baseline so the no-submission case exactly reproduces SAP.','Foreign-currency prices use the latest imported SAP exchange rate on or before the costing date.','Effective dates are calendar dates in Asia/Kuala_Lumpur.']};
}
export function getFxRate(currency,date){return fxAt(getDb(),currency,date);}
