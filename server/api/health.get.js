import { getDb } from '../utils/db.js';
export default defineEventHandler((event)=>{
  const started=Date.now();
  try{const db=getDb();const result=db.prepare('PRAGMA quick_check').get();const counts=db.prepare('SELECT (SELECT COUNT(*) FROM users) AS users,(SELECT COUNT(*) FROM products) AS products,(SELECT COUNT(*) FROM submissions) AS submissions').get();
    return {status:result.quick_check==='ok'?'ok':'degraded',database:result.quick_check,counts,version:'1.0.0',uptimeSeconds:Math.round(process.uptime()),checkMs:Date.now()-started};
  }catch(e){setResponseStatus(event,503);return {status:'unhealthy',database:'unavailable',message:'Database check failed.'};}
});
