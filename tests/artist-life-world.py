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
    await page.evaluate("""async()=>{
     localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'adult',artistAvatar:{skin:2,shirt:3}}));
     const B=await import('/world/builder.mjs');
     const city=B.place(B.fresh(),0,'My Atelier',[{color:'#263d40',width:7,points:[[10,20],[100,100],[100,20]]}]);
     localStorage.setItem(B.KEY,JSON.stringify(city));
     const {createLayerStudio}=await import('/studio/studio-layers.mjs');
     const {openLibrary,record}=await import('/studio/studio-library.mjs');
     const s=createLayerStudio({width:1200,height:1600,largeProject:true});
     s.begin(9,{x:100,y:100,pressure:.5});s.end(9,{x:200,y:200,pressure:.5});
     const lib=await openLibrary();await lib.create([record('p-0000000000000001','My first artwork',JSON.stringify(s.snapshot().project),1)]);lib.close();
    }""")
    await page.reload()
    await page.locator('#world-life').click()
    await page.locator('[data-artist-avatar]').wait_for()
    assert await page.locator('[data-life-place]').count()==1
    await page.locator('[data-life-place="0"]').click()
    assert await page.get_by_role('heading',name='My Atelier').is_visible()
    await page.locator('#life-place-back').click()
    await page.locator('#life-walk').click()
    await page.locator('[data-artist-avatar]').wait_for()
    await page.locator('#street-next').click()
    assert await page.locator('[data-artist-avatar]').count()==1
    await page.locator('#street-life').click()
    await page.locator('#life-exhibition').click()
    await page.get_by_text('My first artwork',exact=True).wait_for()
    await page.locator('.life-choices input').check()
    await page.locator('#life-ex-title').fill('Spring exhibition')
    await page.locator('.life-wall img').wait_for()
    await page.locator('#life-ex-save').click()
    assert 'saved' in await page.locator('#life-ex-feedback').inner_text()
    await page.screenshot(path=f'/tmp/artist-life-{engine.name}-{width}.png',full_page=True)
    await page.reload()
    await page.locator('#world-life').click()
    await page.locator('#life-exhibition').click()
    await page.locator('.life-wall img').wait_for()
    assert await page.locator('#life-gallery-title').inner_text()=='Spring exhibition'
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    await page.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'kid'}))")
    await page.reload()
    await page.locator('#world-life').click()
    assert await page.locator('#life-exhibition').count()==0
    assert await page.locator('#life-studio').count()==0
    await ctx.close()
    print('Artist Life PASS',engine.name,width)
   await b.close()
asyncio.run(main())
