# Claude: v0.4 gesture, stylus, pressure, shape and cache-oracle checks (393x851 touch phone emulation).
# Usage: python3 studio/tests/studio-v04-e2e.py [base_url]
import asyncio, json, sys, math
from playwright.async_api import async_playwright
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/studio/index.html').split('?')[0] + '?test'
results = []
def check(ok, msg): results.append((bool(ok), msg))
PE = '''([type,id,x,y,ptype,pressure])=>document.getElementById('view').dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:ptype||'touch',clientX:x,clientY:y,pressure:pressure??(type==='pointerup'?0:.5),isPrimary:id===1,bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1}))'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 393, 'height': 851}, device_scale_factor=2.75, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
        cdp = await ctx.new_cdp_session(pg)
        S0 = None
        async def S():
            M = await pg.evaluate('__studio.V()'); box = await pg.locator('#view').bounding_box()
            return lambda x, y: (box['x'] + M['a'] * x + M['c'] * y + M['e'], box['y'] + M['b'] * x + M['d'] * y + M['f'])
        ev = lambda *a: pg.evaluate(PE, list(a))
        async def sheet(name):
            if await pg.get_attribute(f'.bar [data-sheet={name}]', 'aria-expanded') != 'true': await pg.click(f'.bar [data-sheet={name}]')
        close = lambda: pg.evaluate('document.querySelectorAll(".sheet:not([hidden]) [data-close]").forEach(b=>b.click())')
        n = lambda: pg.evaluate('__studio.studio.snapshot().project.layers.reduce((n,l)=>n+l.strokes.length,0)')
        V = lambda: pg.evaluate('__studio.V()')
        ang = lambda M: math.degrees(math.atan2(M['b'], M['a']))
        zoom = lambda M: math.hypot(M['a'], M['b'])
        async def finger_line(pts, steps=6):
            s = await S(); a = s(*pts[0])
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': a[0], 'y': a[1], 'id': 1}]})
            for q0, q1 in zip(pts, pts[1:]):
                for k in range(1, steps + 1):
                    x, y = s(q0[0] + (q1[0] - q0[0]) * k / steps, q0[1] + (q1[1] - q0[1]) * k / steps)
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]})
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(40)
        async def pinch(frames):
            for i, (a, c) in enumerate(frames):
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart' if i == 0 else 'touchMove', 'touchPoints': [{'x': a[0], 'y': a[1], 'id': 1}, {'x': c[0], 'y': c[1], 'id': 2}]})
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(200)
        box = await pg.locator('#view').bounding_box(); cxp, cyp = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        def ring(r0, r1, a0, a1, k=12):
            out = []
            for i in range(k + 1):
                t = i / k; r = r0 + (r1 - r0) * t; a = math.radians(a0 + (a1 - a0) * t)
                out.append(((cxp - r * math.cos(a), cyp - r * math.sin(a)), (cxp + r * math.cos(a), cyp + r * math.sin(a))))
            return out

        await finger_line([(200, 300), (500, 360)]); await finger_line([(200, 500), (500, 560)])
        base = await n(); check(base == 2, f'two finger strokes drawn ({base})')

        # 1. cancel one finger, release the other quickly: no undo
        await ev('pointerdown', 11, cxp - 30, cyp); await ev('pointerdown', 12, cxp + 30, cyp)
        await ev('pointercancel', 11, cxp - 30, cyp); await ev('pointerup', 12, cxp + 30, cyp)
        await pg.wait_for_timeout(100); check(await n() == base, 'cancelled contact never triggers two-finger undo')
        # 2. a real finger stroke interrupted by a second finger: no undo of earlier art
        await ev('pointerdown', 21, cxp - 60, cyp)
        for k in range(1, 9): await ev('pointermove', 21, cxp - 60 + 6 * k, cyp); await pg.wait_for_timeout(15)
        await ev('pointerdown', 22, cxp + 60, cyp); await ev('pointerup', 21, cxp - 12, cyp); await ev('pointerup', 22, cxp + 60, cyp)
        await pg.wait_for_timeout(100); check(await n() == base, 'interrupted finger stroke + tap: no ink, no undo')
        # 3. genuine quick two-finger tap still undoes
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cxp - 30, 'y': cyp, 'id': 1}, {'x': cxp + 30, 'y': cyp, 'id': 2}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(100)
        check(await n() == base - 1, 'quick two-finger tap undoes'); await pg.evaluate('document.getElementById("redo").click()')

        # 4. zoom clamp keeps rotation working at the limit
        V0 = await V(); fitz = zoom(V0)
        await pinch(ring(20, 170, 0, 0)); await pinch(ring(20, 170, 0, 0)); await pinch(ring(20, 170, 0, 0))
        await pinch(ring(20, 170, 0, 0)); Vm = await V()
        check(abs(zoom(Vm) / fitz - 24) < .01, f'zoom clamps at 24x ({zoom(Vm) / fitz:.2f})')
        await pinch(ring(80, 160, 0, 20)); Vr = await V()
        check(abs(zoom(Vr) / fitz - 24) < .01 and abs(ang(Vr) - 20) < 1, f'rotation still works at the zoom limit ({ang(Vr):.1f} deg)')
        await pg.eval_on_selector('#fit','b=>b.click()')
        # 5. rotation snap with hysteresis
        await pinch(ring(80, 80, 0, 3)); check(abs(ang(await V())) < 1e-6, 'rotation within 4 deg snaps to 0')
        await pg.eval_on_selector('#fit','b=>b.click()'); await pinch(ring(80, 80, 0, 3) + ring(80, 80, 3, 6, 4)); a36 = ang(await V())
        await pg.eval_on_selector('#fit','b=>b.click()'); await pinch(ring(80, 80, 0, 20)); await pinch(ring(80, 80, 0, 6)); a26 = ang(await V())
        check(abs(a36) < 1e-6 and abs(a26 - 26) < .5, f'hysteresis: inside 7 deg of a snap stays snapped ({a36:.2f}); away from snaps rotation is free ({a26:.2f})')
        await pg.eval_on_selector('#fit','b=>b.click()'); await pinch(ring(80, 80, 0, 3) + ring(80, 80, 3, 10, 6)); check(abs(ang(await V()) - 10) < .5, 'leaving the snap past 7 deg rotates freely')
        await pg.eval_on_selector('#fit','b=>b.click()')

        # 6. whole-image export equality across view changes
        h1, h2 = await pg.evaluate('[__studio.exportHash(1), __studio.exportHash(2)]')
        await pinch(ring(60, 120, 0, 33)); h1b, h2b = await pg.evaluate('[__studio.exportHash(1), __studio.exportHash(2)]')
        check(h1 == h1b and h2 == h2b, 'export 1x and 2x identical (all pixels) after zoom/rotate')
        await pg.eval_on_selector('#fit','b=>b.click()')

        # 7. pen + palm: touches during a pen stroke are ignored, the pen stroke commits with raw pressure
        await pg.eval_on_selector('[data-tool=pencil]', 'b=>b.click()')
        await pg.evaluate("(()=>{__studio.prefs.curve=[[0,0],[.5,.3],[1,1]];})()")
        s = await S(); before = await n(); V1 = await V()
        forces = [.2, .35, .5, .65, .8, .9]
        x0, y0 = s(300, 900); x1, y1 = s(800, 1000)
        await cdp.send('Input.dispatchMouseEvent', {'type': 'mousePressed', 'x': x0, 'y': y0, 'button': 'left', 'clickCount': 1, 'pointerType': 'pen', 'force': forces[0]})
        for i, f in enumerate(forces[1:], 1):
            t = i / (len(forces) - 1)
            await cdp.send('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': x0 + (x1 - x0) * t, 'y': y0 + (y1 - y0) * t, 'button': 'left', 'buttons': 1, 'pointerType': 'pen', 'force': f})
            if i == 2:   # palm lands and drags with two contacts mid-stroke
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cxp, 'y': cyp + 200, 'id': 5}, {'x': cxp + 60, 'y': cyp + 210, 'id': 6}]})
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cxp + 40, 'y': cyp + 230, 'id': 5}, {'x': cxp + 120, 'y': cyp + 260, 'id': 6}]})
                await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await cdp.send('Input.dispatchMouseEvent', {'type': 'mouseReleased', 'x': x1, 'y': y1, 'button': 'left', 'pointerType': 'pen', 'force': 0})
        await pg.wait_for_timeout(100)
        st = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;const l=p.layers.find(l=>l.id===p.selectedLayerId);return l.strokes.at(-1)})()')
        V2 = await V()
        check(await n() == before + 1 and V1 == V2, 'palm during a pen stroke: no cancel, no view change, stroke committed')
        raws = [round(q['pressure'], 2) for q in st['raw']]
        check(raws[0] == .2 and max(raws) == .9 and raws[-1] == .9, f'raw stylus pressure stored; pen-up 0 is not a taper ({raws})')
        check(abs(st['points'][0]['pressure'] - 0.12) < .01, f"Firm curve applied to stylus pressure (.2 -> {st['points'][0]['pressure']:.3f})")
        prefs = await pg.evaluate('__studio.prefs')
        check(prefs['fingerDraw'] is False and prefs['penPolicySet'] is True, 'first stylus use switches one finger to pan, once')
        # one finger now pans and does not draw
        before = await n(); Va = await V(); await finger_line([(400, 400), (600, 500)]); Vb = await V()
        check(await n() == before and abs(Va['e'] - Vb['e']) > 20, 'with a stylus, one finger pans instead of drawing')
        await pg.eval_on_selector('#fit','b=>b.click()')
        # mouse/finger never get fake pressure from the curve
        await pg.evaluate("(()=>{__studio.prefs.fingerDraw=true})()"); await finger_line([(300, 1200), (700, 1250)])
        st = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;const l=p.layers.find(l=>l.id===p.selectedLayerId);return l.strokes.at(-1)})()')
        check(all(abs(q['pressure'] - .5) < 1e-9 for q in st['points']), 'finger stroke keeps even pressure (no curve on non-stylus input)')

        # 8. shapes: atomic commits, one undo each
        await pg.click('[data-tool=line]')
        async def shape(kind, a, c):
            await close(); await pg.click(f'#shape-strip [data-shape={kind}]')
            await finger_line([a, c], 8)
        for kind, a, c, k in [('rect', (200, 300), (600, 700), 4), ('ellipse', (300, 800), (900, 1100), 1), ('circle', (600, 600), (750, 600), 1)]:
            before = await n(); await shape(kind, a, c)
            got = await n() - before
            await pg.evaluate('document.getElementById("undo").click()'); back = await n()
            check(got == k and back == before, f'{kind}: {got} edge(s) committed atomically, one undo removes all')
        await sheet('persp'); await pg.click('[data-mode="2"]'); await close()
        await close(); await pg.click('#shape-strip [data-shape=box]'); await close()
        before = await n(); await finger_line([(600, 1100), (720, 850)], 8); got = await n() - before
        await pg.evaluate('document.getElementById("undo").click()')
        check(got == 12 and await n() == before, f'2-point box: {got} edges in one step, one undo removes the box')
        before = await n(); await finger_line([(600, 250), (700, -30)], 8)
        check(await n() == before, 'box that would leave the page is refused, nothing drawn')
        # ruler angle snap (assist off)
        await close(); await pg.click('#shape-strip [data-shape=line]')
        if not await pg.evaluate('__studio.prefs.snapAngle'): await pg.eval_on_selector('#snap-angle','b=>b.click()')
        await close()
        a0 = (300, 1300); t = math.radians(37); await finger_line([a0, (a0[0] + 300 * math.cos(t), a0[1] - 300 * math.sin(t))], 6)
        st = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;const l=p.layers.find(l=>l.id===p.selectedLayerId);return l.strokes.at(-1)})()')
        q0, q1 = st['points'][0], st['points'][-1]
        check(abs(math.degrees(math.atan2(-(q1['y'] - q0['y']), q1['x'] - q0['x'])) - 30) < 1e-6, 'ruler snaps 37 deg to 30 deg')

        # 9. cache oracle: incremental screen buffers equal a full re-render after a mixed sequence
        await pg.eval_on_selector('[data-tool=pen]', 'b=>b.click()'); await finger_line([(150, 150), (1000, 250)])
        await sheet('layers'); await pg.click('#layer-add')
        await pg.evaluate('(()=>{const s=document.getElementById("layer-opacity");s.value=60;s.dispatchEvent(new Event("input"));s.dispatchEvent(new Event("change"))})()')
        await pg.evaluate('document.querySelectorAll(".sheet:not([hidden]) [data-close]").forEach(b=>b.click())')
        await pg.eval_on_selector('[data-tool=pencil]', 'b=>b.click()'); await finger_line([(150, 200), (900, 400), (300, 700)])
        await pg.click('[data-tool=eraser]'); await finger_line([(400, 150), (400, 800)])
        await pg.eval_on_selector('[data-tool=pen]', 'b=>b.click()'); await finger_line([(200, 1000), (900, 1100)])
        await pg.evaluate('document.getElementById("undo").click()'); await pg.evaluate('document.getElementById("redo").click()')
        await finger_line([(250, 1200), (950, 1150)])
        diff = await pg.evaluate('__studio.screenDiff()')
        check(diff['count'] == 0, f"screen cache equals full re-render (pixels off by >2: {diff['count']}, max {diff['max']})")

        # 10. VP edit cancelled mid-drag rolls back
        await sheet('persp'); await pg.click('#edit'); await close()
        g0 = await pg.evaluate('__studio.studio.snapshot().project.geometry.vps')
        s = await S(); vx, vy = await pg.evaluate('(([x,y])=>__studio.toClient(x,y))', [g0[1]['x'], g0[1]['y']])
        vx, vy = min(vx, box['x'] + box['width'] - 16), vy
        await ev('pointerdown', 31, vx, vy); await ev('pointermove', 31, vx - 40, vy + 30); await ev('pointercancel', 31, vx - 40, vy + 30)
        g1 = await pg.evaluate('__studio.studio.snapshot().project.geometry.vps')
        check(g0 == g1, 'cancelled vanishing-point drag rolls back')
        await sheet('persp'); await pg.click('#edit'); await close()

        # 11. resize during a pinch: no undo, no stuck contacts, next finger stroke draws
        before = await n()
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cxp - 40, 'y': cyp, 'id': 1}, {'x': cxp + 40, 'y': cyp, 'id': 2}]})
        await pg.set_viewport_size({'width': 393, 'height': 800}); await pg.wait_for_timeout(150)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(150)
        await pg.set_viewport_size({'width': 393, 'height': 851}); await pg.wait_for_timeout(150)
        check(await n() == before, 'resize mid-pinch: no undo')
        await finger_line([(300, 600), (700, 640)]); check(await n() == before + 1, 'after resize the next finger stroke draws normally')

        check(not errs, f'no page errors {errs[:2]}')
        await b.close()
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    print(f'{len(results) - len(bad)}/{len(results)} checks passed'); sys.exit(1 if bad else 0)
asyncio.run(main())
