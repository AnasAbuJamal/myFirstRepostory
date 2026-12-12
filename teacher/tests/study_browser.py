"""Launch a clean browser on the approved staging origin."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect

entry = Path(os.environ['LV_QA_ENTRY_FILE']).read_text().strip()
origin = 'https://' + urlsplit(entry).netloc
assert origin == os.environ['LV_QA_ORIGIN'] and urlsplit(entry).scheme == 'https'
evidence = Path(os.environ['LV_QA_OUTPUT'])
evidence.mkdir(exist_ok=True)
expect.set_options(timeout=30000)

def open_study(pw):
    options = {}
    if os.getenv('LV_BROWSER_PROXY'):
        options['proxy'] = {'server':os.environ['LV_BROWSER_PROXY']}
    browser = pw.chromium.launch(executable_path=os.getenv('LV_CHROMIUM'), **options)
    ctx = browser.new_context(service_workers="block",ignore_https_errors=bool(os.getenv('LV_INSPECTING_PROXY')),
                              viewport={'width':1366,'height':950})
    # Keep the protected QA run on its exact deployment, including redirects.
    ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
    page = ctx.new_page()
    page.set_default_timeout(60000)
    page.goto(entry,wait_until='domcontentloaded')
    assert 'https://' + urlsplit(page.url).netloc == origin and urlsplit(page.url).scheme=='https'
    return browser, page
