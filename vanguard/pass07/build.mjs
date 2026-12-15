import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass06.html Pass07.html');
let s=readFileSync(input,'utf8');
function replace(a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,80));s=s.replace(a,b);}
replace('let mapC=null,mapFor=null;\nfunction makeMapTexture',`let mapC=null,mapFor=null;
// Pass 07: conservative visibility check in the software renderer. World-space
// AABBs remain conservative even for rotated children of scaled groups.
const clip07=new THREE.Frustum(),projection07=new THREE.Matrix4(),viewProjection07=new THREE.Matrix4(),bounds07=new THREE.Box3(),light07=new THREE.Vector3(-.4,.8,.35).normalize(),stats07={visited:0,culled:0,polygons:0};
function makeMapTexture`);
replace('let draw=[],roadBias37=0;function add(poly,color,shade=1){',`let draw=[],roadBias37=0;
stats07.visited=stats07.culled=stats07.polygons=0;
// Match the compatibility renderer's actual projection, including a 2px stroke margin.
const x07=near*(w/2+2)/f,y07=near*(h/2+2)/f;
projection07.makePerspective(-x07,x07,y07,-y07,near,1e6);
clip07.setFromProjectionMatrix(viewProjection07.multiplyMatrices(projection07,inv));
function add(poly,color,shade=1){stats07.polygons++;`);
replace('scene.traverseVisible(m=>{if(!m.isMesh)return;roadBias37=m.userData.road37?12:0;let g=m.geometry,p=g.attributes.position,color=',`scene.traverseVisible(m=>{if(!m.isMesh)return;stats07.visited++;let g=m.geometry;if(m.frustumCulled!==false&&!m.isInstancedMesh){if(!g.boundingBox)g.computeBoundingBox();if(g.boundingBox&&!g.boundingBox.isEmpty()){bounds07.copy(g.boundingBox).applyMatrix4(m.matrixWorld);if(!clip07.intersectsBox(bounds07)){stats07.culled++;return;}}}roadBias37=m.userData.road37?12:0;let p=g.attributes.position,color=`);
replace('n.dot(V(-.4,.8,.35).normalize())*.23','n.dot(light07)*.23');
replace('return {getPixelRatio:()=>1,setSize(x,y){w=x;h=y;canvas.width=x;canvas.height=y;},render,software:true};}',`return {getPixelRatio:()=>1,setSize(x,y){w=x;h=y;canvas.width=x;canvas.height=y;},render,software:true,get renderStats07(){return {...stats07}}};}`);
writeFileSync(output,s,'utf8');
