import { createError } from 'h3';
import { randomUUID } from 'node:crypto';
import { requireUser,readJsonBody,rateLimit } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
import { audit } from '../../utils/audit.js';
import { runInTransaction } from '../../utils/transaction.js';
import { businessDate } from '../../utils/date.js';
import { validateSubmission,percentChange,toMicros,convertSupplierPrice } from '../../../shared/domain.mjs';
export default defineEventHandler(async(event)=>{
  const u=requireUser(event,['supplier']);rateLimit(event,'supplier-submit',12,60*60*1000);
  const body=await readJsonBody(event,12000),v=validateSubmission(body);if(!v.valid)throw createError({statusCode:422,statusMessage:v.errors.join(' ')});
  const db=getDb(),materialId=String(body.materialId||'').replace(/^0+(?=\d)/,''),map=db.prepare('SELECT * FROM supplier_materials WHERE supplier_id=? AND material_id=?').get(u.supplier_id,materialId);
  if(!map||!map.is_active)throw createError({statusCode:403,statusMessage:'This material is not currently assigned to your supplier account.'});
  const today=businessDate();if(v.normalized.effectiveDate<today)throw createError({statusCode:422,statusMessage:'Effective date cannot be in the past.'});
  const currency=v.normalized.currency,effectiveDate=v.normalized.effectiveDate;
  const previous=db.prepare("SELECT price,currency,price_per,effective_date FROM submissions WHERE supplier_id=? AND material_id=? AND status='approved' AND effective_date<=? ORDER BY effective_date DESC,decided_at DESC LIMIT 1").get(u.supplier_id,materialId,effectiveDate);
  const previousPrice=previous?.price??map.baseline_price,previousCurrency=previous?.currency??map.currency,previousPer=previous?.price_per??map.price_per;
  const fx=(ccy)=>ccy==='MYR'?'1':db.prepare('SELECT rate_to_myr FROM fx_rates WHERE currency=? AND valid_from<=? ORDER BY valid_from DESC LIMIT 1').get(ccy,effectiveDate)?.rate_to_myr;
  const rate=fx(currency),baseRate=fx(previousCurrency);if(!rate||!baseRate)throw createError({statusCode:422,statusMessage:`No exchange-rate data is available for ${currency} or ${previousCurrency} on or before ${effectiveDate}.`});
  const previousMyr=convertSupplierPrice(previousPrice,previousCurrency,previousPer,baseRate),submittedMyr=convertSupplierPrice(v.normalized.price,currency,v.normalized.pricePer,rate),change=percentChange(previousMyr,submittedMyr);
  const threshold=Number(process.env.APP_LARGE_CHANGE_PERCENT||30),flagged=change===null||Math.abs(change)>threshold?1:0,changePercent=change===null?null:change.toFixed(2);
  const id=randomUUID(),now=new Date().toISOString();
  try{runInTransaction(db,()=>{
    db.prepare(`INSERT INTO submissions(id,supplier_id,material_id,price,currency,price_per,uom,previous_price,previous_currency,previous_price_per,change_percent,effective_date,reason,status,flagged,submitted_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?)`).run(id,u.supplier_id,materialId,v.normalized.price,currency,v.normalized.pricePer,map.uom,String(previousPrice),previousCurrency,previousPer,changePercent,effectiveDate,v.normalized.reason,flagged,now);
    audit({action:'submission_created',entityType:'submission',entityId:id,oldValue:{price:String(previousPrice),currency:previousCurrency,pricePer:previousPer},newValue:{supplierId:u.supplier_id,materialId,price:v.normalized.price,currency,effectiveDate,status:'pending',flagged,changePercent},reason:v.normalized.reason,requestId:event.context.requestId},u);
    const managers=db.prepare("SELECT id FROM users WHERE role IN ('item_manager','administrator') AND active=1").all();for(const m of managers)db.prepare('INSERT INTO outbox(id,recipient_user_id,event_type,payload_json,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),m.id,'submission_pending',JSON.stringify({submissionId:id,materialId}),now);
  });}catch(e){if(String(e.message).includes('UNIQUE'))throw createError({statusCode:409,statusMessage:'A submission already exists for this item and effective date.'});throw e;}
  return {ok:true,id,status:'pending',flagged:!!flagged,message:flagged?'Submission received and flagged for additional review.':'Submission received and sent for review.'};
});
