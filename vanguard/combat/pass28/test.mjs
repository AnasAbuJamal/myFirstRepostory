import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2],'utf8'),i=s.indexOf('function scoreText28('),j=s.indexOf('function overlay54(',i);assert.ok(i>=0&&j>i,'score and result helpers missing');
const c=vm.createContext({});vm.runInContext(s.slice(i,j),c);
for(const [v,t] of [[0,'0'],[12.9,'12'],[160.1,'160'],[161,'161'],[-1,'—'],[NaN,'—'],[Infinity,'—'],['12','—'],[undefined,'—'],[Number.MAX_SAFE_INTEGER+1,'—']])assert.equal(c.scoreText28(v),t);
for(const [v,t] of [[0,'00:00'],[59.9,'00:59'],[60,'01:00'],[479.9,'07:59'],[480,'08:00'],[900,'08:00'],[-1,'—:—'],[NaN,'—:—'],[Infinity,'—:—']])assert.equal(c.elapsedText28(v),t);
for(const v of ['Victory','Defeat','Withdrawal'])assert.equal(c.resultTitle28(v),v);assert.equal(c.resultTitle28('<b>bad</b>'),'Match complete');
assert.match(s,/put54\('blue',scoreText28\(a\.scores\[0\]\)\)/);assert.match(s,/id="g54resultBlue28">\$\{scoreText28\(a\.scores\[0\]\)\}/);assert.match(s,/id="g54resultRed28">\$\{scoreText28\(a\.scores\[1\]\)\}/);assert.match(s,/G54\('resultTitle28'\)\.focus\(\)/);
console.log('PASS: shared score formatting, invalid values, duration limits, safe result titles, result focus and HUD consistency');
