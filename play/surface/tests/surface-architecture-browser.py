import os, json, asyncio
from playwright.async_api import async_playwright, expect
BASE=os.environ.get('SURFACE_URL','http://127.0.0.1:8767/play/surface/')
async def check(browser, width, height):
  page=await browser.new_page(viewport={'width':width,'height':height},has_touch=width<800)
  errors=[];page.on('pageerror', lambda e:errors.append(str(e)))
  await page.goto(BASE+'?plot=0&tpl=tower&test=1',wait_until='domcontentloaded')
  await page.wait_for_function("window.__surface && window.__surface.doc.tpl?.id === 'tower'",timeout=30000)
  await page.locator('#mode-pro').click()
  await expect(page.locator('#arch-toggle')).to_be_visible()
  await page.locator('#arch-toggle').click()
  await expect(page.locator('#arch-section')).to_have_value('tower')
  get=lambda name:page.evaluate("(n)=>window.__surface.doc.planes.find(p=>p.name===n).O[1]",name)
  before=await get('Ledge · Front'); bottom=await get('Base · Front')
  h=page.get_by_role('slider',name='Height',exact=True)
  await expect(h).to_be_visible()
  await h.scroll_into_view_if_needed()
  b=await h.bounding_box();assert b and 0<=b['x']<=width-b['width'] and 0<=b['y']<=height-b['height']
  x,y=b['x']+b['width']/2,b['y']+b['height']/2
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-48,steps=6);await page.mouse.up()
  after=await get('Ledge · Front');assert after>before+.1,(width,height,before,after)
  assert await get('Base · Front')==bottom
  await page.locator('#arch-close').click()
  await page.locator('#undo').click();assert abs(await get('Ledge · Front')-before)<.01
  await page.locator('#redo').click();assert abs(await get('Ledge · Front')-after)<.01
  await page.wait_for_timeout(500)
  await page.reload(wait_until='domcontentloaded')
  await page.wait_for_function("window.__surface && window.__surface.doc.tpl?.id === 'tower'",timeout=30000)
  assert abs(await get('Ledge · Front')-after)<.01
  assert not errors,errors
  print(f'{width}x{height}: drag, undo, redo, reload passed',flush=True)
  await page.close()
async def main():
  async with async_playwright() as p:
    browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'])
    for w,h in [(360,780),(768,1024),(1366,850)]: await check(browser,w,h)
    await browser.close()
asyncio.run(main())
