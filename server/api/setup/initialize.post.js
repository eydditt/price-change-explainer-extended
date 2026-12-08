import { randomUUID,createHash } from 'node:crypto';
import { createError } from 'h3';
import bcrypt from 'bcryptjs';
import { getDb } from '../../utils/db.js';
import { readJsonBody,rateLimit,assertLocalSetup } from '../../utils/http.js';
import { saveSettings,getSetting } from '../../utils/settings.js';
import { audit } from '../../utils/audit.js';
import { seedSampleData } from '../../utils/sample.js';
import { runInTransaction } from '../../utils/transaction.js';
export default defineEventHandler(async(event)=>{
  assertLocalSetup(event);
  const db=getDb();if(db.prepare("SELECT 1 FROM users WHERE role='administrator' AND active=1 LIMIT 1").get())throw createError({statusCode:403,statusMessage:'Initial setup has already been completed.'});
  rateLimit(event,'setup-initialize',3,60*60*1000);const b=await readJsonBody(event,12000),name=String(b.fullName||'').trim(),email=String(b.email||'').trim().toLowerCase(),password=String(b.password||''),key=String(b.apiKey||getSetting('AI_API_KEY')||''),model=String(b.model||getSetting('AI_MODEL')||'').trim(),base=String(b.baseUrl||getSetting('AI_BASE_URL','https://api.openai.com/v1/chat/completions'));
  if(name.length<2||name.length>120||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw createError({statusCode:422,statusMessage:'Enter a valid administrator name and email.'});
  if(password.length<12||password.length>128)throw createError({statusCode:422,statusMessage:'Administrator password must be 12–128 characters.'});
  if(key&&(key.length<20||key.length>512||!model||model.length>120))throw createError({statusCode:422,statusMessage:'To enable AI, enter a valid API key and model.'});
  if(!key&&model)throw createError({statusCode:422,statusMessage:'Enter an AI key as well as a model, or leave both blank to use the offline deterministic explanation.'});
  for(const [field,value] of Object.entries({AI_API_KEY:key,AI_MODEL:model,AI_BASE_URL:base})){const env=String(process.env[field]||'').trim();if(env&&env!==String(value))throw createError({statusCode:409,statusMessage:`${field} is controlled by the environment; match .env or change it before setup.`});}
  if(key){const hash=createHash('sha256').update(key).digest('hex'),test=db.prepare('SELECT * FROM setup_ai_tests WHERE key_hash=?').get(hash);if(!test||test.model!==model||test.base_url!==base||test.expires_at<new Date().toISOString())throw createError({statusCode:422,statusMessage:'Test this exact AI key first. The verification expires after 10 minutes.'});}
  const useSampleData=b.useSampleData!==false;const productCount=db.prepare('SELECT COUNT(*) AS n FROM products').get().n;if(useSampleData&&productCount===0)seedSampleData(db);else if(productCount===0)throw createError({statusCode:422,statusMessage:'No SAP data is imported yet. Choose built-in sample data or import your SAP export and company folders before setup.'});
  if(!useSampleData){const latest=db.prepare('SELECT status FROM import_runs ORDER BY started_at DESC LIMIT 1').get();if(latest?.status==='completed_with_errors'||latest?.status==='failed')throw createError({statusCode:422,statusMessage:'The latest source import has critical errors. Correct the files and import again before completing setup.'});}
  const inputRate=String(b.inputUsdPer1M??'').trim(),outputRate=String(b.outputUsdPer1M??'').trim();
  if((inputRate&&!/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(inputRate))||(outputRate&&!/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(outputRate)))throw createError({statusCode:422,statusMessage:'Token price rates must be non-negative decimal USD per million tokens.'});
  const now=new Date().toISOString(),id=randomUUID();
  const settingValues=key?{AI_API_KEY:key,AI_MODEL:model,AI_BASE_URL:base,AI_INPUT_USD_PER_1M:inputRate,AI_OUTPUT_USD_PER_1M:outputRate}:{};for(const field of Object.keys(settingValues))if(String(process.env[field]||'').trim()!=='')delete settingValues[field];if(Object.keys(settingValues).length)saveSettings(settingValues);
  const passwordHash=await bcrypt.hash(password,12);runInTransaction(db,()=>{db.prepare('INSERT INTO users(id,email,full_name,role,supplier_id,password_hash,created_at,updated_at) VALUES(?,?,?,\'administrator\',NULL,?,?,?)').run(id,email,name,passwordHash,now,now);if(key)db.prepare('DELETE FROM setup_ai_tests').run();audit({action:'initial_administrator_created',entityType:'user',entityId:id,newValue:{email,role:'administrator'},requestId:event.context.requestId},{id,role:'administrator'});});
  return {ok:true,message:'Initial setup is complete. Sign in with your administrator account.'};
});
