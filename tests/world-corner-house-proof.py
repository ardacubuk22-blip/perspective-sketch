import asyncio, os, math, re, pathlib
from playwright.async_api import async_playwright, expect
out=pathlib.Path(os.environ.get('CORNER_OUT','/tmp/corner-work'))
base=os.environ.get('BASE','http://127.0.0.1:8765')
async def main():
 async with async_playwright() as p:
  exe=os.environ.get('CHROME','/usr/bin/google-chrome')
  b=await p.chromium.launch(executable_path=exe,args=['--no-sandbox','--disable-gpu'])
  pg=await b.new_page(viewport={'width':393,'height':851},accept_downloads=True, service_workers='block')
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  async def choose(i=0):
   await pg.locator('#city-plot-menu summary').click();await pg.locator(f'[data-plot-choice="{i}"]').click()
  async def panel(name):
   await pg.locator(f'[data-sheet="{name}"]').click()
  async def close(name):
   await pg.get_by_role('button',name='Close '+name,exact=True).click()
  async def tool(name):
   await pg.locator(f'[data-tool="{name}"]').click()
  async def color(value):
   await panel('color')
   h=pg.locator('#hex');await h.fill(value);await h.press('Tab')
   await close('colour')
  brush_units=3
  async def width(value):
   nonlocal brush_units
   brush_units=value
   await panel('brush');await pg.locator('#size').fill(str(value));await close('brush')
  async def use(t,c,w):
   await tool(t);await color(c);await width(w)
  rect=None
  async def line(points,steps=2):
   nonlocal rect
   if rect is None: rect=await pg.locator('#view').bounding_box()
   coords=[(rect['x']+rect['width']*x,rect['y']+rect['height']*y) for x,y in points]
   await pg.mouse.move(*coords[0]);await pg.mouse.down()
   for pt in coords[1:]: await pg.mouse.move(*pt,steps=steps)
   await pg.mouse.up()
  async def lines(paths,steps=2):
   for pts in paths:await line(pts,steps)
  async def add_layer(name,back=False):
   await panel('layers')
   if back: await pg.locator('#layer-list button.name').last.click()
   await pg.locator('#layer-add').click()
   if back:
    await expect(pg.locator('#layer-down')).to_be_enabled()
    await pg.locator('#layer-down').click()
    await expect(pg.locator('#layer-list li').last).to_have_class('on')
   await pg.locator('#layer-rename').click()
   field=pg.locator('#layer-list input').first;await field.fill(name);await field.press('Enter')
   await close('layers')
  async def png(name):
   await panel('file')
   async with pg.expect_download() as d:await pg.locator('#export-1').click()
   await (await d.value).save_as(out/name)
   await close('export')
  async def jsonfile(name):
   await panel('file')
   async with pg.expect_download() as d:await pg.locator('#backup').click()
   await (await d.value).save_as(out/name)
   await close('export')
  def wave(xy, n=8):
   return [(xy[0]+.005*math.cos(i),xy[1]+.004*math.sin(i)) for i in range(n)]
  # Dense narrow rulings fill a polygon using real Studio strokes, no data injection.
  async def wash(poly, step=.017, inset=.016):
   nonlocal rect
   if rect is None:rect=await pg.locator('#view').bounding_box()
   rad=brush_units*min(rect['width']/1200,rect['height']/2100)*.51
   rx=(rad+1.2)/rect['width'];ry=(rad+1.2)/rect['height']
   low,hi=min(y for x,y in poly),max(y for x,y in poly)
   usable=hi-low-2*ry
   if usable<=0:return
   count=max(2,math.ceil(usable/max(.002,rad*1.50/rect['height'])))
   def crossings(y):
    pairs=[]
    for k,(x1,y1) in enumerate(poly):
     x2,y2=poly[(k+1)%len(poly)]
     if min(y1,y2)<=y<max(y1,y2):pairs.append(x1+(x2-x1)*(y-y1)/(y2-y1))
    return (min(pairs),max(pairs)) if len(pairs)>1 else None
   for i in range(count+1):
    y=low+ry+.0002+(usable-.0004)*i/count
    b=[crossings(y+d) for d in [-ry,0,ry]]
    if all(b):
     left=max(x[0] for x in b)+rx;right=min(x[1] for x in b)-rx
     if left<right:await line([(left,y),(right,y)],2)
  await pg.goto(base+'/world/')
  await pg.locator('#expand').click();await choose();await pg.locator('#city-plot-studio').click()
  await expect(pg.locator('#city-send-shortcut')).to_contain_text('plot 1')
  await panel('persp');await pg.locator('[data-mode= "2"]').click()
  guide=pg.locator('#sheet-persp [data-toggle=guide]')
  if await guide.get_attribute('aria-pressed')=='true':await guide.click()
  await close('perspective')
  await tool('pen')
  main=[[(.19,.46),(.50,.51),(.81,.45)],[(.19,.46),(.19,.65),(.50,.73),(.81,.64),(.81,.45)],
       [(.50,.51),(.50,.73)],[(.19,.46),(.40,.39),(.70,.37),(.81,.45)],
       [(.50,.51),(.70,.37)],[(.19,.49),(.50,.55),(.81,.48)]]
  await lines(main,4);await add_layer('Windows and doors')
  details=[]
  for i in range(3):
   x=.24+i*.075;y=.535+i*.014;z=.58+i*.015
   details += [[(x,y),(x+.045,y+.009),(x+.045,z+.009),(x,z),(x,y)],[(x+.022,y+.004),(x+.022,z+.004)]]
  for i in range(2):
   x=.60+i*.092;y=.55-i*.019;z=.61-i*.023
   details += [[(x,y),(x+.065,y-.014),(x+.065,z-.016),(x,z),(x,y)],[(x,y+.024),(x+.065,y+.01)]]
  details += [[(.54,.718),(.54,.616),(.588,.605),(.588,.704)],[(.54,.665),(.588,.652)],
              [(.15,.649),(.50,.762),(.852,.644)],[(.15,.669),(.50,.783),(.852,.666)]]
  await lines(details,4);await add_layer('Original graphite details')
  await lines([[(.205+i*.017,.659+i*.005),(.218+i*.017,.671+i*.005)] for i in range(10)])
  await png('corner-before.png')
  # The layer below the original line work keeps the geometry intact.
  await add_layer('Ochre plaster and slate shade',back=True)
  pl=[(.19,.492),(.50,.55),(.498,.731),(.192,.653)]
  pr=[(.50,.55),(.81,.48),(.808,.643),(.504,.729)]
  await use('pen','#E6C89B',35);await wash(pl)
  await use('pen','#B6C2BC',35);await wash(pr)
  await use('pen','#E9D9B7',32);await wash([(.19,.46),(.40,.39),(.70,.37),(.50,.51)],.014)
  await use('pen','#B5A294',31);await wash([(.50,.51),(.70,.37),(.81,.45)],.014)
  await use('pen','#D8B386',25);await line([(.21,.498),(.49,.553)]);await use('pen','#93A9A4',25);await line([(.51,.553),(.79,.489)])
  # Ground shadow tapers to the right; drawn beneath the walls.
  await add_layer('Afternoon cast shadow',back=True)
  await use('pen','#BAC5BF',35);await wash([(.50,.731),(.81,.645),(.945,.680),(.66,.764),(.53,.780)],.013)
  await use('pen','#DCD8C7',31);await wash([(.15,.654),(.50,.758),(.85,.646),(.86,.661),(.50,.779),(.15,.674)],.010,.009)
  # Select top, then add new finish layers above the original.
  await panel('layers')
  await pg.locator('#layer-list button.name').first.click()
  await close('layers')
  await add_layer('Walnut, sky glass and graphite edges')
  await use('pen','#465E64',12)
  for i in range(3):
   x=.24+i*.075;y=.535+i*.014;z=.58+i*.015
   await wash([(x+.001,y+.001),(x+.044,y+.010),(x+.044,z+.009),(x+.001,z)],.004,.006)
  for i in range(2):
   x=.60+i*.092;y=.55-i*.019;z=.61-i*.023
   await wash([(x+.001,y+.001),(x+.064,y-.014),(x+.064,z-.016),(x+.001,z)],.004,.006)
  await use('pen','#936B4C',20)
  for i in range(6):await line([(.546+i*.0062,.620-i*.0014),(.546+i*.0062,.710-i*.0019)])
  await use('sketch','#51463A',8)
  await lines([[(.19,.46),(.40,.39)],[(.40,.39),(.70,.37)],[(.70,.37),(.81,.45)],[(.19,.46),(.50,.51)],[(.50,.51),(.81,.45)],[(.19,.46),(.19,.65)],[(.19,.65),(.50,.73)],[(.50,.73),(.81,.64)],[(.81,.64),(.81,.45)],[(.50,.51),(.50,.73)],[(.54,.716),(.54,.616)],[(.54,.616),(.588,.605)],[(.588,.605),(.588,.705)]])
  await use('sketch','#E4DCC0',5)
  for i in range(3):
   x=.24+i*.075;y=.535+i*.014;z=.58+i*.015
   await line([(x+.022,y+.006),(x+.022,z+.005)])
   await line([(x+.003,y+.020),(x+.041,y+.027)])
  for i in range(2):
   x=.60+i*.092;y=.55-i*.019
   await line([(x+.003,y+.025),(x+.062,y+.012)])
  await use('pencil','#786957',10)
  await lines([[(.19,.667),(.26,.693),(.50,.767),(.71,.694),(.85,.651)],
               [(.13,.674),(.22,.701),(.27,.704)],[(.59,.756),(.72,.783),(.88,.729)],[(.62,.763),(.71,.784),(.85,.741)]])
  await use('pencil','#87978F',6)
  for i in range(12):
   x=.517+i*.021;y=.712-i*.0065
   await line([(x,y),(x+.021,y-.015)])
  await add_layer('Garden and reflected light')
  await use('pencil','#6C7960',14)
  for x,y in [(.145,.653),(.842,.634),(.882,.664)]:
   for j in range(5):
    dx=(j-2)*.008;dy=.017+(j%3)*.006
    await line([(x,y),(x+dx*.6,y-dy*.65),(x+dx,y-dy)],4)
    await line(wave((x+dx,y-dy)),1)
  await use('pencil','#A1A981',12)
  for x,y in [(.145,.653),(.842,.634),(.882,.664)]:
   for j in range(3):await line(wave((x-.011+j*.007,y-.023+(j%2)*.006)),1)
  await png('corner-after.png');await jsonfile('Corner-House-Studio.json')
  await expect(pg.locator('#undo')).to_be_enabled()
  await pg.locator('#city-send-shortcut').click();await pg.locator('#build-name').fill('Corner House · Afternoon');await pg.locator('#build-place').click()
  await pg.locator('[data-place-on="0"]').click();await expect(pg.locator('[data-plot="0"] image')).to_have_count(1)
  await choose()
  await pg.screenshot(path=out/'corner-city.png')
  await pg.locator('#city-plot-studio').click()
  await expect(pg.locator('#city-send-shortcut')).to_contain_text('plot 1')
  await panel('layers');await expect(pg.locator('#layer-list .name')).to_have_count(7)
  assert not errors,errors
  await b.close(); print('Before, after, editable backup and city placement verified')
asyncio.run(main())
