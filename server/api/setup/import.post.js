import { readMultipartFormData,createError,getHeader } from 'h3';
import { mkdirSync,mkdtempSync,writeFileSync,rmSync,statSync } from 'node:fs';
import { dirname,join,resolve,relative,isAbsolute } from 'node:path';
import { getDb } from '../../utils/db.js';
import { importData } from '../../utils/importer.js';
import { assertLocalSetup,rateLimit } from '../../utils/http.js';

const MAX_BYTES=10*1024*1024,MAX_FILES=1000;
function relativeUnderRoot(value,rootName){
  const normal=String(value||'').replaceAll('\\','/');if(normal.startsWith('/')||normal.includes('..'))throw createError({statusCode:422,statusMessage:'The selected folder contains an unsafe file path.'});
  const parts=normal.split('/').filter(Boolean),index=parts.findIndex(x=>x.toLowerCase()===rootName.toLowerCase());if(index<0||index===parts.length-1)throw createError({statusCode:422,statusMessage:`Select the ${rootName} folder itself, not its parent folder.`});
  const rel=parts.slice(index+1).join('/');if(!rel||isAbsolute(rel)||rel.split('/').some(x=>x==='..'))throw createError({statusCode:422,statusMessage:'Invalid selected file path.'});return rel;
}
export default defineEventHandler(async(event)=>{
  assertLocalSetup(event);
  if(getDb().prepare("SELECT 1 FROM users WHERE role='administrator' AND active=1 LIMIT 1").get())throw createError({statusCode:403,statusMessage:'Initial setup is already complete.'});
  rateLimit(event,'setup-folder-import',2,60*60*1000);
  const contentLength=Number(getHeader(event,'content-length')||0);if(contentLength>MAX_BYTES)throw createError({statusCode:413,statusMessage:'The selected folders exceed the 10 MB upload limit.'});
  const parts=await readMultipartFormData(event)||[],manifestPart=parts.find(x=>x.name==='manifest');if(!manifestPart)throw createError({statusCode:400,statusMessage:'Folder upload manifest is missing.'});
  let manifest;try{manifest=JSON.parse(Buffer.from(manifestPart.data).toString('utf8'));}catch{throw createError({statusCode:400,statusMessage:'Folder upload manifest is invalid.'});}
  const exportParts=parts.filter(x=>x.name==='exportsFiles'),companyParts=parts.filter(x=>x.name==='companyFiles');
  if(!Array.isArray(manifest.exports)||!Array.isArray(manifest.company)||manifest.exports.length!==exportParts.length||manifest.company.length!==companyParts.length||exportParts.length+companyParts.length>MAX_FILES)throw createError({statusCode:422,statusMessage:'The selected folder file list is incomplete or too large.'});
  const totalBytes=[...exportParts,...companyParts].reduce((n,x)=>n+(x.data?.length||0),0);if(totalBytes>MAX_BYTES)throw createError({statusCode:413,statusMessage:'The selected folders exceed the 10 MB upload limit.'});
  const dbPath=resolve(process.env.APP_DB_PATH||'./data/app.sqlite'),dataDir=dirname(dbPath);mkdirSync(dataDir,{recursive:true});const stage=mkdtempSync(join(dataDir,'scenario2-import-')),exportsDir=join(stage,'exports'),companyDir=join(stage,'company_files');mkdirSync(exportsDir,{recursive:true});mkdirSync(companyDir,{recursive:true});
  try{
    const writeGroup=(files,paths,rootName,targetRoot)=>{for(let i=0;i<files.length;i++){const part=files[i],original=paths[i],ext=original.toLowerCase().split('.').pop();if(!['csv','txt','xlsx'].includes(ext))continue;const rel=relativeUnderRoot(original,rootName),target=resolve(targetRoot,...rel.split('/'));const check=relative(targetRoot,target);if(check.startsWith('..')||isAbsolute(check))throw createError({statusCode:422,statusMessage:'Invalid file path in selected folder.'});mkdirSync(dirname(target),{recursive:true});writeFileSync(target,part.data,{flag:'w'});}};
    writeGroup(exportParts,manifest.exports,'exports',exportsDir);writeGroup(companyParts,manifest.company,'company_files',companyDir);
    const required=['SAP_EXPORT_BOM.csv','SAP_EXPORT_COSTED_BOM.csv','SAP_EXPORT_PRICE_CONDITIONS.csv','SE16_LFA1.txt','SE16_MARA.txt','SE16_TCURR.txt'];for(const f of required){if(!requireFile(exportsDir,f))throw createError({statusCode:422,statusMessage:`Required SAP export is missing: ${f}`});}
    if(!requireFolder(join(companyDir,'Old Product Bom')))throw createError({statusCode:422,statusMessage:'The company folder must contain an Old Product Bom subfolder with FY2025 workbooks.'});
    const result=await importData({exportsDir,companyDir}),canStart=!result.warnings.some(x=>x.severity==='error');return {ok:true,...result,canStart,uploadedBytes:totalBytes};
  }finally{rmSync(stage,{recursive:true,force:true});}
});
function requireFile(dir,name){try{return statSync(join(dir,name)).isFile();}catch{return false;}}
function requireFolder(dir){try{return statSync(dir).isDirectory();}catch{return false;}}
