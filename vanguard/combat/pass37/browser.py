from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
old,new,out=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 def run(src,improved):
  page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
  html=html.replace(anchor,'Object.assign(window,{hudTest37:hud54,grandTest54:{')
  page.set_content(html,wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
  page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click()
  stats=page.evaluate('''()=>{const a=grandTest54.current,p=a.player,ids=['g54hpbar','g54healthStatus11','g54staminaWrap','g54staminaBar'],nodes=ids.map(id=>document.getElementById(id));hudTest37(a);const obs=new MutationObserver(()=>{});for(const n of nodes)obs.observe(n,{attributes:true,attributeFilter:['style','hidden','value']});for(let i=0;i<120;i++)hudTest37(a);const unchanged=obs.takeRecords().length;const hp=p.hp;try{p.hp=p.max*.5;hudTest37(a);const changed=obs.takeRecords().length,correct=nodes[0].style.width==='50%'&&nodes[0].style.background==='rgb(239, 208, 154)'&&nodes[1].textContent.includes('Damaged');nodes[0].style.width='0%';obs.takeRecords();hudTest37(a);const repaired=nodes[0].style.width==='50%';return {unchanged,changed,correct,repaired};}finally{p.hp=hp;hudTest37(a);obs.disconnect();}}''')
  assert stats['correct'] and stats['repaired'] and stats['changed']>0,stats;print(src.parent.name,stats,flush=True)
  if improved:
   assert stats['unchanged']==0,stats
   page.screenshot(path=str(out/'status-desktop.png'),timeout=10000)
   page.set_viewport_size({'width':390,'height':844});assert page.locator('#g54healthStatus11').is_visible();page.screenshot(path=str(out/'status-narrow.png'),timeout=10000)
  page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None;assert not errors,errors;page.close();return stats
 before=run(old,False);after=run(new,True);assert before['unchanged']>after['unchanged'];print('PASS: redundant mutations',before['unchanged'],'→',after['unchanged'],'over 120 stable HUD refreshes, status update, external correction, exit; zero page errors',flush=True);b.close()
