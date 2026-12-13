import os, sys, json, tempfile
from playwright.sync_api import sync_playwright
URL=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/studio/').split('?')[0]+'?test'
with sync_playwright() as p:
    if os.getenv('FOLIAGE_WEBKIT'):
        browser=p.webkit.launch()
    else:
        browser=p.chromium.launch(executable_path=os.getenv('FOLIAGE_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':393,'height':780},is_mobile=True,has_touch=True,accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    page.wait_for_function('!!window.__studio')
    assert not page.locator('#sheet-brush').is_visible()
    page.locator('[data-sheet=brush]').tap()
    assert not page.locator('#f-density').is_visible()
    page.get_by_role('button',name='Foliage brush').tap()
    assert page.get_by_role('button',name='Foliage brush').get_attribute('aria-pressed')=='true'
    page.locator('#foliage-density').evaluate('(e)=>{e.value=77;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"));}')
    assert page.locator('#f-density').is_visible()
    assert page.locator('#foliage-density-out').inner_text()=='77%'
    page.get_by_role('button',name='Close brush').tap()
    snap=lambda:page.evaluate('__studio.studio.snapshot().project.layers[0].strokes')
    pixel=lambda:page.evaluate('__studio.exportHash(.25)')
    empty=pixel()
    xy=lambda q:page.evaluate('q=>__studio.toClient(...q)',q)
    page.touchscreen.tap(*xy([430,550]))
    assert len(snap())==1 and len(snap()[0]['points'])==1 and snap()[0]['style']['density']==77
    assert pixel()!=empty
    x,y=xy([500,550]);v,w=xy([710,610])
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(v,w,steps=8);page.mouse.up()
    assert len(snap())==2
    drawing=pixel()
    page.locator('#undo').tap()
    assert pixel()!=drawing
    page.locator('#redo').tap()
    assert pixel()==drawing
    page.wait_for_function("document.getElementById('save').textContent.startsWith('Saved')")
    page.reload()
    page.wait_for_function('!!window.__studio')
    assert len(snap())==2 and pixel()==drawing
    page.locator('[data-sheet=file]').tap()
    with page.expect_download() as backup: page.locator('#backup').tap()
    with tempfile.TemporaryDirectory() as tmp:
        target=os.path.join(tmp,'foliage.json');backup.value.save_as(target)
        with open(target) as f:assert json.load(f)['layers'][0]['strokes'][0]['tool']=='foliage'
        with page.expect_download() as image: page.locator('#export-1').tap()
        png=os.path.join(tmp,'foliage.png');image.value.save_as(png)
        with open(png,'rb') as f:assert f.read(8)==b'\x89PNG\r\n\x1a\n'
        second=browser.new_context(viewport={'width':393,'height':780},is_mobile=True,has_touch=True)
        pg=second.new_page();pg.goto(URL);pg.wait_for_function('!!window.__studio')
        pg.locator('#restore-file').set_input_files(target)
        pg.wait_for_function('__studio.studio.snapshot().project.layers[0].strokes.length===2')
        assert pg.evaluate('__studio.exportHash(.25)')==drawing
    assert not errors,errors
    print('Mobile Studio: brush discovery, density, touch stamp and drag, undo/redo, reload, PNG and editable backup.')
