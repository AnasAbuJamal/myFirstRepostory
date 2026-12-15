import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function groundCamera20(a,t,dt,prefs){
 const p=a.player,ground=p.kind==='tank'||p.kind==='cannon';
 if(!ground||!p.chase||prefs.reducedMotion||a.paused||a.finished||a.respawn||!Number.isFinite(dt)||dt<=0||dt>.2){a.camera20=null;return t;}
 let q=a.camera20;
 if(!q||q.kind!==p.kind||Math.hypot(q.tx-t.x,q.ty-t.y,q.tz-t.z)>30){a.camera20={kind:p.kind,x:t.x,y:t.y,z:t.z,tx:t.x,ty:t.y,tz:t.z};return a.camera20;}
 const k=1-Math.exp(-10*dt);q.x+=(t.x-q.x)*k;q.y+=(t.y-q.y)*k;q.z+=(t.z-q.z)*k;
 const dx=q.x-t.x,dy=q.y-t.y,dz=q.z-t.z,d=Math.hypot(dx,dy,dz);
 if(d>3){const m=3/d;q.x=t.x+dx*m;q.y=t.y+dy*m;q.z=t.z+dz*m;}
 q.tx=t.x;q.ty=t.y;q.tz=t.z;return q;
}
`;
replace('function frameGrand54(now,dt){',helper+'function frameGrand54(now,dt){');
replace("if(p.chase){cam.position.copy(p.pos).add(V(Math.sin(p.yaw)*(p.kind==='plane'?25:13),p.kind==='plane'?9:6,Math.cos(p.yaw)*(p.kind==='plane'?25:13)));", "if(p.chase){const target20=p.pos.clone().add(V(Math.sin(p.yaw)*(p.kind==='plane'?25:13),p.kind==='plane'?9:6,Math.cos(p.yaw)*(p.kind==='plane'?25:13)));cam.position.copy(groundCamera20(a,target20,elapsedFrame,prefs09));");
replace("}else{cam.position.copy(p.pos).add(V(0,p.kind==='foot'?(p.stance07?.eye??v.height):v.height,0));", "}else{a.camera20=null;cam.position.copy(p.pos).add(V(0,p.kind==='foot'?(p.stance07?.eye??v.height):v.height,0));");
replace('function resetCombat02(a){if(!a)return;', 'function resetCombat02(a){if(!a)return;a.camera20=null;');
writeFileSync(output,s);console.log('Built '+output);
