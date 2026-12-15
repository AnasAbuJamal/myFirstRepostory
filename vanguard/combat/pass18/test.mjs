import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8');const i=s.indexOf('function sampleFrame18('),j=s.indexOf('function frameGrand54(',i);assert.ok(i>=0&&j>i,'frame cadence monitor missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const sample=(hz)=>{let a={};for(let n=0;n<=Math.ceil(hz*1.1);n++)c.sampleFrame18(a,n*1000/hz,true);return a.perf18.report;};
for(const hz of [15,30,60,144]){let r=sample(hz);assert.ok(Math.abs(r.rate-hz)<.00001);assert.ok(Math.abs(r.avg-1000/hz)<.00001);}
const a={};c.sampleFrame18(a,0,true);for(let n=1;n<=10;n++)c.sampleFrame18(a,n*100,true);assert.equal(a.perf18.report.rate,10);assert.equal(a.perf18.report.worst,100);
c.sampleFrame18(a,1100,false);assert.equal(a.perf18.report,null);c.sampleFrame18(a,6000,true);assert.equal(a.perf18.count,0);c.sampleFrame18(a,6050,true);assert.equal(a.perf18.count,1);c.sampleFrame18(a,10000,true);assert.equal(a.perf18.report,null);assert.equal(a.perf18.count,0);
c.sampleFrame18(a,NaN,true);assert.equal(a.perf18.last,null);c.sampleFrame18(a,100,true);c.sampleFrame18(a,90,true);assert.equal(a.perf18.count,0);
// Visual update-only fixtures: no movement/decision simulation, not an FPS test.
const x=s.indexOf('function resetNpcPose15('),y=s.indexOf('function tickGrand54(',x);vm.runInContext(s.slice(x,y),c);
function make(){const knee={name:'kneeL',rotation:{x:0}},arm={rotation:{x:-.35}},leg={rotation:{x:0},children:[knee],parent:{getObjectByName:()=>arm}};return {kind:'foot',hp:100,pos:{x:0,y:0,z:0},mesh:{visible:true,position:{x:0,y:0,z:0,copy(p){Object.assign(this,p)}}},legs:[leg]};}
for(const count of [20,40,80,160]){const units=Array.from({length:count},make);for(let n=0;n<120;n++)for(const u of units)c.syncNpcVisual14(u,1/30);assert.equal(units.reduce((a,u)=>a+u.visual14.writes17,0),0);assert.equal(units.reduce((a,u)=>a+u.visual14.skipped17,0),3*count);console.log('Visual fixtures:',count,'models,',3*count,'unchanged joints per settled step');}
console.log('PASS: cadence at 15/30/60/144 Hz, pause and timestamp gaps, invalid timestamps, visual fixture scaling');
