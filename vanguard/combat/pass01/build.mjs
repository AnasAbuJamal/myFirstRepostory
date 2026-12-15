import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Original implementation. References: Three.js games_fps example;
// Glenn Fiedler, Fix Your Timestep (bounded accumulator concept).
function makeClock01() {
  const step = 1 / 30, cap = 4, maxFrame = step * cap;
  let carry = 0, ticks = 0, dropped = 0;
  return {
    reset() { carry = 0; },
    advance(dt, active, update) {
      if (!active) { carry = 0; return 0; }
      if (!Number.isFinite(dt) || dt <= 0) return 0;
      dropped += Math.max(0, dt - maxFrame);
      carry += Math.min(dt, maxFrame);
      let count = 0;
      while (carry + 1e-10 >= step && count < cap) {
        carry = Math.max(0, carry - step); count++; ticks++;
        if (update(step) === false) { carry = 0; break; }
      }
      return count;
    },
    stats() { return { step, ticks, dropped, carry }; }
  };
}
function selfTest() {
  for (const hz of [15, 30, 60, 144]) {
    const c = makeClock01(); let t = 0;
    for (let i = 0; i < hz * 10; i++) c.advance(1/hz, true, dt => { t += dt; });
    assert.equal(c.stats().ticks, 300); assert.ok(Math.abs(t-10)<1e-8);
  }
  const c = makeClock01();
  assert.equal(c.advance(30,true,()=>{}),4);
  assert.ok(c.stats().dropped>29);
  c.advance(1/60,true,()=>{}); c.advance(1,false,()=>assert.fail('paused update'));
  assert.equal(c.stats().carry,0);
  assert.equal(c.advance(1/60,true,()=>{}),0);
  c.reset(); assert.equal(c.stats().carry,0);
  assert.equal(c.advance(1,true,()=>false),1);
  assert.equal(c.stats().carry,0);
  for (const bad of [NaN, Infinity, -1, 0]) assert.equal(c.advance(bad,true,()=>assert.fail('invalid update')),0);
  console.log('PASS: 15/30/60/144 Hz, backlog cap, pause, reset, early stop, invalid deltas');
}
function patch(source) {
  const marker = 'function frameGrand54(now,dt){';
  const call = 'tickGrand54(a,dt);let p=a.player,v=classes54[p.kind];';
  const pause = 'a.menu=kind;a.map=kind===\'map\';a.paused=!!kind;';
  for (const key of [marker, call, pause]) assert.equal(source.split(key).length,2,'Expected exactly one anchor: '+key);
  assert.ok(!source.includes('makeClock01'), 'Already patched');
  const runtime = `${makeClock01.toString()}\nconst clocksCombat01=new WeakMap();\nfunction clockCombat01(a){let c=clocksCombat01.get(a);if(!c){c=makeClock01();clocksCombat01.set(a,c);}return c;}\nlet combatSuspended01=false;\ndocument.addEventListener('visibilitychange',()=>{combatSuspended01=true;if(grand54){clockCombat01(grand54).reset();grand54.keys={};grand54.firing=false;if(document.hidden&&!grand54.menu)overlay54('pause');}});\nwindow.addEventListener('blur',()=>{combatSuspended01=true;if(grand54)clockCombat01(grand54).reset();});\n`;
  return source.replace(marker,runtime+marker).replace(pause,pause+'clockCombat01(a).reset();combatSuspended01=true;').replace(call,'let clock=clockCombat01(a);let elapsedFrame=combatSuspended01?0:dt;combatSuspended01=false;clock.advance(elapsedFrame,!a.paused&&!a.finished&&!document.hidden,step=>{tickGrand54(a,step);return !a.paused&&!a.finished;});let p=a.player,v=classes54[p.kind];');
}
selfTest();
if(process.argv[2]==='--test') process.exit(0);
const [input,output]=process.argv.slice(2);
assert.ok(input&&output&&input!==output,'Usage: node build.mjs input.html output.html');
writeFileSync(output,patch(readFileSync(input,'utf8')));
console.log('Built '+output);
