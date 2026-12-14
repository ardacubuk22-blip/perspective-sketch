from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in [(393,851),(768,1024),(1440,900)]:
        page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8765/play/level-2/',wait_until='networkidle')
        page.wait_for_function("document.querySelector('#ink').width >= innerWidth")
        for i in range(5):
            page.locator('#assist').click()
        assert page.locator('#pnum').inner_text()=='6'
        page.locator('#free-mode').click()
        page.locator('[data-open=brush]').click()
        page.locator('[data-tool=foliage]').click()
        page.locator('[data-open=color]').click()
        page.locator('#hex-color').fill('#557154')
        page.locator('#hex-color').press('Tab')
        page.locator('[data-panel=color] [data-close]').click()
        page.mouse.move(w*.30,h*.31);page.mouse.down();page.mouse.move(w*.55,h*.40,steps=15);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-atelier-draft-v6')||'{}').free?.length===1")
        data=page.evaluate("JSON.parse(localStorage.getItem('ps-atelier-draft-v6'))")
        assert data['free'][0]['tool']=='foliage'
        assert data['free'][0]['color']=='#557154'
        page.locator('[data-open=layers]').click()
        page.locator('#layer-list .layer-row').nth(0).locator('button').first.click()
        page.locator('[data-panel=layers] [data-close]').click()
        page.locator('[data-open=brush]').click()
        page.locator('[data-tool=watercolor]').click()
        page.mouse.move(w*.25,h*.40);page.mouse.down();page.mouse.move(w*.6,h*.43,steps=18);page.mouse.up()
        page.wait_for_function("JSON.parse(localStorage.getItem('ps-atelier-draft-v6')||'{}').free?.length===2")
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-atelier-draft-v6')).free[1].layer")==0
        page.locator('[data-open=perspective]').click()
        page.locator('#zoom-in').click()
        assert page.locator('#zoom-label').inner_text()=='125%'
        page.locator('#zoom-reset').click()
        page.locator('[data-panel=perspective] [data-close]').click()
        page.screenshot(path=f'/tmp/atelier-{w}.png')
        page.reload(wait_until='networkidle')
        page.wait_for_function("document.querySelector('#pnum').textContent==='6'")
        assert page.evaluate("JSON.parse(localStorage.getItem('ps-atelier-draft-v6')).free.length")==2
        assert not errors,errors
        page.close()
    browser.close()
print('Atelier browser scenarios passed')
