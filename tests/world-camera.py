import asyncio
from playwright.async_api import async_playwright,expect
async def main():
 async with async_playwright() as pw:
  for name in ['chromium','webkit']:
   b=await getattr(pw,name).launch()
   for w,h in [(393,851),(1280,800)]:
    p=await b.new_page(viewport={'width':w,'height':h})
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    await p.goto('http://127.0.0.1:8765/shared-street/world-preview.html')
    s=p.locator('#city');before=await s.get_attribute('viewBox')
    await p.locator('#camera-in').click();assert await s.get_attribute('viewBox')!=before
    await p.locator('#camera-in').click();await expect(s).to_have_attribute('data-zoom','district')
    await p.locator('#camera-in').click();await p.locator('#camera-in').click();await p.locator('#camera-in').click();await expect(s).to_have_attribute('data-zoom','street')
    await p.locator('#camera-rotate').click();await expect(p.locator('[data-camera-scene]')).to_have_attribute('transform',__import__('re').compile(r'rotate\(90 '))
    await s.scroll_into_view_if_needed();bb=await s.bounding_box();x=bb['x']+bb['width']/2;y=bb['y']+bb['height']/2
    old=await s.get_attribute('viewBox');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+35,y+20,steps=8);await p.mouse.up();assert old!=await s.get_attribute('viewBox')
    old=await s.get_attribute('viewBox');await s.focus();await p.keyboard.press('ArrowLeft');assert old!=await s.get_attribute('viewBox')
    await p.mouse.move(x,y);old=await s.get_attribute('viewBox');await p.mouse.wheel(0,-100);await p.wait_for_timeout(150);assert old!=await s.get_attribute('viewBox')
    await p.screenshot(path=f'/tmp/world-district-camera-{name}-{w}.png',full_page=True)
    await p.locator('#camera-reset').click();await expect(s).to_have_attribute('viewBox','0 0 1200 640')
    await expect(s.locator('[data-plot-id]')).to_have_count(12);assert not errors,errors
    assert await p.evaluate('localStorage.length+sessionStorage.length')==0
    await p.close()
   await b.close()
   print(name+' camera PASS',flush=True)
asyncio.run(main())
