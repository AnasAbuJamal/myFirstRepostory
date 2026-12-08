"""Playwright regression for an isolated Teacher Studio deployment. Use disposable accounts."""
import os, re, secrets, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

origin=os.environ['LV_QA_ORIGIN'].rstrip('/')
entry=Path(os.environ['LV_QA_ENTRY_FILE']).read_text().strip()
if urlsplit(origin).netloc != urlsplit(entry).netloc:
    raise ValueError('Expected the deployment host in the share URL')
email=os.environ['LV_QA_EMAIL']
if not email.endswith('@example.invalid'): raise ValueError('Use disposable QA email')
marker=Path(os.environ['LV_QA_ADMIN_READY'])
if marker.exists(): raise ValueError('Choose a fresh marker path')
pw1,pw2=(secrets.token_urlsafe(30) for _ in range(2))

with sync_playwright() as pw:
    options={}
    if os.getenv('LV_BROWSER_PROXY'): options['proxy']={'server':os.environ['LV_BROWSER_PROXY']}
    b=pw.chromium.launch(executable_path=os.getenv('LV_CHROMIUM'), **options)
    def new():
        c=b.new_context(ignore_https_errors=bool(os.getenv('LV_INSPECTING_PROXY')))
        c.set_default_timeout(45000)
        c.route(re.compile(r'^https://fonts[.]'),lambda r:r.abort())
        page=c.new_page()
        page.goto(entry,wait_until='domcontentloaded')
        return c,page
    def login(page,mail,password,signup):
        page.goto(origin+'/login',wait_until='networkidle')
        if signup:
            page.get_by_role('button',name='New teacher? Create an account').click()
            page.get_by_label('Full name').fill('LumenVale isolated session test')
        page.get_by_label('Email',exact=True).fill(mail)
        page.get_by_label('Password',exact=True).fill(password)
        with page.expect_response(lambda r:'/api/auth/sign-' in r.url) as response:
            page.get_by_role('button',name='Create account' if signup else 'Sign in',exact=True).click()
        assert response.value.ok, response.value.status
    adminctx,admin=new()
    login(admin,email,pw1,True)
    expect(admin.get_by_role('heading',name='Teacher access is pending.')).to_be_visible()
    print('PASS registration and pending approval',flush=True)
    second=adminctx.new_page()
    second.goto(origin+'/dashboard')
    expect(second).to_have_url(re.compile('/pending$'))
    admin.route('**/api/auth/sign-out',lambda r:r.fulfill(status=503,json={}),times=1)
    admin.get_by_role('button',name='Sign out').click()
    expect(admin.get_by_role('alert').filter(has_text='Could not confirm')).to_be_visible()
    admin.get_by_role('button',name='Sign out').click()
    for tab in [admin,second]:
        expect(tab).to_have_url(re.compile('/login$'),timeout=45000)
        tab.goto(origin+'/dashboard',wait_until='domcontentloaded')
        expect(tab).to_have_url(re.compile('/login$'))
    assert admin.evaluate("fetch('/api/auth/get-session',{cache:'no-store'}).then(r=>r.json())") is None
    print('PASS logout retry, two-tab logout and denied dashboard',flush=True)
    print('WAIT fixture admin membership',flush=True)
    for _ in range(240):
        if marker.exists(): break
        time.sleep(1)
    else: raise TimeoutError('Fixture seed')
    login(admin,email,pw1,False)
    admin.get_by_role('link',name='Approve instructors').click()
    ctx,teacher=new()
    target='educator-'+email
    login(teacher,target,pw2,True)
    info=teacher.locator('small').filter(has_text='Account ID:')
    uid=re.search(r'[0-9a-f-]{36}',info.inner_text()).group()
    teacher.goto(origin+'/dashboard/instructors')
    expect(teacher).to_have_url(re.compile('/pending$'))
    def approve(address):
        admin.get_by_label('Account ID',exact=True).fill(uid)
        admin.get_by_label('Instructor email').fill(address)
        admin.get_by_role('checkbox').check()
        admin.get_by_role('button',name='Grant teacher access').click()
    approve(email)
    expect(admin.get_by_role('alert').filter(has_text='No role changed')).to_be_visible()
    print('PASS mismatched email refused',flush=True)
    approve(target)
    expect(admin.get_by_role('status').filter(has_text='Instructor approved')).to_be_visible()
    teacher.get_by_role('link',name='Check approval').click()
    expect(teacher).to_have_url(re.compile('/dashboard$'),timeout=45000)
    teacher.goto(origin+'/dashboard/instructors')
    expect(teacher).to_have_url(re.compile('/dashboard$'))
    print('PASS instructor approval and restricted admin page',flush=True)
    approve(target)
    expect(admin.get_by_role('alert').filter(has_text='No role changed')).to_be_visible()
    print('PASS duplicate approval',flush=True)
    teacher.get_by_role('button',name='Sign out').click()
    expect(teacher).to_have_url(re.compile('/login$'),timeout=45000)
    b.close()
