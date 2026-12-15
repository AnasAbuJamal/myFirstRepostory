import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass07.html Pass08.html');
let s=readFileSync(input,'utf8');function replace(a,b){if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a.slice(0,80));s=s.replace(a,b)}
// Canvas texture is created lazily, once. Original art, deterministic seed.
replace('function terrainColor41(i,h,x,z){',`function terrainDetail08(){
 if(terrainDetail08.cached)return terrainDetail08.cached;
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),im=ctx.createImageData(128,128);let n=102977;
 for(let i=0;i<128*128;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;let x=i%128,y=i>>7;const patch=Math.sin(x*Math.PI/16)*Math.sin(y*Math.PI/16)*8;const v=Math.round(221+patch+(n/4294967296-.5)*38);im.data.set([v,v,v,255],i*4);}
 ctx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return terrainDetail08.cached=tex;
}
function terrainMaterial08(geo){const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});if(!rr.software){let uv=geo.attributes.uv,p=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/4,-p.getZ(i)/4);uv.needsUpdate=true;mat.map=terrainDetail08();}return mat;}
function terrainColor41(i,h,x,z){`);
replace('let m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;m.userData.disposable25=true;','let m=new THREE.Mesh(geo,terrainMaterial08(geo));m.receiveShadow=true;m.userData.disposable25=true;');
replace('let m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.userData.airTerrain27=true;','let m=new THREE.Mesh(geo,terrainMaterial08(geo));m.userData.airTerrain27=true;');
replace("i===RT_HOME?'#78905f'","i===RT_HOME?'#83965c'");
replace('return c.multiplyScalar(1+n*(i===RT_HOME?.32:.25));','return c.multiplyScalar(1+n*(i===RT_HOME?.38:.28));');
// Texture is painted over the existing projected surface, preserving polygon clipping and painter order.
replace('function add(poly,color,shade=1){stats07.polygons++;',`let grain08=null;
function add(poly,color,shade=1,ground08=false){stats07.polygons++;`);
replace("draw.push({d,depth:depth-roadBias37,c:'#'+c.getHexString()});}",`let detail=null;if(ground08&&depth<65){const p=cl.map(v=>v.clone().applyMatrix4(camera.matrixWorld));let best=0;for(let j=1;j<d.length-1;j++){const a=p[0],b=p[j],c=p[j+1],u=d[0],v=d[j],w=d[j+1];let x=b.x-a.x,y=b.z-a.z,X=c.x-a.x,Y=c.z-a.z,det=x*Y-X*y;if(Math.abs(det)<1e-5)continue;let A=((v[0]-u[0])*Y-(w[0]-u[0])*y)/det,B=((v[1]-u[1])*Y-(w[1]-u[1])*y)/det,C=((w[0]-u[0])*x-(v[0]-u[0])*X)/det,D=((w[1]-u[1])*x-(v[1]-u[1])*X)/det;let area=Math.abs(A*D-B*C)*Math.abs(det);if(area>best){best=area;detail=[A/32,B/32,C/32,D/32,u[0]-A*a.x-C*a.z,u[1]-B*a.x-D*a.z];}}}
 draw.push({d,depth:depth-roadBias37,c:'#'+c.getHexString(),detail});}`);
replace('add(v,col,clamp(.97+sl,.75,1.12));}return;}',`let avg=new THREE.Color(0,0,0);for(const k of ids)avg.add(new THREE.Color().fromBufferAttribute(c,k));avg.multiplyScalar(.25);add(v,avg,clamp(.97+sl,.75,1.12),avg.g>avg.r&&avg.g>avg.b);}return;}`);
replace("ctx.closePath();ctx.fill();ctx.strokeStyle=o.c;ctx.lineWidth=.4;ctx.stroke();}}",`ctx.closePath();ctx.fill();if(o.detail){if(!grain08){grain08=ctx.createPattern(terrainDetail08().image,'repeat');}if(grain08&&grain08.setTransform){grain08.setTransform(new DOMMatrix(o.detail));ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.48;ctx.fillStyle=grain08;ctx.fill();ctx.restore();}}ctx.strokeStyle=o.c;ctx.lineWidth=.4;ctx.stroke();}}`);
replace("grad.addColorStop(0,'#8fb3c8');grad.addColorStop(.52,'#d3e1e3');grad.addColorStop(1,'#c5d1c7')","grad.addColorStop(0,'#719fbb');grad.addColorStop(.46,'#cadde6');grad.addColorStop(1,'#e4e5d5')");
writeFileSync(output,s,'utf8');
