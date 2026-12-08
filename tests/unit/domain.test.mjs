import test from 'node:test';
import assert from 'node:assert/strict';
import { toMicros,fromMicros,convertToMyrMicros,average } from '../../shared/decimal.mjs';
import { validateSubmission,canAccessSupplier,decideSubmission,calculateLineCost } from '../../shared/domain.mjs';

test('fixed-point arithmetic converts supplier price per 100 to MYR without floats',()=>{
  const result=convertToMyrMicros(toMicros('10.50'),'USD',100,toMicros('4.20'));
  assert.equal(fromMicros(result),'0.441');
});
test('average and line re-costing preserve baseline then apply a supplier delta',()=>{
  const baselines=[toMicros('10'),toMicros('20')];
  assert.equal(fromMicros(average(baselines)),'15.0');
  const unchanged=calculateLineCost({currentUnitCost:toMicros('15'),quantity:'2',supplierBaselines:baselines});
  assert.equal(unchanged.adjustedExtended,'30.0');
  const changed=calculateLineCost({currentUnitCost:toMicros('15'),quantity:'2',supplierBaselines:baselines,supplierOverrides:[toMicros('12'),toMicros('20')]});
  assert.equal(changed.adjustedUnitCost,'16.0');
  assert.equal(changed.adjustedExtended,'32.0');
  assert.equal(changed.deltaExtended,'2.0');
});
test('submission validation requires material, positive price, supported unit and a reason',()=>{
  const validInput={materialId:'100001',price:'12.345',currency:'MYR',pricePer:100,effectiveDate:'2027-01-01',reason:'Raw material input costs increased.'};
  const good=validateSubmission(validInput);
  assert.equal(good.valid,true);
  const bad=validateSubmission({...validInput,price:'0',currency:'GBP',pricePer:10,reason:''});
  assert.equal(bad.valid,false);assert.ok(bad.errors.length>=4);
  const missingMaterial={...validInput};delete missingMaterial.materialId;
  const missingMaterialResult=validateSubmission(missingMaterial);
  assert.equal(missingMaterialResult.valid,false);
  assert.ok(missingMaterialResult.errors.length>=1);
});
test('supplier access is isolated by supplier id',()=>{
  assert.equal(canAccessSupplier({role:'supplier',supplier_id:'100001'},'100001'),true);
  assert.equal(canAccessSupplier({role:'supplier',supplier_id:'100001'},'100002'),false);
  assert.equal(canAccessSupplier({role:'administrator',supplier_id:null},'100002'),true);
  assert.equal(canAccessSupplier(null,'100001'),false);
});
test('approval workflow only permits a pending submission to be decided once',()=>{
  assert.equal(decideSubmission('pending','approved'),'approved');
  assert.throws(()=>decideSubmission('approved','rejected'),/Only pending/);
  assert.throws(()=>decideSubmission('pending','cancelled'),/approved or rejected/);
});
