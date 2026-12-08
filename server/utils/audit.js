import { randomUUID } from 'node:crypto';
import { getDb } from './db.js';
export function audit(event,user=null) {
  const db=getDb();
  db.prepare(`INSERT INTO audit_events(id,actor_user_id,actor_role,action,entity_type,entity_id,old_value_json,new_value_json,reason,request_id,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(
      randomUUID(),user?.id ?? null,user?.role ?? 'system',event.action,event.entityType,event.entityId ?? null,
      event.oldValue===undefined?null:JSON.stringify(event.oldValue),event.newValue===undefined?null:JSON.stringify(event.newValue),
      event.reason ?? null,event.requestId ?? null,new Date().toISOString()
    );
}
