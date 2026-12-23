import time,sys,json
from playwright.sync_api import sync_playwright
R='/home/claude/perspective-sketch/play/surface/'
def run(jobs,w,h,dsf,mode='color',night=False):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dsf,service_workers='block')
        pg=c.new_page()
        if night: pg.add_init_script("localStorage.setItem('ps-city-night','1')")
        def city(r):
            s=open(R+'surface-city.mjs').read(); s=s.replace("window.__city = {","window.__S=S; window.__marks=marks; window.__city = {",1); r.fulfill(body=s,content_type='text/javascript')
        def paint(r):
            s=open(R+'surface-city-paint.mjs').read()
            if mode=='line': 
                a='gl_FragColor=vec4(mix(paintC,col,own),max(dome,step(.0004,c.a)));'; assert a in s; s=s.replace(a,'gl_FragColor=vec4(vec3(1.-clamp(line,0.,1.)),1.);')
            r.fulfill(body=s,content_type='text/javascript')
        pg.route('**/surface-city.mjs*',city); pg.route('**/surface-city-paint.mjs*',paint)
        pg.goto('http://127.0.0.1:8765/play/surface/?city=1&people=off')
        pg.wait_for_function('()=>window.__city&&__city.townReady()&&__city.galleryReady()',timeout=120000); time.sleep(6)
        pg.evaluate("()=>{__marks.visible=false;for(const e of document.body.children) if(e.id!=='stage')e.style.setProperty('display','none','important')}")
        for name,eye,t in jobs:
            pg.evaluate("([eye,t])=>{const d=eye.map((v,i)=>v-t[i]),r=Math.hypot(...d);__city.pose({t,r,theta:Math.atan2(d[0],d[2]),phi:Math.acos(d[1]/r)});__S.redraw()}",[eye,t]); time.sleep(3.5)
            pg.screenshot(path=name)
        b.close()
E=[196,70,12];T=[-30,10,-4]
run([('d-tall.png',E,T)],600,1000,1.6)
run([('n-tall.png',E,T)],600,1000,1.6,night=True)
run([('l-tall.png',E,T)],600,1000,2,mode='line')
run([('d-wide.png',E,T)],1600,900,1.0)
run([('n-wide.png',E,T)],1600,900,1.0,night=True)
run([('l-wide.png',E,T)],1600,900,1.5,mode='line')
