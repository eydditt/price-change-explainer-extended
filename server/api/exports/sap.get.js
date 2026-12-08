import { createError } from 'h3';
import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
import { businessDate } from '../../utils/date.js';
import { csvCell } from '../../../shared/csv.mjs';
export default defineEventHandler((event)=>{
  requireUser(event,['item_manager','procurement','administrator']);
  const date=String(getQuery(event).asOfDate||businessDate());
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(`${date}T00:00:00Z`).toISOString().slice(0,10)!==date)throw createError({statusCode:422,statusMessage:'Invalid export date.'});
  const rows=getDb().prepare(`SELECT id,supplier_id,material_id,price,currency,price_per,uom,effective_date,reason,decided_at FROM (SELECT s.*,ROW_NUMBER() OVER(PARTITION BY supplier_id,material_id ORDER BY effective_date DESC,decided_at DESC) AS rn FROM submissions s WHERE status='approved' AND effective_date<=?) WHERE rn=1 ORDER BY material_id,supplier_id`).all(date);
  const csv=['Submission ID,Supplier ID,Material ID,Price,Currency,Price Per,UoM,Effective Date,Reason,Approved At',...rows.map(r=>[r.id,r.supplier_id,r.material_id,r.price,r.currency,r.price_per,r.uom,r.effective_date,r.reason,r.decided_at].map((value,index)=>csvCell(value,{untrusted:index===8})).join(','))].join('\r\n');
  setResponseHeader(event,'content-type','text/csv; charset=utf-8');setResponseHeader(event,'content-disposition',`attachment; filename="approved_prices_${date}.csv"`);return csv;
});
