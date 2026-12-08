import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
export default defineEventHandler((event)=>{requireUser(event,['administrator']);return {users:getDb().prepare('SELECT id,email,full_name AS fullName,role,supplier_id AS supplierId,active,created_at AS createdAt FROM users ORDER BY created_at DESC').all()};});
