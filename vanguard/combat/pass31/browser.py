from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{returnTest31:{current:()=>practice39,location:()=>({pick,mode,home:RT_HOME,resume:resume28}),state:()=>state()},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"')
 before=page.evaluate('returnTest31.location()');print('Initial view',before,flush=True)
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 after=page.evaluate('returnTest31.location()');assert after['pick']==before['pick'] and after['mode']==before['mode'],(before,after)
 page.wait_for_function("document.getElementById('toast').textContent==='Returned from practice.'")
 page.screenshot(path=str(out/'normal-return.png'),timeout=10000)
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 # Controlled corrupt return-context fixture; campaign state itself is not changed.
 page.evaluate('''()=>{const p=returnTest31.current();p.context={pick:-1,world:{x:NaN,z:0,heading:0,pitch:0},resume:{x:Infinity,z:0,heading:0,pitch:0}};}''')
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 repaired=page.evaluate('returnTest31.location()');assert repaired['pick']==repaired['home'] and repaired['mode']=='map' and repaired['resume'] is None,repaired
 page.wait_for_function("document.getElementById('toast').textContent==='Return location repaired.'")
 page.screenshot(path=str(out/'repaired-return.png'),timeout=10000)
 print('Repaired view',repaired,flush=True)
 assert not errors,errors;print('PASS: normal return, invalid-context fallback, usable map, zero page errors',flush=True);b.close()
