from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as w:
    options = {'headless': True, 'args': ['--no-sandbox', '--disable-webgl']}
    if os.environ.get('CHROMIUM_PATH'):
        options['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = w.chromium.launch(**options)
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(src.read_text(), wait_until='load', timeout=30000)
    page.wait_for_function('typeof practiceStart39 === "function"')
    assert page.locator('#campaignStorage32').is_visible()
    page.screenshot(path=str(out / 'campaign.png'))
    for width, height in [(1280, 800), (800, 600), (390, 844)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.evaluate("practiceStart39('standard')")
        page.wait_for_function('!!grandTest54.current')
        assert page.evaluate("document.activeElement.tagName === 'H2'")
        page.locator('#g54card [data-g54=resume]').click()
        page.wait_for_function('!grandTest54.current.paused')
        page.evaluate('grandTest54.action("settings")')
        assert page.locator('#g54storage32').is_visible()
        assert page.evaluate("document.activeElement.textContent === 'Camera & accessibility'")
        page.locator('#g54motion09').check()
        page.locator('#g54reset09').click()
        assert page.evaluate("document.activeElement.id === 'g54reset09'")
        page.screenshot(path=str(out / f'settings-{width}.png'))
        page.evaluate('grandTest54.action("leave")')
        assert page.evaluate('grandTest54.current === null')
        assert page.evaluate("document.getElementById('g54overlay').hidden")
        assert page.locator('#campaignStorage32').is_visible()
        print(f'PASS: {width}x{height} open, settings, reset, exit', flush=True)
    assert not errors, errors
    print('PASS: three viewport smoke cycles; zero page errors', flush=True)
    browser.close()
