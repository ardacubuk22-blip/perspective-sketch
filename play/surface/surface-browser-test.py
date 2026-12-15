from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in [(393,851),(768,1024),(1440,900)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8765/play/surface/',wait_until='networkidle')
        page.wait_for_function("document.querySelector('#stage').width >= innerWidth")
        assert page.locator('#stage').get_attribute('data-shape')=='blank'
        assert page.locator('#stage').get_attribute('data-guide')=='false'
        def view_tools():
            if page.locator('#view-tools-toggle').get_attribute('aria-expanded') != 'true':
                page.locator('#view-tools-toggle').click()
        def view_click(selector):
            view_tools()
            page.locator(selector).click()
        def choose_front():
            view_click('[data-open=shape]')
            page.locator('[data-plane=front]').click()
            view_click('[data-open=shape]')
            page.locator('#gizmo-face').click()
            page.locator('#plane-ready').click()
        def study_click():
            page.locator('[data-open=settings]').click()
            page.locator('#study').click()
        # The minimized workspace hides secondary tools until expanded.
        assert page.locator('.dock').is_hidden()
        view_tools()
        # Layout gate: controls stay in the outer margins, never over the canvas center.
        for selector in ['.top','.view-control','.rail','.dock']:
            box=page.locator(selector).bounding_box()
            assert box is not None, selector
            assert box['x']>=-1 and box['y']>=-1
            assert box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1
            assert not (box['x']<w/2<box['x']+box['width'] and box['y']<h/2<box['y']+box['height'])
        for tool in page.locator('.rail button:visible,.dock button:visible').all():
            box=tool.bounding_box()
            assert box['width']>=43 and box['height']>=43
        page.locator('#view-tools-toggle').click()
        choose_front()
        page.locator('[data-open=brush]').click()
        assert page.locator('[data-open=brush]').get_attribute('aria-expanded')=='true'
        assert page.locator('.brush-art svg').count()==5
        page.screenshot(path=f'/tmp/surface-ui-brush-{w}.png')
        page.keyboard.press('Escape')
        assert page.locator('[data-panel=brush]').is_hidden()
        assert page.locator('[data-open=brush]').get_attribute('aria-expanded')=='false'
        page.screenshot(path=f'/tmp/surface-ui-{w}.png')
        page.locator('[data-open=color]').click()
        assert page.locator('#pigment-hex').inner_text().startswith('#')
        page.screenshot(path=f'/tmp/surface-ui-color-{w}.png')
        page.keyboard.press('Escape')
        page.mouse.move(w*.45,h*.48);page.mouse.down();page.mouse.move(w*.55,h*.52,steps=1);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===1")
        first=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[0]")
        assert len(first['points'])>3
        assert first['continuous'] is True and first['breaks']==[]
        assert max(((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2)**.5 for a,b in zip(first['points'],first['points'][1:]))<.16
        # Check actual rendered pixels along the fast stroke, not just saved coordinates.
        coverage=page.evaluate("""() => {
          const src=document.querySelector('#stage'), c=document.createElement('canvas');
          c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.drawImage(src,0,0);
          const d=g.getImageData(0,0,c.width,c.height).data;
          let covered=0;
          for(let i=1;i<=30;i++){
            const t=i/31,x=Math.round(c.width*(.45+.10*t)),y=Math.round(c.height*(.48+.04*t));
            let hit=false;
            for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const k=((y+dy)*c.width+x+dx)*4;if(d[k+3]>100&&d[k]<140&&d[k+1]<140&&d[k+2]<140)hit=true}
            if(hit)covered++;
          }return covered
        }""")
        assert coverage==30, f'Ink continuity: {coverage}/30'
        page.screenshot(path=f'/tmp/surface-ink-fast-{w}.png')
        # Reconstructed strokes must look identical after the save/reload roundtrip.
        pixel_hash=page.evaluate("document.querySelector('#stage').toDataURL()")
        page.reload(wait_until='networkidle')
        page.wait_for_function("document.querySelector('#stage').dataset.shape==='blank'")
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert page.evaluate("document.querySelector('#stage').toDataURL()")==pixel_hash
        # A sparse curved gesture must stay connected after resampling.
        import math
        page.mouse.move(w*.37,h*.60);page.mouse.down()
        for i in range(1,19):
            t=i/18
            page.mouse.move(w*(.37+.26*t),h*(.60+.026*math.sin(t*math.pi*2)),steps=1)
        page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===2")
        curve=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[1]")
        assert curve['continuous'] and not curve['breaks'] and len(curve['points'])>18
        page.screenshot(path=f'/tmp/surface-ink-curve-{w}.png')
        page.locator('#undo').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===1")
        if w==393:
            # A long gesture must expand the live mesh instead of stopping at 900 samples.
            page.mouse.move(w*.30,h*.38);page.mouse.down()
            for i in range(26):
                page.mouse.move(w*(.70 if i%2==0 else .30),h*(.38+i*.008),steps=1)
            page.mouse.up()
            page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===2")
            long=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[1]")
            assert 900<len(long['points'])<=3600, len(long['points'])
            assert long['continuous'] and long['breaks']==[]
            page.screenshot(path='/tmp/surface-long-ink-393.png')
            page.reload(wait_until='networkidle')
            assert page.locator('#stage').get_attribute('data-shape')=='blank'
            assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[1].points.length")==len(long['points'])
            page.locator('#undo').click()
            page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===1")
        if w==393:
            # An intentional right angle should reach the vertex rather than cut it off.
            page.mouse.move(w*.38,h*.40);page.mouse.down()
            page.mouse.move(w*.60,h*.40,steps=1)
            page.mouse.move(w*.60,h*.54,steps=1)
            page.mouse.up()
            page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===2")
            corner=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[1]")
            xs=[v[0] for v in corner['points']];ys=[v[1] for v in corner['points']]
            assert any(abs(v[0]-max(xs))<.0001 and abs(v[1]-max(ys))<.0001 for v in corner['points'])
            assert not corner['breaks']
            page.screenshot(path='/tmp/surface-ink-corner-393.png')
            page.locator('#undo').click()
            page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===1")
        assert all(abs(p[2])<1e-5 for p in first['points'])
        before=page.locator('#stage').get_attribute('data-view')
        view_click('#near')
        assert page.locator('#view-zoom').inner_text()=='125%'
        view_click('#pan-mode')
        page.mouse.move(w*.5,h*.5);page.mouse.down();page.mouse.move(w*.56,h*.54,steps=8);page.mouse.up()
        assert page.locator('#stage').get_attribute('data-view').split(',')[3:]!=before.split(',')[3:]
        view_click('#fit')
        assert page.locator('#view-zoom').inner_text()=='100%'
        view_click('#orbit-mode')
        page.mouse.move(w*.5,h*.5);page.mouse.down();page.mouse.move(w*.68,h*.49,steps=12);page.mouse.up()
        view_click('#draw-mode')
        page.locator('[data-open=brush]').click()
        page.locator('[data-brush=leaf]').click()
        page.mouse.move(w*.48,h*.46);page.mouse.down();page.mouse.move(w*.55,h*.50,steps=15);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===2")
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[1].brush")=='leaf'
        page.locator('#undo').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===1")
        if not page.locator('#redo').is_visible(): page.locator('#ink-more').click()
        page.locator('#redo').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').strokes?.length===2")
        view_click('#guide')
        page.screenshot(path=f'/tmp/surface-{w}.png')
        page.reload(wait_until='networkidle')
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes.length")==2
        page.on('dialog',lambda d:d.accept())
        view_click('[data-open=shape]')
        page.locator('[data-shape=torus]').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).shape==='torus'")
        assert page.evaluate("JSON.parse(localStorage.getItem(localStorage.getItem('ps-surface-studio-v1-last-archive'))).strokes.length")==2
        view_click('[data-open=shape]')
        page.locator('[data-shape=tree]').click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).shape==='tree'")
        page.screenshot(path=f'/tmp/surface-tree-{w}.png')
        study_click()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1-study')||'{}').strokes?.length>5")
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1-study')).strokes.reduce((n,s)=>n+s.points.length,0)")>400
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1-study')).strokes.some(s=>s.brush==='bark')")
        page.wait_for_timeout(2400)
        page.screenshot(path=f'/tmp/surface-painted-{w}.png')
        view_click('#orbit-mode')
        page.mouse.move(w*.5,h*.5);page.mouse.down();page.mouse.move(w*.75,h*.49,steps=12);page.mouse.up()
        page.screenshot(path=f'/tmp/surface-orbit-{w}.png')
        study_click()
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).shape")=='tree'
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes.length")==0
        # Existing marks stay in world coordinates when the working plane changes.
        view_click('[data-open=shape]')
        page.locator('[data-shape=blank]').click()
        page.wait_for_function("document.querySelector('#stage').dataset.shape==='blank'")
        choose_front()
        page.mouse.move(w*.46,h*.46);page.mouse.down();page.mouse.move(w*.54,h*.51,steps=12);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes.length===1")
        front=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes[0]")
        assert all(abs(v[2])<1e-6 for v in front['points'])
        view_click('[data-open=shape]')
        page.locator('[data-plane=side]').click()
        view_click('[data-open=shape]')
        page.locator('#plane-depth').fill('0.5')
        page.locator('#plane-ready').click()
        page.mouse.move(w*.46,h*.46);page.mouse.down();page.mouse.move(w*.54,h*.51,steps=12);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes.length===2")
        spatial=page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes")
        assert spatial[0]==front
        assert all(abs(v[0]-.5)<1e-5 for v in spatial[1]['points'])
        assert max(v[2] for v in spatial[1]['points'])-min(v[2] for v in spatial[1]['points'])>.05
        view_click('#orbit-mode')
        page.mouse.move(w*.5,h*.5);page.mouse.down();page.mouse.move(w*.67,h*.46,steps=8);page.mouse.up()
        page.screenshot(path=f'/tmp/surface-spatial-{w}.png')
        page.reload(wait_until='networkidle')
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes")==spatial
        assert not errors,errors
        page.close()
    # Independent minimal-canvas scenario: no prior artwork or settings.
    page=browser.new_page(viewport={'width':393,'height':851})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8765/play/surface/',wait_until='networkidle')
    page.wait_for_function("document.querySelector('#stage').dataset.shape==='blank'")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(255, 255, 255)'
    assert page.locator('.dock').is_hidden()
    assert page.locator('#paper').is_hidden()
    # Draw a hinge, rotate by dragging and confirm. It must not create an ink stroke.
    page.locator('#fold').click()
    page.mouse.move(190,300);page.mouse.down();page.mouse.move(190,470,steps=12);page.mouse.up()
    assert page.locator('#fold-chip').is_visible()
    angle=page.locator('#fold-angle').inner_text()
    page.mouse.move(230,385);page.mouse.down();page.mouse.move(280,385,steps=10);page.mouse.up()
    assert page.locator('#fold-angle').inner_text()!=angle
    page.locator('#fold-done').click()
    page.wait_for_function("JSON.parse(localStorage.getItem('ps-surface-studio-v1')||'{}').folds?.length===1")
    assert page.evaluate("JSON.parse(localStorage.getItem('ps-surface-studio-v1')).strokes.length")==0
    assert page.locator('#stage').get_attribute('data-plane')=='fold'
    page.screenshot(path='/tmp/surface-white-angle-393.png')
    assert not errors,errors
    page.close()
    browser.close()
print('Surface interaction scenarios passed')
