import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function interactionReady13('),j=s.indexOf('function setClass54(',i);assert.ok(i>=0&&j>i,'interaction eligibility missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);const active={finished:false,paused:false,menu:null,respawn:0,player:{hp:100}};
assert.equal(c.interactionReady13(active),true);assert.equal(c.interactionReady13(null),false);
for(const x of [{finished:true},{paused:true},{menu:'map'},{respawn:1},{respawn:-1},{player:{hp:0}},{player:{hp:NaN}},{player:null}])assert.equal(c.interactionReady13({...active,...x}),false);
assert.match(s,/if\(p\.hp<=0&&!a\.respawn\)\{p\.hp=0;resetCombat02\(a\)/);assert.match(s,/if\(a\.respawn<=0\)\{a\.respawn=0;resetCombat02\(a\)/);
assert.match(s,/el\.disabled=!av\.ok\|\|!interactionReady13\(a\)/);
console.log('PASS: interaction eligibility, menu/recovery guards, invalid health, input cleanup and loadout disable');
