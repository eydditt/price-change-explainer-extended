import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.E2E_BASE_URL||'http://127.0.0.1:4321';
async function call(path,{method='GET',body,cookie}={}){
  const headers={};if(body)headers['content-type']='application/json';if(cookie)headers.cookie=cookie;
  const response=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});
  const text=await response.text();let data;try{data=JSON.parse(text)}catch{data=text;}
  return {response,data};
}
async function login(email,password){const r=await call('/api/auth/login',{method:'POST',body:{email,password}});assert.equal(r.response.status,200,JSON.stringify(r.data));const set=r.response.headers.get('set-cookie');assert.ok(set,'session cookie must be set');return set.split(';')[0];}
function tomorrow(){const d=new Date(Date.now()+86400000);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
test('supplier submission -> manager approval -> procurement re-cost -> SAP export',async()=>{
  const supplierCookie=await login('supplier.demo@example.test','SupplierDemo!2026');
  const items=(await call('/api/supplier/items',{cookie:supplierCookie})).data.items;assert.ok(items.length>0);
  const secondCookie=await login('supplier2.demo@example.test','Supplier2Demo!2026');const secondItems=(await call('/api/supplier/items',{cookie:secondCookie})).data.items;const secondIds=new Set(secondItems.map(x=>x.id));
  const item=items.find(x=>!secondIds.has(x.id))||items[0],price=(Number(item.price)*1.05).toFixed(5),effectiveDate=tomorrow();
  const submitted=await call('/api/supplier/submissions',{method:'POST',cookie:supplierCookie,body:{materialId:item.id,price,currency:item.currency,pricePer:item.pricePer,effectiveDate,reason:'Supplier production input costs increased by five percent.'}});
  assert.equal(submitted.response.status,200,JSON.stringify(submitted.data));const submissionId=submitted.data.id;
  const history=(await call('/api/supplier/submissions',{cookie:supplierCookie})).data.submissions;assert.ok(history.some(x=>x.id===submissionId));
  const secondHistory=(await call('/api/supplier/submissions',{cookie:secondCookie})).data.submissions;assert.ok(!secondHistory.some(x=>x.id===submissionId),'other supplier must not see the first supplier submission');
  if(!secondIds.has(item.id)){const denied=await call('/api/supplier/submissions',{method:'POST',cookie:secondCookie,body:{materialId:item.id,price,currency:item.currency,pricePer:item.pricePer,effectiveDate:tomorrow(),reason:'This should be blocked for another supplier.'}});assert.equal(denied.response.status,403);}
  const managerCookie=await login('manager.demo@example.test','ManagerDemo!2026');const queue=(await call('/api/manager/queue',{cookie:managerCookie})).data.submissions;assert.ok(queue.some(x=>x.id===submissionId));
  const decision=await call(`/api/manager/submissions/${submissionId}/decision`,{method:'POST',cookie:managerCookie,body:{decision:'approved',reason:'Verified against supplier quotation.'}});assert.equal(decision.response.status,200);
  const procurementCookie=await login('procurement.demo@example.test','ProcurementDemo!2026');const products=(await call('/api/procurement/products',{cookie:procurementCookie})).data.products;
  let productId=null;for(const p of products){const d=await call(`/api/procurement/products/${p.id}?asOfDate=${effectiveDate}`,{cookie:procurementCookie});if(d.data.lines?.some(x=>x.materialId===item.id)){productId=p.id;assert.notEqual(d.data.adjustedCost,d.data.currentCost);break;}}
  assert.ok(productId,'supplier material should be used by a sample product');
  const exportResult=await call(`/api/exports/sap?asOfDate=${effectiveDate}`,{cookie:managerCookie});assert.equal(exportResult.response.status,200);assert.match(String(exportResult.data),new RegExp(submissionId));
});
