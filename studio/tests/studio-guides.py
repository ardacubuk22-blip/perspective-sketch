# Guide net and curved Assist. Usage: python3 studio/tests/studio-guides.py
from playwright.sync_api import sync_playwright
import math
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_context(viewport={'width':393,'height':776},device_scale_factor=2).new_page();E=[];pg.on('pageerror',lambda e:E.append(str(e)))
  pg.goto('http://localhost:8765/studio/?test&page=auto');pg.wait_for_function('window.__studio');pg.wait_for_timeout(3600)
  for m in (1,2,3,4,5):
    pg.locator('.top [data-sheet=persp]').click();pg.locator(f'[data-mode="{m}"]').click();pg.wait_for_timeout(100)
    if m==1:pg.screenshot(path='/home/claude/shots/g-sheet.png')
    pg.locator('#sheet-persp [data-close]').click();pg.wait_for_timeout(3500);pg.screenshot(path=f'/home/claude/shots/g{m}.png')
  J=pg.evaluate;line=lambda a,z:(pg.mouse.move(*J('([x,y])=>__studio.toClient(x,y)',a)),pg.mouse.down(),pg.mouse.move(*J('([x,y])=>__studio.toClient(x,y)',z),steps=8),pg.mouse.up())
  pg.evaluate("document.querySelector('.bottom [data-toggle=assist]').click()");pg.locator('.bottom [data-tool=line]').click()
  g=J('__studio.studio.snapshot().project.geometry');cx,cy,r=g['center']['x'],g['center']['y'],g['radius']
  for y in (-.6,-.3,.35):line([cx-r*.6,cy+r*y],[cx+r*.6,cy+r*(y-.02)])
  S=J('__studio.studio.snapshot().project.layers[0].strokes');assert len(S)==3
  for s in S:
    q=s['points'];assert len(q)>20;mid=q[len(q)//2];chord=(q[0]['y']+q[-1]['y'])/2;assert abs(mid['y']-chord)>15 and (mid['y']-chord)*(chord-cy)>0,'bows away from the centre'
  assert J('__studio.screenDiff().count')==0;pg.wait_for_timeout(3500);pg.screenshot(path='/home/claude/shots/g5a.png')
  pg.locator('#zoom-chip').click();pg.locator('#zoom-in').click();pg.locator('#zoom-in').click();pg.locator('#zoom-chip').click();pg.wait_for_timeout(400);assert not pg.locator('#fit').is_visible();pg.screenshot(path='/home/claude/shots/g5z.png')
  assert not E,E;b.close();print('Guides: PASS')
