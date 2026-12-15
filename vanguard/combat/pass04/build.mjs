import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');
let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
replace('function move54(a,p,dx,dz,r=1){let nx=p.x+dx,nz=p.z+dz;if(!collision54(a,nx,p.z,r))p.x=nx;if(!collision54(a,p.x,nz,r))p.z=nz;p.y=height54(p.x,p.z);}',`function move54(a,p,dx,dz,r=1){
 if(!Number.isFinite(dx)||!Number.isFinite(dz)||!Number.isFinite(r)||r<=0)return;
 const span=Math.max(Math.abs(dx),Math.abs(dz)),size=Math.min(.5,r*.5),steps=Math.max(1,Math.ceil(span/size));
 // Reject abnormal displacements rather than allow a tunneling-sized step.
 if(steps>128)return;
 const sx=dx/steps,sz=dz/steps;
 for(let i=0;i<steps;i++){let nx=p.x+sx,nz=p.z+sz;if(!collision54(a,nx,p.z,r))p.x=nx;if(!collision54(a,p.x,nz,r))p.z=nz;}
 p.y=height54(p.x,p.z);
}`);
writeFileSync(output,s);console.log('Built '+output);
