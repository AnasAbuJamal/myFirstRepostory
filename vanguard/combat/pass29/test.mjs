import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function clearPresentation29('),j=s.indexOf('function overlay54(',i);assert.ok(i>=0&&j>i,'presentation cleanup helper missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
const mock=()=>({children:[1,2],dataset:{objective27:'old',other:'keep'},replaceChildren(){this.children=[];}});
const card=mock(),objectives=mock(),markers=mock();c.clearPresentation29(card,objectives,markers);for(const node of [card,objectives,markers])assert.equal(node.children.length,0);assert.equal(objectives.dataset.objective27,undefined);assert.equal(objectives.dataset.other,'keep');c.clearPresentation29(card,objectives,markers);c.clearPresentation29(null,null,null);
assert.match(s,/if\(!kind\)\{c\.replaceChildren\(\);hud54\(a\);try\{cv\.requestPointerLock/);assert.match(s,/updateObjectives27\(G54\('mapzones'\),a\.zones,true\);paint54/);assert.match(s,/grand54=null;ui54\.hidden=true;G54\('overlay'\)\.hidden=true;clearPresentation29/);
console.log('PASS: idempotent DOM cleanup, objective cache invalidation, immediate map population, resume and exit hooks');
