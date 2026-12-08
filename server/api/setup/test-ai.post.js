import { createHash } from 'node:crypto';
import { createError } from 'h3';
import { getDb } from '../../utils/db.js';
import { readJsonBody,rateLimit,assertLocalSetup } from '../../utils/http.js';
import { getSetting } from '../../utils/settings.js';
export default defineEventHandler(async(event)=>{
  assertLocalSetup(event);
  const db=getDb();if(db.prepare("SELECT 1 FROM users WHERE role='administrator' AND active=1 LIMIT 1").get())throw createError({statusCode:403,statusMessage:'Initial setup has already been completed.'});
  rateLimit(event,'setup-ai-test',5,60*60*1000);const b=await readJsonBody(event,8192),key=String(b.apiKey||getSetting('AI_API_KEY')||''),model=String(b.model||getSetting('AI_MODEL')||'').trim(),base=String(b.baseUrl||getSetting('AI_BASE_URL','https://api.openai.com/v1/chat/completions'));
  for(const [field,value] of Object.entries({AI_API_KEY:key,AI_MODEL:model,AI_BASE_URL:base})){const env=String(process.env[field]||'').trim();if(env&&env!==String(value))throw createError({statusCode:409,statusMessage:`${field} is controlled by the environment; use the same value as .env or change .env before setup.`});}
  if(key.length<20||key.length>512||!model||model.length>120||!/^https:\/\//.test(base))throw createError({statusCode:422,statusMessage:'Enter a valid API key, model and HTTPS API endpoint.'});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);let response;
  try{response=await fetch(base,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${key}`},body:JSON.stringify({model,messages:[{role:'user',content:'Reply with the single word OK.'}],max_tokens:5}),signal:controller.signal});}catch{throw createError({statusCode:502,statusMessage:'The AI service could not be reached. Check the endpoint and network.'});}finally{clearTimeout(timer);}
  if(!response.ok)throw createError({statusCode:422,statusMessage:`The AI service rejected the key or model (HTTP ${response.status}).`});
  const hash=createHash('sha256').update(key).digest('hex'),now=new Date();db.prepare('INSERT OR REPLACE INTO setup_ai_tests(key_hash,model,base_url,tested_at,expires_at) VALUES(?,?,?,?,?)').run(hash,model,base,now.toISOString(),new Date(now.getTime()+10*60*1000).toISOString());
  return {ok:true,message:'The AI key was tested successfully. It has not been saved yet.'};
});
