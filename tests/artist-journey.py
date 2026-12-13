import asyncio, json
from playwright.async_api import async_playwright, expect
BASE='http://127.0.0.1:8765/'
async def verify(browser,engine):
 for mode,goal in [('adult','general'),('adult','architecture'),('adult','vehicle'),('kid','general')]:
  c=await browser.new_context(viewport={'width':393,'height':851},service_workers='block')
  await c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(BASE) else route.abort())
  seed={'mode':mode,'learningGoal':goal,'foundation':{'adult':5,'kid':5},'done':{'box1':True,'road':True},'gemsInit':True,'firstDone':True,'drawMode':'paper'}
  await c.add_init_script("if(!localStorage.getItem('ps-proto-v1'))localStorage.setItem('ps-proto-v1',"+json.dumps(json.dumps(seed))+");")
  p=await c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  await p.goto(BASE if goal=='architecture' else BASE+'?classic=1')
  panel=p.locator('#artist-journey')
  if mode=='kid':
   await expect(p.locator('#aj-skill-check')).to_have_count(0)
   await expect(panel).to_have_count(0)
   await expect(p.locator('[data-act=ajchoose]')).to_have_count(0)
  elif goal=='vehicle':
   await expect(panel).to_have_count(0)
   await expect(p.get_by_text('Explore a specialist path',exact=True)).to_be_visible()
   assert await p.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1')).learningGoal")=='vehicle'
  else:
   await expect(panel).to_be_visible()
   await expect(p.locator('#aj-skill-check')).to_have_attribute('href','./learning/assessment-preview.html')
   await expect(panel.locator('h2')).to_have_text('Architect' if goal=='architecture' else 'Sketch Artist')
   await expect(panel).to_contain_text('1 / 5 lessons completed')
   await expect(panel.locator('.btn.primary')).to_contain_text('Your first room' if goal=='architecture' else 'Box in two-point')
   await p.screenshot(path=f'/tmp/world-artist-journey-{engine}-{goal}.png',full_page=True)
   await panel.locator('summary').click()
   await expect(panel.locator('ol li')).to_have_count(5)
   other='general' if goal=='architecture' else 'architecture'
   await panel.locator(f'[data-goal={other}]').click()
   await expect(panel.locator('h2')).to_have_text('Sketch Artist' if other=='general' else 'Architect')
   await p.reload()
   await expect(panel.locator('h2')).to_have_text('Sketch Artist' if other=='general' else 'Architect')
   data=await p.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1'))")
   assert data['done']['box1'] and data['done']['road']
   assert data['learningGoal']==other
   await panel.locator('summary').click()
   await panel.locator('[data-act=ajmemory]').click()
   assert await p.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1')).artistPaperEnabled") is True
   await panel.locator('.btn.primary').click()
   await expect(panel).to_have_count(0)
   assert await p.locator('body').get_attribute('data-screen')=='lesson'
   await p.locator('[data-act=next]').click()
   await expect(p.locator('.lnum')).to_contain_text('2/')
   await p.locator('[data-act=close]').click()
   await expect(panel.locator('.btn.primary')).to_contain_text('Resume paper · Step 2')
   await p.reload()
   await expect(panel.locator('.btn.primary')).to_contain_text('Resume paper · Step 2')
   await p.locator('[data-act=ajresume]').click()
   await expect(p.locator('.lnum')).to_contain_text('2/')
   await p.locator('[data-act=prev]').click()
   await expect(p.locator('.lnum')).to_contain_text('1/')
   await p.locator('[data-act=close]').click()
   await expect(panel.locator('[data-act=ajresume]')).to_have_count(0)
   # Screen -> paper must restore the opt-in checkpoint flag (real UI).
   await panel.locator('.btn.primary').click()
   await p.locator('[data-act=trace]').click()
   await p.locator('[data-act=trmenu]').click()
   await p.locator('[data-act=trpaper]').click()
   await expect(p.locator('.lnum')).to_contain_text('1/')
   await p.locator('[data-act=next]').click()
   await expect(p.locator('.lnum')).to_contain_text('2/')
   await p.locator('[data-act=close]').click()
   await expect(panel.locator('.btn.primary')).to_contain_text('Resume paper · Step 2')
   await p.reload()
   await expect(panel.locator('.btn.primary')).to_contain_text('Resume paper · Step 2')
   # A corrupt checkpoint must not skip steps or change completion.
   await p.evaluate("let s=JSON.parse(localStorage.getItem('ps-proto-v1'));s.artistPaperV1={room:999,box2:-1};localStorage.setItem('ps-proto-v1',JSON.stringify(s))")
   await p.reload()
   await expect(panel.locator('[data-act=ajresume]')).to_have_count(0)
   data=await p.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1'))")
   assert data['done']==seed['done']
   await panel.locator('summary').click()
   await panel.locator('[data-act=ajmemory]').click()
   data=await p.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1'))")
   assert data['artistPaperEnabled'] is False and 'artistPaperV1' not in data

  assert not errors,errors
  await c.close()
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   browser=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try:await verify(browser,engine)
   finally:await browser.close()
   print(engine+': specialist selection, resume, preserved progress, paper lesson and child gate PASS',flush=True)
asyncio.run(main())
