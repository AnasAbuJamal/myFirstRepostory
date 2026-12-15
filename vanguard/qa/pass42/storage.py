from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
html = src.read_text()
url = 'https://vanguard.test/'
with sync_playwright() as w:
    opts = {'headless': True, 'args': ['--no-sandbox', '--disable-webgl']}
    if os.environ.get('CHROMIUM_PATH'):
        opts['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = w.chromium.launch(**opts)
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    ctx.route(url, lambda route: route.fulfill(status=200, content_type='text/html', body=html))
    page = ctx.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def open_settings():
        page.wait_for_function('typeof practiceStart39 === "function"')
        page.evaluate("practiceStart39('standard')")
        page.wait_for_function('!!grandTest54.current')
        page.locator('#g54card [data-g54=resume]').click()
        page.evaluate('grandTest54.action("settings")')
        page.locator('#g54motion09').wait_for()
    page.goto(url, wait_until='load', timeout=30000)
    open_settings()
    page.locator('#g54motion09').check()
    page.locator('#g54invert09').check()
    page.locator('#g54fov09').focus()
    page.keyboard.press('End')
    assert 'saved on this browser' in page.locator('#g54storage32').inner_text()
    expected = page.evaluate("JSON.parse(localStorage.getItem('lumenvale.camera.v1'))")
    assert expected['fov'] == 95 and expected['reducedMotion'] and expected['invertY'], expected
    page.reload(wait_until='load', timeout=30000)
    open_settings()
    assert page.locator('#g54motion09').is_checked()
    assert page.locator('#g54invert09').is_checked()
    assert page.locator('#g54fov09').input_value() == '95'
    page.screenshot(path=str(out / 'preferences-restored.png'))
    page.locator('#g54reset09').click()
    page.reload(wait_until='load', timeout=30000)
    open_settings()
    assert not page.locator('#g54motion09').is_checked()
    assert not page.locator('#g54invert09').is_checked()
    assert page.locator('#g54fov09').input_value() == '68'
    page.screenshot(path=str(out / 'defaults-restored.png'))
    assert not errors, errors
    print('PASS: real origin-scoped localStorage, settings restored after reload, default reset persisted after reload; zero page errors', flush=True)
    browser.close()
