import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function toggleView25(a,settings=false){
 if(!a||!['tank','cannon','plane'].includes(a.player.kind))return false;
 const allowed=settings?a.menu==='settings'&&a.paused&&!a.finished&&a.respawn===0&&Number.isFinite(a.player.hp)&&a.player.hp>0:interactionReady13(a);
 if(!allowed)return false;
 a.player.chase=!a.player.chase;a.camera20=null;a.airCamera24=null;return true;
}
function cameraButton25(a){return a&&a.player.kind!=='foot'&&!a.finished&&a.respawn===0&&a.player.hp>0;}
`;
replace('function actionGrand54(k){',helper+'function actionGrand54(k){');
replace("if(k==='restart')return;if((k.startsWith('group')", "if(k==='restart')return;if(k==='camera25'){if(toggleView25(a)){notice54(a.player.chase?'Chase camera':'First-person camera');hud54(a);}return;}if(k==='cameraSettings25'){if(toggleView25(a,true)){cameraPanel09(G54('card'));G54('cameraSettings25').focus();hud54(a);}return;}if((k.startsWith('group')");
replace("else if(interactionReady13(a)&&k==='v'&&a.player.kind!=='foot'){a.player.chase=!a.player.chase;notice54(a.player.chase?'Chase camera':'First-person camera');}","else if(interactionReady13(a)&&k==='v'&&a.player.kind!=='foot'){actionGrand54('camera25');}");
replace('<div class="g54cardactions"><button data-g54="pause" class="primary54">Back to pause</button>', '${cameraButton25(grand54)?\'<button id="g54cameraSettings25" type="button" data-g54="cameraSettings25" aria-label="Third-person camera" aria-pressed="\'+String(!!grand54.player.chase)+\'" style="width:100%;margin-bottom:12px">Camera: \'+(grand54.player.chase?\'Chase view\':\'First person\')+\' · switch view</button>\':\'\'}<div class="g54cardactions"><button data-g54="pause" class="primary54">Back to pause</button>');
writeFileSync(output,s);console.log('Built '+output);
