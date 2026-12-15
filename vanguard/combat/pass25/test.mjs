import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function toggleView25('),j=s.indexOf('function actionGrand54(',i);assert.ok(i>=0&&j>i,'shared view toggle missing');
const k=s.indexOf('function interactionReady13('),l=s.indexOf('function setClass54(',k);const c=vm.createContext({});vm.runInContext(s.slice(k,l)+s.slice(i,j),c);
const a={player:{kind:'plane',chase:true,hp:100},paused:false,finished:false,menu:null,respawn:0,camera20:{},airCamera24:{}};
assert.equal(c.toggleView25(a),true);assert.equal(a.player.chase,false);assert.equal(a.camera20,null);assert.equal(a.airCamera24,null);assert.equal(c.toggleView25(a),true);
assert.equal(c.toggleView25(a,true),false);a.paused=true;a.menu='settings';assert.equal(c.toggleView25(a),false);assert.equal(c.toggleView25(a,true),true);assert.equal(a.player.chase,false);assert.equal(a.paused,true);
a.menu='map';assert.equal(c.toggleView25(a,true),false);a.menu='settings';a.respawn=1;assert.equal(c.toggleView25(a,true),false);a.respawn=0;a.finished=true;assert.equal(c.toggleView25(a,true),false);a.finished=false;a.player.hp=0;assert.equal(c.toggleView25(a,true),false);a.player.hp=100;
for(const kind of ['tank','cannon']){a.player.kind=kind;assert.equal(c.toggleView25(a,true),true);}
a.player.kind='foot';assert.equal(c.toggleView25(a,true),false);assert.equal(c.cameraButton25(a),false);
assert.match(s,/data-g54="cameraSettings25" aria-label="Third-person camera"/);assert.match(s,/k==='v'&&a\.player\.kind!=='foot'\)\{actionGrand54\('camera25'\)/);
console.log('PASS: shared camera toggle, explicit settings-only permission, pause/recovery guard, camera reset, ground shortcut compatibility');
