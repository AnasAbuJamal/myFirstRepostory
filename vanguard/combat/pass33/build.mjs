import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function attributeIfChanged33(el,key,value){const next=String(value);if(el.getAttribute(key)===next)return false;el.setAttribute(key,next);return true;}
`;
replace('function hud54(a){',helper+'function hud54(a){');
for(const [el,value] of [['diag17','!a.practice'],['perfEl18','!a.practice'],['airWrap23','!air23.visible'],['airMeter23','!air23.valid'],['rangeEl26','!range26.visible']]){const assignment=el+'.hidden='+value+';';replace(assignment,'if('+el+'.hidden!==('+value+'))'+assignment);}
replace('if(air23.valid)airMeter23.value=air23.alt;', 'if(airMeter23.value!==air23.alt){if(air23.valid)airMeter23.value=air23.alt;}');
replace("airMeter23.setAttribute('aria-valuetext',range26.description);","attributeIfChanged33(airMeter23,'aria-valuetext',range26.description);");
writeFileSync(output,s);console.log('Built '+output);
