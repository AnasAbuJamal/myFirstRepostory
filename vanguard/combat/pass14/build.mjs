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
  for(let j=0;j<u.legs.length;j++){const leg=u.legs[j],wave=q.blend?Math.sin(q.phase+j*Math.PI)*q.blend:0,knee=leg.children?.find(o=>o.name.startsWith('knee')),arm=leg.parent?.getObjectByName?.(j===0?'armL51':'armR51');leg.rotation.x=wave*(knee?.43:.5);if(knee)knee.rotation.x=Math.max(0,-wave)*.38;if(arm)arm.rotation.x=-.35-wave*.22;}
 }
 u.mesh.position.copy(u.pos);
}
`;
replace('function tickGrand54(a,dt){',helper+'function tickGrand54(a,dt){');
const simple='u.mesh.position.copy(u.pos);for(let [j,leg] of u.legs.entries())leg.rotation.x=moving?Math.sin(a.elapsed*9+u.phase+j*Math.PI)*.5:0;}';
const articulated="u.mesh.position.copy(u.pos);for(let [j,leg] of u.legs.entries()){let phase=a.elapsed*9+u.phase+j*Math.PI,wave=moving?Math.sin(phase):0,knee=leg.children.find(o=>o.name.startsWith('knee'));leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,wave*.43,13,dt);if(knee)knee.rotation.x=THREE.MathUtils.damp(knee.rotation.x,moving?Math.max(0,-wave)*.38:0,14,dt);let arm=leg.parent.getObjectByName(j===0?'armL51':'armR51');if(arm)arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,-.35-wave*.22,12,dt);}}";
const variants=[simple,articulated].filter(a=>s.includes(a));assert.equal(variants.length,1,'Expected one supported NPC rig');replace(variants[0],'}\nfor(const u of a.units)syncNpcVisual14(u,dt);');
writeFileSync(output,s);console.log('Built '+output);
