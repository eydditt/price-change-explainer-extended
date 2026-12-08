import { randomUUID } from 'node:crypto';
export default defineEventHandler((event)=>{
  const id=randomUUID();event.context.requestId=id;
  setResponseHeader(event,'x-request-id',id);
  setResponseHeader(event,'x-content-type-options','nosniff');
  setResponseHeader(event,'x-frame-options','DENY');
  setResponseHeader(event,'referrer-policy','strict-origin-when-cross-origin');
  setResponseHeader(event,'permissions-policy','camera=(), microphone=(), geolocation=()');
  if(process.env.APP_COOKIE_SECURE==='true')setResponseHeader(event,'strict-transport-security','max-age=31536000; includeSubDomains');
  setResponseHeader(event,'content-security-policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  if(event.path?.startsWith('/api/'))console.log(JSON.stringify({level:'info',requestId:id,method:event.method,path:event.path,at:new Date().toISOString()}));
});
