"""Real City fallback: reuse canonical studio, retain drafts/works, avoid duplicates."""
import os, shutil
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:8765/play/surface/?city=1&people=off&enter=off&hud=full'
CHROME = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
SEED = """() => {
 const c=document.createElement('canvas'); c.width=80;c.height=60;const g=c.getContext('2d');
 const picture=(color,mime)=>{g.fillStyle='#fff';g.fillRect(0,0,80,60);g.fillStyle=color;g.fillRect(10,10,60,40);return c.toDataURL(mime)};
 const profile={name:'Existing Artist',craft:'Ink and perspective',bio:'Preserve my artist profile',works:[{title:'Original portfolio work',medium:'Ink',year:'2025',image:picture('red','image/jpeg')}]};
 const book=[{id:'older',date:1700000000000,image:picture('blue','image/png')},{id:'commission',title:'The Avenue Café',date:1700000000001,image:picture('green','image/png')}];
 localStorage.setItem('ps-city-artist-v1',JSON.stringify(profile));localStorage.setItem('ps-city-sketchbook-v1',JSON.stringify(book));return {profile,book};
}"""

def run(browser,w,h):
    ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<600)
    pg=ctx.new_page(); pg.set_default_timeout(60000)
    pg.route('https://**/*',lambda route: route.abort())
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto(URL,wait_until='domcontentloaded')
    passport=pg.get_by_role('button',name='Artist Passport, 0 XP');passport.wait_for()
    seed=pg.evaluate(SEED)
    read=lambda key:pg.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key)
    original={'a':2,'b':3,'c':0,'s':1,'h':2,'t':0,'k':3}
    pg.evaluate("(p)=>{localStorage.setItem('ps-city-me-v1',JSON.stringify(p));localStorage.setItem('ps-city-living-v1',JSON.stringify({done:['avenue'],active:null}));}",original)
    passport.click()
    pg.get_by_text('Gentle Brush',exact=True).wait_for()
    pg.get_by_text('1 commission · 45 credits',exact=True).wait_for()
    pg.get_by_text('1 private studio work',exact=True).wait_for()
    pg.get_by_role('button',name='Customize artist').click()
    pg.get_by_role('button',name='Coat color: Indigo').click()
    pg.get_by_label('Hairstyle',exact=True).select_option('4')
    pg.get_by_role('button',name='Cancel',exact=True).click()
    assert read('ps-city-me-v1')==original
    pg.get_by_role('button',name='Customize artist').click()
    pg.get_by_role('button',name='Coat color: Indigo').click()
    pg.get_by_label('Hairstyle',exact=True).select_option('4')
    pg.get_by_label('Hat',exact=True).select_option('1')
    pg.screenshot(path=f'/tmp/studio-link-{w}-wardrobe.png')
    pg.get_by_role('button',name='Save appearance').click()
    changed={**original,'c':7,'h':4,'t':1}
    assert read('ps-city-me-v1')==changed
    assert read('ps-city-artist-v1')==seed['profile']
    assert read('ps-city-sketchbook-v1')==seed['book']
    pg.get_by_role('dialog',name='Artist Passport').get_by_role('button',name='Close',exact=True).click()
    def open_book():
        passport.click();pg.get_by_role('button',name='Sketchbook',exact=True).click()
    def close_studio():
        pg.locator('.cs-win button.cs-x').click()
    def add(index):
        open_book()
        pg.get_by_role('button',name='Add to studio').nth(index).click()
        pg.get_by_role('dialog',name='Edit my studio').wait_for()
    passport.click(); pg.get_by_role('button',name='My studio',exact=True).click()
    d=pg.get_by_role('dialog',name='Existing Artist');d.wait_for()
    assert d.get_by_text('Original portfolio work',exact=True).is_visible()
    assert d.get_by_role('button',name='Log in or create account').count()==0
    assert d.get_by_role('button',name='Build my studio').is_visible()
    close_studio()
    add(1);d=pg.get_by_role('dialog',name='Edit my studio')
    d.get_by_text('Sketch ready.',exact=False).wait_for()
    assert d.get_by_label('Title',exact=True).nth(1).input_value()=='The Avenue Café'
    assert read('ps-city-artist-v1')==seed['profile']
    d.get_by_role('button',name='Cancel',exact=True).click()
    assert read('ps-city-artist-v1')==seed['profile']
    close_studio()
    add(1);d=pg.get_by_role('dialog',name='Edit my studio')
    d.get_by_text('Sketch ready.',exact=False).wait_for()
    if w < 600:
        box=d.get_by_role('button',name='Save',exact=True).bounding_box()
        assert box and 0 <= box['y'] and box['y']+box['height'] < h-60, box
    pg.screenshot(path=f'/tmp/studio-link-{w}-edit.png')
    d.get_by_role('button',name='Save',exact=True).click()
    view=pg.get_by_role('dialog',name='Existing Artist');view.wait_for()
    assert view.get_by_text('The Avenue Café',exact=True).is_visible()
    saved=read('ps-city-artist-v1');assert saved['name']==seed['profile']['name']
    assert saved['bio']==seed['profile']['bio'] and saved['craft']==seed['profile']['craft']
    assert saved['works'][0]==seed['profile']['works'][0]
    assert len(saved['works'])==2 and saved['works'][1]['image'].startswith('data:image/jpeg;base64,')
    assert read('ps-city-sketchbook-v1')==seed['book']
    pg.screenshot(path=f'/tmp/studio-link-{w}-portfolio.png')
    assert view.get_by_role('link',name='Submit to community exhibition').get_attribute('href')=='../../community/?from=surface#share'
    view.get_by_role('button',name='Curate exhibition').click()
    cur=pg.get_by_role('dialog',name='Curate exhibition')
    assert cur.get_by_role('button',name='Preview exhibition').is_disabled()
    cur.get_by_label('Exhibition title',exact=True).fill('Studies of the avenue')
    cur.get_by_role('button',name='Select The Avenue Café (2)',exact=True).click()
    cur.get_by_role('button',name='Select Original portfolio work (1)',exact=True).click()
    pg.screenshot(path=f'/tmp/studio-link-{w}-curate.png')
    cur.get_by_role('button',name='Preview exhibition').click()
    show=pg.get_by_role('dialog',name='Studies of the avenue')
    show.get_by_text('The Avenue Café',exact=False).wait_for()
    assert show.get_by_text('1 / 2',exact=True).is_visible()
    show.get_by_role('button',name='Next work').click()
    show.get_by_text('Original portfolio work',exact=False).wait_for()
    assert show.get_by_role('button',name='Next work').is_disabled()
    pg.screenshot(path=f'/tmp/studio-link-{w}-exhibition.png')
    show.get_by_role('button',name='Back to studio').click()
    assert read('ps-city-artist-v1')==saved and read('ps-city-sketchbook-v1')==seed['book']
    close_studio()
    add(1);d=pg.get_by_role('dialog',name='Edit my studio')
    d.get_by_text('This artwork is already in your studio.',exact=False).wait_for()
    assert d.get_by_label('Title',exact=True).count()==2
    d.get_by_role('button',name='Cancel',exact=True).click();close_studio()
    assert read('ps-city-artist-v1')==saved
    add(0);d=pg.get_by_role('dialog',name='Edit my studio')
    d.get_by_text('Sketch ready.',exact=False).wait_for()
    assert d.get_by_label('Title',exact=True).nth(2).input_value()=='Urban sketch'
    d.get_by_role('button',name='Cancel',exact=True).click();close_studio()
    full={**saved,'works':saved['works']+[dict(saved['works'][0],title=f'Old work {i}') for i in range(6)]}
    pg.evaluate('(p)=>localStorage.setItem("ps-city-artist-v1",JSON.stringify(p))',full)
    add(0);d=pg.get_by_role('dialog',name='Edit my studio')
    d.get_by_text('Studio is full (8 works).',exact=False).wait_for()
    assert d.get_by_label('Title',exact=True).count()==8
    d.get_by_role('button',name='Cancel',exact=True).click();close_studio()
    assert read('ps-city-artist-v1')==full and read('ps-city-sketchbook-v1')==seed['book']
    passport.click();pg.get_by_role('button',name='My studio',exact=True).click()
    pg.get_by_role('button',name='Edit my studio').click()
    d=pg.get_by_role('dialog',name='Edit my studio')
    pg.evaluate("() => {const p=JSON.parse(localStorage.getItem('ps-city-artist-v1'));p.bio='Updated elsewhere';localStorage.setItem('ps-city-artist-v1',JSON.stringify(p))}")
    d.get_by_role('button',name='Save',exact=True).click()
    d.get_by_text('The studio changed in another window.',exact=False).wait_for()
    assert read('ps-city-artist-v1')['bio']=='Updated elsewhere'
    close_studio()
    pg.reload(wait_until='domcontentloaded')
    passport.click()
    pg.get_by_role('button',name='Customize artist').click()
    assert pg.get_by_role('button',name='Coat color: Indigo').get_attribute('aria-pressed')=='true'
    assert pg.get_by_label('Hairstyle',exact=True).input_value()=='4'
    pg.get_by_role('button',name='Cancel',exact=True).click()
    pg.get_by_role('dialog',name='Artist Passport').get_by_role('button',name='Close',exact=True).click()
    passport.click();pg.get_by_role('button',name='My studio',exact=True).click()
    pg.get_by_text('The Avenue Café',exact=True).wait_for()
    pg.get_by_text('Updated elsewhere',exact=True).wait_for()
    assert not errors, errors
    ctx.close();print('Studio bridge',w,'passed')

if __name__=='__main__':
    with sync_playwright() as p:
        args={'args':['--no-sandbox','--disable-webgl']}
        if CHROME:args['executable_path']=CHROME
        b=p.chromium.launch(**args)
        for w,h in [(393,851),(1280,860)]:run(b,w,h)
        b.close()
