import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function resetNpcPose15(u,q,state){
 q.state=state;q.blend=0;q.phase=Number.isFinite(u.phase)?u.phase:0;
 for(let j=0;j<u.legs.length;j++){const leg=u.legs[j],knee=leg.children?.find(o=>o.name.startsWith('knee')),arm=leg.parent?.getObjectByName?.(j===0?'armL51':'armR51');leg.rotation.x=0;if(knee)knee.rotation.x=0;if(arm)arm.rotation.x=-.35;}
}
`;
replace('function syncNpcVisual14(u,dt){',helper+'function syncNpcVisual14(u,dt){');
replace("const active=Number.isFinite(u.hp)&&u.hp>0;u.mesh.visible=active;\n if(!active){q.state='inactive';q.blend=0;for(const leg of u.legs)leg.rotation.x=0;return;}",`const active=Number.isFinite(u.hp)&&u.hp>0,valid=[u.pos.x,u.pos.y,u.pos.z].every(Number.isFinite);u.mesh.visible=active&&valid;
 if(!active||!valid){const state=active?'invalid':'inactive';if(q.state!==state)resetNpcPose15(u,q,state);return;}
 if(q.state==='inactive'||q.state==='invalid'){resetNpcPose15(u,q,'idle');u.mesh.position.copy(u.pos);return;}`);
writeFileSync(output,s);console.log('Built '+output);
