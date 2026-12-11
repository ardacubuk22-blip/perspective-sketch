# Real app regression, isolated fresh browser contexts only.
# Serve candidate repository root: python3 -m http.server 8765
# python3 tests/legacy-studio-layout-01.py http://127.0.0.1:8765
import sys, os, asyncio
from playwright.async_api import async_playwright
BASE=sys.argv[1].rstrip('/') if len(sys.argv)>1 else 'http://127.0.0.1:8765'
async def run():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  count=0
  for w,h in [(1024,768),(1180,820),(820,1180),(393,851),(851,393),(320,568)]:
   ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
   page=await ctx.new_page()
   await page.goto(BASE)
   await page.wait_for_function("typeof psOpen==='function' && typeof render==='function'")
   await page.evaluate("""()=>{S.mode='adult';psOpen(false,null,{title:'Layout fixture',canvas:{width:1600,height:1200},free:true});}""")
   await page.locator('#pssvg').wait_for()
   # Same actual route with a synthetic, non-user photo and manual VP state.
   await page.evaluate("""()=>{ps.photo={url:'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22400%22%20height=%22300%22/%3E',bw:400,bh:300,op:.5,show:false,lines:[],manual:true,analysisMode:0,roll:0};render(false,true);}""")
   board=page.locator('#ps .tr-board')
   before=await board.bounding_box()
   art=await page.evaluate("JSON.stringify({strokes:ps.strokes,vps:ps.vps,vb:ps.vb})")
   await page.locator('#ps [data-act=sgopen]').click()
   panel=page.locator('#ps .sg-panel')
   await panel.wait_for()
   after=await board.bounding_box();r=await panel.bounding_box()
   assert abs(before['height']-after['height'])<=2,(w,h,before,after)
   assert r['x']>=0 and r['x']+r['width']<=w+1 and r['y']+r['height']<=h+1,(w,h,r)
   assert after['height']>0
   count+=3
   await page.locator('#ps [data-act=sgopen]').click()
   await panel.wait_for(state='detached')
   assert await page.evaluate("JSON.stringify({strokes:ps.strokes,vps:ps.vps,vb:ps.vb})")==art,(w,h,'art/view changed')
   assert await page.locator('#ps [data-act=psfit]').count()==1
   count+=2
   await ctx.close()
  await b.close()
  print(f'{count}/{count} real app layout assertions passed')
asyncio.run(run())
