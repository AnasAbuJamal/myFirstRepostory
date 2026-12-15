import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass12.html Pass13.html');
let s=readFileSync(input,'utf8');
const anchor='// Pass 12: original visual-only district architecture.';
if(s.split(anchor).length!==2)throw Error('City generator anchor not found');
s=s.replace(anchor,`// Pass 13: batched, terrain-conforming visual streets for existing city blocks.
function streets13(g,i,c){
 const p=origin27(i),tm=g.children.find(o=>o.userData.airTerrain27),grid=tm?.geometry.attributes.position,n=tm?.geometry.parameters.widthSegments;
 function yAt(x,z){if(!grid||!n)return height27(p.x+x,p.z+z);let u=clamp((x/tile27+.5)*n,0,n),v=clamp((z/tile27+.5)*n,0,n),a=Math.min(n-1,Math.floor(u)),b=Math.min(n-1,Math.floor(v)),f=u-a,t=v-b,k=b*(n+1)+a,A=grid.getY(k),B=grid.getY(k+1),C=grid.getY(k+n+1),D=grid.getY(k+n+2);return f+t<=1?A+(B-A)*f+(C-A)*t:D+(C-D)*(1-f)+(B-D)*(1-t);}
 const batches=new Map(),lines=[-96,-48,0,48,96];
 function quad(color,x0,z0,x1,z1,lift){if(x1<=x0||z1<=z0)return;let b=batches.get(color);if(!b){b={v:[],idx:[]};batches.set(color,b);}const k=b.v.length/3;for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]])b.v.push(x,yAt(x,z)+lift,z);b.idx.push(k,k+2,k+1,k+1,k+2,k+3);}
 function strip(color,axis,fixed,a,b,width,lift){for(let x=a;x<b-1e-5;x+=4){let end=Math.min(x+4,b);if(axis==='x')quad(color,x,fixed-width/2,end,fixed+width/2,lift);else quad(color,fixed-width/2,x,fixed+width/2,end,lift);}}
 // Existing lot grid is 48 units wide; use the spaces between footprints.
 for(let axis of ['x','z'])for(let l of lines){
  // A single paved surface through each intersection; avoid double-drawn cross streets.
  if(axis==='x')strip('#46504f',axis,l,-100,100,7,.23);
  else for(let j=0;j<lines.length-1;j++)strip('#46504f',axis,l,lines[j]+3.5,lines[j+1]-3.5,7,.23);
  for(let j=0;j<lines.length-1;j++)for(let sign of [-1,1]){
   let a=lines[j]+5.2,b=lines[j+1]-5.2;
   strip('#b4b6ac',axis,l+sign*4.65,a,b,2,.27);
   strip('#e0d8c5',axis,l+sign*3.55,a,b,.15,.31);
   if(sign===1)for(let t=a+2;t<b-2;t+=11){let xx=axis==='x'?t:l,zz=axis==='x'?l:t;if(!roadNear37(i,xx,zz,7))strip('#dfc78c',axis,l,t,Math.min(t+3.5,b),.13,.30);}
  }
 }
 // Walkways connect existing finished buildings and parks to the adjacent street.
 for(let j=0;j<16;j++){const lot=c.lots[j];if(!lot||lot.left>0)continue;let {x,z}=lotPos33(j),front=lot.k==='park'||lot.k==='factory'?12:10;strip('#c7bda6','z',x,z+front+.3,z+19.8,3,.29);}
 for(const [color,b] of batches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.v,3));geo.setIndex(b.idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:1}));m.userData.road37=true;m.userData.streets13=true;m.userData.disposable25=true;m.receiveShadow=true;g.add(m);}
}
`+anchor);
const call='cityMeshes33(g,i,g.userData.obstacles28);roadMesh37(g,i);';if(s.split(call).length!==2)throw Error('Chunk anchor not found');s=s.replace(call,'cityMeshes33(g,i,g.userData.obstacles28);if(existing33(i))streets13(g,i,existing33(i));roadMesh37(g,i);');
const bias='roadBias37=m.userData.road37?12:0;';if(s.split(bias).length!==2)throw Error('Renderer anchor not found');s=s.replace(bias,'roadBias37=m.userData.streets13?10:m.userData.road37?12:0;');
writeFileSync(output,s,'utf8');
