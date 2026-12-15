from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{practiceTest30:{real:()=>accounts.get(student),current:()=>practice39,read:()=>state(),location:()=>({pick,mode})},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"')
 baseline=page.evaluate('''()=>{const s=practiceTest30.read();return {gold:s.gold,reserve:s.reserve,captured:s.captured,battles:s.battles.length,owners:Array.from(s.owner),location:practiceTest30.location()};}''')
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.wait_for_function("document.getElementById('g54phase').textContent==='PRACTICE · 160'")
 assert page.evaluate('''()=>practiceTest30.read()!==practiceTest30.real()&&practiceTest30.read().owner!==practiceTest30.real().owner''')
 page.screenshot(path=str(out/'practice-mode.png'),timeout=10000)
 for cycle in range(2):
  page.evaluate('''()=>{const p=practiceTest30.read();p.gold=123;p.captured=17;grandTest54.finish('Victory');}''')
  page.wait_for_function("document.getElementById('g54resultTitle28')?.textContent==='Victory'")
  assert 'Practice only' in page.locator('#g54card').inner_text()
  if cycle==0:page.screenshot(path=str(out/'practice-result.png'),timeout=10000)
  page.locator('[data-g54=restart]').click();page.wait_for_function('!!grandTest54.current&&!grandTest54.current.finished')
  assert page.evaluate('''()=>practiceTest30.read().gold===5000&&practiceTest30.read().captured===0''')
  page.locator('[data-g54=resume]').click()
  page.wait_for_function("document.getElementById('g54phase').textContent==='PRACTICE · 160'")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 after=page.evaluate('''()=>{const s=practiceTest30.read();return {gold:s.gold,reserve:s.reserve,captured:s.captured,battles:s.battles.length,owners:Array.from(s.owner),location:practiceTest30.location()};}''')
 assert after==baseline,{k:(baseline[k],after[k]) for k in baseline if baseline[k]!=after[k] and k!='owners'}
 page.screenshot(path=str(out/'campaign-return.png'),timeout=10000)
 assert not errors,errors
 print('PASS: practice label, separate state and owner arrays, two restarts, original campaign gold/reserve/captured/history length/owner array and map location preserved, zero page errors',flush=True)
 b.close()
