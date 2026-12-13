import asyncio
from playwright.async_api import async_playwright,expect
ROOT='http://127.0.0.1:8765/shared-street/'
ART='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0d8AAAAASUVORK5CYII='
async def main():
 async with async_playwright() as pw:
  for name in ['chromium','webkit']:
   b=await getattr(pw,name).launch()
   c=await b.new_context(viewport={'width':393,'height':851},service_workers='block')
   requests=[];rows=[dict(plot=2,title='Fixture house',artist='Fixture artist',handle='fixture_artist',art=ART,pose={})]
   async def relay(route):
    path=route.request.url.rsplit('/',1)[-1];requests.append(path)
    if path=='ps_street_map_placement_v1':await route.fulfill(json=rows)
    elif path=='ps_street_details_v1':await route.fulfill(json={'interiors':[],'landscape':[]})
    else:await route.abort()
   await c.route('https://hwuetonknphmpnnnvjhi.supabase.co/**',relay)
   p=await c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   await p.goto(ROOT+'world-preview.html');assert not requests
   await p.locator('#load-art').click();await expect(p.locator('[data-public-art] image')).to_have_count(1)
   assert requests==['ps_street_map_placement_v1']
   await expect(p.locator('#artist-gallery')).to_be_visible()
   await expect(p.locator('[data-gallery-plot="2"]')).to_contain_text('Fixture artist')
   await expect(p.locator('[data-gallery-plot="2"] a')).to_have_attribute('href','./index.html?plot=2')
   await p.locator('#gallery-search').fill('no match')
   await expect(p.locator('#gallery-results')).to_contain_text('No matching artworks')
   await p.locator('#gallery-search').fill(' FIXTURE ARTIST ')
   await expect(p.locator('[data-gallery-plot="2"]')).to_be_visible()
   assert requests==['ps_street_map_placement_v1']
   await p.locator('[data-gallery-plot="2"] [data-artist-open]').click()
   await expect(p.locator('#artist-profile')).to_be_visible()
   await expect(p.locator('#profile-name')).to_have_text('Fixture artist')
   await expect(p.locator('#profile-handle')).to_have_text('@fixture_artist')
   await expect(p.locator('#profile-works a')).to_have_attribute('href','./index.html?plot=2')
   await expect(p.locator('#profile-count')).to_contain_text('1 published building artwork')
   await p.screenshot(path=f'/tmp/world-district-portfolio-{name}.png',full_page=True)
   await p.keyboard.press('Escape');await expect(p.locator('#artist-profile')).to_be_hidden()
   await p.locator('[data-gallery-plot="2"] button:not([data-artist-open])').click()
   await expect(p.locator('#chosen-plot')).to_contain_text('Fixture house · Fixture artist')
   await p.locator('#gallery-search').fill('')
   await p.locator('#garden').click();await p.locator('[data-garden-plot="2"]').click()
   await expect(p.locator('#chosen-plot')).to_contain_text('Fixture house · Fixture artist')
   await expect(p.locator('#plot-enter')).to_have_attribute('href','./index.html?plot=2')
   await p.screenshot(path=f'/tmp/world-district-published-{name}.png',full_page=True)
   await p.locator('#plot-enter').click();await expect(p.locator('[data-choice="2"]')).to_have_attribute('aria-pressed','true')
   await expect(p.locator('#plot-name')).to_have_text('Fixture house')
   await expect(p.locator('#art')).to_be_hidden()
   await p.goto(ROOT+'world-preview.html');await p.locator('#modern').click();await expect(p.locator('#plot-enter')).to_be_hidden()
   await p.locator('#load-art').click();await expect(p.locator('[data-public-art] image')).to_have_count(1)
   rows.clear();await p.locator('#load-art').click();await expect(p.locator('[data-public-art] image')).to_have_count(0)
   await expect(p.locator('[data-gallery-plot]')).to_have_count(0)
   await expect(p.locator('#gallery-results')).to_contain_text('No published building artworks')
   await expect(p.locator('#profile-works img')).to_have_count(0)
   rows.append(dict(plot=2,title='Bad data',artist='Fixture artist',art='https://invalid.example/x'))
   await p.locator('#load-art').click();await expect(p.locator('#artist-gallery')).to_be_hidden()
   await expect(p.locator('#art-status')).to_contain_text('unavailable')
   assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert all(x in ['ps_street_map_placement_v1','ps_street_details_v1'] for x in requests),requests
   assert await p.evaluate('localStorage.length+sessionStorage.length')==0
   assert not errors,errors
   await b.close();print(name+' public snapshot → same plot handoff PASS',flush=True)
asyncio.run(main())
