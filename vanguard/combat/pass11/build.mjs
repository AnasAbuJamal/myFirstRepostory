import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function healthStatus11(a){
 const p=a.player,valid=Number.isFinite(p.max)&&p.max>0;
 const hp=valid&&Number.isFinite(p.hp)?Math.max(0,Math.min(p.max,p.hp)):0;
 const percent=valid?Math.round(hp/p.max*100):0;
 const label=a.finished?'Match complete':a.respawn>0?'Redeploying · '+Math.ceil(a.respawn)+'s':!valid?'Unavailable':hp===0?'Depleted':hp/p.max<=.25?'Critical':hp/p.max<.75?'Damaged':'Healthy';
 return {percent,label,hp:Math.ceil(hp),max:valid?Math.ceil(p.max):0,color:label==='Critical'||label==='Depleted'?'#f6a88e':label==='Damaged'?'#efd09a':'#a5d9bc'};
}
`;
replace('function hud54(a){',helper+'function hud54(a){');
replace('<b id="g54hp">100</b><div class="g54bar"><i id="g54hpbar"></i></div>', '<b id="g54hp">100</b><div id="g54healthMeter11" class="g54bar" role="progressbar" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i id="g54hpbar"></i></div><span id="g54healthStatus11" style="display:block;margin-top:3px;font-weight:600">Healthy · 100%</span>');
replace("put54('hp',Math.ceil(p.hp));G54('hpbar').style.width=clamp(p.hp/p.max*100,0,100)+'%';", "const health11=healthStatus11(a);put54('hp',health11.hp+' / '+health11.max);G54('hpbar').style.width=health11.percent+'%';G54('hpbar').style.background=health11.color;put54('healthStatus11',health11.label+' · '+health11.percent+'%');G54('healthStatus11').style.color=health11.color;const meter11=G54('healthMeter11'),value11=String(health11.percent),label11=health11.label+', '+health11.percent+' percent';if(meter11.getAttribute('aria-valuenow')!==value11)meter11.setAttribute('aria-valuenow',value11);if(meter11.getAttribute('aria-valuetext')!==label11)meter11.setAttribute('aria-valuetext',label11);");
writeFileSync(output,s);console.log('Built '+output);
