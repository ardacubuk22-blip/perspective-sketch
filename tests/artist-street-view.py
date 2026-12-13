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
    await ctx.close()
    print('Street view PASS',engine.name,width)
   await b.close()
asyncio.run(main())
