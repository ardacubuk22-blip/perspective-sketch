import asyncio, json
from playwright.async_api import async_playwright
# Real pages, damaged saved data: the original must survive page load and a recovery copy must exist.
DAMAGED_CHAPTER = '{"version":1,"road":[[[NaN,NaN]]],"house":[[[1,1],[2,2]]]'  # invalid JSON on purpose
DAMAGED_CAR = '{"version":1,"step":1,"part":0,"color":"#a63f36","done":false,"strokes":[[[1,1],[2,2]]]}'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  c=await b.new_context(viewport={'width':393,'height':851},service_workers='block');pg=await c.new_page();errors=[]
  pg.on('pageerror',lambda e:errors.append(str(e)))
  await pg.goto('http://127.0.0.1:8765/world/');await pg.locator('#play').wait_for(state='attached')
  await pg.evaluate("([k,v])=>localStorage.setItem(k,v)",['ps-world-chapter-v1',DAMAGED_CHAPTER])
  await pg.reload();await pg.locator('#play').wait_for(state='attached')
  raw=await pg.evaluate("()=>localStorage.getItem('ps-world-chapter-v1')")
  assert raw==DAMAGED_CHAPTER,'damaged chapter store was rewritten on load'
  keys=await pg.evaluate("()=>Object.keys(localStorage).filter(k=>k.includes('-recovery-v1'))")
  assert len(keys)==1,keys
  backup=await pg.evaluate("k=>localStorage.getItem(k)",keys[0])
  assert backup==DAMAGED_CHAPTER,'recovery copy must match the original byte for byte'
  assert not errors,errors
  await pg.screenshot(path='/tmp/data-guard-world.png')
  car=await c.new_page();car_errors=[];car.on('pageerror',lambda e:car_errors.append(str(e)))
  await car.goto('http://127.0.0.1:8765/car-mission/');await car.wait_for_load_state()
  await car.evaluate("([k,v])=>localStorage.setItem(k,v)",['ps-car-mission-v1',DAMAGED_CAR])
  await car.reload();await car.wait_for_load_state()
  car_raw=await car.evaluate("()=>localStorage.getItem('ps-car-mission-v1')")
  assert car_raw==DAMAGED_CAR,'damaged car store was rewritten on load'
  car_keys=await car.evaluate("()=>Object.keys(localStorage).filter(k=>k.includes('-recovery-v1'))")
  assert len(car_keys)>=1,car_keys
  assert not car_errors,car_errors
  # Detail strokes: one invalid brush is filtered on load; the original must be copied before any save.
  DAMAGED_DETAILS='[{"brush":"pencil","color":"#123456","points":[[1,1],[2,2]]},{"brush":"bogus","color":"#123456","points":[[1,1],[2,2]]}]'
  await car.evaluate("([k,v])=>localStorage.setItem(k,v)",['ps-car-free-details-v1',DAMAGED_DETAILS])
  await car.reload();await car.wait_for_load_state()
  det_raw=await car.evaluate("()=>localStorage.getItem('ps-car-free-details-v1')")
  assert det_raw==DAMAGED_DETAILS,'damaged detail strokes were rewritten on load'
  det_keys=await car.evaluate("()=>Object.keys(localStorage).filter(k=>k.startsWith('ps-car-free-details-v1-recovery'))")
  assert len(det_keys)==1,det_keys
  assert await car.evaluate("k=>localStorage.getItem(k)",det_keys[0])==DAMAGED_DETAILS
  assert not car_errors,car_errors
  await b.close()
 print('Data guard browser PASS')
asyncio.run(main())
