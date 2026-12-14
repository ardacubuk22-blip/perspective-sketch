import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   b=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   for mode in ['fresh','adult','kid']:
    c=await b.new_context(viewport={'width':393,'height':851},service_workers='block')
    await c.route('**/*',lambda route: route.continue_() if route.request.url.startswith('http://127.0.0.1:8765') else route.abort())
    await c.add_init_script("Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{localService:true,lang:'en-US'}],speak:u=>window.__welcomeSpoken=u.text,cancel:()=>window.__welcomeStopped=true}});window.SpeechSynthesisUtterance=class {constructor(t){this.text=t}};")
    if mode!='fresh':
     await c.add_init_script(f"if (!localStorage.getItem('ps-proto-v1')) localStorage.setItem('ps-proto-v1', JSON.stringify({{mode:'{mode}',gemsInit:true}}));")
    pg=await c.new_page()
    await pg.goto('http://127.0.0.1:8765/?legacy-home=1')
    await pg.locator('#app').wait_for()
    if mode=='kid':
     await pg.wait_for_function("document.body.classList.contains('kid')")
     assert await pg.locator('#ps-enter-world').count()==0
     assert await pg.locator('#ps-shared-street').count()==0
    else:
     await pg.locator('#ps-enter-world').wait_for()
     assert await pg.locator('#ps-shared-street').count()==0
     await pg.goto('http://127.0.0.1:8765/?legacy-home=1&pilot=1')
     await pg.locator('#ps-shared-street').wait_for()
     assert await pg.locator('#ps-shared-street').get_attribute('href')=='shared-street/'
     await pg.goto('http://127.0.0.1:8765/?legacy-home=1')
     await pg.locator('#ps-enter-world').wait_for()
     assert await pg.locator('#ps-shared-street').count()==0
     await pg.screenshot(path=f'/tmp/world-entry-v18-{engine}-{mode}.png')
     assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
     before=await pg.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1')||'{}').mode||null")
     await pg.locator('#ps-enter-world').click();await pg.locator('#play').wait_for(state='attached')
     assert '/world/' in pg.url
     assert before==await pg.evaluate("JSON.parse(localStorage.getItem('ps-proto-v1')||'{}').mode||null")
     assert not await pg.evaluate("!!window.__welcomeSpoken")
     assert await pg.get_by_role('button',name='Delara, World guide').locator('svg').is_visible()
     await pg.locator('#world-welcome').click()
     await pg.locator('#welcome-dialog').wait_for()
     assert 'Delara' in await pg.evaluate("window.__welcomeSpoken")
     assert await pg.locator('#welcome-dialog[data-speaking]').count()==1
     await pg.emulate_media(reduced_motion='reduce')
     assert await pg.locator('#welcome-dialog .delara-mouth').evaluate('e=>getComputedStyle(e).animationName')=='none'
     await pg.screenshot(path=f'/tmp/world-welcome-{engine}-{mode}.png')
     await pg.locator('#welcome-close').click()
     assert await pg.evaluate("window.__welcomeStopped")
     assert await pg.locator('#welcome-dialog').is_hidden()
     assert await pg.locator('#world-welcome').evaluate('e=>e===document.activeElement')
     await pg.locator('#world-missions').click()
     await pg.locator('.brief').get_by_text('Delara · Studio mentor').wait_for()
     assert 'A road for your district' in (await pg.locator('.brief').inner_text())
     await pg.locator('#play').click();await pg.locator('#board').wait_for()
     await pg.goto('http://127.0.0.1:8765/?classic=1')
     await pg.wait_for_function("document.body.dataset.screen")
     assert await pg.locator('#ps-enter-world').count()==0
    await c.close();print('World entry PASS',engine,mode)
   await b.close()
asyncio.run(main())
