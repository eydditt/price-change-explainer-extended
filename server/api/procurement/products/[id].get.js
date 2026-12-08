import { createError } from 'h3';
import { requireUser } from '../../../utils/http.js';
import { productCosting } from '../../../utils/data.js';
import { businessDate } from '../../../utils/date.js';
export default defineEventHandler((event)=>{
  requireUser(event,['procurement','item_manager','administrator']);
  const id=getRouterParam(event,'id'),q=getQuery(event),date=String(q.asOfDate||businessDate());
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(`${date}T00:00:00Z`).toISOString().slice(0,10)!==date)throw createError({statusCode:422,statusMessage:'Invalid costing date.'});
  try{return productCosting(id,date);}catch(e){throw createError({statusCode:404,statusMessage:e.message});}
});
