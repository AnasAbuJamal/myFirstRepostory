from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{airTest24:{frame:frameGrand54,prefs:preferences09,save:saveCamera09,pos:()=>({x:cam.position.x,y:cam.position.y,z:cam.position.z})},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("plane")');page.wait_for_function('!!grandTest54.current.airCamera24')
 stats=page.evaluate('''()=>{let a=grandTest54.current,p=a.player;const old=p.pos.y;try{a.airCamera24=null;airTest24.frame(performance.now(),1/60);p.pos.y+=1;airTest24.frame(performance.now()+16,1/60);const q=a.airCamera24;return {lag:Math.abs(q.y-q.target),cameraError:Math.abs(airTest24.pos().y-q.y)};}finally{p.pos.y=old;}}''')
 assert 0<stats['lag']<=2.000001 and stats['cameraError']<.000001,stats
 print('Controlled camera sample:',stats,flush=True)
 page.wait_for_function("document.getElementById('g54airLabel23').textContent.includes('Chase view')")
 page.wait_for_function("!document.getElementById('g54notice').textContent.includes('Infantry selected')",timeout=15000)
 page.screenshot(path=str(out/'aircraft-chase.png'),timeout=10000)
 page.keyboard.press('v');page.wait_for_function('!grandTest54.current.player.chase && grandTest54.current.airCamera24===null')
 page.screenshot(path=str(out/'aircraft-first-person.png'),timeout=10000)
 page.keyboard.press('v');page.wait_for_function('!!grandTest54.current.airCamera24')
 page.evaluate('grandTest54.action("pause");grandTest54.action("settings")');page.locator('#g54motion09').check();assert page.evaluate('airTest24.prefs().reducedMotion')
 page.screenshot(path=str(out/'aircraft-camera-settings.png'),timeout=10000)
 page.evaluate('grandTest54.action("resume")');page.wait_for_timeout(250);assert page.evaluate('grandTest54.current.airCamera24===null')
 page.evaluate('airTest24.save(null);grandTest54.action("tank")');page.wait_for_function("grandTest54.current.player.kind==='tank' && grandTest54.current.airCamera24===null && !!grandTest54.current.camera20")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: aircraft chase smoothing, first-person reset, reduced motion, ground camera compatibility, exit; page errors:',errors,flush=True)
 b.close()
