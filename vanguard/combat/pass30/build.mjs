import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function copyPracticeContext30(context){
 if(!context)return null;
 return {...context,world:context.world?{...context.world}:null,resume:context.resume?{...context.resume}:null};
}
function matchPhase30(a){return a.finished?'COMPLETE':a.paused?'PAUSED':a.practice?'PRACTICE · 160':'CONQUEST · 160';}
`;
replace("function practiceStart39(kind='standard',returnContext=null){",helper+"function practiceStart39(kind='standard',returnContext=null){");
replace('context=returnContext||{pick,mode,world:world28?', 'context=copyPracticeContext30(returnContext)||{pick,mode,world:world28?');
replace('let p=practice39.context;document.exitPointerLock', 'let p=copyPracticeContext30(practice39.context);document.exitPointerLock');
replace("put54('phase',a.finished?'COMPLETE':a.paused?'PAUSED':'CONQUEST · 160');", "put54('phase',matchPhase30(a));");
writeFileSync(output,s);console.log('Built '+output);
