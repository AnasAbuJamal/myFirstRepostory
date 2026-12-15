import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function styleIfChanged37(el,key,value){if(el.style[key]===value)return false;el.style[key]=value;return true;}
function statusColor37(hex){const n=Number.parseInt(hex.slice(1),16);return 'rgb('+((n>>16)&255)+', '+((n>>8)&255)+', '+(n&255)+')';}
`;
replace('function hud54(a){',helper+'function hud54(a){');
replace("G54('hpbar').style.width=health11.percent+'%';G54('hpbar').style.background=health11.color;", "const hpBar37=G54('hpbar'),color37=statusColor37(health11.color);styleIfChanged37(hpBar37,'width',health11.percent+'%');styleIfChanged37(hpBar37,'background',color37);");
replace("G54('healthStatus11').style.color=health11.color;", "styleIfChanged37(G54('healthStatus11'),'color',color37);");
replace("G54('staminaWrap').hidden=p.kind!=='foot';", "const staminaWrap37=G54('staminaWrap');if(staminaWrap37.hidden!==(p.kind!=='foot'))staminaWrap37.hidden=p.kind!=='foot';");
replace("G54('staminaBar').value=stamina;", "const staminaBar37=G54('staminaBar');if(staminaBar37.value!==stamina)staminaBar37.value=stamina;");
writeFileSync(output,s);console.log('Built '+output);
