import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function objectiveStatus27(q,index){
 const name=typeof q?.name==='string'&&q.name.trim()?q.name.trim():'Objective '+(index+1);
 const short=name.includes(' · ')?name.split(' · ').slice(1).join(' · '):name;
 const owner=q?.owner===0?'ALLY':q?.owner===1?'RIVAL':q?.owner===-1?'NEUTRAL':'UNKNOWN';
 const percent=Number.isFinite(q?.capture)?Math.round(Math.min(1,Math.abs(q.capture))*100):null;
 const letter='ABC'[q?.i]??String(index+1);
 return {name,short,owner,letter,percent,label:owner+' · '+(percent===null?'Unavailable':percent+'%'),style:owner==='ALLY'?'blue':owner==='RIVAL'?'red':''};
}
function matchTime27(elapsed){if(!Number.isFinite(elapsed))return '—:—';const t=Math.max(0,Math.min(480,Math.ceil(480-elapsed)));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function updateObjectives27(root,zones,map=false){
 if(!root)return false;const rows=zones.map(objectiveStatus27),signature=JSON.stringify(rows);
 if(root.dataset.objective27===signature)return false;
 const doc=root.ownerDocument;
 if(map){root.replaceChildren(...rows.map(r=>{const el=doc.createElement('p');el.textContent=r.name+' — '+r.owner;return el;}));}
 else{root.replaceChildren(...rows.map(r=>{const el=doc.createElement('div'),b=doc.createElement('b'),span=doc.createElement('span'),small=doc.createElement('small');el.className=r.style;b.textContent=r.letter;span.append(doc.createTextNode(r.short));small.textContent=r.label;span.append(small);el.append(b,span);return el;}));}
 root.dataset.objective27=signature;return true;
}
`;
replace('function hud54(a){',helper+'function hud54(a){');
replace('let t=Math.max(0,Math.ceil(480-a.elapsed));put54(\'time\',String(Math.floor(t/60)).padStart(2,\'0\')+\':\'+String(t%60).padStart(2,\'0\'));',"put54('time',matchTime27(a.elapsed));");
const start="G54('objectives').innerHTML=a.zones.map(q=>",end=";for(let el of G54('loadout')";const i=s.indexOf(start),j=s.indexOf(end,i);assert.ok(i>=0&&j>i);replace(s.slice(i,j),"updateObjectives27(G54('objectives'),a.zones)");
const m="if(z)z.innerHTML=a.zones.map(q=>",n=".join('');";const x=s.indexOf(m),y=s.indexOf(n,x);assert.ok(x>=0&&y>x);replace(s.slice(x,y+n.length),'if(z)updateObjectives27(z,a.zones,true);');
replace('<div id="g54objectives" class="g54objectives">','<div id="g54objectives" class="g54objectives" role="group" aria-label="Match objective status">');
writeFileSync(output,s);console.log('Built '+output);
