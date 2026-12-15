import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function queueNotice12(a,text){
 if(!a||a.finished||typeof text!=='string'||!text.trim())return false;
 const message=text.trim().slice(0,240),q=a.notices12||(a.notices12={current:'',pending:[]});
 if(q.current===message||q.pending.includes(message))return false;
 if(!q.current){q.current=message;a.notice=3;}else{if(q.pending.length>=4)q.pending.shift();q.pending.push(message);}
 return true;
}
function clearNotice12(a){a.notice=0;a.notices12={current:'',pending:[]};}
function stepNotice12(a,dt){
 if(a.finished){clearNotice12(a);return;}
 if(a.paused||!Number.isFinite(dt)||dt<=0||!a.notices12?.current)return;
 const q=a.notices12;a.notice=Math.max(0,a.notice-dt);
 if(a.notice<=1e-8){q.current=q.pending.shift()||'';a.notice=q.current?3:0;}
}
function visibleNotice12(a){return !a.paused&&!a.finished&&a.notice>0?a.notices12?.current||'':'';}
`;
replace("function notice54(t){if(!grand54)return;put54('notice',t);grand54.notice=3;}",helper+"function notice54(t){queueNotice12(grand54,t);}");
replace('b.elapsed=a.elapsed;a.notice=Math.max(0,a.notice-dt);','b.elapsed=a.elapsed;stepNotice12(a,dt);');
replace("G54('notice').style.opacity=a.notice?1:0;","const notice12=visibleNotice12(a);put54('notice',notice12);G54('notice').style.opacity=notice12?1:0;");
replace('id="g54notice" class="g54notice"','id="g54notice" class="g54notice" role="status" aria-live="polite" aria-atomic="true"');
replace('a.finished=true;finish25(result);','a.finished=true;clearNotice12(a);put54(\'notice\',\'\');finish25(result);');
replace('grand54=null;ui54.hidden=true;','clearNotice12(a);put54(\'notice\',\'\');grand54=null;ui54.hidden=true;');
writeFileSync(output,s);console.log('Built '+output);
