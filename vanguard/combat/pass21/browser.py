from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
html=src.read_text();anchor='Object.assign(window,{grandTest54:{'
assert html.count(anchor)==1
html=html.replace(anchor,'Object.assign(window,{visualTest21:{sync:syncPlayerVisual21,prefs:preferences09,save:saveCamera09,frame:frameGrand54},grandTest54:{')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load',timeout=20000)
 page.wait_for_function('typeof practiceStart39==="function"');page.evaluate("practiceStart39('standard')")
 page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
 page.evaluate('grandTest54.action("tank")');page.wait_for_function("grandTest54.current.player.kind==='tank' && grandTest54.current.player.model.root.visible")
 stats=page.evaluate('''()=>{let a=grandTest54.current,p=a.player; a.keys.w=true;for(let i=0;i<20;i++)grandTest54.tick(1/30);visualTest21.sync(a,visualTest21.prefs());return {speed:p.ground19.speed,offset:p.model.root.position.y-p.pos.y,yaw:p.model.root.rotation.y-p.yaw};}''')
 print('Moving model:',stats,flush=True);assert stats['speed']>0 and 0<=stats['offset']<=.080001 and stats['yaw']==0
 page.screenshot(path=str(out/'vehicle-moving.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current,p=a.player;a.keys.w=false;for(let i=0;i<30;i++)grandTest54.tick(1/30);visualTest21.sync(a,visualTest21.prefs());if(p.ground19.speed!==0||p.model.root.position.y!==p.pos.y)throw Error('stationary visual mismatch');}''')
 page.screenshot(path=str(out/'vehicle-stationary.png'),timeout=10000)
 page.evaluate('''()=>{let a=grandTest54.current,p=a.player;p.yaw+=.3;visualTest21.frame(performance.now(),0);if(p.model.root.rotation.y!==p.yaw)throw Error('no-tick rotation mismatch');p.hp=0;visualTest21.sync(a,visualTest21.prefs());if(p.model.root.visible)throw Error('depleted model visible');p.hp=p.max;visualTest21.sync(a,visualTest21.prefs());if(!p.model.root.visible)throw Error('restored model hidden');}''')
 page.keyboard.press('v');page.wait_for_function('!grandTest54.current.player.chase && !grandTest54.current.player.model.root.visible');page.keyboard.press('v');page.wait_for_function('grandTest54.current.player.model.root.visible')
 page.evaluate('grandTest54.action("pause");grandTest54.action("settings")');page.locator('#g54motion09').check();page.evaluate('grandTest54.action("resume")')
 page.evaluate('''()=>{let a=grandTest54.current,p=a.player;a.keys.w=true;for(let i=0;i<20;i++)grandTest54.tick(1/30);if(p.ground19.speed<=0||p.model.root.position.y!==p.pos.y)throw Error('reduced motion mismatch');}''')
 page.screenshot(path=str(out/'vehicle-reduced-motion.png'),timeout=10000)
 page.evaluate('visualTest21.save(null);grandTest54.action("cannon")');page.wait_for_function("grandTest54.current.player.kind==='cannon' && grandTest54.current.player.model.root.visible")
 page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
 assert not errors,errors;print('PASS: motion, stationary pose, no-tick orientation, visibility, camera transitions, reduced motion, class change, exit; page errors:',errors,flush=True)
 b.close()
