import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   pg=await b.new_page(viewport={'width':393,'height':851})
   errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   await pg.goto('http://127.0.0.1:8765/world/')
   await pg.locator('#play').wait_for(state='attached')
   assert await pg.locator('#expand').is_visible()
   assert not await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   await pg.locator('#expand').click()
   saved=await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   assert await pg.locator('[data-district="1"]').is_disabled()
   for i in range(4):
    if i==0:
     await pg.locator('[data-plot="0"] .plot-hit').click()
    else:
     await pg.locator(f'[data-plot-choice="{i}"]').click()
    await pg.locator('#board').scroll_into_view_if_needed()
    if i==0:
     assert await pg.locator('#build-brushes').is_visible()
     assert await pg.locator('#build-colors').is_visible()
     undo=await pg.locator('#build-undo').bounding_box()
     colors=await pg.locator('#build-colors').bounding_box()
     board=await pg.locator('#board').bounding_box()
     assert undo['y']+undo['height']<=colors['y']+1
     assert colors['y']+colors['height']<=board['y']+1
     await pg.screenshot(path=f'/tmp/world-free-canvas-{engine}.png')
    pts=await pg.evaluate("""()=>[[100,300],[180,160],[260,300],[260,420],[100,420],[100,300]].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(document.querySelector('#board').getScreenCTM());return [p.x,p.y]})""")
    await pg.mouse.move(*pts[0]);await pg.mouse.down()
    for q in pts[1:]:await pg.mouse.move(*q)
    await pg.mouse.up();await pg.locator('#build-name').fill(f'House {i}')
    await pg.locator('#build-place').click()
    assert await pg.locator('[data-city-art]').count()==i+1
   assert await pg.locator('[data-district="1"]').is_enabled()
   await pg.locator('[data-plot-choice="0"]').click();await pg.locator('#build-move').click();await pg.locator('[data-plot-choice="5"]').click()
   assert await pg.locator('[data-plot="5"] [data-city-art]').count()==1
   assert await pg.locator('[data-plot="0"] [data-city-art]').count()==0
   await pg.screenshot(path=f'/tmp/world-builder-{engine}.png')
   await pg.reload();await pg.locator('#expand').click()
   assert await pg.locator('[data-city-art]').count()==4
   assert saved is None
   assert saved==await pg.evaluate("localStorage.getItem('ps-world-chapter-v1')")
   await pg.locator('[data-district="1"]').click();assert await pg.locator('[data-city-art]').count()==0
   assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not errors,errors
   await b.close()
   print('City builder browser PASS',engine)
asyncio.run(main())
