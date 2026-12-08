import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(),errors=[],warnings=[];
const ignored=['.git','node_modules','.nuxt','.output','data','coverage','installer/output','installer/windows/payload'];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name),rel=path.relative(root,full).replaceAll('\\','/');if(ignored.some(x=>rel===x||rel.startsWith(`${x}/`)))continue;if(entry.isDirectory())walk(full);else if(entry.isFile()){
  if(entry.name==='.env'||entry.name==='settings.json'||entry.name.endsWith('.sqlite')||entry.name.endsWith('.db')||entry.name.endsWith('.exe'))errors.push(`Forbidden file in source tree: ${rel}`);
  if(['.js','.mjs','.ts','.vue','.json','.md','.yml','.yaml','.ps1','.iss','.txt','.css'].includes(path.extname(entry.name).toLowerCase())){const text=fs.readFileSync(full,'utf8');if(/sk-[A-Za-z0-9_-]{20,}/.test(text))errors.push(`Possible API key pattern found in ${rel}`);}
}}}
walk(root);
const gitignore=fs.readFileSync(path.join(root,'.gitignore'),'utf8');for(const item of ['.env','*.sqlite','*.db','settings.json','*.exe','/exports/','/company_files/'])if(!gitignore.includes(item))errors.push(`.gitignore is missing ${item}`);
const sample=JSON.parse(fs.readFileSync(path.join(root,'sample_data/normalized.json'),'utf8'));if(sample.products.length>3)errors.push(`Public sample contains ${sample.products.length} products; maximum is 3.`);if(sample.products.length!==3)warnings.push(`Sample contains ${sample.products.length} products; expected 3 for the course demonstration.`);
if(!fs.existsSync(path.join(root,'package-lock.json')))warnings.push('package-lock.json is not present yet; run npm install on a network-enabled machine and commit the generated lock file.');
if(errors.length){console.error('SECURITY PREFLIGHT FAILED');for(const x of errors)console.error(`- ${x}`);process.exitCode=1;}else console.log('SECURITY PREFLIGHT PASSED');
for(const x of warnings)console.warn(`WARNING: ${x}`);
console.log(JSON.stringify({errors:errors.length,warnings:warnings.length,sampleProducts:sample.products.length,checks:['no .env / database / executable in source tree','no obvious sk- API key pattern','.gitignore coverage','public sample limited to three products']},null,2));
