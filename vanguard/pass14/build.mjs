import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass13.html Pass14.html');
let s=readFileSync(input,'utf8');
const a=' // Walkways connect existing finished buildings and parks to the adjacent street.';
if(s.split(a).length!==2)throw Error('Expected unique street anchor');
s=s.replace(a,` // Pass 14: decorative streetscape on the existing grid. No simulation changes.
 // Mark local pedestrian crossings away from the original highway.
 for(let ix=1;ix<4;ix++)for(let iz=1;iz<4;iz++){
  const x=lines[ix],z=lines[iz];if(roadNear37(i,x,z,12))continue;
  for(let k=-3;k<=3;k++){const t=k*.85;quad('#f0e9d8',x+t-.24,z+4,x+t+.24,z+6.2,.34);quad('#f0e9d8',x+4,z+t-.24,x+6.2,z+t+.24,.34);}
 }
 // Paving joints and planted strips follow the same sampled terrain as the streets.
 for(let axis of ['x','z'])for(let l of lines)for(let j=0;j<4;j++){
  const a=lines[j]+7,b=lines[j+1]-7;
  for(let sign of [-1,1])for(let t=a;t<b;t+=4){let x=axis==='x'?t:l+sign*4.65,z=axis==='x'?l+sign*4.65:t;
   if(roadNear37(i,x,z,6))continue;
   if(axis==='x')quad('#959a91',x-.035,z-.9,x+.035,z+.9,.30);else quad('#959a91',x-.9,z-.035,x+.9,z+.035,.30);
  }
 }
 const furniture=new Map();
 function solid(color,x,z,y,w,h,d){let b=furniture.get(color);if(!b){b={v:[],idx:[]};furniture.set(color,b);}let k=b.v.length/3,base=cube.attributes.position;for(let j=0;j<base.count;j++)b.v.push(x+base.getX(j)*w,y+base.getY(j)*h,z+base.getZ(j)*d);for(let j=0;j<cube.index.count;j++)b.idx.push(k+cube.index.getX(j));}
 for(let j=0;j<16;j++){
  const lot=c.lots[j];if(!lot||lot.left>0)continue;const {x,z}=lotPos33(j);
  // Place lamp and planters in the lot's front setback, off the existing walkways and highways.
  for(const sign of [-1,1]){const X=x+sign*11,Z=z+16;if(roadNear37(i,X,Z,7))continue;const Y=yAt(X,Z);
   quad('#b8a992',X-2.7,Z-1.25,X+2.7,Z+1.25,.33);
   quad('#4b7048',X-2.4,Z-1,X+2.4,Z+1,.36);
   for(let off of [-1.55,0,1.55])solid('#648550',X+off,Z,Y+.65,1.1,.85,1.15);
  }
  const X=x+5.2,Z=z+18.1;if(!roadNear37(i,X,Z,7)){const Y=yAt(X,Z);solid('#495957',X,Z,Y+.45,.75,.55,.75);solid('#354b4b',X,Z,Y+2.8,.26,5,.26);solid('#354b4b',X-.65,Z,Y+5.25,1.55,.25,.28);solid('#d8c28f',X-1.25,Z,Y+5.10,.65,.20,.65);}
 }
 for(const [color,b] of furniture){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.v,3));geo.setIndex(b.idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,material(color));m.userData.disposable25=true;m.userData.streetscape14=true;m.receiveShadow=true;g.add(m);}
`+a);
writeFileSync(output,s,'utf8');
