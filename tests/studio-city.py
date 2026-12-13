import asyncio
import os
from playwright.async_api import async_playwright, expect

URL=os.environ.get('WORLD_URL','http://127.0.0.1:8765/world/')
async def exercise(browser, engine):
 pg=await browser.new_page(viewport={'width':393,'height':851})
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 async def choose(i):
  await pg.locator('#city-plot-menu summary').click()
  await pg.locator(f'[data-plot-choice="{i}"]').click()
 async def studio(i):
  await choose(i);await pg.locator('#city-plot-studio').click()
  await expect(pg.locator('#city-send-shortcut')).to_contain_text('plot '+str(i+1))
 async def toggle_layer():
  await pg.locator('[data-sheet=layers]').click()
  await pg.locator('#layer-add').click()
  await pg.get_by_role('button',name='Close layers').click()
 async def draw_lines(paths):
  r=await pg.locator('#view').bounding_box()
  for xy in paths:
   x,y=xy[0];await pg.mouse.move(r['x']+x*r['width'],r['y']+y*r['height']);await pg.mouse.down()
   for x,y in xy[1:]:
    await pg.mouse.move(r['x']+x*r['width'],r['y']+y*r['height'],steps=4)
   await pg.mouse.up()
 async def place(i,name):
  await pg.locator('#city-send-shortcut').click()
  await pg.locator('#build-name').fill(name)
  await pg.locator('#build-place').click()
  await pg.locator(f'[data-place-on="{i}"]').click()
  await expect(pg.locator(f'[data-plot="{i}"] image')).to_have_count(1)
 async def plots():
  return await pg.evaluate("JSON.parse(localStorage.getItem('ps-city-builder-v3')||localStorage.getItem('ps-city-builder-v2')||localStorage.getItem('ps-city-builder-v1')).plots")
 async def original(id):
  return await pg.evaluate("""async id=>{const {openLibrary}=await import('/studio/studio-library.mjs');
   const db=await openLibrary();try{return JSON.parse((await db.read(id)).raw)}finally{db.close()}}""",id)
 await pg.goto(URL);await pg.locator('#expand').click();await studio(0)
 await pg.locator('[data-sheet=persp]').click();await pg.locator('[data-mode="2"]').click()
 await pg.get_by_role('button',name='Close perspective').click()
 assist=pg.locator('.bar.bottom [data-toggle=assist]')
 if await assist.get_attribute('aria-pressed')=='true': await assist.click()
 await pg.locator('[data-tool=pen]').click()
 # A two-point house built with real UI strokes. The corner, wing edges and
 # repeated windows use the same recession ratios. No writes into app state.
 main=[[(.19,.46),(.50,.51),(.81,.45)],[(.19,.46),(.19,.65),(.50,.73),(.81,.64),(.81,.45)],
       [(.50,.51),(.50,.73)],[(.19,.46),(.40,.39),(.70,.37),(.81,.45)],
       [(.50,.51),(.70,.37)],[(.19,.49),(.50,.55),(.81,.48)]]
 await draw_lines(main)
 await toggle_layer()
 details=[]
 for i in range(3):
  x=.24+i*.075;y=.535+i*.014;b=.58+i*.015
  details += [[(x,y),(x+.045,y+.009),(x+.045,b+.009),(x,b),(x,y)],[(x+.022,y+.004),(x+.022,b+.004)]]
 for i in range(2):
  x=.60+i*.092;y=.55-i*.019;b=.61-i*.023
  details += [[(x,y),(x+.065,y-.014),(x+.065,b-.016),(x,b),(x,y)],[(x,y+.024),(x+.065,y+.01)]]
 details += [[(.54,.718),(.54,.616),(.588,.605),(.588,.704)],[(.54,.665),(.588,.652)],
             [(.15,.649),(.50,.762),(.852,.644)],[(.15,.669),(.50,.783),(.852,.666)]]
 await draw_lines(details)
 await toggle_layer()
 hatch=[[(.205+i*.017,.659+i*.005),(.218+i*.017,.671+i*.005)] for i in range(10)]
 await draw_lines(hatch)
 await expect(pg.locator('#undo')).to_be_enabled()
 await pg.screenshot(path=f'/tmp/world-layered-house-{engine}.png')
 await place(0,'Corner House')
 toast=await pg.locator('.map-toast').bounding_box(); tabs=await pg.locator('.city-district-tools').bounding_box()
 assert toast['y']>=tabs['y']+tabs['height'],(toast,tabs)
 await choose(0)
 await pg.screenshot(path=f'/tmp/world-layered-house-city-{engine}.png')
 a=(await plots())['0'];a_state=await original(a['project'])
 assert a_state['geometry']['mode']==2 and len(a_state['layers'])==3
 assert [len(l['strokes']) for l in a_state['layers']]==[len(main),len(details),len(hatch)]
 await studio(1)
 await draw_lines([[(.21,.61),(.49,.41),(.76,.60),(.45,.69),(.21,.61)]])
 await place(1,'The Pavilion')
 b=(await plots())['1'];b_state=await original(b['project'])
 assert b['project']!=a['project'] and len(b_state['layers'])==1
 await pg.reload();await pg.locator('#expand').click();await studio(0)
 assert a['project'] in pg.url
 await pg.locator('[data-sheet=layers]').click()
 await expect(pg.locator('#layer-list .name')).to_have_count(3)
 await pg.screenshot(path=f'/tmp/world-layered-house-reopened-{engine}.png')
 await pg.get_by_role('button',name='Close layers').click()
 await draw_lines([[(.46,.754),(.49,.764),(.51,.760)]])
 await place(0,'Corner House')
 after=await plots()
 assert after['0']['project']==a['project'] and after['0']['image']!=a['image']
 assert after['1']==b and await original(b['project'])==b_state
 new_a=await original(a['project'])
 assert new_a['layers'][:2]==a_state['layers'][:2]
 assert len(new_a['layers'][2]['strokes'])==len(hatch)+1
 await choose(0);await pg.locator('#city-plot-edit').click();await pg.locator('#build-move').click()
 await pg.locator('[data-place-on="5"]').click()
 await studio(5);assert a['project'] in pg.url
 # Missing local original fails closed rather than booting another drawing.
 await pg.evaluate("""async id=>{const q=indexedDB.open('psst-library-v1',1);
  await new Promise((resolve,reject)=>{q.onerror=reject;q.onsuccess=()=>{const db=q.result,t=db.transaction('projects','readwrite');
  t.objectStore('projects').delete(id);t.onerror=reject;t.oncomplete=()=>{db.close();resolve()}}})}""",a['project'])
 await pg.reload()
 await expect(pg.locator('#city-back-shortcut')).to_be_visible()
 await expect(pg.locator('#city-send-shortcut')).to_be_hidden()
 await pg.locator('#city-back-shortcut').click()
 await expect(pg.locator('[data-plot="5"] image')).to_have_count(1)
 await pg.evaluate("localStorage.setItem('ps-proto-v1',JSON.stringify({mode:'kid'}))")
 await pg.goto(URL);await pg.locator('#expand').click();await choose(5)
 await expect(pg.locator('#city-plot-studio')).to_be_hidden()
 await expect(pg.locator('#city-plot-edit')).to_be_visible()
 assert await pg.evaluate("localStorage.getItem('psst-project-v2')===null")
 assert not errors,errors
 await pg.close()

async def main():
 async with async_playwright() as p:
  for engine in os.environ.get('WORLD_ENGINES','chromium,webkit').split(','):
   b=await (p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try: await exercise(b,engine)
   finally: await b.close()
   print('Independent layered city projects PASS',engine)

asyncio.run(main())
