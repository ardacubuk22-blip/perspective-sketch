from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8765/'
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for w,h in [(320,700),(360,780),(768,1024),(1024,768),(667,375),(1366,850)]:
  c=b.new_context(viewport={'width':w,'height':h},service_workers='block')
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'studio/?test&page=auto',wait_until='domcontentloaded')
  page.wait_for_function('!!window.__studio')
  assert page.locator('.bottom [data-tool=pencil]').is_visible()
  assert page.locator('#stylus-settings').is_visible()
  assert page.locator('#focus-canvas').is_visible()
  layout=page.evaluate("""()=>{const a=document.querySelector('.app').getBoundingClientRect(),v=document.querySelector('#view').getBoundingClientRect(),bottom=document.querySelector('.bar.bottom').getBoundingClientRect(),p=__studio.studio.snapshot().project,t=__studio.V();return {appBottom:a.bottom,viewport:visualViewport.height,barBottom:bottom.bottom,canvas:v.height,occupancy:Math.min(p.width*t.a/v.width,p.height*t.d/v.height),overflow:document.documentElement.scrollWidth>innerWidth+1}}""")
  assert layout['appBottom']<=layout['viewport']+2 and layout['barBottom']<=layout['viewport']+2,layout
  assert not layout['overflow'],layout
  assert page.locator('.bar.bottom').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  assert page.locator('.bar.top').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  assert layout['occupancy']>.9,layout
  page.locator('.bottom [data-tool=eraser]').click()
  page.locator('.bottom [data-sheet=brush]').click()
  assert page.locator('#sheet-brush').is_visible()
  page.locator('#sheet-brush [data-close]').click()
  page.locator('#stylus-settings').click()
  assert page.locator('#f-curve').is_visible()
  page.locator('#sheet-brush [data-close]').click()
  before=page.locator('#view').bounding_box()['height']
  page.locator('#focus-canvas').click()
  page.wait_for_function("document.querySelector('.app').classList.contains('clean')")
  assert page.locator('#view').bounding_box()['height']>before
  page.locator('#clean-show').click()
  page.wait_for_function("!document.querySelector('.app').classList.contains('clean')")
  page.evaluate("""()=>{__studio.prefs.fingerDraw=false;__studio.prefs.penPolicySet=true;__studio.prefs.sense=50;const v=document.querySelector('#view'),r=v.getBoundingClientRect(),x=r.left+r.width*.4,y=r.top+r.height*.43;const emit=(type,id,kind,dx,dy,pressure)=>v.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:kind,clientX:x+dx,clientY:y+dy,pressure,bubbles:true,button:0,buttons:type==='pointerup'?0:1}));emit('pointerdown',1,'touch',-8,20,.5);emit('pointerdown',2,'pen',0,0,.025);emit('pointermove',2,'pen',14,5,.09);emit('pointermove',2,'pen',30,9,.8);emit('pointerup',2,'pen',42,12,0);emit('pointerup',1,'touch',-8,20,0)}""")
  result=page.evaluate("""()=>{const s=__studio.studio.snapshot().project.layers.flatMap(l=>l.strokes),raw=s.at(-1)?.raw||[];return {count:s.length,pressure:raw.map(p=>p.pressure)}}""")
  assert result['count']==1 and min(result['pressure'])<.1 and max(result['pressure'])>.7,result
  assert not errors,errors
  page.screenshot(path=f'/tmp/studio-workspace-{w}-{h}.png')
  print(w,h,'PASS',layout)
  c.close()
 b.close()
