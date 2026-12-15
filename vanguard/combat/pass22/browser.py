from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{test22:{toast:msg=>toast(msg),clear:()=>clearNotice12(grand54)},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("tank");test22.clear();test22.toast("Practice field ready. No campaign resources at risk.")')
 page.wait_for_function("document.getElementById('g54notice').textContent.includes('Practice field ready')")
 assert page.locator('#toast').is_hidden()
 page.wait_for_function("document.getElementById('g54groundSpeed19').textContent.includes('Stopped')")
 def overlaps(a,b):
  return a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
 for width,height,filename in [(1280,800,'vehicle-hud-desktop.png'),(800,600,'vehicle-hud-compact.png'),(390,844,'vehicle-hud-narrow.png')]:
  page.set_viewport_size({'width':width,'height':height});page.evaluate('test22.clear();test22.toast("Practice field ready. No campaign resources at risk.")')
  page.wait_for_function("document.getElementById('g54notice').textContent.includes('Practice field ready')")
  speed=page.locator('#g54groundSpeed19');assert speed.is_visible();assert page.locator('#toast').is_hidden()
  notice=page.locator('#g54notice').bounding_box();vitals=page.locator('.g54vitals').bounding_box();ammo=page.locator('.g54ammo').bounding_box();objectives=page.locator('.g54objectives').bounding_box()
  assert not overlaps(notice,vitals) and not overlaps(notice,ammo) and not overlaps(notice,objectives),(width,notice,vitals,ammo,objectives)
  if width<=550:
   assert not overlaps(objectives,page.locator('.g54score').bounding_box())
   assert not overlaps(page.locator('.g54radar').bounding_box(),ammo)
  print(width,'x',height,'speed:',speed.inner_text(),'notice overlap: false',flush=True)
  page.screenshot(path=str(out/filename),timeout=10000)
 page.set_viewport_size({'width':1280,'height':800});page.evaluate('grandTest54.action("foot")');page.wait_for_function("document.getElementById('g54groundSpeed19').hidden")
 page.evaluate('grandTest54.action("leave");test22.toast("Outside match notification")');assert page.evaluate('grandTest54.current') is None
 assert page.locator('#toast').is_visible();assert page.locator('#toast').inner_text()=='Outside match notification'
 assert not errors,errors;print('PASS: responsive vehicle HUD, match-only toast routing, no notification overlap, class visibility, outside fallback, exit; page errors:',errors,flush=True)
 b.close()
