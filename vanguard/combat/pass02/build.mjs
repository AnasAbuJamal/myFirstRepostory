import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Original input adapter: stable physical identity, logical key bindings.
function makeCombatInput02() {
  const held = new Map();
  const movement = new Set(['w','a','s','d','shift',' ','c','arrowup','arrowdown','arrowleft','arrowright']);
  const shortcuts = new Set(['m','tab','p','escape','1','2','3','4','r','v']);
  return {
    reset(keys) { held.clear(); for (const k of Object.keys(keys)) delete keys[k]; },
    key(event, down, active, keys) {
      const k = String(event.key || '').toLowerCase();
      const id = event.code && event.code !== 'Unidentified' ? event.code : k;
      if (!down && held.has(id)) {
        const old = held.get(id); held.delete(id);
        if (![...held.values()].includes(old)) delete keys[old];
        return { consumed: true };
      }
      if (!movement.has(k) && !shortcuts.has(k)) return { consumed: false };
      if (!down) return { consumed: true };
      if (event.repeat || held.has(id)) return { consumed: true };
      if (movement.has(k)) {
        if (active) { held.set(id,k); keys[k]=true; }
        return { consumed: true };
      }
      return { consumed: true, action:k };
    }
  };
}
function selfTest() {
  const input=makeCombatInput02(), keys={};
  const send=(key,code,down=true,active=true,repeat=false)=>input.key({key,code,repeat},down,active,keys);
  assert.equal(send('w','KeyW').consumed,true); assert.equal(keys.w,true);
  send('W','KeyW',false); assert.equal(keys.w,undefined);
  send('Shift','ShiftLeft');send('Shift','ShiftRight');send('Shift','ShiftLeft',false);assert.equal(keys.shift,true);
  send('Shift','ShiftRight',false);assert.equal(keys.shift,undefined);
  send('w','KeyW',true,false);assert.equal(keys.w,undefined);
  send('w','KeyW',true,true,true);assert.equal(keys.w,undefined);
  send('w','KeyW');input.reset(keys);assert.deepEqual(keys,{});
  assert.equal(send('m','KeyM').action,'m');assert.equal(send('m','KeyM',true,true,true).action,undefined);
  assert.equal(send('F5','F5').consumed,false);
  send('a','KeyA');send('q','KeyA',false);assert.equal(keys.a,undefined);
  console.log('PASS: key identity, modifiers, pause isolation, repeat, reset, shortcut, unrelated keys');
}
function patch(source) {
  const replace=(from,to)=>{assert.equal(source.split(from).length,2,'Expected exactly one anchor: '+from.slice(0,100));source=source.replace(from,to);};
  const start=source.indexOf('function keyGrand54(e,down){'), end=source.indexOf('function reload54(a){',start);
  assert.ok(start>=0&&end>start&&!source.includes('makeCombatInput02'),'Wrong or already patched baseline');
  const old=source.slice(start,end);
  const runtime=`${makeCombatInput02.toString()}
const battleInputs02=new WeakMap();
function inputCombat02(a){let x=battleInputs02.get(a);if(!x){x=makeCombatInput02();battleInputs02.set(a,x);}return x;}
function resetCombat02(a){if(!a)return;inputCombat02(a).reset(a.keys);a.firing=false;}
function keyGrand54(e,down){let a=grand54;if(!a)return false;let k=String(e.key||'').toLowerCase();
 const editable=e.target?.closest?.('input,textarea,select,[contenteditable=true]');
 const nativeMenu=a.menu&&(k==='tab'||((k===' '||k==='enter')&&e.target?.closest?.('button,a')));
 if(down&&(editable||nativeMenu||e.ctrlKey||e.metaKey||e.altKey))return false;
 const result=inputCombat02(a).key(e,down,!a.menu&&!a.paused&&!a.finished,a.keys);
 if(!result.consumed)return false;e.preventDefault();e.stopImmediatePropagation();
 k=result.action;if(!k||a.finished)return true;
 if(k==='m'||k==='tab')actionGrand54('map');else if(k==='p')actionGrand54('pause');else if(k==='escape'){if(!a.menu)overlay54('pause');}else if(!a.menu&&['1','2','3','4'].includes(k))setClass54(Object.keys(classes54)[Number(k)-1]);else if(!a.menu&&k==='r')reload54(a);else if(!a.menu&&k==='v'&&a.player.kind!=='foot'){a.player.chase=!a.player.chase;notice54(a.player.chase?'Chase camera':'First-person camera');}return true;}
window.addEventListener('pointerup',()=>{if(grand54)grand54.firing=false;},true);
window.addEventListener('pointercancel',()=>{if(grand54)grand54.firing=false;},true);
cv.addEventListener('lostpointercapture',()=>{if(grand54)grand54.firing=false;});
`;
  replace(old,runtime);
  replace('b.paused=a.paused;a.keys={};a.firing=false;let o=G54', 'b.paused=a.paused;resetCombat02(a);let o=G54');
  replace("if(!b.finished&&!a.practice)finish25('Withdrawal');grand54=null;", "resetCombat02(a);clockCombat01(a).reset();if(!b.finished&&!a.practice)finish25('Withdrawal');grand54=null;");
  replace('if(grand54){grand54.keys={};grand54.firing=false;if(!grand54.menu)', 'if(grand54){resetCombat02(grand54);if(!grand54.menu)');
  replace('if(document.pointerLockElement!==cv){grand54.keys={};grand54.firing=false;if(!grand54.menu)', 'if(document.pointerLockElement!==cv){resetCombat02(grand54);if(!grand54.menu)');
  replace('clockCombat01(grand54).reset();grand54.keys={};grand54.firing=false;', 'clockCombat01(grand54).reset();resetCombat02(grand54);');
  return source;
}
selfTest();
if(process.argv[2]==='--test')process.exit(0);
const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');
writeFileSync(output,patch(readFileSync(input,'utf8')));console.log('Built '+output);
