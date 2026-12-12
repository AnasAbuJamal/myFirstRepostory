"""Staging only. Run submit with a fresh enrollment and result with a second code after grading."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
from study_browser import open_study, origin, evidence

mode=os.environ['LV_WORK_TEST']
assert mode in ('submit','result','outside')
answer='Sami kept the oil constant to test the effect of sealing the gap. The flame lasted two hours longer when he stopped the draft.'

def api(body=None,auth=True):
    return page.evaluate("""async ([body,auth])=>{
      const response=await fetch('/api/student/assignments',{
        method:body?'POST':'GET',headers:{'Content-Type':'application/json',
          ...(auth?{Authorization:'Bearer '+sessionStorage.getItem('lv.study.session')}:{})},
        body:body?JSON.stringify(body):undefined});
      return [response.status,await response.json()];
    }""",[body,auth])

def click(name):
    page.get_by_role('button',name=name,exact=True).click()

def expand():
    page.get_by_text('Explain the lantern experiment',exact=True).click()
    expect(page.get_by_text('Due 2027-02-14')).to_be_visible()

with sync_playwright() as pw:
    browser,page=open_study(pw)
    page.goto(origin+'/study',wait_until='networkidle')
    page.get_by_label('Activation code').fill(Path(os.environ['LV_QA_CODE_FILE']).read_text().strip())
    click('Open my lessons')
    expect(page.get_by_text('Assigned work',exact=True)).to_be_visible(timeout=45000)
    assert api(auth=False)[0]==401
    status,data=api()
    assert status==200
    if mode=='outside':
        assert all(r['packId']!=os.environ['LV_OTHER_PACK'] for r in data['work'])
        assert api(dict(packId=os.environ['LV_OTHER_PACK'],task='written-work',revision=0,
                        action='submit',edition='0'*64,body='test'))[0]==403
        print('PASS unrelated assignment hidden and cross-class submission denied')
    else:
        expand()
        row=next(r for r in data['work'] if r['task']=='written-work')
        params=dict(packId=row['packId'],task=row['task'],revision=0,edition=row['edition'],action='submit',body='other')
        if mode=='submit':
            assert row['score'] is None and row['submitted'] is None
            assert api(dict(params,score=10))[0]==400
            assert api(dict(params,body='  '))[0]==400
            assert api(dict(params,edition='0'*64))[0]==409
            editor=page.get_by_role('textbox',name='Your response')
            assert row['revision']==0, 'Use a fresh writing enrollment'
            editor.fill(answer)
            click('Save draft')
            expect(page.get_by_text('Draft saved.')).to_be_visible()
            assert api(params)[0]==409
            page.reload(wait_until='networkidle')
            expand()
            assert editor.input_value().strip()==answer
            print('PASS server draft resumed, stale or invalid writes denied')
            page.screenshot(path=evidence/'work-draft.png',full_page=True)
            click('Submit work')
            click('Keep editing')
            assert editor.input_value().strip()==answer
            click('Submit work')
            click('Confirm submission')
            expect(page.get_by_text('Submitted to your instructor.')).to_be_visible()
            assert api(dict(params,revision=1))[0]==409
            assert api()[1]['work'][0]['body'].strip()==answer
            page.screenshot(path=evidence/'work-submitted.png',full_page=True)
            print('PASS submission saved and duplicate refused')
        else:
            page.set_viewport_size({'width':390,'height':844})
            expect(page.get_by_text('Grade · 9 / 10',exact=True)).to_be_visible()
            expect(page.get_by_text('Clear explanation. Include the original burn time.',exact=True)).to_be_visible()
            expect(page.get_by_text(answer,exact=True)).to_be_visible()
            assert api(params)[0]==409
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
            page.screenshot(path=evidence/'work-result.png',full_page=True)
            print('PASS mobile grade and instructor feedback after fresh login')
    click('Sign out')
    expect(page.get_by_label('Activation code')).to_be_visible()
    browser.close()
