import {readFileSync,writeFileSync} from 'node:fs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs Pass18.html Pass19.html');
let s=readFileSync(input,'utf8');
const start=s.indexOf('function paintMini(){'),end=s.indexOf('\n',start);if(start<0||end<0)throw Error('Missing minimap');
s=s.slice(0,start)+`// Pass 19: north-up regional chart and world locator, based on existing world data.
function paintMini(){
 const canvas=E('mini25'),ctx=canvas.getContext('2d'),s=state(),t=navState29().target;
 if(canvas.width!==640||canvas.height!==360){canvas.width=640;canvas.height=360;}
 const cache=paintMini.cache??=(document.createElement('canvas'));if(cache.width!==RW||cache.height!==RH){cache.width=RW;cache.height=RH;}
 const base=cache.getContext('2d'),im=base.createImageData(RW,RH);
 for(let i=0;i<RN;i++){const a=s.owner[i],c=a===SEA?[35,65,82]:a===0?[82,150,145]:[133,143,119],k=i*4;im.data[k]=c[0];im.data[k+1]=c[1];im.data[k+2]=c[2];im.data[k+3]=255;}base.putImageData(im,0,0);
 const o=origin27(location),px=location%RW+.5+(player25.x-o.x)/tile27,pz=(location/RW|0)+.5+(player25.z-o.z)/tile27;
 const hd=aircraft?.heading??heading25,scale=20,cx=204,cy=190,tx=i=>cx+(i%RW+.5-px)*scale,tz=i=>cy+((i/RW|0)+.5-pz)*scale;
 ctx.fillStyle='#112731';ctx.fillRect(0,0,640,360);ctx.save();ctx.beginPath();ctx.rect(8,38,392,314);ctx.clip();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(cache,cx-px*scale,cy-pz*scale,RW*scale,RH*scale);
 ctx.strokeStyle='#203b42';ctx.lineWidth=1;ctx.beginPath();for(let x=cx-px*scale%scale-Math.ceil(cx/scale)*scale;x<400;x+=scale){ctx.moveTo(x,38);ctx.lineTo(x,352);}for(let y=cy-pz*scale%scale-Math.ceil(cy/scale)*scale;y<352;y+=scale){ctx.moveTo(8,y);ctx.lineTo(400,y);}ctx.stroke();
 for(let y=Math.max(0,Math.floor(pz-9));y<Math.min(RH,pz+9);y++)for(let x=Math.max(0,Math.floor(px-11));x<Math.min(RW,px+11);x++){let i=y*RW+x;if(rtCityAt[i]>=0||s.city33?.has(i)){ctx.fillStyle='#e7dab5';ctx.fillRect(tx(i)-3,tz(i)-3,6,6);}}
 if(t!==null){const dx=tx(t)-cx,dz=tz(t)-cy,k=Math.min(1,182/Math.max(1,Math.abs(dx)),139/Math.max(1,Math.abs(dz))),x=cx+dx*k,y=cy+dz*k;ctx.strokeStyle='#ffe092';ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffe092';ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+9,y);ctx.lineTo(x,y+9);ctx.lineTo(x-9,y);ctx.closePath();ctx.fill();}
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-hd);ctx.fillStyle='#fff';ctx.strokeStyle='#142a35';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,12);ctx.lineTo(0,7);ctx.lineTo(-10,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();ctx.restore();
 ctx.font='bold 23px system-ui';ctx.fillStyle='#e8eff0';ctx.fillText('REGION',12,28);ctx.fillText('N ↑',348,28);ctx.fillText('WORLD',416,28);
 ctx.drawImage(cache,416,39,216,135);const wx=416+px/RW*216,wy=39+pz/RH*135;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(wx-5,wy-5,10,10);if(t!==null){ctx.fillStyle='#ffe092';ctx.beginPath();ctx.arc(416+(t%RW+.5)/RW*216,39+((t/RW|0)+.5)/RH*135,4,0,TAU);ctx.fill();}
 ctx.font='24px system-ui';ctx.fillStyle='#e8eff0';ctx.fillText('▲ You',416,207);ctx.fillStyle='#ffe092';ctx.fillText('◆ Destination',416,235);ctx.fillStyle='#e7dab5';ctx.fillText('▪ City',416,263);ctx.fillStyle='#aac4c8';ctx.font='22px system-ui';ctx.fillText(t===null?'No waypoint':'Direct guide',416,301);ctx.fillText('Open Earth map',416,334);
 canvas.setAttribute('aria-label','North-up regional and world position map. '+(t===null?'No waypoint selected.':'Destination '+title25(t)+'. Direct guidance, not a road route.'));
}
`+s.slice(end);
const anchor='</head>';s=s.replace(anchor,`<style id="mini19-style">#game25.hud04>.mini25{width:260px}#game25.hud04>.mini25 canvas{width:100%;height:auto;max-height:none;aspect-ratio:16/9;object-fit:contain;cursor:pointer}#game25.hud04>.mini25>small{letter-spacing:.5px;font-weight:650}#game25.hud04>.mini25 canvas:focus-visible{outline:2px solid #f5d38c;outline-offset:2px}@media(max-width:1000px){#game25.hud04>.mini25{width:220px}}@media(max-width:720px){#game25.hud04>.mini25{width:42vw}}@media(max-height:690px){#game25.hud04>.mini25 canvas{max-height:90px}}</style>`+anchor);
s=s.replace('<small>WORLD POSITION</small><canvas id="mini25" width="320" height="200" onclick="map25()">','<small>REGIONAL NAVIGATION</small><canvas id="mini25" width="640" height="360" role="button" tabindex="0" aria-label="Open Earth map" onclick="map25()" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();map25();}">');
writeFileSync(output,s,'utf8');
