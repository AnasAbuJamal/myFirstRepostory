import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function clearPresentation29(card,objectives,markers){
 for(const node of [card,objectives,markers])if(node)node.replaceChildren();
 if(objectives)delete objectives.dataset.objective27;
}
`;
replace('function overlay54(kind){',helper+'function overlay54(kind){');
replace("if(!kind){try{cv.requestPointerLock", "if(!kind){c.replaceChildren();hud54(a);try{cv.requestPointerLock");
replace("paint54(G54('big'),a,true);return;}", "updateObjectives27(G54('mapzones'),a.zones,true);paint54(G54('big'),a,true);return;}");
replace("grand54=null;ui54.hidden=true;", "grand54=null;ui54.hidden=true;G54('overlay').hidden=true;clearPresentation29(G54('card'),G54('objectives'),G54('markers'));");
writeFileSync(output,s);console.log('Built '+output);
