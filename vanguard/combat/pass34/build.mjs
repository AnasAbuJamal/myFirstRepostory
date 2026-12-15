import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function refreshPreferenceForm34(get,p,status){
 const values=[['g54sensitivity09','value',String(p.sensitivity)],['g54fov09','value',String(p.fov)],['g54invert09','checked',p.invertY],['g54motion09','checked',p.reducedMotion],['g54sensitivityValue09','textContent',p.sensitivity.toFixed(2)+'×'],['g54fovValue09','textContent',p.fov+'°'],['g54storage32','textContent',status]];
 let writes=0;for(const [id,key,value] of values){const el=get(id);if(el&&el[key]!==value){el[key]=value;writes++;}}return writes;
}
`;
replace('function cameraPanel09(c){',helper+'function cameraPanel09(c){');
replace("get('g54sensitivityValue09').textContent=p.sensitivity.toFixed(2)+'×';get('g54fovValue09').textContent=p.fov+'°';get('g54storage32').textContent=preferenceStatus32();};","refreshPreferenceForm34(get,p,preferenceStatus32());};");
replace("get('g54reset09').addEventListener('click',()=>{saveCamera09(null);cameraPanel09(c);get('g54reset09').focus();});","get('g54reset09').addEventListener('click',()=>{const p=saveCamera09(null);refreshPreferenceForm34(get,p,preferenceStatus32());get('g54reset09').focus();});");
writeFileSync(output,s);console.log('Built '+output);
