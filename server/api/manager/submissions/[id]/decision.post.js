import { createError } from 'h3';
import { randomUUID } from 'node:crypto';
import { requireUser,readJsonBody,rateLimit } from '../../../../utils/http.js';
import { getDb } from '../../../../utils/db.js';
import { audit } from '../../../../utils/audit.js';
import { decideSubmission } from '../../../../../shared/domain.mjs';
import { decisionSchema } from '../../../../../shared/schemas.mjs';
import { runInTransaction } from '../../../../utils/transaction.js';
export default defineEventHandler(async(event)=>{
  const u=requireUser(event,['item_manager','administrator']);rateLimit(event,'decision',60,60*60*1000);
  const id=getRouterParam(event,'id'),body=await readJsonBody(event,8192),parsed=decisionSchema.safeParse(body);if(!parsed.success)throw createError({statusCode:422,statusMessage:'Enter a valid approval decision and note.'});const decision=parsed.data.decision,reason=parsed.data.reason.trim();
  if(decision==='rejected'&&reason.length<5)throw createError({statusCode:422,statusMessage:'A rejection reason of at least 5 characters is required.'});
  if(reason.length>1000)throw createError({statusCode:422,statusMessage:'Decision reason is too long.'});
  const db=getDb(),sub=db.prepare('SELECT * FROM submissions WHERE id=?').get(id);if(!sub)throw createError({statusCode:404,statusMessage:'Submission not found.'});
  try{decideSubmission(sub.status,decision);}catch(e){throw createError({statusCode:409,statusMessage:e.message});}
  const now=new Date().toISOString();runInTransaction(db,()=>{
    const current=db.prepare('SELECT * FROM submissions WHERE id=?').get(id);if(!current)throw createError({statusCode:404,statusMessage:'Submission not found.'});
    try{decideSubmission(current.status,decision);}catch(e){throw createError({statusCode:409,statusMessage:e.message});}
    const update=db.prepare("UPDATE submissions SET status=?,decision_reason=?,decided_at=?,decided_by=? WHERE id=? AND status='pending'").run(decision,reason||null,now,u.id,id);if(update.changes!==1)throw createError({statusCode:409,statusMessage:'This submission has already been decided.'});
    audit({action:decision==='approved'?'submission_approved':'submission_rejected',entityType:'submission',entityId:id,oldValue:{status:'pending',price:current.previous_price,currency:current.previous_currency,pricePer:current.previous_price_per},newValue:{status:decision,price:current.price,currency:current.currency,pricePer:current.price_per,effectiveDate:current.effective_date,decidedBy:u.id,decidedAt:now,supplierReason:current.reason},reason:reason||null,requestId:event.context.requestId},u);
    const supplierUsers=db.prepare("SELECT id FROM users WHERE supplier_id=? AND role='supplier' AND active=1").all(current.supplier_id);for(const supplierUser of supplierUsers)db.prepare('INSERT INTO outbox(id,recipient_user_id,event_type,payload_json,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),supplierUser.id,`submission_${decision}`,JSON.stringify({submissionId:id,decision,reason}),now);
  });
  return {ok:true,id,status:decision};
});
