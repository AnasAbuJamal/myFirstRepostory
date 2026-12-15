from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{hudTest26:hud54,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("plane")');page.wait_for_function("document.getElementById('g54airRange26').textContent.includes('12–190')")
 page.wait_for_function("!document.getElementById('g54notice').textContent.includes('Infantry selected')",timeout=15000)
 meter=page.locator('#g54airMeter23');label=page.locator('#g54airRange26');assert meter.is_visible() and label.is_visible();assert meter.get_attribute('aria-valuetext')=='55 game units (range 12 to 190)'
 page.screenshot(path=str(out/'aircraft-altitude.png'),timeout=10000)
 page.set_viewport_size({'width':390,'height':844});assert meter.is_visible() and label.is_visible();box=label.bounding_box();assert box['x']>=0 and box['x']+box['width']<=391 and box['y']+box['height']<=845,box
 page.screenshot(path=str(out/'aircraft-narrow.png'),timeout=10000)
 page.set_viewport_size({'width':1280,'height':800})
 # Synchronous HUD-only invalid input test; restore simulation value before rendering another frame.
 stats=page.evaluate('''()=>{const a=grandTest54.current,p=a.player,old=p.alt,m=document.getElementById('g54airMeter23'),r=document.getElementById('g54airRange26'),prev=m.value;try{p.alt=NaN;hudTest26(a);return {meterHidden:getComputedStyle(m).display==='none',rangeHidden:getComputedStyle(r).display==='none',unchanged:m.value===prev,label:document.getElementById('g54airLabel23').textContent};}finally{p.alt=old;hudTest26(a);}}''')
 assert stats['meterHidden'] and stats['rangeHidden'] and stats['unchanged'] and 'Unavailable' in stats['label'],stats
 print('Invalid display:',stats,flush=True)
 page.evaluate('grandTest54.action("settings")');button=page.locator('#g54cameraSettings25');button.wait_for();button.click();assert button.get_attribute('aria-pressed')=='false'
 page.screenshot(path=str(out/'aircraft-settings.png'),timeout=10000)
 page.locator('[data-g54=resume]').click();page.evaluate('grandTest54.action("foot")');page.wait_for_function("document.getElementById('g54airStatus23').hidden")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: actual altitude meter visibility, accessible range, invalid display isolation, narrow layout, camera button, class switch, exit; errors:',errors,flush=True)
 b.close()
