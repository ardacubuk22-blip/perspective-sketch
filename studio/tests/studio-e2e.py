# Claude: Studio browser e2e. Usage: python3 studio/tests/studio-e2e.py [base_url]
import asyncio, json, sys, math, struct, zlib
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/studio/index.html'
OUT = '/tmp/studio-test'
results = []
def check(ok, msg):
    results.append((bool(ok), msg))
def png_size(b):
    return struct.unpack('>II', b[16:24])

async def run(p, w, h, touch):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2.75 if w < 500 else 1, has_touch=touch, is_mobile=touch, accept_downloads=True)
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else None)
    await pg.goto(BASE); await pg.wait_for_timeout(300)
    tag = f'{w}x{h}{"-touch" if touch else ""}'
    check(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{tag}: no horizontal page overflow')
    check(await pg.evaluate('[...document.querySelectorAll("button")].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44})'), f'{tag}: all buttons >= 44 px')
    view = await pg.locator('#view').bounding_box()
    # page rect in CSS px, read from the app's transform via a probe point
    async def page_to_screen(x, y):
        return await pg.evaluate(f'''(()=>{{const r=document.getElementById('view').getBoundingClientRect();
          const c=document.querySelectorAll('#view canvas')[0]; return null}})()''')
    # derive transform: paper is centered; we compute from known page aspect and margins
    m = 14
    s = min((view['width'] - 2*m)/1200, (view['height'] - 2*m)/1600)
    ox = view['x'] + (view['width'] - 1200*s)/2; oy = view['y'] + (view['height'] - 1600*s)/2
    S = lambda x, y: (ox + x*s, oy + y*s)
    cdp = await ctx.new_cdp_session(pg) if touch else None
    async def stroke(pts):
        if touch:
            x, y = S(*pts[0])
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]})
            for q in pts[1:]:
                for k in range(1, 6):
                    a = pts[pts.index(q)-1]; t = k/5
                    x, y = S(a[0]+(q[0]-a[0])*t, a[1]+(q[1]-a[1])*t)
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]})
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            await pg.mouse.move(*S(*pts[0])); await pg.mouse.down()
            for q in pts[1:]: await pg.mouse.move(*S(*q), steps=5)
            await pg.mouse.up()
        await pg.wait_for_timeout(30)
    async def strokes():
        return await pg.evaluate('JSON.parse(localStorage.getItem("psst-project-v1")||"null")')
    await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(250)

    await stroke([(200, 1200), (500, 1000), (800, 1250)])                     # pencil
    await pg.click('[data-tool=pen]'); await pg.click('[data-color="#8A3B2E"]')
    await stroke([(150, 300), (450, 360)])
    # off-paper start must not draw (only when there is stage space beside the paper)
    gap = ox - view['x']
    if gap > 6:
        await pg.mouse.move(view['x'] + 2, view['y'] + view['height']/2); await pg.mouse.down(); await pg.mouse.move(*S(300, 800), steps=4); await pg.mouse.up()
    await pg.wait_for_timeout(700)
    d = await strokes()
    check(d and len(d['strokes']) == 2, f'{tag}: two strokes saved, off-paper start ignored (got {d and len(d["strokes"])})')
    check(d and d['strokes'][1].get('style', {}).get('color') == '#8A3B2E', f'{tag}: pen colour stored')
    # Assist: 1-point, line roughly toward VP must converge exactly through VP
    await pg.click('[data-tool=line]'); await pg.click('[data-toggle=assist]')
    vp = d['geometry']['vps'][0]
    start = (200, 1400); ang = math.atan2(vp['y']-start[1], vp['x']-start[0]) + math.radians(4)
    end = (start[0] + 600*math.cos(ang), start[1] + 600*math.sin(ang))
    await stroke([start, end]); await pg.wait_for_timeout(650)
    d = await strokes(); L = d['strokes'][-1]
    a, e = L['points'][0], L['points'][1]
    cross = (e['x']-a['x'])*(vp['y']-a['y']) - (e['y']-a['y'])*(vp['x']-a['x'])
    dev = abs(cross)/math.hypot(e['x']-a['x'], e['y']-a['y'])
    check(L['assisted'] and L['family'] == 'vp1' and dev < 1e-6, f'{tag}: Assist line passes through VP (dist {dev:.2e}), start kept {a["x"]:.1f},{a["y"]:.1f}')
    check(abs(a['x']-start[0]) < 3 and abs(a['y']-start[1]) < 3, f'{tag}: Assist keeps the learner start point (got {a["x"]:.1f},{a["y"]:.1f} want {start})')
    check(len(L['raw']) >= 2, f'{tag}: raw samples preserved')
    # eraser, undo, redo
    await pg.click('[data-tool=eraser]'); await stroke([(150, 1150), (850, 1150)])
    await pg.click('#undo'); await pg.click('#redo'); await pg.wait_for_timeout(650)
    d = await strokes(); check(len(d['strokes']) == 4 and d['strokes'][-1]['tool'] == 'eraser', f'{tag}: eraser + undo/redo committed')
    # independent toggles
    await pg.click('[data-toggle=grid]'); await pg.click('[data-toggle=guide]'); await pg.wait_for_timeout(650)
    d = await strokes(); check(d['grid'] is True and d['guide'] is False and d['assist'] is True, f'{tag}: Grid on, Guide off, Assist on independently')
    await pg.screenshot(path=f'{OUT}/{tag}-guide-off.png')
    await pg.click('[data-toggle=guide]')
    # 2-point and move an off-page VP in edit mode by keyboard and drag
    await pg.click('[data-mode="2"]'); await pg.click('#edit'); await pg.wait_for_timeout(100)
    await pg.screenshot(path=f'{OUT}/{tag}-edit-2pt.png')
    await pg.locator('#view').focus()
    await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('Shift+ArrowRight')
    await pg.wait_for_timeout(650); d = await strokes()
    check(d['geometry']['mode'] == 2 and abs(d['geometry']['vps'][0]['x'] - (-600 + 110)) < 1e-6, f'{tag}: keyboard moves VP1 ({d["geometry"]["vps"][0]["x"]})')
    await pg.click('#edit'); await pg.click('[data-tool=line]')
    v2 = d['geometry']['vps'][1]; st2 = (600, 1300); a2 = math.atan2(v2['y']-st2[1], v2['x']-st2[0]) - math.radians(3)
    await stroke([st2, (st2[0]+350*math.cos(a2), st2[1]+350*math.sin(a2))]); await pg.wait_for_timeout(650)
    d = await strokes(); L = d['strokes'][-1]
    cr = (L['points'][1]['x']-L['points'][0]['x'])*(v2['y']-L['points'][0]['y'])-(L['points'][1]['y']-L['points'][0]['y'])*(v2['x']-L['points'][0]['x'])
    check(L['family'] == 'vp2' and abs(cr) < 1e-3, f'{tag}: 2-point Assist converges on off-page VP2 (family {L["family"]})')
    await pg.screenshot(path=f'{OUT}/{tag}-drawn.png')
    # reload restores
    n = len(d['strokes']); await pg.reload(); await pg.wait_for_timeout(300)
    check(await pg.evaluate('document.getElementById("save").textContent.includes("Opened")'), f'{tag}: reopened saved drawing')
    check(await pg.evaluate('!document.getElementById("undo").disabled'), f'{tag}: undo available after reopen')
    # export decode
    async with pg.expect_download() as dl: await pg.click('#export')
    path = f'{OUT}/{tag}-export.png'; await (await dl.value).save_as(path)
    raw = open(path, 'rb').read(); check(png_size(raw) == (1200, 1600), f'{tag}: export is 1200x1600 PNG')
    ok = await pg.evaluate('''(u)=>new Promise(res=>{const i=new Image();i.onload=()=>res(i.naturalWidth===1200&&i.naturalHeight===1600);i.onerror=()=>res(false);i.src=u})''', 'data:image/png;base64,' + __import__('base64').b64encode(raw).decode())
    check(ok, f'{tag}: export decodes in browser')
    # corrupted storage is not overwritten
    await pg.evaluate('localStorage.setItem("psst-project-v1","{bad")'); await pg.reload(); await pg.wait_for_timeout(250)
    await pg.click('[data-tool=pencil]'); await stroke([(300, 300), (500, 500)]); await pg.wait_for_timeout(700)
    check(await pg.evaluate('localStorage.getItem("psst-project-v1")') == '{bad', f'{tag}: unreadable saved data is never overwritten')
    check(not errs, f'{tag}: no page errors {errs[:2]}')
    await b.close()

async def main():
    async with async_playwright() as p:
        for w, h, t in [(393, 851, False), (393, 851, True), (360, 740, True), (320, 640, True), (1280, 900, False)]:
            await run(p, w, h, t)
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    print(f'{len(results)-len(bad)}/{len(results)} checks passed')
    sys.exit(1 if bad else 0)
asyncio.run(main())
