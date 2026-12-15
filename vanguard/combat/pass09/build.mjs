import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function normalizeCamera09(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const bounded=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
 return {sensitivity:bounded(r.sensitivity,1,.5,2),fov:bounded(r.fov,68,60,95),invertY:r.invertY===true,reducedMotion:r.reducedMotion===true};
}
let cameraPrefs09;
function preferences09(){if(!cameraPrefs09){let raw=null;try{raw=JSON.parse(localStorage.getItem('lumenvale.camera.v1'));}catch{}cameraPrefs09=normalizeCamera09(raw);}return cameraPrefs09;}
function saveCamera09(raw){cameraPrefs09=normalizeCamera09(raw);try{localStorage.setItem('lumenvale.camera.v1',JSON.stringify(cameraPrefs09));}catch{}return cameraPrefs09;}
function cameraFov09(kind,q){return q.fov+(kind==='plane'?8:0);}
function lookCamera09(p,dx,dy,q){if(!Number.isFinite(dx)||!Number.isFinite(dy))return;p.yaw-=dx*.0024*q.sensitivity;p.pitch=Math.max(-1.4,Math.min(1.4,p.pitch-dy*.0024*q.sensitivity*(q.invertY?-1:1)));}
function cameraPanel09(c){const q=preferences09();c.innerHTML=\`<small>PLAYER PREFERENCES</small><h2>Camera &amp; accessibility</h2><p>Adjust viewing comfort. Your settings are remembered on this browser when storage is available.</p><div style="display:grid;gap:14px;text-align:left;margin:16px 0"><label for="g54sensitivity09">Mouse sensitivity <output id="g54sensitivityValue09">\${q.sensitivity.toFixed(2)}×</output></label><input type="range" id="g54sensitivity09" min="0.5" max="2" step="0.05" value="\${q.sensitivity}" style="width:100%"><label for="g54fov09">Field of view (vertical) <output id="g54fovValue09">\${q.fov}°</output></label><input type="range" id="g54fov09" min="60" max="95" step="1" value="\${q.fov}" style="width:100%"><label><input type="checkbox" id="g54invert09" \${q.invertY?'checked':''}> Invert vertical mouse look</label><label><input type="checkbox" id="g54motion09" \${q.reducedMotion?'checked':''}> Reduce cosmetic viewmodel motion</label></div><div class="g54cardactions"><button data-g54="pause" class="primary54">Back to pause</button><button id="g54reset09">Restore defaults</button><button data-g54="resume">Resume match</button></div>\`;
 const get=id=>c.querySelector('#'+id),update=()=>{const p=saveCamera09({sensitivity:Number(get('g54sensitivity09').value),fov:Number(get('g54fov09').value),invertY:get('g54invert09').checked,reducedMotion:get('g54motion09').checked});get('g54sensitivityValue09').textContent=p.sensitivity.toFixed(2)+'×';get('g54fovValue09').textContent=p.fov+'°';};
 for(const id of ['g54sensitivity09','g54fov09','g54invert09','g54motion09'])get(id).addEventListener('input',update);
 get('g54reset09').addEventListener('click',()=>{saveCamera09(null);cameraPanel09(c);get('g54reset09').focus();});
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace('p.yaw-=e.movementX*.0024;p.pitch=clamp(p.pitch-e.movementY*.0024,-1.40,1.40);','lookCamera09(p,e.movementX,e.movementY,preferences09());');
replace("cam.fov=p.kind==='plane'?76:68;cam.updateProjectionMatrix();","const prefs09=preferences09(),fov09=cameraFov09(p.kind,prefs09);if(cam.fov!==fov09){cam.fov=fov09;cam.updateProjectionMatrix();}");
replace("a.firing&&!p.chase?`translateY(${Math.sin(now*.08)*3}px)`:'none'","a.firing&&!p.chase&&!prefs09.reducedMotion?`translateY(${Math.sin(now*.08)*3}px)`:'none'");
replace("c.className='g54card';if(kind==='result')","c.className='g54card';if(kind==='settings'){cameraPanel09(c);return;}if(kind==='result')");
replace('<button data-g54="map">Battle map</button><button data-g54="leave">','<button data-g54="map">Battle map</button><button data-g54="settings">Camera settings</button><button data-g54="leave">');
replace("else if(k==='pause'||k==='help')","else if(k==='settings'){overlay54('settings');}else if(k==='pause'||k==='help')");
writeFileSync(output,s);console.log('Built '+output);
