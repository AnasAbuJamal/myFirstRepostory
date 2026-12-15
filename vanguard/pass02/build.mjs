import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass01.html Pass02.html');
let s=readFileSync(input,'utf8');
function replace(a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,70));s=s.replace(a,b);}
function fn(a,b,body){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error('Missing function '+a);s=s.slice(0,i)+body+'\n'+s.slice(j);}
fn('function tree(p,x,z,y,scale=1)','function oldLocalHeight41',`// Pass 02: deterministic tree variations, same four meshes per tree.
function tree(p,x,z,y,scale=1){
 const seed=Math.abs(Math.round(x*53+z*97)),s=scale*(.9+(seed%7)*.035),broad=seed%3!==0;
 mesh(p,cyl,['#695442','#77614b','#5f5040'][seed%3],x,y+1.15*s,z,.15*s,2.3*s,.15*s);
 if(broad){const leaves=['#496d42','#638449','#799753'];
  for(let k=0;k<3;k++){let angle=(seed%9)*.7+k*2.09;mesh(p,ball,leaves[(k+seed)%3],x+Math.cos(angle)*.48*s,y+(2.6+k*.42)*s,z+Math.sin(angle)*.48*s,(1.17-k*.09)*s,(1.2-k*.08)*s,(1.02-k*.04)*s);}
 }else for(let k=0;k<3;k++)mesh(p,cone,['#385c46','#4c7653','#688858'][k],x,y+(2.15+k*.85)*s,z,(1.36-k*.24)*s,2.1*s,(1.36-k*.24)*s);
}`);
fn('function terrainColor41(i,h,x,z)','// Map transitions',`// Color only: preserve elevations, water and pathfinding.
function terrainColor41(i,h,x,z){let a=basin41(i),r=a?lakeRadius41(a,x,z):9,o=origin27(i),wx=o.x+x,wz=o.z+z;
 let c=new THREE.Color(r<1.08?'#aca17b':i===RT_HOME?'#78905f':h>80?'#d4d6cb':h>48?'#8b9182':h>26?'#758765':h>12?'#7e945f':'#8ca569');
 let n=Math.sin(wx*.037)*Math.cos(wz*.043)*.5+Math.sin(wx*.147+wz*.109)*.23+Math.cos(wx*.31-wz*.23)*.13;
 return c.multiplyScalar(1+n*(i===RT_HOME?.32:.25));
}`);
replace("box25(sc,'#c9c2ac',0,.12,6,66,.14,3,false);box25(sc,'#c9c2ac',0,.12,-3,3,.14,23,false);box25(sc,'#c9c2ac',0,.11,-13,37,.14,23,false);",`// Existing campus paths and plaza: stone bands, paving joints and planted borders.
 box25(sc,'#a49b86',0,.10,6,66,.10,3.5,false);box25(sc,'#d5c9af',0,.16,6,66,.08,2.9,false);
 box25(sc,'#a49b86',0,.10,-3,3.5,.10,23,false);box25(sc,'#d5c9af',0,.16,-3,2.9,.08,23,false);
 box25(sc,'#b4a88e',0,.10,-13,37.5,.10,23.5,false);box25(sc,'#d6cab0',0,.16,-13,37,.08,23,false);
 for(let x=-32;x<=32;x+=2.5)box25(sc,'#b9ac94',x,.204,6,.028,.012,2.9,false);
 for(let z=-23;z<=-2;z+=2.1)box25(sc,'#b9ac94',0,.204,z,37,.012,.035,false);
 for(let x=-17;x<=17;x+=2.5)box25(sc,'#c4b79e',x,.205,-13,.035,.012,22,false);
 for(const sign of [-1,1]){box25(sc,'#a49b86',sign*4.1,.08,13,1.5,.1,9,false);box25(sc,'#56764a',sign*4.1,.14,13,1.25,.1,8.7,false);for(let z=9;z<=17;z+=1.6)mesh(sc,ball,'#426b40',sign*4.1,.32,z,.49,.33,.49,false);}
 `);
replace("[[verts,idx,'#414b50'],[marks,markIdx,'#f5dfa2'],[edges,edgeIdx,'#c9d1ce']]","[[verts,idx,'#46504f'],[marks,markIdx,'#e7cb83'],[edges,edgeIdx,'#e5ded1']]");
replace("new THREE.HemisphereLight('#eef6ff','#66744d',2.2)","new THREE.HemisphereLight('#e8f3ff','#71805c',1.75)");
replace("new THREE.DirectionalLight('#ffe4ba',2.7)","new THREE.DirectionalLight('#ffebca',3.0)");
writeFileSync(output,s,'utf8');
