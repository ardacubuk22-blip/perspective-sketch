# New tools end to end: brushes, select, mirror, liquify, eyedropper, paper, one-row layout. Usage: python3 studio/tests/studio-tools.py
import math
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  for w,h in [(320,640),(360,740),(393,780),(412,900),(768,1024),(1280,900)]:
    pg=b.new_page(viewport={'width':w,'height':h});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8765/studio/?test');pg.wait_for_function('window.__studio')
    J=pg.evaluate;tag=f'{w}x{h}'
    doc=lambda x,y:J('([x,y])=>__studio.toClient(x,y)',[x,y])
    def draw(pts):
      q=[doc(*a) for a in pts];pg.mouse.move(*q[0]);pg.mouse.down()
      for a in q[1:]:pg.mouse.move(*a,steps=4)
      pg.mouse.up()
    st=lambda:J('__studio.studio.snapshot().project.layers[0].strokes')
    tool=lambda t:J('t=>document.querySelector(`.bottom [data-tool=${t}]`).click()',t)
    # layout: one row above, one below, nothing outside the screen
    for s in ('.top','.bottom'):
      r=J('''s=>[...document.querySelectorAll(s+' button,'+s+' a')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return [r.left,r.right,r.top,r.width]})''',s)
      assert min(x[0] for x in r)>=0 and max(x[1] for x in r)<=w+.5,(tag,s,r)
      assert max(x[2] for x in r)-min(x[2] for x in r)<4,(tag,s,'wrapped')
      assert min(x[3] for x in r)>=43.9,(tag,s,'small',r)
    J('__studio.studio.setToggle("guide",false)')
    # every brush draws, and the screen equals a clean replay
    for i,t in enumerate(['marker','wash','soft','foliage','ribbon','halftone','glow','rainbow','chain','stamp','pencil','pen']):
      pg.locator('.bottom [data-sheet=brush]').click();pg.locator(f'[data-card={t}]').click()
      if pg.locator('#sheet-brush').is_visible():pg.locator('#sheet-brush [data-close]').click()
      draw([(250,120+i*105),(600,170+i*105),(1000,120+i*105)]);assert st()[-1]['tool']==t,(tag,t)
    assert J('__studio.screenDiff().count')==0,tag
    # opacity knob: drag down
    if pg.locator('#rail').is_visible():
      r=pg.locator('#rail-op').bounding_box();pg.mouse.move(r['x']+20,r['y']+20);pg.mouse.down();pg.mouse.move(r['x']+20,r['y']+100,steps=5);assert pg.locator('#knob-tip').is_visible();pg.mouse.up()
      draw([(250,1450),(900,1450)]);assert .4<st()[-1]['style']['opacity']<.6,tag;pg.locator('#undo').click();J('delete __studio.prefs.op.pen')
    # select: tap, move, turn, copy, flip, recolour, delete, undo
    tool('select');pg.mouse.click(*doc(600,1325));n=len(st())
    assert pg.locator('#sel-controls').is_visible(),tag
    y0=st()[-1]['points'][0]['y'];draw([(600,1325),(600,1425)]);assert abs(st()[-1]['points'][0]['y']-y0-100)<4,(tag,'move')
    pg.locator('[data-sel=copy]').click();assert len(st())==n+1
    x0=st()[-1]['points'][0]['x'];pg.locator('[data-sel=flip]').click();assert abs(st()[-1]['points'][0]['x']-x0)>300
    J('()=>{const h=document.getElementById("hex");h.value="#D9468F";h.dispatchEvent(new Event("change"))}');pg.locator('[data-sel=color]').click();assert st()[-1]['style']['color']=='#D9468F'
    assert st()[0]['style']['color']!='#D9468F'
    pg.locator('[data-sel=delete]').click();assert len(st())==n and not pg.locator('#sel-controls').is_visible()
    pg.locator('#undo').click();assert len(st())==n+1;pg.locator('#redo').click()
    # erased ink moves with its hole
    tool('eraser');draw([(620,1500),(620,1300)]);tool('select');draw([(200,1330),(1050,1330),(1050,1500),(200,1500),(200,1335)])
    assert pg.locator('#sel-controls').is_visible();draw([(400,1430),(400,1330)]);assert st()[-1].get('cuts'),tag
    assert J('__studio.screenDiff().count')==0,(tag,'after move')
    pg.keyboard.press('Escape');pg.locator('#view').focus();pg.keyboard.press('Escape')
    # liquify
    tool('liquify');before=J('__studio.exportHash(.5)');draw([(600,200),(600,320)]);assert J('__studio.exportHash(.5)')!=before,tag
    pg.locator('#undo').click();assert J('__studio.exportHash(.5)')==before
    # mirror
    J('document.getElementById("mirror").click()');tool('pen');n=len(st());draw([(200,1540),(400,1580)]);assert len(st())==n+2;assert J('__studio.screenDiff().count')==0
    pg.locator('#undo').click();assert len(st())==n;J('document.getElementById("mirror").click()')
    # eyedropper returns to the tool in use
    pg.locator('.bottom [data-sheet=tools]').click();pg.locator('.tile[data-go=pick]').click();pg.mouse.click(*doc(600,1552));assert pg.evaluate('__studio.prefs.color')=='#F7F4EC',(tag,J('__studio.prefs.color'))
    assert J('document.querySelector(".bottom [data-tool=pen]").getAttribute("aria-pressed")')=='true'
    # paper is saved, exported and survives reload
    pg.locator('.bottom [data-sheet=tools]').click();pg.locator('[data-paper=night]').click();pg.locator('#sheet-tools [data-close]').click()
    px=J('(()=>{const c=__studio.render(.5);return [...c.getContext("2d").getImageData(2,2,1,1).data]})()');assert px[0]<60,px
    hsh=J('__studio.exportHash(.5)');pg.wait_for_timeout(1200);pg.reload();pg.wait_for_function('window.__studio');assert J('__studio.exportHash(.5)')==hsh,tag
    assert not errs,errs;pg.screenshot(path=f'/tmp/studio-tools-{w}.png');pg.close();print('ok',tag)
  # two fingers during a selection drag cancel it cleanly
  c=b.new_context(viewport={'width':393,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True);pg=c.new_page();pg.goto('http://localhost:8765/studio/?test');pg.wait_for_function('window.__studio')
  cd=c.new_cdp_session(pg);T=lambda k,pts:cd.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
  P=lambda x,y:tuple(pg.evaluate('([x,y])=>__studio.toClient(x,y)',[x,y]))
  a,m,z=P(300,800),P(600,800),P(900,900);T('touchStart',[a]);T('touchMove',[m]);T('touchMove',[z]);T('touchEnd',[])
  pg.locator('.bottom [data-tool=select]').click();T('touchStart',[m]);T('touchEnd',[]);s0=pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)')
  assert pg.locator('#sel-controls').is_visible();q=(m[0],m[1]+30);T('touchStart',[m]);T('touchMove',[q]);T('touchMove',[(q[0],q[1]+20)]);T('touchStart',[q,(q[0]+80,q[1])]);T('touchMove',[(q[0]-20,q[1]),(q[0]+120,q[1])]);T('touchEnd',[])
  assert pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)')==s0;print('ok pinch cancels selection drag');b.close()
print('Studio tools: PASS')
