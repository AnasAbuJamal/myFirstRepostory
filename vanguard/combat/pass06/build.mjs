import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function resetVertical06(p){p.vertical06={v:0,grounded:true,held:false};p.pos.y=height54(p.pos.x,p.pos.z);}
function stepVertical06(p,oldY,held,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.2||!Number.isFinite(oldY))return;
 const floor=height54(p.pos.x,p.pos.z);
 const q=p.vertical06||(p.vertical06={v:0,grounded:true,held:false});
 const pressed=!!held&&!q.held;q.held=!!held;
 if(q.grounded&&pressed){q.v=7;q.grounded=false;}
 q.v=Math.max(-30,q.v-22*dt);
 const y=oldY+q.v*dt;
 if(y<=floor){p.pos.y=floor;q.v=0;q.grounded=true;}else{p.pos.y=y;q.grounded=false;}
}
`;
replace('function vehicleAvailability54(a,k){',helper+'function vehicleAvailability54(a,k){');
replace("clearMotion05(p);p.kind=k;p.chase=k!=='foot';", "clearMotion05(p);resetVertical06(p);p.kind=k;p.chase=k!=='foot';");
replace('p.pos.set(0,height54(0,440),440);clearMotion05(p);p.hp=p.max;', 'p.pos.set(0,height54(0,440),440);clearMotion05(p);resetVertical06(p);p.hp=p.max;');
replace("}else if(p.kind==='foot'){walkCombat05(a,p,f,r,speed,dt);}","}else if(p.kind==='foot'){const oldY=p.pos.y;walkCombat05(a,p,f,r,speed,dt);stepVertical06(p,oldY,a.keys[' '],dt);}");
replace('Aircraft climb / descend','Jump / aircraft climb &amp; descend');
writeFileSync(output,s);console.log('Built '+output);
