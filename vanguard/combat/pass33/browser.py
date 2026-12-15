from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
old,new,out=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 def run(src,improved):
  page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  html=src.read_text();anchor='Object.assign(window,{grandTest54:{';assert html.count(anchor)==1
  html=html.replace(anchor,'Object.assign(window,{hudTest33:hud54,grandTest54:{')
  page.set_content(html,wait_until='load',timeout=20000);page.wait_for_function('typeof practiceStart39==="function"')
  page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current');page.locator('[data-g54=resume]').click();page.evaluate('grandTest54.action("plane")');page.wait_for_function("!document.getElementById('g54airStatus23').hidden")
  stats=page.evaluate('''()=>{const a=grandTest54.current,ids=['g54visualDiag17','g54perf18','g54airStatus23','g54airMeter23','g54airRange26'],nodes=ids.map(id=>document.getElementById(id));hudTest33(a);const obs=new MutationObserver(()=>{});for(const n of nodes)obs.observe(n,{attributes:true,attributeFilter:['hidden','value','aria-valuetext']});for(let i=0;i<120;i++)hudTest33(a);const unchanged=obs.takeRecords().length;const p=a.player,old=p.alt;try{p.alt=old+1;hudTest33(a);const changed=obs.takeRecords().length,display=nodes[3].value===p.alt;nodes[3].setAttribute('aria-valuetext','external');obs.takeRecords();hudTest33(a);const repaired=nodes[3].getAttribute('aria-valuetext').startsWith(Math.round(p.alt)+' game units');return {unchanged,changed,display,repaired};}finally{p.alt=old;hudTest33(a);obs.disconnect();}}''')
  assert stats['display'] and stats['repaired'] and stats['changed']>0,stats
  print(src.parent.name,stats,flush=True)
  if improved:
   assert stats['unchanged']==0,stats
   page.screenshot(path=str(out/'hud-desktop.png'),timeout=10000)
   page.set_viewport_size({'width':390,'height':844});assert page.locator('#g54airMeter23').is_visible();page.screenshot(path=str(out/'hud-narrow.png'),timeout=10000)
  page.evaluate('grandTest54.action("leave")');assert page.evaluate('grandTest54.current') is None
  assert not errors,errors;page.close();return stats
 before=run(old,False);after=run(new,True);assert before['unchanged']>after['unchanged'];print('PASS: DOM mutation reduction',before['unchanged'],'→',after['unchanged'],'over 120 unchanged refreshes, changed values and external repair preserved; zero page errors',flush=True);b.close()
