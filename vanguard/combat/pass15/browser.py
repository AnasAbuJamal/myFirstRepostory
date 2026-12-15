from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{npcVisualTest15:syncNpcVisual14,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('''()=>{const a=grandTest54.current;for(let i=0;i<8;i++)grandTest54.tick(1/30);a.paused=true;const u=a.units.find(u=>u.kind==='foot'&&u.hp>0);window.npc15=u;window.npc15pos=u.pos.clone();window.npc15hp=u.hp;a.player.pos.set(u.pos.x,u.pos.y,u.pos.z+5);a.player.yaw=0;a.player.pitch=0;u.mesh.rotation.y=0;}''')
 assert page.evaluate('grandTest54.current.units.every(u=>!!u.visual14)')
 page.wait_for_timeout(200);page.screenshot(path=str(out/'npc-before.png'))
 page.evaluate('npc15.hp=0;npcVisualTest15(npc15,1/30)');assert page.evaluate("npc15.visual14.state==='inactive' && !npc15.mesh.visible && npc15.legs.every(l=>l.rotation.x===0)")
 page.wait_for_timeout(150);page.screenshot(path=str(out/'npc-hidden.png'))
 page.evaluate('npc15.hp=npc15hp;npc15.pos.copy(npc15pos);npcVisualTest15(npc15,1/30)');assert page.evaluate("npc15.mesh.visible && npc15.visual14.state==='idle' && npc15.visual14.blend===0")
 page.evaluate('npc15.pos.x=NaN;npcVisualTest15(npc15,1/30)');assert page.evaluate("npc15.visual14.state==='invalid' && !npc15.mesh.visible && Number.isFinite(npc15.mesh.position.x)")
 page.evaluate('npc15.pos.copy(npc15pos);npcVisualTest15(npc15,1/30)');assert page.evaluate("npc15.mesh.visible && npc15.visual14.state==='idle' && npc15.mesh.position.x===npc15pos.x")
 page.wait_for_timeout(150);page.screenshot(path=str(out/'npc-restored.png'))
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: visual states, inactive reset, reactivation, invalid visual input quarantine, restoration, exit; page errors:',errors)
 b.close()
