from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
old,new,out=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    opts={'headless':True,'args':['--no-sandbox','--disable-webgl']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    b=w.chromium.launch(**opts)
    def run(src,improved):
        p=b.new_page(viewport={'width':960,'height':600});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content(src.read_text(),wait_until='load',timeout=30000);p.wait_for_function('typeof practiceStart39 === "function"')
        for width,height in [(960,600),(1280,800),(820,640),(800,600)]:
            p.set_viewport_size({'width':width,'height':height});p.locator('#dock25').wait_for()
            stats=p.evaluate('''()=>{const h=document.getElementById('help25'),d=document.getElementById('dock25'),a=h.getBoundingClientRect(),b=d.getBoundingClientRect();return {visible:getComputedStyle(h).display!=='none',overlap:a.width>0&&a.height>0&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,gap:b.top-a.bottom};}''')
            print(src.name,width,stats,flush=True)
            if improved and width>800:assert stats['visible'] and not stats['overlap'] and stats['gap']>=0,stats
            if width==800:assert not stats['visible'],stats
            if not improved and width==960:assert stats['overlap'],stats
            if width in (960,1280) and improved:p.screenshot(path=str(out/f'campaign-{width}.png'))
        assert not errors,errors;p.close()
    run(old,False);run(new,True);b.close()
print('PASS: original overlap reproduced; corrected desktop geometry, narrow-screen hide retained, zero page errors',flush=True)
