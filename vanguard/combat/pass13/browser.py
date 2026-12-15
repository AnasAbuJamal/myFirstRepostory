from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"'); page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current'); page.locator('[data-g54=resume]').click()
 page.evaluate('''()=>{let a=grandTest54.current;a.player.hp=0;grandTest54.tick(1/30);if(!a.respawn)throw Error('recovery not started');grandTest54.action('tank');}''')
 assert page.evaluate('grandTest54.current.player.kind')=='foot','class changed during recovery'
 page.wait_for_function("Array.from(document.querySelectorAll('#g54loadout button')).every(x=>x.disabled)")
 page.screenshot(path=str(out/'recovery-locked.png'))
 page.keyboard.down('w');page.keyboard.down('Shift');page.keyboard.down('2');page.keyboard.up('2')
 assert not page.evaluate('!!grandTest54.current.keys.w || !!grandTest54.current.keys.shift')
 page.evaluate('''()=>{let a=grandTest54.current;for(let i=0;i<130;i++)grandTest54.tick(1/30);}''')
 page.wait_for_function('grandTest54.current.respawn===0')
 page.wait_for_function("Array.from(document.querySelectorAll('#g54loadout button')).some(x=>!x.disabled)")
 assert not page.evaluate('!!grandTest54.current.keys.w || !!grandTest54.current.keys.shift')
 page.keyboard.up('w');page.keyboard.up('Shift')
 page.screenshot(path=str(out/'recovery-ready.png'))
 page.evaluate('grandTest54.action("pause")');page.evaluate('grandTest54.action("tank")');assert page.evaluate('grandTest54.current.player.kind')=='foot'
 page.evaluate('grandTest54.action("resume")');page.evaluate('grandTest54.action("tank")');assert page.evaluate('grandTest54.current.player.kind')=='tank'
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors, errors
 print('PASS: recovery blocks class switch and held controls, disabled loadout, restored controls, menu guard, exit; page errors:',errors)
 b.close()
