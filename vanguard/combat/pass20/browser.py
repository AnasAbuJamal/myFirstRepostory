from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{cameraTest20:{frame:frameGrand54,position:()=>({x:cam.position.x,y:cam.position.y,z:cam.position.z}),prefs:preferences09,save:saveCamera09},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("tank")');page.wait_for_function('!!grandTest54.current.camera20')
 stats=page.evaluate('''()=>{let a=grandTest54.current,p=a.player;p.yaw=0;a.camera20=null;cameraTest20.frame(performance.now(),1/60);p.pos.x+=2;cameraTest20.frame(performance.now()+16,1/60);const q=a.camera20;return {lag:Math.hypot(q.x-q.tx,q.y-q.ty,q.z-q.tz),kind:p.kind,position:cameraTest20.position()};}''')
 print('Ground camera:',stats,flush=True);assert 0<stats['lag']<=3.000001 and stats['kind']=='tank'
 page.screenshot(path=str(out/'vehicle-chase.png'),timeout=10000)
 page.keyboard.press('v');page.wait_for_function('!grandTest54.current.player.chase && grandTest54.current.camera20===null')
 page.screenshot(path=str(out/'vehicle-first-person.png'),timeout=10000)
 page.keyboard.press('v');page.wait_for_function('!!grandTest54.current.camera20')
 page.evaluate('grandTest54.action("pause")');page.wait_for_function('grandTest54.current.camera20===null')
 page.evaluate('grandTest54.action("settings")');page.locator('#g54motion09').check();assert page.evaluate('cameraTest20.prefs().reducedMotion')
 page.screenshot(path=str(out/'reduced-motion.png'),timeout=10000)
 page.evaluate('grandTest54.action("resume")');page.wait_for_timeout(250);assert page.evaluate('grandTest54.current.camera20===null')
 page.evaluate('cameraTest20.save(null);grandTest54.action("plane")');page.wait_for_function("grandTest54.current.player.kind==='plane' && grandTest54.current.camera20===null")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: chase smoothing, first-person bypass, pause reset, reduced motion, aircraft bypass, exit; page errors:',errors,flush=True)
 b.close()
