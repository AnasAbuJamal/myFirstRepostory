import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function groundCamera20('),j=s.indexOf('function frameGrand54(',i);assert.ok(i>=0&&j>i,'ground chase camera controller missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const make=()=>({player:{kind:'tank',chase:true},paused:false,finished:false,respawn:0});const target=(x,y=6,z=13)=>({x,y,z});const q={reducedMotion:false};const snap=(a,t,dt=1/60,p=q)=>c.groundCamera20(a,t,dt,p);
let a=make();assert.equal(snap(a,target(0)).x,0);let v=snap(a,target(2));assert.ok(v.x>0&&v.x<2);assert.ok(Math.abs(v.x-2)<=3);
for(let n=0;n<120;n++)v=snap(a,target(2));assert.ok(Math.abs(v.x-2)<1e-6);
for(const hz of [30,60,144]){a=make();snap(a,target(0));for(let n=0;n<hz;n++)v=snap(a,target(2),1/hz);assert.ok(Math.abs(v.x-(2-2*Math.exp(-10)))<1e-8);}
a=make();snap(a,target(0));v=snap(a,target(20));assert.ok(Math.hypot(v.x-20,v.y-6,v.z-13)<=3.000001);assert.equal(snap(a,target(100)).x,100);
for(const prop of ['paused','finished','respawn']){a=make();snap(a,target(0));a[prop]=1;assert.equal(snap(a,target(2)).x,2);assert.equal(a.camera20,null);}
a=make();snap(a,target(0));assert.equal(snap(a,target(2),1/60,{reducedMotion:true}).x,2);assert.equal(a.camera20,null);a.player.kind='plane';assert.equal(snap(a,target(3)).x,3);assert.equal(a.camera20,null);
a=make();snap(a,target(0));a.player.kind='cannon';assert.equal(snap(a,target(2)).x,2);assert.equal(snap(a,target(3),NaN).x,3);a.player.chase=false;assert.equal(snap(a,target(4)).x,4);assert.equal(a.camera20,null);
assert.match(s,/cam\.position\.copy\(groundCamera20\(/);assert.match(s,/else\{a\.camera20=null;cam\.position\.copy\(p\.pos\)/);
console.log('PASS: ground chase damping, frame-rate independence, bounded lag, teleport snap, pause/recovery/class resets, reduced motion, first-person and aircraft bypass');
