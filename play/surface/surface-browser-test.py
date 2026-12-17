"""Browser check for Surface Studio v2: draw, fold, draw on the fold, ground fold, standing card, touch orbit.
Run from the repo root with a static server on :8765.  Screenshots go to /tmp/surface-*.png"""
import math, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

def run(width, height, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = b.new_context(viewport={'width': width, 'height': height}, has_touch=True, device_scale_factor=2)
        pg = ctx.new_page(); errors = []
        _click = pg.click
        def click(sel, **kw):
            pg.evaluate('s => window.__reveal && __reveal(s)', sel); _click(sel, **kw)
            pg.evaluate('() => window.__closeFlyouts && __closeFlyouts()'); pg.wait_for_timeout(30)
        pg.click = click
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'favicon' not in (m.location or {}).get('url', '') and errors.append(m.text))
        pg.goto(BASE); pg.wait_for_function('window.__surface')
        pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')

        def xy(u, v): return pg.evaluate(f'__surface.toClient({u},{v})')
        def line(pts, steps=14):
            x, y = xy(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
            for a, b2 in zip(pts, pts[1:]):
                for i in range(1, steps + 1):
                    t = i / steps; x, y = xy(a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t); pg.mouse.move(x, y)
            pg.mouse.up(); pg.wait_for_timeout(30)
        def tool(t): pg.click(f'[data-tool={t}]')
        def shot(name): pg.wait_for_timeout(120); pg.screenshot(path=f'/tmp/surface-{tag}-{name}.png')

        # 1. a facade on the first page
        line([(-2, -3), (2, -3), (2, 3), (-2, 3), (-2, -3)])
        for r in range(3):
            for c in range(2):
                u, v = -1.5 + c * 1.6, -2.4 + r * 1.9
                line([(u, v), (u + 1, v), (u + 1, v + 1.2), (u, v + 1.2), (u, v)], 4)
        tool('fill'); pg.evaluate("document.querySelector('#color-btn').click()"); pg.click('#swatches button:nth-child(8)'); pg.evaluate("document.querySelector('#color-btn').click()")
        tool('fill'); line([(-2, 0.9), (2, 0.9), (2, 1.25), (-2, 1.25)], 6)
        n0 = len(pg.evaluate('__surface.doc.planes[0].strokes')); shot('1-facade'); assert n0 == 8, ('facade strokes', n0)
        shot('1-facade')

        # 1b. reference photo: open, trace on the page, move the window
        photo = '/tmp/surface-ref-test.png'
        if not os.path.exists(photo):
            from PIL import Image, ImageDraw
            im = Image.new('RGB', (900, 1200), (214, 200, 180)); d2 = ImageDraw.Draw(im)
            d2.polygon([(120, 150), (620, 260), (620, 1050), (120, 1130)], fill=(190, 120, 90))
            d2.polygon([(620, 260), (820, 330), (820, 980), (620, 1050)], fill=(150, 90, 70))
            for r in range(5):
                for c in range(3): d2.rectangle([170 + c * 150, 300 + r * 160, 250 + c * 150, 400 + r * 150], fill=(60, 70, 90))
            im.save(photo)
        pg.set_input_files('#ref-file', photo)
        pg.wait_for_selector('#ref:not([hidden])'); pg.wait_for_timeout(300)
        pg.click('#ref-trace'); pg.wait_for_timeout(100)
        assert pg.evaluate('!!__surface.doc.planes[0].ref'), 'photo traced on page'
        assert pg.is_visible('#ref-opacity')
        box = pg.locator('#ref-img').bounding_box(); pg.mouse.move(box['x'] + 30, box['y'] + 30); pg.mouse.down(); pg.mouse.move(box['x'] - 20, box['y'] + 90, steps=5); pg.mouse.up()
        assert pg.evaluate('__surface.doc.refUI.y') > box['y'] - 10, 'window moved'
        assert len(pg.evaluate('__surface.doc.planes[0].strokes')) == 8, 'moving the photo window must not draw'
        shot('1b-reference')

        # 2. fold along the right edge -> side wall
        pg.evaluate("document.querySelector('#color-btn').click()"); pg.click('#swatches button:nth-child(1)'); pg.evaluate("document.querySelector('#color-btn').click()")
        tool('fold'); line([(2, -3), (2, 3)], 10)
        d = pg.evaluate('__surface.doc'); assert len(d['planes']) == 2 and d['planes'][1]['angle'] == 90, d['planes']
        assert pg.is_visible('#foldbar'), 'fold bar should open'
        shot('2-folded')
        pg.click('#fold-done'); pg.wait_for_timeout(50)
        # draw the side wall on the folded page (local u along hinge = up the wall, v = away from facade)
        line([(0.3, 0.2), (0.3, 3.4), (5.7, 3.4), (5.7, 0.2)])
        for k in range(3):
            v = 0.5 + k * 0.7; line([(1.2, v), (1.2, v + 0.45), (4.6, v + 0.45), (4.6, v), (1.2, v)], 4)
        assert len(pg.evaluate('__surface.doc.planes[1].strokes')) == 4
        shot('3-side-face')

        # 3. ground: back to layer 1, fold along the bottom edge
        pg.click('#layer-chip'); pg.click('#layer-list button:nth-child(1)'); pg.wait_for_timeout(50)
        tool('fold'); line([(-2, -3), (2, -3)], 10)
        d = pg.evaluate('__surface.doc'); assert len(d['planes']) == 3
        pg.click('#fold-done'); pg.wait_for_timeout(50)
        line([(-3, 0.4), (6, 0.4)]); line([(-3, 2.2), (6, 2.2)])
        # 4. a standing card (tree) on the ground
        pg.evaluate('__surface.view3D()'); pg.wait_for_timeout(50)
        tool('card'); x, y = xy(-1.2, 3.2); pg.mouse.click(x, y)
        d = pg.evaluate('__surface.doc'); assert d['planes'][-1]['kind'] == 'card', 'card made'
        line([(0, 0), (0, 1.4)])
        for i in range(10):
            a = i / 10 * math.tau; line([(math.cos(a) * 0.9, 2.1 + math.sin(a) * 0.8), (math.cos(a + .7) * 0.9, 2.1 + math.sin(a + .7) * 0.8)], 3)

        # 5. 3D view
        pg.evaluate('__surface.view3D()'); shot('4-3d')

        # 6. two-finger touch moves the view (turns it in Learn) and draws nothing
        before = pg.evaluate('JSON.stringify(__surface.doc.planes.map(p=>p.strokes.length))'); th = pg.evaluate('__surface.cam.theta')
        cdp = ctx.new_cdp_session(pg); cx, cy = width / 2, height * 0.6
        tp = lambda dx: [{'x': cx - 60 + dx, 'y': cy, 'id': 1}, {'x': cx + 60 + dx, 'y': cy, 'id': 2}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': tp(0)})
        for i in range(1, 12): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp(-i * 12)})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        pg.wait_for_timeout(60)
        # Learn: two fingers turn the view. Pro (v22, Feather's gestures): two fingers move and pinch-zoom instead.
        if pg.evaluate('__surface.doc.mode') == 'pro':
            assert pg.evaluate('__surface.cam.theta') == th, 'in Pro two fingers move the view, they do not turn it'
        else:
            assert pg.evaluate('__surface.cam.theta') != th, 'two fingers should orbit'
        assert pg.evaluate('JSON.stringify(__surface.doc.planes.map(p=>p.strokes.length))') == before, 'two fingers must not draw'
        shot('5-orbit')

        # 7. undo + reload keeps the drawing
        n = len(pg.evaluate('__surface.doc.planes.at(-1).strokes')); pg.click('#undo')
        assert len(pg.evaluate('__surface.doc.planes.at(-1).strokes')) == n - 1
        pg.wait_for_timeout(400); pg.reload(); pg.wait_for_function('window.__surface')
        assert len(pg.evaluate('__surface.doc.planes')) == 4, 'saved after reload'
        assert pg.evaluate('!!__surface.doc.planes[0].ref') and pg.is_visible('#ref'), 'photo kept after reload'
        # 8. ruler: a shaky line becomes one straight line; hold-to-straighten without ruler
        pg.evaluate('__surface.faceActive()'); pg.wait_for_timeout(50)
        pg.click('#ruler'); x, y = xy(-0.8, 0.5); x2, y2 = xy(0.8, 0.6)
        pg.mouse.move(x, y); pg.mouse.down()
        for i in range(1, 20): pg.mouse.move(x + (x2 - x) * i / 19, y + (y2 - y) * i / 19 + (4 if i % 2 else -4))
        pg.mouse.up(); last = pg.evaluate('__surface.doc.planes.at(-1).strokes.at(-1).p')
        assert len(last) == 2 and abs(last[0][1] - last[1][1]) < 1e-6, ('ruler line straight + level', last)
        pg.click('#ruler'); x, y = xy(-0.8, 1.2); x2, y2 = xy(0.7, 1.5)
        pg.mouse.move(x, y); pg.mouse.down()
        for i in range(1, 20): pg.mouse.move(x + (x2 - x) * i / 19, y + (y2 - y) * i / 19 + (3 if i % 2 else -3))
        pg.wait_for_timeout(600); pg.mouse.up()
        assert len(pg.evaluate('__surface.doc.planes.at(-1).strokes.at(-1).p')) == 2, 'hold still straightens'
        pg.click('#ref-close')  # photo window out of the way for the next steps
        # 9. plane gizmo: tap X -> side plane; drag it -> plane slides; anchor tool moves the plane to a line
        pg.click('#gizmo circle.k[data-ax=x]'); pg.wait_for_timeout(50)
        a = pg.evaluate('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return [p.kind,p.axis,p.off]})()')
        assert a[0] == 'axis' and a[1] == 'x', a
        kb = pg.locator('#gizmo circle.k[data-ax=x]').bounding_box(); kx, ky = kb['x'] + kb['width'] / 2, kb['y'] + kb['height'] / 2
        pg.mouse.move(kx, ky); pg.mouse.down(); pg.mouse.move(kx + 30, ky, steps=6); pg.mouse.move(kx + 60, ky, steps=6); pg.mouse.up()
        a2 = pg.evaluate('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return [p.kind,p.axis,p.off]})()')
        assert a2[1] == 'x' and a2[2] != a[2], ('drag moves the plane', a, a2)
        n_planes = len(pg.evaluate('__surface.doc.planes'))
        pg.evaluate('__surface.view3D()'); pg.wait_for_timeout(100); pg.click('[data-tool=anchor]'); fx, fy = pg.evaluate('__surface.project(2, 3, 0)'); pg.mouse.click(fx, fy)
        a3 = pg.evaluate('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return [p.kind,p.axis,p.off]})()')
        assert a3[1] == 'x' and abs(a3[2] - 2) < 0.8, ('anchor moved plane to x=-2', a2, a3)
        assert len(pg.evaluate('__surface.doc.planes')) == n_planes, 'empty guide plane is reused, not piled up'
        # 10. marker brush is wide and soft
        pg.evaluate('__surface.faceActive()'); pg.wait_for_timeout(50)
        pg.click('[data-brush=marker]'); x, y = xy(-1, 0); x2, y2 = xy(1, 0.3)
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x2, y2, steps=10); pg.mouse.up()
        st = pg.evaluate('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return p.strokes.at(-1)})()')
        assert st['b'] == 'marker' and st['o'] <= 55 and st['p'][1][2] > 0.08, st
        # 11. a single finger always draws on a phone with no pen (two fingers turn the view)
        th = pg.evaluate('__surface.cam.theta'); before = pg.evaluate('__surface.doc.planes.reduce((n,p)=>n+p.strokes.length,0)')  # Pro may draw on the wall under the finger
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy, 'id': 5}]})
        for i in range(1, 10): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx - i * 10, 'y': cy, 'id': 5}]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(50)
        assert pg.evaluate('__surface.cam.theta') == th and pg.evaluate('__surface.doc.planes.reduce((n,p)=>n+p.strokes.length,0)') == before + 1, 'one finger draws'
        # 12. grid toggle
        # Pro keeps its own grid switch (off by default); Learn uses doc.grid
        key = 'proGrid' if pg.evaluate('__surface.doc.mode') == 'pro' else 'grid'
        on0 = pg.evaluate(f"(()=>{{const d=__surface.doc;return '{key}'==='proGrid'?!!d.proGrid:d.grid!==false}})()")
        pg.click('#grid-btn')
        on1 = pg.evaluate(f"(()=>{{const d=__surface.doc;return '{key}'==='proGrid'?!!d.proGrid:d.grid!==false}})()")
        assert on1 != on0, (key, on0, on1)
        shot('6-tools')
        b.close()
        assert not errors, errors
        print(tag, 'ok')

if __name__ == '__main__':
    run(393, 851, 'phone'); run(1280, 860, 'desktop')
