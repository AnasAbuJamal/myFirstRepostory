"""Exercise the private, graded N204 QA fixture on a protected deployment."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from study_browser import open_study, origin, evidence

with sync_playwright() as pw:
    browser, page = open_study(pw)
    page.goto(origin+'/study', wait_until='networkidle')
    def api(path, body=None, use_session=True):
        return page.evaluate("""async ([path, body, useSession])=>{
          const token = sessionStorage.getItem('lv.study.session');
          const r=await fetch('/api/student/'+path,{
            method:body?'POST':'GET',cache:'no-store',
            headers:{...(body?{'Content-Type':'application/json'}:{}),
                     ...(useSession && token ? {Authorization:'Bearer '+token}:{})},
            body:body?JSON.stringify(body):undefined
          });
          return [r.status,await r.json()]
        }""",[path,body,use_session])
    assert api('courses',use_session=False)[0]==401
    page.get_by_label('Activation code').fill(Path(os.environ['LV_QA_MATH_FILE']).read_text().strip())
    page.get_by_role('button',name='Open my lessons').click()
    expect(page.get_by_role('heading',name='Equivalent fractions')).to_be_visible()
    expect(page.get_by_text('Room N204',exact=True)).to_be_visible()
    expect(page.get_by_text('Reading for evidence',exact=True)).to_have_count(0)
    page.get_by_text('Draw two fractions',exact=True).click()
    expect(page.get_by_text('Due 2027-01-22')).to_be_visible()
    expect(page.get_by_text('Sketch a half',exact=False)).to_be_visible()
    page.get_by_text('Bring graph paper',exact=True).click()
    expect(page.get_by_text('We will compare fractions in pairs.')).to_be_visible()
    page.screenshot(path=evidence/'math.png',full_page=True)
    print('PASS subject, assignment, deadline and announcement')
    for suffix in ('','?format=unreal'):
        status, data = api('courses'+suffix)
        assert status==200 and len(data['courses'])==1 and data['pathways']==[]
        chapter = data['courses'][0]['curriculum']['modules'][0]
        assert chapter['lesson']['room']=='N204'
        assert all(s not in json.dumps(data) for s in ('N203','Close reading','QA_ONLY_PRIVATE_SOLUTION','correctIndex'))
        if suffix:
            assert 'exam' not in chapter
        else:
            question = chapter['exam']['questions'][0]
            assert set(question)=={'prompt','choices'}
    print('PASS both feeds isolate enrollment and withhold graded solutions')
    status, _ = api('courses/complete',{'packId':os.environ['LV_QA_OTHER_PACK'],'moduleId':'chapter-1'})
    assert status==403
    assert api('courses')[1]['balance']==data['balance']
    print('PASS unauthorized completion refused and balance unchanged')
    page.get_by_role('button',name='Sign out').click()
    expect(page.get_by_label('Activation code')).to_be_visible()
    browser.close()
