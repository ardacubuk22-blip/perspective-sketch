import asyncio
from playwright.async_api import async_playwright
BASE='http://127.0.0.1:8765/'
async def main():
 async with async_playwright() as p:
  for browser in [p.chromium,p.webkit]:
   b=await browser.launch()
   for width,height in [(393,851),(1440,900)]:
    c=await b.new_context(viewport={'width':width,'height':height},service_workers='block',reduced_motion='reduce')
    await c.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    pg=await c.new_page()
    await pg.goto(BASE)
    await pg.evaluate("""async()=>{
     localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'adult',gemsInit:true}));
     const {createLayerStudio}=await import('/studio/studio-layers.mjs');
     const {openLibrary,record}=await import('/studio/studio-library.mjs');
     const s=createLayerStudio({width:1200,height:1600,largeProject:true});
     s.begin(9,{x:100,y:100,pressure:.5});s.end(9,{x:200,y:200,pressure:.5});
     const lib=await openLibrary();
     await lib.create([record('p-0000000000000001','Older drawing',JSON.stringify(s.snapshot().project),1),record('p-0000000000000002','My live drawing',JSON.stringify(s.snapshot().project),2)]);lib.close();
     const {fresh,place,KEY}=await import('/world/builder.mjs');
     const city=place(fresh(),0,'My first building',[{color:'#263d40',width:7,points:[[10,20],[100,100],[100,20]]}]);
     localStorage.setItem(KEY,JSON.stringify(city));
    }""")
    await pg.reload()
    await pg.locator('.cu-portal[data-route=resume]').wait_for()
    await pg.locator('.cu-gallery img').wait_for()
    await pg.locator('.cu-city .metro-map').wait_for()
    assert '1 buildings' in await pg.locator('.cu-city').inner_text()
    assert '2 Studio drawings' in await pg.locator('.cu-gallery').inner_text()
    assert 'My live drawing' in await pg.locator('.cu-studio').inner_text()
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert await pg.locator('.cu-city [tabindex]').count()==0
    await pg.screenshot(path=f'/tmp/cu-live-{browser.name}-{width}.png',full_page=True)
    await pg.locator('.cu-portal[data-route=resume]').click()
    await pg.wait_for_url('**/studio/')
    assert await pg.evaluate("sessionStorage.getItem('psst-library-active-v1')")=='p-0000000000000002'
    await pg.goto(BASE)
    await pg.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'kid',gemsInit:true}))")
    await pg.reload()
    assert await pg.locator('.cu-portal').count()==0
    await c.close()
    print('Living Universe PASS',browser.name,width)
   await b.close()
asyncio.run(main())
