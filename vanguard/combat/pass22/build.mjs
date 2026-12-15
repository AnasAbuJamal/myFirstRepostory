import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const speed='<small id="g54groundSpeed19" hidden style="font-size:12px;font-weight:700;color:#d0e8db">Ground speed · 0 u/s</small>';
replace(speed,'');
replace('<span id="g54teams"></span>','<span id="g54teams"></span><span id="g54groundSpeed19" hidden style="font-weight:700;color:#d0e8db;overflow-wrap:anywhere">Ground speed · 0 u/s</span>');
const helper=`function groundStatus22(a){const p=a.player,ground=p.kind==='tank'||p.kind==='cannon';if(!ground)return {visible:false,label:''};const raw=p.ground19?.speed;const speed=Number.isFinite(raw)&&raw>0?Math.round(raw):0;return {visible:true,label:'Ground speed · '+speed+' u/s · '+(a.finished?'Complete':a.respawn?'Recovering':a.paused?'Paused':speed?'Moving':'Stopped')};}
function routeToast22(a,msg,fallback){if(a&&!a.finished)return queueNotice12(a,msg);return fallback(msg);}
`;
replace('function notice54(t){queueNotice12(grand54,t);}',helper+'function notice54(t){queueNotice12(grand54,t);}\nconst outsideToast22=toast;toast=function(msg){return routeToast22(grand54,msg,outsideToast22);};');
replace('ui54.hidden=false;setClass54',"ui54.hidden=false;$('toast').hidden=true;setClass54");
replace("const speed19=G54('groundSpeed19'),ground19=p.kind==='tank'||p.kind==='cannon';speed19.hidden=!ground19;if(ground19)put54('groundSpeed19','Ground speed · '+Math.round(p.ground19?.speed??0)+' u/s');", "const speed19=G54('groundSpeed19'),ground22=groundStatus22(a);speed19.hidden=!ground22.visible;put54('groundSpeed19',ground22.label);");
replace('.g54notice{position:absolute;top:156px;', '.g54notice{position:absolute;max-width:min(360px,90%);overflow-wrap:anywhere;text-align:center;top:156px;');
replace('.g54objectives{top:80px}', '.g54objectives{top:80px}.g54notice{top:128px}');
replace('.g54objectives{top:65px}', '.g54objectives{top:92px}.g54notice{top:140px}');
replace('.g54radar{bottom:132px}', '.g54radar{bottom:150px}');
writeFileSync(output,s);console.log('Built '+output);
