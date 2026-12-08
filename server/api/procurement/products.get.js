import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
import { productCosting } from '../../utils/data.js';
export default defineEventHandler((event)=>{requireUser(event,['procurement','item_manager','administrator']);const db=getDb();return {products:db.prepare('SELECT id,description FROM products WHERE active=1 ORDER BY description').all().map(p=>{try{const c=productCosting(p.id);return {...p,currentCost:c.currentCost,adjustedCost:c.adjustedCost,delta:c.delta};}catch{return {...p,currentCost:null,adjustedCost:null,delta:null};}})};});
