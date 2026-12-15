// Pass 24: original capital-only architecture. Same building footprint and interaction points.
function academy24(parent,x,z){
 const g=new THREE.Group();g.name='Academy24';g.position.set(x,0,z);parent.add(g);
 const stone='#c5a785',ivory='#f0dfbe',shadow='#795d48',tile='#246d70',gold='#b48750',roof='#394f58',glass='#304b58';
 const B=(c,x,y,z,w,h,d)=>box25(g,c,x,y,z,w,h,d,true),F=7.5;
 function panel(points,c,Z){const pos=points.flatMap(([x,y])=>[x,y,Z]),idx=[];for(let i=1;i<points.length-1;i++)idx.push(0,i,i+1);let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,material(c));m.userData.archProfile03=points.length;m.receiveShadow=true;g.add(m);return m;}
 function arch(cx,base,r,straight,Z,c){let pts=[[cx-r,base],[cx+r,base],[cx+r,base+straight]];for(let k=1;k<=16;k++){let a=k*Math.PI/16;pts.push([cx+r*Math.cos(a),base+straight+r*Math.sin(a)]);}return panel(pts,c,Z);}
 function trim(cx,base,r,straight,Z,t){for(let k=0;k<12;k++){let a=k*Math.PI/12,b=(k+1)*Math.PI/12,R=r+t;panel([[cx+r*Math.cos(a),base+straight+r*Math.sin(a)],[cx+R*Math.cos(a),base+straight+R*Math.sin(a)],[cx+R*Math.cos(b),base+straight+R*Math.sin(b)],[cx+r*Math.cos(b),base+straight+r*Math.sin(b)]],k%2?ivory:'#d2b28c',Z);}for(let s of [-1,1])B(ivory,cx+s*(r+t/2),base+straight/2,Z-.06,t,straight,.16);}
 function diamond(cx,cy,r,c,Z){panel([[cx,cy-r],[cx+r,cy],[cx,cy+r],[cx-r,cy]],c,Z);}
 function win(cx,base,r,straight,Z){arch(cx,base-.12,r+.14,straight+.12,Z,ivory);arch(cx,base,r,straight,Z+.10,glass);trim(cx,base,r,straight,Z+.15,.13);B('#a6b9b7',cx,base+straight*.55,Z+.20,.065,straight*1.45,.045);B('#a6b9b7',cx,base+straight*.68,Z+.20,r*1.86,.065,.045);B(ivory,cx,base-.12,Z+.13,r*2+.42,.16,.40);}
 stoneBody09(g,stone,0,4.5,0,30,9,15,true);B(shadow,0,.30,0,30.2,.60,15.2);
 for(const [y,h,w,d,c] of [[.66,.16,30.3,15.3,ivory],[3.05,.20,30.2,15.2,ivory],[5.97,.18,30.2,15.2,ivory],[8.65,.19,30.3,15.3,gold],[8.88,.26,30.6,15.6,ivory],[9.12,.22,30.8,15.8,shadow],[9.36,.26,30.9,15.9,roof]])B(c,0,y,0,w,h,d);
 for(const s of [-1,1])for(let f=0;f<3;f++)for(let j=-2;j<=2;j++){let yy=1.45+f*2.85,zz=j*2.75;B(ivory,s*15.07,yy,zz,.17,1.83,1.39);B(glass,s*15.19,yy,zz,.11,1.53,1.09);B(ivory,s*15.20,yy-.91,zz,.40,.12,1.65);}
 for(let f=0;f<3;f++)for(let j=-4;j<=4;j++){let yy=1.45+f*2.85;B(ivory,j*3.05,yy,-7.57,1.55,1.83,.17);B(glass,j*3.05,yy,-7.68,1.23,1.53,.11);}
 for(const s of [-1,1])for(const offset of [4.8,8.05,11.30])for(let f=0;f<3;f++)win(s*offset,.77+f*2.83,.76,1.00,F+.10);
 for(const cx of [-13.1,-9.7,-6.4,-3.2,3.2,6.4,9.7,13.1]){B('#e0c8a4',cx,4.55,F+.10,.24,8.0,.24);B(ivory,cx,8.46,F+.19,.48,.28,.39);B(shadow,cx,.60,F+.15,.38,.31,.33);}
 // Main portal and geometric tile decoration.
 B('#d5b58e',0,4.55,7.64,6.4,9.1,.38);B(tile,0,3.02,7.96,5.80,5.45,.15);B(ivory,0,5.80,8.05,6.12,.27,.34);B(gold,0,6.04,8.10,6.16,.16,.25);
 arch(0,.10,1.76,2.65,8.14,ivory);arch(0,.12,1.49,2.56,8.25,'#423e36');trim(0,.12,1.49,2.56,8.36,.25);
 B('#705240',0,1.37,8.40,.07,2.45,.05);for(let s of [-1,1]){B(gold,s*.23,1.35,8.44,.065,.35,.055);B(ivory,s*2.73,.38,8.09,.63,.43,.60);mesh(g,cyl,ivory,s*2.73,2.8,8.09,.22,4.4,.22);B(ivory,s*2.73,5.13,8.09,.63,.33,.61);for(let yy of [.9,1.6,2.3,3.0,3.7,4.4,5.1])diamond(s*2.2,yy,.19,ivory,8.10);}
 for(let j=-5;j<=5;j++)diamond(j*.46,5.56,.17,j%2?gold:ivory,8.12);
 win(0,6.33,.89,1.20,7.98);for(let s of [-1,1])win(s*1.83,6.52,.52,.94,7.99);
 B(stone,0,9.72,4.2,6.5,.95,6);B(ivory,0,10.20,4.2,6.8,.22,6.3);let top=mesh(g,cone,roof,0,11.20,4.2,4.0,2.0,4.0);top.rotation.y=Math.PI/4;
 for(let j=-9;j<=9;j++){if(Math.abs(j)<3)continue;B(ivory,j*1.45,9.58,7.27,.72,.62,.48);}
 for(let s of [-1,1]){const tx=s*13.25,tz=5.75;stoneBody09(g,stone,tx,5.55,tz,3.5,11.1,3.5,true);for(const yy of [8.92,10.82,11.12])B(ivory,tx,yy,tz,3.8,.21,3.8);win(tx,9.32,.57,.90,7.72);B(tile,tx,11.36,tz,3.65,.28,3.65);B(shadow,tx,11.67,tz,3.88,.25,3.88);let cap=mesh(g,cone,roof,tx,12.89,tz,2.85,2.6,2.85);cap.rotation.y=Math.PI/4;B(gold,tx,14.26,tz,.13,.50,.13);mesh(g,ball,gold,tx,14.55,tz,.14,.14,.14);}
 for(let j=-3;j<=3;j++)B(j%2?tile:ivory,j*.42,.213,9.7,.38,.018,.38);
 return g;
}
