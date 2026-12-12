"""Run against an isolated QA portal with a new student, one N203 lesson and a pathway."""
import os
from pathlib import Path
from study_browser import open_study, origin, evidence
from playwright.sync_api import expect, sync_playwright

activation = Path(os.environ['LV_QA_CODE_FILE']).read_text().strip()

with sync_playwright() as pw:
    browser, page = open_study(pw)
    page.goto(origin+'/',wait_until='networkidle')
    page.get_by_role('link',name='Student access').click()
    page.get_by_label('Activation code').fill(activation)
    submit = page.get_by_role('button',name='Open my lessons')
    expect(submit).to_be_enabled()
    submit.click()
    expect(page.get_by_role('heading',name='Finding the main idea')).to_be_visible()
    expect(page.get_by_text('Close reading',exact=True)).to_be_visible()
    expect(page.get_by_text('Room N203',exact=True)).to_be_visible()
    print('PASS student activation, course, chapter, room and pathway')
    def feed():
        return page.evaluate("""async () => {
          const token=sessionStorage.getItem('lv.study.session');
          const response=await fetch('/api/student/courses?format=unreal',
            {headers:{Authorization:'Bearer '+token}});
          if(!response.ok) throw Error('Course feed failed');
          return response.json()
        }""")
    def check_layout():
        assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    def practice():
        page.get_by_role('button',name='Reveal answer').click()
        expect(page.get_by_text('A position that the author wants the reader to accept.')).to_be_visible()
        page.get_by_text('The library has windows',exact=True).click()
        expect(page.get_by_text('Try again.',exact=False)).to_be_visible()
        page.get_by_text('42 students arrived early',exact=True).click()
        expect(page.get_by_text('Correct.',exact=False)).to_be_visible()
    before = feed()
    assert len(before['courses']) == 1 and len(before['pathways']) == 1
    assert before['pathways'][0]['title']=='Close reading'
    chapter=before['courses'][0]['curriculum']['modules'][0]
    assert chapter['lesson']['room']=='N203' and 'exam' not in chapter
    first=chapter['id'] not in before['courses'][0]['completed']
    expect(page.get_by_role('button',name='Complete lesson' if first else 'Finish review')).to_be_disabled()
    practice()
    check_layout()
    page.screenshot(path=evidence/'desktop.png',full_page=True)
    if first:
        page.get_by_role('button',name='Complete lesson').click()
        expect(page.get_by_text('Lesson complete · +5 coins',exact=True)).to_be_visible()
        print('PASS first completion +5')
    page.reload(wait_until='domcontentloaded')
    expect(page.get_by_text('1 of 1 complete')).to_be_visible()
    page.set_viewport_size({'width':390,'height':844})
    page.get_by_role('button',name='Type the term').click()
    answer = page.get_by_label('Your answer')
    answer.fill('evidence')
    page.get_by_role('button',name='Check answer').click()
    expect(page.get_by_text('Try the exact term',exact=False)).to_be_visible()
    answer.fill('  CLAIM ')
    page.get_by_role('button',name='Check answer').click()
    expect(page.get_by_text('That matches the term',exact=False)).to_be_visible()
    page.get_by_text('42 students arrived early',exact=True).click()
    print('PASS typed recall, retry and immediate feedback')
    page.get_by_role('button',name='Finish review').click()
    expect(page.get_by_text('Review complete · No additional coins')).to_be_visible()
    after=feed()
    assert after['balance']==before['balance']+(5 if first else 0)
    assert after['xp']==before['xp']+(20 if first else 0)
    assert after['courses'][0]['completed']==[chapter['id']]
    check_layout()
    page.screenshot(path=evidence/'mobile.png',full_page=True)
    print('PASS reload, replay, synchronized Unreal feed and narrow screen')
    page.get_by_role('button',name='1. Reading for evidence',exact=False).click()
    expect(page.get_by_role('button',name='Finish review')).to_be_disabled()
    expect(page.get_by_role('button',name='Reveal answer')).to_be_visible()
    page.get_by_role('button',name='Sign out').click()
    expect(page.get_by_label('Activation code')).to_be_visible()
    page.get_by_label('Activation code').fill(activation)
    submit.click()
    expect(page.locator('main').get_by_role('alert')).to_contain_text('already used')
    print('PASS sign-out and activation code reuse denied')
    browser.close()
