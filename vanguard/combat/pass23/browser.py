from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
# Fixture exposes the HUD for controlled presentation-only state tests.
html=html.replace(anchor,'Object.assign(window,{hudTest23:hud54,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("plane")');page.wait_for_function("grandTest54.current.player.kind==='plane' && document.getElementById('g54airMeter23').value===55")
 assert page.locator('#g54airStatus23').is_visible() and page.locator('#g54groundSpeed19').is_hidden()
 page.wait_for_function("document.getElementById('g54airLabel23').textContent.includes('Chase view')")
 page.wait_for_function("!document.getElementById('g54notice').textContent.includes('Infantry selected')",timeout=15000)
 page.screenshot(path=str(out/'aircraft-desktop.png'),timeout=10000)
 page.keyboard.press('v');page.wait_for_function("document.getElementById('g54airLabel23').textContent.includes('First person')")
 page.screenshot(path=str(out/'aircraft-first-person.png'),timeout=10000)
 page.set_viewport_size({'width':390,'height':844})
 assert page.locator('#g54airStatus23').is_visible();assert page.locator('#g54airMeter23').is_visible()
 box=page.locator('#g54airStatus23').bounding_box();assert box['x']>=0 and box['x']+box['width']<=391 and box['y']+box['height']<=845,box
 page.screenshot(path=str(out/'aircraft-narrow.png'),timeout=10000)
 # Invalid data isolated to synchronous HUD fixture; restore before next simulation frame.
 page.evaluate('''()=>{const a=grandTest54.current,p=a.player,old=p.alt;try{p.alt=NaN;hudTest23(a);if(!document.getElementById('g54airMeter23').hidden||!document.getElementById('g54airLabel23').textContent.includes('Unavailable'))throw Error('invalid altitude display');}finally{p.alt=old;hudTest23(a);}}''')
 page.evaluate('grandTest54.action("pause")');page.wait_for_function("document.getElementById('g54airLabel23').textContent.includes('Paused')")
 page.evaluate('grandTest54.action("resume");grandTest54.action("foot")');page.wait_for_function("document.getElementById('g54airStatus23').hidden")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: altitude meter, desktop and narrow viewport, view switching, invalid-data display, pause, class switch, exit; page errors:',errors,flush=True)
 b.close()
