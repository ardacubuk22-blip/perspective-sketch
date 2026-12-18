import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   for w,h in [(393,851),(1280,800)]:
    c=await b.new_context(viewport={'width':w,'height':h},service_workers='block');pg=await c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    # Always start on the real homepage in a new, empty browser context.
    await pg.goto('http://127.0.0.1:8765/')
    await pg.locator('#street-home').wait_for()
    assert await pg.locator('#ps-tabs a[href="/city/"]').count()==1
    await pg.goto('http://127.0.0.1:8765/preview/horizon/?from=home#city')
    await pg.locator('#cityReport canvas').wait_for()
    await pg.locator('#panel .close').click()
    await pg.wait_for_url('http://127.0.0.1:8765/')
    await pg.goto('http://127.0.0.1:8765/?universe=1')
    await pg.locator('.cu-world').wait_for()
    await pg.locator('.cu-portal.cu-city').click()
    await pg.wait_for_url('**/world/**')
    assert await pg.evaluate("!JSON.parse(localStorage.getItem('ps-proto-v1')||'{}').mode")
    async def open_missions():
     if not await pg.locator('#world-drawer').is_visible():
      await pg.locator('#world-missions').click()
    await pg.locator('#play').wait_for(state='attached')
    assert await pg.evaluate("!localStorage.getItem('ps-world-chapter-v1') && !localStorage.getItem('ps-car-mission-v1')")
    assert await pg.locator('#world-drawer').is_hidden()
    await pg.locator('#world-missions').focus()
    await pg.keyboard.press('Enter')
    assert await pg.locator('#world-drawer').is_visible()
    await pg.keyboard.press('Escape')
    assert await pg.locator('#world-drawer').is_hidden()
    assert await pg.locator('#world-missions').evaluate('e=>e===document.activeElement')
    assert await pg.locator('#expand').is_visible()
    assert await pg.evaluate("Math.abs(document.querySelector('.world-stage').getBoundingClientRect().height-innerHeight)<=2")
    assert await pg.locator('.city-map text').count()==0
    assert await pg.locator('.city-map').evaluate("svg=>{const v=svg.viewBox.baseVal,r=svg.getBoundingClientRect();return Math.abs(v.width/v.height-r.width/r.height)<.01}")
    assert await pg.locator('.city-horizon-fill').evaluate("rect=>{const r=rect.getBoundingClientRect(),s=rect.ownerSVGElement.getBoundingClientRect();return r.top<s.top&&r.bottom>s.bottom&&r.left<s.left&&r.right>s.right}")
    if w==393:
     island=await pg.locator('.city-island').bounding_box()
     assert island['width']>=w*.9 and island['x']>=0 and island['x']+island['width']<=w+1,island
    await pg.locator('#world-missions').evaluate('e=>e.blur()')
    await pg.screenshot(path=f'/tmp/world-entry-{engine}-{w}.png')
    assert await pg.locator('[data-asset]').count()==0
    await pg.locator('#city-night').click();assert await pg.locator('.city-map.night').count()==1
    assert await pg.locator('#city-night').get_attribute('aria-pressed')=='true'
    await pg.locator('#city-day').click();assert await pg.locator('.city-map.day').count()==1
    async def draw(points):
     await pg.locator('#board').scroll_into_view_if_needed()
     pts=await pg.evaluate("""p=>p.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.querySelector('#board').getScreenCTM());return [q.x,q.y]})""",points)
     await pg.mouse.move(*pts[0]);await pg.mouse.down()
     for q in pts[1:]:await pg.mouse.move(*q)
     await pg.mouse.up()
    for mid in ['road','house']:
     await open_missions();await pg.locator('#play').click()
     targets=await pg.evaluate("async id=>(await import('/world/engine.mjs')).TARGETS[id]",mid)
     if w==393:
      box=await pg.locator('#board').bounding_box()
      assert box['height']>=400,box
      assert await pg.evaluate("document.querySelector('#board').getScreenCTM().a >= .7")
      for line in targets:
       assert await pg.evaluate("""line=>{const b=document.querySelector('#board'),r=b.getBoundingClientRect(),m=b.getScreenCTM();return line.every(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m);return p.x>=r.left+2&&p.x<=r.right-2&&p.y>=r.top+2&&p.y<=r.bottom-2})}""",line)
      await pg.screenshot(path=f'/tmp/world-mobile-{mid}-{engine}-{w}.png')
     for t in targets:
      await draw(t)
      if mid=='road' and t==targets[0]:
       assert '1 / 2' in await pg.locator('.label').inner_text()
       saved_first=await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
       await pg.reload()
       await open_missions();await pg.locator('#play').click()
       assert '1 / 2' in await pg.locator('.label').inner_text()
       assert saved_first==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
     await pg.locator('#play').wait_for(state='attached')
     await pg.reload();await pg.locator('#play').wait_for(state='attached')
    assert await pg.locator('[data-asset="road"]').count()==1
    assert await pg.locator('[data-asset="house"]').count()==1
    assert await pg.locator('[data-asset="car"]').count()==0
    # Replaying a completed mission must not change persistent chapter data.
    saved=await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    await open_missions();await pg.locator('[data-practice="road"]').click()
    assert 'PRACTICE' in await pg.locator('.kicker').inner_text()
    await draw([[100,60],[130,60],[160,60],[190,60],[220,60]])
    assert 'Try again' in await pg.locator('#feedback').inner_text()
    await pg.locator('#home').click()
    assert saved==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    for mid in ['road','house']:
     await open_missions();await pg.locator(f'[data-practice="{mid}"]').click()
     targets=await pg.evaluate("async id=>(await import('/world/engine.mjs')).TARGETS[id]",mid)
     for t in targets:await draw(t)
     assert 'Practice complete' in await pg.locator('.notice').inner_text()
     assert saved==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    await pg.screenshot(path=f'/tmp/world-rewards-{engine}-{w}.png')
    await open_missions();await pg.locator('#play').click();assert 'world=1' in pg.url
    # Draw the six real car traces; never inject completed progress into storage.
    await pg.locator('#board').wait_for()
    assert not await pg.evaluate("localStorage.getItem('ps-car-mission-v1')")
    for step in range(4):
     targets=await pg.evaluate("async step=>{const m=await import('/car-mission/engine.mjs');return m.targets[step].map(t=>t.map(q=>m.project(q).slice(0,2)))}",step)
     for part,t in enumerate(targets):
      await draw(t)
      assert await pg.evaluate("JSON.parse(localStorage.getItem('ps-car-mission-v1')).part")==part+1
     await pg.locator('#next').click()
    await pg.locator('#next').click()  # Confirm the finished car before returning.
    await pg.locator('#continue').click()
    await pg.locator('#play').wait_for(state='attached')
    assert await pg.locator('[data-asset=car]').count()==1
    assert 'Artist Atelier' in await pg.locator('#play').inner_text()
    await open_missions();await pg.locator('#play').click()
    for i in range(3):await draw([[50,50+i*30],[90,80+i*30],[130,50+i*30],[170,90+i*30],[210,50+i*30]])
    assert await pg.locator('#undo-art').is_enabled();await pg.locator('#finish').click();await open_missions();await pg.locator('#play').click();await pg.locator('#name').fill('My first art');await pg.locator('#publish').click()
    assert '5 / 5' in await pg.locator('.label').inner_text();await pg.screenshot(path=f'/tmp/world-finished-{engine}-{w}.png')
    assert await pg.locator('[data-asset]').count()==5
    saved=await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    await pg.locator('#city-night').click()
    assert await pg.locator('.city-map.night [data-asset]').count()==5
    assert saved==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    await pg.screenshot(path=f'/tmp/world-night-{engine}-{w}.png')
    await pg.emulate_media(reduced_motion='reduce')
    assert await pg.locator('.city-car').evaluate("(e)=>getComputedStyle(e).animationName")=='none'
    await pg.reload();await open_missions();await pg.locator('#play').click();assert 'My first art' in await pg.locator('h1').inner_text()
    async with pg.expect_download() as download_info:
     await pg.locator('#export').click()
    download=await download_info.value
    assert download.suggested_filename=='my-artist-world.svg'
    with open(await download.path(),encoding='utf-8') as art:
     from xml.etree import ElementTree
     assert len(ElementTree.parse(art).findall('{http://www.w3.org/2000/svg}path'))==3
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors,errors
    await c.close();print('World browser PASS',engine,w)
   await b.close()
asyncio.run(main())

