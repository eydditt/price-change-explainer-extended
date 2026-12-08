import { spawn,spawnSync } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
const root=process.cwd(),tmp=mkdtempSync(path.join(os.tmpdir(),'pce-scenario2-test-')),dbPath=path.join(tmp,'test.sqlite'),settingsPath=path.join(tmp,'settings.json');
const npm=process.platform==='win32'?'npm.cmd':'npm';
const npmCli=process.env.npm_execpath;
function run(cmd,args,env={}){const r=spawnSync(cmd,args,{cwd:root,env:{...process.env,...env},stdio:'inherit',shell:process.platform==='win32'&&cmd.endsWith('.cmd')});if(r.status!==0)throw new Error(`${cmd} ${args.join(' ')} failed with exit code ${r.status}`);}
function runNpm(args,env={}){if(npmCli)run(process.execPath,[npmCli,...args],env);else run(npm,args,env);}
async function freePort(){const s=net.createServer();await new Promise((resolve,reject)=>s.once('error',reject).listen(0,'127.0.0.1',resolve));const port=s.address().port;await new Promise(resolve=>s.close(resolve));return port;}
let server,logs='';
try{
  console.log('\n[1/5] Offline unit and SQLite integration tests');
  const files=['tests/unit/domain.test.mjs','tests/unit/db-costing.test.mjs','tests/unit/backup.test.mjs','tests/unit/ai-safety.test.mjs','tests/unit/csv.test.mjs','tests/unit/transaction.test.mjs','tests/unit/importer.test.mjs'];run(process.execPath,['--test',...files]);
  console.log('\n[2/5] Nuxt production build');runNpm(['run','build']);
  const dbEnv={APP_DB_PATH:dbPath,APP_SETTINGS_PATH:settingsPath,APP_TIME_ZONE:'Asia/Kuala_Lumpur'};
  console.log('\n[3/5] Import limited sample and verify current-cost reproduction');
  run(process.execPath,['scripts/import-data.mjs','--exports','sample_data/exports','--company','sample_data/company_files'],dbEnv);
  run(process.execPath,['scripts/verify-import.mjs'],dbEnv);
  console.log('\n[4/5] Seed local-only test users and start production server');
  run(process.execPath,['scripts/seed-demo.mjs'],{...dbEnv,DEMO_MODE:'true',NODE_ENV:'test'});
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  server=spawn(process.execPath,['.output/server/index.mjs'],{cwd:root,env:{...process.env,...dbEnv,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),APP_COOKIE_SECURE:'false',APP_TRUST_PROXY:'false',APP_LARGE_CHANGE_PERCENT:'30'},stdio:['ignore','pipe','pipe']});
  server.stdout.on('data',x=>{logs+=x.toString();if(logs.length>12000)logs=logs.slice(-12000);});server.stderr.on('data',x=>{logs+=x.toString();if(logs.length>12000)logs=logs.slice(-12000);});
  let healthy=false;for(let i=0;i<50;i++){if(server.exitCode!==null)break;try{const r=await fetch(`${base}/api/health`);if(r.ok){healthy=true;break;}}catch { /* The server may not be ready yet; retry on the next poll. */ }await delay(400);}
  if(!healthy)throw new Error(`Production server did not become healthy.\n${logs}`);
  console.log('\n[5/5] Main supplier → manager → procurement end-to-end test');
  run(process.execPath,['--test','tests/e2e/flow.test.mjs'],{E2E_BASE_URL:base});
  console.log('\nALL AUTOMATED TESTS PASSED: unit, SQLite integration, production build, sample import and HTTP end-to-end.');
}catch(error){console.error('\nTEST RUN FAILED:',error.message);if(logs)console.error(logs);process.exitCode=1;}
finally{
  if(server&&!server.killed){server.kill('SIGTERM');await Promise.race([new Promise(resolve=>server.once('exit',resolve)),delay(3000)]);if(server.exitCode===null)server.kill();}
  rmSync(tmp,{recursive:true,force:true});
}
