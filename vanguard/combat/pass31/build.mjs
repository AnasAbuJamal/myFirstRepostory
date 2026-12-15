import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function returnPosition31(value,home,width,height,tile){
 if(!value||!['x','z','heading','pitch'].every(k=>Number.isFinite(value[k])))return null;
 const col=home%width+Math.floor(value.x/tile+.5),row=Math.floor(home/width)+Math.floor(value.z/tile+.5);
 if(col<0||col>=width||row<0||row>=height)return null;
 return {x:value.x,z:value.z,heading:value.heading,pitch:value.pitch};
}
function returnContext31(value,home,width,height,tile){
 const p=value||{},validPick=Number.isInteger(p.pick)&&p.pick>=0&&p.pick<width*height;
 const world=returnPosition31(p.world,home,width,height,tile),resume=returnPosition31(p.resume,home,width,height,tile);
 return {pick:validPick?p.pick:home,world,resume,recovered:!value||!validPick||!!p.world&&!world||!!p.resume&&!resume};
}
`;
replace('function practiceExit39(){',helper+'function practiceExit39(){');
replace('let p=copyPracticeContext30(practice39.context);document.exitPointerLock','let p=copyPracticeContext30(practice39.context);p=returnContext31(p,RT_HOME,RW,RH,tile27);document.exitPointerLock');
replace('else{map25();focusPlot();refresh();}}\n// Shared deterministic natural terrain.',"else{map25();focusPlot();refresh();}if(p.recovered)toast('Return location repaired.');else toast('Returned from practice.');}\n// Shared deterministic natural terrain.");
writeFileSync(output,s);console.log('Built '+output);
