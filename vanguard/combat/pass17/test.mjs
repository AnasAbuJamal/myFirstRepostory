import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function resetNpcPose15('),j=s.indexOf('function tickGrand54(',i);assert.ok(i>=0&&j>i);
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
let writes=0,copies=0;function rotation(x){return {get x(){return x},set x(v){writes++;x=v}};}
const knee={name:'kneeL',rotation:rotation(0)},arm={rotation:rotation(-.35)},leg={rotation:rotation(0),children:[knee],parent:{getObjectByName:()=>arm}};
const u={hp:10,kind:'foot',phase:4,pos:{x:0,y:0,z:0},mesh:{visible:true,position:{x:0,y:0,z:0,copy(p){copies++;Object.assign(this,p)}}},legs:[leg]};const dt=1/30;
for(let n=0;n<120;n++)c.syncNpcVisual14(u,dt);
console.log('120 settled updates: joint writes='+writes+', position copies='+copies);
assert.equal(writes,0,'unchanged rotations must not be rewritten');assert.equal(copies,0,'unchanged positions must not be copied');
assert.equal(u.visual14.skipped17,3);assert.equal(u.visual14.writes17,0);
u.pos.x=.4;c.syncNpcVisual14(u,dt);assert.equal(u.visual14.state,'moving');assert.ok(writes>0);assert.equal(copies,1);assert.ok(u.visual14.writes17>0);
for(let n=0;n<60;n++)c.syncNpcVisual14(u,dt);assert.equal(leg.rotation.x,0);assert.equal(knee.rotation.x,0);assert.equal(arm.rotation.x,-.35);
writes=0;copies=0;for(let n=0;n<120;n++)c.syncNpcVisual14(u,dt);assert.equal(writes,0);assert.equal(copies,0);
leg.rotation.x=.5;writes=0;c.syncNpcVisual14(u,dt);assert.equal(writes,1,'external pose change must still be corrected');assert.equal(leg.rotation.x,0);
u.hp=0;c.syncNpcVisual14(u,dt);assert.equal(u.mesh.visible,false);u.hp=10;u.pos.x=10;c.syncNpcVisual14(u,dt);assert.equal(u.mesh.position.x,10);assert.equal(u.visual14.state,'idle');
assert.match(s,/id="g54visualDiag17"/);assert.match(s,/\.hidden=!a\.practice/);
console.log('PASS: idle write elimination, movement preserved, external pose repair, reset, position synchronization, practice diagnostics');
