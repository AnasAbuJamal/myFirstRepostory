"""Verify a separate QA enrollment with no reading assignments."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from study_browser import open_study, origin
import os

with sync_playwright() as pw:
    browser,page=open_study(pw)
    page.goto(origin+'/study',wait_until='networkidle')
    page.get_by_label('Activation code').fill(Path(os.environ['LV_BOOK_OTHER']).read_text().strip())
    page.get_by_role('button',name='Open my lessons').click()
    page.get_by_role('link',name='Reading library').click()
    expect(page.get_by_text('Your assigned books will appear here.')).to_be_visible()
    statuses=page.evaluate("""async assignment=>{
      const token=sessionStorage.getItem('lv.study.session');
      async function query(body,auth=true) {
        const r=await fetch('/api/student/library',{method:body?'POST':'GET',
          headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},
          body:body?JSON.stringify(body):undefined});
        return r.status;
      }
      return Promise.all([query(null,false),query({type:'claim',assignment}),
         query({type:'save',assignment,page:0,revision:0,marks:[],edition:'0'.repeat(64)})]);
    }""",os.environ['LV_BOOK_OTHER_ASSIGNMENT'])
    assert statuses==[401,403,403],statuses
    print('PASS unauthorized catalog, reward and note writes denied')
    page.get_by_role('button',name='Sign out').click()
    expect(page.get_by_label('Activation code')).to_be_visible()
    browser.close()
