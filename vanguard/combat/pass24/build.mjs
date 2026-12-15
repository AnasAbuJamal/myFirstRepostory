import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function aircraftCamera24(a,t,dt,prefs){
 const p=a.player;
 if(p.kind!=='plane'||!p.chase||prefs.reducedMotion||a.paused||a.finished||a.respawn||!Number.isFinite(dt)||dt<=0||dt>.2||!Number.isFinite(t.y)){a.airCamera24=null;return t;}
 let q=a.airCamera24;
 if(!q||Math.abs(q.target-t.y)>20){a.airCamera24={y:t.y,target:t.y};return t;}
 q.y+=(t.y-q.y)*(1-Math.exp(-12*dt));q.y=Math.max(t.y-2,Math.min(t.y+2,q.y));q.target=t.y;
 return {x:t.x,y:q.y,z:t.z};
}
`;
replace('function groundCamera20(a,t,dt,prefs){',helper+'function groundCamera20(a,t,dt,prefs){');
replace('cam.position.copy(groundCamera20(a,target20,elapsedFrame,prefs09));','target20.y=aircraftCamera24(a,target20,elapsedFrame,prefs09).y;cam.position.copy(groundCamera20(a,target20,elapsedFrame,prefs09));');
replace('if(p.chase){const target20=', 'if(!p.chase)a.airCamera24=null;if(p.chase){const target20=');
replace('function resetCombat02(a){if(!a)return;a.camera20=null;','function resetCombat02(a){if(!a)return;a.camera20=null;a.airCamera24=null;');
replace('Reduce cosmetic viewmodel motion','Reduce cosmetic camera and model motion');
writeFileSync(output,s);console.log('Built '+output);
