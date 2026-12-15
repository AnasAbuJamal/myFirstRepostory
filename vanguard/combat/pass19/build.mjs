import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function driveGround19(a,p,f,r,speed,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.2||!Number.isFinite(speed)||speed<0||!Number.isFinite(f)||!Number.isFinite(r))return;
 const q=p.ground19||(p.ground19={x:0,z:0,speed:0}),n=Math.max(1,Math.hypot(f,r));
 const tx=(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*speed/n,tz=(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*speed/n;
 const dx=tx-q.x,dz=tz-q.z,dist=Math.hypot(dx,dz),rate=(f||r)?3:5,k=dist?Math.min(1,rate*speed*dt/dist):1;
 q.x+=dx*k;q.z+=dz*k;
 const ox=p.pos.x,oz=p.pos.z,mx=q.x*dt,mz=q.z*dt;move54(a,p.pos,mx,mz,2.1);
 if(Math.abs(p.pos.x-ox-mx)>.001)q.x=0;if(Math.abs(p.pos.z-oz-mz)>.001)q.z=0;
 q.speed=Math.hypot(p.pos.x-ox,p.pos.z-oz)/dt;
 if(q.speed<.00001)q.speed=0;
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace('function clearMotion05(p){if(p)p.motion05={x:0,z:0};}','function clearMotion05(p){if(p){p.motion05={x:0,z:0};p.ground19={x:0,z:0,speed:0};}}');
replace('}else{move54(a,p.pos,(-Math.sin(p.yaw)*f+Math.cos(p.yaw)*r)*speed*dt/norm,(-Math.cos(p.yaw)*f-Math.sin(p.yaw)*r)*speed*dt/norm,2.1);}', '}else{driveGround19(a,p,f,r,speed,dt);}');
replace('Frame cadence · sampling</small></div><div class="g54score">','Frame cadence · sampling</small><small id="g54groundSpeed19" hidden style="font-size:12px;font-weight:700;color:#d0e8db">Ground speed · 0 u/s</small></div><div class="g54score">');
replace("put54('weapon',p.kind==='foot'?'ENERGY CARBINE':classes54[p.kind].label.toUpperCase());", "put54('weapon',p.kind==='foot'?'ENERGY CARBINE':classes54[p.kind].label.toUpperCase());const speed19=G54('groundSpeed19'),ground19=p.kind==='tank'||p.kind==='cannon';speed19.hidden=!ground19;if(ground19)put54('groundSpeed19','Ground speed · '+Math.round(p.ground19?.speed??0)+' u/s');");
writeFileSync(output,s);console.log('Built '+output);
