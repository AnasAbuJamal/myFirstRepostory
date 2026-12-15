from pathlib import Path
import os, sys, re
from playwright.sync_api import sync_playwright
src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as w:
    opts = {'headless': True, 'args': ['--no-sandbox', '--disable-webgl']}
    if os.environ.get('CHROMIUM_PATH'): opts['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = w.chromium.launch(**opts)
    page = browser.new_page(viewport={'width':1280,'height':800})
    page.set_default_timeout(10000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(src.read_text(),wait_until='load',timeout=30000)
    page.wait_for_function('typeof practiceStart39 === "function"')
    for width,height in [(1280,800),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate("practiceStart39('standard')")
        page.wait_for_function('!!grandTest54.current')
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.dataset.g54==='resume'")
        page.keyboard.press('Enter'); page.wait_for_function('!grandTest54.current.paused')
        page.keyboard.press('p'); page.get_by_role('button',name=re.compile('settings',re.I)).click()
        card=page.locator('#g54card')
        assert card.get_by_role('heading',name='Camera & accessibility').count()==1
        sensitivity=card.get_by_role('slider',name=re.compile('Mouse sensitivity'))
        fov=card.get_by_role('slider',name=re.compile('Field of view'))
        invert=card.get_by_role('checkbox',name='Invert vertical mouse look')
        motion=card.get_by_role('checkbox',name='Reduce cosmetic camera and model motion')
        for locator in [sensitivity,fov,invert,motion]: assert locator.count()==1 and locator.is_visible()
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.id==='g54sensitivity09'")
        page.keyboard.press('End'); assert float(sensitivity.input_value())==2
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.id==='g54fov09'")
        page.keyboard.press('End'); assert int(fov.input_value())==95
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.id==='g54invert09'")
        page.keyboard.press('Space'); assert invert.is_checked()
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.id==='g54motion09'")
        page.keyboard.press('Space'); assert motion.is_checked()
        page.screenshot(path=str(out/f'keyboard-{width}.png'))
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.dataset.g54==='pause'")
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.id==='g54reset09'")
        page.keyboard.press('Enter'); assert not invert.is_checked() and not motion.is_checked()
        assert float(sensitivity.input_value())==1 and int(fov.input_value())==68
        page.keyboard.press('Tab'); assert page.evaluate("document.activeElement.dataset.g54==='resume'")
        page.keyboard.press('Enter'); page.wait_for_function('!grandTest54.current.paused')
        page.evaluate('grandTest54.action("leave")'); assert page.evaluate('grandTest54.current===null')
        print(f'PASS {width}x{height}: accessible controls, keyboard values, reset, resume and exit',flush=True)
    assert not errors,errors
    print('PASS: both keyboard settings cycles; zero page errors',flush=True)
    browser.close()
