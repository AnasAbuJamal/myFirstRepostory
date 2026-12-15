import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function resetStamina08(p){p.stamina08={value:100,delay:0,exhausted:false,sprinting:false};}
function sprintCombat08(p,held,moving,crouch,base,dt){
 if(!p.stamina08)resetStamina08(p);const q=p.stamina08;
 if(!Number.isFinite(dt)||dt<=0||dt>.2)return base;
 const requested=!!held&&!!moving&&!crouch&&!!p.vertical06?.grounded;
 if(!held&&q.value>=25)q.exhausted=false;
 q.sprinting=requested&&!q.exhausted&&q.value>0;
 if(q.sprinting){q.value=Math.max(0,q.value-20*dt);q.delay=1.25;if(q.value<=1e-8){q.value=0;q.exhausted=true;q.sprinting=false;}}
 else{q.delay=Math.max(0,q.delay-dt);if(q.delay===0&&p.vertical06?.grounded)q.value=Math.min(100,q.value+18*dt);}
 return q.sprinting?base*1.55:base;
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace('resetStance07(p);p.hp=p.max;', 'resetStance07(p);resetStamina08(p);p.hp=p.max;');
replace('resetStance07(p);p.kind=k;', 'resetStance07(p);if(!p.stamina08)resetStamina08(p);p.stamina08.sprinting=false;p.kind=k;');
replace('speed=stanceCombat07(p,a.keys.c,speed,dt);','speed=sprintCombat08(p,a.keys.shift,!!(f||r),a.keys.c,v.speed,dt);speed=stanceCombat07(p,a.keys.c,speed,dt);');
replace('a.firing=false;clearMotion05(a.player);','a.firing=false;clearMotion05(a.player);if(a.player?.stamina08)a.player.stamina08.sprinting=false;');
replace('<span id="g54teams"></span>','<span id="g54teams"></span><div id="g54staminaWrap" style="margin-top:5px"><small>STAMINA <span id="g54stamina">100%</span></small><progress id="g54staminaBar" max="100" value="100" aria-label="Stamina" style="display:block;width:100%;height:7px;accent-color:#d9b66b"></progress></div>');
replace("put54('teams',fmt(remaining(0))+' allies / '+fmt(remaining(1))+' rivals');","put54('teams',fmt(remaining(0))+' allies / '+fmt(remaining(1))+' rivals');G54('staminaWrap').hidden=p.kind!=='foot';const stamina=p.stamina08?.value??100;put54('stamina',Math.ceil(stamina)+'%');G54('staminaBar').value=stamina;");
writeFileSync(output,s);console.log('Built '+output);
