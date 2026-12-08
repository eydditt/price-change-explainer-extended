import { createHash } from 'node:crypto';
import { createError } from 'h3';
import { requireUser,readJsonBody,rateLimit } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
import { getSetting,saveSettings } from '../../utils/settings.js';
import { audit } from '../../utils/audit.js';
import { runInTransaction } from '../../utils/transaction.js';
export default defineEventHandler(async(event)=>{
  const actor=requireUser(event,['administrator']);rateLimit(event,'admin-ai-save',10,60*60*1000);const b=await readJsonBody(event,8192);
  const key=String(b.apiKey||getSetting('AI_API_KEY')||''),model=String(b.model||'').trim(),base=String(b.baseUrl||'https://api.openai.com/v1/chat/completions');
  const inputRate=String(b.inputUsdPer1M??'').trim(),outputRate=String(b.outputUsdPer1M??'').trim(),budget=String(b.dailyBudgetUsd??'0.5').trim(),calls=String(b.maxCallsPerUserPerDay??'5').trim();
  if(key.length<20||key.length>512||!model||model.length>120||!/^https:\/\//.test(base))throw createError({statusCode:422,statusMessage:'A valid AI key, model and HTTPS endpoint are required.'});
  const proposed={AI_API_KEY:key,AI_MODEL:model,AI_BASE_URL:base,AI_INPUT_USD_PER_1M:inputRate,AI_OUTPUT_USD_PER_1M:outputRate,AI_DAILY_BUDGET_USD:budget,AI_MAX_CALLS_PER_USER_PER_DAY:calls};for(const [field,value] of Object.entries(proposed)){const env=String(process.env[field]||'').trim();const numeric=['AI_INPUT_USD_PER_1M','AI_OUTPUT_USD_PER_1M','AI_DAILY_BUDGET_USD','AI_MAX_CALLS_PER_USER_PER_DAY'].includes(field);if(env&&(numeric?Number(env)!==Number(value):env!==String(value)))throw createError({statusCode:409,statusMessage:`${field} is controlled by the environment. Update .env and restart the service instead.`});}
  const decimal=/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/;if(!decimal.test(inputRate)||!decimal.test(outputRate)||!decimal.test(budget)||!/^\d{1,2}$/.test(calls)||Number(calls)<1)throw createError({statusCode:422,statusMessage:'Enter valid non-negative token prices, a daily budget and a per-user call limit.'});
  const hash=createHash('sha256').update(key).digest('hex'),test=getDb().prepare('SELECT * FROM setup_ai_tests WHERE key_hash=?').get(hash);if(!test||test.model!==model||test.base_url!==base||test.expires_at<new Date().toISOString())throw createError({statusCode:422,statusMessage:'Test this exact key, model and endpoint first. Verification expires after 10 minutes.'});
  const settingValues={AI_API_KEY:key,AI_MODEL:model,AI_BASE_URL:base,AI_INPUT_USD_PER_1M:inputRate,AI_OUTPUT_USD_PER_1M:outputRate,AI_DAILY_BUDGET_USD:budget,AI_MAX_CALLS_PER_USER_PER_DAY:calls};for(const field of Object.keys(settingValues))if(String(process.env[field]||'').trim()!=='')delete settingValues[field];saveSettings(settingValues);
  runInTransaction(getDb(),()=>{getDb().prepare('DELETE FROM setup_ai_tests WHERE key_hash=?').run(hash);audit({action:'ai_settings_updated',entityType:'system_settings',entityId:'ai',newValue:{model,baseUrl:base,inputUsdPer1M:inputRate,outputUsdPer1M:outputRate,dailyBudgetUsd:budget,maxCallsPerUserPerDay:calls,keyConfigured:true},requestId:event.context.requestId},actor);});
  return {ok:true,message:'AI settings saved. The full key is not returned to the browser.'};
});
