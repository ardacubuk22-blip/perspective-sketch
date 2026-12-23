import numpy as np, base64
from playwright.sync_api import sync_playwright
JS='''()=>window.__bed.map(g=>['position','normal'].map(a=>{const u=new Uint8Array(g.attributes[a].array.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}))'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':300,'height':500}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8765/play/surface/?city=1&world=bedroom',wait_until='domcontentloaded')
    pg.wait_for_function('window.__bed',timeout=240000)
    out={}
    for i,(P,N) in enumerate(pg.evaluate(JS)):
        out[f'P{i}']=np.frombuffer(base64.b64decode(P),np.float32).reshape(-1,3); out[f'N{i}']=np.frombuffer(base64.b64decode(N),np.float32).reshape(-1,3)
    np.savez('geo.npz',**out); print({k:len(v) for k,v in out.items()},errs); b.close()
