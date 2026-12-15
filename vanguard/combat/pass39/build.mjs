import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
const old=" if(down&&(editable||nativeMenu||e.ctrlKey||e.metaKey||e.altKey))return false;";
assert.equal(s.split(old).length,2,'Expected keyboard guard');
s=s.replace(old," if(a.menu&&(editable||nativeMenu))return false; // nativeMenuKeyRelease41\n"+old);
writeFileSync(output,s);console.log('Built '+output);
