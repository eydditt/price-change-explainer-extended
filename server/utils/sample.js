import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
export function seedSampleData(db){
  const existing=db.prepare('SELECT COUNT(*) AS n FROM products').get().n;if(existing>0)return {alreadyImported:true,products:existing};
  const file=path.resolve(process.cwd(),'sample_data/normalized.json');if(!fs.existsSync(file))throw new Error('Built-in sample data is missing.');
  const data=JSON.parse(fs.readFileSync(file,'utf8')),now=new Date().toISOString();db.exec('BEGIN IMMEDIATE');
  try{
    const sup=db.prepare('INSERT INTO suppliers(id,name,country,city,currency,active,sap_known,source_ref,created_at) VALUES(?,?,?,?,?,1,?,?,?)');for(const x of data.suppliers)sup.run(x.id,x.name,x.country,x.city,x.currency,x.sapKnown,x.sourceRef,now);
    const mat=db.prepare('INSERT INTO materials(id,description,material_group,uom,active,sap_known,source_ref,created_at) VALUES(?,?,?,?,1,?,?,?)');for(const x of data.materials)mat.run(x.id,x.description,x.group,x.uom,x.sapKnown,x.sourceRef,now);
    const prod=db.prepare('INSERT INTO products(id,description,plant,active,source_ref,created_at) VALUES(?,?,?,1,?,?)');for(const x of data.products)prod.run(x.id,x.description,x.plant,x.sourceRef,now);
    const fx=db.prepare('INSERT INTO fx_rates(currency,valid_from,rate_to_myr,source_ref) VALUES(?,?,?,?)');for(const x of data.fxRates)fx.run(x.currency,x.validFrom,x.rateToMyr,x.sourceRef);
    const sm=db.prepare('INSERT INTO supplier_materials(supplier_id,material_id,baseline_price,currency,price_per,uom,valid_from,valid_to,is_active,source_ref) VALUES(?,?,?,?,?,?,?,?,?,?)');for(const x of data.supplierMaterials)sm.run(x.supplierId,x.materialId,x.price,x.currency,x.pricePer,x.uom,x.validFrom,x.validTo,x.isActive,x.sourceRef);
    const bom=db.prepare('INSERT INTO bom_lines(product_id,item_no,material_id,qty,uom,current_unit_cost_myr,current_value_myr,valid_from,source_ref) VALUES(?,?,?,?,?,?,?,?,?)');for(const x of data.bomLines)bom.run(x.productId,x.itemNo,x.materialId,x.qty,x.uom,x.currentUnitCostMyr,x.currentValueMyr,x.validFrom,x.sourceRef);
    const old=db.prepare('INSERT INTO old_bom_lines(product_id,item_no,material_id,description,qty,uom,old_unit_cost_myr,old_ext_cost_myr,source_ref) VALUES(?,?,?,?,?,?,?,?,?)');for(const x of data.oldBomLines)old.run(x.productId,x.itemNo,x.materialId,x.description,x.qty,x.uom,x.oldUnitCostMyr,x.oldExtCostMyr,x.sourceRef);
    db.prepare('INSERT INTO import_runs(id,started_at,finished_at,status,summary_json) VALUES(?,?,?,?,?)').run(randomUUID(),now,now,'completed',JSON.stringify({mode:'built-in-sample',asOfDate:data.asOfDate,products:data.products.length,materials:data.materials.length,suppliers:data.suppliers.length,bomLines:data.bomLines.length}));
    db.exec('COMMIT');return {alreadyImported:false,products:data.products.length,materials:data.materials.length,suppliers:data.suppliers.length};
  }catch(e){db.exec('ROLLBACK');throw e;}
}
