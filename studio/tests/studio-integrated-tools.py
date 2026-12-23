# Mixed tools in one actual browser project, not separate isolated tool sessions.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in [(320,640),(393,851),(1280,900)]:
        pg=b.new_page(viewport={'width':w,'height':h})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto('http://localhost:8765/studio/?test')
        pg.wait_for_function('window.__studio')
        def brush():pg.locator('.bottom [data-sheet=tools]').click();pg.evaluate("document.getElementById('tool-settings').open=true")
        def doc(x,y):return pg.evaluate('([x,y])=>__studio.toClient(x,y)',[x,y])
        def tap(x,y):pg.mouse.click(*doc(x,y))
        def draw(x,y,a,c):
            pg.mouse.move(*doc(x,y));pg.mouse.down();pg.mouse.move(*doc(a,c),steps=12);pg.mouse.up()
        def count():return pg.evaluate('__studio.studio.snapshot().project.layers.flatMap(l=>l.strokes).length')
        def kind():return pg.evaluate('__studio.studio.snapshot().project.layers.at(-1).strokes.at(-1).tool')
        # Gradient, then repeat, then independent shadow, then soft brush.
        brush();pg.locator('[data-art-tool=gradient-linear]').click();draw(200,250,800,600)
        assert count()==1 and kind()=='gradient-linear'
        brush();pg.locator('#repeat-columns').fill('3');pg.locator('#repeat-rows').fill('2');pg.locator('#repeat-start').click()
        for x,y in [(200,300),(900,450),(850,1050),(250,1150)]:tap(x,y)
        pg.locator('#area-apply').click();assert count()==7
        brush();pg.locator('#shadow-area').click()
        assert pg.locator('#area-apply').inner_text()=='Fill'
        for x,y in [(300,500),(600,500),(650,700),(350,700)]:tap(x,y)
        pg.locator('#area-apply').click();assert count()==8 and kind()=='fill'
        assert pg.evaluate('__studio.studio.selectedLayerMeta().opacity')==.4
        brush();pg.locator('#bucket-start').click()
        assert not pg.locator('#area-controls').is_visible()
        pg.locator('.bottom [data-sheet=brush]').click();pg.locator('#sheet-brush').is_visible() or pg.locator('.bottom [data-sheet=brush]').click();pg.locator('[data-card=soft]').click();pg.keyboard.press('Escape');draw(300,500,700,800)
        assert count()==9 and kind()=='soft'
        saved=pg.evaluate('__studio.exportHash(.5)')
        pg.locator('#undo').click();assert count()==8
        pg.locator('#redo').click();assert pg.evaluate('__studio.exportHash(.5)')==saved
        pg.wait_for_timeout(1200);pg.reload();pg.wait_for_function('window.__studio')
        assert count()==9 and pg.evaluate('__studio.exportHash(.5)')==saved
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        pg.screenshot(path=f'/tmp/studio-integrated-{w}.png')
        pg.close()
    b.close()
print('Integrated tool switching, history and exact export after reload: PASS')
