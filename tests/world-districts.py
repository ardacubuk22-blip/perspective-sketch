import asyncio,os
from playwright.async_api import async_playwright,expect
async def main():
 async with async_playwright() as pw:
  for name in ['chromium','webkit']:
   b=await getattr(pw,name).launch()
   for w,h in [(320,640),(393,851),(768,1024),(1280,800)]:
    p=await b.new_page(viewport={'width':w,'height':h})
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    await p.goto('http://127.0.0.1:8765/shared-street/world-preview.html')
    await expect(p.locator('#city [data-district]')).to_have_count(2)
    await expect(p.locator('[data-plot-id]')).to_have_count(12)
    await p.screenshot(path=f'/tmp/world-district-{name}-{w}-overview.png',full_page=True)
    await p.locator('#garden').click();await expect(p.locator('#enter')).to_be_visible()
    await expect(p.locator('#enter')).to_have_attribute('href','./index.html')
    await p.locator('#modern').click();await expect(p.locator('#enter')).to_be_hidden()
    await expect(p.locator('#state')).to_have_text('PLANNED · NOT OPEN')
    await p.locator('#floor').fill('13');await p.locator('#check').click()
    await expect(p.locator('#result')).to_contain_text('1 to 12')
    await p.locator('#floor').fill('12');await p.locator('#check').click()
    await expect(p.locator('#result')).to_contain_text('Not a building approval')
    await p.screenshot(path=f'/tmp/world-district-{name}-{w}-modern.png',full_page=True)
    await p.locator('#all').click();await expect(p.locator('#city')).to_have_attribute('viewBox','0 0 1200 640')
    assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert await p.evaluate('localStorage.length+sessionStorage.length')==0
    assert not errors,errors
    await p.close()
   await b.close()
   print(name+' district preview PASS',flush=True)
asyncio.run(main())
