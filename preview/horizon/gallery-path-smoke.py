"""Exercise gallery entry and exit with a local HTTP server on port 8765."""
import os
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8765/preview/horizon/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN') or None)
    for width,kid in [(320,True),(360,False),(1280,False)]:
        p=browser.new_page(viewport={'width':width,'height':790})
        p.set_default_timeout(3000)
        p.goto(base)
        if kid:p.select_option('#mode',label='Kids')
        def gallery(source=''):
            p.goto(base+'?returnTo='+source+'#gallery')
            p.wait_for_selector('#art-wall')
        def seed(key,record):
            p.evaluate('([k,r])=>localStorage.setItem(k,JSON.stringify(r))',['ps.preview.'+('kd.' if kid else 'op.')+key,record])
        follow=p.locator('.gallery-next')
        gallery()
        assert '1.1 The Horizon' in follow.inner_text()
        follow.click()
        p.wait_for_selector('#watch')
        seed('horizon',{'done':True})
        gallery()
        assert '1.2 The Road' in follow.inner_text()
        for i,key in enumerate(['road','volume']):
            seed(key,{'done':True,'n':7,'art':[[[20,25],[170,210+i*40]]]})
        gallery('volume')
        assert 'The First Volume' in p.locator('.art-frame p').inner_text()
        assert '1.4 Windows & Doors' in follow.inner_text()
        p.locator('.art-controls button').first.click()
        assert p.locator('#art-wall a[href*="free=1"]').get_attribute('href').endswith('#road')
        assert p.locator('#panel').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        follow.click()
        p.wait_for_url('**/chapter.html#windows-doors')
        seed('first-house',{'n':2})
        p.evaluate('k=>localStorage.setItem(k,"first-house")','ps.preview.'+('kd.' if kid else 'op.')+'last')
        gallery()
        assert 'Resume · 1.5' in follow.inner_text()
        seed('windows-doors',{'done':True,'n':9})
        seed('first-house',{'done':True,'n':7})
        gallery('road')
        assert not follow.count()
        assert 'The Road' in p.locator('.art-frame p').inner_text()
        p.close()
        print(width,'PASS')
