import os,sys
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8765/world/"
out=os.getenv("FIRST_HOUSE_CAPTURES")
with sync_playwright() as p:
 if os.getenv("FIRST_HOUSE_WEBKIT"):
    browser=p.webkit.launch()
 else:
    browser=p.chromium.launch(executable_path=os.getenv("FIRST_HOUSE_CHROME","/usr/bin/google-chrome"),args=["--no-sandbox"])
 c=browser.new_context(viewport={"width":393,"height":851},device_scale_factor=1.5,is_mobile=True,has_touch=True)
 page=c.new_page();errors=[];remote=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 from urllib.parse import urlsplit
 origin=urlsplit(base).netloc
 page.on('request',lambda r:remote.append(r.url) if r.url.startswith('http') and urlsplit(r.url).netloc!=origin else None)
 page.goto(base)
 targets=page.evaluate("""async()=> (await import(new URL('engine.mjs',location.href))).TARGETS""")
 def coords(points):
    return page.locator('#board').evaluate("(b,pts)=>pts.map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(b.getScreenCTM());return [q.x,q.y]})",points)
 def draw(points):
    page.locator('#board').scroll_into_view_if_needed()
    xy=coords(points)
    page.mouse.move(*xy[0]);page.mouse.down()
    for q in xy[1:]:page.mouse.move(*q)
    page.mouse.up()
 def chapter():return page.evaluate("JSON.parse(localStorage.getItem('ps-world-chapter-v1'))")
 def city():return page.evaluate("JSON.parse(localStorage.getItem('ps-city-builder-v3')||localStorage.getItem('ps-city-builder-v2')||localStorage.getItem('ps-city-builder-v1')||'null')")
 def lesson(id):
    page.locator('#world-missions').tap();page.locator('#play').tap()
    for j,line in enumerate(targets[id]):
     if id=='house' and j==0:line=[[x,y+(4 if 10<=i<=18 else 0)] for i,(x,y) in enumerate(line)]
     draw(line)
     assert len(chapter()[id])==j+1,(id,j,page.locator('#feedback').text_content())
 lesson('road');lesson('house')
 original=chapter()
 assert city() is None and len(original['house'])==9
 page.locator('#house-reveal-edit').tap()
 assert page.locator('#house-create-title').is_visible()
 paths=page.locator('#board > path:not(#live)')
 assert paths.count()==9
 expected=page.evaluate("""async()=>{const {houseLessonInk}=await import(new URL('first-house.mjs',location.href));return houseLessonInk(JSON.parse(localStorage.getItem('ps-world-chapter-v1')).house)}""")
 markers=page.locator('#board>path:not(#live)').evaluate_all("(paths)=>paths.map(p=>p.getAttribute('d'))")
 assert any('L' in s for s in markers)
 # Change the artwork through the UI: a roof gesture and a front window.
 page.locator('#design-tool').select_option('line')
 lx,ly=expected[0]['points'][0];rx,ry=expected[0]['points'][-1]
 fx,fy=expected[4]['points'][-1]
 peak=[(lx+rx)/2,ly-100];back=[peak[0]+(fx-rx)*.87,peak[1]+(fy-ry)*.87]
 page.get_by_role('button',name='Colour #a63f36').tap()
 for line in [[[lx,ly],peak],[peak,[rx,ry]],[peak,back],[back,[fx,fy]]]:draw(line)
 page.locator('#design-tool').select_option('rect')
 page.get_by_role('button',name='Colour #456f83').tap()
 draw([[185,346],[237,402]])
 edited=page.locator('#board>path:not(#live)').count();assert edited==14
 page.locator('#build-undo').tap();assert paths.count()==13
 page.locator('#design-redo').tap();assert paths.count()==14
 assert chapter()==original and city() is None
 if out:page.screenshot(path=out+'/first-house-edit.png',animations='disabled')
 page.locator('#build-place').tap();assert city() is None
 page.locator('#placement-cancel').tap();assert paths.count()==14
 page.locator('#build-place').tap()
 page.locator('[data-place-on="2"]').tap()
 assert list(city()['plots'])==['2']; home=city()['plots']['2']
 assert home['name']=='My first house' and home['ink'][:9]==expected and len(home['ink'])==14
 assert chapter()==original
 assert page.locator('[data-plot="2"] [data-city-art] path').count()==14
 if out:page.screenshot(path=out+'/first-house-city.png',animations='disabled')
 page.reload();assert chapter()==original and city()['plots']['2']==home
 page.locator('#expand').tap();assert page.locator('[data-plot="2"] [data-city-art] path').count()==14
 assert not errors and not remote,(errors,remote)
 print('Fresh mobile world: road → authored Architect traces → editable roof/window → explicit lot → original ink and edits survive reload. No remote publication.',flush=True)
