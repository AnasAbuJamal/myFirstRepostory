import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function sampleFrame18(a,now,active){
 const q=a.perf18||(a.perf18={last:null,sum:0,count:0,worst:0,report:null});
 if(!active||!Number.isFinite(now)){q.last=null;q.sum=0;q.count=0;q.worst=0;q.report=null;return;}
 const prev=q.last;q.last=now;if(prev===null)return;
 const dt=now-prev;if(dt<=0||dt>2000){q.sum=0;q.count=0;q.worst=0;q.report=null;return;}
 q.sum+=dt;q.count++;q.worst=Math.max(q.worst,dt);
 if(q.sum>=1000){q.report={rate:q.count*1000/q.sum,avg:q.sum/q.count,worst:q.worst};q.sum=0;q.count=0;q.worst=0;}
}
`;
replace('function frameGrand54(now,dt){let a=grand54;if(!a)return;',helper+'function frameGrand54(now,dt){let a=grand54;if(!a)return;if(a.practice)sampleFrame18(a,now,!a.paused&&!a.finished&&!document.hidden&&!combatSuspended01);');
replace('Visual diagnostics</small></div><div class="g54score">','Visual diagnostics</small><small id="g54perf18" hidden style="font-size:10px;letter-spacing:.25px;color:#b8d9cb" title="Game render-loop cadence over recent one-second windows, not GPU timing">Frame cadence · sampling</small></div><div class="g54score">');
replace("put54('place',a.practice?'Practice / '","const perfEl18=G54('perf18');perfEl18.hidden=!a.practice;if(a.practice){const r=a.perf18?.report,message='Frame cadence · '+(a.paused||a.finished?'paused':!r?'sampling':r.rate.toFixed(1)+' Hz / '+r.worst.toFixed(1)+' ms max')+' · '+a.units.length+' models';if(perfEl18.textContent!==message)perfEl18.textContent=message;}put54('place',a.practice?'Practice / '");
writeFileSync(output,s);console.log('Built '+output);
