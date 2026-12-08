import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pce-test-'));
process.env.APP_DB_PATH=path.join(tmp,'test.sqlite');
const {getDb,closeDbForTests}=await import('../../server/utils/db.js');
const {productCosting}=await import('../../server/utils/data.js');
const {audit}=await import('../../server/utils/audit.js');
const db=getDb(),now=new Date().toISOString();

test('Scenario 2 migrations include import tracking and supplier price comparison fields',()=>{
  const columns=table=>new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(row=>row.name));
  for(const name of ['previous_price','previous_currency','previous_price_per','change_percent'])assert.ok(columns('submissions').has(name),`submissions.${name} must exist`);
  for(const name of ['source_summary_json','finished_at','summary_json'])assert.ok(columns('import_runs').has(name),`import_runs.${name} must exist`);
  for(const name of ['import_run_id','code','severity','message','source_ref','created_at'])assert.ok(columns('data_import_warnings').has(name),`data_import_warnings.${name} must exist`);
});

test('imported SAP baseline reproduces current cost and future approval applies only on its effective date',()=>{
  db.prepare("INSERT INTO suppliers(id,name,created_at) VALUES('100001','Supplier One',?)").run(now);
  db.prepare("INSERT INTO suppliers(id,name,created_at) VALUES('100002','Supplier Two',?)").run(now);
  db.prepare("INSERT INTO materials(id,description,uom,created_at) VALUES('100006','Nylon Handle','EA',?)").run(now);
  db.prepare("INSERT INTO products(id,description,created_at) VALUES('200004','Air Fryer 4L',?)").run(now);
  db.prepare("INSERT INTO supplier_materials(supplier_id,material_id,baseline_price,currency,price_per,uom,valid_from,valid_to,is_active,source_ref) VALUES('100001','100006','10','MYR',1,'EA','2026-01-01','9999-12-31',1,'test')").run();
  db.prepare("INSERT INTO supplier_materials(supplier_id,material_id,baseline_price,currency,price_per,uom,valid_from,valid_to,is_active,source_ref) VALUES('100002','100006','20','MYR',1,'EA','2026-01-01','9999-12-31',1,'test')").run();
  db.prepare("INSERT INTO bom_lines(product_id,item_no,material_id,qty,uom,current_unit_cost_myr,current_value_myr,source_ref) VALUES('200004','0010','100006','2','EA','15','30','SAP export row 1')").run();
  db.prepare("INSERT INTO old_bom_lines(product_id,item_no,material_id,description,qty,uom,old_unit_cost_myr,old_ext_cost_myr,source_ref) VALUES('200004','0010','100006','Nylon Handle','2','EA','12','24','Old BOM sheet row 9')").run();
  const before=productCosting('200004','2026-12-08');
  assert.equal(before.currentCost,'30.0');assert.equal(before.adjustedCost,'30.0');assert.equal(before.oldCost,'24.0');
  db.prepare("INSERT INTO submissions(id,supplier_id,material_id,price,currency,price_per,uom,effective_date,reason,status,submitted_at,decided_at) VALUES(?,?,?,?,?,?,?,?,?,'approved',?,?)").run(randomUUID(),'100001','100006','12','MYR',1,'EA','2026-12-09','Supplier raw material cost increased.',now,now);
  const beforeEffective=productCosting('200004','2026-12-08');assert.equal(beforeEffective.adjustedCost,'30.0');
  const after=productCosting('200004','2026-12-09');assert.equal(after.adjustedCost,'32.0');assert.equal(after.delta,'2.0');
  assert.equal(after.lines[0].appliedSubmissions.length,1);
});
test('audit records cannot be updated or deleted by the application database connection',()=>{
  const id=randomUUID();audit({action:'test_event',entityType:'test',entityId:id,newValue:{safe:true}});
  assert.throws(()=>db.prepare('UPDATE audit_events SET reason=? WHERE entity_id=?').run('tamper',id),/append-only/);
  assert.throws(()=>db.prepare('DELETE FROM audit_events WHERE entity_id=?').run(id),/append-only/);
});
test.after(()=>{closeDbForTests();fs.rmSync(tmp,{recursive:true,force:true});});
