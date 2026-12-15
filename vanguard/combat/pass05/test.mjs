import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8');const i=s.indexOf('function move54('),j=s.indexOf('function vehicleAvailability54(',i);const c=vm.createContext({collision54:()=>false,height54:()=>0});vm.runInContext(s.slice(i,j),c);
assert.equal(typeof c.walkCombat05,'function','foot movement controller is required');
const make=()=>({pos:{x:0,y:0,z:0},yaw:0});const a={blocks:[]};let p=make();c.walkCombat05(a,p,1,0,19,1/30);assert.ok(p.pos.z<0&&p.pos.z>-.4,'first step should accelerate');
for(let i=0;i<120;i++)c.walkCombat05(a,p,1,0,19,1/30);assert.ok(Math.abs(p.motion05.z+19)<.001);
let old=p.pos.z;c.walkCombat05(a,p,0,0,19,1/30);assert.ok(p.pos.z<old,'release should decelerate');for(let i=0;i<60;i++)c.walkCombat05(a,p,0,0,19,1/30);assert.equal(p.motion05.z,0);
let q=make();for(let i=0;i<120;i++)c.walkCombat05(a,q,1,1,19,1/30);assert.ok(Math.abs(Math.hypot(q.motion05.x,q.motion05.z)-19)<.001);
c.clearMotion05(q);assert.equal(q.motion05.x,0);assert.equal(q.motion05.z,0);
console.log('PASS: acceleration, deceleration, speed limit, diagonal normalization, reset');
