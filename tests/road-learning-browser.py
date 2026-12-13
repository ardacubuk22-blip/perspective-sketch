import os,sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/world/'
out=os.getenv('ROAD_CAPTURES')
with sync_playwright() as p:
 b=p.webkit.launch() if os.getenv('ROAD_WEBKIT') else p.chromium.launch(executable_path=os.getenv('ROAD_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
 for w,h,mobile in ((393,851,True),(1280,900,False)):
    ctx=b.new_context(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile)
    g=ctx.new_page();errors=[];remote=[]
    g.on('pageerror',lambda e:errors.append(str(e)))
    g.on('request',lambda r:remote.append(r.url) if r.url.startswith('http') and urlsplit(r.url).netloc!=urlsplit(base).netloc else None)
    g.goto(base)
    def line(points):
        board=g.locator('#board');board.scroll_into_view_if_needed()
        loc=board.evaluate('(s,pts)=>pts.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [q.x,q.y]})',points)
        g.mouse.move(*loc[0]);g.mouse.down()
        for a in loc[1:]:g.mouse.move(*a)
        g.mouse.up()
    def seg(a,b,n=16):return [[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n] for i in range(n+1)]
    g.locator('#world-missions').click();assert g.locator('#world-road-practice').count()==0
    g.locator('#play').click();g.locator('#road-why').click();assert g.locator('#road-why-guides').is_visible()
    assert 'parallel in real life' in g.locator('#road-why-text').inner_text()
    roads=g.evaluate("async()=> (await import(new URL('engine.mjs',location.href))).TARGETS.road")
    for road in roads:line(road)
    state=g.evaluate("()=>({chapter:localStorage.getItem('ps-world-chapter-v1'),city:localStorage.getItem('ps-city-builder-v3')})")
    assert state['chapter'] and not state['city']
    g.locator('#world-missions').click();g.locator('#world-road-practice').click()
    g.locator('[data-road-choice=A]').focus();g.keyboard.press('Enter');assert 'Not quite' in g.locator('#road-check-feedback').inner_text()
    g.locator('[data-road-choice=B]').click();assert 'Draw a new lane' in g.locator('#road-check-title').inner_text()
    if out and mobile:g.screenshot(path=out+'/road-before-attempt.png',animations='disabled')
    a=[225,342];v=[362,132]
    line(seg(a,[285,250]));assert 'too early' in g.locator('#road-check-feedback').inner_text()
    line(seg(a,[244,240])+seg([244,240],v));assert 'straighter' in g.locator('#road-check-feedback').inner_text()
    line(seg(a,v));assert 'without tracing' in g.locator('#road-check-title').inner_text()
    if out and mobile:g.screenshot(path=out+'/road-transfer-pass.png',animations='disabled')
    g.locator('#road-check-next').click();g.locator('#road-check-hint').click();g.locator('[data-road-choice=C]').click()
    line(seg([417,347],[271,151]));assert 'with a hint' in g.locator('#road-check-title').inner_text()
    assert g.evaluate("()=>({chapter:localStorage.getItem('ps-world-chapter-v1'),city:localStorage.getItem('ps-city-builder-v3')})")==state
    g.locator('#road-check-back').click()
    assert g.locator('#expand').is_visible() and not errors and not remote, (errors,remote)
    ctx.close()
    print(w,'guided road, choice, independent line, actionable retry, hints, unchanged progress',flush=True)
