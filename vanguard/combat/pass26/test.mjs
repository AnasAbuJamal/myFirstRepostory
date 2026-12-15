import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function altitudeRange26('),j=s.indexOf('function groundStatus22(',i);assert.ok(i>=0&&j>i,'altitude range helper missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const a={player:{kind:'plane',alt:55,chase:true,hp:100},paused:false,finished:false,respawn:0,menu:null};
let r=c.altitudeRange26(c.aircraftStatus23(a));assert.equal(r.text,'12–190 u range');assert.equal(r.description,'55 game units (range 12 to 190)');
for(const alt of [12,190,55.5]){a.player.alt=alt;r=c.altitudeRange26(c.aircraftStatus23(a));assert.ok(r.visible);assert.match(r.description,new RegExp('^'+Math.round(alt)+' game units'));}
for(const alt of [NaN,Infinity,-1,191,undefined]){a.player.alt=alt;r=c.altitudeRange26(c.aircraftStatus23(a));assert.equal(r.visible,false);assert.equal(r.text,'');assert.equal(r.description,'Unavailable');}
const k=s.indexOf('function toggleView25('),l=s.indexOf('function actionGrand54(',k);vm.runInContext(s.slice(k,l),c);
a.menu='settings';a.paused=true;for(const kind of ['plane','tank','cannon']){a.player.kind=kind;assert.equal(c.cameraButton25(a),true);assert.equal(c.toggleView25(a,true),true);}
for(const kind of ['foot','unknown','__proto__']){a.player.kind=kind;assert.equal(c.cameraButton25(a),false);assert.equal(c.toggleView25(a,true),false);}
a.player.kind='plane';for(const hp of [NaN,Infinity,0,-1,'100']){a.player.hp=hp;assert.equal(c.cameraButton25(a),false);assert.equal(c.toggleView25(a,true),false);}
assert.equal(c.cameraButton25(null),false);assert.equal(c.cameraButton25({}),false);assert.match(s,/if\(air23\.valid\)airMeter23\.value=air23\.alt/);assert.match(s,/rangeEl26\.hidden=!range26\.visible/);
console.log('PASS: altitude range context, invalid data isolation, supported vehicle/finite health guards, shared eligibility');
