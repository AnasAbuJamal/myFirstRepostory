from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{npcVisualTest17:syncNpcVisual14,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 stats=page.evaluate('''()=>{const a=grandTest54.current;for(let i=0;i<8;i++)grandTest54.tick(1/30);a.paused=true;const u=a.units.find(u=>u.kind==='foot'&&u.hp>0);a.player.pos.set(u.pos.x,u.pos.y,u.pos.z+5);a.player.yaw=0;a.player.pitch=0;u.mesh.rotation.y=0;return {units:a.units.length,initialized:a.units.filter(u=>u.visual14).length,writes:a.units.reduce((n,u)=>n+(u.visual14?.writes17??0),0)};}''')
 print('Moving sample:',stats);assert stats['units']==84 and stats['initialized']==84 and stats['writes']>0
 diag=page.locator('#g54visualDiag17');page.wait_for_function("document.getElementById('g54visualDiag17').textContent.includes('joint updates')");assert diag.is_visible()
 page.screenshot(path=str(out/'visual-moving.png'));print('HUD:',diag.inner_text())
 stats=page.evaluate('''()=>{const a=grandTest54.current;for(let i=0;i<90;i++)for(const u of a.units)npcVisualTest17(u,1/30);return {writes:a.units.reduce((n,u)=>n+(u.visual14?.writes17??0),0),skipped:a.units.reduce((n,u)=>n+(u.visual14?.skipped17??0),0)};}''')
 print('Controlled idle sample:',stats);assert stats['writes']==0 and stats['skipped']>0
 page.wait_for_function("document.getElementById('g54visualDiag17').textContent.startsWith('Visuals · 0 joint updates')")
 page.screenshot(path=str(out/'visual-idle.png'));print('HUD:',diag.inner_text())
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: practice diagnostics, 84 models, controlled idle writes, exit; page errors:',errors)
 b.close()
