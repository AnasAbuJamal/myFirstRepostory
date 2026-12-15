import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8');const i=s.indexOf('function rechargeStatus10('),j=s.indexOf('function effect54(',i);assert.ok(i>=0&&j>i,'recharge UI state controller missing');
let notices=[];const c=vm.createContext({classes54:{foot:{mag:30}},notice54:m=>notices.push(m)});vm.runInContext(s.slice(i,j),c);
const a={player:{kind:'foot',ammo:12,reload:0},paused:false,finished:false,respawn:0};const p=a.player;
assert.equal(c.rechargeStatus10(a).label,'R · recharge');
for(const state of ['paused','finished','respawn']){a[state]=true;c.reload54(a);assert.equal(p.reload,0);a[state]=false;}
c.reload54(a);assert.equal(p.reload,1.7);assert.equal(notices.length,1);p.reload=.85;c.reload54(a);assert.equal(p.reload,.85);assert.equal(notices.length,1);
assert.ok(Math.abs(c.rechargeStatus10(a).progress-.5)<1e-9);assert.match(c.rechargeStatus10(a).label,/Recharging/);
a.respawn=3;assert.equal(c.rechargeStatus10(a).label,'Redeploy 3s');assert.equal(c.rechargeStatus10(a).visible,false);a.respawn=0;p.reload=0;p.ammo=30;assert.equal(c.rechargeStatus10(a).label,'Energy full');c.reload54(a);assert.equal(p.reload,0);
assert.match(s,/resetStamina08\(p\);p\.reload=0;p\.cool=0;p\.hp=p\.max/);assert.match(s,/id="g54rechargeProgress10"/);
console.log('PASS: recharge guards, no repeated restart, progress display, redeployment precedence, full energy, timer reset');
