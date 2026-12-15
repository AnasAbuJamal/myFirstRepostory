import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass15.html Pass16.html');
let s=readFileSync(input,'utf8');function replace(a,b){if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);s=s.replace(a,b);}
replace('function cityMeshes33(g,i,obstacles,battle=false){let c=existing33(i);if(!c)return;',`// Pass 16: cached approximate daylight occlusion for existing urban surfaces.
function cityShade16(m,key,ids){const boxes=m.parent?.userData.cityShadow16;if(!boxes?.length)return 1;
 const cache=m.userData.shadowCache16??=new Map();if(cache.has(key))return cache.get(key);
 const p=m.geometry.attributes.position;let x=0,y=0,z=0;for(const j of ids){x+=p.getX(j);y+=p.getY(j);z+=p.getZ(j);}x/=ids.length;y/=ids.length;z/=ids.length;
 function blocked(X,Y,Z){for(const a of boxes){let lo=Math.max(0,a.y-Y),hi=a.y+a.h-Y;if(hi<=lo)continue;
 lo=Math.max(lo,(X-a.x-a.w/2)/.65,(a.z-a.d/2-Z)/.45);hi=Math.min(hi,(X-a.x+a.w/2)/.65,(a.z+a.d/2-Z)/.45);if(hi>lo)return 1;}return 0;}
 let hit=blocked(x,y,z)*2;for(const j of ids)hit+=blocked((x+p.getX(j))/2,(y+p.getY(j))/2,(z+p.getZ(j))/2);const shade=1-.48*hit/(ids.length+2);cache.set(key,shade);return shade;
}
function cityMeshes33(g,i,obstacles,battle=false){let c=existing33(i);if(!c)return;if(!battle)g.userData.cityShadow16=[];`);
replace("let w=k==='factory'?27:k==='home'?20:22,d=k==='factory'?24:20,ht=k==='home'?12:k==='market'?9:7;", "let w=k==='factory'?27:k==='home'?20:22,d=k==='factory'?24:20,ht=k==='home'?12:k==='market'?9:7;if(!battle)g.userData.cityShadow16.push({x,z,y,w,d,h:ht});");
replace('const q=(col,X,Y,Z,W,H,D)=>box25(r,col,X,Y,Z,W,H,D,false);','const q=(col,X,Y,Z,W,H,D)=>box25(r,col,X,Y,Z,W,H,D,!battle&&W>8&&H>3&&D>8);');
replace('add(v,avg,clamp(.97+sl,.75,1.12),avg.g>avg.r&&avg.g>avg.b);','add(v,avg,clamp(.97+sl,.75,1.12)*cityShade16(m,ids[0],ids),avg.g>avg.r&&avg.g>avg.b);');
replace('for(let j=0;j<6;j++)add(faces[j].map(k=>v[k]),color,shades[j],m.userData.stone09?', "for(let j=0;j<6;j++)add(faces[j].map(k=>v[k]),color,((mode==='explore'&&world28&&existing33(location))?[.76,1.03,.70,1.18,1.00,.78]:shades)[j],m.userData.stone09?");
replace('add(v,color,clamp(.86+n.dot(light07)*.23,.58,1.15));','add(v,color,clamp(.86+n.dot(light07)*.23,.58,1.15)*(m.userData.streets13?cityShade16(m,j,[ind.getX(j),ind.getX(j+1),ind.getX(j+2)]):1));');
replace('rr.render(sc,cam);labels();',`// Center the existing WebGL shadow camera on the streamed city.
if(!rr.software&&world28&&mode==='explore'&&view!=='flight'&&existing33(location)){const sun=sc.children.find(o=>o.isDirectionalLight);if(sun&&sun.userData.city16!==location){const p=origin27(location),y=height27(p.x,p.z);sun.target.position.set(p.x,y,p.z);sun.position.set(p.x-65,y+100,p.z+45);if(!sun.target.parent)sc.add(sun.target);Object.assign(sun.shadow.camera,{left:-145,right:145,top:145,bottom:-145,near:1,far:360});sun.shadow.camera.updateProjectionMatrix();sun.userData.city16=location;}}else if(!rr.software){const sun=sc.children.find(o=>o.isDirectionalLight);if(sun?.userData.city16!==undefined){sun.target.position.set(0,0,0);sun.position.set(-65,100,45);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();delete sun.userData.city16;}}
rr.render(sc,cam);labels();`);
writeFileSync(output,s,'utf8');
