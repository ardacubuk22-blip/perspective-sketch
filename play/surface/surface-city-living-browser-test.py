import os,shutil
from playwright.sync_api import sync_playwright
CHROME=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
URL='http://127.0.0.1:8765/play/surface/?city=1&people=off&enter=off&hud=full'
with sync_playwright() as p:
    args={'args':['--no-sandbox','--disable-webgl']}
    if CHROME:args['executable_path']=CHROME
    b=p.chromium.launch(**args)
    for w,h in [(393,851),(1280,860)]:
      ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<600)
      pg=ctx.new_page();errors=[];pg.on('pageerror',lambda x:errors.append(str(x)))
      pg.goto(URL,wait_until='domcontentloaded')
      btn=pg.get_by_role('button',name='City life and commissions');btn.wait_for(timeout=60000)
      pg.wait_for_timeout(2400);btn.click();d=pg.get_by_role('dialog',name='City life');d.wait_for()
      d.get_by_role('button',name='Rain',exact=True).click();assert pg.locator('.living-weather').is_visible()
      d.get_by_role('button',name='Sunset').click();assert pg.locator('.living-atmos').evaluate("(e)=>e.classList.contains('sunset')")
      pg.screenshot(path=f'/tmp/living-{w}-board.png')
      d.get_by_role('button',name='Accept commission').first.click();d.get_by_role('button',name='Travel to Artist Avenue').click()
      pg.wait_for_timeout(1500);pg.screenshot(path=f'/tmp/living-{w}-weather.png');btn.click()
      d.get_by_role('button',name='Start commissioned sketch').click()
      sk=pg.get_by_role('dialog',name='The Avenue Café');sk.wait_for();c=sk.get_by_label('Drawing canvas');pg.wait_for_function("document.querySelector('.ex-paper canvas').getBoundingClientRect().width>30")
      box=c.bounding_box()
      for offset in (0.1,0.3):
        x,y=box['x']+box['width']*offset,box['y']+box['height']*.3
        pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(x+box['width']*.4,y+box['height']*.35,steps=26);pg.mouse.up()
      sk.get_by_role('button',name='Save sketch').click();assert pg.evaluate("JSON.parse(localStorage.getItem('ps-city-living-v1')).done.includes('avenue')");assert pg.evaluate("JSON.parse(localStorage.getItem('ps-city-sketchbook-v1'))[0].title")=='The Avenue Café'
      sk.get_by_role('button',name='Close').click();btn.click();assert d.get_by_text('45 C',exact=True).is_visible()
      pg.reload(wait_until='domcontentloaded');btn.click(timeout=60000);assert d.get_by_text('45 C',exact=True).is_visible();assert not errors,errors
      ctx.close();print(f'Living city {w} passed')
    b.close()
