# WORLD-01 art direction checks (Claude). Real Chromium/WebKit at 320/393/768/1280.
# Guards: infrastructure only, plots empty, registry IDs untouched, light enough for low-end phones.
import asyncio, json, os, sys
from playwright.async_api import async_playwright, expect
BASE='http://127.0.0.1:8765/shared-street/'
OUT=os.environ.get('SHOT_DIR','/tmp')
WIDTHS=[(320,640),(393,851),(768,1024),(1280,800)]
ALLOWED={'g','rect','line','path','circle','ellipse','text','defs','radialGradient','stop','clipPath'}
CSP_SHOT='Refused to apply a stylesheet because its hash'
async def shot(p,errs,**kw):
 # WebKit: Playwright's screenshot styling is refused by the page's strict CSP. Verified in CI: 0 errors after load,
 # exactly one per screenshot. Drop only that message, only during the screenshot.
 n=len(errs); await p.screenshot(**kw); errs[n:]=[e for e in errs[n:] if not e.startswith(CSP_SHOT)]
async def common(p):
 bad=await p.evaluate("[...document.querySelectorAll('svg *')].map(e=>e.localName)")
 extra=set(bad)-ALLOWED; assert not extra, f'unexpected SVG elements {extra}'
 assert await p.evaluate("document.querySelectorAll('svg filter,svg image,svg foreignObject,img').length")==0
 assert await p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 assert await p.evaluate("localStorage.length+sessionStorage.length")==0
PROBE='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'"><title>probe</title></head><body><p>probe</p></body></html>'
async def harness_noise(b):
 # Same CSP, no styles at all: any console error here comes from the browser/harness, not our page.
 c=await b.new_context(); p=await c.new_page(); errs=[]
 p.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
 await p.route('**/__csp_probe.html',lambda r:r.fulfill(status=200,content_type='text/html',body=PROBE))
 await p.goto(BASE+'__csp_probe.html'); await p.wait_for_timeout(300); await c.close(); return set(errs)
async def verify(b,name):
 timings={}; noise=await harness_noise(b)
 if noise: print(name+' harness-only console noise (ignored):',sorted(noise),flush=True)
 for w,h in WIDTHS:
  c=await b.new_context(viewport={'width':w,'height':h}); p=await c.new_page(); errs=[]
  p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text+' @'+json.dumps(m.location)) if m.type=='error' and m.text not in noise else None)
  await p.goto(BASE+'world-preview.html')
  await expect(p.locator('#city [data-district]')).to_have_count(2)
  await expect(p.locator('#city [data-plot-id]')).to_have_count(12)
  ids=await p.evaluate("[...document.querySelectorAll('#city [data-plot-id]')].map(e=>e.dataset.plotId)")
  assert ids==[f'garden-street:{i}' for i in range(6)]+[f'modern-district:{i}' for i in range(6)],ids
  # Plots are blank sheets: only marks, no filled shapes beyond the sheet and its shadow.
  for pid in ids:
   shapes=await p.locator(f'[data-plot-id="{pid}"] rect').count(); assert shapes==2,(pid,shapes)
  n=await p.evaluate("document.querySelectorAll('#city *').length"); assert n<=900,n
  assert await p.evaluate("getComputedStyle(document.querySelector('#city .lamp')).display")=='none'
  await shot(p,errs,path=f'{OUT}/world-{name}-{w}-overview.png')
  await p.locator('#garden').click()
  assert await p.evaluate("document.getElementById('city').dataset.zoom")=='district'
  assert await p.evaluate("getComputedStyle(document.querySelector('#city .lamp')).display")!='none'
  await shot(p,errs,path=f'{OUT}/world-{name}-{w}-garden.png')
  await p.locator('#modern').click(); await shot(p,errs,path=f'{OUT}/world-{name}-{w}-modern.png')
  await p.locator('#all').click(); await expect(p.locator('#city')).to_have_attribute('viewBox','0 0 1200 640')
  await common(p); assert not errs,errs
  await p.goto(BASE+'world-design.html')
  await expect(p.locator('[data-board]')).to_have_count(6)
  await expect(p.locator('svg.map')).to_have_count(4)
  assert await p.locator('[data-board] [data-plot-id]').count()==0, 'sample plots must not reuse registry IDs'
  await common(p); assert not errs,errs
  await shot(p,errs,path=f'{OUT}/world-design-{name}-{w}.png',full_page=True)
  await c.close()
 if name=='chromium':
  # Low-end phone proxy: 6x CPU throttle, 393px. Time to paint the map and to switch views.
  c=await b.new_context(viewport={'width':393,'height':851}); p=await c.new_page()
  cdp=await c.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
  await p.goto(BASE+'world-preview.html')
  t=await p.evaluate("""async()=>{const m=await import('./world-art.mjs'),r=await import('./world-districts.mjs');const svg=document.getElementById('city');
   const fr=()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));let t0=performance.now();svg.innerHTML=m.paintWorld(r.WORLD,r.plotLocation);await fr();const paint=performance.now()-t0;
   const sw=[];for(const id of ['garden','modern','all','garden','all']){t0=performance.now();document.getElementById(id).click();await fr();sw.push(performance.now()-t0)}return {paint:Math.round(paint),switchMax:Math.round(Math.max(...sw))}}""")
  timings=t; print('chromium 6x-throttled 393px',json.dumps(t),flush=True)
  assert t['paint']<1000 and t['switchMax']<500,t
  await c.close()
 return timings
async def main():
 names=sys.argv[1:] or ['chromium','webkit']
 async with async_playwright() as pw:
  for n in names:
   b=await getattr(pw,n).launch()
   try: await verify(b,n)
   finally: await b.close()
   print(n+' WORLD-01 art PASS',flush=True)
asyncio.run(main())
