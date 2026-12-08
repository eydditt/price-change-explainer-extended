import { createHash } from 'node:crypto';
import { createError } from 'h3';
import { requireUser,readJsonBody,rateLimit } from '../../../utils/http.js';
import { getDb } from '../../../utils/db.js';
import { getSetting } from '../../../utils/settings.js';
export default defineEventHandler(async(event)=>{
  requireUser(event,['administrator']);rateLimit(event,'admin-ai-test',5,60*60*1000);const b=await readJsonBody(event,8192);
  const key=String(b.apiKey||getSetting('AI_API_KEY')||''),model=String(b.model||getSetting('AI_MODEL')||'').trim(),base=String(b.baseUrl||getSetting('AI_BASE_URL','https://api.openai.com/v1/chat/completions'));
  if(key.length<20||key.length>512||!model||model.length>120||!/^https:\/\//.test(base))throw createError({statusCode:422,statusMessage:'Enter a valid AI key, model and HTTPS endpoint.'});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);let response;
  try{response=await fetch(base,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${key}`},body:JSON.stringify({model,messages:[{role:'user',content:'Reply with the single word OK.'}],max_tokens:5}),signal:controller.signal});}
  catch{throw createError({statusCode:502,statusMessage:'The AI service could not be reached. Check the endpoint and network.'});}finally{clearTimeout(timer);}
  if(!response.ok)throw createError({statusCode:422,statusMessage:`The AI service rejected the key or model (HTTP ${response.status}).`});
  const hash=createHash('sha256').update(key).digest('hex'),now=new Date();getDb().prepare('INSERT OR REPLACE INTO setup_ai_tests(key_hash,model,base_url,tested_at,expires_at) VALUES(?,?,?,?,?)').run(hash,model,base,now.toISOString(),new Date(now.getTime()+10*60*1000).toISOString());
  return {ok:true,message:'AI settings tested successfully. Save within 10 minutes.'};
});
