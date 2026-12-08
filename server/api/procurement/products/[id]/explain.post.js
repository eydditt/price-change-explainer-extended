import { createError } from 'h3';
import { requireUser,readJsonBody,rateLimit } from '../../../../utils/http.js';
import { explainProduct } from '../../../../utils/ai.js';
import { businessDate } from '../../../../utils/date.js';
export default defineEventHandler(async(event)=>{
  const u=requireUser(event,['procurement','item_manager','administrator']);rateLimit(event,'ai-explain',10,60*60*1000);
  const body=await readJsonBody(event,4096),date=String(body.asOfDate||businessDate());
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(`${date}T00:00:00Z`).toISOString().slice(0,10)!==date)throw createError({statusCode:422,statusMessage:'Invalid costing date.'});
  return explainProduct(u,getRouterParam(event,'id'),date);
});
