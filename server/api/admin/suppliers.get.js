import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
export default defineEventHandler((event)=>{requireUser(event,['administrator']);return {suppliers:getDb().prepare('SELECT id,name,country,city FROM suppliers WHERE active=1 AND sap_known=1 ORDER BY name').all()};});
