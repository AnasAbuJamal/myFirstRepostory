from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
old,new,out=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 def run(src,improved):
  page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(src.read_text(),wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
  page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click();page.evaluate('grandTest54.action("plane");grandTest54.action("settings")');button=page.locator('#g54cameraSettings25');button.wait_for();assert button.get_attribute('aria-pressed')=='true'
  page.evaluate('window.nodes36=[...document.querySelectorAll("#g54card input,#g54card button")]')
  if improved:page.screenshot(path=str(out/'chase-settings.png'),timeout=10000)
  button.click();assert button.get_attribute('aria-pressed')=='false';assert page.evaluate('!grandTest54.current.player.chase && grandTest54.current.paused')
  stats=page.evaluate('''()=>({total:nodes36.length,retained:nodes36.filter(n=>n.isConnected).length,focus:document.activeElement.id})''');assert stats['focus']=='g54cameraSettings25';assert stats['retained']==(stats['total'] if improved else 0),stats;print(src.parent.name,stats,flush=True)
  if improved:page.screenshot(path=str(out/'first-person-settings.png'),timeout=10000)
  button.click();assert button.get_attribute('aria-pressed')=='true';page.locator('#g54motion09').check();assert page.locator('#g54motion09').is_checked()
  if improved:
   page.set_viewport_size({'width':390,'height':844});button.scroll_into_view_if_needed();box=button.bounding_box();assert box['x']>=0 and box['x']+box['width']<=391,box;page.screenshot(path=str(out/'narrow-settings.png'),timeout=10000)
  page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None;assert not errors,errors;page.close();return stats
 before=run(old,False);after=run(new,True);assert before['total']==after['total'];print('PASS: camera toggle, original node retention, focus, subsequent input, narrow screen and exit; zero page errors',flush=True);b.close()
