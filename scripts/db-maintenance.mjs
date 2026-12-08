import { DatabaseSync, backup } from 'node:sqlite';
import fs from 'node:fs';import path from 'node:path';
const action=process.argv[2],arg=process.argv[3];const dbPath=path.resolve(process.env.APP_DB_PATH||'./data/app.sqlite');
if(action==='backup'){
 if(!fs.existsSync(dbPath))throw new Error(`Database not found: ${dbPath}`);
 const dest=path.resolve(arg||`./backups/app-${new Date().toISOString().replaceAll(':','-')}.sqlite`);fs.mkdirSync(path.dirname(dest),{recursive:true});
 const source=new DatabaseSync(dbPath);await backup(source,dest);source.close();console.log(`Backup created: ${dest}`);
}else if(action==='restore'){
 if(!arg)throw new Error('Usage: npm run db:restore -- path-to-backup.sqlite');const src=path.resolve(arg);if(!fs.existsSync(src))throw new Error(`Backup not found: ${src}`);
 const backupDb=new DatabaseSync(src);await backup(backupDb,dbPath);backupDb.close();const verify=new DatabaseSync(dbPath);const result=verify.prepare('PRAGMA quick_check').get();verify.close();if(result.quick_check!=='ok')throw new Error('Restore verification failed.');console.log(`Database restored and verified from ${src}`);
}else throw new Error('Usage: node scripts/db-maintenance.mjs backup [path] | restore <path>');
