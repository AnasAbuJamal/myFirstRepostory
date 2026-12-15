import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function focusOverlay38(card){
 const heading=card?.querySelector('h2');if(!heading)return false;
 if(heading.getAttribute('tabindex')!=='-1')heading.setAttribute('tabindex','-1');
 heading.focus();return true;
}
`;
replace('function overlay54(kind){',helper+'function overlay54(kind){');
replace('a.menu=kind;a.map=kind===\'map\';','const previousMenu38=a.menu;a.menu=kind;a.map=kind===\'map\';');
replace("updateObjectives27(G54('mapzones'),a.zones,true);paint54(G54('big'),a,true);return;}","updateObjectives27(G54('mapzones'),a.zones,true);paint54(G54('big'),a,true);if(previousMenu38!==kind)focusOverlay38(c);return;}");
replace("if(kind==='settings'){cameraPanel09(c);return;}","if(kind==='settings'){cameraPanel09(c);focusOverlay38(c);return;}");
replace("${a.practice?'Exit practice':'Withdraw'}</button></div>`;}","${a.practice?'Exit practice':'Withdraw'}</button></div>`;focusOverlay38(c);}");
writeFileSync(output,s);console.log('Built '+output);
