"""Browser check for Surface Studio extras: mirror, shapes, lasso, render/dark, vanishing points,
turntable video, practice sheet, OBJ, project files, guided lesson. Static server on :8765."""
import math, os, json
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

def run(width, height, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = b.new_context(viewport={'width': width, 'height': height}, has_touch=True, device_scale_factor=2, accept_downloads=True)
        pg = ctx.new_page(); errors = []
        _click = pg.click
        def click(sel, **kw):
            pg.evaluate('s => window.__reveal && __reveal(s)', sel); _click(sel, **kw)
            pg.evaluate('() => window.__closeFlyouts && __closeFlyouts()'); pg.wait_for_timeout(30)
        pg.click = click
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'favicon' not in (m.location or {}).get('url', '') and errors.append(m.text))
        pg.goto(BASE); pg.wait_for_function('window.__surface'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')
        ev = lambda js: pg.evaluate(js)
        act = lambda: ev('__surface.doc.planes.find(p=>p.id===__surface.doc.active)')
        def xy(u, v): return ev(f'__surface.toClient({u},{v})')
        def drag(pts, steps=10, hold=0):
            x, y = xy(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
            for a, c in zip(pts, pts[1:]):
                for i in range(1, steps + 1):
                    t = i / steps; pg.mouse.move(*xy(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t))
            if hold: pg.wait_for_timeout(hold)
            pg.mouse.up(); pg.wait_for_timeout(30)
        def menu(a):
            if not pg.is_visible('#layer-menu'): pg.click('#layer-chip')
            pg.click(f'[data-act={a}]')
        def shot(n): pg.wait_for_timeout(120); pg.screenshot(path=f'/tmp/feat-{tag}-{n}.png')

        # mirror on the front page: the copy lands on the same page, flipped
        pg.click('#ruler'); pg.click('#mirror-btn')
        drag([(1, 0), (2.5, 1)])
        st = act()['strokes']; assert len(st) == 2, st
        assert abs(st[1]['p'][0][0] + 1) < 0.05 and abs(st[1]['p'][1][0] + 2.5) < 0.05, st
        # mirror on a side page: the copy lands on the opposite side page
        ev("__surface.setGuide('x', 1.5)"); ev('__surface.view3D()'); pg.wait_for_timeout(150); ev('__surface.faceActive()'); pg.wait_for_timeout(200)
        drag([(0, 0), (1.5, 0)])
        assert any(p.get('axis') == 'x' and abs(p.get('off', 0) + 1.5) < 1e-6 and len(p['strokes']) == 1 for p in ev('__surface.doc.planes')), ('mirror page x=-1.5', [(p['kind'], p.get('axis'), p.get('off'), len(p['strokes'])) for p in ev('__surface.doc.planes')])
        ev("__surface.setGuide('z', 0)"); ev('__surface.faceActive()'); pg.wait_for_timeout(200)
        pg.click('#mirror-btn'); pg.click('#ruler')
        # loop + hold still -> circle
        n0 = len(act()['strokes'])
        drag([(math.cos(a) * 1.2 - 1, math.sin(a) * 1.2 - 2) for a in [i / 24 * math.tau for i in range(24)]] + [(0.15, -2.1)], steps=3, hold=650)
        c = act()['strokes'][-1]; assert len(act()['strokes']) == n0 + 1 and len(c['p']) == 73, ('circle from loop', len(c['p']))
        r = [math.hypot(q[0] - sum(x[0] for x in c['p']) / 73, q[1] - sum(x[1] for x in c['p']) / 73) for q in c['p']]
        assert max(r) - min(r) < 0.06, ('round', max(r), min(r))
        # circle tool: drag from the centre
        pg.click('#circle-btn'); drag([(1.5, -2), (2.3, -2)]); pg.click('#circle-btn')
        assert len(act()['strokes'][-1]['p']) == 73
        shot('1-mirror-shapes')
        # lasso select around the first stroke -> bigger, copy, delete
        pg.click('[data-tool=select]'); n1 = len(act()['strokes'])
        drag([(0.6, -0.4), (2.9, -0.4), (2.9, 1.4), (0.6, 1.4), (0.6, -0.4)], steps=6)
        assert pg.is_visible('#selbar'), 'selection bar'
        before = act()['strokes'][0]['p']; pg.click('[data-op=bigger]'); after = act()['strokes'][0]['p']
        assert abs((after[1][0] - after[0][0]) / (before[1][0] - before[0][0]) - 1.15) < 0.01
        pg.click('[data-op=copy]'); assert len(act()['strokes']) == n1 + 1
        pg.click('[data-op=delete]'); assert len(act()['strokes']) == n1
        pg.click('[data-op=done]') if pg.is_visible('#selbar') else None
        # undo brings the copy back
        pg.click('#undo'); assert len(act()['strokes']) == n1 + 1
        # render + vanishing points + dark
        pg.click('[data-brush=pen]'); pg.click('#ruler')
        ev("__surface.setGuide('x', 2.5)"); ev('__surface.faceActive()'); pg.wait_for_timeout(200); drag([(0, -1), (3, -1)]); drag([(0, 1), (3, 1)])
        ev("__surface.setGuide('z', 0)"); ev('__surface.view3D()'); pg.wait_for_timeout(80)
        menu('render'); assert ev('__surface.doc.render') is True
        menu('vp'); pg.wait_for_timeout(100)
        assert pg.is_visible('#vp-layer') and pg.locator('#vp-layer circle').count() >= 1, 'vanishing points drawn'
        assert pg.locator('#vp-layer line').count() >= 3, 'horizon + rays'
        shot('2-render-vp')
        menu('theme'); assert ev("document.body.classList.contains('dark')"); shot('3-dark'); menu('theme')
        # exports
        with pg.expect_download(timeout=20000) as d: menu('video')
        assert d.value.suggested_filename.startswith('surface-turntable') and ev('window.__lastVideo') > 2000, ev('window.__lastVideo')
        with pg.expect_download() as d: menu('sheet')
        assert d.value.suggested_filename == 'practice-sheet.png' and ev('window.__lastSheet') > 20000
        d.value.save_as(f'/tmp/feat-{tag}-sheet.png')
        with pg.expect_download() as d: menu('obj')
        objtxt = open(d.value.path()).read(); assert objtxt.count('\nv ') > 20 and objtxt.count('\nf ') > 10
        with pg.expect_download() as d: menu('savefile')
        path = f'/tmp/feat-{tag}.surface.json'; d.value.save_as(path); saved = json.load(open(path))
        menu('clear') if False else None
        pg.once('dialog', lambda dlg: dlg.accept()); menu('clear'); assert len(ev('__surface.doc.planes')) == 1
        pg.set_input_files('#proj-file', path); pg.wait_for_timeout(300)
        assert len(ev('__surface.doc.planes')) == len(saved['doc']['planes']), 'project reopened'
        # guided lesson auto-advances when the step is done
        pg.once('dialog', lambda dlg: dlg.accept()); menu('clear'); menu('lesson')
        assert 'step 1' in pg.inner_text('#lesson-step').lower()
        for seg in [[(-2, -1), (2, -1)], [(2, -1), (2, 1)], [(2, 1), (-2, 1)], [(-2, 1), (-2, -1)]]: drag(seg)
        pg.wait_for_timeout(700); assert 'step 2' in pg.inner_text('#lesson-step').lower(), pg.inner_text('#lesson-step')
        shot('4-lesson')
        b.close()
        assert not errors, errors
        print(tag, 'ok')

if __name__ == '__main__':
    run(393, 851, 'phone'); run(1280, 860, 'desktop')
