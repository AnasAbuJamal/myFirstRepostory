// Pass 01 — original procedural architecture; Three.js MIT InstancedMesh API.
function facade(p,x,z,w,d,h,kind='house',y=0){
  const root=new THREE.Group();root.position.set(x,y,z);p.add(root);
  const civic=kind==='academy',industrial=kind==='military';
  const palettes=[['#d8c5a6','#e8d8bc','#73574b'],['#c6b4a1','#eadac5','#52616a'],['#c9b896','#e0ceb0','#835e49'],['#b9b9ad','#dedbd0','#53676b']];
  const seed=Math.abs(Math.round(x*173+z*257+y*41+w*79+d*61+h*31));
  const [wall,trim,roof]=civic?['#d4c0a0','#efe1c4','#52636d']:industrial?['#9da9a1','#c5cfc5','#45565b']:palettes[seed%4];
  const batches=new Map();
  function part(c,X,Y,Z,W,H,D,shadow=false){if(rr.software)return box25(root,c,X,Y,Z,W,H,D,shadow);const k=c+':'+shadow;if(!batches.has(k))batches.set(k,{c,shadow,parts:[]});batches.get(k).parts.push([X,Y,Z,W,H,D]);}
  part(wall,0,h/2,0,w,h,d,true);part('#928778',0,.25,0,w+.12,.5,d+.12,true);
  const floors=Math.max(1,Math.floor(h/2.8)),fh=h/floors;
  for(let f=1;f<floors;f++)part(trim,0,f*fh,0,w+.13,.11,d+.13);
  part(trim,0,h-.15,0,w+.2,.26,d+.2);part(roof,0,h+.12,0,w+.26,.24,d+.26,true);
  for(let side=0;side<4;side++){
    const face=side<2,sign=side%2===0?-1:1,extent=face?w:d,cols=Math.max(2,Math.floor(extent/3.2)),span=extent/cols;
    const pos=(c,a,b,wide,high,thick,shift)=>face?part(c,a,b,sign*(d/2+shift),wide,high,thick):part(c,sign*(w/2+shift),b,a,thick,high,wide);
    const ww=Math.min(1.55,span*.65),hh=Math.min(1.65,fh*.55);
    for(let f=0;f<floors;f++)for(let j=0;j<cols;j++){const a=(j-(cols-1)/2)*span,b=(f+.52)*fh;if(side===1&&f===0&&Math.abs(a)<1.25)continue;
      pos(trim,a,b,ww+.22,hh+.22,.12,.07);pos('#38515e',a,b,ww-.09,hh-.09,.10,.15);pos(trim,a,b-hh*.53,ww+.33,.11,.20,.15);
      if(!rr.software||civic){pos('#a7b6b5',a,b,.055,hh-.08,.035,.21);pos('#a7b6b5',a,b+.12,ww-.10,.055,.035,.21);}
    }
  }
  for(const X of [-w/2+.17,w/2-.17])for(const Z of [-d/2+.17,d/2-.17])part(trim,X,h/2,Z,.28,h,.28);
  const dw=Math.min(2.4,w*.36),dh=Math.min(2.65,h*.72);part(trim,0,dh/2,d/2+.07,dw+.32,dh+.23,.17);part('#423e36',0,dh/2,d/2+.18,dw,dh,.09);part('#b69b68',0,dh*.49,d/2+.24,.045,dh*.85,.035);
  if(civic){for(const sign of [-1,1]){const tx=sign*(w/2-1.6),tz=d/2-1.5;part(wall,tx,h/2+1.4,tz,3.1,h+2.8,3.1,true);part(trim,tx,h+2.65,tz,3.2,.22,3.2);part('#38515e',tx,h+1.6,tz+1.56,.72,1.25,.10);let m=mesh(root,cone,roof,tx,h+4.2,tz,2.3,3.2,2.3);m.rotation.y=Math.PI/8;}
    for(let j=-2;j<=2;j++){let xx=j*Math.min(2.5,w/6);mesh(root,cyl,trim,xx,2.4,d/2+1.4,.20,4.8,.20);part(trim,xx,4.65,d/2+1.4,.49,.25,.49);}part(trim,0,4.9,d/2+1.4,Math.min(12,w),.42,3.4,true);part(roof,0,5.17,d/2+1.4,Math.min(12.1,w),.18,3.4);
  }else if(!industrial&&w>=7){const rise=Math.min(1.65,d*.16),run=d/2,angle=Math.atan2(rise,run),len=Math.hypot(run,rise);for(const sign of [-1,1]){let r=box25(root,roof,0,h+.24+rise/2,sign*run/2,w+.18,.20,len,true);r.rotation.x=sign*angle;}part(roof,0,h+.24+rise,0,w+.18,.15,.18);}
  else{part(trim,0,h+.25,-d/2+.12,w,.28,.24);part(trim,0,h+.25,d/2-.12,w,.28,.24);}
  if(!rr.software){const o=new THREE.Object3D();for(const a of batches.values()){const m=new THREE.InstancedMesh(cube,material(a.c),a.parts.length);a.parts.forEach(([X,Y,Z,W,H,D],i)=>{o.position.set(X,Y,Z);o.scale.set(W,H,D);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.instanceMatrix.needsUpdate=true;m.castShadow=a.shadow;m.receiveShadow=true;m.computeBoundingSphere?.();root.add(m);}}
  return root;
}
