import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function aircraftStatus23('),j=s.indexOf('function groundStatus22(',i);assert.ok(i>=0&&j>i,'aircraft status helper missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const a={player:{kind:'plane',alt:55,chase:true},paused:false,finished:false,respawn:0};const get=()=>c.aircraftStatus23(a);
assert.equal(get().label,'Altitude · 55 u · Chase view');assert.equal(get().valid,true);
for(const alt of [12,190,85.2]){a.player.alt=alt;assert.equal(get().alt,alt);assert.equal(get().valid,true);}
for(const alt of [NaN,Infinity,11,191,undefined,'55']){a.player.alt=alt;assert.equal(get().valid,false);assert.match(get().label,/Unavailable/);}
a.player.alt=55;a.player.chase=false;assert.match(get().label,/First person/);a.paused=true;assert.match(get().label,/Paused/);a.respawn=4;assert.match(get().label,/Recovering/);a.finished=true;assert.match(get().label,/Complete/);
for(const kind of ['foot','tank','cannon']){a.player.kind=kind;assert.equal(get().visible,false);}
assert.match(s,/<meter id="g54airMeter23" min="12" max="190"/);assert.match(s,/airMeter23\.hidden=!air23\.valid/);assert.match(s,/airWrap23\.hidden=!air23\.visible/);
console.log('PASS: aircraft status, valid altitude range, invalid data, camera state, pause/recovery/complete precedence, class visibility, accessible meter');
