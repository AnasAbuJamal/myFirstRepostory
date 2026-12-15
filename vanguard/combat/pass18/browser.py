from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.wait_for_function('!!grandTest54.current.perf18?.report',timeout=15000)
 page.wait_for_function("document.getElementById('g54perf18').textContent.includes('Hz')")
 stats=page.evaluate('''()=>{const a=grandTest54.current;return {units:a.units.length,...a.perf18.report};}''')
 assert stats['units']==84 and stats['rate']>0 and stats['avg']>0 and stats['worst']>=stats['avg']
 print('Measured local render-loop cadence:',stats,flush=True)
 print('HUD:',page.locator('#g54perf18').inner_text(),flush=True);page.screenshot(path=str(out/'cadence-running.png'),timeout=10000)
 page.evaluate('grandTest54.action("pause")');page.wait_for_function('grandTest54.current.perf18.report===null')
 page.wait_for_function("document.getElementById('g54perf18').textContent.includes('paused')")
 page.screenshot(path=str(out/'cadence-paused.png'),timeout=10000)
 page.evaluate('grandTest54.action("resume")');page.wait_for_function('!!grandTest54.current.perf18?.report',timeout=15000)
 assert page.evaluate('grandTest54.current.perf18.report.rate')>0
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: measured practice cadence, HUD, pause reset, resume sampling, exit; page errors:',errors)
 b.close()
