import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass14.html Pass15.html');
let s=readFileSync(input,'utf8');function replace(a,b){if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);s=s.replace(a,b)}
replace('obstacles.push({x,z,w,d});}}',`// Pass 15: visual details within existing building envelopes.
districtDetail15(r,k,w,d,ht,n);obstacles.push({x,z,w,d});}}
function districtDetail15(r,k,w,d,h,n){
 const batches=new Map();
 function q(c,x,y,z,w,h,d){if(rr.software){const m=box25(r,c,x,y,z,w,h,d,false);m.userData.detail15=true;return;}if(!batches.has(c))batches.set(c,[]);batches.get(c).push([x,y,z,w,h,d]);}
 const dark='#3f5155', trim='#ded3b9', metal='#899b9c';
 if(k==='home'){
  // Dormers and chimney above the existing pitched roof.
  for(let x of [-5.2,5.2]){q('#bda68a',x,h+1.0,d*.24,2.8,1.65,2.1);q(dark,x,h+1.19,d*.24+1.07,1.6,.95,.10);q('#66564b',x,h+1.9,d*.24,3.15,.20,2.45);}
  q('#93785f',w*.30,h+1.8,-d*.10,.85,2.25,.85);q(dark,w*.30,h+2.96,-d*.10,1.08,.18,1.08);
  for(let x of [-6,0,6]){q('#a69073',x,5.22,d/2+.55,3.15,.20,.80);q('#b5a489',x,8.47,d/2+.55,3.15,.20,.80);}
 }else{
  // Edge coping and service equipment distinguish the flat roof silhouettes.
  const roof=k==='market'?'#42665e':k==='logistics'?'#425761':'#51646a';
  for(let z of [-d/2+.12,d/2-.12])q(roof,0,h+.58,z,w,.60,.38);
  for(let x of [-w/2+.12,w/2-.12])q(roof,x,h+.58,0,.38,.60,d-.6);
  if(k==='market'){
   q('#9baf9e',-w*.20,h+.42,d*.08,5,.24,5);q('#74918a',-w*.20,h+.64,d*.08,4.5,.30,4.5);
   for(let x of [-8,-4,0,4,8])q(trim,x,3.48,d/2+.88,.14,.14,1.0);
   for(let z of [-6,-2,2,6])for(let x of [-w/2-.08,w/2+.08])q('#486976',x,5.9,z,.14,2.0,2.9);
  }else if(k==='power'){
   for(let x of [-6,6]){q(dark,x,h+3.48,0,2.5,.18,2.5);q(metal,x,h+3.69,0,1.7,.24,1.7);}
   for(let z of [-5,0,5])for(let x of [-w/2-.08,w/2+.08]){q(dark,x,3.4,z,.16,2.5,2.6);for(let y of [2.7,3.4,4.1])q(metal,x+Math.sign(x)*.1,y,z,.10,.12,2.5);}
  }else if(k==='material'||k==='factory'){
   for(let x of [-w*.3,0,w*.3]){for(let z of [-d*.22,0,d*.22])q('#71898c',x,h+1.56,z,4.2,.14,.21);}
   for(let z of [-5,0,5])for(let x of [-w/2-.10,w/2+.10])q('#516d75',x,4.7,z,.18,1.45,3.4);
   for(let x of [-7,7])q('#c6b58f',x,4.1,d/2+.40,4.4,.22,.7);
  }else if(k==='logistics'){
   for(let x of [-6,0,6]){q('#9aa9a8',x,h+.40,0,2.5,.20,8.5);q('#d2d8cc',x,h+.52,0,2.15,.12,8);q('#657a82',x,4.25,d/2+.40,4.7,.24,.8);}
   for(let z of [-5,0,5])for(let x of [-w/2-.08,w/2+.08])q('#657f8b',x,4.8,z,.14,1.15,3.1);
  }
 }
 if(!rr.software){const o=new THREE.Object3D();for(const [c,parts] of batches){const m=new THREE.InstancedMesh(cube,material(c),parts.length);parts.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere?.();m.receiveShadow=true;m.userData.detail15=true;r.add(m);}}
}`);
writeFileSync(output,s,'utf8');
