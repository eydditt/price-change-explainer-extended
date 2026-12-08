import { createError, getHeader, getRequestIP, getCookie, setCookie, deleteCookie, getRequestURL } from 'h3';
import { URL } from 'node:url';
import { randomBytes, createHash, randomUUID } from 'node:crypto';
import { getDb } from './db.js';

export function requestId(event){return event.context.requestId || getHeader(event,'x-request-id') || randomUUID();}
export function assertLocalSetup(event){const host=getHeader(event,'host')||'';if(!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host))throw createError({statusCode:403,statusMessage:'First-run setup is available only from the local computer.'});const origin=getHeader(event,'origin');if(origin){let parsed;try{parsed=new URL(origin);}catch{throw createError({statusCode:403,statusMessage:'Invalid setup origin.'});}if(parsed.host.toLowerCase()!==host.toLowerCase())throw createError({statusCode:403,statusMessage:'Cross-origin setup requests are not allowed.'});}}
export function clientIp(event){const raw=getRequestIP(event,{xForwardedFor:process.env.APP_TRUST_PROXY==='true'})||'unknown';return createHash('sha256').update(raw).digest('hex').slice(0,32);}
export function assertBodySize(event,max=65536){const n=Number(getHeader(event,'content-length')||0);if(n>max)throw createError({statusCode:413,statusMessage:'Request body is too large.'});}
export function rateLimit(event,key,limit,windowMs){
  const db=getDb(), now=Date.now(), bucket=Math.floor(now/windowMs), id=`${key}:${clientIp(event)}:${bucket}`;
  db.prepare('DELETE FROM login_attempts WHERE attempted_at < ?').run(new Date(now-windowMs*3).toISOString());
  const row=db.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_key=? AND attempted_at>=?').get(id,new Date(bucket*windowMs).toISOString());
  if(row.n>=limit)throw createError({statusCode:429,statusMessage:'Too many requests. Please wait and try again.'});
  db.prepare('INSERT INTO login_attempts(ip_key,attempted_at,success) VALUES(?,?,0)').run(id,new Date().toISOString());
}
export function setSessionCookie(event,token,maxAge){setCookie(event,'pce_session',token,{httpOnly:true,sameSite:'lax',secure:process.env.APP_COOKIE_SECURE==='true',path:'/',maxAge});}
export function clearSessionCookie(event){deleteCookie(event,'pce_session',{path:'/'});}
export function hashToken(token){return createHash('sha256').update(token).digest('hex');}
export function createSession(event,userId){
  const db=getDb(), token=randomBytes(32).toString('base64url'), now=new Date();
  const hours=Math.min(72,Math.max(1,Number(process.env.APP_SESSION_HOURS||12)));
  const expires=new Date(now.getTime()+hours*3600000).toISOString();
  db.prepare('INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at,last_seen_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),userId,hashToken(token),expires,now.toISOString(),now.toISOString());
  setSessionCookie(event,token,hours*3600); return token;
}
export function getUser(event){
  const token=getCookie(event,'pce_session'); if(!token)return null;
  const db=getDb();
  const row=db.prepare(`SELECT u.id,u.email,u.full_name,u.role,u.supplier_id,u.active,s.id AS session_id,s.expires_at
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`).get(hashToken(token));
  if(!row || !row.active || row.expires_at<=new Date().toISOString()){
    if(row)db.prepare('DELETE FROM sessions WHERE id=?').run(row.session_id);
    return null;
  }
  db.prepare('UPDATE sessions SET last_seen_at=? WHERE id=?').run(new Date().toISOString(),row.session_id);
  return {id:row.id,email:row.email,full_name:row.full_name,role:row.role,supplier_id:row.supplier_id};
}
export function requireUser(event,roles=[]){
  const user=getUser(event); if(!user)throw createError({statusCode:401,statusMessage:'Please sign in.'});
  if(roles.length && !roles.includes(user.role))throw createError({statusCode:403,statusMessage:'You do not have permission to perform this action.'});
  return user;
}
export async function readJsonBody(event,max=65536){assertBodySize(event,max);const origin=getHeader(event,'origin');if(origin&&origin!==getRequestURL(event).origin)throw createError({statusCode:403,statusMessage:'Cross-origin request rejected.'});const {readBody}=await import('h3');return (await readBody(event))||{};}
