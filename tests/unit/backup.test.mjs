import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync,backup } from 'node:sqlite';

test('SQLite backup and restore retain a supplier submission record',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pce-backup-')),live=path.join(dir,'live.sqlite'),snapshot=path.join(dir,'backup.sqlite');
  const db=new DatabaseSync(live);db.exec('CREATE TABLE submissions(id TEXT PRIMARY KEY, reason TEXT NOT NULL); INSERT INTO submissions VALUES (\'S-1\',\'supplier raw material costs increased\')');
  await backup(db,snapshot);db.exec('DELETE FROM submissions');assert.equal(db.prepare('SELECT COUNT(*) n FROM submissions').get().n,0);db.close();
  const saved=new DatabaseSync(snapshot);await backup(saved,live);saved.close();const restored=new DatabaseSync(live);assert.equal(restored.prepare('SELECT reason FROM submissions WHERE id=\'S-1\'').get().reason,'supplier raw material costs increased');restored.close();fs.rmSync(dir,{recursive:true,force:true});
});
