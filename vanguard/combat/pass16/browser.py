from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{npcVisualTest16:syncNpcVisual14,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 stats=page.evaluate('''()=>{const a=grandTest54.current;for(let i=0;i<8;i++)grandTest54.tick(1/30);a.paused=true;const u=a.units.find(u=>u.kind==='foot'&&u.hp>0);window.npc16=u;window.rig16initial=u.visual14.rig16;a.player.pos.set(u.pos.x,u.pos.y,u.pos.z+5);a.player.yaw=0;a.player.pitch=0;u.mesh.rotation.y=0;const feet=a.units.filter(u=>u.kind==='foot'&&u.hp>0);return {units:a.units.length,foot:feet.length,cached:feet.filter(u=>u.visual14?.rig16).length};}''')
 print(stats);assert stats['units']==84 and stats['foot']>0 and stats['cached']==stats['foot']
 page.wait_for_timeout(200);page.screenshot(path=str(out/'npc-moving.png'))
 stats=page.evaluate('''()=>{const u=npc16;for(let i=0;i<120;i++)npcVisualTest16(u,1/30);return {same:u.visual14.rig16===rig16initial,pose:u.visual14.state,blend:u.visual14.blend,joints:u.legs.length}}''')
 print(stats);assert stats['same'] and stats['pose']=='idle' and stats['blend']==0
 page.wait_for_timeout(150);page.screenshot(path=str(out/'npc-idle.png'))
 page.evaluate('''()=>{const u=npc16,hp=u.hp;u.hp=0;npcVisualTest16(u,1/30);if(u.mesh.visible||u.visual14.rig16!==rig16initial)throw Error('reset cache changed');u.hp=hp;npcVisualTest16(u,1/30);if(!u.mesh.visible||u.visual14.state!=='idle'||u.visual14.rig16!==rig16initial)throw Error('restoration failed');u.visual14.rig16=null;npcVisualTest16(u,1/30);if(!u.visual14.rig16||u.visual14.rig16===rig16initial)throw Error('invalidation failed');}''')
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: real NPC model cache reuse, idle transition, recovery, explicit invalidation, exit; page errors:',errors)
 b.close()
