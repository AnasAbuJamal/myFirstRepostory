from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{storageTest32:{prefs:preferences09},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
 assert page.locator('#campaignStorage32').is_visible();page.screenshot(path=str(out/'campaign-session.png'),timeout=10000)
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click();page.evaluate('grandTest54.action("settings")');page.locator('#g54storage32').wait_for()
 # Isolated in-memory mock of storage, not actual browser persistence.
 page.evaluate('''()=>{const values=new Map();window.fixtureStorage32=values;Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}});}''')
 page.locator('#g54motion09').check();assert 'saved on this browser' in page.locator('#g54storage32').inner_text();assert page.evaluate("JSON.parse(fixtureStorage32.get('lumenvale.camera.v1')).reducedMotion") is True
 page.screenshot(path=str(out/'preferences-saved.png'),timeout=10000)
 page.evaluate("()=>{localStorage.setItem=()=>{throw new Error('Controlled storage denial')};}")
 page.locator('#g54motion09').uncheck();assert 'this page only' in page.locator('#g54storage32').inner_text();assert page.evaluate('storageTest32.prefs().reducedMotion') is False;assert page.evaluate("JSON.parse(fixtureStorage32.get('lumenvale.camera.v1')).reducedMotion") is True
 page.screenshot(path=str(out/'preferences-unsaved.png'),timeout=10000)
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: campaign session notice, mocked storage success/failure feedback, unchanged last mock saved preference, current-page preference still applied, zero page errors',flush=True);b.close()
