import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   ctx=await b.new_context(viewport={'width':393,'height':851},has_touch=engine=='chromium')
   pg=await ctx.new_page()
   cdp=await ctx.new_cdp_session(pg) if engine=='chromium' else None
   async def drag_creation(x,y):
    box=await pg.locator('#placement-card').bounding_box()
    ox,oy=box['x']+box['width']/2,box['y']+box['height']/2
    if cdp:
     await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':ox,'y':oy}]})
     for i in range(1,11):
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':ox+(x-ox)*i/10,'y':oy+(y-oy)*i/10}]})
     await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     await pg.mouse.move(ox,oy);await pg.mouse.down()
     await pg.mouse.move(x,y,steps=10);await pg.mouse.up()

   errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   await pg.goto('http://127.0.0.1:8765/world/')
   await pg.locator('#play').wait_for(state='attached')
   assert await pg.locator('#expand').is_visible()
   assert not await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   await pg.locator('#expand').click()
   initial_box=await pg.locator('.city-map').get_attribute('viewBox')
   await pg.locator('#city-zoom-in').click()
   assert initial_box!=await pg.locator('.city-map').get_attribute('viewBox')
   await pg.locator('#city-fit').click()
   assert initial_box==await pg.locator('.city-map').get_attribute('viewBox')
   assert await pg.locator('.world-stage svg.metro-map').count()==1
   async def choose_plot(id):
    await pg.locator('#city-plot-menu summary').click()
    await pg.locator(f'[data-plot-choice="{id}"]').click()
   saved=await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   assert await pg.locator('[data-district="1"]').is_disabled()
   for i in range(4):
    if i==0:
     await pg.locator('[data-plot="0"] .plot-hit').click()
    else:
     await choose_plot(i)
    assert await pg.locator('#city-plot-tools').is_visible()
    if i==0:
     assert initial_box!=await pg.locator('.city-map').get_attribute('viewBox')
     await pg.screenshot(path=f'/tmp/world-district-zoom-{engine}.png')
    await pg.locator('#city-plot-edit').click()
    await pg.locator('#board').scroll_into_view_if_needed()
    if i==0:
     assert await pg.locator('#build-brushes').is_visible()
     assert await pg.locator('#build-colors').is_visible()
     undo=await pg.locator('#build-undo').bounding_box()
     colors=await pg.locator('#build-colors').bounding_box()
     board=await pg.locator('#board').bounding_box()
     assert undo['y']+undo['height']<=colors['y']+1
     assert colors['y']+colors['height']<=board['y']+1
     assert await pg.locator('[data-study-guide]').count()==0
     for mode in ['facade','garden','vehicle','shop']:
      await pg.locator('#study-mode').select_option(mode)
      assert await pg.locator(f'[data-study-guide="{mode}"]').count()==1
     await pg.locator('#study-mode').select_option('facade')
     await pg.screenshot(path=f'/tmp/world-workshop-facade-{engine}.png')
    pts=await pg.evaluate("""()=>[[100,300],[180,160],[260,300],[260,420],[100,420],[100,300]].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(document.querySelector('#board').getScreenCTM());return [p.x,p.y]})""")
    await pg.mouse.move(*pts[0]);await pg.mouse.down()
    for q in pts[1:]:await pg.mouse.move(*q)
    await pg.mouse.up();await pg.locator('#build-name').fill(f'House {i}')
    await pg.locator('#build-place').click()
    await pg.locator('#placement-card').wait_for()
    if i==0:
     assert await pg.locator('#placement-map').is_visible()
     assert await pg.locator('#placement-card svg path').count()>0
     await pg.screenshot(path=f'/tmp/world-placement-{engine}.png')
     await drag_creation(3,3)
     assert not await pg.evaluate("async()=>localStorage.getItem((await import('/world/builder.mjs')).KEY)")
     assert await pg.locator('#placement-card').is_visible()
     box=await pg.locator('[data-plot="0"] .plot-hit').bounding_box()
     await drag_creation(box['x']+box['width']/2,box['y']+box['height']/2)
    else:
     await pg.locator(f'[data-place-on="{i}"]').click()
    assert await pg.locator('[data-city-art]').count()==i+1
   assert await pg.locator('[data-district="1"]').is_enabled()
   snapshot=await pg.evaluate("async()=>localStorage.getItem((await import('/world/builder.mjs')).KEY)")
   await choose_plot(0);await pg.locator('#city-plot-edit').click();await pg.locator('#build-move').click()
   async def drag_to_plot(id):
    box=await pg.locator(f'[data-plot="{id}"] .plot-hit').bounding_box()
    await drag_creation(box['x']+box['width']/2,box['y']+box['height']/2)
   await drag_to_plot(1) # An occupied plot must not be overwritten.
   assert await pg.locator('#placement-card').is_visible()
   assert snapshot==await pg.evaluate("async()=>localStorage.getItem((await import('/world/builder.mjs')).KEY)")
   await drag_to_plot(5)
   await pg.locator('[data-plot-choice="5"]').wait_for(state='attached')
   assert await pg.locator('[data-plot="5"] [data-city-art]').count()==1
   assert await pg.locator('[data-plot="0"] [data-city-art]').count()==0
   await pg.screenshot(path=f'/tmp/world-builder-{engine}.png')
   await pg.reload();await pg.locator('#expand').click()
   assert await pg.locator('[data-city-art]').count()==4
   assert saved is None
   assert saved==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   await choose_plot(5);await pg.locator('#city-plot-edit').click()
   await pg.locator('#build-interior').click()
   assert await pg.locator('[data-study-guide="shop"]').count()==1
   await pg.locator('#inside-guide').click();assert await pg.locator('[data-study-guide]').count()==0
   await pg.locator('#design-tool').select_option('rect')
   await pg.locator('#board').scroll_into_view_if_needed()
   bg=await pg.locator('#board').bounding_box()
   await pg.mouse.move(bg['x']+35,bg['y']+35);await pg.mouse.down()
   await pg.mouse.move(bg['x']+135,bg['y']+110,steps=7);await pg.mouse.up()
   assert '1 / 40' in await pg.locator('#inside-feedback').inner_text()
   await pg.locator('#inside-undo').click()
   assert '0 / 40' in await pg.locator('#inside-feedback').inner_text()
   await pg.locator('#design-redo').click()
   assert '1 / 40' in await pg.locator('#inside-feedback').inner_text()
   await pg.screenshot(path=f'/tmp/world-workshop-interior-{engine}.png')
   await pg.locator('#inside-save').click();await pg.locator('#build-interior').wait_for()
   paired=await pg.evaluate("async()=>JSON.parse(localStorage.getItem((await import('/world/builder.mjs')).KEY)).plots[5]")
   assert len(paired['ink'])==1 and len(paired['inside'])==1
   assert paired['ink']!=paired['inside'] and len(paired['inside'][0]['points'])==5
   # Simulate a still-open older release writing only to the old city key.
   old=await ctx.new_page()
   await old.goto('http://127.0.0.1:8765/world/')
   await old.evaluate("localStorage.setItem('ps-city-builder-v1', JSON.stringify({version:1,plots:{}}))")
   await old.close()
   await pg.reload();await pg.locator('#expand').click()
   await choose_plot(5);await pg.locator('#city-plot-edit').click();await pg.locator('#build-interior').click()
   assert '1 / 40' in await pg.locator('#inside-feedback').inner_text()
   await pg.locator('#inside-back').click();await pg.locator('#build-cancel').click()
   await pg.locator('[data-district="1"]').click()
   assert await pg.locator('[data-plot="6"] [data-city-art]').count()==0
   assert await pg.locator('[data-city-art]').count()==4  # Adjacent districts remain in the same world.
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await b.close()
   print('City builder browser PASS',engine)
asyncio.run(main())
