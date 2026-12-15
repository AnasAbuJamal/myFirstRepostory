from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{hudTest28:hud54,grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 # Controlled display-only score fixture; restore before the next simulation frame.
 stats=page.evaluate('''()=>{const a=grandTest54.current,old=a.scores.slice();try{a.scores[0]=NaN;a.scores[1]=-1;hudTest28(a);return [document.getElementById('g54blue').textContent,document.getElementById('g54red').textContent];}finally{a.scores[0]=old[0];a.scores[1]=old[1];hudTest28(a);}}''')
 assert stats==['—','—'],stats
 print('Invalid score display:',stats,flush=True)
 page.screenshot(path=str(out/'scoreboard.png'),timeout=10000)
 # End a practice match at a controlled checkpoint, not a naturally played outcome.
 page.evaluate('''()=>{const a=grandTest54.current;a.scores[0]=160.5;a.scores[1]=97.8;a.elapsed=125.5;hudTest28(a);grandTest54.finish('Victory');}''')
 page.wait_for_function("document.getElementById('g54resultTitle28')?.textContent==='Victory'")
 assert page.locator('#g54resultBlue28').inner_text()==page.locator('#g54blue').inner_text()=='160'
 assert page.locator('#g54resultRed28').inner_text()==page.locator('#g54red').inner_text()=='97'
 assert page.locator('#g54resultTime28').inner_text()=='02:05'
 assert page.evaluate("document.activeElement.id==='g54resultTitle28'")
 print('Result values: 160 / 97, 02:05; title focus confirmed',flush=True)
 page.screenshot(path=str(out/'result-desktop.png'),timeout=10000)
 page.set_viewport_size({'width':390,'height':844});card=page.locator('#g54card').bounding_box();assert card['x']>=0 and card['x']+card['width']<=391,card
 assert page.locator('#g54resultTime28').is_visible();page.screenshot(path=str(out/'result-narrow.png'),timeout=10000)
 page.locator('[data-g54=restart]').click();page.wait_for_function('!!grandTest54.current && !grandTest54.current.finished');assert page.locator('#g54resultTitle28').count()==0
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: live score formatting, invalid values, controlled practice result, duration, focus, narrow layout, restart and exit; errors:',errors,flush=True)
 b.close()
