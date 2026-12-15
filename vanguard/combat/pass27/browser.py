from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{hudTest27:hud54,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 root=page.locator('#g54objectives');assert root.locator(':scope > div').count()==3
 stats=page.evaluate('''()=>{const a=grandTest54.current,r=document.getElementById('g54objectives');hudTest27(a);const first=r.firstElementChild;for(let i=0;i<120;i++)hudTest27(a);const stable=r.firstElementChild===first;const q=a.zones[0],old=q.capture,elapsed=a.elapsed;try{q.capture=NaN;a.elapsed=NaN;hudTest27(a);return {stable,invalid:r.textContent.includes('Unavailable'),timer:document.getElementById('g54time').textContent};}finally{q.capture=old;a.elapsed=elapsed;hudTest27(a);}}''')
 assert stats=={'stable':True,'invalid':True,'timer':'—:—'},stats;print(stats,flush=True)
 page.screenshot(path=str(out/'objective-desktop.png'),timeout=10000)
 page.set_viewport_size({'width':390,'height':844});box=root.bounding_box();assert box['x']>=0 and box['x']+box['width']<=391,box
 page.screenshot(path=str(out/'objective-narrow.png'),timeout=10000)
 page.set_viewport_size({'width':1280,'height':800});page.evaluate('grandTest54.action("map")');page.wait_for_function("document.querySelectorAll('#g54mapzones p').length===3")
 assert 'NEUTRAL' in page.locator('#g54mapzones').inner_text() or 'ALLY' in page.locator('#g54mapzones').inner_text() or 'RIVAL' in page.locator('#g54mapzones').inner_text()
 page.screenshot(path=str(out/'objective-map.png'),timeout=10000)
 page.evaluate('grandTest54.action("resume");grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: actual objective cards, 120 stable refreshes, invalid display isolation, narrow HUD, map, exit; page errors:',errors,flush=True)
 b.close()
