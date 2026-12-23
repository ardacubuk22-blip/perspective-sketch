# Leaving saves the drawing and the next visit opens a clean page; zoom strip; one brush button; finger sensitivity.
from playwright.sync_api import sync_playwright
U='http://localhost:8765/studio/?test&fresh&page=auto&sense'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for w,h in [(320,640),(360,740),(393,776),(1280,900)]:
    c=b.new_context(viewport={'width':w,'height':h});pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));J=pg.evaluate
    go=lambda u=U:(pg.goto(u),pg.wait_for_function('window.__studio'),pg.wait_for_timeout(250))
    def draw(pts,steps=6):
      q=[J('([x,y])=>__studio.toClient(x,y)',list(a)) for a in pts];pg.mouse.move(*q[0]);pg.mouse.down()
      for a in q[1:]:pg.mouse.move(*a,steps=steps)
      pg.mouse.up()
    n=lambda:J('__studio.studio.snapshot().project.layers.flatMap(l=>l.strokes).length')
    lib=lambda:J("""async()=>{const {openLibrary}=await import('./studio-library.mjs');const l=await openLibrary(),r=await l.list(),o=[];for(const x of r)o.push(JSON.parse((await l.read(x.id)).raw).layers.flatMap(l=>l.strokes).length);l.close();return o}""")
    go();assert n()==0 and lib()==[]
    draw([(200,300),(900,700)]);draw([(200,700),(900,300)])
    pg.goto('http://localhost:8765/studio-hub/')                       # leave at once, before the 0.5 s autosave
    go();assert n()==0,(w,'new page');assert lib()==[2],(w,lib())
    draw([(200,300),(900,700)]);pg.wait_for_timeout(700);pg.reload();pg.wait_for_function('window.__studio');pg.wait_for_timeout(200);assert n()==1,(w,'reload continues')
    if pg.locator('#new-page').is_visible():pg.locator('#new-page').click()
    else:J('document.getElementById("new-page").click()')
    pg.wait_for_timeout(400);assert n()==0 and sorted(lib())==[1,2],(w,lib())
    J('document.getElementById("new-page").click()');pg.wait_for_timeout(200);assert len(lib())==2,'no blank drawings'
    # open an old one, change it, leave through the back button: saved in place
    pg.locator('#open-project-shortcut').click();pg.locator('.project-open').first.click();pg.wait_for_timeout(500);k=n();assert k in(1,2)
    draw([(300,1000),(800,1100)]);pg.locator('a.home').click();pg.wait_for_timeout(700);go();assert n()==0 and sorted(lib())==sorted([k+1,3-k]),(w,lib())
    # finger/mouse feel: fast strokes are lighter than slow ones, 0 is even
    J('document.querySelector(".bottom [data-tool=pencil]").click()')
    a=J('([x,y])=>__studio.toClient(x,y)',[200,400]);z=J('([x,y])=>__studio.toClient(x,y)',[1000,400])
    def stroke(ms):
      pg.mouse.move(*a);pg.mouse.down()
      for i in range(1,21):pg.mouse.move(a[0]+(z[0]-a[0])*i/20,a[1]);pg.wait_for_timeout(ms)
      pg.mouse.up();return J('(()=>{const s=__studio.studio.snapshot().project.layers[0].strokes.at(-1).points;return s[s.length-3].pressure})()')
    slow,fast=stroke(40),stroke(0);assert slow>fast+.06,(w,slow,fast);J('__studio.prefs.sense=0');assert abs(stroke(0)-.5)<1e-6;J('__studio.prefs.sense=50')
    # zoom strip, never loses the page
    pg.locator('#zoom-chip').click();pg.locator('#zoom-in').click();pg.locator('#zoom-in').click();assert int(pg.locator('#zoom-chip').inner_text()[:-1])>180
    pg.mouse.move(w/2,h/2)
    for _ in range(30):pg.mouse.wheel(900,900)
    pg.wait_for_timeout(250);q=J('[__studio.toClient(0,0),__studio.toClient(...(({width:w,height:h})=>[w,h])(__studio.studio.snapshot().project))]');assert q[1][0]>40 and q[1][1]>80,(w,q)
    pg.locator('#zoom-fit').click();assert pg.locator('#zoom-chip').inner_text()=='100%';pg.locator('#zoom-chip').click()
    # layout
    for s in ('.top','.bottom'):
      r=J('s=>[...document.querySelectorAll(s+" button,"+s+" a")].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return [r.left,r.right,r.width,r.height,b.id||b.ariaLabel]})',s)
      assert min(x[0] for x in r)>=0 and max(x[1] for x in r)<=w+.5 and min(x[2] for x in r)>=43.9 and min(x[3] for x in r)>=43.9,(w,s,r)
    if w<760:
      B='.bottom [data-sheet=brush]';pg.locator('.bottom [data-tool=eraser]').click();pg.locator(B).click();assert not pg.locator('#sheet-brush').is_visible();assert 'on' in pg.locator(B).get_attribute('class');pg.locator(B).click();assert pg.locator('#sheet-brush').is_visible();pg.locator('#sheet-brush [data-close]').click()
    pg.locator('.bottom [data-sheet=tools]').click();pg.locator('.tile[data-go=clean]').click();assert not pg.locator('.bar.bottom').is_visible();pg.screenshot(path=f'/home/claude/shots/clean-{w}.png');pg.locator('#clean-show').click();assert pg.locator('.bar.bottom').is_visible()
    assert not errs,errs;pg.screenshot(path=f'/home/claude/shots/n-{w}.png');c.close();print('ok',w)
  b.close()
