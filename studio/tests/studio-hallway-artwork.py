import asyncio,json,math,random
from pathlib import Path
from playwright.async_api import async_playwright,expect
OUT=Path("/tmp/hallway-proof")
OUT.mkdir(exist_ok=True)
rng=random.Random(32)
async def run(browser):
 p=await browser.new_page(viewport={'width':850,'height':1080},accept_downloads=True)
 p.set_default_timeout(6000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 await p.goto('http://127.0.0.1:8765/studio/?test')
 await p.wait_for_function('Boolean(window.__studio)')
 async def tool(k): await p.locator(f'[data-tool={k}]').click()
 async def color(h):
  await p.locator('[data-sheet=color]').click()
  await p.locator('#hex').fill(h);await p.locator('#hex').press('Tab')
  await p.get_by_role('button',name='Close colour').click()
 async def width(n):
  await p.locator('[data-sheet=brush]').click()
  await p.locator('#size').evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}", n)
  await p.get_by_role('button',name='Close brush').click()
 async def layer(name,new=True,opacity=None):
  await p.locator('[data-sheet=layers]').click()
  if new:await p.locator('#layer-add').click()
  await p.locator('#layer-rename').click()
  await p.get_by_role('textbox',name='Layer name').fill(name)
  await p.get_by_role('textbox',name='Layer name').press('Enter')
  if opacity is not None:
   await p.locator('#layer-opacity').evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('change',{bubbles:true}));}",opacity)
  await p.get_by_role('button',name='Close layers').click()
 async def xy(pts):return await p.evaluate('pts=>pts.map(([x,y])=>window.__studio.toClient(x,y))',pts)
 async def fill(pts):
  for x,y in await xy(pts):await p.mouse.click(x,y)
  await expect(p.locator('#area-apply')).to_be_enabled()
  await p.locator('#area-apply').click()
 async def fills(h,polys):
  await color(h);await tool('area')
  for pts in polys:await fill(pts)
 async def stroke(pts,steps=1):
  seq=await xy(pts);await p.mouse.move(*seq[0]);await p.mouse.down()
  for pt in seq[1:]:await p.mouse.move(*pt,steps=steps)
  await p.mouse.up()
 async def strokes(k,h,n,paths):
  await tool(k);await color(h);await width(n)
  for pts in paths:await stroke(pts)
 await p.locator('[data-sheet=persp]').click()
 await p.locator('[data-mode="1"]').click()
 await p.locator('#sheet-persp [data-toggle=guide]').click()
 await p.get_by_role('button',name='Close perspective').click()
 g=await p.evaluate("window.__studio.studio.snapshot().project.geometry")
 V=(g['vps'][0]['x'],g['vps'][0]['y'])
 A,B,C,D=(124,132),(1076,132),(1076,1468),(124,1468)
 end=.036
 def mix(a,b,t):return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
 def ray(a,t):return mix(V,a,t)
 def floor(x,t):return ray(mix(D,C,x),t)
 def ceiling(x,t):return ray(mix(A,B,x),t)
 def wall(r,t,y):return ray(mix(B if r else A,C if r else D,y),t)
 def quad(side,t1,t2,y1,y2):
  return [wall(side,t1,y1),wall(side,t2,y1),wall(side,t2,y2),wall(side,t1,y2)]
 await layer('01 • Plaster, ceiling & floor',False)
 await fills('#D8BE88',[[A,D,ray(D,end),ray(A,end)]])
 await fills('#E4CEA0',[[B,C,ray(C,end),ray(B,end)]])
 await fills('#D6C4A1',[[A,B,ray(B,end),ray(A,end)]])
 await fills('#C3BFA7',[[D,C,ray(C,end),ray(D,end)]])
 await fills('#35363A',[[ray(q,end) for q in [A,B,C,D]]])
 # Receding checkerboard with a separate far threshold.
 rows=[1,.764,.608,.503,.424,.361,.309,.266,.23,.199,.172,.148,.126,.107,.089,.073,.059,.047,end]
 coal=[];slate=[];stone=[]
 tile_rows=rows[:11]+[.135,.103,.074,.047]
 for i,(t,u) in enumerate(zip(tile_rows,tile_rows[1:])):
  for k in range(4):
   q=[floor(k/4,t),floor((k+1)/4,t),floor((k+1)/4,u),floor(k/4,u)]
   (coal if (i+k)%2==0 and (i*3+k)%5 else slate if (i+k)%2==0 else stone if (i*5+k)%6==0 else []).append(q)
 await layer('02 • Worn checkerboard')
 await fills('#384448',coal);await fills('#49555A',slate);await fills('#D9CBA8',stone)
 await strokes('line','#B5B1A0',2,[[floor(0,t),floor(1,t)] for t in rows[:12]]+[[floor(k/4,1),floor(k/4,end)] for k in range(1,4)])
 # Small long light scumbles, drawn with genuine paper-grain pencil.
 await layer('03 • Light wash & graphite grain',opacity=64)
 wallfade=[[],[]]
 for side in [0,1]:
  for _ in range(31):
   t=rng.uniform(.26,.985);dy=rng.uniform(.032,.163);y=rng.choice([rng.uniform(.08,.25),rng.uniform(.71,.958)])
   w=wall(side,t,y);z=wall(side,t,min(.995,y+dy))
   wallfade[side].append([w,((w[0]+z[0])*.5+rng.uniform(-2,2),(w[1]+z[1])*.5),z])
 await strokes('pencil','#93734E',15,wallfade[0]);await strokes('pencil','#A08259',11,wallfade[1])
 hatches=[]
 for side in [0,1]:
  for _ in range(22):
   t=rng.uniform(.22,.99)
   y=rng.choice([rng.uniform(.024,.11),rng.uniform(.77,.94)])
   hatches.append([wall(side,t,y),wall(side,t,min(.985,y+rng.uniform(.06,.15)))])
 await strokes('pencil','#625347',5,hatches)
 wash=[]
 for r in range(1,11):
  t=rows[r]
  for _ in range(3):
   x=.5+rng.uniform(-.103,.103);a=floor(x,t);b=floor(x+rng.uniform(-.028,.028),t*.96)
   wash.append([a,b])
 await strokes('pencil','#E0E7DC',35,wash)
 ceiling_glow=[]
 for t in [1,.79,.60,.44,.32,.22]:
  for x in [.425,.49,.56]:
   ceiling_glow.append([ceiling(x,t),ceiling(x,t*.82)])
 await strokes('pencil','#FFF6C8',42,ceiling_glow)
 # Doors and frames are drawn as their own, receding wall planes.
 await strokes('sketch','#A57655',5,[[wall(s,1,.516),wall(s,end,.516)] for s in [0,1]])
 await layer('04 • Doors, framed prints & ceiling lamps')
 doors=[(0,.56,.453,.39),(1,.655,.544,.318),(0,.258,.209,.39),(1,.30,.252,.38)]
 await fills('#574A42',[quad(s,t,u,top,1) for s,t,u,top in doors])
 await fills('#37373A',[quad(s,t-.016,u+.013,top+.021,.986) for s,t,u,top in doors])
 frames=[(0,.88,.72,.455,.642),(1,.915,.751,.429,.624),(0,.685,.594,.465,.621),(1,.515,.457,.462,.617),(0,.397,.337,.464,.619),(1,.411,.363,.46,.616),(0,.323,.285,.475,.613),(1,.227,.19,.465,.61)]
 await fills('#817260',[quad(s,t-.006,u-.010,a+.012,b+.015) for s,t,u,a,b in frames])
 await fills('#3A3A37',[quad(s,t,u,a,b) for s,t,u,a,b in frames])
 await fills('#E9DFC0',[quad(s,t-(t-u)*.14,u+(t-u)*.14,a+.013,b-.016) for s,t,u,a,b in frames])
 await fills('#ABAA91',[quad(s,t-(t-u)*.28,u+(t-u)*.25,a+.035,b-.041) for s,t,u,a,b in frames])
 await strokes('pencil','#4E5251',6,[[wall(s,t-(t-u)*.32,a+y*(b-a)),wall(s,u+(t-u)*.29,a+(y+rng.uniform(-.13,.13))*(b-a))] for s,t,u,a,b in frames for y in [.32,.39,.47,.58,.64,.69]])
 await strokes('pencil','#FBF3D6',5,[[wall(s,t-(t-u)*.20,a+.019),wall(s,u+(t-u)*.11,a+.025)] for s,t,u,a,b in frames])
 # Historic ceiling lamps: soft rings, then warm cores. Ellipses are true pointer paths.
 def ell(cx,cy,rx,ry,start=0,stop=2*math.pi,n=23):
  return [(cx+math.cos(start+(stop-start)*i/n)*rx,cy+math.sin(start+(stop-start)*i/n)*ry) for i in range(n+1)]
 lamps=[]
 for t in [.89,.627,.46,.344,.265,.204,.155,.119,.091]:
  cx,cy=ceiling(.51,t);lamps.append((cx,cy,46*t,22*t,t))
 await strokes('pencil','#FFF5C0',55,[[ (x-r*.48,y+3),(x+r*.48,y+3)] for x,y,r,k,t in lamps[:6]])
 await strokes('pen','#61564B',7,[ell(x,y,r,k) for x,y,r,k,t in lamps])
 await strokes('pen','#FFFAE5',14,[[ (x-r*.39,y+1),(x+r*.39,y+1)] for x,y,r,k,t in lamps[:5]])
 await strokes('pencil','#434344',12,[ell(x,y-1,r*1.04,k*1.13,math.pi,2*math.pi,14) for x,y,r,k,t in lamps[:5]])
 # Continuous one-point construction lines, then highlight the edges by hand.
 await layer('05 • Architectural ink & highlights')
 await strokes('sketch','#423C36',12,[[A,ray(A,end)],[B,ray(B,end)],[C,ray(C,end)],[D,ray(D,end)]])
 await strokes('sketch','#615847',6,[[wall(s,1,.957),wall(s,end,.957)] for s in [0,1]])
 await strokes('sketch','#9D8C71',4,[[ceiling(.28,1),ceiling(.28,end)],[ceiling(.73,1),ceiling(.73,end)]]+[[ceiling(0,t),ceiling(1,t)] for t in [.77,.598,.477,.378,.30,.235,.177,.137,.109,.081]])
 await strokes('pencil','#FEF5DF',9,[[wall(s,1,.012),wall(s,end,.012)] for s in [0,1]]+[[ceiling(0,t),ceiling(1,t)] for t in [.77,.598,.477,.378,.30,.235]])
 await strokes('sketch','#3E3630',8,[[A,B],[B,C],[C,D],[D,A]])
 await strokes('pencil','#F7F1D4',11,[[floor(.27,t),floor(.47,t*.97)] for t in [.82,.65,.53,.44,.36,.30,.25,.21]])
 await p.screenshot(path=str(OUT/'Hallway-Studio.png'))
 async def download(sel,name):
  async with p.expect_download() as d:await p.locator(sel).click()
  await (await d.value).save_as(str(OUT/name))
 await p.locator('[data-sheet=file]').click()
 await download('#export-1','Lamplight-Hallway.png')
 await download('#backup','Lamplight-Hallway-Studio.json')
 obj=json.loads((OUT/'Lamplight-Hallway-Studio.json').read_text())
 assert len(obj['layers'])==5 and obj['geometry']['mode']==1
 assert sum(len(l['strokes']) for l in obj['layers'])>180
 await p.get_by_role('button',name='Close export').click()
 await p.wait_for_function("JSON.parse(localStorage.getItem('psst-project-v2-area-v1')||'{}').layers?.length===5")
 await p.reload();await p.wait_for_function('Boolean(window.__studio)')
 assert await p.evaluate('window.__studio.studio.snapshot().project.layers.length')==5
 assert not errors,errors
 print('Actual Studio UI: five layers, native PNG and project export, reload PASS',flush=True)
 await p.close()
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  try: await run(b)
  finally:await b.close()
asyncio.run(main())
