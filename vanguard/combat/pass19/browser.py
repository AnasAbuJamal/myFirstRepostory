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
 page.wait_for_function("document.getElementById('g54groundSpeed19').hidden")
 page.evaluate('grandTest54.action("tank")');page.wait_for_function("grandTest54.current.player.kind==='tank'")
 page.wait_for_function("!document.getElementById('g54groundSpeed19').hidden")
 print('Initial HUD:',page.locator('#g54groundSpeed19').inner_text(),flush=True)
 page.evaluate('''()=>{let a=grandTest54.current;a.keys.w=true;for(let i=0;i<5;i++)grandTest54.tick(1/30);a.paused=true;}''')
 v1=page.evaluate('grandTest54.current.player.ground19.speed');print('Initial acceleration:',v1,flush=True);assert 0<v1<48
 page.wait_for_function("document.getElementById('g54groundSpeed19').textContent.includes(''+Math.round(grandTest54.current.player.ground19.speed)+' u/s')")
 page.screenshot(path=str(out/'vehicle-accelerating.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current;a.paused=false;for(let i=0;i<12;i++)grandTest54.tick(1/30);a.paused=true;}''')
 v2=page.evaluate('grandTest54.current.player.ground19.speed');print('Cruising:',v2,flush=True);assert v2>v1 and v2<=48.001
 page.wait_for_function("document.getElementById('g54groundSpeed19').textContent.includes(''+Math.round(grandTest54.current.player.ground19.speed)+' u/s')")
 page.screenshot(path=str(out/'vehicle-cruising.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current;a.paused=false;a.keys.w=false;for(let i=0;i<30;i++)grandTest54.tick(1/30);a.paused=true;}''')
 assert page.evaluate('grandTest54.current.player.ground19.speed')==0
 page.wait_for_function("document.getElementById('g54groundSpeed19').textContent.includes('0 u/s')")
 page.screenshot(path=str(out/'vehicle-stopped.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current;a.paused=false;a.keys.w=true;for(let i=0;i<5;i++)grandTest54.tick(1/30);grandTest54.action('pause');}''')
 assert page.evaluate('grandTest54.current.player.ground19.speed')==0
 page.evaluate('grandTest54.action("resume");grandTest54.action("foot")');page.wait_for_function("document.getElementById('g54groundSpeed19').hidden")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: vehicle HUD, acceleration, cruising, braking, pause reset, class switch, exit; page errors:',errors)
 b.close()
