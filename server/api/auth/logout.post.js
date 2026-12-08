import { getCookie } from 'h3';
import { getDb } from '../../utils/db.js';
import { hashToken, clearSessionCookie, getUser } from '../../utils/http.js';
import { audit } from '../../utils/audit.js';
import { runInTransaction } from '../../utils/transaction.js';
export default defineEventHandler((event)=>{const user=getUser(event),token=getCookie(event,'pce_session');if(token)runInTransaction(getDb(),()=>{getDb().prepare('DELETE FROM sessions WHERE token_hash=?').run(hashToken(token));if(user)audit({action:'logout',entityType:'user',entityId:user.id,requestId:event.context.requestId},user);});clearSessionCookie(event);return {ok:true};});
