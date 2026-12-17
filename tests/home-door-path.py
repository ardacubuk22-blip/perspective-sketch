"""Test the shipped app shell and door routes, not a standalone mock."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = 'http://127.0.0.1:8765/'
SIZES = [(320, 640), (393, 851), (768, 1024), (1366, 900)]

def context(browser, width, height):
    c = browser.new_context(viewport={'width':width, 'height':height},
                            service_workers='block', accept_downloads=True)
    c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
    return c

def check(browser, engine):
    for w,h in SIZES:
        c=context(browser,w,h)
        p=c.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(BASE)
        home=p.locator('#street-home')
        expect(home).to_be_visible()
        expect(home).to_have_attribute('data-current','horizon')
        expect(home.locator('nav a')).to_have_text(['Learn','Studio','Library','City'])
        expect(home.locator('.ps-city-view canvas')).to_have_attribute('data-ready','true')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert p.evaluate("Array.from(document.querySelectorAll('#street-home nav a')).every(a=>a.getBoundingClientRect().height>=44)")
        p.screenshot(path=f'/tmp/ps-home-after-{engine}-{w}.png',full_page=True)
        if w==393:
            home.locator('nav a').first.click()
            expect(p.locator('#sectionName')).to_have_text('Learn')
            expect(p.locator('#panel.home-door')).to_be_visible()
            p.locator('#classic-learning summary').click()
            expect(p.locator('#classic-learning a')).to_have_count(2)
            expect(p.locator('#classic-learning a').first).to_have_attribute('href','../../?legacy-home=1')
            p.screenshot(path=f'/tmp/ps-learn-after-{engine}-{w}.png')
            p.locator('#panel .door-tabs a').nth(1).click()
            expect(p.locator('#sectionName')).to_have_text('Studio')
            expect(p.locator('#shelf a',has_text='Open Sketch')).to_have_attribute('href','../../studio/?from=horizon')
            expect(p.locator('#shelf a',has_text='Open Surface')).to_be_visible()
            p.locator('#panel .door-tabs a').nth(2).click()
            expect(p.locator('#sectionName')).to_have_text('Library')
            with p.expect_download() as dl:
                p.locator('.pack').click()
            assert dl.value.suggested_filename=='Lesson-1-1.pdf'
            p.locator('#panel .door-tabs a').nth(3).click()
            expect(p.locator('#sectionName')).to_have_text('City')
            expect(p.locator('#cityReport canvas')).to_be_visible()
            expect(p.locator('#to-gallery')).to_be_visible()
            p.locator('#panel .close').click()
            p.wait_for_url(BASE)
            expect(p.locator('#street-home')).to_be_visible()
            # Seed actual chapter state only within this isolated test browser.
            p.evaluate("""() => {
              for(const k of ['horizon','road','volume','windows-doors','first-house'])
                localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true}));
              localStorage.setItem('ps.preview.op.depth-steps.draft',JSON.stringify({i:2}));
            }""")
            p.reload()
            expect(p.locator('#street-home')).to_have_attribute('data-chapter','2')
            expect(p.locator('#street-home article a')).to_contain_text('Resume · 2.1')
            expect(p.locator('.ps-city-view canvas')).to_have_attribute('data-ready','true')
            p.screenshot(path=f'/tmp/ps-home-progress-{engine}-{w}.png',full_page=True)
            p.evaluate("""() => {
              for(const k of ['depth-steps','room','street','stairs','bedroom','bookshelf','window-rhythm'])
                localStorage.setItem('ps.preview.op.'+k,JSON.stringify({completed:true}));
            }""")
            p.reload()
            expect(p.locator('#street-home')).to_have_attribute('data-chapter','3')
            expect(p.locator('#street-home article a')).to_contain_text('Start · 3.1')
            expect(p.locator('#street-home article a')).to_have_attribute('href','./preview/horizon/spaces.html?lesson=box')
        assert not errors,errors
        c.close()
        print(engine,w,'PASS',flush=True)
    # Compare the prior renderer using exactly the same app shell and viewport.
    baseline=os.getenv('PS_HOME_BASELINE')
    if baseline and Path(baseline).is_file():
        c=context(browser,393,851)
        c.route(BASE+'visual-v2.js',lambda r:r.fulfill(path=baseline,content_type='application/javascript'))
        p=c.new_page()
        p.goto(BASE)
        expect(p.locator('#street-home')).to_be_visible()
        p.screenshot(path=f'/tmp/ps-home-before-{engine}-393.png',full_page=True)
        c.close()

with sync_playwright() as pw:
    for engine in ('chromium','webkit'):
        b=getattr(pw,engine).launch(args=['--no-sandbox'] if engine=='chromium' else [])
        try: check(b,engine)
        finally: b.close()
