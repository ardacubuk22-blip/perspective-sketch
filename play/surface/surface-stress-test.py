"""Stress check for Surface Studio: a heavy scene drawn with real pointer input.
Measures how long one stroke takes to commit as the page fills up, how long a frame takes to render,
and checks undo/redo, reload and every drawing tool for errors. Static server on :8765.
Prints a JSON report; fails if anything errors or a stroke gets slow."""
import json, math, os, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SURFACE_URL', 'http://127.0.0.1:8765/play/surface/?test')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
N = int(os.environ.get('STROKES', '600'))
report = {}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1150, 'height': 666})
    errors = []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append('console: ' + m.text))
    pg.on('response', lambda r: r.status >= 400 and 'favicon' not in r.url and errors.append(f'http {r.status}: {r.url}'))
    pg.goto(BASE); pg.wait_for_function('window.__surface'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__surface')
    ev = lambda js, *a: pg.evaluate(js, *a)
    pg.click('#mode-pro'); pg.wait_for_timeout(200)
    ev('__surface.faceActive()'); pg.wait_for_timeout(900)

    def drag(pts, steps=6):
        pg.mouse.move(*pts[0]); pg.mouse.down()
        for a, c in zip(pts, pts[1:]):
            for i in range(1, steps + 1):
                t = i / steps; pg.mouse.move(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)
        pg.mouse.up()

    def stroke_ms(pts):
        t0 = time.perf_counter(); drag(pts); ev('0'); return (time.perf_counter() - t0) * 1000

    def frame_ms(n=5):
        return ev(f'(() => {{ const t = performance.now(); for (let i = 0; i < {n}; i++) __surface.render(); return (performance.now() - t) / {n}; }})()')

    # 1. many pen strokes (pointer events sent inside the page, so the time is the app's own work)
    r = ev('''async (n) => {
      const cv = document.querySelector('canvas'); const E = (t, x, y, b) => cv.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: t === 'pointermove' ? -1 : 0, buttons: b }));
      const up = []; for (let i = 0; i < n; i++) { const x = 200 + (i * 37) % 760, y = 120 + (i * 53) % 420;
        E('pointerdown', x, y, 1); for (let k = 1; k <= 6; k++) E('pointermove', x + k * 9, y + k * 2, 1);
        const t = performance.now(); E('pointerup', x + 54, y + 12, 0); up.push(performance.now() - t); if (i % 50 === 0) await new Promise((r) => setTimeout(r, 0)); }
      const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length; return [avg(up.slice(5, 30)), avg(up.slice(-25))]; }''', N)
    report['strokes'] = N
    report['commit_ms_first25'] = round(r[0], 2); report['commit_ms_last25'] = round(r[1], 2)
    report['frame_ms'] = round(frame_ms(), 1)
    drag([(300, 500), (360, 520), (420, 500)])   # and one real mouse stroke

    # 2. every drawing tool once
    def tool(t): ev(f"__surface.setTool('{t}')")
    tool('fill'); drag([(300, 200), (400, 200), (400, 300), (300, 300), (300, 200)])
    tool('stripes'); drag([(500, 200), (600, 200), (600, 300), (500, 300), (500, 200)])
    tool('erase'); drag([(220, 130), (420, 300)])
    tool('curve'); drag([(300, 450), (500, 450)]); drag([(400, 450), (400, 400)])
    if pg.is_visible('#curve-done'): pg.click('#curve-done')
    tool('select'); drag([(480, 180), (620, 180), (620, 320), (480, 320), (480, 180)]); pg.wait_for_timeout(100)
    report['selbar_visible'] = pg.is_visible('#selbar')
    if report['selbar_visible']: drag([(550, 250), (600, 280)])
    tool('pen')

    # 3. undo / redo many times
    t0 = time.perf_counter()
    for _ in range(30): pg.keyboard.press('Control+z')
    for _ in range(30): pg.keyboard.press('Control+Shift+z')
    report['undo_redo_60_ms'] = round((time.perf_counter() - t0) * 1000)

    # 4. reload keeps everything
    count = ev('__surface.doc.planes.reduce((n,p)=>n+p.strokes.length,0)')
    pg.wait_for_timeout(500); pg.reload(); pg.wait_for_function('window.__surface')
    report['strokes_before_reload'] = count
    report['strokes_after_reload'] = ev('__surface.doc.planes.reduce((n,p)=>n+p.strokes.length,0)')
    report['saved_kb'] = round(len(ev("localStorage.getItem('ps-surface-v2')") or '') / 1024)
    report['errors'] = errors
    pg.screenshot(path='/tmp/stress.png')
    b.close()

print(json.dumps(report, indent=1))
assert not errors, errors
assert report['commit_ms_last25'] < 8, 'strokes get slow on a full page'
assert report['strokes_after_reload'] == report['strokes_before_reload'], 'reload lost strokes'
