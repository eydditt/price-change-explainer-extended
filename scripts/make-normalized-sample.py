#!/usr/bin/env python3
"""Build sample_data/normalized.json from the lecturer's original training files."""
from pathlib import Path
import csv, json, re, datetime, argparse
import openpyxl
p=argparse.ArgumentParser();p.add_argument('lecturer_root');p.add_argument('--out',default='sample_data/normalized.json');p.add_argument('--products',default='200001,200004,200005');a=p.parse_args()
src=Path(a.lecturer_root);out=Path(a.out);wanted={x.strip().lstrip('0') for x in a.products.split(',')}
def norm(x):return str(x or '').strip().lstrip('0') or '0'
def dte(x):
 s=str(x or '').strip()
 if re.fullmatch(r'\d{2}\.\d{2}\.\d{4}',s):return datetime.datetime.strptime(s,'%d.%m.%Y').date().isoformat()
 return s
def readsemi(path,prefix):
 lines=path.read_text(encoding='utf-8-sig').splitlines();i=next(i for i,x in enumerate(lines) if x.startswith(prefix));heads=next(csv.reader([lines[i]],delimiter=';'));rows=[]
 for n,line in enumerate(lines[i+2:],i+3):
  if line.strip():
   vals=next(csv.reader([line],delimiter=';'))
   if len(vals)>=len(heads):rows.append((dict(zip(heads,[v.strip() for v in vals])),n))
 return rows
def readtab(path,head):
 lines=path.read_text(encoding='utf-8-sig').splitlines();i=next(i for i,x in enumerate(lines) if x.strip().startswith(head));heads=[x.strip() for x in lines[i].split('\t')];rows=[]
 for n,line in enumerate(lines[i+1:],i+2):
  vals=line.split('\t')
  if len(vals)>=len(heads) and vals[0].strip() and not re.fullmatch(r'[-\s]+',vals[0]):rows.append((dict(zip(heads,[x.strip() for x in vals])),n))
 return rows
exports=src/'exports';company=src/'company_files'
bom=[(v,n) for v,n in readsemi(exports/'SAP_EXPORT_BOM.csv','Product;') if norm(v['Product']) in wanted]
matids={norm(v['Component']) for v,n in bom}
cond=[(v,n) for v,n in readsemi(exports/'SAP_EXPORT_PRICE_CONDITIONS.csv','Vendor;') if norm(v['Material']) in matids]
vendids={norm(v['Vendor']) for v,n in cond}
products={};bomout=[]
cost={(norm(v['Product']),v['Item'].strip(),norm(v['Component'])):v for v,n in readsemi(exports/'SAP_EXPORT_COSTED_BOM.csv','Product;') if norm(v['Product']) in wanted}
for v,n in bom:
 pid,mid=norm(v['Product']),norm(v['Component']);products[pid]={'id':pid,'description':v['Product description'].strip(),'plant':'1000','sourceRef':f'SAP_EXPORT_BOM.csv:{n}'}
 c=cost[(pid,v['Item'].strip(),mid)]
 bomout.append({'productId':pid,'itemNo':v['Item'].strip(),'materialId':mid,'qty':v['Qty'].replace(',','.'),'uom':v['UoM'],'currentUnitCostMyr':c['Unit cost'].replace(',','.'),'currentValueMyr':c['Value'].replace(',','.'),'validFrom':dte(v['Valid from']),'sourceRef':f'SAP_EXPORT_BOM.csv:{n};SAP_EXPORT_COSTED_BOM.csv'})
suppliers=[]
for v,n in readtab(exports/'SE16_LFA1.txt','LIFNR'):
 sid=norm(v['LIFNR'])
 if sid in vendids:suppliers.append({'id':sid,'name':v['NAME1'],'country':v['LAND1'],'city':v['ORT01'],'currency':v['WAERS'],'sapKnown':1,'sourceRef':f'SE16_LFA1.txt:{n}'})
materials=[]
for v,n in readtab(exports/'SE16_MARA.txt','MATNR'):
 mid=norm(v['MATNR'])
 if mid in matids:materials.append({'id':mid,'description':v['MAKTX'],'group':v['MATKL'],'uom':v['MEINS'],'sapKnown':1,'sourceRef':f'SE16_MARA.txt:{n}'})
fx=[]
for v,n in readtab(exports/'SE16_TCURR.txt','KURST'):
 if v['TCURR']!='MYR':continue
 ds=str(99999999-int(v['GDATU'])).zfill(8);fx.append({'currency':v['FCURR'],'validFrom':f'{ds[:4]}-{ds[4:6]}-{ds[6:]}','rateToMyr':v['UKURS'].replace(',','.'),'sourceRef':f'SE16_TCURR.txt:{n}'})
asof='2026-12-01';pairs={}
for v,n in cond:
 sid,mid=norm(v['Vendor']),norm(v['Material']);entry={'supplierId':sid,'materialId':mid,'price':v['Net price'].replace(',','.'),'currency':v['Crcy'],'pricePer':int(float(v['Per'] or 1)),'uom':v['UoM'],'validFrom':dte(v['Valid from']),'validTo':dte(v['Valid to']),'line':n};pairs.setdefault((sid,mid),[]).append(entry)
sm=[]
for (sid,mid),items in pairs.items():
 valid=[x for x in items if x['validFrom']<=asof<=x['validTo']];prior=[x for x in items if x['validFrom']<=asof];chosen=sorted(valid or prior or items,key=lambda x:x['validFrom'],reverse=True)[0]
 sm.append({**chosen,'isActive':1 if valid else 0,'sourceRef':f"SAP_EXPORT_PRICE_CONDITIONS.csv:{chosen['line']}"})
old=[]
for f in (company/'Old Product Bom').glob('*.xlsx'):
 m=re.search(r'_(200\d{3})_',f.name)
 if not m or m.group(1) not in wanted:continue
 wb=openpyxl.load_workbook(f,data_only=True,read_only=True);ws=wb['Costing FY2025']
 for i,row in enumerate(ws.iter_rows(values_only=True),1):
  if i<9 or len(row)<13 or not row[1] or not row[0] or not re.fullmatch(r'\d+',str(row[0]).strip()):continue
  fmt=lambda x:format(float(x or 0),'.6f').rstrip('0').rstrip('.') or '0'
  old.append({'productId':m.group(1),'itemNo':str(row[0]).strip(),'materialId':norm(row[1]),'description':str(row[2] or row[1]).strip(),'qty':fmt(row[3]),'uom':str(row[4] or 'EA'),'oldUnitCostMyr':fmt(row[11]),'oldExtCostMyr':fmt(row[12]),'sourceRef':f'{f.name}:Costing FY2025!A{i}:N{i}'})
obj={'asOfDate':asof,'suppliers':suppliers,'materials':materials,'products':list(products.values()),'fxRates':fx,'supplierMaterials':sm,'bomLines':bomout,'oldBomLines':old}
out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:len(v) if isinstance(v,list) else v for k,v in obj.items()},indent=2))
