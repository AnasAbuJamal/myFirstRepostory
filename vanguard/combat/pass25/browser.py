from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});page.set_default_timeout(7000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("plane");grandTest54.action("settings")');button=page.locator('#g54cameraSettings25');button.wait_for();assert button.get_attribute('aria-pressed')=='true'
 page.screenshot(path=str(out/'camera-settings-chase.png'),timeout=10000)
 button.click();assert button.get_attribute('aria-pressed')=='false';assert page.evaluate('grandTest54.current.paused && !grandTest54.current.player.chase')
 page.screenshot(path=str(out/'camera-settings-first-person.png'),timeout=10000)
 page.set_viewport_size({'width':390,'height':844});button.scroll_into_view_if_needed();assert button.is_visible();box=button.bounding_box();assert box['x']>=0 and box['x']+box['width']<=391,box
 page.screenshot(path=str(out/'camera-settings-narrow.png'),timeout=10000)
 page.set_viewport_size({'width':1280,'height':800});page.locator('[data-g54=resume]').click();page.wait_for_function('!grandTest54.current.paused && !grandTest54.current.player.chase')
 page.keyboard.press('v');page.wait_for_function('grandTest54.current.player.chase')
 page.screenshot(path=str(out/'camera-chase.png'),timeout=10000)
 page.evaluate('grandTest54.action("cameraSettings25")');assert page.evaluate('grandTest54.current.player.chase')
 page.evaluate('grandTest54.action("foot");grandTest54.action("settings")');assert page.locator('#g54cameraSettings25').count()==0
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: clickable settings toggle, pressed state, narrow layout, gameplay V shortcut, settings guard, class visibility, exit; browser errors:',errors,flush=True)
 b.close()
