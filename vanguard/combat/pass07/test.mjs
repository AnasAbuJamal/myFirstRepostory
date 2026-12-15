import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8');const i=s.indexOf('function move54('),j=s.indexOf('function vehicleAvailability54(',i);const c=vm.createContext({collision54:()=>false,height54:()=>0});vm.runInContext(s.slice(i,j),c);
assert.equal(typeof c.stanceCombat07,'function','stance controller required');
let p={pos:{x:0,y:0,z:0},kind:'foot',vertical06:{grounded:true}};c.resetStance07(p);assert.equal(p.stance07.eye,1.8);
const dt=1/30;let speed=c.stanceCombat07(p,true,19,dt);assert.equal(speed,19*.55);assert.ok(p.stance07.eye>1.15&&p.stance07.eye<1.8);for(let i=0;i<30;i++)c.stanceCombat07(p,true,19,dt);assert.ok(Math.abs(p.stance07.eye-1.15)<.001);
assert.equal(c.stanceCombat07(p,false,19,dt),19);for(let i=0;i<30;i++)c.stanceCombat07(p,false,19,dt);assert.ok(Math.abs(p.stance07.eye-1.8)<.001);
p.vertical06.grounded=false;assert.equal(c.stanceCombat07(p,true,19,dt),19);assert.equal(p.stance07.crouched,false);c.resetStance07(p);assert.equal(p.stance07.eye,1.8);console.log('PASS: crouch speed, gradual eye height, standing, airborne guard, reset');
