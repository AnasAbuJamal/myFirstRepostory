import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function resetStance07(p){p.stance07={eye:1.8,crouched:false};}
function stanceCombat07(p,held,speed,dt){
 if(!p.stance07)resetStance07(p);const q=p.stance07;
 q.crouched=!!held&&!!p.vertical06?.grounded;
 const target=q.crouched?1.15:1.8;
 q.eye+=(target-q.eye)*(1-Math.exp(-14*dt));
 return q.crouched?Math.min(speed,19)*.55:speed;
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace('clearMotion05(p);resetVertical06(p);p.kind=k;', 'resetCombat02(a);resetVertical06(p);resetStance07(p);p.kind=k;');
replace('clearMotion05(p);resetVertical06(p);p.hp=p.max;', 'clearMotion05(p);resetVertical06(p);resetStance07(p);p.hp=p.max;');
replace("const oldY=p.pos.y;walkCombat05(a,p,f,r,speed,dt);stepVertical06(p,oldY,a.keys[' '],dt);","const oldY=p.pos.y;speed=stanceCombat07(p,a.keys.c,speed,dt);walkCombat05(a,p,f,r,speed,dt);stepVertical06(p,oldY,a.keys[' '],dt);");
replace('}else{cam.position.copy(p.pos).add(V(0,v.height,0));cam.rotation.set(p.pitch,p.yaw,0,\'YXZ\');}', '}else{cam.position.copy(p.pos).add(V(0,p.kind===\'foot\'?(p.stance07?.eye??v.height):v.height,0));cam.rotation.set(p.pitch,p.yaw,0,\'YXZ\');}');
replace('<span><kbd>Space / C</kbd> Jump / aircraft climb &amp; descend</span>','<span><kbd>Space / C</kbd> Jump / crouch (foot); climb / descend (air)</span>');
replace('WASD move · Mouse aim · Click fire · Shift boost · R recharge · M map','WASD move · Mouse aim · Click fire · Shift boost · Space jump / C crouch (foot) · R recharge · M map');
writeFileSync(output,s);console.log('Built '+output);
