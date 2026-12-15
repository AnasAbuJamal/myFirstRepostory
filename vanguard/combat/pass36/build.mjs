import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);let s=readFileSync(input,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,80));s=s.replace(a,b);}
const helper=`function refreshCameraToggle36(button,chase){
 if(!button)return false;
 const pressed=String(!!chase),label='Camera: '+(chase?'Chase view':'First person')+' · switch view';
 let changed=false;if(button.getAttribute('aria-pressed')!==pressed){button.setAttribute('aria-pressed',pressed);changed=true;}
 if(button.textContent!==label){button.textContent=label;changed=true;}return changed;
}
`;
replace('function cameraPanel09(c){',helper+'function cameraPanel09(c){');
replace("cameraPanel09(G54('card'));G54('cameraSettings25').focus();hud54(a);", "const button=G54('cameraSettings25');if(button){refreshCameraToggle36(button,a.player.chase);button.focus();}hud54(a);");
writeFileSync(output,s);console.log('Built '+output);
