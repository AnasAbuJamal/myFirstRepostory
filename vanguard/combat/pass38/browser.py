from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
 def focused(title):
  assert page.evaluate('''title=>{const el=document.activeElement;return el.tagName==='H2'&&el.textContent===title&&el.tabIndex===-1;}''',title),page.evaluate('document.activeElement.outerHTML.slice(0,200)')
 page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');focused('Enter the battlefield')
 page.screenshot(path=str(out/'start-focus.png'),timeout=10000)
 page.keyboard.press('Tab');assert page.evaluate("document.activeElement.dataset.g54==='resume'")
 page.keyboard.press('Enter');page.wait_for_function('!grandTest54.current.paused')
 for cycle in range(3):
  page.keyboard.press('p');focused('Match paused')
  page.locator('[data-g54=settings]').click();focused('Camera & accessibility')
  if cycle==0:page.screenshot(path=str(out/'settings-focus.png'),timeout=10000)
  page.keyboard.press('Tab');assert page.evaluate("document.activeElement.id==='g54sensitivity09'")
  page.locator('#g54motion09').check();page.locator('#g54reset09').click();assert page.evaluate("document.activeElement.id==='g54reset09'")
  page.locator('#g54card [data-g54=pause]').click();focused('Match paused')
  page.locator('[data-g54=resume]').click();page.wait_for_function('!grandTest54.current.paused')
  print('Cycle',cycle+1,'passed',flush=True)
 page.evaluate('grandTest54.action("settings")');focused('Camera & accessibility');page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(out/'settings-narrow.png'),timeout=10000)
 page.set_viewport_size({'width':1280,'height':800});page.evaluate('grandTest54.action("resume");grandTest54.finish("Victory")');focused('Victory');page.locator('[data-g54=restart]').click();page.wait_for_function('!!grandTest54.current&&!grandTest54.current.finished');focused('Enter the battlefield');page.locator('[data-g54=leave]').click();assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: three keyboard menu cycles, form focus and reset, narrow settings, controlled result and restart, clean exit, zero page errors',flush=True);b.close()
