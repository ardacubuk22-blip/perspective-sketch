"""City studio -> existing moderated Artist Network. All network responses mocked."""
import os, shutil
from playwright.sync_api import sync_playwright

URL='http://127.0.0.1:8765/community/?from=surface#share'
CHROME=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
with sync_playwright() as p:
    args={'args':['--no-sandbox']}
    if CHROME: args['executable_path']=CHROME
    browser=p.chromium.launch(**args)
    page=browser.new_page(viewport={'width':393,'height':851},has_touch=True)
    page.set_default_timeout(15000)
    calls=[]; submitted=[]; errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def mock(route):
        req=route.request
        if req.method=='OPTIONS':
            route.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'});return
        data=req.post_data_json or {}
        op=data.get('op','login');calls.append(op)
        if op=='login':
            value={'access_token':'mock-token','user':{'email_confirmed_at':'yes','is_anonymous':False}}
        elif op=='self':
            value={'handle':'test_artist','reviewer':False}
        elif op=='submit':
            submitted.append(data['data']);value=True
        elif op=='mine':
            value=[{'id':'mock','title':submitted[-1]['title'],'jpeg':submitted[-1]['jpeg'],'handle':'test_artist','state':'pending'}] if submitted else []
        else:
            value=[]
        route.fulfill(json=value,headers={'Access-Control-Allow-Origin':'*'})
    page.route('https://*.supabase.co/**',mock)
    page.goto(URL,wait_until='domcontentloaded')
    # Seed actual canonical local profile, no special mock UI or upload.
    original=page.evaluate("""()=>{const c=document.createElement('canvas');c.width=100;c.height=80;const g=c.getContext('2d');const work=(title,color)=>{g.fillStyle='#fff';g.fillRect(0,0,100,80);g.fillStyle=color;g.fillRect(5,5,90,70);return {title,medium:'Ink',year:'2026',image:c.toDataURL('image/jpeg')}};const profile={name:'Private studio',bio:'Keep private',craft:'Perspective',works:[work('First drawing','red'),work('Second drawing','teal')]};localStorage.setItem('ps-city-artist-v1',JSON.stringify(profile));return profile;}""")
    page.get_by_role('heading',name='Share from your studio').wait_for()
    assert not calls
    assert page.get_by_role('link',name='Artist City',exact=False).get_attribute('href')=='../play/surface/?city=1&from=home'
    page.fill('[name=email]','artist@example.invalid')
    page.fill('[name=password]','example-only!')
    page.locator('form input[type=checkbox]').check()
    page.get_by_role('button',name='Sign in').click()
    page.get_by_role('heading',name='My city studio').wait_for()
    assert 'submit' not in calls
    grid=page.locator('#studio-studies')
    grid.get_by_role('button',name='First drawing',exact=True).click()
    page.wait_for_function("document.querySelector('[name=titleText]').value==='First drawing'")
    preview=page.locator('form > img')
    assert preview.is_visible()
    initial=preview.get_attribute('src')
    page.locator('form input[type=checkbox]').check()
    grid.get_by_role('button',name='Second drawing',exact=True).click()
    page.wait_for_function("document.querySelector('[name=titleText]').value==='Second drawing'")
    assert not page.locator('form input[type=checkbox]').is_checked()
    assert preview.get_attribute('src')!=initial and 'submit' not in calls
    page.screenshot(path='/tmp/studio-link-community-preview.png')
    page.locator('form input[type=checkbox]').check()
    page.get_by_role('button',name='Submit for review').click()
    page.get_by_text('Submitted. Your work stays out of the exhibition until approved.',exact=True).wait_for()
    assert calls.count('submit')==1
    assert submitted[0]['title']=='Second drawing' and submitted[0]['consent'] is True
    assert set(submitted[0])=={'title','jpeg','consent'}
    assert page.evaluate("JSON.parse(localStorage.getItem('ps-city-artist-v1'))")==original
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.get_by_role('button',name='View my approved exhibition').click()
    page.get_by_role('heading',name='Exhibition by @test_artist').wait_for()
    page.get_by_text('No approved works here yet.',exact=True).wait_for()
    assert calls.count('artist')==1 and calls.count('submit')==1
    page.evaluate("sessionStorage.setItem('ps.horizon.kids','1')")
    page.goto(URL,wait_until='domcontentloaded')
    page.get_by_text('This area is for adult artists. Return to your lessons.',exact=True).wait_for()
    page.reload(wait_until='domcontentloaded')
    page.get_by_text('This area is for adult artists. Return to your lessons.',exact=True).wait_for()
    assert not page.locator('form').count() and calls.count('submit')==1
    assert not errors,errors
    browser.close()
    print('City studio -> moderated community: adult sign-in, explicit consent, original preserved, child block passed')
