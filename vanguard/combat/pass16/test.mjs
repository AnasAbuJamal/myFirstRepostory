import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function resetNpcPose15('),j=s.indexOf('function tickGrand54(',i);assert.ok(i>=0&&j>i);
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
let searches=0;function rig(){const knee={name:'kneeL',rotation:{x:0}},arm={rotation:{x:-.35}},leg={rotation:{x:0},children:[knee],parent:{getObjectByName(){searches++;return arm}}};return {leg,knee,arm};}
const r=rig(),u={hp:10,kind:'foot',phase:4,pos:{x:0,y:0,z:0},mesh:{visible:true,position:{x:0,y:0,z:0,copy(p){Object.assign(this,p)}}},legs:[r.leg]},dt=1/30;
for(let n=0;n<120;n++){u.pos.x+=.1;c.syncNpcVisual14(u,dt);}
console.log('120 updates, named lookups:',searches);assert.equal(searches,1,'static rig should resolve names only once');
assert.ok(Number.isFinite(r.arm.rotation.x));u.hp=0;c.syncNpcVisual14(u,dt);assert.equal(r.knee.rotation.x,0);assert.equal(r.arm.rotation.x,-.35);assert.equal(searches,1);
u.hp=10;c.syncNpcVisual14(u,dt);assert.equal(u.visual14.state,'idle');assert.equal(searches,1);
const next=rig();u.legs[0]=next.leg;u.pos.x+=.1;c.syncNpcVisual14(u,dt);assert.equal(searches,2,'leg replacement invalidates cache');assert.notEqual(next.arm.rotation.x,-.35);
u.mesh={...u.mesh,position:{...u.mesh.position}};u.pos.x+=.1;c.syncNpcVisual14(u,dt);assert.equal(searches,3,'model replacement invalidates cache');
const extra=rig();u.legs.push(extra.leg);u.pos.x+=.1;c.syncNpcVisual14(u,dt);assert.equal(searches,5,'rig length change invalidates cache');
u.visual14.rig16=null;u.pos.x+=.1;c.syncNpcVisual14(u,dt);assert.equal(searches,7,'explicit rig invalidation');
console.log('PASS: rig cache, reset reuse, leg/model replacement, rig growth, explicit invalidation');
