from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{cadenceTest35:{sample:sampleFrame18,hud:hud54},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.wait_for_function("document.getElementById('g54perf18').textContent.includes('long')",timeout=15000)
 print('Observed local cadence:',page.locator('#g54perf18').inner_text(),flush=True)
 page.screenshot(path=str(out/'cadence-desktop.png'),timeout=10000)
 # Synthetic samples run on a separate diagnostic object; not measured gameplay performance.
 stats=page.evaluate('''()=>{const a={};let t=0;cadenceTest35.sample(a,t,true);for(const dt of [...Array(45).fill(20),60,80]){t+=dt;cadenceTest35.sample(a,t,true);}return a.perf18.report;}''')
 assert stats['long35']==2 and stats['samples35']==47 and stats['worst']==80,stats
 print('Synthetic interval fixture:',stats,flush=True)
 assert 'Long intervals exceed 50 ms' in page.locator('#g54perf18').get_attribute('title')
 page.evaluate('grandTest54.action("settings")');page.locator('#g54card').wait_for()
 page.wait_for_function("document.getElementById('g54perf18').textContent.includes('paused')")
 page.screenshot(path=str(out/'cadence-paused.png'),timeout=10000)
 page.locator('[data-g54=resume]').click();page.wait_for_function("document.getElementById('g54perf18').textContent.includes('long')",timeout=15000)
 print('Resumed cadence:',page.locator('#g54perf18').inner_text(),flush=True)
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: live diagnostic text, synthetic fixture, paused/resumed display, clean exit; zero browser errors',flush=True);b.close()
