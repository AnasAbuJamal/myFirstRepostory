import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function writeNpcPose17(q,joint,value){if(!joint)return;if(joint.rotation.x===value){q.skipped17++;return;}joint.rotation.x=value;q.writes17++;}
function syncNpcPosition17(u){const p=u.mesh.position,t=u.pos;if(p.x!==t.x||p.y!==t.y||p.z!==t.z)p.copy(t);}
`;
replace('function npcRig16(u,q){',helper+'function npcRig16(u,q){');
replace('for(const {leg,knee,arm} of npcRig16(u,q)){leg.rotation.x=0;if(knee)knee.rotation.x=0;if(arm)arm.rotation.x=-.35;}','for(const {leg,knee,arm} of npcRig16(u,q)){writeNpcPose17(q,leg,0);writeNpcPose17(q,knee,0);writeNpcPose17(q,arm,-.35);}');
replace("const active=Number.isFinite(u.hp)&&u.hp>0,valid=Number.isFinite(u.pos.x)","q.writes17=0;q.skipped17=0;\n const active=Number.isFinite(u.hp)&&u.hp>0,valid=Number.isFinite(u.pos.x)");
replace("resetNpcPose15(u,q,'idle');u.mesh.position.copy(u.pos);return;","resetNpcPose15(u,q,'idle');syncNpcPosition17(u);return;");
replace('leg.rotation.x=wave*(knee?.43:.5);if(knee)knee.rotation.x=Math.max(0,-wave)*.38;if(arm)arm.rotation.x=-.35-wave*.22;','writeNpcPose17(q,leg,wave*(knee?.43:.5));writeNpcPose17(q,knee,Math.max(0,-wave)*.38);writeNpcPose17(q,arm,-.35-wave*.22);');
replace(' u.mesh.position.copy(u.pos);\n}\nfunction tickGrand54(a,dt){',' syncNpcPosition17(u);\n}\nfunction tickGrand54(a,dt){');
replace('<span id="g54place"></span>','<span id="g54place"></span><small id="g54visualDiag17" hidden style="font-size:10px;letter-spacing:.25px;color:#b8d9cb" title="Joint assignments in the most recent simulation step">Visual diagnostics</small>');
replace('function hud54(a){if(!a||!ui54)return;let p=a.player;',`function hud54(a){if(!a||!ui54)return;let p=a.player;const diag17=G54('visualDiag17');diag17.hidden=!a.practice;if(a.practice){let writes=0,skips=0;for(const u of a.units){writes+=u.visual14?.writes17??0;skips+=u.visual14?.skipped17??0;}const message='Visuals · '+writes+' joint updates / '+skips+' unchanged';if(diag17.textContent!==message)diag17.textContent=message;}`);
writeFileSync(output,s);console.log('Built '+output);
