from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
src,out=Path(sys.argv[1]),Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    opts={'headless':True,'args':['--no-sandbox','--disable-webgl']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    b=w.chromium.launch(**opts)
    page=b.new_page(viewport={'width':1280,'height':800})
    page.set_default_timeout(15000); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(src.read_text(),wait_until='load',timeout=30000)
    page.wait_for_function('typeof practiceStart39 === "function"')
    for i,(width,height) in enumerate([(1280,800),(390,844),(800,600),(390,844),(1280,800)]):
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate("practiceStart39('standard')");page.wait_for_function('!!grandTest54.current')
        page.locator('#g54card [data-g54=resume]').click();page.wait_for_function('!grandTest54.current.paused')
        page.evaluate('grandTest54.action("settings")')
        assert page.evaluate("document.activeElement.textContent === 'Camera & accessibility'")
        page.locator('#g54motion09').check();assert page.locator('#g54motion09').is_checked()
        page.locator('#g54reset09').click();assert page.evaluate("document.activeElement.id === 'g54reset09'")
        assert page.locator('#g54motion09').is_checked() is False
        assert page.locator('#g54storage32').is_visible()
        if i in (0,1,2):page.screenshot(path=str(out/f'settings-{width}.png'))
        page.evaluate('grandTest54.action("leave")')
        assert page.evaluate('grandTest54.current === null')
        assert page.evaluate("document.getElementById('g54overlay').hidden && document.getElementById('g54card').childElementCount === 0 && document.getElementById('g54objectives').childElementCount === 0")
        assert page.locator('#campaignStorage32').is_visible()
        print(f'PASS cycle {i+1}: {width}x{height}, reset, focus, exit, overlay cleanup',flush=True)
    page.screenshot(path=str(out/'campaign-after-five-cycles.png'))
    assert not errors,errors
    print('PASS: five repeated UI cycles, zero page errors',flush=True);b.close()
