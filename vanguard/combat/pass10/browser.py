from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]).resolve()
p=Path(sys.argv[2]).resolve()
p.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(src.read_text(),wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"',timeout=10000)
 page.evaluate("practiceStart39('standard')")
 page.wait_for_function('typeof grandTest54!=="undefined" && !!grandTest54.current',timeout=10000)
 page.locator('[data-g54=resume]').click()
 page.evaluate('''()=>{const a=grandTest54.current;a.paused=true;a.player.ammo=12;a.player.reload=0;}''')
 page.wait_for_function("document.getElementById('g54ammo').textContent.startsWith('12')")
 page.wait_for_function("document.getElementById('toast').hidden",timeout=10000)
 page.screenshot(path=str(p/'energy-idle.png'),timeout=10000)
 page.evaluate('''()=>{const a=grandTest54.current;a.paused=false;window.dispatchEvent(new KeyboardEvent('keydown',{key:'r',code:'KeyR',bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'r',code:'KeyR',bubbles:true,cancelable:true}));if(a.player.reload<=0)throw Error('keyboard did not start recharge');for(let i=0;i<25;i++)grandTest54.tick(1/30);a.paused=true;}''')
 page.wait_for_function("!document.getElementById('g54rechargeProgress10').hidden")
 mid=page.locator('#g54reload').inner_text();print('Mid-recharge:',mid)
 assert 'Recharging' in mid
 before=page.evaluate('grandTest54.current.player.reload');page.wait_for_timeout(350);assert page.evaluate('grandTest54.current.player.reload')==before
 page.screenshot(path=str(p/'energy-recharging.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current;a.paused=false;for(let i=0;i<60;i++)grandTest54.tick(1/30);a.paused=true;}''')
 page.wait_for_function("document.getElementById('g54reload').textContent==='Energy full'")
 assert page.locator('#g54rechargeProgress10').is_hidden()
 page.screenshot(path=str(p/'energy-full.png'),timeout=10000)
 page.evaluate('grandTest54.action("leave")')
 assert page.evaluate('grandTest54.current') is None
 print('PASS: recharge UI, synthetic keyboard event, pause freezes, full charge, exit; page errors:',errors)
 assert not errors
 b.close()
