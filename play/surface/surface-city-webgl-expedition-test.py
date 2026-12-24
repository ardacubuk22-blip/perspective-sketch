"""Real WebGL integration: latest hall/floor UI and expedition persistence."""
import json, os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = browser.new_page(viewport={'width':1280,'height':860})
    pg.set_default_timeout(60000)
    pg.route('https://**/*', lambda route: route.abort())
    pg.add_init_script("window.__cityNetFactory=()=>({send(){},close(){}})")
    pg.goto('http://127.0.0.1:8765/play/surface/?city=1&enter=off&hud=full',wait_until='domcontentloaded')
    pg.wait_for_function('window.__cityQuarter && window.__city?.townReady()', timeout=120000)
    pg.evaluate("() => { window.__cityQuarter.museums.enter(1); }")
    pg.wait_for_function("document.body.classList.contains('in-museum') && window.__cityQuarter.museums.state().now===1")
    pg.wait_for_function("JSON.parse(localStorage.getItem('ps-city-expedition-v1')||'{}').events?.museum?.includes('vangogh')")
    pg.evaluate("() => window.__cityQuarter.museums.open(0)")
    pg.wait_for_function("document.querySelector('#mu-full img')?.naturalWidth>0")
    pg.wait_for_function("JSON.parse(localStorage.getItem('ps-city-expedition-v1')||'{}').events?.work?.length===1")
    pg.locator('#mu-full button.x').click()
    pg.locator('.mu-floors button').nth(1).click()
    pg.wait_for_function('window.__cityQuarter.museums.state().floor===1')
    pg.screenshot(path='/tmp/expedition-webgl-museum.png')
    pg.locator('.mu-bar button.go').click()
    pg.wait_for_function("!document.body.classList.contains('in-museum')")
    assert pg.evaluate("JSON.parse(localStorage.getItem('ps-city-expedition-v1')).events.museum") == ['vangogh']
    browser.close()
    print('WebGL museum floor, artwork and expedition persistence passed')
