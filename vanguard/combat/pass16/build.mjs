import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function npcRig16(u,q){
 let cached=q.rig16,legs=u.legs;
 if(cached&&cached.mesh===u.mesh&&cached.legs===legs&&cached.joints.length===legs.length){
  let valid=true;for(let j=0;j<legs.length;j++){const l=legs[j],r=cached.joints[j];if(r.leg!==l||r.parent!==l.parent||r.children!==l.children||r.childCount!==(l.children?.length??0)){valid=false;break;}}
  if(valid)return cached.joints;
 }
 const joints=legs.map((leg,j)=>({leg,parent:leg.parent,children:leg.children,childCount:leg.children?.length??0,knee:leg.children?.find(o=>o.name.startsWith('knee')),arm:leg.parent?.getObjectByName?.(j===0?'armL51':'armR51')}));
 q.rig16={mesh:u.mesh,legs,joints};return joints;
}
`;
replace('function syncNpcVisual14(u,dt){',helper+'function syncNpcVisual14(u,dt){');
replace("for(let j=0;j<u.legs.length;j++){const leg=u.legs[j],knee=leg.children?.find(o=>o.name.startsWith('knee')),arm=leg.parent?.getObjectByName?.(j===0?'armL51':'armR51');leg.rotation.x=0;if(knee)knee.rotation.x=0;if(arm)arm.rotation.x=-.35;}","for(const {leg,knee,arm} of npcRig16(u,q)){leg.rotation.x=0;if(knee)knee.rotation.x=0;if(arm)arm.rotation.x=-.35;}");
replace("for(let j=0;j<u.legs.length;j++){const leg=u.legs[j],wave=q.blend?Math.sin(q.phase+j*Math.PI)*q.blend:0,knee=leg.children?.find(o=>o.name.startsWith('knee')),arm=leg.parent?.getObjectByName?.(j===0?'armL51':'armR51');leg.rotation.x=wave*(knee?.43:.5);if(knee)knee.rotation.x=Math.max(0,-wave)*.38;if(arm)arm.rotation.x=-.35-wave*.22;}","const joints=npcRig16(u,q);for(let j=0;j<joints.length;j++){const {leg,knee,arm}=joints[j],wave=q.blend?Math.sin(q.phase+j*Math.PI)*q.blend:0;leg.rotation.x=wave*(knee?.43:.5);if(knee)knee.rotation.x=Math.max(0,-wave)*.38;if(arm)arm.rotation.x=-.35-wave*.22;}");
replace('valid=[u.pos.x,u.pos.y,u.pos.z].every(Number.isFinite)','valid=Number.isFinite(u.pos.x)&&Number.isFinite(u.pos.y)&&Number.isFinite(u.pos.z)');
writeFileSync(output,s);console.log('Built '+output);
