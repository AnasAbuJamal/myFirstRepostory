"""Run only on QA with one assigned reading-book.json and two fresh codes for the same reader."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from study_browser import open_study, origin, evidence

def activate(pw,filename):
    global browser,p
    browser,p=open_study(pw)
    p.goto(origin+'/study',wait_until='networkidle')
    p.get_by_label('Activation code').fill(Path(os.environ[filename]).read_text().strip())
    click('Open my lessons')
    p.get_by_role('link',name='Reading library').click()
    expect(p.get_by_text('The Lantern Ledger',exact=True)).to_be_visible(timeout=50000)

def click(name):
    p.get_by_role('button',name=name,exact=True).click()

def layout():
    assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth')

def api(data=None):
    return p.evaluate("""async data=>{
      const response=await fetch('/api/student/library',{method:data?'POST':'GET',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionStorage.getItem('lv.study.session')},
        body:data?JSON.stringify(data):undefined});
      return [response.status,await response.json()];
    }""",data)

with sync_playwright() as pw:
    activate(pw,'LV_BOOK_FIRST')
    status,data=api()
    assert status==200 and len(data['books'])==1
    book=data['books'][0]
    assert all(set(q)=={'prompt','choices'} for q in book['questions'])
    assert book['room']=='N203' and book['score'] is None
    print('PASS assigned book and private keys')
    search=p.get_by_label('Search assigned books')
    search.fill('unrelated')
    expect(p.get_by_text('No matching books.')).to_be_visible()
    search.fill('english')
    expect(p.get_by_text('The Lantern Ledger')).to_be_visible()
    p.screenshot(path=evidence/'shelf.png',full_page=True)
    click('Start reading')
    click('Next')
    expect(p.get_by_text('Page 2 of 3')).to_be_visible()
    click('Bookmark page')
    expect(p.get_by_role('button',name='Remove bookmark')).to_be_visible()
    p.get_by_label('Private note',exact=False).fill('The draft explains the short burn time.')
    click('Save note')
    expect(p.get_by_role('button',name='Save note')).to_be_disabled()
    p.get_by_text('The window above',exact=False).first.evaluate("""root=>{
      const node=root.firstChild, start=node.textContent.indexOf('ribbon');
      const range=document.createRange();range.setStart(node,start);range.setEnd(node,start+6);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    }""")
    click('Highlight selection')
    expect(p.locator('mark')).to_have_text('ribbon')
    click('Use highlight')
    p.get_by_label('Meaning',exact=True).fill('A narrow strip of material')
    p.get_by_label('Example',exact=True).fill('A ribbon of cold air slipped through the gap.')
    click('Save card')
    expect(p.get_by_text('Saved to Word cards.')).to_be_attached()
    p.mouse.move(0,0)
    layout()
    p.screenshot(path=evidence/'reading.png',full_page=True)
    save={'type':'save','assignment':book['id'],'edition':book['edition'],'revision':0,'page':0,'marks':[]}
    assert api(save)[0]==409 and api(dict(save,page=100))[0]==400
    assert api({'type':'claim','assignment':book['id']})[0]==403
    print('PASS saved notes, highlight, bookmark, vocabulary and stale-write protection')
    click('Sign out')
    expect(p.get_by_label('Activation code')).to_be_visible()
    browser.close()
    activate(pw,'LV_BOOK_NEXT')
    p.set_viewport_size({'width':390,'height':844})
    click('Continue reading')
    expect(p.get_by_text('Page 2 of 3')).to_be_visible()
    expect(p.get_by_label('Private note',exact=False)).to_have_value('The draft explains the short burn time.')
    expect(p.locator('mark')).to_have_text('ribbon')
    expect(p.get_by_role('button',name='Remove bookmark')).to_be_visible()
    layout()
    p.screenshot(path=evidence/'reading-mobile.png',full_page=True)
    print('PASS new browser login resumed exact page and annotations')
    click('Word cards')
    click('Reveal meaning')
    expect(p.get_by_text('A narrow strip of material')).to_be_visible()
    click('I remembered')
    expect(p.get_by_text('Review scheduled.')).to_be_attached()
    click('Bookshelf')
    click('Continue reading')
    click('Next')
    p.get_by_label('The tissue bent toward the lantern.').check()
    p.get_by_label('To test the effect of sealing the window.').check()
    click('Submit assessment')
    expect(p.get_by_text('Reading score · 100 / 100')).to_be_visible()
    layout()
    p.reload(wait_until='networkidle')
    p.get_by_label('Reading status').select_option(label='Completed')
    expect(p.get_by_text('Completed · 100 / 100')).to_be_visible()
    click('Review book')
    expect(p.get_by_text('Reading score · 100 / 100')).to_be_visible()
    assert p.get_by_role('button',name='Submit assessment').count()==0
    p.screenshot(path=evidence/'reading-score.png',full_page=True)
    print('PASS vocabulary review, server grading, persistence and completed filter')
    click('Sign out')
    expect(p.get_by_label('Activation code')).to_be_visible()
    browser.close()
