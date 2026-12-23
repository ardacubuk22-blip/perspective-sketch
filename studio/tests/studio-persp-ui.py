# Claude: page fit, vanishing points on the horizon, 1-5 point modes, stylus point budget.
import asyncio, sys, math
from playwright.async_api import async_playwright
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/studio/index.html').split('?')[0] + '?test&page=auto'
results = []
def check(ok, msg): results.append((bool(ok), msg))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h, mob in [(393, 851, True), (1280, 900, False)]:
            c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=mob, is_mobile=mob); pg = await c.new_page()
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
            tag = f'{w}x{h}'
            box = await pg.locator('#view').bounding_box(); V = await pg.evaluate('__studio.V()')
            P = await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;return [p.width,p.height]})()')
            area = (P[0] * V['a']) * (P[1] * V['a']) / (box['width'] * box['height'])
            check(area > (.75 if mob else .5), f'{tag}: new page {P[0]}x{P[1]} fills {area:.0%} of the drawing area')
            # 2-point: drag VP1 far up/down in edit mode; both VPs stay on one horizon
            await pg.click('.bar [data-sheet=persp]'); await pg.click('[data-mode="2"]')
            normal = await pg.evaluate('__studio.V()')
            await pg.click('#edit')
            fitted = await pg.evaluate('__studio.V()')
            check(abs(normal['a'] - fitted['a']) < 1e-9, f'{tag}: entering VP edit preserves fitted page scale')
            await pg.eval_on_selector('#fit','b=>b.click()')
            overview = await pg.evaluate('__studio.V()')
            check(overview['a'] < fitted['a'], f'{tag}: All points opens a wider view')
            await pg.eval_on_selector('#fit','b=>b.click()')
            check(abs((await pg.evaluate('__studio.V()'))['a'] - fitted['a']) < 1e-9, f'{tag}: Fit page restores the large canvas')
            g = await pg.evaluate('__studio.studio.snapshot().project.geometry')
            marker = await pg.evaluate('__studio.marker(0)')
            x, y = box['x'] + marker['x'], box['y'] + marker['y']
            old_horizon = g['horizon']
            await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 30, y - 50, steps=6); await pg.mouse.up()
            g = await pg.evaluate('__studio.studio.snapshot().project.geometry')
            check(g['vps'][0]['y'] == g['vps'][1]['y'] == g['horizon'] and g['horizon'] != old_horizon, f"{tag}: edge-marker drag moves shared horizon to y={g['horizon']:.1f}")
            await pg.click('#edit-done')
            check(await pg.locator('#edit-done').is_hidden(), f'{tag}: Done exits edit mode')
            await pg.click('.bar [data-sheet=persp]')
            before = await pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)')
            await pg.locator('#guide-opacity').fill('65')
            await pg.locator('#guide-opacity').dispatch_event('change')
            check(await pg.locator('#guide-opacity-out').inner_text() == '65%', f'{tag}: opacity control updates')
            check(before == await pg.evaluate('JSON.stringify(__studio.studio.snapshot().project)'), f'{tag}: guide opacity does not alter artwork')
            await pg.click('.bar [data-sheet=persp]')
            # Test two distinct cases: a horizon passing through the safe viewport, and a fully off-view horizon.
            await pg.evaluate('''(()=>{const V=__studio.V(),g=__studio.studio.snapshot().project.geometry,r=document.querySelector('#view').getBoundingClientRect(),a=.4,k=3,c=V.a*Math.cos(a)*k,s=V.a*Math.sin(a)*k,x=g.width/2,y=g.horizon;__studio.setView({a:c,b:s,c:-s,d:c,e:r.width/2-c*x+s*y,f:r.height/2-s*x-c*y})})()''')
            on = await pg.evaluate('''(()=>{const g=__studio.studio.snapshot().project.geometry,V=__studio.V();const S=(x,y)=>({x:V.a*x+V.c*y+V.e,y:V.b*x+V.d*y+V.f});
              const a=S(-1e4,g.horizon),b=S(1e4,g.horizon);return [0,1].map(i=>{const m=__studio.marker(i),d=Math.abs((b.x-a.x)*(a.y-m.y)-(a.x-m.x)*(b.y-a.y))/Math.hypot(b.x-a.x,b.y-a.y);return [m.lineOutside,d]})})()''')
            check(all(not outside and d < .5 for outside, d in on), f'{tag}: rotated and zoomed, visible horizon markers aligned ({on})')
            await pg.evaluate('''(()=>{const V=__studio.V(),r=document.querySelector('#view').getBoundingClientRect();__studio.setView({...V,f:V.f+3*(r.width+r.height)})})()''')
            outside = await pg.evaluate('[__studio.marker(0),__studio.marker(1)]')
            check(all(m['off'] and m['lineOutside'] for m in outside), f'{tag}: fully off-view horizon explicitly marked as outside')
            await pg.eval_on_selector('#fit','b=>b.click()')
            # all five modes available and draw guides without errors
            for m in range(1, 6):
                await pg.click('.bar [data-sheet=persp]'); await pg.click(f'[data-mode="{m}"]'); await pg.click('.bar [data-sheet=persp]'); await pg.wait_for_timeout(80)
                gm = await pg.evaluate('__studio.studio.snapshot().project.geometry.mode')
                ink = await pg.evaluate('(()=>{const c=document.querySelector("canvas[data-layer=guides]"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})()')
                check(gm == m and ink > 2000, f'{tag}: {m}-point mode active with guides drawn ({ink} px)')
            check(await pg.is_disabled('#edit'), f'{tag}: Move points disabled in 5-point (no movable points)')
            await pg.click('.bar [data-sheet=persp]'); await pg.click('[data-mode="1"]'); await pg.click('.bar [data-sheet=persp]')
            # stylus-rate input: 240 Hz samples over a slow stroke are thinned, shapes still commit
            n0 = await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.length')
            V = await pg.evaluate('__studio.V()')
            S = lambda x, y: (box['x'] + V['a'] * x + V['c'] * y + V['e'], box['y'] + V['b'] * x + V['d'] * y + V['f'])
            await pg.mouse.move(*S(200, 600)); await pg.mouse.down()
            for k in range(1, 481): await pg.mouse.move(*S(200 + k * .5, 600 + k * .3))     # 480 tiny steps, like 2 s at 240 Hz
            await pg.mouse.up(); await pg.wait_for_timeout(100)
            st = await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.at(-1)')
            check(len(st['raw']) < 160 and abs(st['points'][-1]['x'] - 440) < 1.5, f"{tag}: slow 480-sample stroke stored as {len(st['raw'])} points, end kept")
            check(not errs, f'{tag}: no page errors {errs[:1]}')
            await c.close()
        await b.close()
    bad = [m for ok, m in results if not ok]
    for ok, m in results: print(('PASS ' if ok else 'FAIL ') + m)
    print(f'{len(results) - len(bad)}/{len(results)} checks passed'); sys.exit(1 if bad else 0)
asyncio.run(main())
