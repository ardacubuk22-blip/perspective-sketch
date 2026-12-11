# Run on a locally served candidate, NOT a user's production browser profile.
import asyncio, sys, os
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/studio/'
async def check_gallery_focus(pg):
  assert await pg.locator('.gallery-heading').is_visible()
  assert not await pg.locator('#export-1').is_visible()
  assert not await pg.locator('#new-project').is_visible()
  assert await pg.get_by_role('button',name='Back to drawing options').is_visible()
  assert await pg.evaluate("""()=>{
    const sheet=document.querySelector('#sheet-file').getBoundingClientRect();
    const card=document.querySelector('.project-card').getBoundingClientRect();
    return card.top>=sheet.top && card.bottom<=sheet.bottom+1;
  }"""), 'first gallery card must fit without scrolling'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  c=await b.new_context(viewport={'width':1024,'height':768});pg=await c.new_page()
  await pg.goto(BASE+'?test');await pg.wait_for_function('!!window.__studio')
  result=await pg.evaluate("""async()=>{
   const {openLibrary,record}=await import('./studio-library.mjs');let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};const id=i=>'p-'+String(i).padStart(16,'0');
   const a=await openLibrary(),b=await openLibrary(),r=record(id(1),'Old','{}'),q=record(id(2),'New','{}');await a.create([r,q]);check((await b.list()).length===2,'create');
   await a.save(q.id,1,'{"v":2}');try{await b.save(q.id,1,'stale');throw Error('accepted stale')}catch(e){check(e.message==='revision-conflict','stale')};
   check((await b.read(q.id)).raw==='{"v":2}','unchanged');
   try{await a.create([record(id(3),'Atomic','{}'),r]);throw Error('accepted duplicate')}catch(e){check(e.name==='ConstraintError','duplicate')};
   check(await a.read(id(3))===null,'rollback');a.close();b.close();return n;
  }""")
  await pg.evaluate("""()=>{const s=__studio.studio;s.begin(9,{x:100,y:100,pressure:.5});s.end(9,{x:200,y:200,pressure:.5});s.save(localStorage);}""")
  original=await pg.evaluate("localStorage.getItem('psst-project-v2')")
  await pg.click('[data-sheet=file]');await pg.fill('#project-name','Tablet study');await pg.select_option('#project-format','1600x1200');await pg.click('#new-project')
  await pg.wait_for_function("document.getElementById('save').textContent==='Saved in My drawings'")
  assert await pg.evaluate("localStorage.getItem('psst-project-v2')")==original
  assert await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.length')==0
  assert await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;return p.width===1600&&p.height===1200})()')
  await pg.reload();await pg.wait_for_function('!!window.__studio')
  assert await pg.evaluate('__studio.studio.snapshot().project.layers[0].strokes.length')==0
  await pg.click('[data-sheet=file]');await pg.click('#my-projects')
  await pg.get_by_role('button',name='Previous drawing',exact=True).click()
  await pg.wait_for_function('__studio.studio.snapshot().project.layers[0].strokes.length===1')
  assert await pg.evaluate('(()=>{const p=__studio.studio.snapshot().project;return p.width===1200&&p.height===1600})()')
  assert await pg.evaluate("localStorage.getItem('psst-project-v2')")==original
  await pg.click('[data-sheet=file]');await pg.click('#my-projects')
  await pg.get_by_role('button',name='Tablet study',exact=True).wait_for()
  await pg.wait_for_function("document.querySelectorAll('.project-thumb img').length>=2")
  assert await pg.locator('.project-card time').count()==4
  assert await pg.locator('.project-meta',has_text='1600 × 1200').count()>=1
  assert await pg.evaluate("document.querySelector('#project-list').scrollWidth<=document.querySelector('#project-list').clientWidth+1")
  await check_gallery_focus(pg)
  await pg.screenshot(path='/tmp/project-manager.png')
  await pg.click('#my-projects')
  assert await pg.locator('#export-1').is_visible()
  assert await pg.locator('#new-project').is_visible()
  # Import a real 5M+ drawing into the new library. No precision reduction or localStorage rewrite.
  raw=await pg.evaluate("""()=>{const p=__studio.studio.snapshot().project;
    const a=Array.from({length:20000},(_,i)=>({x:10+i%1000*.123456789123,y:20+i%1000*.23456789123,pressure:.5123456789}));
    p.layers[0].strokes=Array.from({length:2},()=>({tool:'pencil',raw:a,points:a,assisted:false,family:null}));
    return JSON.stringify(p)}""")
  assert 3000000<len(raw)<6000000
  await pg.locator('#restore-file').set_input_files({'name':'large.json','mimeType':'application/json','buffer':raw.encode()})
  await pg.wait_for_function("JSON.stringify(__studio.studio.snapshot().project).length>3000000")
  assert await pg.evaluate("localStorage.getItem('psst-project-v2')")==original
  assert await pg.evaluate("JSON.stringify(__studio.studio.snapshot().project)")==raw
  await pg.reload();await pg.wait_for_function('!!window.__studio')
  assert await pg.evaluate("JSON.stringify(__studio.studio.snapshot().project)")==raw
  assert await pg.evaluate("localStorage.getItem('psst-project-v2')")==original
  print('Large IndexedDB file exact roundtrip:',len(raw),'characters')
  await pg.click('[data-sheet=file]');await pg.click('#my-projects')
  await pg.get_by_role('button',name='Load preview',exact=True).wait_for()
  assert await pg.evaluate("JSON.stringify(__studio.studio.snapshot().project)")==raw
  await pg.set_viewport_size({'width':393,'height':851})
  assert await pg.evaluate("document.querySelector('#project-list').scrollWidth<=document.querySelector('#project-list').clientWidth+1")
  await check_gallery_focus(pg)
  await pg.screenshot(path='/tmp/project-gallery-phone.png')
  await pg.set_viewport_size({'width':320,'height':640})
  await check_gallery_focus(pg)
  await pg.screenshot(path='/tmp/project-gallery-small-phone.png')
  print('Gallery focus: tablet, phone, small phone; export controls return on back')
  await c.close();await b.close();print(f'{result} IndexedDB + UI assertions passed')
asyncio.run(main())
