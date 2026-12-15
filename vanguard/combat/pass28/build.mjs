import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function scoreText28(value){return Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER?String(Math.floor(value)):'—';}
function elapsedText28(value){if(!Number.isFinite(value)||value<0)return '—:—';const t=Math.min(480,Math.floor(value));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function resultTitle28(value){return ['Victory','Defeat','Withdrawal'].includes(value)?value:'Match complete';}
`;
replace('function overlay54(kind){',helper+'function overlay54(kind){');
replace("put54('blue',Math.floor(a.scores[0]));put54('red',Math.floor(a.scores[1]));","put54('blue',scoreText28(a.scores[0]));put54('red',scoreText28(a.scores[1]));");
replace('<div class="g54score">','<div class="g54score" role="group" aria-label="Match scoreboard">');
replace('<h2>${b.result}</h2><p>${a.practice?', '<h2 id="g54resultTitle28" tabindex="-1">${resultTitle28(b.result)}</h2><p>${a.practice?');
replace('<div class="g54result"><div><small>ALLY SCORE</small><b>${Math.floor(a.scores[0])}</b></div><div><small>RIVAL SCORE</small><b>${Math.floor(a.scores[1])}</b></div><div><small>ALLY REMAINING</small><b>${fmt(remaining(0))}</b></div></div>', '<div class="g54result" role="group" aria-label="Match summary"><div><small>ALLY SCORE</small><b id="g54resultBlue28">${scoreText28(a.scores[0])}</b></div><div><small>RIVAL SCORE</small><b id="g54resultRed28">${scoreText28(a.scores[1])}</b></div><div><small>ALLY REMAINING</small><b>${fmt(remaining(0))}</b></div><div><small>TIME PLAYED</small><b id="g54resultTime28">${elapsedText28(a.elapsed)}</b></div></div>');
replace("${a.practice?'<button data-g54=\"restart\">Play again</button>':''}`;return;}","${a.practice?'<button data-g54=\"restart\">Play again</button>':''}`;G54('resultTitle28').focus();return;}");
replace('.g54brief span,.g54result div{','.g54result{grid-template-columns:repeat(2,minmax(0,1fr))}.g54result b{overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.g54brief span,.g54result div{');
writeFileSync(output,s);console.log('Built '+output);
