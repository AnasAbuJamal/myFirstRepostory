import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function clearMotion05(p){if(p)p.motion05={x:0,z:0};}
function walkCombat05(a,p,f,r,speed,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.2)return;
 if(!p.motion05)clearMotion05(p);
 let m=p.motion05,n=Math.max(1,Math.hypot(f,r)),tx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*speed/n,tz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*speed/n;
 const k=1-Math.exp(-(f||r?12:22)*dt);
 m.x+=(tx-m.x)*k;m.z+=(tz-m.z)*k;
 if(Math.abs(m.x)<.025)m.x=0;if(Math.abs(m.z)<.025)m.z=0;
 const ox=p.pos.x,oz=p.pos.z,dx=m.x*dt,dz=m.z*dt;
 move54(a,p.pos,dx,dz,.65);
 if(Math.abs(p.pos.x-ox-dx)>.001)m.x=0;
 if(Math.abs(p.pos.z-oz-dz)>.001)m.z=0;
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace('function resetCombat02(a){if(!a)return;inputCombat02(a).reset(a.keys);a.firing=false;}','function resetCombat02(a){if(!a)return;inputCombat02(a).reset(a.keys);a.firing=false;clearMotion05(a.player);}');
replace("p.kind=k;p.chase=k!=='foot';", "clearMotion05(p);p.kind=k;p.chase=k!=='foot';");
replace('p.pos.set(0,height54(0,440),440);p.hp=p.max;', 'p.pos.set(0,height54(0,440),440);clearMotion05(p);p.hp=p.max;');
replace("}else{move54(a,p.pos,(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*speed*dt/norm,(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*speed*dt/norm,p.kind==='foot'?.65:2.1);}","}else if(p.kind==='foot'){walkCombat05(a,p,f,r,speed,dt);}else{move54(a,p.pos,(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*speed*dt/norm,(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*speed*dt/norm,2.1);}");
replace('p.hp=0;a.respawn=4;', 'p.hp=0;clearMotion05(p);a.respawn=4;');
writeFileSync(output,s);console.log('Built '+output);
