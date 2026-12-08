import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

let singleton;
export function getDb() {
  if (singleton) return singleton;
  const dbPath=resolve(process.env.APP_DB_PATH || './data/app.sqlite');
  mkdirSync(dirname(dbPath),{recursive:true});
  const db=new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const dir=resolve(process.cwd(),'database/migrations');
  for (const file of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort()) {
    const done=db.prepare('SELECT 1 FROM schema_migrations WHERE version=?').get(file);
    if (!done) {
      db.exec('BEGIN IMMEDIATE');
      try { db.exec(readFileSync(join(dir,file),'utf8')); db.prepare('INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)').run(file,new Date().toISOString()); db.exec('COMMIT'); }
      catch(e) { db.exec('ROLLBACK'); throw e; }
    }
  }
  singleton=db;
  return db;
}
export function closeDbForTests() { if(singleton){singleton.close();singleton=undefined;} }
