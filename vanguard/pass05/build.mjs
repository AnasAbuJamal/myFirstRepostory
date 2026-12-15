import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass04.html Pass05.html');
let s=readFileSync(input,'utf8');
const a=s.indexOf('function tickWalk(dt){if(!world28)'),b=s.indexOf('\n',a);
if(a<0||b<0)throw Error('Pass04 walking function not found');
s=s.slice(0,a)+`// Pass 05 — exploration motion, independent of the battle and vehicle controllers.
const motion05={vx:0,vz:0,eye:null,phase:0,bob:0};
function resetMotion05(){Object.assign(motion05,{vx:0,vz:0,eye:null,phase:0,bob:0});}
function tickWalk(dt){if(!world28){resetMotion05();let x=player25.x,z=player25.z;const r=battleWalk28(dt);if(practice39&&b&&!b.paused&&!b.finished&&practice39.step===5){practice39.distance+=Math.hypot(player25.x-x,player25.z-z);progress39('walk');}return r;}
 dt=clamp(dt,0,.12);let f=(inputs.w||inputs.arrowup?1:0)-(inputs.s||inputs.arrowdown?1:0),v=(inputs.d?1:0)-(inputs.a?1:0);if(inputs.arrowleft)heading25+=dt;if(inputs.arrowright)heading25-=dt;
 const a=motion05,norm=Math.max(1,Math.hypot(f,v)),wet=height27(player25.x,player25.z)<-.3||wetWorld41(player25.x,player25.z)!==null,speed=wet?2.3:inputs.shift?10:5;
 const tx=(-Math.sin(heading25)*f+Math.cos(heading25)*v)*speed/norm,tz=(-Math.cos(heading25)*f-Math.sin(heading25)*v)*speed/norm;
 const steps=Math.max(1,Math.ceil(dt/.02)),h=dt/steps,startX=player25.x,startZ=player25.z;
 for(let j=0;j<steps;j++){
  const k=f||v?14:24,oldX=a.vx,oldZ=a.vz;
  a.vx=THREE.MathUtils.damp(a.vx,tx,k,h);a.vz=THREE.MathUtils.damp(a.vz,tz,k,h);
  if(!f&&!v&&Math.hypot(a.vx,a.vz)<.04){a.vx=0;a.vz=0;}
  const dx=(oldX+a.vx)*.5*h,dz=(oldZ+a.vz)*.5*h;
  if(!blocked28(player25.x+dx,player25.z))player25.x+=dx;else a.vx=0;
  if(!blocked28(player25.x,player25.z+dz))player25.z+=dz;else a.vz=0;
 }
 let old=location;stream27();mode=location===RT_HOME?'capital':'explore';if(old!==location){dock();refresh();}
 const nowWet=height27(player25.x,player25.z)<-.3||wetWorld41(player25.x,player25.z)!==null;
 player25.y=surface27(player25.x,player25.z)+(nowWet?.65:1.75);
 const moved=Math.hypot(player25.x-startX,player25.z-startZ),rate=moved/Math.max(.001,dt);
 if(a.eye===null||Math.abs(a.eye-player25.y)>1.2)a.eye=player25.y;
 a.eye=THREE.MathUtils.damp(a.eye,player25.y,18,dt);a.eye=clamp(a.eye,player25.y-.15,player25.y+.20);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 a.phase+=moved*3.1;a.bob=THREE.MathUtils.damp(a.bob,reduced||nowWet?0:Math.min(.045,rate*.0045),12,dt);
 let near=nearStation();E('prompt25').hidden=!near;if(near)E('prompt25').textContent='E · '+near.sub;
 cam.position.copy(player25);cam.position.y=a.eye+Math.sin(a.phase)*a.bob;cam.rotation.set(pitch25,heading25,0,'YXZ');
}
window.addEventListener('blur',resetMotion05);document.addEventListener('visibilitychange',resetMotion05);document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv)resetMotion05();});`+s.slice(b);
const anchor='function openWorld28(x,z,hd=0,pt=-.08){';if(s.split(anchor).length!==2)throw Error('World reset anchor missing');s=s.replace(anchor,anchor+'resetMotion05();');
const camera='function camera25(v){view=v;';if(s.split(camera).length!==2)throw Error('Camera reset anchor missing');s=s.replace(camera,'function camera25(v){resetMotion05();view=v;');
writeFileSync(output,s,'utf8');
