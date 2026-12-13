"""Create one house through the Workshop's actual controls, then place it in the city.
No storage injection, no uploaded SVG, no mock art.
"""
import asyncio, os
from playwright.async_api import async_playwright

async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1024,'height':900},service_workers='block')
  base='http://127.0.0.1:8765'
  await page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
  await page.goto(base+'/world/')
  await page.locator('#expand').click()
  await page.locator('#city-plot-menu summary').click()
  await page.locator('[data-plot-choice="0"]').click()
  await page.locator('#city-plot-edit').click()
  await page.locator('#study-mode').select_option('blank')
  total=0
  async def pen(color,brush,tool='free'):
   await page.locator('#design-tool').select_option(tool)
   await page.locator('#build-brushes').get_by_role('button',name=brush,exact=True).click()
   await page.locator('#build-colors').get_by_role('button',name='Colour '+color).click()
  async def stroke(points):
   nonlocal total
   board=page.locator('#board')
   await board.scroll_into_view_if_needed()
   coords=await board.evaluate('''(b,pts)=>pts.map(([x,y])=>{
    const p=new DOMPoint(x,y).matrixTransform(b.getScreenCTM());return [p.x,p.y]})''',points)
   await page.mouse.move(*coords[0]);await page.mouse.down()
   for xy in coords[1:]:await page.mouse.move(*xy)
   await page.mouse.up()
   total+=1
   assert f'{total} / 40' in await page.locator('#build-feedback').inner_text()
  def quad(a,b,c,d,n):
   def lerp(p,q,t):return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
   out=[]
   for i in range(n):
    t=.05+.90*i/(n-1)
    row=[lerp(a,d,t),lerp(b,c,t)]
    out+=row if i%2==0 else row[::-1]
   return out
  A,B,C,D,E,F,H,J=(164,307),(341,385),(341,484),(164,406),(503,313),(503,412),(245,207),(422,285)
  teal='#263d40';sage='#66836b';wood='#bd9051';paper='#d9c6a3';clay='#a63f36';blue='#456f83'
  await pen(sage,'Marker')
  await stroke([(111,425),(309,531),(539,424)])
  await pen(paper,'Marker')
  await stroke(quad((173,320),(331,389),(331,470),(173,400),9))
  await stroke(quad((350,391),(493,327),(493,404),(350,469),9))
  await pen(clay,'Marker')
  await stroke(quad((173,303),(337,377),(411,290),(246,215),11))
  await pen(wood,'Marker')
  await stroke([(352,373),(487,313),(364,367),(475,311),(378,356),(461,306),(390,344),(448,302),(405,327),(434,298),(417,313),(425,296)])
  await pen(teal,'Ink')
  for poly in [[A,H,J,E,F,C,D,A,B,C],[A,B,J],[B,E],[(101,419),(312,533),(551,427),(505,403)],[(103,418),(165,387)]]:
   await stroke(poly)
  await pen(paper,'Pencil','line')
  for seg in [[(198,283),(362,354)],[(217,257),(381,330)],[(236,232),(403,305)]]:
   await stroke(seg)
  windows=[[(183,338),(219,354),(219,379),(183,363)],[(367,396),(421,372),(421,409),(367,433)],[(446,361),(480,346),(480,381),(446,396)]]
  await pen(blue,'Marker')
  for a,b,c,d in windows:
   inset=lambda q:[sum(v[k] for v in (a,b,c,d))/4*.14+q[k]*.86 for k in range(2)]
   await stroke(quad(*map(inset,[a,b,c,d]),4))
  await pen(teal,'Pencil')
  for a,b,c,d in windows:
   await stroke([a,b,c,d,a])
   mid=lambda p,q:((p[0]+q[0])/2,(p[1]+q[1])/2)
   await stroke([mid(a,b),mid(c,d)])
   await stroke([mid(a,d),mid(b,c)])
  await pen(wood,'Marker')
  await stroke(quad((251,383),(272,392),(272,445),(251,437),6))
  await pen(teal,'Pencil')
  await stroke([(247,443),(247,374),(279,388),(279,457)])
  await stroke([(270,419),(272,419),(272,421),(270,421),(270,419)])
  await pen(paper,'Marker')
  await stroke([(249,449),(274,461),(260,472),(282,480),(267,492)])
  await pen(sage,'Ink','oval')
  for bounds in [[(115,373),(145,402)],[(481,425),(513,453)],[(515,406),(540,428)]]:
   await stroke(bounds)
  await pen(sage,'Pencil')
  await stroke([(111,407),(118,392),(126,407),(134,389),(140,406),(149,392),(156,405)])
  await stroke([(473,457),(482,449),(487,458),(496,445),(504,453),(512,443),(519,449)])
  await page.locator('#build-name').fill('Courtyard House')
  await page.evaluate('window.scrollTo(0,0)')
  os.makedirs('/tmp',exist_ok=True)
  await page.screenshot(path='/tmp/world-artist-house-canvas.png',animations='disabled')
  art=await page.locator('#board').evaluate("""svg=>{
   const copy=svg.cloneNode(true);
   copy.removeAttribute('class');copy.removeAttribute('style');copy.removeAttribute('tabindex');
   copy.querySelector('#live')?.remove();
   return new XMLSerializer().serializeToString(copy);
  }""")
  with open('/tmp/world-artist-house.svg','w',encoding='utf-8') as f:f.write(art)
  await page.locator('#build-place').click()
  await page.locator('[data-place-on="0"]').click()
  await page.locator('[data-plot="0"] [data-city-art]').wait_for()
  await page.reload();await page.locator('#expand').click()
  await page.locator('[data-plot="0"] [data-city-art]').wait_for()
  await page.evaluate('window.scrollTo(0,0)')
  await page.screenshot(path='/tmp/world-artist-house-placed.png',animations='disabled')
  print(f'Courtyard House: {total} direct canvas strokes, placed and reopened.')
  await browser.close()

asyncio.run(main())
