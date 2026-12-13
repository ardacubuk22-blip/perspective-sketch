// Sample strokes for the watercolor lab and its tests (same data in both). In-memory only.
export const sampleSheet = ()=>{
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
 return S;};
export const streetCorner = (mode='watercolor')=>{
 // Two-point street corner (horizon y=330, VPs far left/right): pencil construction, then one continuous wash per area.
 const S=[],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const P=(pts,w=2.6)=>S.push({tool:'pencil',points:pts.map(([x,y])=>({x,y,pressure:.55})),style:{width:w,color:'#2E3238'}});
 const seg=(a,b,n=10)=>Array.from({length:n},(_,i)=>lerp(a,b,i/(n-1)));
 // zigzag wash inside a quad [tl,tr,br,bl]: back-and-forth rows, one stroke = one wash
 const wash=(q,color,width,flow=.6,inset=.06,pr=.6)=>{const pts=[],rows=Math.max(2,Math.ceil(Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])/(width*.55)));
  for(let r=0;r<rows;r++){const t=(r+.5)/rows,L=lerp(q[0],q[3],t),R=lerp(q[1],q[2],t),a=lerp(L,R,inset),b=lerp(L,R,1-inset),row=seg(a,b,8);if(r%2)row.reverse();pts.push(...row)}
  if(mode==='flat'){S.push({tool:'fill',points:q.map(([x,y])=>({x,y,pressure:.5})),style:{width:1,color},alpha:.45});return}  // today's Studio method: flat fill at layer opacity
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
 return S;};
