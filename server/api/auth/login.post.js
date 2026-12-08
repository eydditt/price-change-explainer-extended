import { createError } from 'h3';
import bcrypt from 'bcryptjs';
import { getDb } from '../../utils/db.js';
import { createSession, rateLimit, readJsonBody } from '../../utils/http.js';
import { audit } from '../../utils/audit.js';
import { loginSchema } from '../../../shared/schemas.mjs';
import { runInTransaction } from '../../utils/transaction.js';
export default defineEventHandler(async(event)=>{
  rateLimit(event,'login',20,15*60*1000);
  const body=await readJsonBody(event,8192),parsed=loginSchema.safeParse(body);if(!parsed.success)throw createError({statusCode:400,statusMessage:'Enter a valid email and password.'});const email=parsed.data.email.toLowerCase(),password=parsed.data.password;
  const db=getDb(),user=db.prepare('SELECT * FROM users WHERE email=? COLLATE NOCASE').get(email),now=new Date();
  if(!user){audit({action:'login_failed',entityType:'authentication',entityId:'unknown',reason:'Invalid credentials',requestId:event.context.requestId},{id:null,role:'anonymous'});throw createError({statusCode:401,statusMessage:'Email or password is incorrect.'});}
  if(!user.active){audit({action:'login_failed',entityType:'user',entityId:user.id,reason:'Account inactive',requestId:event.context.requestId},{id:null,role:'anonymous'});throw createError({statusCode:401,statusMessage:'Email or password is incorrect.'});}
  if(user.locked_until && user.locked_until>now.toISOString()){audit({action:'login_blocked',entityType:'user',entityId:user.id,reason:'Account temporarily locked',requestId:event.context.requestId},{id:null,role:'anonymous'});throw createError({statusCode:423,statusMessage:'Account temporarily locked after repeated failed sign-in attempts.'});}
  const ok=await bcrypt.compare(password,user.password_hash);
  if(!ok){const count=user.failed_login_count+1,locked=count>=5?new Date(now.getTime()+15*60*1000).toISOString():null;runInTransaction(db,()=>{db.prepare('UPDATE users SET failed_login_count=?,locked_until=?,updated_at=? WHERE id=?').run(count,locked,now.toISOString(),user.id);audit({action:'login_failed',entityType:'user',entityId:user.id,reason:'Invalid credentials',requestId:event.context.requestId},{id:null,role:'anonymous'});});throw createError({statusCode:401,statusMessage:'Email or password is incorrect.'});}
  runInTransaction(db,()=>{db.prepare('UPDATE users SET failed_login_count=0,locked_until=NULL,updated_at=? WHERE id=?').run(now.toISOString(),user.id);createSession(event,user.id);audit({action:'login',entityType:'user',entityId:user.id,requestId:event.context.requestId},{id:user.id,role:user.role});});
  return {user:{id:user.id,email:user.email,fullName:user.full_name,role:user.role,supplierId:user.supplier_id}};
});
