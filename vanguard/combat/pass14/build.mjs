import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function syncNpcVisual14(u,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.2)return;
 const q=u.visual14||(u.visual14={state:'idle',blend:0,phase:Number.isFinite(u.phase)?u.phase:0});
 const active=Number.isFinite(u.hp)&&u.hp>0;u.mesh.visible=active;
 if(!active){q.state='inactive';q.blend=0;for(const leg of u.legs)leg.rotation.x=0;return;}
 const distance=Math.hypot(u.pos.x-u.mesh.position.x,u.pos.z-u.mesh.position.z),moving=Number.isFinite(distance)&&distance/dt>.1;
 q.state=moving?'moving':'idle';
 if(u.kind==='foot'){
  q.blend+=((moving?1:0)-q.blend)*(1-Math.exp(-12*dt));if(q.blend<.001)q.blend=0;
  if(moving)q.phase=(q.phase+9*dt)%(Math.PI*2);
  for(let j=0;j<u.legs.length;j++)u.legs[j].rotation.x=q.blend?Math.sin(q.phase+j*Math.PI)*.5*q.blend:0;
 }
 u.mesh.position.copy(u.pos);
}
`;
replace('function tickGrand54(a,dt){',helper+'function tickGrand54(a,dt){');
replace('u.mesh.position.copy(u.pos);for(let [j,leg] of u.legs.entries())leg.rotation.x=moving?Math.sin(a.elapsed*9+u.phase+j*Math.PI)*.5:0;}','}\nfor(const u of a.units)syncNpcVisual14(u,dt);');
writeFileSync(output,s);console.log('Built '+output);
