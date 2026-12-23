# Claude: Studio v0.3 browser e2e with pixel fixtures. Usage: python3 studio/tests/studio-e2e.py [base_url]
import asyncio, json, sys, math, struct, os, tempfile
from playwright.async_api import async_playwright
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/studio/index.html').split('?')[0] + '?test'
OUT = '/tmp/studio-test'; os.makedirs(OUT, exist_ok=True)
results, timings = [], []
def check(ok, msg): results.append((bool(ok), msg))
def png_size(b): return struct.unpack('>II', b[16:24])

# Export pixel at document coords (scale 1), averaged over a 3x3 block.
PIX = '''([x,y,scale])=>{const c=__studio.render(scale||1),g=c.getContext('2d'),d=g.getImageData(Math.round(x*(scale||1))-1,Math.round(y*(scale||1))-1,3,3).data;let r=0,gg=0,b=0;for(let i=0;i<36;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2]}return [r/9,gg/9,b/9]}'''
PAPER = (247, 244, 236)
def dist(a, b): return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))

async def run(p, w, h, touch):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2.75 if w < 500 else 1, has_touch=touch, is_mobile=touch, accept_downloads=True)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text else None)
    tag = f'{w}x{h}{"-touch" if touch else ""}'
    await pg.goto(BASE); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
    cdp = await ctx.new_cdp_session(pg) if touch else None
    async def geom():
        M = await pg.evaluate('__studio.V()'); box = await pg.locator('#view').bounding_box()
        return lambda x, y: (box['x'] + M['a'] * x + M['c'] * y + M['e'], box['y'] + M['b'] * x + M['d'] * y + M['f'])
    async def stroke(pts, steps=6, hold=None):
        S = await geom()
        seg = [S(*pts[0])]
        for a, q in zip(pts, pts[1:]):
            for k in range(1, steps + 1):
                t = k / steps; seg.append(S(a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t))
        if touch:
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': seg[0][0], 'y': seg[0][1], 'id': 1}]})
            for x, y in seg[1:]: await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]})
            if hold: await hold()
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            await pg.mouse.move(*seg[0]); await pg.mouse.down()
            for x, y in seg[1:]: await pg.mouse.move(x, y)
            if hold: await hold()
            await pg.mouse.up()
        await pg.wait_for_timeout(40)
    async def saved():
        await pg.wait_for_timeout(650); return await pg.evaluate('JSON.parse(localStorage.getItem("psst-project-v2")||"null")')
    pix = lambda x, y, s=1: pg.evaluate(PIX, [x, y, s])
    async def tap(sel):                                        # Pen, Assist (and Fill on tiny phones) live in Tools or the rail
        b = pg.locator(sel).first
        if await b.is_visible(): await b.click()
        else: await b.evaluate('b=>b.click()')
    async def sheet(name):
        if await pg.get_attribute(f'.bar [data-sheet={name}]', 'aria-expanded') != 'true': await tap(f'.bar [data-sheet={name}]')
    async def close():
        await pg.evaluate('document.querySelectorAll(".sheet:not([hidden]) [data-close]").forEach(b=>b.click())')

    # --- layout
    vis44 = '''[...document.querySelectorAll("button")].filter(b=>b.offsetParent&&!b.closest(".sheet[hidden]")).every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44})'''
    check(await pg.evaluate(vis44), f'{tag}: visible buttons >= 44 px')
    bottom = await pg.evaluate('(()=>{const b=document.querySelector(".bottom");return b.scrollWidth<=b.clientWidth+1})()')
    check(bottom, f'{tag}: all drawing tools fit the bottom bar without scrolling')

    # --- pencil + pen on layer 1
    await stroke([(200, 1200), (500, 1000), (800, 1250)])
    await tap('[data-tool=pen]'); await stroke([(150, 300), (450, 360)])
    d = await saved()
    check(d and d['version'] == 2 and len(d['layers']) == 1 and len(d['layers'][0]['strokes']) == 2, f'{tag}: two strokes saved in v2 layer 1')
    check(await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{tag}: no horizontal overflow with save message shown')
    pen = d['layers'][0]['strokes'][1]
    # stabiliser: final and first points preserved, raw untouched
    check(abs(pen['points'][0]['x'] - pen['raw'][0]['x']) < 1e-9 and abs(pen['points'][-1]['x'] - pen['raw'][-1]['x']) < 1e-9, f'{tag}: stabiliser keeps start and end')

    # --- Assist convergence through VP1, start kept
    await tap('[data-tool=line]'); await tap('.bottom [data-toggle=assist]')
    vp = d['geometry']['vps'][0]; st = (200, 1400)
    a = math.atan2(vp['y'] - st[1], vp['x'] - st[0]) + math.radians(4)
    await stroke([st, (st[0] + 600 * math.cos(a), st[1] + 600 * math.sin(a))], 4)
    d = await saved(); L = d['layers'][0]['strokes'][-1]; p0, p1 = L['points'][0], L['points'][1]
    dev = abs((p1['x'] - p0['x']) * (vp['y'] - p0['y']) - (p1['y'] - p0['y']) * (vp['x'] - p0['x'])) / math.hypot(p1['x'] - p0['x'], p1['y'] - p0['y'])
    check(L['assisted'] and dev < 1e-6 and abs(p0['x'] - st[0]) < 3 and abs(p0['y'] - st[1]) < 3, f'{tag}: Assist line through VP (dev {dev:.1e}), start kept')

    # --- layers: add, draw red on layer 2
    await sheet('layers'); await tap('#layer-add')
    d = await saved(); check(len(d['layers']) == 2 and d['selectedLayerId'] == d['layers'][1]['id'], f'{tag}: new layer added above and selected')
    await sheet('color'); await tap('.sw[aria-label^="Sanguine"]'); await close()
    await tap('[data-tool=pen]')
    await pg.evaluate('(()=>{const s=document.getElementById("size");s.value=12;s.dispatchEvent(new Event("input"))})()')
    await stroke([(100, 700), (1100, 700)], 8)
    red = await pix(600, 700)
    check(dist(red, (138, 59, 46)) < 30, f'{tag}: red pen on layer 2 in export ({[round(v) for v in red]})')
    # eraser on layer 2 across the layer-1 pencil stroke: layer 1 must survive
    under = await pix(350, 1100)
    await tap('[data-tool=eraser]'); await stroke([(250, 1100), (450, 1100)], 8)
    after = await pix(350, 1100)
    check(dist(under, after) < 6 and dist(after, PAPER) > 25, f'{tag}: eraser on layer 2 leaves layer 1 intact ({[round(v) for v in under]} -> {[round(v) for v in after]})')
    await tap('[data-tool=eraser]'); await stroke([(500, 690), (700, 690)], 4)   # same layer: erases red
    check(dist(await pix(600, 700), PAPER) < 12, f'{tag}: eraser removes ink on its own layer')
    await tap('#undo')
    check(dist(await pix(600, 700), (138, 59, 46)) < 30, f'{tag}: undo restores erased ink')

    # --- opacity 50% composites once per layer
    await sheet('layers')
    await pg.evaluate('(()=>{const s=document.getElementById("layer-opacity");s.value=50;s.dispatchEvent(new Event("input"));s.dispatchEvent(new Event("change"))})()')
    half = await pix(600, 700); exp = [(r + q) / 2 for r, q in zip((138, 59, 46), PAPER)]
    check(dist(half, exp) < 14, f'{tag}: layer opacity 50% ({[round(v) for v in half]} vs {[round(v) for v in exp]})')
    # --- active stroke on the lower layer draws beneath the upper layer
    rows = pg.locator('#layer-list li')
    await rows.nth(1).locator('.name').click()                # bottom row = layer 1
    d = await saved(); check(d['selectedLayerId'] == d['layers'][0]['id'], f'{tag}: lower layer selected')
    await sheet('color'); await tap('.sw[aria-label^="Cerulean"]'); await close()
    S = await geom(); shot = {}
    async def hold():
        await pg.wait_for_timeout(60)
        shot['png'] = await pg.screenshot(clip={'x': S(600, 700)[0] - 2, 'y': S(600, 700)[1] - 2, 'width': 4, 'height': 4})
    await pg.evaluate('__studio.studio.setToggle("guide", false)'); await pg.evaluate('document.querySelector(".bottom [data-toggle=assist]").click(); document.querySelector(".bottom [data-toggle=assist]").click()')
    await tap('[data-tool=pen]'); await close(); await stroke([(600, 500), (600, 900)], 8, hold)
    await pg.evaluate('__studio.studio.setToggle("guide", true)')
    from PIL import Image; import io
    px = Image.open(io.BytesIO(shot['png'])).convert('RGB').getpixel((2, 2))
    check(dist(px, (47, 111, 143)) > 40 and dist(px, (92, 85, 94)) < 25, f'{tag}: live lower-layer stroke shows under the 50% upper layer (screen {px})')
    # --- hidden layer omitted from PNG; undo restores
    await sheet('layers')
    await rows.nth(0).locator('.vis').click()                 # top row = layer 2
    check(dist(await pix(400, 700), PAPER) < 12, f'{tag}: hidden layer omitted from export')
    await tap('#undo'); check(dist(await pix(400, 700), PAPER) > 20, f'{tag}: undo shows the layer again')
    # --- lock blocks drawing
    await rows.nth(1).locator('.lock').click(); await close()
    n0 = len((await saved())['layers'][0]['strokes'])
    await stroke([(100, 100), (300, 120)])
    check(len((await saved())['layers'][0]['strokes']) == n0, f'{tag}: locked layer refuses strokes')
    await sheet('layers'); await rows.nth(1).locator('.lock').click()
    # --- delete + undo
    await rows.nth(0).locator('.name').click(); await tap('#layer-delete')
    check(len((await saved())['layers']) == 1, f'{tag}: delete layer')
    await tap('#undo'); check(len((await saved())['layers']) == 2, f'{tag}: undo restores deleted layer')
    await close()
    # --- resize mid-stroke cancels without a partial stroke
    n0 = sum(len(l['strokes']) for l in (await saved())['layers'])
    async def resize_mid(): await pg.set_viewport_size({'width': w, 'height': h - 60}); await pg.wait_for_timeout(80)
    await stroke([(300, 300), (500, 400)], 6, resize_mid)
    await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(100)
    check(sum(len(l['strokes']) for l in (await saved())['layers']) == n0, f'{tag}: resize mid-stroke cancels cleanly')
    # --- on phones, a tap on the canvas only closes an open panel
    if w < 900:
        await sheet('color'); n0 = sum(len(l['strokes']) for l in (await saved())['layers'])
        await stroke([(300, 200), (500, 220)], 3)
        check(await pg.get_attribute('.bar [data-sheet=color]', 'aria-expanded') == 'false' and sum(len(l['strokes']) for l in (await saved())['layers']) == n0, f'{tag}: canvas tap closes panel without drawing')
    # --- viewport: pinch zoom/rotate, pan, second-finger cancel, two-finger tap undo, wheel, keys
    if touch:
        nS = lambda: pg.evaluate('JSON.parse(localStorage.getItem("psst-project-v2")).layers.reduce((n,l)=>n+l.strokes.length,0)')
        await pg.wait_for_timeout(650); n0 = await nS(); V0 = await pg.evaluate('__studio.V()')
        exp0 = await pix(600, 700)
        box = await pg.locator('#view').bounding_box(); cxp, cyp = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        async def two(seq):
            for i, (a, b) in enumerate(seq):
                typ = 'touchStart' if i == 0 else 'touchMove'
                await cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': a[0], 'y': a[1], 'id': 1}, {'x': b[0], 'y': b[1], 'id': 2}]})
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            await pg.wait_for_timeout(250)
        # pinch out 2x while rotating 30 degrees about the centre
        seq = []
        for k in range(11):
            t = k / 10; r = 40 + 40 * t; ang = math.radians(30 * t)
            seq.append(((cxp - r * math.cos(ang), cyp - r * math.sin(ang)), (cxp + r * math.cos(ang), cyp + r * math.sin(ang))))
        await two(seq)
        V1 = await pg.evaluate('__studio.V()')
        z = math.hypot(V1['a'], V1['b']) / math.hypot(V0['a'], V0['b']); rot = math.degrees(math.atan2(V1['b'], V1['a']) - math.atan2(V0['b'], V0['a']))
        check(abs(z - 2) < .05 and abs(rot - 30) < 1, f'{tag}: pinch zooms 2x and rotates 30 deg (z {z:.2f}, {rot:.1f} deg)')
        await pg.wait_for_timeout(650)
        check(await nS() == n0, f'{tag}: pinch leaves no ink and does not change the drawing')
        check(dist(await pix(600, 700), exp0) < 1, f'{tag}: export identical after zoom and rotation')
        check((await pg.locator('#zoom-chip').inner_text()) != '100%' or await pg.locator('#fit').is_visible(), f'{tag}: zoom reading follows the view')
        # drawing in the rotated, zoomed view lands at the right document position
        await tap('[data-tool=pen]'); await stroke([(560, 620), (640, 660)], 6); d = await saved()
        q = d['layers'][[l['id'] for l in d['layers']].index(d['selectedLayerId'])]['strokes'][-1]['points']
        check(abs(q[0]['x'] - 560) < 1.5 and abs(q[0]['y'] - 620) < 1.5 and abs(q[-1]['x'] - 640) < 1.5 and abs(q[-1]['y'] - 660) < 1.5, f'{tag}: stroke in rotated view maps to document exactly ({q[0]["x"]:.1f},{q[0]["y"]:.1f})')
        n1 = await nS()
        # second finger lands mid-stroke: the stroke is cancelled, never committed
        S = await geom(); a = S(500, 500); bb = S(560, 540)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': a[0], 'y': a[1], 'id': 1}]})
        for k in range(1, 6): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': a[0] + (bb[0] - a[0]) * k / 5, 'y': a[1] + (bb[1] - a[1]) * k / 5, 'id': 1}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': bb[0], 'y': bb[1], 'id': 1}, {'x': bb[0] + 90, 'y': bb[1] + 40, 'id': 2}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': bb[0] + 20, 'y': bb[1], 'id': 1}, {'x': bb[0] + 110, 'y': bb[1] + 40, 'id': 2}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(700)
        check(await nS() == n1, f'{tag}: second finger cancels uncommitted stroke (no phantom ink)')
        # two-finger tap undoes the last stroke
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cxp - 30, 'y': cyp, 'id': 1}, {'x': cxp + 30, 'y': cyp, 'id': 2}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(700)
        check(await nS() == n1 - 1, f'{tag}: two-finger tap undoes')
        # fit resets
        await pg.eval_on_selector('#fit','b=>b.click()'); V2 = await pg.evaluate('__studio.V()')
        check(abs(V2['b']) < 1e-9 and abs(V2['a'] - V0['a']) < 1e-6, f'{tag}: fit restores the page view')
    else:
        V0 = await pg.evaluate('__studio.V()'); S = await geom(); x, y = map(round, S(300, 400)); bx = await pg.locator('#view').bounding_box()
        tx = ((V0['d'] * (x - bx['x'] - V0['e']) - V0['c'] * (y - bx['y'] - V0['f'])) / (V0['a'] * V0['d'] - V0['b'] * V0['c']))
        await pg.mouse.move(x, y)
        for _ in range(5): await pg.mouse.wheel(0, -60) if False else await pg.evaluate('([x,y])=>document.getElementById("view").dispatchEvent(new WheelEvent("wheel",{clientX:x,clientY:y,deltaY:-80,ctrlKey:true,bubbles:true,cancelable:true}))', [x, y])
        await pg.wait_for_timeout(250); V1 = await pg.evaluate('__studio.V()')
        doc = ((V1['d'] * (x - (await pg.locator('#view').bounding_box())['x'] - V1['e']) - V1['c'] * (y - (await pg.locator('#view').bounding_box())['y'] - V1['f'])) / (V1['a'] * V1['d'] - V1['b'] * V1['c']))
        check(V1['a'] > V0['a'] * 1.5 and abs(doc - tx) < .05, f'{tag}: ctrl+wheel zooms about the cursor (doc x {doc:.2f})')
        await pg.locator('#view').focus(); await pg.keyboard.press(']'); await pg.wait_for_timeout(250)
        V2 = await pg.evaluate('__studio.V()'); check(abs(math.degrees(math.atan2(V2['b'], V2['a'])) - 15) < .01, f'{tag}: ] rotates 15 deg')
        await pg.keyboard.press('0'); V3 = await pg.evaluate('__studio.V()')
        check(abs(V3['b']) < 1e-9 and abs(V3['a'] - V0['a']) < 1e-6, f'{tag}: 0 fits the page')
    # --- exports
    await sheet('file')
    pw, ph = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;return [p.width,p.height]})()')
    for btn, size in [('#export-1', (pw, ph)), ('#export-2', (pw * 2, ph * 2))]:
        async with pg.expect_download() as dl: await tap(btn)
        f = f'{OUT}/{tag}-{size[0]}.png'; await (await dl.value).save_as(f)
        check(png_size(open(f, 'rb').read()) == size, f'{tag}: PNG {size[0]}x{size[1]}')
    # --- project file round trip
    async with pg.expect_download() as dl: await tap('#backup')
    jf = f'{OUT}/{tag}-project.json'; await (await dl.value).save_as(jf)
    before = await saved()
    await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(250)
    await sheet('file'); await pg.set_input_files('#restore-file', jf); await pg.wait_for_timeout(300)
    after = await saved()
    check(after and json.dumps(after['layers']) == json.dumps(before['layers']), f'{tag}: project file restores all layers exactly')
    bad = f'{OUT}/bad.json'; open(bad, 'w').write('{"version":2,"layers":"x"}')
    await sheet('file'); await pg.set_input_files('#restore-file', bad); await pg.wait_for_timeout(250)
    check(json.dumps((await saved())['layers']) == json.dumps(before['layers']), f'{tag}: invalid project file changes nothing')
    # --- reload keeps layers; v1 key never written
    await pg.reload(); await pg.wait_for_timeout(250)
    check(await pg.evaluate('document.getElementById("save").textContent.includes("Opened")') and await pg.evaluate('localStorage.getItem("psst-project-v1")===null'), f'{tag}: reopens v2, never writes v1')
    # --- v1 migration fixture
    v1 = {'version': 1, 'width': 1200, 'height': 1600, 'geometry': before['geometry'], 'grid': False, 'guide': True, 'assist': False,
          'strokes': [{'tool': 'pen', 'raw': [{'x': 100, 'y': 100, 'pressure': .5}, {'x': 400, 'y': 100, 'pressure': .5}], 'points': [{'x': 100, 'y': 100, 'pressure': .5}, {'x': 400, 'y': 100, 'pressure': .5}], 'assisted': False, 'family': None, 'style': {'width': 6, 'color': '#1D2A3A'}}]}
    raw = json.dumps(v1)
    await pg.evaluate('(r)=>{localStorage.clear();localStorage.setItem("psst-project-v1",r)}', raw); await pg.reload(); await pg.wait_for_timeout(300)
    m = await saved()
    check(m and len(m['layers']) == 1 and m['layers'][0]['name'] == 'Drawing' and len(m['layers'][0]['strokes']) == 1, f'{tag}: v1 drawing migrates into layer "Drawing"')
    check(await pg.evaluate('localStorage.getItem("psst-project-v1")') == raw, f'{tag}: v1 data left untouched')
    # --- corrupt v2 is never overwritten
    await pg.evaluate('localStorage.setItem("psst-project-v2","{bad")'); await pg.reload(); await pg.wait_for_timeout(250)
    await stroke([(300, 300), (500, 500)]); await pg.wait_for_timeout(700)
    check(await pg.evaluate('localStorage.getItem("psst-project-v2")') == '{bad', f'{tag}: unreadable v2 never overwritten')
    # --- performance: 300 strokes over 3 layers, full rebuild and commit cost
    if w >= 393:
        t = await pg.evaluate('''async()=>{localStorage.clear();const s=__studio.studio;s.load({getItem:()=>null});
          for(let L=0;L<3;L++){if(L)s.addLayer('L'+L);for(let i=0;i<100;i++){s.setTool(i%2?'pencil':'pen');s.begin(1,{x:100+i*9,y:100+L*400,pressure:.5});
          for(let k=1;k<40;k++)s.sample(1,{x:100+i*9+k*2,y:100+L*400+k*8,pressure:.3+.4*Math.sin(k)});s.end(1,{x:180+i*9,y:420+L*400,pressure:.5});}}
          const b=document.querySelector('.bottom [data-toggle=assist]');const t0=performance.now();b.click();b.click();return (performance.now()-t0)/2}''')
        timings.append((tag, 'full rebuild 300 strokes / 3 layers (ms)', round(t, 1)))
        await pg.reload(); await pg.wait_for_timeout(300)
    check(not errs, f'{tag}: no page errors {errs[:2]}')
    await b.close()

async def main():
    async with async_playwright() as p:
        cfgs = [(393, 851, False), (393, 851, True), (360, 740, True), (320, 640, True), (1280, 900, False)]
        if os.environ.get('ONLY'): cfgs = [cfgs[int(os.environ['ONLY'])]]
        for w, h, t in cfgs:
            try: await run(p, w, h, t)
            except Exception as e: check(False, f'{w}x{h}: crashed: {str(e).splitlines()[0]}')
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    for t in timings: print('TIME', *t)
    print(f'{len(results) - len(bad)}/{len(results)} checks passed')
    sys.exit(1 if bad else 0)
asyncio.run(main())
