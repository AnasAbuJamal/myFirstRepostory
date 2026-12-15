from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
html=src.read_text(); anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
# In-memory inspection fixture only; the distributed game is unchanged.
html=html.replace(anchor,'Object.assign(window,{noticeTest12:{push:notice54,clear:()=>clearNotice12(grand54)},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"'); page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current'); page.locator('[data-g54=resume]').click()
 page.evaluate('''()=>{noticeTest12.clear();noticeTest12.push('Practice session ready');noticeTest12.push('Practice session ready');noticeTest12.push('Camera settings saved');}''')
 notice=page.locator('#g54notice');page.wait_for_function("document.getElementById('g54notice').textContent==='Practice session ready'")
 assert notice.get_attribute('role')=='status';assert notice.get_attribute('aria-live')=='polite'
 assert page.evaluate('grandTest54.current.notices12.pending.length')==1
 page.screenshot(path=str(out/'notification-first.png'))
 page.evaluate('grandTest54.current.paused=true'); before=page.evaluate('grandTest54.current.notice');page.wait_for_timeout(300)
 assert page.evaluate('grandTest54.current.notice')==before
 page.wait_for_function("document.getElementById('g54notice').textContent==='' ")
 page.evaluate('''()=>{let a=grandTest54.current;a.paused=false;for(let i=0;i<92;i++)grandTest54.tick(1/30);}''')
 page.wait_for_function("document.getElementById('g54notice').textContent==='Camera settings saved'")
 page.screenshot(path=str(out/'notification-next.png'))
 page.evaluate('''()=>{let a=grandTest54.current;for(let i=0;i<100;i++)grandTest54.tick(1/30);}''')
 page.wait_for_function("document.getElementById('g54notice').textContent==='' ")
 page.screenshot(path=str(out/'notification-cleared.png'))
 page.evaluate('noticeTest12.push("Practice finished");grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None;assert notice.inner_text()==''
 assert not errors,errors
 print('PASS: ordered live messages, deduplication, pause, expiry, exit cleanup, accessible status; page errors:',errors)
 b.close()
