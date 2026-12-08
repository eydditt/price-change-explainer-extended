import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
import { businessDate } from '../../utils/date.js';
export default defineEventHandler((event)=>{
  const u=requireUser(event,['supplier']),db=getDb(),date=businessDate();
  return {items:db.prepare(`WITH latest AS (SELECT s.*,ROW_NUMBER() OVER(PARTITION BY supplier_id,material_id ORDER BY effective_date DESC,decided_at DESC) rn FROM submissions s WHERE status='approved' AND effective_date<=?) SELECT m.id,m.description,m.uom,COALESCE(l.price,sm.baseline_price) AS price,COALESCE(l.currency,sm.currency) AS currency,COALESCE(l.price_per,sm.price_per) AS pricePer,COALESCE(l.effective_date,sm.valid_from) AS currentEffectiveDate,l.reason AS currentReason FROM supplier_materials sm JOIN materials m ON m.id=sm.material_id LEFT JOIN latest l ON l.supplier_id=sm.supplier_id AND l.material_id=sm.material_id AND l.rn=1 WHERE sm.supplier_id=? AND sm.is_active=1 ORDER BY m.description`).all(date,u.supplier_id)};
});
