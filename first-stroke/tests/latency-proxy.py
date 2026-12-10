# Claude: reads the in-page ?debug=1 proxy (event -> 2nd frame after ink update) under CPU throttling,
# and checks that a second, non-active pointer adds no samples. Proxy only: not display (photon) latency.
import sys, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1]); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8799), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
out = {}
with sync_playwright() as p:
    for rate in (1, 4, 6):
        br = p.chromium.launch(); ctx = br.new_context(viewport={'width': 393, 'height': 851}, device_scale_factor=2.75, has_touch=True, is_mobile=True)
        pg = ctx.new_page(); pg.goto('http://127.0.0.1:8799/first-stroke/?debug=1'); pg.wait_for_timeout(500)
        pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
        cdp = ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        box = pg.locator('#svg').bounding_box(); G = pg.evaluate('FS.GUIDES'); a, b = G['left']
        sx = lambda q: (box['x'] + q[0] / 750 * box['width'], box['y'] + q[1] / 1000 * box['height'])
        tp = lambda q, i: {'x': sx(q)[0], 'y': sx(q)[1], 'radiusX': 8, 'radiusY': 8, 'force': .5, 'id': i}
        o = (a[0] + 220, a[1])            # off-guide, so the state stays in S1 and runs are comparable
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [tp(o, 1)]})
        for i in range(1, 121):
            t = i / 120; q = (o[0] + (b[0] - a[0]) * t, o[1] + (b[1] - a[1]) * t)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [tp(q, 1)]}); pg.wait_for_timeout(8)
        pg.wait_for_timeout(400); n_before = pg.evaluate('FS_LAT.length')
        # a second finger lands and moves while the first is still down: must not be measured
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [tp(q, 1), tp((600, 300), 2)]})
        for i in range(20): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [tp(q, 1), tp((600, 300 + i * 5), 2)]}); pg.wait_for_timeout(8)
        pg.wait_for_timeout(300); n_after = pg.evaluate('FS_LAT.length')
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        lat = sorted(pg.evaluate('FS_LAT')); qq = sorted(pg.evaluate('FS_LAT_QUEUE')); own = sorted(a - b for a, b in zip(pg.evaluate('FS_LAT'), pg.evaluate('FS_LAT_QUEUE'))); q = lambda f, L=None: round((L or lat)[min(len(L or lat) - 1, int(f * len(L or lat)))], 1)
        out[f'cpu{rate}x'] = {'n': len(lat), 'p50': q(.5), 'p95': q(.95), 'max': round(lat[-1], 1), 'queue_p95': q(.95, qq), 'own_render_p50': q(.5, own), 'own_render_p95': q(.95, own), 'secondPointerAddedSamples': n_after - n_before}
        br.close()
print(json.dumps(out, indent=1)); sys.exit(0 if all(v['secondPointerAddedSamples'] == 0 for v in out.values()) else 1)
