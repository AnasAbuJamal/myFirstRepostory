import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function returnPosition31('),j=s.indexOf('function practiceExit39(',i);assert.ok(i>=0&&j>i,'return validation missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);const check=v=>c.returnContext31(v,5,4,3,100);
const pose={x:0,z:20,heading:.2,pitch:-.1};const original={pick:7,world:pose,resume:pose};let r=check(original);assert.equal(r.pick,7);assert.equal(r.recovered,false);assert.notEqual(r.world,pose);assert.notEqual(r.resume,pose);assert.equal(r.world.z,20);
for(const bad of [null,{}, {pick:99},{pick:-1},{pick:1.5},{pick:'7'}]){r=check(bad);assert.equal(r.pick,5);assert.equal(r.recovered,true);}
for(const world of [{...pose,x:NaN},{...pose,z:Infinity},{...pose,x:100000},{...pose,heading:'0'},{...pose,pitch:undefined}]){r=check({pick:7,world,resume:pose});assert.equal(r.world,null);assert.equal(r.resume.z,20);assert.equal(r.recovered,true);}
r=check({pick:7,world:null,resume:{...pose,z:-10000}});assert.equal(r.resume,null);assert.equal(r.recovered,true);assert.equal(check({pick:7,world:null,resume:null}).recovered,false);
assert.match(s,/p=returnContext31\(p,RT_HOME,RW,RH,tile27\)/);console.log('PASS: valid context preserved, invalid tile and camera coordinates repaired, independent resume validation, fallback feedback');
