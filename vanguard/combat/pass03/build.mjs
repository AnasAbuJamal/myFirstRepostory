import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');
let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected exactly one anchor: '+a);s=s.replace(a,b);}
replace('function overlay54(kind){let a=grand54;if(!a)return;', 'function overlay54(kind){let a=grand54;if(!a||(a.finished&&kind!==\'result\'))return;');
replace('function actionGrand54(k){let a=grand54;if(!a)return;', "function actionGrand54(k){let a=grand54;if(!a||typeof k!=='string')return;if(a.finished){if(k==='exit'||(k==='restart'&&a.practice))exitGrand54(k==='restart');return;}if(k==='restart')return;if((k.startsWith('group')||k==='auto')&&a.menu!=='map')return;");
replace("else if(k.startsWith('group')){a.group=Number(k.slice(5));overlay54('map');}","else if(/^group[0-3]$/.test(k)){a.group=Number(k.slice(5));overlay54('map');}");
replace('function practiceExit39(){if(!practice39)return;', 'function practiceExit39(){if(grand54?.practice)return exitGrand54();if(!practice39)return;');
replace('function battleMap25(){if(practice39)', 'function battleMap25(){if(grand54)return exitGrand54();if(practice39)');
replace("function practiceStart39(kind='standard',returnContext=null){", "function practiceStart39(kind='standard',returnContext=null){if(grand54)return toast('Exit the current match before starting another.');");
replace('spawnBattle=function(i,amount,incident=null){', "spawnBattle=function(i,amount,incident=null){if(grand54)return toast('Exit the current match before starting another.');");
replace("if(e.target.id==='g54big'&&grand54){", "if(e.target.id==='g54big'&&grand54&&!grand54.finished&&grand54.menu==='map'){");
writeFileSync(output,s);console.log('Built '+output);
