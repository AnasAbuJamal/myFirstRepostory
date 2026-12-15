import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function preferenceWrite32('),j=s.indexOf('function cameraFov09(',i);assert.ok(i>=0&&j>i,'preference storage helper missing');
const c=vm.createContext({normalizeCamera09:v=>v,localStorage:{setItem(k,v){c.written=[k,v]}}});vm.runInContext(s.slice(i,j),c);
assert.match(c.preferenceStatus32(),/when storage allows/);const prefs={fov:80,reducedMotion:true};c.saveCamera09(prefs);assert.deepEqual(c.written,['lumenvale.camera.v1',JSON.stringify(prefs)]);assert.match(c.preferenceStatus32(),/saved on this browser/);
c.localStorage.setItem=()=>{throw Error('quota')};assert.equal(c.saveCamera09(prefs),prefs);assert.match(c.preferenceStatus32(),/this page only/);assert.equal(c.preferenceWrite32(()=>{throw Error('blocked')},prefs),false);
c.localStorage.setItem=()=>{};c.saveCamera09(prefs);assert.match(c.preferenceStatus32(),/saved on this browser/);
assert.match(s,/id="campaignStorage32"[^>]*>Campaign resets on reload/);assert.match(s,/id="g54storage32" role="status" aria-live="polite"/);console.log('PASS: truthful campaign storage notice, preference write success/failure, blocked storage getter, retry, accessible feedback');
