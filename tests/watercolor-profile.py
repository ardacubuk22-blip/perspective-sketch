# One-off stage profile for WORLD-02.3 (Chromium vs WebKit): which stage dominates the cost.
import asyncio, json
from playwright.async_api import async_playwright
JS="""async()=>{const M=await import('./watercolor.mjs');const R=await import('../studio-render.mjs');const out={};
 const S=[];for(let k=0;k<30;k++){const y=40+(k*37)%720;S.push({tool:'watercolor',points:Array.from({length:60},(_,i)=>({x:40+i*18,y:y+Math.sin(i/5+k)*20,pressure:.5})),style:{width:30,color:'#8FAEB5',flow:.6}})}
 const run=(label)=>{const cv=new OffscreenCanvas(1200,800),c=cv.getContext('2d');let t=performance.now();for(const st of S)M.paintWatercolor(c,st,R.affine(1));c.getImageData(0,0,1,1);out[label]=+((performance.now()-t)/S.length).toFixed(2)};
 run('all');M.WC_PROFILE.texture=false;run('no texture');M.WC_PROFILE.texture=true;M.WC_PROFILE.multiply=false;run('no multiply');M.WC_PROFILE.multiply=true;
 // raw cost of drawing the same pieces as plain round strokes (one pass)
 {const cv=new OffscreenCanvas(1200,800),c=cv.getContext('2d');c.lineCap='round';let t=performance.now();for(const st of S){for(let i=1;i<st.points.length;i++){c.lineWidth=30;c.beginPath();c.moveTo(st.points[i-1].x,st.points[i-1].y);c.lineTo(st.points[i].x,st.points[i].y);c.stroke()}}c.getImageData(0,0,1,1);out['one plain pass']=+((performance.now()-t)/S.length).toFixed(2)}
 // HTMLCanvasElement vs OffscreenCanvas target
 {const el=document.createElement('canvas');el.width=1200;el.height=800;const c=el.getContext('2d');let t=performance.now();for(const st of S)M.paintWatercolor(c,st,R.affine(1));c.getImageData(0,0,1,1);out['all, <canvas> target']=+((performance.now()-t)/S.length).toFixed(2)}
 out.offscreen=typeof OffscreenCanvas!=='undefined';return out}"""
async def main():
 async with async_playwright() as pw:
  for n in ['chromium','webkit']:
   b=await getattr(pw,n).launch();p=await b.new_page()
   await p.goto('http://127.0.0.1:8765/studio/lab/watercolor.html');await p.wait_for_timeout(300)
   print(n,'ms per stroke',json.dumps(await p.evaluate(JS)),flush=True);await b.close()
asyncio.run(main())
