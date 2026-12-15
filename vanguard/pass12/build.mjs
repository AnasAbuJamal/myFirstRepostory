import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass11.html Pass12.html');
let s=readFileSync(input,'utf8');
const start=s.indexOf('function cityMeshes33('),end=s.indexOf('\n// Pass 11:',start);if(start<0||end<0)throw Error('Missing city generator');
s=s.slice(0,start)+`// Pass 12: original visual-only district architecture. Same lot sizes and collision rectangles.
function cityMeshes33(g,i,obstacles,battle=false){let c=existing33(i);if(!c)return;let p=origin27(i),h=(x,z)=>battle?localHeight(x,z,i):height27(p.x+x,p.z+z);
for(let n=0;n<16;n++){let v=c.lots[n];if(!v)continue;let {x,z}=lotPos33(n),y=h(x,z),k=v.k;
if(v.left>0){box25(g,'#b5a184',x,y+.18,z,24,.3,23);for(let dx of [-10,10])for(let dz of [-10,10])box25(g,'#e0b96f',x+dx,y+1.5,z+dz,.3,3,.3);continue;}
const r=new THREE.Group();r.position.set(x,y,z);g.add(r);r.userData.district12=k;
const q=(col,X,Y,Z,W,H,D)=>box25(r,col,X,Y,Z,W,H,D,false);
if(k==='park'){q('#73995d',0,.15,0,24,.22,24);q('#d4c6aa',0,.30,0,2,.08,24);q('#d4c6aa',0,.30,0,24,.08,2);q('#c6b69c',0,.32,0,5,.1,5);mesh(r,cyl,'#93b7b7',0,.46,0,1.8,.25,1.8,false);mesh(r,cyl,'#b6a88d',0,.65,0,.28,.65,.28,false);for(let dx of [-7,7])for(let dz of [-7,7]){tree(g,x+dx,z+dz,y,.9);q('#476b40',dx*.6,.65,dz*.95,3,1,1.2);}for(let dx of [-4,4]){q('#987957',dx,.64,2,2.2,.16,.7);q('#656d62',dx,.35,2,1.8,.55,.4);}continue;}
let w=k==='factory'?27:k==='home'?20:22,d=k==='factory'?24:20,ht=k==='home'?12:k==='market'?9:7;
q('#b8b5aa',0,.10,0,w+5,.19,d+5);
const glass='#41606b',stone='#e2d5bb',metal='#657780';
if(k==='home'){facade(r,0,0,w,d,ht,'house',0);for(let dx of [-6,0,6]){q('#9c795c',dx,5.5,d/2+.22,3,.24,.4);q('#e8d9be',dx,5.8,d/2+.40,3,.55,.12);q('#e8d9be',dx,8.8,d/2+.40,3,.55,.12);}q('#b89b72',0,.27,d/2+1,7,.35,1.7);}
else if(k==='market'){q('#c8c0ac',0,ht/2,0,w,ht,d);q('#567f74',0,ht+.18,0,w+.4,.36,d+.4);q('#e3dac5',0,3.5,d/2+.1,w,.3,.2);for(let dx of [-8,-4,0,4,8]){q(glass,dx,1.9,d/2+.15,3.3,2.8,.15);q(stone,dx,3.45,d/2+.40,3.6,.16,.8);q(glass,dx,6.2,d/2+.15,2.9,2.2,.14);q('#789c89',dx,3.2,d/2+.7,3.6,.23,1.2);}for(let dx of [-8,0,8])q('#b4b9aa',dx,ht+.7,-3,2,1,3);}
else if(k==='power'){q('#9eacac',0,ht/2,0,w,ht,d);q(metal,0,ht+.2,0,w+.4,.4,d+.4);for(let dx of [-6,6]){mesh(r,cyl,'#cbd2cb',dx,ht+1.6,0,2,3.2,2,false);mesh(r,cyl,'#839294',dx,ht+3.25,0,2.1,.3,2.1,false);}for(let dx of [-7,-3,1,5]){q('#4a5f65',dx,3,d/2+.13,2,3.4,.18);for(let yy of [2.2,3,3.8])q('#b3bec0',dx,yy,d/2+.25,2,.1,.12);}q('#c9ae77',0,.18,d/2+1,8,.18,2);}
else if(k==='material'||k==='factory'){const wall=k==='material'?'#a9937a':'#acb8b6';q(wall,0,ht/2,0,w,ht,d);q('#64747a',0,ht+.2,0,w+.3,.4,d+.3);for(let dx of [-w*.3,0,w*.3]){q('#819397',dx,ht+.85,0,4,1.2,d*.72);q('#c3ccc4',dx,ht+1.48,0,4.3,.12,d*.72);q(glass,dx,4.8,d/2+.15,3,1.5,.14);}for(let dx of [-7,7])q('#687a7f',dx,2,d/2+.20,4,4,.28);q('#d7c7a8',0,2.2,d/2+.17,2.4,4.4,.24);}
else if(k==='logistics'){q('#a1adba',0,ht/2,0,w,ht,d);q('#536c79',0,ht+.22,0,w+.35,.44,d+.35);for(let dx of [-6,0,6]){q('#435d69',dx,2,d/2+.15,4.3,4,.2);for(let yy of [1,2,3])q('#9faeae',dx,yy,d/2+.28,4.1,.10,.1);q('#c3b495',dx,.20,d/2+1.5,4.4,.38,2.5);}q('#e2dac5',0,5.4,d/2+.13,w*.8,.44,.16);}
obstacles.push({x,z,w,d});}}
`+s.slice(end);writeFileSync(output,s,'utf8');
