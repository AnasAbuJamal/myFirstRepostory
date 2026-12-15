import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function copyPracticeContext30('),j=s.indexOf('function practiceStart39(',i);assert.ok(i>=0&&j>i,'practice context helper missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const original={pick:7,mode:'world',world:{x:1,z:2,heading:3,pitch:4},resume:{x:5,z:6,heading:7,pitch:8}};
const cloned=c.copyPracticeContext30(original);assert.notEqual(cloned,original);assert.notEqual(cloned.world,original.world);assert.notEqual(cloned.resume,original.resume);cloned.world.x=20;cloned.resume.z=30;assert.equal(original.world.x,1);assert.equal(original.resume.z,6);assert.equal(c.copyPracticeContext30(null),null);assert.equal(c.copyPracticeContext30({pick:1}).world,null);
assert.equal(c.matchPhase30({practice:true}),'PRACTICE · 160');assert.equal(c.matchPhase30({practice:false}),'CONQUEST · 160');assert.equal(c.matchPhase30({practice:true,paused:true}),'PAUSED');assert.equal(c.matchPhase30({practice:true,finished:true,paused:true}),'COMPLETE');
assert.match(s,/context=copyPracticeContext30\(returnContext\)/);assert.match(s,/let p=copyPracticeContext30\(practice39\.context\)/);assert.match(s,/put54\('phase',matchPhase30\(a\)\)/);
console.log('PASS: independent return context, nested world/resume copies, practice and campaign labels, pause/finish precedence');
