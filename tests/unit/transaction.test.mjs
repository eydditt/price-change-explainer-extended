import test from 'node:test';
import assert from 'node:assert/strict';
import { runInTransaction } from '../../server/utils/transaction.js';

test('runInTransaction rolls back and preserves the original work error',()=>{
  const statements=[];
  const db={exec(sql){statements.push(sql);}};
  const original=new Error('work failed');
  assert.throws(()=>runInTransaction(db,()=>{throw original;}),error=>error===original);
  assert.deepEqual(statements,['BEGIN IMMEDIATE','ROLLBACK']);
});

test('runInTransaction reports rollback failure without hiding the work error',()=>{
  const original=new Error('work failed');
  const rollbackError=new Error('rollback failed');
  const db={exec(sql){if(sql==='ROLLBACK')throw rollbackError;}};
  assert.throws(()=>runInTransaction(db,()=>{throw original;}),error=>{
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message,'Transaction failed and rollback also failed.');
    assert.deepEqual(error.errors,[original,rollbackError]);
    return true;
  });
});
