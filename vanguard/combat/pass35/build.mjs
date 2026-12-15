import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
replace('a.perf18={last:null,sum:0,count:0,worst:0,report:null}', 'a.perf18={last:null,sum:0,count:0,worst:0,long35:0,report:null}');
assert.equal(s.split('q.worst=0;').length,4,'Expected three sample resets');
const i=s.indexOf('function sampleFrame18('),j=s.indexOf('function aircraftCamera24(',i);assert.ok(i>=0&&j>i);const sample=s.slice(i,j);
replace(sample,sample.replaceAll('q.worst=0;','q.worst=0;q.long35=0;').replace('q.worst=Math.max(q.worst,dt);','q.worst=Math.max(q.worst,dt);if(dt>50)q.long35++;').replace('worst:q.worst}', 'worst:q.worst,long35:q.long35,samples35:q.count}'));
replace('Game render-loop cadence over recent one-second windows, not GPU timing','Render-loop cadence over recent one-second windows. Long intervals exceed 50 ms; this is not GPU timing.');
replace("r.worst.toFixed(1)+' ms max'", "r.worst.toFixed(1)+' ms max / '+r.long35+' long'");
writeFileSync(output,s);console.log('Built '+output);
