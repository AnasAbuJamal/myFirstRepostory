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
 assert page.evaluate("document.getElementById('g54card').childElementCount===0 && document.getElementById('g54phase').textContent!=='PAUSED'")
 for cycle in range(2):
  stats=page.evaluate('''()=>{const a=grandTest54.current;grandTest54.action('map');return {count:document.querySelectorAll('#g54mapzones p').length,expected:a.zones.length,paused:a.paused};}''')
  assert stats['count']==stats['expected']==3 and stats['paused'],stats
  print('Immediate map:',stats,flush=True)
  if cycle==0:page.screenshot(path=str(out/'map-ready.png'),timeout=10000)
  page.evaluate('grandTest54.action("resume")');assert page.locator('#g54mapzones').count()==0
  page.evaluate('''()=>{const a=grandTest54.current;a.scores[0]=123;a.elapsed=90;grandTest54.finish('Victory');}''')
  page.wait_for_function("document.getElementById('g54resultTitle28')?.textContent==='Victory'")
  if cycle==0:page.screenshot(path=str(out/'practice-result.png'),timeout=10000)
  page.locator('[data-g54=restart]').click();page.wait_for_function('!!grandTest54.current && !grandTest54.current.finished')
  assert page.locator('#g54resultTitle28').count()==0
  assert page.evaluate('''()=>{const a=grandTest54.current;return a.scores.every(n=>n===0)&&a.elapsed===0&&document.getElementById('g54objectives').childElementCount===3;}''')
  page.locator('[data-g54=resume]').click();assert page.evaluate("document.getElementById('g54card').childElementCount===0 && document.getElementById('g54phase').textContent!=='PAUSED'")
  print('Restart',cycle+1,'clean HUD and zeroed match data',flush=True)
 page.screenshot(path=str(out/'practice-restarted.png'),timeout=10000)
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert page.evaluate('''()=>{const o=document.getElementById('g54objectives');return o.childElementCount===0&&!('objective27' in o.dataset)&&document.getElementById('g54card').childElementCount===0&&document.getElementById('g54overlay').hidden;}''')
 assert not errors,errors;print('PASS: two restarts, immediate map, detached overlays, clean exit, zero page errors',flush=True)
 b.close()
