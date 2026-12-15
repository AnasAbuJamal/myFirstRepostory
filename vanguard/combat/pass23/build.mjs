import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function aircraftStatus23(a){
 const p=a.player;if(p.kind!=='plane')return {visible:false,valid:false,alt:12,label:''};
 const valid=Number.isFinite(p.alt)&&p.alt>=12&&p.alt<=190;
 const state=a.finished?'Complete':a.respawn?'Recovering':a.paused?'Paused':p.chase?'Chase view':'First person';
 return {visible:true,valid,alt:valid?p.alt:12,label:'Altitude · '+(valid?Math.round(p.alt)+' u':'Unavailable')+' · '+state};
}
`;
replace('function groundStatus22(a){',helper+'function groundStatus22(a){');
replace('Ground speed · 0 u/s</span><div id="g54staminaWrap"','Ground speed · 0 u/s</span><div id="g54airStatus23" hidden style="color:#d0e8db;overflow-wrap:anywhere"><span id="g54airLabel23"></span><meter id="g54airMeter23" min="12" max="190" value="55" aria-label="Arcade altitude in game units" style="width:100%;height:8px;display:block"></meter></div><div id="g54staminaWrap"');
replace("put54('groundSpeed19',ground22.label);", "put54('groundSpeed19',ground22.label);const air23=aircraftStatus23(a),airWrap23=G54('airStatus23'),airMeter23=G54('airMeter23');airWrap23.hidden=!air23.visible;put54('airLabel23',air23.label);airMeter23.hidden=!air23.valid;airMeter23.value=air23.alt;airMeter23.setAttribute('aria-valuetext',air23.valid?Math.round(air23.alt)+' game units':'Unavailable');");
replace("p.kind==='plane'?'Altitude '+Math.round(p.alt)+' m':p.ammo>=v.mag?'Energy full':'R · recharge'", "p.ammo>=v.mag?'Energy full':'R · recharge'");
writeFileSync(output,s);console.log('Built '+output);
