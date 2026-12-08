import { toMicros, fromMicros, average, mul, convertToMyrMicros, percentChange } from './decimal.mjs';
import { supplierSubmissionSchema } from './schemas.mjs';

export const ROLES = Object.freeze(['supplier','item_manager','procurement','administrator']);
export function canAccessSupplier(user, supplierId) {
  if (!user) return false;
  return user.role === 'administrator' || (user.role === 'supplier' && user.supplier_id === supplierId);
}
export function hasAnyRole(user, roles) { return !!user && roles.includes(user.role); }
export function decideSubmission(currentStatus, decision) {
  if (currentStatus !== 'pending') throw new Error('Only pending submissions can be decided');
  if (!['approved','rejected'].includes(decision)) throw new Error('Decision must be approved or rejected');
  return decision;
}
export function validateSubmission(input) {
  const parsed=supplierSubmissionSchema.safeParse(input);
  if(!parsed.success)return {valid:false,errors:parsed.error.issues.map(x=>x.message),normalized:null};
  const v=parsed.data;return {valid:true,errors:[],normalized:{price:v.price,currency:v.currency,pricePer:v.pricePer,effectiveDate:v.effectiveDate,reason:v.reason}};
}
export function calculateLineCost({ currentUnitCost, quantity, supplierBaselines, supplierOverrides=[] }) {
  const baseline = supplierBaselines.map(x => BigInt(x));
  const updated = supplierOverrides.length ? supplierBaselines.map((x,i)=>BigInt(supplierOverrides[i] ?? x)) : baseline;
  const oldAverage=average(baseline), newAverage=average(updated);
  const delta=oldAverage===null || newAverage===null ? 0n : newAverage-oldAverage;
  const adjustedUnit=BigInt(currentUnitCost)+delta;
  const extended=mul(adjustedUnit,toMicros(String(quantity)));
  const baselineExtended=mul(BigInt(currentUnitCost),toMicros(String(quantity)));
  return { currentUnitCost:fromMicros(currentUnitCost), adjustedUnitCost:fromMicros(adjustedUnit), currentExtended:fromMicros(baselineExtended), adjustedExtended:fromMicros(extended), deltaExtended:fromMicros(extended-baselineExtended), supplierCount:baseline.length };
}
export function convertSupplierPrice(price, currency, pricePer, fxRate) {
  const micros=toMicros(String(price));
  const rate=currency==='MYR' ? null : toMicros(String(fxRate ?? ''));
  return convertToMyrMicros(micros,currency,pricePer,rate);
}
export { toMicros, fromMicros, percentChange };
