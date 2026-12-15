from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
old,new,out=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 def run(src,improved):
  page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
  html=html.replace(anchor,'Object.assign(window,{prefsTest34:preferences09,grandTest54:{')
  page.set_content(html,wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
  page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click();page.evaluate('grandTest54.action("settings")');page.locator('#g54reset09').wait_for()
  page.evaluate('''()=>{const f=document.getElementById('g54fov09');f.value='90';f.dispatchEvent(new Event('input',{bubbles:true}));}''');page.locator('#g54motion09').check();assert page.evaluate('prefsTest34().fov===90 && prefsTest34().reducedMotion')
  page.evaluate('''()=>{window.nodes34=[...document.querySelectorAll('#g54card input,#g54card button')];}''')
  if improved:page.screenshot(path=str(out/'preferences-custom.png'),timeout=10000)
  page.locator('#g54reset09').click();stats=page.evaluate('''()=>({total:nodes34.length,retained:nodes34.filter(n=>n.isConnected).length,focus:document.activeElement.id,form:Number(document.getElementById('g54fov09').value)===prefsTest34().fov,check:document.getElementById('g54motion09').checked===prefsTest34().reducedMotion})''')
  assert stats['focus']=='g54reset09' and stats['form'] and stats['check'],stats
  assert stats['retained']==(stats['total'] if improved else 0),stats
  print(src.parent.name,stats,flush=True)
  if improved:
   page.screenshot(path=str(out/'preferences-reset.png'),timeout=10000)
   page.set_viewport_size({'width':390,'height':844});page.locator('#g54reset09').scroll_into_view_if_needed();page.screenshot(path=str(out/'preferences-narrow.png'),timeout=10000)
  page.evaluate('''()=>{const f=document.getElementById('g54fov09');f.value='84';f.dispatchEvent(new Event('input',{bubbles:true}));}''');assert page.evaluate('prefsTest34().fov===84');assert page.locator('#g54fovValue09').inner_text()=='84°'
  page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
  assert not errors,errors;page.close();return stats
 before=run(old,False);after=run(new,True);assert before['total']==after['total'];print('PASS: control retention, default synchronization, focus, post-reset input, narrow screenshot, clean exit; zero browser errors',flush=True);b.close()
