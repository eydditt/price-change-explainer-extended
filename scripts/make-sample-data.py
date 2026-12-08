#!/usr/bin/env python3
"""Create the small three-product sample from the lecturer's supplied source folder.
The source workbooks/exports are read only; the script writes only sample_data/.
"""
from pathlib import Path
import argparse, csv, shutil

parser=argparse.ArgumentParser()
parser.add_argument('lecturer_root',help='Path to extracted Capstone1_student folder')
parser.add_argument('--out',default='sample_data')
parser.add_argument('--products',default='200001,200004,200005')
a=parser.parse_args()
src=Path(a.lecturer_root).resolve(); out=Path(a.out).resolve(); products={x.strip().lstrip('0') for x in a.products.split(',') if x.strip()}
exports=src/'exports'; company=src/'company_files'
for d in [out/'exports',out/'company_files'/'Old Product Bom',out/'company_files'/'price_lists']:
 d.mkdir(parents=True,exist_ok=True)

def read_semicolon(path,header_prefix):
 lines=path.read_text(encoding='utf-8-sig').splitlines()
 idx=next(i for i,x in enumerate(lines) if x.startswith(header_prefix))
 return lines,idx

def fields(line): return next(csv.reader([line],delimiter=';'))
# Select BOM rows and material IDs.
bom_lines,bom_idx=read_semicolon(exports/'SAP_EXPORT_BOM.csv','Product;')
bom_selected=[]; material_ids=set()
for i,line in enumerate(bom_lines[bom_idx+2:],bom_idx+2):
 if not line.strip(): continue
 row=fields(line)
 if len(row)>3 and row[0].strip().lstrip('0') in products:
  bom_selected.append(line); material_ids.add(row[3].strip().lstrip('0'))
# Include matching costed BOM rows.
for name,prefix in [('SAP_EXPORT_BOM.csv','Product;'),('SAP_EXPORT_COSTED_BOM.csv','Product;')]:
 lines,idx=read_semicolon(exports/name,prefix)
 selected=[]
 for line in lines[idx+2:]:
  if not line.strip(): continue
  row=fields(line)
  if len(row)>3 and row[0].strip().lstrip('0') in products:selected.append(line)
 (out/'exports'/name).write_text('\n'.join(lines[:idx+2]+selected)+'\n',encoding='utf-8')
# Supplier conditions for all materials used by the selected products.
cond_lines,cond_idx=read_semicolon(exports/'SAP_EXPORT_PRICE_CONDITIONS.csv','Vendor;')
cond_selected=[]; supplier_ids=set()
for line in cond_lines[cond_idx+2:]:
 if not line.strip():continue
 row=fields(line)
 if len(row)>2 and row[2].strip().lstrip('0') in material_ids:
  cond_selected.append(line);supplier_ids.add(row[0].strip().lstrip('0'))
(out/'exports'/'SAP_EXPORT_PRICE_CONDITIONS.csv').write_text('\n'.join(cond_lines[:cond_idx+2]+cond_selected)+'\n',encoding='utf-8')
# Tab-separated SE16 exports; preserve header and keep relevant records.
def filter_tab(filename,header_key,keep):
 p=exports/filename;lines=p.read_text(encoding='utf-8-sig').splitlines();idx=next(i for i,x in enumerate(lines) if x.strip().startswith(header_key))
 result=lines[:idx+1]
 for line in lines[idx+1:]:
  if not line.strip():continue
  first=line.split('\t',1)[0].strip()
  if keep(first):result.append(line)
 (out/'exports'/filename).write_text('\n'.join(result)+'\n',encoding='utf-8')
filter_tab('SE16_MARA.txt','MATNR',lambda x:x.lstrip('0') in material_ids)
filter_tab('SE16_LFA1.txt','LIFNR',lambda x:x.lstrip('0') in supplier_ids)
shutil.copy2(exports/'SE16_TCURR.txt',out/'exports'/'SE16_TCURR.txt')
# Old BOM workbooks and price-list workbooks only for the included components.
for f in (company/'Old Product Bom').glob('*.xlsx'):
 import re
 m=re.search(r'_(200\d{3})_',f.name)
 if m and m.group(1) in products:shutil.copy2(f,out/'company_files'/'Old Product Bom'/f.name)
for f in (company/'price_lists').glob('*.xlsx'):
 m=re.search(r'PriceList_(\d+)_',f.name)
 if m and m.group(1).lstrip('0') in material_ids:shutil.copy2(f,out/'company_files'/'price_lists'/f.name)
readme=f'''# Sample data\n\nThis sample was generated from the lecturer-provided fictional training dataset by `scripts/make-sample-data.py`.\nIt contains finished products {', '.join(sorted(products))}, their SAP BOM and costed BOM rows, the related supplier/material price conditions, required master data, exchange rates, three FY2025 Old Product BOM workbooks, and matching price-list workbooks.\n\nThe files are read-only inputs. The importer does not connect to or modify the legacy SAP database. The sample is deliberately limited to three products and is not the full source dataset.\n'''
(out/'README.md').write_text(readme,encoding='utf-8')
print(f'Created sample at {out}; products={len(products)}, materials={len(material_ids)}, suppliers={len(supplier_ids)}')
