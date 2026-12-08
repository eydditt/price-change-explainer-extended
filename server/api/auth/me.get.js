import { requireUser } from '../../utils/http.js';
export default defineEventHandler((event)=>{const u=requireUser(event);return {user:{id:u.id,email:u.email,fullName:u.full_name,role:u.role,supplierId:u.supplier_id}};});
