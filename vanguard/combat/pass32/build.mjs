import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function preferenceWrite32(storage,value){try{storage().setItem('lumenvale.camera.v1',JSON.stringify(value));return true;}catch{return false;}}
let preferenceSaved32=null;
function preferenceStatus32(){return preferenceSaved32===true?'Camera preferences saved on this browser.':preferenceSaved32===false?'Storage unavailable. Changes apply to this page only.':'Camera changes are saved locally when storage allows.';}
`;
replace('function saveCamera09(raw){cameraPrefs09=normalizeCamera09(raw);try{localStorage.setItem(\'lumenvale.camera.v1\',JSON.stringify(cameraPrefs09));}catch{}return cameraPrefs09;}',helper+"function saveCamera09(raw){cameraPrefs09=normalizeCamera09(raw);preferenceSaved32=preferenceWrite32(()=>localStorage,cameraPrefs09);return cameraPrefs09;}");
replace('Adjust viewing comfort. Your settings are remembered on this browser when storage is available.</p>','Adjust viewing comfort.</p><p id="g54storage32" role="status" aria-live="polite" style="font-size:12px;color:#b8d9cb">${preferenceStatus32()}</p>');
replace("get('g54fovValue09').textContent=p.fov+'°';};","get('g54fovValue09').textContent=p.fov+'°';get('g54storage32').textContent=preferenceStatus32();};");
replace('<small>VANGUARD · TRIAL SANDBOX</small>','<small>VANGUARD · TRIAL SANDBOX</small><small id="campaignStorage32" style="letter-spacing:.3px;margin-top:4px;color:#f5d89e">Campaign resets on reload</small>');
writeFileSync(output,s);console.log('Built '+output);
