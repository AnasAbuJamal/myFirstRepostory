import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function interactionReady13(a){return !!a&&!a.finished&&!a.paused&&!a.menu&&a.respawn===0&&Number.isFinite(a.player?.hp)&&a.player.hp>0;}
`;
replace('function setClass54(k,initial=false){let a=grand54;if(!a||!classes54[k]||a.finished||(!initial&&a.player.kind===k))return;',helper+'function setClass54(k,initial=false){let a=grand54;if(!a||!classes54[k]||a.finished||(!initial&&(!interactionReady13(a)||a.player.kind===k)))return;');
replace('inputCombat02(a).key(e,down,!a.menu&&!a.paused&&!a.finished,a.keys)','inputCombat02(a).key(e,down,interactionReady13(a),a.keys)');
replace("else if(!a.menu&&k==='v'&&a.player.kind!=='foot')","else if(interactionReady13(a)&&k==='v'&&a.player.kind!=='foot')");
replace('if(p.hp<=0&&!a.respawn){p.hp=0;clearMotion05(p);a.respawn=4;', 'if(p.hp<=0&&!a.respawn){p.hp=0;resetCombat02(a);a.respawn=4;');
replace('if(a.respawn<=0){a.respawn=0;p.pos.set(', 'if(a.respawn<=0){a.respawn=0;resetCombat02(a);p.pos.set(');
replace('el.disabled=!av.ok;el.querySelector(\'small\').textContent=av.ok?', "el.disabled=!av.ok||!interactionReady13(a);el.querySelector('small').textContent=a.respawn>0?'Recovering':!interactionReady13(a)?'Unavailable':av.ok?");
writeFileSync(output,s);console.log('Built '+output);
