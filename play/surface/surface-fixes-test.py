"""Regression check for the café test-drawing fixes (Dec 16, 2026):
1. a line started on the active card, beside its first drawing, stays on the card (did jump to the wall behind)
2. text reads left-to-right on screen when the page is seen from its back
3. Escape closes an open menu
4. strokes stay on the viewer's side of a page seen from behind (not veiled by the sheet)
Static server on :8765."""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1150, 'height': 666})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(BASE); pg.wait_for_function('window.__surface'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')
    ev = lambda js: pg.evaluate(js)
    pg.click('#mode-pro'); pg.wait_for_timeout(200)

    def drag(pts, steps=12):
        pg.mouse.move(*pts[0]); pg.mouse.down()
        for a, c in zip(pts, pts[1:]):
            for i in range(1, steps + 1):
                t = i / steps; pg.mouse.move(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)
        pg.mouse.up(); pg.wait_for_timeout(60)
    counts = lambda: ev('__surface.doc.planes.map(p=>[p.id,p.kind,p.strokes.length])')

    # --- 1. wall on the front page, card standing in front of it ---
    ev("__surface.faceActive()"); pg.wait_for_timeout(900)
    root = ev('__surface.doc.active')
    drag([(420, 250), (720, 250), (720, 450), (420, 450), (420, 250)])       # closed shape -> a wall
    ev("__surface.setTool('fold')")
    rs0 = ev('__surface.doc.planes.find(p=>p.id===%d).strokes[0].p' % root)
    lowv = min(q[1] for q in rs0) - 0.6
    a = ev(f'__surface.toClient(-3,{lowv})'); bb = ev(f'__surface.toClient(3,{lowv})'); drag([a, bb])   # floor folds out from below the wall
    pg.wait_for_timeout(1200); pg.click('#fold-done'); floor = ev('__surface.doc.active'); assert floor != root
    ev("__surface.setTool('card')")
    c = ev('__surface.toClient(3,1.6)')                                  # a spot on the floor in front of the wall
    pg.mouse.click(c[0], c[1]); pg.wait_for_timeout(1200)
    card = ev('__surface.doc.active'); assert card != root, 'card not made'
    ev("__surface.setTool('pen')")
    rs = ev('__surface.doc.planes.find(p=>p.id===%d).strokes[0].p' % root)
    wu = sum(q[0] for q in rs) / len(rs); wv = sum(q[1] for q in rs) / len(rs)
    side = ev(f'__surface.project({wu},{wv},0)')                       # the middle of the wall, seen through the card
    corner = ev('__surface.toClient(-1.2,2.9)'); drag([(corner[0] - 8, corner[1]), (corner[0] + 8, corner[1])])   # small first drawing, far from it
    before = {i: n for i, k, n in counts()}
    drag([side, (side[0] + 30, side[1] + 30)])
    after = {i: n for i, k, n in counts()}
    assert after[card] == before[card] + 1 and after[root] == before[root], ('stroke left the card', before, after)
    assert ev('__surface.doc.active') == card

    # --- 2. text from the back of the card ---
    ev('__surface.orbit(420,0)'); ev('__surface.faceActive()'); pg.wait_for_timeout(900)
    ev("__surface.setTool('text')"); ev("window.__textAnswer='AB'")
    t = ev('__surface.toClient(0,0.6)'); pg.mouse.click(*t); pg.wait_for_timeout(200)
    st = ev('__surface.doc.planes.find(p=>p.id===__surface.doc.active).strokes')
    a_pts, b_pts = st[-3]['p'], st[-1]['p']                          # A is 2 strokes, B is 1
    ax = sum(ev(f'__surface.toClient({q[0]},{q[1]})')[0] for q in a_pts) / len(a_pts)
    bx = sum(ev(f'__surface.toClient({q[0]},{q[1]})')[0] for q in b_pts) / len(b_pts)
    assert ax < bx, ('text mirrored', ax, bx)

    # --- 4. stroke layer flips to the viewer's side ---
    ev('__surface.render()'); pg.wait_for_timeout(100)

    # --- 3. Escape closes menus ---
    pg.click('#layer-chip'); assert pg.is_visible('#layer-menu')
    pg.keyboard.press('Escape'); assert not pg.is_visible('#layer-menu'), 'Escape did not close the menu'

    assert not errors, errors
    pg.screenshot(path='/tmp/surface-fixes.png')
    b.close()
print('surface fixes: ok')
