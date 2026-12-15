import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function altitudeRange26(status){
 if(!status.visible||!status.valid)return {visible:false,text:'',description:'Unavailable'};
 const alt=Math.round(status.alt);return {visible:true,text:'12–190 u range',description:alt+' game units (range 12 to 190)'};
}
`;
replace('function aircraftStatus23(a){',helper+'function aircraftStatus23(a){');
replace('style="width:100%;height:8px;display:block"></meter></div><div id="g54staminaWrap"','style="width:100%;height:8px;display:block"></meter><small id="g54airRange26" hidden style="font-size:10px;color:#b8d9cb"></small></div><div id="g54staminaWrap"');
replace("airMeter23.hidden=!air23.valid;airMeter23.value=air23.alt;airMeter23.setAttribute('aria-valuetext',air23.valid?Math.round(air23.alt)+' game units':'Unavailable');","const range26=altitudeRange26(air23),rangeEl26=G54('airRange26');airMeter23.hidden=!air23.valid;if(air23.valid)airMeter23.value=air23.alt;rangeEl26.hidden=!range26.visible;put54('airRange26',range26.text);airMeter23.setAttribute('aria-valuetext',range26.description);");
replace("function cameraButton25(a){return a&&a.player.kind!=='foot'&&!a.finished&&a.respawn===0&&a.player.hp>0;}","function cameraButton25(a){return !!a&&['tank','cannon','plane'].includes(a.player?.kind)&&!a.finished&&a.respawn===0&&Number.isFinite(a.player.hp)&&a.player.hp>0;}");
replace("if(!a||!['tank','cannon','plane'].includes(a.player.kind))return false;","if(!cameraButton25(a))return false;");
writeFileSync(output,s);console.log('Built '+output);
