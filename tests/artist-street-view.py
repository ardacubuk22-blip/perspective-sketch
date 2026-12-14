import asyncio
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8765/'
async def main():
 async with async_playwright() as p:
  for engine in [p.chromium,p.webkit]:
   b=await engine.launch()
   for width,height in [(393,851),(1440,900)]:
    ctx=await b.new_context(viewport={'width':width,'height':height},service_workers='block')
    page=await ctx.new_page()
    await page.goto(BASE+'world/')
    raw=await page.evaluate("""async()=>{const B=await import('/world/builder.mjs');const s=B.place(B.fresh(),0,'My studio',[{color:'#263d40',width:7,points:[[10,20],[100,100],[100,20]]}]);const raw=JSON.stringify(s);localStorage.setItem(B.KEY,raw);return raw}""")
    await page.reload()
    await page.locator('#expand').click()
    await page.locator('#city-street').click()
    await page.locator('.street-art').wait_for()
    assert await page.locator('[data-street-plot]').count()==6
    assert 'My studio' in await page.locator('.street-art').text_content()
    eye=await page.locator('.street-art').get_attribute('aria-label')
    await page.locator('#street-frog').click()
    assert 'low viewpoint' in await page.locator('.street-art').get_attribute('aria-label')
    assert eye!=await page.locator('.street-art').get_attribute('aria-label')
    before=await page.locator('[data-street-plot="0"]').get_attribute('transform')
    await page.locator('#street-next').click()
    assert before!=await page.locator('[data-street-plot="0"]').get_attribute('transform')
    await page.locator('#street-next').click()
    assert await page.locator('#street-next').is_disabled()
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    await page.screenshot(path=f'/tmp/street-{engine.name}-{width}.png')
    await page.locator('#street-back').click()
    await page.locator('#city-street').wait_for()
    assert raw==await page.evaluate("localStorage.getItem('ps-city-builder-v2')")
    await page.locator('#city-street').click()
    await page.locator('#street-guide').click()
    assert await page.locator('[data-street-guide]').count()==1
    await page.locator('#street-frog').click()
    await page.locator('#street-plot').select_option('1')
    await page.locator('#street-build').click()
    assert await page.locator('#study-mode').input_value()=='street-low'
    assert await page.locator('[data-study-guide="street-low"]').count()==1
    await page.locator('#build-cancel').click()
    assert await page.locator('#street-build').count()==1
    assert raw==await page.evaluate("localStorage.getItem('ps-city-builder-v2')")
    await page.locator('#street-plot').select_option('1')
    await page.locator('#street-build').click()
    await page.locator('#build-name').fill('My street sketch')
    board=page.locator('#board')
    await board.scroll_into_view_if_needed()
    box=await board.bounding_box()
    await page.mouse.move(box['x']+box['width']*.35,box['y']+box['height']*.35)
    await page.mouse.down()
    await page.mouse.move(box['x']+box['width']*.55,box['y']+box['height']*.45,steps=12)
    await page.mouse.up()
    await page.locator('#build-place').click()
    await page.locator('[data-place-on="1"]').click()
    await page.locator('.street-art').wait_for()
    assert 'My street sketch' in await page.locator('.street-art').text_content()
    saved=await page.evaluate("JSON.parse(localStorage.getItem('ps-city-builder-v2'))")
    assert saved['plots']['0']['name']=='My studio'
    assert saved['plots']['1']['name']=='My street sketch'
    assert len(saved['plots']['1']['ink'])==1
    await page.screenshot(path=f'/tmp/street-loop-{engine.name}-{width}.png')
    chapter=await page.evaluate("""async()=>{const E=await import('/world/engine.mjs');let s=E.fresh();for(const id of ['road','house'])for(const p of E.TARGETS[id])s=E.trace(s,id,p);const raw=JSON.stringify(s);localStorage.setItem(E.KEY,raw);return raw}""")
    await page.reload()
    await page.locator('#world-missions').click()
    assert await page.locator('[data-lesson-city]').count()==2
    await page.locator('[data-lesson-city="house"]').click()
    assert await page.locator('#build-name').input_value()=='My first house'
    assert await page.locator('#build-place').is_enabled()
    for mode in ['city-two','city-three']:
     await page.locator('#study-mode').select_option(mode)
     assert await page.locator('[data-study-guide="'+mode+'"]').count()==1
    await page.locator('#build-place').click()
    await page.locator('[data-place-on="2"]').click()
    await page.locator('#city-street').wait_for()
    result=await page.evaluate("""async()=>{const B=await import('/world/builder.mjs');const L=await import('/world/lesson-city.mjs');const E=await import('/world/engine.mjs');const c=JSON.parse(localStorage.getItem(B.KEY)),s=JSON.parse(localStorage.getItem(E.KEY));return {names:Object.values(c.plots).map(p=>p.name),same:JSON.stringify(c.plots[2].ink)===JSON.stringify(L.lessonInk(s,'house')),locked:L.lessonInk(E.fresh(),'house')===null}}""")
    assert result['same'] and result['locked']
    assert result['names']==['My studio','My street sketch','My first house']
    assert chapter==await page.evaluate("localStorage.getItem('ps-world-chapter-v1')")
    await page.locator('#city-street').click()
    assert 'My first house' in await page.locator('.street-art').text_content()
    await page.screenshot(path=f'/tmp/street-lesson-{engine.name}-{width}.png')
    await ctx.close()
    print('Street view PASS',engine.name,width)
   await b.close()
asyncio.run(main())
