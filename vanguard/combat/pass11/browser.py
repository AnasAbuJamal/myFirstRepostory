from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"',timeout=10000); page.evaluate("practiceStart39('standard')")
 page.wait_for_function('typeof grandTest54!=="undefined" && !!grandTest54.current',timeout=10000);page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.current.paused=true')
 page.wait_for_function("document.getElementById('g54healthStatus11').textContent==='Healthy · 100%'")
 page.screenshot(path=str(out/'health-full.png'))
 page.evaluate('grandTest54.current.player.hp=20')
 page.wait_for_function("document.getElementById('g54healthStatus11').textContent==='Critical · 20%'")
 assert page.locator('#g54healthMeter11').get_attribute('aria-valuenow')=='20'
 assert page.locator('#g54healthMeter11').get_attribute('aria-valuetext')=='Critical, 20 percent'
 page.screenshot(path=str(out/'health-critical.png'))
 page.evaluate('''()=>{const a=grandTest54.current;a.paused=false;a.player.hp=0;grandTest54.tick(1/30);a.paused=true;}''')
 page.wait_for_function("document.getElementById('g54healthStatus11').textContent.startsWith('Redeploying')")
 before=page.evaluate('grandTest54.current.respawn');page.wait_for_timeout(300);assert page.evaluate('grandTest54.current.respawn')==before
 page.screenshot(path=str(out/'health-recovery.png'))
 page.evaluate('''()=>{const a=grandTest54.current;a.paused=false;for(let i=0;i<130;i++)grandTest54.tick(1/30);a.paused=true;}''')
 page.wait_for_function("document.getElementById('g54healthStatus11').textContent==='Healthy · 100%'")
 assert page.evaluate('grandTest54.current.respawn')==0
 assert page.locator('#g54healthMeter11').get_attribute('aria-valuenow')=='100'
 page.screenshot(path=str(out/'health-restored.png'))
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors, errors
 print('PASS: healthy, critical, redeploy countdown, pause freeze, restored health, accessible attributes, exit; page errors:',errors)
 b.close()
