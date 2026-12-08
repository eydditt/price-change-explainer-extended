import { importData } from '../server/utils/importer.js';
const args=process.argv.slice(2),value=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:null;};
try{
  const result=await importData({exportsDir:value('--exports')||'./sample_data/exports',companyDir:value('--company')||'./sample_data/company_files'});
  console.log('IMPORT COMPLETE');console.log(JSON.stringify(result,null,2));
  console.log('Source exports and workbooks were read only. The legacy SAP database was not accessed.');
}catch(error){console.error('IMPORT FAILED:',error.message);process.exitCode=1;}
