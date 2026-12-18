"""Verify the actual Learn door, course gates, screen/paper links and legacy entry."""
from playwright.sync_api import sync_playwright, expect

ROOT='http://127.0.0.1:8765/'
LEARN=ROOT+'preview/horizon/?from=home#learn'

def verify(browser,engine,w):
    c=browser.new_context(viewport={'width':w,'height':900},service_workers='block',accept_downloads=True)
    c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(ROOT) else r.abort())
    p=c.new_page();errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(ROOT)
    p.goto(ROOT+'preview/horizon/?from=home#learn')
    expect(p.locator('#sectionName')).to_have_text('Learn')
    expect(p.locator('.learn-continue')).to_have_attribute('data-current','horizon')
    expect(p.locator('.learn-unit')).to_have_count(3)
    expect(p.locator('.learn-unit[data-unit="1"]')).to_have_attribute('open','')
    expect(p.locator('.learn-unit[data-unit="1"] a.learn-row-paper')).to_have_count(5)
    assert not p.locator('.learn-unit[data-unit="2"] a[data-study],.learn-unit[data-unit="3"] a[data-study]').count()
    with p.expect_download() as dl:
        p.locator('.learn-continue .learn-paper').click()
    assert dl.value.suggested_filename=='Lesson-1-1.pdf'
    # Direct screen route loads the real lesson; the original course retains its own address.
    p.locator('.learn-continue .learn-screen').click()
    p.wait_for_url(ROOT+'preview/horizon/')
    expect(p.locator('#watch')).to_be_visible()
    p.goto(LEARN)
    expect(p.locator('#classic-learning a').first).to_have_attribute('href','../../?legacy-home=1')
    p.locator('#classic-learning a').first.click()
    p.wait_for_url(ROOT+'?legacy-home=1')
    expect(p.locator('#street-home')).to_have_count(0)
    # Fresh users still see the original age/path onboarding. Returning adult
    # learners retain the original guided course without altering their live data.
    expect(p.locator('body')).to_have_attribute('data-screen','onboard')
    expect(p.locator('.setup-flow')).to_be_visible()
    p.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'adult',gemsInit:true,done:{}}))")
    p.reload()
    expect(p.locator('.v2-home')).to_be_visible()
    p.goto(LEARN)
    p.screenshot(path=f'/tmp/learn-organized-{engine}-{w}.png',full_page=True)
    # Complete chapter 1 only in an isolated test context, keeping actual storage keys.
    p.evaluate("""() => {
      for(const k of ['horizon','road','volume','windows-doors','first-house'])
        localStorage.setItem('ps.preview.op.'+k,JSON.stringify({done:true}));
      localStorage.setItem('ps.preview.op.depth-steps.draft',JSON.stringify({i:2}));
    }""")
    p.reload()
    expect(p.locator('.learn-continue')).to_have_attribute('data-current','depth-steps')
    expect(p.locator('.learn-continue .learn-screen')).to_contain_text('Resume')
    expect(p.locator('.learn-unit[data-unit="2"] a[data-study]')).to_have_count(7)
    expect(p.locator('.learn-unit[data-unit="2"] a.learn-row-paper')).to_have_count(7)
    assert not p.locator('.learn-unit[data-unit="3"] a[data-study]').count()
    p.screenshot(path=f'/tmp/learn-chapter2-{engine}-{w}.png',full_page=True)
    p.evaluate("""() => {
      for(const k of ['depth-steps','room','street','stairs','bedroom','bookshelf','window-rhythm'])
        localStorage.setItem('ps.preview.op.'+k,JSON.stringify({completed:true}));
    }""")
    p.reload()
    expect(p.locator('.learn-continue')).to_have_attribute('data-current','box')
    expect(p.locator('.learn-unit[data-unit="3"] a[data-study]')).to_have_count(4)
    expect(p.locator('.learn-unit[data-unit="3"] [data-study="house"]')).to_have_attribute('aria-disabled','true')
    p.evaluate("""() => {localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'adult',pro:true,gemsInit:true}))}""")
    p.reload()
    expect(p.locator('.learn-unit[data-unit="3"] a[data-study]')).to_have_count(6)
    p.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
    p.reload()
    expect(p.locator('.learn-continue')).to_have_attribute('data-current','horizon')
    expect(p.locator('#classic-learning')).to_have_count(0)
    assert not errors,errors
    c.close()
    print(engine,w,'Learn route PASS',flush=True)

with sync_playwright() as p:
    for engine in ['chromium','webkit']:
        b=getattr(p,engine).launch(args=['--no-sandbox'] if engine=='chromium' else [])
        try:
            for w in (393,768): verify(b,engine,w)
        finally:b.close()
