import { requireUser } from '../../utils/http.js';
import { getSetting } from '../../utils/settings.js';
export default defineEventHandler((event)=>{
  requireUser(event,['administrator']);const key=getSetting('AI_API_KEY');
  const environmentManagedFields=['AI_API_KEY','AI_MODEL','AI_BASE_URL','AI_INPUT_USD_PER_1M','AI_OUTPUT_USD_PER_1M','AI_DAILY_BUDGET_USD','AI_MAX_CALLS_PER_USER_PER_DAY'].filter(k=>String(process.env[k]||'').trim()!=='');
  return {environmentManagedFields,ai:{configured:!!key,keyLastFour:key?key.slice(-4):'',model:getSetting('AI_MODEL'),baseUrl:getSetting('AI_BASE_URL','https://api.openai.com/v1/chat/completions'),inputUsdPer1M:getSetting('AI_INPUT_USD_PER_1M'),outputUsdPer1M:getSetting('AI_OUTPUT_USD_PER_1M'),dailyBudgetUsd:getSetting('AI_DAILY_BUDGET_USD','0.5'),maxCallsPerUserPerDay:getSetting('AI_MAX_CALLS_PER_USER_PER_DAY','5')}};
});
