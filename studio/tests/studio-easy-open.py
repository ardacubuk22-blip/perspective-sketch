import asyncio,json,time
from playwright.async_api import async_playwright,expect
BASE='http://127.0.0.1:8765/'
DRAWING='psst-project-v2'
async def verify(browser,engine):
 async def context(width=393,mode=None):
  c=await browser.new_context(viewport={'width':width,'height':851},service_workers='block',accept_downloads=True)
  await c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(BASE) else route.abort())
  if mode:
   await c.add_init_script(f"if (!localStorage.getItem('ps-proto-v1')) localStorage.setItem('ps-proto-v1',JSON.stringify({{mode:'{mode}',gemsInit:true}}));")
  return c
 c=await context(320);p=await c.new_page()
 await p.goto(BASE+'studio/')
 await expect(p.locator('#open-project-shortcut')).to_be_visible()
 assert await p.locator('.bar.top').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 await expect(p.locator('.top [data-sheet=file] .file-label')).to_be_visible()
 await c.close()
 kid=await context(mode='kid');p=await kid.new_page()
 await p.goto(BASE+'studio/')
 await expect(p.locator('#gate-h')).to_be_visible()
 await expect(p.locator('#open-project-shortcut')).to_be_hidden()
 await kid.close()
 c=await context(mode='adult');p=await c.new_page()
 p.set_default_timeout(8500)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 # Exercise the actual current homepage before the legacy Create/Projects path.
 await p.goto(BASE)
 await expect(p.locator('.cu-world')).to_be_visible()
 await expect(p.locator('.cu-primary')).to_have_text('Start drawing ↗')
 await expect(p.locator('.cu-portal')).to_have_count(6)
 assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 await p.screenshot(path=f'/tmp/world-home-current-{engine}.png')
 await p.locator('.cu-portal.cu-studio').click()
 await expect(p).to_have_url(BASE+'create/')
 await expect(p.locator('a.primary[href^="../play/surface/"]')).to_be_visible()
 await p.locator('a.primary[href="../studio/"]').click()
 await expect(p).to_have_url(BASE+'studio/')
 await expect(p.locator('#open-project-shortcut')).to_be_visible()
 await p.screenshot(path=f'/tmp/world-studio-direct-{engine}.png')
 # Retain existing coverage for the older navigation, explicitly requesting it.
 await p.goto(BASE+'?legacy-home=1')
 await p.locator('.route-primary.nav-create').click()
 await expect(p.locator('#create-open-studio')).to_be_visible()
 await p.screenshot(path=f'/tmp/world-studio-entry-create-{engine}.png')
 await p.get_by_role('button',name='My Projects',exact=True).click()
 await expect(p.get_by_role('heading',name='My Projects')).to_be_visible()
 await expect(p.locator('#my-projects-studio')).to_be_visible()
 await p.screenshot(path=f'/tmp/world-studio-entry-projects-{engine}.png')
 await p.locator('#my-projects-studio').click()
 await expect(p).to_have_url(BASE+'studio/')
 await expect(p.locator('#open-project-shortcut')).to_be_visible()
 assert await p.locator('.bar.top').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 assert not await p.locator('.sheet:not([hidden])').count()
 await p.screenshot(path=f'/tmp/world-studio-entry-ready-{engine}.png')
 async def draw(x,y):
  b=await p.locator('#view').bounding_box()
  a,b0=b['x']+b['width']*x,b['y']+b['height']*y
  await p.mouse.move(a,b0);await p.mouse.down();await p.mouse.move(a+70,b0+45,steps=8);await p.mouse.up()
 start=time.monotonic();await draw(.29,.49);await expect(p.locator('#undo')).to_be_enabled()
 print(f'{engine}: first scripted stroke after ready {time.monotonic()-start:.2f}s; not a learner study',flush=True)
 await p.locator('.top [data-sheet=file]').click()
 async with p.expect_download() as dl:await p.locator('#backup').click()
 backup=await (await dl.value).path()
 original=json.loads(backup.read_text())
 assert len(original['layers'][0]['strokes'])==1
 await p.get_by_role('button',name='Close export').click()
 await draw(.35,.54)
 # Open the old one-stroke file without replacing or silently dropping the two-stroke work.
 async def open_file(file):
  async with p.expect_file_chooser() as ch:await p.locator('#open-project-shortcut').click()
  await (await ch.value).set_files(file)
 await open_file(str(backup))
 await expect(p.locator('#save')).to_have_text('Saved in My drawings')
 await p.locator('.top [data-sheet=file]').click()
 await p.locator('#my-projects').click()
 await expect(p.locator('.project-card')).to_have_count(2)
 await expect(p.get_by_role('button',name='Previous drawing',exact=True)).to_be_enabled()
 await p.get_by_role('button',name='Previous drawing',exact=True).click()
 await expect(p.locator('#hint')).to_contain_text('Previous artwork preserved')
 await p.locator('.top [data-sheet=file]').click()
 async with p.expect_download() as dl2:await p.locator('#backup').click()
 assert len(json.loads((await (await dl2.value).path()).read_text())['layers'][0]['strokes'])==2
 await p.get_by_role('button',name='Close export').click()
 await open_file({'name':'invalid.json','mimeType':'application/json','buffer':b'{}'})
 await expect(p.locator('#hint')).to_contain_text('Nothing was changed')
 assert not errors,errors
 await c.close()
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   browser=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try:await verify(browser,engine)
   finally:await browser.close()
   print(f'{engine}: Create and My Projects routes, labelled controls, import preservation and Kids gate PASS',flush=True)
asyncio.run(main())

