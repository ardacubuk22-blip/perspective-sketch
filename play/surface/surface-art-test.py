"""Browser check for the art tools and the Learn mode: glow, leaves, bulbs, curve, stripes, text, repeat,
and Front/Side/Ground placing the page where a beginner expects. Static server on :8765."""
import math, os
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

def run(width, height, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_page(viewport={'width': width, 'height': height}, device_scale_factor=2); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'favicon' not in (m.location or {}).get('url', '') and 'fonts' not in m.text and errors.append(m.text))
        pg.goto(BASE); pg.wait_for_function('window.__surface'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')
        ev = pg.evaluate
        def tap(sel): ev('s => __reveal(s)', sel); pg.click(sel); ev('() => __closeFlyouts()'); pg.wait_for_timeout(40)
        xy = lambda u, v: ev(f'__surface.toClient({u},{v})')
        def drag(pts, steps=10):
            x, y = xy(*pts[0]); pg.mouse.move(x, y); pg.mouse.down()
            for a, c in zip(pts, pts[1:]):
                for i in range(1, steps + 1): t = i / steps; pg.mouse.move(*xy(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t))
            pg.mouse.up(); pg.wait_for_timeout(40)
        last = lambda: ev('(()=>{const d=__surface.doc;return d.planes.find(p=>p.id===d.active).strokes.at(-1)})()')
        count = lambda: ev('(()=>{const d=__surface.doc;return d.planes.find(p=>p.id===d.active).strokes.length})()')

        # Learn mode is the default: big dock and Front/Side/Ground
        assert ev("document.body.classList.contains('mode-learn')") and pg.is_visible('.learn-dock') and not pg.is_visible('.rail')
        pg.click('#ld-straight'); drag([(-1.5, -2), (1.5, -2)]); drag([(1.5, -2), (1.5, 1)]); drag([(1.5, 1), (-1.5, 1)]); drag([(-1.5, 1), (-1.5, -2)])
        pg.click('[data-learn-axis=x]'); pg.wait_for_timeout(100)
        a = ev('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return [p.axis,p.off]})()')
        assert a[0] == 'x' and abs(a[1] - 1.5) < 0.05, ('Side page at the right edge', a)
        pg.click('[data-learn-axis=y]'); pg.wait_for_timeout(100)
        a = ev('(()=>{const d=__surface.doc,p=d.planes.find(q=>q.id===d.active);return [p.axis,p.off]})()')
        assert a[0] == 'y' and abs(a[1] + 2) < 0.05, ('Ground page under the drawing', a)
        pg.click('[data-learn-axis=z]'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'/tmp/art-{tag}-learn.png')

        # Pro: art tools
        pg.click('#mode-pro'); pg.click('#ruler') if False else None
        if ev('__surface.doc.ruler'): tap('#ruler')
        tap('[data-tool=stripes]'); drag([(-1.2, 1.6), (1.2, 1.6), (1.4, 1.1), (-1.4, 1.1), (-1.2, 1.6)], 5)
        s = last(); assert s['t'] == 'fill' and s.get('pat') and s['pat']['k'] > 0, s
        tap('[data-brush=glow]'); drag([(-1, -0.6), (1, -0.6)], 12); assert last().get('b') == 'glow'
        tap('[data-brush=leaves]'); drag([(-1, -1.2), (0, -1.0), (1, -1.2)], 8); assert last().get('b') == 'leaves'
        tap('[data-brush=bulbs]'); tap('[data-tool=curve]')
        drag([(-1.4, 2.4), (1.4, 2.4)], 8); assert pg.is_visible('#curvebar'), 'curve waits for the bend'
        n = count(); drag([(0, 2.4), (0, 1.9)], 5)
        s = last(); assert count() == n + 1 and s.get('b') == 'bulbs' and len(s['p']) == 41, (count(), n)
        mid = s['p'][20]; assert mid[1] < 2.2, ('curve bends through the drag point', mid)
        tap('[data-brush=pen]'); ev("window.__textAnswer = 'Café 7'"); tap('[data-tool=text]')
        n = count(); x, y = xy(-1.4, -2.8); pg.mouse.click(x, y); pg.wait_for_timeout(80)
        assert count() - n >= 9, ('text strokes', count() - n)
        # repeat: select one window, repeat it right twice
        tap('[data-tool=pen]') if False else None
        if not ev('__surface.doc.ruler'): tap('#ruler')
        drag([(-2.2, 0), (-1.9, 0)]); drag([(-1.9, 0), (-1.9, 0.4)]); drag([(-1.9, 0.4), (-2.2, 0.4)]); drag([(-2.2, 0.4), (-2.2, 0)])
        tap('[data-tool=select]'); drag([(-2.35, -0.15), (-1.75, -0.15), (-1.75, 0.55), (-2.35, 0.55), (-2.35, -0.15)], 4)
        n = count(); pg.click('[data-op=repeat-r]'); pg.click('[data-op=repeat-r]'); assert count() == n + 8, (count(), n)
        pg.click('[data-op=done]')
        # sheet opens with share cards; mirror pill follows mirror
        pg.click('#menu-btn'); assert pg.is_visible('.cards'); pg.click('#menu-btn')
        tap('#mirror-btn'); assert pg.is_visible('#mirror-pill'); tap('#mirror-btn')
        ev('__surface.view3D()'); pg.wait_for_timeout(150); pg.screenshot(path=f'/tmp/art-{tag}-pro.png')
        pg.reload(); pg.wait_for_function('window.__surface'); assert ev("document.body.classList.contains('mode-pro')"), 'mode is remembered'
        # My drawings: start a new one, the old one waits in the gallery and opens again
        total = lambda: ev('__surface.doc.planes.reduce((n,p)=>n+p.strokes.length,0)')
        before = total(); assert before > 10
        pg.click('#menu-btn'); pg.click('#new-drawing'); pg.wait_for_timeout(200)
        assert total() == 0, 'new drawing is empty'
        pg.click('#menu-btn'); assert pg.locator('#gallery .gi').count() == 1, 'old drawing in the gallery'
        pg.screenshot(path=f'/tmp/art-{tag}-gallery.png')
        pg.click('#gallery .gi button[title=Open]'); pg.wait_for_timeout(200)
        assert total() == before, ('old drawing back', total(), before)
        b.close()
        assert not errors, errors
        print(tag, 'ok')

if __name__ == '__main__':
    run(390, 844, 'phone'); run(1280, 860, 'desktop')
