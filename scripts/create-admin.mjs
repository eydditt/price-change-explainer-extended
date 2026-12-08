import { DatabaseSync } from 'node:sqlite';
import { mkdirSync,readFileSync,readdirSync } from 'node:fs';
import { dirname,resolve,join } from 'node:path';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

const email=process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const name=process.env.BOOTSTRAP_ADMIN_NAME?.trim()||'System Administrator';
const password=process.env.BOOTSTRAP_ADMIN_PASSWORD||'';
if(!email||password.length<12)throw new Error('Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (at least 12 characters).');
const dbPath=resolve(process.env.APP_DB_PATH||'./data/app.sqlite');mkdirSync(dirname(dbPath),{recursive:true});
const db=new DatabaseSync(dbPath);db.exec('PRAGMA foreign_keys=ON');
db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL)');
for(const f of readdirSync('./database/migrations').filter(x=>x.endsWith('.sql')).sort()){
  if(!db.prepare('SELECT 1 FROM schema_migrations WHERE version=?').get(f)){
    db.exec(readFileSync(join('./database/migrations',f),'utf8'));
    db.prepare('INSERT INTO schema_migrations VALUES(?,?)').run(f,new Date().toISOString());
  }
}
if(db.prepare("SELECT 1 FROM users WHERE role='administrator' AND active=1").get())throw new Error('An active administrator already exists; use the admin page to manage accounts.');
const now=new Date().toISOString(),id=randomUUID(),hash=await bcrypt.hash(password,12);
db.exec('BEGIN IMMEDIATE');
try{
  db.prepare("INSERT INTO users(id,email,full_name,role,supplier_id,password_hash,created_at,updated_at) VALUES(?,?,?,'administrator',NULL,?,?,?)").run(id,email,name,hash,now,now);
  db.prepare(`INSERT INTO audit_events(id,actor_user_id,actor_role,action,entity_type,entity_id,new_value_json,created_at)
    VALUES(?,?,'administrator','initial_administrator_created','user',?,?,?)`).run(randomUUID(),id,id,JSON.stringify({email,role:'administrator'}),now);
  db.exec('COMMIT');
}catch(error){db.exec('ROLLBACK');db.close();throw error;}
console.log(`Administrator created: ${email}`);db.close();
