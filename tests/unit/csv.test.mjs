import test from 'node:test';
import assert from 'node:assert/strict';
import { csvCell } from '../../shared/csv.mjs';

test('CSV cells quote delimiters, quotes and line breaks',()=>{
  assert.equal(csvCell('Vendor, "A"\nLine 2'), '"Vendor, ""A""\nLine 2"');
});

test('untrusted CSV text neutralises spreadsheet formula prefixes',()=>{
  for(const value of ['=1+1','+SUM(A1:A2)','-1+2','@SUM(A1:A2)','\t=1+1','  =1+1','\u0000=1+1','\r\n@SUM(A1:A2)']){
    assert.ok(csvCell(value,{untrusted:true}).startsWith('"\''));
  }
  assert.equal(csvCell('MYR supplier reason',{untrusted:true}),'"MYR supplier reason"');
  assert.equal(csvCell('=1+1'),'"=1+1"');
});
