from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
# Visual-only fixture: exposes the presentation function without changing shipped code.
html=html.replace(anchor,'Object.assign(window,{npcVisualTest14:syncNpcVisual14,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('''()=>{const a=grandTest54.current;for(let i=0;i<8;i++)grandTest54.tick(1/30);a.paused=true;}''')
 stats=page.evaluate('''()=>{const a=grandTest54.current;return {units:a.units.length,initialized:a.units.filter(u=>u.visual14).length,moving:a.units.filter(u=>u.visual14?.state==='moving').length}}''')
 print(stats);assert stats['units']==84 and stats['initialized']==84 and stats['moving']>0
 # Move the camera near a model for a visual presentation check, not a gameplay test.
 page.evaluate('''()=>{const a=grandTest54.current,u=a.units.find(u=>u.kind==='foot'&&u.hp>0);window.npc14=u;a.player.pos.set(u.pos.x,u.pos.y,u.pos.z+5);a.player.yaw=0;a.player.pitch=0;u.mesh.rotation.y=0;}''')
 page.wait_for_timeout(200);page.screenshot(path=str(out/'npc-moving.png'))
 page.evaluate('''()=>{const u=window.npc14;for(let i=0;i<60;i++)npcVisualTest14(u,1/30);}''')
 assert page.evaluate("npc14.visual14.state==='idle' && npc14.visual14.blend===0 && npc14.legs.every(l=>l.rotation.x===0)")
 page.screenshot(path=str(out/'npc-idle.png'))
 page.evaluate('npc14.hp=0;npcVisualTest14(npc14,1/30)');assert page.evaluate("npc14.mesh.visible===false && npc14.visual14.state==='inactive'")
 page.wait_for_timeout(200);page.screenshot(path=str(out/'npc-inactive.png'))
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: 84 NPC visual states, moving-to-idle blend, inactive visibility, exit; page errors:',errors)
 b.close()
