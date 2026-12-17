"""Browser check for Surface Studio Bend and Loft (Pro mode). Static server on :8765.
Bend: a line on a page becomes a hinge and the new page curves off it; drawing on it lands on the curve.
Loft: two drawn edges (on one page or two) become a surface; drawing on it lands on the surface."""
import math, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SHOTS = os.environ.get('SHOTS', '/tmp')


def run(width, height, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = b.new_context(viewport={'width': width, 'height': height}, has_touch=True, device_scale_factor=2)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'favicon' not in (m.location or {}).get('url', '') and errors.append(m.text))
        pg.goto(BASE); pg.wait_for_function('window.__surface'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')
        ev = lambda js: pg.evaluate(js)
        act = lambda: ev('__surface.doc.planes.find(p=>p.id===__surface.doc.active)')
        def xy(u, v): return ev(f'__surface.toClient({u},{v})')
        def drag(pts, steps=10):
            x, y = xy(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
            for a, c in zip(pts, pts[1:]):
                for i in range(1, steps + 1):
                    t = i / steps; pg.mouse.move(*xy(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t))
            pg.mouse.up(); pg.wait_for_timeout(40)
        def settle(ms=700): pg.wait_for_timeout(ms); ev('__surface.render()')
        def shot(n): settle(200); pg.screenshot(path=f'{SHOTS}/loftbend-{tag}-{n}.png')

        pg.click('#mode-pro'); pg.wait_for_timeout(100)
        assert ev('__surface.doc.mode') == 'pro'
        # a box on the first page
        ev("__surface.setTool('pen')"); ev("document.getElementById('ruler').click()")
        # three sides only: a closed box would be a wall that takes strokes drawn in front of it
        for a, c in [((2, -1), (2, 1)), ((2, 1), (-2, 1)), ((-2, 1), (-2, -1))]: drag([a, c], steps=4)
        assert len(act()['strokes']) == 3, len(act()['strokes'])
        root = act()['id']

        # ---- Bend: the top edge of the box becomes the hinge
        ev("__surface.setTool('bend')"); drag([(-2, 1), (2, 1)], steps=6)
        pl = act(); assert pl['kind'] == 'bend' and pl['parent'] == root and pl['len'] > 0, pl
        assert pg.is_visible('#foldbar') and pg.inner_text('#fold-lbl') == 'Bend'
        ev("(() => { const a = document.getElementById('angle'); a.value = 120; a.dispatchEvent(new Event('input')); })()")
        assert act()['angle'] == 120
        pg.click('#fold-done'); settle()
        # draw across the bent page: the stroke must land where the finger is, in the page's own coordinates
        L = pl['ext'][1]; vv = pl['len'] * 0.55
        ev('__surface.faceActive()'); settle(900)
        drag([(0.3, vv), (L - 0.7, vv)], steps=12)
        st = act()['strokes']; assert len(st) == 1, st
        ys = [q[1] for q in st[0]['p']]; assert max(abs(y - vv) for y in ys) < 0.12, ('stroke follows the curve', min(ys), max(ys), vv)
        # every point drawn is on the curved surface (distance to the hinge axis = bend radius at that angle)
        chk = ev('''(() => { const d = __surface.doc, pl = d.planes.find(p => p.id === d.active); return __surface.curveCheck(pl.id); })()''')
        assert chk['maxErr'] < 0.02 and chk['n'] > 50, chk
        ev("document.getElementById('grid-btn').click()"); ev('__surface.view3D()'); shot('1-bend')
        # toggle to a sharp fold and back; the drawing stays on the page
        pg.click('#layer-chip'); pg.wait_for_timeout(80); pg.click('#layer-list button:has-text("Change bend")'); pg.wait_for_timeout(700)
        assert pg.is_visible('#foldbar')
        pg.click('#bend-toggle'); assert act()['kind'] == 'fold'
        pg.click('#bend-toggle'); assert act()['kind'] == 'bend' and len(act()['strokes']) == 1
        bend_id = act()['id']

        # ---- Loft: first edge on the front page, second edge on the bent page
        pg.click('#layer-chip'); pg.wait_for_timeout(80)
        pg.click('#layer-list button >> nth=0'); pg.wait_for_timeout(600)
        assert act()['id'] == root
        ev("__surface.setTool('loft')")
        drag([(-1.8 + i * 0.6, -2.6 + 0.25 * math.sin(i)) for i in range(7)], steps=4)
        assert ev('__surface.doc.planes.length') == 2, 'one edge is not a surface yet'
        assert len(act()['strokes']) == 4
        # second edge on the bent page
        pg.click('#layer-chip'); pg.wait_for_timeout(80)
        pg.click('#layer-list button >> nth=1'); pg.wait_for_timeout(700)
        assert act()['id'] == bend_id
        assert ev('document.querySelector(".tool.on")?.dataset.tool') == 'loft'
        drag([(0.3, pl['len'] * 0.25), (L - 0.7, pl['len'] * 0.25)], steps=10)
        planes = ev('__surface.doc.planes'); lo = act()
        assert len(planes) == 3 and lo['kind'] == 'loft', [p['kind'] for p in planes]
        assert len(lo['A']) == 40 and len(lo['B']) == 40 and lo['ld'] > 0.5 and lo['lu'] > 2, (lo['lu'], lo['ld'])
        settle(900)
        # draw on the new surface, across the middle
        ev('__surface.faceActive()'); settle(900)
        mid = lo['ld'] / 2
        drag([(lo['lu'] * 0.15, mid), (lo['lu'] * 0.85, mid)], steps=14)
        s2 = act()['strokes']; assert len(s2) == 1, s2
        assert max(abs(q[1] - mid) for q in s2[0]['p']) < 0.15, ('stroke on the surface', [q[1] for q in s2[0]['p']][:5], mid)
        chk = ev('__surface.curveCheck(__surface.doc.active)'); assert chk['maxErr'] < 0.02, chk
        ev('__surface.view3D()'); shot('2-loft')

        # ---- saved and restored
        pg.wait_for_timeout(500); pg.reload(); pg.wait_for_function('window.__surface'); settle(600)
        kinds = [p['kind'] for p in ev('__surface.doc.planes')]
        assert kinds.count('bend') == 1 and kinds.count('loft') == 1, kinds
        ev('__surface.view3D()'); shot('3-reloaded')
        assert not errors, errors
        b.close()
        print(tag, 'ok')


if __name__ == '__main__':
    run(390, 844, 'phone')
    run(1280, 800, 'desktop')
