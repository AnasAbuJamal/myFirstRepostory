import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function aircraftCamera24('),j=s.indexOf('function groundCamera20(',i);assert.ok(i>=0&&j>i,'aircraft camera helper missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const make=()=>({player:{kind:'plane',chase:true},paused:false,finished:false,respawn:0});const t=y=>({x:10,y,z:20});const prefs={reducedMotion:false};const sample=(a,y,dt=1/60,p=prefs)=>c.aircraftCamera24(a,t(y),dt,p);
let a=make();assert.equal(sample(a,50).y,50);let r=sample(a,51);assert.ok(r.y>50&&r.y<51);assert.equal(r.x,10);assert.equal(r.z,20);
for(const hz of [30,60,144]){a=make();sample(a,50);for(let n=0;n<hz;n++)r=sample(a,51,1/hz);assert.ok(Math.abs(r.y-(51-Math.exp(-12)))<1e-8);}
a=make();sample(a,50);r=sample(a,60);assert.ok(Math.abs(r.y-60)<=2);assert.equal(sample(a,100).y,100);
for(const key of ['paused','finished','respawn']){a=make();sample(a,50);a[key]=1;assert.equal(sample(a,51).y,51);assert.equal(a.airCamera24,null);}
a=make();sample(a,50);assert.equal(sample(a,51,1/60,{reducedMotion:true}).y,51);assert.equal(a.airCamera24,null);sample(a,50);assert.equal(sample(a,51,NaN).y,51);assert.equal(a.airCamera24,null);
for(const kind of ['foot','tank','cannon']){a=make();sample(a,50);a.player.kind=kind;assert.equal(sample(a,51).y,51);assert.equal(a.airCamera24,null);}
a=make();sample(a,50);a.player.chase=false;assert.equal(sample(a,51).y,51);assert.equal(a.airCamera24,null);
assert.match(s,/target20\.y=aircraftCamera24\(a,target20,elapsedFrame,prefs09\)\.y/);assert.match(s,/if\(!p\.chase\)a\.airCamera24=null/);assert.match(s,/Reduce cosmetic camera and model motion/);
console.log('PASS: aircraft vertical camera damping, 30/60/144 Hz, bounded lag, position preservation, discontinuity and state resets, reduced motion');
