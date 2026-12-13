import asyncio,json,math,random
from pathlib import Path
from playwright.async_api import async_playwright,expect
OUT=Path("/tmp/knight-proof")
OUT.mkdir(exist_ok=True)
rng=random.Random(71)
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
 await p.locator('#sheet-persp [data-toggle=guide]').click()
 await p.get_by_role('button',name='Close perspective').click()
 def ell(cx,cy,rx,ry,start=0,end=2*math.pi,n=32):
  return [(cx+rx*math.cos(start+(end-start)*i/n),cy+ry*math.sin(start+(end-start)*i/n)) for i in range(n+1)]
 def ellipse_poly(cx,cy,rx,ry,n=12):return ell(cx,cy,rx,ry,n=n)[:-1]
 def seg(path):return [[a,b] for a,b in zip(path,path[1:])]
 await layer('01 • Midnight paper',False)
 await fills('#1E2430',[[(2,2),(1198,2),(1198,1598),(2,1598)]])
 await layer('02 • Knight facets and plinth')
 # Each plane is painted in Studio with a user-placed polygon, not a rendered import.
 E=(449,272); F=(503,463); G=(469,503); H=(271,676); I=(250,721); J=(300,756)
 K=(472,716); L=(521,657); M=(494,809); N=(431,979); O=(449,1055)
 P=(603,1110); Q=(730,1049); R=(783,898); S=(758,821); T=(849,688)
 U=(790,662); W=(838,396); X=(654,417); Y=(700,501); Z=(728,674)
 await fills('#222A35',[ellipse_poly(622,1425,305,42)])
 await fills('#36414C',[ellipse_poly(608,1319,226,69)])
 await fills('#2C3640',[[(383,1319),(398,1382),(447,1420),(536,1442),(647,1446),(742,1431),(816,1393),(833,1319),(793,1354),(703,1378),(607,1387),(507,1380),(425,1357)]])
 await fills('#404B53',[[(488,1179),(522,1165),(705,1165),(745,1184),(767,1305),(733,1334),(671,1351),(571,1350),(495,1328),(459,1302)]])
 await fills('#515C62',[ellipse_poly(610,1112,199,73)])
 await fills('#3F4953',[[(411,1112),(425,1162),(470,1190),(555,1205),(655,1206),(747,1185),(795,1155),(807,1112),(772,1144),(702,1169),(610,1183),(521,1170),(447,1146)]])
 await fills('#373E46',[[E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,W]])
 await fills('#505961',[[E,F,(575,482),X,W],[(575,482),Y,Z,K,J,(284,708),G]])
 await fills('#5C676D',[[G,(575,482),(284,708),H],[(284,708),J,I,H]])
 await fills('#353F49',[[Y,Z,(697,828),(693,956),Q,R,S,T,U,W,X]])
 await fills('#46515C',[[K,Z,(697,828),(595,875),M],[M,(595,875),(601,996),P,O,N]])
 await fills('#556168',[[(595,875),(697,828),(693,956),Q,P,(601,996)]])
 await fills('#343840',[[H,I,(266,746),J,(284,708)]])
 await layer('03 • Construction and hand shading')
 # Quiet scaffold: diagonals test the planes and unclosed extensions keep it a sketch.
 construction=[[(374,222),(878,406)],[(431,231),(530,503)],[(608,399),(603,1468)],
               [(504,445),(513,848)],[(510,872),(497,1179)],[(239,805),(710,502)],
               [(246,862),(510,938)],[(519,939),(806,792)],[(385,1075),(805,1075)],
               [(357,1319),(862,1319)],[(496,1190),(480,1375)],[(737,1194),(764,1373)],
               [(322,1019),(511,1134)],[(639,1391),(781,1291)]]
 await strokes('sketch','#778A9C',4,construction)
 arcs=[ell(610,1112,199,73,math.pi,2*math.pi),ell(610,1164,175,53,math.pi,2*math.pi),ell(608,1319,226,69,math.pi,2*math.pi),
       ell(610,1303,151,48,math.pi,2*math.pi),ell(608,1380,218,63,math.pi,2*math.pi)]
 await strokes('pencil','#83939F',5,arcs)
 hatch=[]
 for i in range(16):
  a=725+i*2.7;y=545+i*16
  hatch.append([(a,y),(a+16,y-31),(a+25,y-42)])
 for i in range(11):
  a=445+i*8;y=1001+i*4
  hatch.append([(a,y),(a+26,y-35)])
 for i in range(12):
  a=489+i*12;y=1265+rng.uniform(0,16)
  hatch.append([(a,y),(a+5,y+42)])
 await strokes('pencil','#82929E',5,hatch)
 shadow=[]
 for i in range(13):
  a=472+i*19;shadow.append([(a,1450+rng.uniform(-4,6)),(a+65,1447+rng.uniform(-3,9))])
 await strokes('pencil','#536273',8,shadow)
 await layer('04 • Chalk structure and contour')
 heavy=seg([E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S])+seg([E,W,U,T,S])
 heavy+=[ [G,(575,482)],[H,(284,708)],[(284,708),J],[(575,482),X],[X,Y],[Y,Z],[Z,R] ]
 await strokes('sketch','#F1EDE1',9,heavy)
 secondary=seg([F,(575,482),(284,708)])+seg([K,Z,(697,828),(595,875),M])+seg([(595,875),(601,996),P])+seg([Q,(693,956),(697,828)])+seg([X,(622,456),Y])
 await strokes('sketch','#BCC9CC',6,secondary)
 # Circular chess base: assembled from elliptical rims, not a flat rectangle.
 rings=[ell(610,1112,199,73,.03,math.pi-.03),ell(610,1159,188,48,0,math.pi),
        ell(610,1190,151,36,0,math.pi),ell(610,1303,151,48,0,math.pi),
        ell(608,1319,226,69,.02,math.pi-.02),ell(608,1380,218,64,.015,math.pi-.015)]
 await strokes('pencil','#F2EEE0',13,rings)
 await strokes('pen','#D7DBD1',4,[ell(608,1319,226,69,math.pi,2*math.pi),ell(610,1112,199,73,math.pi,2*math.pi),
  [(411,1112),(425,1158)],[(808,1114),(796,1157)],[(488,1181),(461,1304)],[(738,1181),(765,1304)],
  [(382,1317),(390,1379)],[(833,1319),(826,1378)]])
 await layer('05 • White accents and engraved detail')
 await strokes('pen','#FFF7E9',4,[
   [(261,710),(273,735),(296,747)],[(283,694),(305,671)],[(316,650),(405,567)],[(422,550),(466,515)],
   [(451,270),(494,287)],[(785,378),(830,396)],[(542,479),(573,484),(606,473)],
   [(604,542),(627,533),(642,543),(625,551),(605,543)],
   [(311,715),(327,711)],[(305,720),(315,725)],[(727,1027),(713,1044),(670,1069)],
   [(408,1361),(443,1396),(508,1420)],[(670,1435),(731,1420),(780,1396)],
   [(449,1086),(478,1105)],[(588,1187),(638,1188)],[(535,1353),(575,1361)] ])
 await strokes('pencil','#D7E0DB',7,[
   [(603,552),(617,562),(633,559)],[(517,453),(535,474)],[(450,1001),(451,1032),(467,1055)],
   [(580,1111),(611,1119),(637,1111)],[(437,1318),(452,1340)],[(772,1298),(779,1325)] ])
 await p.screenshot(path=str(OUT/'Knight-Studio.png'))
 async def download(sel,name):
  async with p.expect_download() as d:await p.locator(sel).click()
  await (await d.value).save_as(str(OUT/name))
 await p.locator('[data-sheet=file]').click()
 await download('#export-1','Chalk-Knight.png')
 await download('#backup','Chalk-Knight-Studio.json')
 obj=json.loads((OUT/'Chalk-Knight-Studio.json').read_text())
 assert len(obj['layers'])==5
 assert sum(len(l['strokes']) for l in obj['layers'])>115
 await p.get_by_role('button',name='Close export').click()
 await p.wait_for_function("JSON.parse(localStorage.getItem('psst-project-v2-area-v1')||'{}').layers?.length===5")
 await p.reload();await p.wait_for_function('Boolean(window.__studio)')
 assert await p.evaluate('window.__studio.studio.snapshot().project.layers.length')==5
 assert not errors,errors
 print('Chalk knight drawn in Studio: five layers, native PNG export, editable project, reload PASS',flush=True)
 await p.close()
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  try:await run(b)
  finally:await b.close()
asyncio.run(main())
