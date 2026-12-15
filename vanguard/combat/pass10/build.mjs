import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
replace("function reload54(a){let p=a.player;if(p.reload<=0&&p.ammo<classes54[p.kind].mag){p.reload=1.7;notice54('Recharging');}}",`function rechargeStatus10(a){const p=a.player,v=classes54[p.kind];
 if(a.respawn)return {label:'Redeploy '+Math.ceil(a.respawn)+'s',visible:false,progress:0};
 if(p.reload>0){const progress=Math.max(0,Math.min(1,1-p.reload/1.7));return {label:'Recharging '+Math.floor(progress*100)+'%',visible:true,progress};}
 return {label:p.kind==='plane'?'Altitude '+Math.round(p.alt)+' m':p.ammo>=v.mag?'Energy full':'R · recharge',visible:false,progress:0};
}
function reload54(a){if(a.paused||a.finished||a.respawn)return;let p=a.player;if(p.reload<=0&&p.ammo<classes54[p.kind].mag){p.reload=1.7;notice54('Recharging');}}
`);
replace('resetStamina08(p);p.hp=p.max;', 'resetStamina08(p);p.reload=0;p.cool=0;p.hp=p.max;');
replace('<span id="g54reload">R · recharge</span>', '<span id="g54reload">Energy full</span><progress id="g54rechargeProgress10" aria-label="Energy recharge progress" max="1" value="0" hidden style="width:100%;height:7px;accent-color:#9ddce8;display:block"></progress>');
replace("put54('reload',a.respawn?'Redeploy '+Math.ceil(a.respawn)+'s':p.reload>0?'Recharging…':p.kind==='plane'?'Altitude '+Math.round(p.alt)+' m':'R · recharge');", "const recharge10=rechargeStatus10(a);put54('reload',recharge10.label);G54('rechargeProgress10').hidden=!recharge10.visible;G54('rechargeProgress10').value=recharge10.progress;");
writeFileSync(output,s);console.log('Built '+output);
