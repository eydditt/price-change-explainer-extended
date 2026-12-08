import { requireUser } from '../../utils/http.js';
import { getDb } from '../../utils/db.js';
export default defineEventHandler((event)=>{requireUser(event,['administrator']);return {events:getDb().prepare('SELECT id,actor_user_id AS actorUserId,actor_role AS actorRole,action,entity_type AS entityType,entity_id AS entityId,old_value_json AS oldValue,new_value_json AS newValue,reason,request_id AS requestId,created_at AS createdAt FROM audit_events ORDER BY created_at DESC LIMIT 200').all()};});
