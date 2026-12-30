"""Independent Studio entry/reference check for Chromium + WebKit.
The separate World workflow retains its full homepage/navigation regression.
"""
import asyncio,base64
from playwright.async_api import async_playwright,expect
BASE='http://127.0.0.1:8765/'
async def verify(browser,engine):
 c=await browser.new_context(viewport={'width':320,'height':851},service_workers='block')
 await c.route('**/*',lambda route:route.continue_() if route.request.url.startswith((BASE,'blob:'+BASE,'data:')) else route.abort())
 p=await c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 await p.goto(BASE+'studio/?test&page=auto');await p.wait_for_function('!!window.__studio')
 await expect(p.locator('#open-project-shortcut')).to_be_visible()
 await expect(p.locator('.top [data-sheet=file] .file-label')).to_be_visible()
 await expect(p.locator('#focus-canvas')).to_be_visible()
 assert await p.locator('.bar.top').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 await p.locator('#open-project-shortcut').click()
 await expect(p.locator('#project-list')).to_be_visible()
 await p.locator('#sheet-file [data-close]').click()
 await p.locator('.bottom [data-sheet=tools]').click()
 await p.locator('#reference-panel summary').click()
 png=await p.evaluate("""()=>{const c=document.createElement('canvas');c.width=300;c.height=240;const g=c.getContext('2d');g.fillStyle='#cf4040';g.fillRect(0,0,300,240);return c.toDataURL('image/png').split(',')[1]}""")
 await p.locator('#ref-file').set_input_files({'name':'plan.png','mimeType':'image/png','buffer':base64.b64decode(png)})
 try:await expect(p.locator('#ref-status')).to_have_text('Visible')
 except Exception:
  print(engine+' import diagnostic: '+await p.locator('#hint').inner_text(),flush=True)
  raise
 assert await p.evaluate("""()=>{const r=__studio.studio.snapshot().project.reference;return r.pixelWidth===300&&!r.includeInExport}""")
 await p.locator('#ref-toggle').click()
 await expect(p.locator('#ref-status')).to_have_text('Hidden')
 assert not errors,errors
 await c.close()
 print(engine+': 320px Studio project access, focus, labelled export and actual reference import PASS',flush=True)
async def main():
 async with async_playwright() as p:
  for engine in ['chromium','webkit']:
   browser=await (p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']) if engine=='chromium' else p.webkit.launch())
   try:await verify(browser,engine)
   finally:await browser.close()
asyncio.run(main())
