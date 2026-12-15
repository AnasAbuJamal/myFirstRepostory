import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function syncPlayerVisual21(a,prefs){
 const p=a.player,root=p.model?.root;if(!root)return;
 const pos=p.pos,valid=Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&Number.isFinite(pos.z)&&Number.isFinite(p.yaw);
 root.visible=valid&&!!p.chase&&!a.respawn&&Number.isFinite(p.hp)&&p.hp>0;
 if(!valid)return;
 const speed=p.ground19?.speed??0,ground=p.kind==='tank'||p.kind==='cannon';
 const bob=ground&&root.visible&&!a.paused&&!a.finished&&!prefs.reducedMotion&&Number.isFinite(speed)&&speed>0&&Number.isFinite(a.elapsed)? .08*Math.min(1,speed/48)*(.5+.5*Math.sin(a.elapsed*8)):0;
 const y=pos.y+bob;
 if(root.position.x!==pos.x||root.position.y!==y||root.position.z!==pos.z)root.position.set(pos.x,y,pos.z);
 if(root.rotation.y!==p.yaw)root.rotation.y=p.yaw;
}
`;
replace('function tickGrand54(a,dt){',helper+'function tickGrand54(a,dt){');
replace('p.model.root.position.copy(p.pos);p.model.root.rotation.y=p.yaw;p.model.root.visible=p.chase&&!a.respawn;','syncPlayerVisual21(a,preferences09());');
replace('p.model.root.visible=!!p.chase&&!a.respawn;G54(\'viewmodel\')','syncPlayerVisual21(a,prefs09);G54(\'viewmodel\')');
writeFileSync(output,s);console.log('Built '+output);
