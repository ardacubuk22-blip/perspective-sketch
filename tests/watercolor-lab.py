# WORLD-02.3 watercolor brush lab (Claude). Real Chromium + WebKit.
# Samples, determinism, scale/browser consistency, input (pen/finger/mouse), performance and memory.
import asyncio, base64, json, os, sys, math
from playwright.async_api import async_playwright, expect
URL='http://127.0.0.1:8765/studio/lab/watercolor.html'
OUT=os.environ.get('SHOT_DIR','/tmp/wc'); os.makedirs(OUT,exist_ok=True)
SAMPLES=r"""()=>{
 const S=[];const C={sage:'#77956F',leaf:'#AABF90',river:'#8FAEB5',sky:'#C5D6D6',stone:'#D0B58A',terra:'#B9816E',rose:'#BDA6A0',slate:'#6B7B86',ochre:'#E6D9BA',forest:'#485E52'};
 const line=(x0,y0,x1,y1,n,pf=()=>.5)=>Array.from({length:n},(_,i)=>{const t=i/(n-1);return {x:+(x0+(x1-x0)*t).toFixed(2),y:+(y0+(y1-y0)*t+Math.sin(t*6.283)*3).toFixed(2),pressure:+pf(t).toFixed(3)}});
 const wc=(pts,color,width=30,flow=.6)=>S.push({tool:'watercolor',points:pts,style:{width,color,flow}});
 // A colour swatches (two columns of five)
 Object.values(C).forEach((c,i)=>wc(line(40+(i>4?300:0),60+(i%5)*62,290+(i>4?300:0),60+(i%5)*62,30),c,34));
 // B glazing: three crossing washes
 wc(line(660,60,1150,60,40),C.river,60,.65);wc(line(700,20,900,330,40),C.terra,60,.65);wc(line(1120,20,900,330,40),C.leaf,60,.65);
 // C pressure taper (stylus)
 wc(line(40,420,560,420,60,t=>.1+.9*Math.sin(Math.PI*t)),C.forest,44,.7);
 // D water: low, medium, full
 [.25,.6,1].forEach((f,i)=>wc(line(40,520+i*80,560,520+i*80,40),C.slate,40,f));
 // E pencil under wash: hatch then glaze
 for(let i=0;i<9;i++)S.push({tool:'pencil',points:line(660+i*28,420,720+i*28,740,20),style:{width:3,color:'#2E3238'}});
 wc(line(640,480,1150,520,40),C.ochre,90,.8);wc(line(640,640,1150,600,40),C.rose,90,.8);
 return S;}"""
SCENE=r"""()=>{
 // Two-point street corner (horizon y=330, VPs far left/right): pencil construction, then one continuous wash per area.
 const S=[],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const P=(pts,w=2.6)=>S.push({tool:'pencil',points:pts.map(([x,y])=>({x,y,pressure:.55})),style:{width:w,color:'#2E3238'}});
 const seg=(a,b,n=10)=>Array.from({length:n},(_,i)=>lerp(a,b,i/(n-1)));
 // zigzag wash inside a quad [tl,tr,br,bl]: back-and-forth rows, one stroke = one wash
 const wash=(q,color,width,flow=.6,inset=.06,pr=.6)=>{const pts=[],rows=Math.max(2,Math.ceil(Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])/(width*.55)));
  for(let r=0;r<rows;r++){const t=(r+.5)/rows,L=lerp(q[0],q[3],t),R=lerp(q[1],q[2],t),a=lerp(L,R,inset),b=lerp(L,R,1-inset),row=seg(a,b,8);if(r%2)row.reverse();pts.push(...row)}
  S.push({tool:'watercolor',points:pts.map(([x,y])=>({x:+x.toFixed(2),y:+y.toFixed(2),pressure:pr})),style:{width,color,flow}})};
 const L=[-520,330],R=[1760,330],vp=(p,v,t)=>lerp(p,v,t);
 const c0=[560,170],c1=[560,630],l0=vp(c0,L,.27),l1=vp(c1,L,.27),r0=vp(c0,R,.29),r1=vp(c1,R,.29);
 wash([[-30,0],[1230,0],[1230,300],[-30,300]],'#C5D6D6',90,.55,.0,.5);              // sky
 wash([[-30,600],[1230,600],[1230,830],[-30,830]],'#AABF90',90,.6,0,.5);             // ground
 wash([l0,c0,c1,l1],'#D0B58A',70,.7,.07);                                            // left wall
 wash([c0,r0,r1,c1],'#D0B58A',70,.55,.07);                                           // right wall
 wash([l0,c0,c1,l1],'#6B7B86',70,.45,.1);                                           // shade glaze on the left wall
 const w0=lerp(c0,r0,.25),w1=lerp(c0,r0,.65),win=[lerp(w0,lerp(c1,r1,.25),.18),lerp(w1,lerp(c1,r1,.65),.18),lerp(w1,lerp(c1,r1,.65),.42),lerp(w0,lerp(c1,r1,.25),.42)];
 wash(win,'#8FAEB5',34,.8,.05);                                                      // window
 const d0=lerp(c0,l0,.3),d1=lerp(c0,l0,.6),door=[lerp(d0,lerp(c1,l1,.3),.6),lerp(d1,lerp(c1,l1,.6),.6),lerp(c1,l1,.6),lerp(c1,l1,.3)];
 wash(door,'#B9816E',30,.85,.05);                                                    // door
 wash([[l1[0]-40,640],[r1[0]+60,640],[r1[0]+20,700],[l1[0]-140,700]],'#485E52',46,.5,.02,.5);  // cast shadow
 // pencil construction on top: horizon, verticals, edges to both VPs, floor lines
 P(seg([-20,330],[1220,330],12),1.4);P(seg(c0,c1,4));P(seg(l0,l1,4));P(seg(r0,r1,4));
 for(const t of [0,.25,.5,.75,1]){const a=lerp(c0,c1,t);P(seg(a,lerp(l0,l1,t),6),t%1?1.8:2.6);P(seg(a,lerp(r0,r1,t),6),t%1?1.8:2.6)}
 const poly=q=>{for(let i=0;i<q.length-1;i++)P(seg(q[i],q[i+1],5),2)};poly([...win,win[0]]);poly(door);
 return S;}"""
async def png(p,expr,name,scale=1):
 b64=await p.evaluate("""async([e,s])=>{const S=(0,eval)('('+e+')')();const cv=__wc.renderDoc(S,s);const bl=await (cv.convertToBlob?cv.convertToBlob({type:'image/png'}):new Promise(r=>cv.toBlob(r)));const fr=new FileReader();return await new Promise(r=>{fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(bl)})}""",[expr,scale])
 open(f'{OUT}/{name}.png','wb').write(base64.b64decode(b64))
async def run(b,name,results):
 c=await b.new_context(viewport={'width':1280,'height':900}); p=await c.new_page(); errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 await p.goto(URL); await expect(p.locator('#swatches button')).to_have_count(11)
 # 1 samples (export path, not screenshots of the screen)
 await png(p,SAMPLES,f'samples-{name}'); await png(p,SCENE,f'scene-{name}')
 # 2 determinism: same strokes -> same pixels; undo + redraw -> same as before
 d=await p.evaluate("""([e])=>{const S=(0,eval)('('+e+')')();const a=__wc.checksum(__wc.renderDoc(S)),b=__wc.checksum(__wc.renderDoc(S));
   const half=__wc.renderDoc(S,.5),full=__wc.renderDoc(S,1);const t=new OffscreenCanvas(600,400),tc=t.getContext('2d');tc.imageSmoothingQuality='high';tc.drawImage(full,0,0,600,400);
   const A=half.getContext('2d').getImageData(0,0,600,400).data,B=tc.getImageData(0,0,600,400).data;let s=0;for(let i=0;i<A.length;i+=4)s+=Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]);
   const small=Array.from(tc.getImageData(0,0,600,400).data.filter((_,i)=>i%4!==3));
   return {a,b,scaleMAE:+(s/(600*400*3)).toFixed(2),small}}""",[SAMPLES])
 assert d['a']==d['b'],d; assert d['scaleMAE']<6,d['scaleMAE']
 results[name]={'checksum':d['a'],'scaleMAE':d['scaleMAE'],'small':d['small']}
 # Lab screen path: add strokes, undo one, redraw == earlier screen
 u=await p.evaluate("""([e])=>{const S=(0,eval)('('+e+')')();__wc.state.strokes=S.slice(0,8);__wc.redraw();const cv=document.getElementById('paper'),a=__wc.checksum(cv);
   __wc.state.strokes.push(S[8]);__wc.redraw();__wc.state.strokes.pop();__wc.redraw();return a===__wc.checksum(cv)}""",[SAMPLES])
 assert u,'undo+redraw must match'
 # Existing pencil output unchanged by the lab dispatcher
 same=await p.evaluate("""async()=>{const R=await import('../studio-render.mjs');const pts=Array.from({length:30},(_,i)=>({x:40+i*20,y:100+Math.sin(i/3)*40,pressure:.3+.02*i}));const st={tool:'pencil',points:pts,style:{width:5,color:'#2E3238'}};
   const a=new OffscreenCanvas(700,220),b=new OffscreenCanvas(700,220);R.paintStroke(a.getContext('2d'),st,R.affine(1));__wc.paint(b.getContext('2d'),st,R.affine(1));return __wc.checksum(a)===__wc.checksum(b)}""")
 assert same,'pencil must render exactly as Studio does'
 # 3 input: pen pressure recorded, palm touch ignored after pen, mouse constant 0.5
 await p.evaluate("()=>{__wc.state.strokes=[];__wc.state.penSeen=false;__wc.redraw()}")
 box=await p.locator('#stage').bounding_box(); x0,y0=box['x']+80,box['y']+120
 inp=await p.evaluate("""([x0,y0])=>{const st=document.getElementById('stage'),E=(t,o)=>st.dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,...o}));
   E('pointerdown',{pointerId:11,pointerType:'pen',pressure:.15,clientX:x0,clientY:y0});
   for(let i=1;i<=24;i++)E('pointermove',{pointerId:11,pointerType:'pen',pressure:.15+.035*i,clientX:x0+i*14,clientY:y0+Math.sin(i/4)*10});
   E('pointerup',{pointerId:11,pointerType:'pen',pressure:0,clientX:x0+340,clientY:y0});
   E('pointerdown',{pointerId:12,pointerType:'touch',pressure:.5,clientX:x0,clientY:y0+120});for(let i=1;i<10;i++)E('pointermove',{pointerId:12,pointerType:'touch',clientX:x0+i*20,clientY:y0+120});E('pointerup',{pointerId:12,pointerType:'touch',clientX:x0+200,clientY:y0+120});
   const n1=__wc.state.strokes.length,pr=__wc.state.strokes[0].points.map(p=>p.pressure);
   __wc.state.penSeen=false;
   E('pointerdown',{pointerId:13,pointerType:'touch',pressure:.5,clientX:x0,clientY:y0+200});for(let i=1;i<10;i++)E('pointermove',{pointerId:13,pointerType:'touch',pressure:1,clientX:x0+i*20,clientY:y0+200});E('pointerup',{pointerId:13,pointerType:'touch',clientX:x0+200,clientY:y0+200});
   E('pointerdown',{pointerId:1,pointerType:'mouse',button:0,pressure:.5,clientX:x0,clientY:y0+280});for(let i=1;i<10;i++)E('pointermove',{pointerId:1,pointerType:'mouse',pressure:.5,clientX:x0+i*20,clientY:y0+280});E('pointerup',{pointerId:1,pointerType:'mouse',clientX:x0+200,clientY:y0+280});
   const s=__wc.state.strokes;return {afterPalm:n1,minP:Math.min(...pr),maxP:Math.max(...pr),total:s.length,finger:[...new Set(s[1].points.map(p=>p.pressure))],mouse:[...new Set(s[2].points.map(p=>p.pressure))]}}""",[x0,y0])
 assert inp['afterPalm']==1 and inp['maxP']-inp['minP']>.5 and inp['total']==3 and inp['finger']==[.5] and inp['mouse']==[.5],inp
 await p.screenshot(path=f'{OUT}/lab-{name}-1280.png')
 # 4 performance: replay 120 strokes x 60 points at document scale; worst live frame for a 300-point stroke
 perf=await p.evaluate("""()=>{const S=[];for(let k=0;k<120;k++){const y=40+(k*37)%720;S.push({tool:'watercolor',points:Array.from({length:60},(_,i)=>({x:40+i*18,y:y+Math.sin(i/5+k)*20,pressure:.4+.3*Math.sin(i/9)})),style:{width:22+(k%5)*8,color:['#77956F','#8FAEB5','#B9816E','#D0B58A'][k%4],flow:.6}})}
   let t=performance.now();const cv=__wc.renderDoc(S,1);const replay=performance.now()-t;
   const lv=new OffscreenCanvas(1170,780),lc=lv.getContext('2d'),X={a:.975,b:0,c:0,d:.975,e:0,f:0,s:.975,minW:1};
   const long={tool:'watercolor',points:Array.from({length:300},(_,i)=>({x:40+i*3.7,y:400+Math.sin(i/12)*160,pressure:.5})),style:{width:40,color:'#8FAEB5',flow:.6}};
   const L=__wc.createLiveWatercolor(1170,780),fr=[];for(let n=2;n<=300;n++){const st={...long,points:long.points.slice(0,n)};t=performance.now();L.draw(lc,st,X);if(n%50===0){lc.getImageData(0,0,1,1);fr.push(performance.now()-t)}}
   // live preview matches the committed render (except the end pool, which appears on commit)
   const fin=new OffscreenCanvas(1170,780),fc=fin.getContext('2d');__wc.paint(fc,long,X);const A=lc.getImageData(0,0,1170,780).data,B=fc.getImageData(0,0,1170,780).data;let d=0,big=0;for(let i=3;i<A.length;i+=4){const e=Math.abs(A[i]-B[i]);d+=e;if(e>24)big++}
   return {replayMs:Math.round(replay),perStrokeMs:+(replay/120).toFixed(2),liveFrameMsMax:+Math.max(...fr).toFixed(1),liveVsFinalAlphaMAE:+(d/(A.length/4)).toFixed(3),liveVsFinalPixelsOver24:big,scratchMB:+(__wc.scratchBytes()/1048576).toFixed(2),liveMB:+(L.bytes()/1048576).toFixed(1),textureKB:__wc.textureBytes()/1024}}""")
 results[name]['perf']=perf; print(name,'perf',json.dumps(perf),flush=True)
 assert perf['scratchMB']<8 and perf['textureKB']==256 and perf['liveVsFinalAlphaMAE']<1.5,perf
 # mobile viewports: lab usable, no horizontal scroll, 44px controls
 for w,h in [(320,640),(393,851),(768,1024),(1280,800)]:
  await p.set_viewport_size({'width':w,'height':h}); await p.wait_for_timeout(120)
  await p.evaluate("([e])=>{__wc.state.strokes=(0,eval)('('+e+')')();__wc.redraw()}",[SCENE])
  m=await p.evaluate("""()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,small:[...document.querySelectorAll('button,a,input')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).map(e=>e.id||e.textContent)})""")
  assert m['sw']<=m['iw'] and not m['small'],m
  await p.screenshot(path=f'{OUT}/lab-{name}-{w}.png')
 assert not errs,errs
 if name=='chromium':
  # low-end proxy: 6x CPU throttle
  cdp=await c.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
  t6=await p.evaluate("""()=>{const long={tool:'watercolor',points:Array.from({length:300},(_,i)=>({x:40+i*3.7,y:400+Math.sin(i/12)*160,pressure:.5})),style:{width:40,color:'#8FAEB5',flow:.6}};
   const lv=new OffscreenCanvas(780,520),lc=lv.getContext('2d'),X={a:.65,b:0,c:0,d:.65,e:0,f:0,s:.65,minW:1};const L=__wc.createLiveWatercolor(780,520),fr=[];
   let t=0;for(let n=2;n<=300;n++){const st={...long,points:long.points.slice(0,n)};if([51,141,291].includes(n)){lc.getImageData(0,0,1,1);t=performance.now()}L.draw(lc,st,X);if([60,150,300].includes(n)){lc.getImageData(0,0,1,1);fr.push([n,+((performance.now()-t)/10).toFixed(1)])}}
   const t0=performance.now();lc.clearRect(0,0,780,520);__wc.paint(lc,long,X);lc.getImageData(0,0,1,1);fr.push(['full repaint 300',+(performance.now()-t0).toFixed(1)]);return fr}""")
  results[name]['throttled6x_liveFrame_ms_by_points']=t6; print('chromium 6x live frame (points, ms):',t6,flush=True)
 await c.close()
async def main():
 names=sys.argv[1:] or ['chromium','webkit']; results={}
 async with async_playwright() as pw:
  for n in names:
   b=await getattr(pw,n).launch()
   try: await run(b,n,results)
   finally: await b.close()
   print(n+' watercolor lab PASS',flush=True)
 if 'chromium' in results and 'webkit' in results:
  A,B=results['chromium']['small'],results['webkit']['small']; mae=sum(abs(a-b) for a,b in zip(A,B))/len(A)
  print('cross-browser mean abs difference (0-255):',round(mae,2),'checksums',results['chromium']['checksum'],results['webkit']['checksum'],flush=True)
 for r in results.values(): r.pop('small',None)
 json.dump(results,open(f'{OUT}/watercolor-results.json','w'),indent=1)
asyncio.run(main())
