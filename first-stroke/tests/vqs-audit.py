# Claude: VQS 1.0 visual audit for First Stroke. Measures rendered line widths per layer/role in CSS px at 360 px,
# filters (note: 'rough' is the pencil texture, not a glow), hit targets under 44 px, caption contrast.
import sys, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1]); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8860), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MEASURE = """(() => {
  const svg = document.getElementById('svg'), k = svg.getBoundingClientRect().width / 750, out = {};
  for (const e of svg.querySelectorAll('line,path,polyline,circle,rect,ellipse')) {
    if (e.closest('[display="none"]') || e.closest('defs')) continue;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.stroke === 'none' || !cs.stroke) continue;
    const sw = parseFloat(e.getAttribute('stroke-width') || cs.strokeWidth) || 0; if (!sw) continue;
    const g = [...svg.children].find(c => c.contains(e)); const layer = (g && (g.id || g.getAttribute('data-l') || g.className.baseVal)) || '?';
    const glow = !!(e.getAttribute('filter') || (e.closest('[filter]') && e.closest('[filter]') !== svg));
    const key = layer + ' · ' + e.tagName + ' · ' + cs.stroke + (glow ? ' · GLOW' : '') + (e.getAttribute('stroke-dasharray') ? ' · dashed' : '');
    const w = +(sw * k).toFixed(2); (out[key] = out[key] || new Set()).add(w);
  }
  return Object.fromEntries(Object.entries(out).map(([a, b]) => [a, [...b].sort((x, y) => x - y)]));
})()"""
TARGETS = """[...document.querySelectorAll('button,a[href]')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return [(b.getAttribute('aria-label') || b.textContent).trim().slice(0, 22), Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 44 || x[2] < 44)"""
res = {}
with sync_playwright() as p:
    pg = p.chromium.launch().new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2).new_page()
    pg.goto('http://127.0.0.1:8860/first-stroke/'); pg.wait_for_timeout(700)
    G = None; box = pg.locator('#svg').bounding_box(); sx = lambda q: (box['x'] + q[0] / 750 * box['width'], box['y'] + q[1] / 1000 * box['height'])
    def draw(a, b):
        pg.mouse.move(*sx(a)); pg.mouse.down()
        for i in range(1, 25): t = i / 24; pg.mouse.move(*sx((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))); pg.wait_for_timeout(5)
        pg.mouse.up()
    res['S0 targets<44'] = pg.evaluate(TARGETS)
    pg.focus('#svg'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500); G = pg.evaluate('FS.GUIDES')
    res['S1 lines'] = pg.evaluate(MEASURE); res['S1 targets<44'] = pg.evaluate(TARGETS); pg.screenshot(path='/tmp/vqs_S1.png')
    draw(*G['left']); pg.wait_for_timeout(600); draw(G['right'][1], G['right'][0]); pg.wait_for_timeout(2200)
    res['S3 lines'] = pg.evaluate(MEASURE); pg.screenshot(path='/tmp/vqs_S3.png')
    pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(4200); res['S4 lines'] = pg.evaluate(MEASURE); res['S4 targets<44'] = pg.evaluate(TARGETS); pg.screenshot(path='/tmp/vqs_S4.png')
    pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(3000); res['S5 lines'] = pg.evaluate(MEASURE); pg.screenshot(path='/tmp/vqs_S5.png')
    pg.get_by_role('button', name='Continue').click(); pg.wait_for_timeout(600)
    VPX, HOR = 375, 420; tw = lambda q, t: (q[0] + (VPX - q[0]) * t, q[1] + (HOR - q[1]) * t)
    draw((150, 990), tw((150, 990), .9)); pg.wait_for_timeout(300); draw((630, 990), tw((630, 990), .9)); pg.wait_for_timeout(2500)
    res['S6 lines'] = pg.evaluate(MEASURE); pg.screenshot(path='/tmp/vqs_S6.png')
    res['caption contrast'] = pg.evaluate("(()=>{const f=c=>c.match(/[\\d.]+/g).slice(0,3).map(Number);const L=c=>{const v=f(c).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};const bg=getComputedStyle(document.body).backgroundColor;return ['capB','capS'].map(id=>{const c=getComputedStyle(document.getElementById(id)).color;const a=L(c),b=L(bg);return [id,c,bg,+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)]})})()")
print(json.dumps(res, indent=1))
