import fs from 'node:fs';
import path from 'node:path';
let cached={mtime:0,data:{}};
export function settingsPath(){return path.resolve(process.env.APP_SETTINGS_PATH||'./data/settings.json');}
export function readSettings(){const p=settingsPath();try{const st=fs.statSync(p);if(st.mtimeMs!==cached.mtime){cached={mtime:st.mtimeMs,data:JSON.parse(fs.readFileSync(p,'utf8'))};}}catch{cached={mtime:0,data:{}};}return cached.data;}
export function getSetting(name,fallback=''){const env=process.env[name];if(env!==undefined&&String(env).trim()!=='')return env;const value=readSettings()[name];return value===undefined||String(value).trim()===''?fallback:value;}
export function saveSettings(values){const p=settingsPath();fs.mkdirSync(path.dirname(p),{recursive:true});const current=readSettings();const next={...current,...values};fs.writeFileSync(p,JSON.stringify(next,null,2),{mode:0o600});if(process.platform!=='win32')fs.chmodSync(p,0o600);cached={mtime:0,data:{}};return p;}
