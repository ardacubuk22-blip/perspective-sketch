/* ---------- geometry ---------- */
const W=400,H=300;
const L=(a,b,k='ink')=>({t:'l',a,b,k});
const G=(a,b)=>L(a,b,'guide');
const Th=(a,b)=>L(a,b,'thin');
const D=(p,label)=>({t:'d',p,label});
const P=(pts,k='shade')=>({t:'p',pts,k});
const T=(p,s,c='')=>({t:'t',p,s,c});
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const atX=(p,q,x)=>{const t=(x-p[0])/(q[0]-p[0]);return [x,p[1]+(q[1]-p[1])*t]};
const atY=(p,q,y)=>{const t=(y-p[1])/(q[1]-p[1]);return [p[0]+(q[0]-p[0])*t,y]};
function inter(p1,p2,p3,p4){const d=(p1[0]-p2[0])*(p3[1]-p4[1])-(p1[1]-p2[1])*(p3[0]-p4[0]);const a=p1[0]*p2[1]-p1[1]*p2[0],b=p3[0]*p4[1]-p3[1]*p4[0];return [(a*(p3[0]-p4[0])-(p1[0]-p2[0])*b)/d,(a*(p3[1]-p4[1])-(p1[1]-p2[1])*b)/d]}
function ext(p,q){const dx=q[0]-p[0],dy=q[1]-p[1],ts=[];if(dx>0)ts.push((W-p[0])/dx);if(dx<0)ts.push(-p[0]/dx);if(dy>0)ts.push((H-p[1])/dy);if(dy<0)ts.push(-p[1]/dy);const t=Math.min(...ts);return [p[0]+dx*t,p[1]+dy*t]}
const E=(c,rx,ry,k='ink')=>({t:'e',c,rx,ry,k});
const M=(a,b,s='')=>({t:'m',a,b,s});
function street(){const hy=125,V=[200,hy];
  const side=s=>{const X=v=>s<0?v:400-v;
    const b0=atX(V,[X(0),262],X(42)),top=[X(42),14],x2=X(108),x3=X(150);
    const bot=p=>atX(V,b0,p),tp=p=>atX(V,top,p),t2=[x2,72],tp2=p=>atX(V,t2,p);
    const out={};
    out.base=[G(V,ext(V,b0))];
    out.near=[L(b0,top)];
    out.top1=[G(V,top),L(top,tp(x2))];
    out.v1=[L(bot(x2),tp(x2))];
    out.top2=[L(t2,tp2(x3)),L(bot(x3),tp2(x3)),L(b0,bot(x3))];
    out.far=bot(x3);out.close=[Th([X(0),hy],[X(42),hy]),L(b0,ext(V,b0))];
    const rows=[.25,.45,.65].map(f=>lerp(top,b0,f));
    out.win=rows.map(r=>G(V,r));
    const cols=[[52,64],[78,90]].map(([a,b])=>[X(a),X(b)]);
    out.wi=rows.flatMap(r=>{const r2=[r[0],r[1]+18];return cols.flatMap(([a,b])=>{const p=atX(V,r,a),q=atX(V,r,b),p2=atX(V,r2,a),q2=atX(V,r2,b);return [Th(p,q),Th(p2,q2),Th(p,p2),Th(q,q2)]})});
    out.shade=[P([b0,top,tp(x2),bot(x2)],'shadeLight')];
    return out};
  const Lf=side(-1),Rt=side(1);
  const rl=[150,300],rr=[250,300];
  const dash=[[.18,.24],[.32,.42],[.52,.66],[.76,.96]].map(([a,b])=>L(lerp(V,[200,300],a),lerp(V,[200,300],b)));
  return [
    {title:'Horizon and VP',text:'Draw the horizon a little above the middle and put one vanishing point in the centre.',tip:'one VP for the whole street',shapes:[G([10,hy],[390,hy]),D(V,'VP')]},
    {title:'The road',text:'From the VP, draw two lines down to the bottom of the page. That is the road.',tip:'start at the VP',shapes:[L(V,rl),L(V,rr)]},
    {title:'The pavements',text:'From the VP, draw two more lines further out. Between them and the road are the pavements. The buildings stand on these lines.',tip:'',shapes:[...Lf.base,...Rt.base]},
    {title:'The nearest building edges',text:'On each side, draw one tall vertical line standing on the pavement line. These are the edges of the buildings closest to you.',tip:'',shapes:[...Lf.near,...Rt.near]},
    {title:'Roof lines to the VP',text:'From the VP, draw a light line to the top of each edge. Ink the roof line along it, a little way back.',tip:'',shapes:[...Lf.top1,...Rt.top1]},
    {title:'Where the building ends',text:'Draw a vertical line at the end of each first building, from the pavement up to the roof line.',tip:'',shapes:[...Lf.v1,...Rt.v1]},
    {title:'Lower buildings behind',text:'Behind each first building, draw a lower one: a roof line toward the VP and the far edge. Then ink the bottom of both buildings along the pavement line.',tip:'all roof lines still meet at the VP',shapes:[...Lf.top2,...Rt.top2]},
    {title:'Window guide lines',text:'From the VP, draw light lines to three points on each near edge. Every row of windows sits on these lines.',tip:'',shapes:[...Lf.win,...Rt.win]},
    {title:'The windows',text:'Draw the windows along the guide lines. Their sides are vertical. They get narrower toward the VP.',tip:'narrower = further away',shapes:[...Lf.wi,...Rt.wi]},
    {title:'Close the street and finish',text:'Ink the horizon where you can see it: between the last buildings, and beside the nearest buildings. Ink the pavement lines out to the edge of the page. Then dash the centre line and tone the left buildings.',tip:'the street ends at the horizon',shapes:[Th([Lf.far[0],hy],[Rt.far[0],hy]),...Lf.close,...Rt.close,...dash,...Lf.shade]}
  ]}

function bedroom(){const hy=130,V=[240,hy],ER=8;
  const p1=[120,70],p2=[300,70],p3=[300,190],p4=[120,190];
  const U=s=>Object.assign(s,{until:ER}),Sx=s=>Object.assign(s,{silent:true}),X=(a,b)=>({t:'l',a,b,k:'erase'});
  const tx=x=>M([x,184],[x,196]),ty=y=>M([114,y],[126,y]);
  const bw0=[120,160],bw1=[210,160],bw2=[210,190],ft=p=>lerp(V,p,1.7);
  const ftr=ft(bw1),fbr=ft(bw2),ftl=ft(bw0),fbl=ft(p4);
  const wl=232.5,wr=277.5;
  const dt=[300,100],dn=1.5,df=2.2,d1b=lerp(V,p3,dn),d1t=lerp(V,dt,dn),d2b=lerp(V,p3,df),d2t=lerp(V,dt,df),knob=lerp(V,[300,145],2.05);
  const r1=[wl,190],r2=[wr,190],a1=lerp(V,r1,1.35),a2=lerp(V,r2,1.35),b1=lerp(V,r1,2.2),b2=lerp(V,r2,2.2);
  const fl=lerp(V,bw0,1.3),fr=lerp(V,bw1,1.3);
  return [
    {title:'Eye level and VP',text:'Draw the horizon across the middle of the page and put the vanishing point a little right of the centre. You are standing in the doorway, looking into the room.',tip:'the horizon is the height of your eyes',shapes:[G([10,hy],[390,hy]),T([22,hy-8],'horizon','hor'),D(V,'VP')]},
    {title:'The back wall',text:'Draw a rectangle around the vanishing point, one side at a time: top, right, bottom, left. Two sides are horizontal, two are vertical. This is the far wall of the bedroom.',tip:'the VP sits inside the wall',shapes:[L(p1,p2),L(p2,p3),U(L(p3,p4)),U(L(p4,p1))]},
    {title:'Walls, floor and ceiling',text:'Put your ruler on the VP and on one corner of the wall. Draw a light line from the VP to the corner, then keep going in ink to the edge of the page. Do this for all four corners.',tip:'start at the VP, pass the corner, keep going',shapes:[G(V,p1),L(p1,ext(V,p1)),G(V,p2),L(p2,ext(V,p2)),G(V,p3),L(p3,ext(V,p3)),G(V,p4),U(L(p4,ext(V,p4)))]},
    {title:'Measure the wall',text:'Everything in this room is measured from the back wall. Find the middle of the bottom edge, then the middle of each half: 4 equal parts. Do the same on the left edge.',tip:'halve, then halve again',shapes:[...[120,165,210,255,300].map(tx),...[70,100,130,160,190].map(ty)]},
    {title:'The bed against the wall',text:'The bed is 2 parts wide and 1 part high. On the back wall, draw a horizontal line at the first mark from the floor, 2 parts long. Then a vertical line down to the floor.',tip:'2 parts wide, 1 part high',shapes:[M([120,202],[210,202],'2 parts'),M([106,160],[106,190],'1 part'),L(bw0,bw1),L(bw1,bw2)]},
    {title:'Bed lines from the VP',text:'Put your ruler on the VP. Draw three light lines through the three corners of the bed and out into the room. The bed will grow along these lines.',tip:'everything that goes back runs to the VP',shapes:[G(V,lerp(V,bw1,1.95)),G(V,lerp(V,bw2,1.95)),G(V,lerp(V,bw0,1.95))]},
    {title:'The foot of the bed',text:'Choose how long the bed is. Draw a vertical line between the two right-hand guide lines. From its top and its bottom, draw horizontal lines to the left wall. Close the foot with a vertical line.',tip:'verticals stay vertical, horizontals stay parallel to the horizon',shapes:[L(ftr,fbr),L(ftr,ftl),L(fbr,fbl),L(ftl,fbl)]},
    {title:'Ink the sides of the bed',text:'Ink the three edges that run back to the wall, along the guide lines: the top right edge, the bottom right edge and the top edge on the left wall.',tip:'three edges, all pointing to the VP',shapes:[L(bw1,ftr),L(bw2,fbr),L(bw0,ftl)]},
    {title:'Erase what the bed hides',text:'The bed stands in front of the wall. Erase the lines you can no longer see: the floor line behind the bed, the bottom of the wall corner, and the floor line of the left wall beside the bed.',tip:'what is behind disappears',shapes:[X([120,190],[210,190]),X([120,160],[120,190]),X(p4,fbl),Sx(L([210,190],p3)),Sx(L(p1,[120,160])),Sx(L(fbl,ext(V,p4)))]},
    {title:'The window',text:'On the floor line, find the middle of part 3 and the middle of part 4. Go straight up from both marks. The window starts at the top quarter mark and ends at the bottom quarter mark: two vertical and two horizontal lines.',tip:'the wall faces you, so no VP here',shapes:[tx(wl),tx(wr),ty(100),ty(160),L([wl,160],[wl,100]),L([wl,100],[wr,100]),L([wr,100],[wr,160]),L([wr,160],[wl,160])]},
    {title:'Window bars',text:'Draw a vertical bar straight up from the middle of the window. The horizontal bar sits exactly on the horizon, because the horizon is at half the wall.',tip:'the cross is on the marks you measured',shapes:[Th([255,100],[255,160]),Th([wl,130],[wr,130])]},
    {title:'The door on the right wall',text:'A door is three quarters of the wall high. From the VP, draw a light line through the top quarter mark on the right corner and along the right wall. Draw two vertical lines from the floor line up to it, then ink the top of the door. Add a small handle.',tip:'the door gets taller as it comes closer',shapes:[M([294,100],[306,100]),G(V,lerp(V,dt,2.45)),L(d1b,d1t),L(d2b,d2t),L(d1t,d2t),E(knob,2.6,3.6)]},
    {title:'The rug',text:'The rug is as wide as the window. From the VP, draw two light lines through the same two marks on the floor line. Draw two horizontal lines between them for the far and the near end, then ink the two sides.',tip:'same marks, same width',shapes:[tx(wl),tx(wr),G(V,lerp(V,r1,2.3)),G(V,lerp(V,r2,2.3)),L(a1,a2),L(b1,b2),L(a1,b1),L(a2,b2)]},
    {title:'Headboard, blanket and shade',text:'On the wall, draw the headboard: half a part high and as wide as the bed, one vertical and one horizontal line. Draw a horizontal line across the bed for the folded blanket. Then shade the side of the bed and give the rug a light tone.',tip:'light comes from the window',shapes:[M([218,145],[218,160],'half'),L([210,160],[210,145]),L([210,145],[120,145]),Th(fl,fr),P([bw1,ftr,fbr,bw2]),P([a1,a2,b2,b1],'shadeLight')]}
  ]}
function bookshelf(){const hy=60,V=[320,hy],K=11/13,ER=11;
  const bk=p=>lerp(V,p,K),U=(s,n=ER)=>Object.assign(s,{until:n}),Sx=s=>Object.assign(s,{silent:true}),X=(a,b)=>({t:'l',a,b,k:'erase'});
  const x0=110,x1=190,y0=100,y1=260,s1=y0+(y1-y0)/3,s2=y0+2*(y1-y0)/3;
  const TL=[x0,y0],TR=[x1,y0],BR=[x1,y1],BL=[x0,y1],bTR=bk(TR),bBR=bk(BR),bTL=bk(TL),bx=bTL[0];
  const f1=bk([x0,s1]),f2=bk([x0,s2]),f3=bk(BL);
  const tk=(x,y)=>M([x,y-6],[x,y+6]);
  const b7=y0+(s1-y0)/8,b34=s1+(s2-s1)/4;
  const toV=(p,lim)=>{const q=atX(p,V,x1);return q[1]<lim?atY(p,V,lim):q};
  // leaning book
  const lb0=[180,y1],ang=Math.asin(10/((s2-b34))),bl=s2-b34;
  const lb1=[190,y1-Math.sqrt(bl*bl-100)],u=[(lb1[0]-lb0[0])/bl,(lb1[1]-lb0[1])/bl],nrm=[u[1]*10,-u[0]*10];
  const lb3=[lb0[0]+nrm[0],lb0[1]+nrm[1]],lb2=[lb1[0]+nrm[0],lb1[1]+nrm[1]];
  const xl=lb3[0]+(lb2[0]-lb3[0])*(lb3[1]-f3[1])/(lb3[1]-lb2[1]);
  // pot
  const cX=inter(TL,bTR,TR,bTL),pl=atY(V,[140,y0],cX[1])[0],pr=atY(V,[160,y0],cX[1])[0],pw=pr-pl,cx=cX[0];
  const rimY=cX[1]-pw,bRx=pw*3/8,bRy=3.1,bC=[cx,y0-bRy];
  const sideL=[[cx-pw/2,rimY],[cx-bRx,bC[1]]],sideR=[[cx+pw/2,rimY],[cx+bRx,bC[1]]];
  const hitX=(s,y)=>s[0][0]+(s[1][0]-s[0][0])*(y-s[0][1])/(s[1][1]-s[0][1]);
  const ex0=hitX(sideL,bTL[1]),ex1=hitX(sideR,bTL[1]);
  return [
    {title:'Eye level and VP',text:'Draw the horizon near the top and put the VP on the right. Verticals stay vertical, horizontals stay parallel to the horizon, and everything going back meets at the VP.',tip:'Your eyes are just above the bookshelf, so you will see a thin slice of its top.',shapes:[Object.assign(G([0,hy],[400,hy]),{ce:true}),T([12,hy-8],'horizon','hor'),D(V,'VP')]},
    {title:'The front face',text:'Draw a tall rectangle left of the VP, facing you. Its width is the unit for the whole scene; copy it twice up the left edge for the height.',tip:'This face looks straight at you, so you may copy lengths directly with the ruler.',shapes:[M([x0,272],[x1,272],'1 unit'),M([96,y1],[96,180],'1 unit'),M([96,180],[96,y0],'1 unit'),L(BL,BR),L(BL,TL),L(TL,TR),L(TR,BR)]},
    {title:'Side panel and top',text:'From the VP, draw light lines to both right corners and the top-left corner. One quarter unit to the right, draw the back edge vertical, then close the top horizontally.',tip:'Halve the bottom edge twice to get a quarter unit. Ink only from each corner back to the new edge.',shapes:[tk(130,y1),tk(150,y1),tk(170,y1),M([x0,284],[130,284],'1/4'),M([x1,284],[bTR[0],284],'1/4'),G(V,TR),G(V,BR),G(V,TL),L(bTR,TR),L(bBR,BR),L(bTR,bBR),U(L(bTR,bTL)),L(bTL,TL)]},
    {title:'Three equal shelves',text:'Draw an X on the front, plus lines from the right edge\'s middle to both left corners. The crossings mark thirds: draw two horizontal boards through them.',tip:'These slanted lines only measure, so slanted is allowed. Halving gives 2 or 4 parts, never 3; the diagonals give exact thirds.',shapes:[U(G([x0,180],[x1,180]),5),U(D([x1,180],''),5),U(G(TL,BR),5),U(G(TR,BL),5),U(G([x1,180],TL),5),U(G([x1,180],BL),5),M([226,y0],[226,s1],'1/3'),M([226,s1],[226,s2],'1/3'),M([226,s2],[226,y1],'1/3'),L([x0,s1],[x1,s1]),L([x0,s2],[x1,s2])]},
    {title:'Inside the shelves',text:'Drop a light vertical from the top\'s back-left corner. From the VP, draw light lines to the three lower left corners; ink each from the corner back to the vertical.',tip:'These are the shelf floors, seen from above. The left inside wall shows because the VP is on the right.',shapes:[U(G([bx,y0],f3),6),G(V,[x0,s1]),G(V,[x0,s2]),G(V,BL),L(f1,[x0,s1]),L(f2,[x0,s2]),L(f3,BL)]},
    {title:'The back panel',text:'Where each floor line meets the vertical, draw a horizontal to the right edge. Ink the vertical only from each board down to its floor line.',tip:'Stop where the shelf floor covers the line: what is behind does not show.',shapes:[U(L(f1,[x1,f1[1]])),U(L(f2,[x1,f2[1]])),U(L(f3,[x1,f3[1]])),L([bx,y0],f1),L([bx,s1],f2),L([bx,s2],f3)]},
    {title:'Books on the top shelf',text:'One eighth of the width is a spine. Draw three spines on the top shelf, right side, 7/8 tall; draw lines from the VP to their top-left corners.',tip:'Halve the width three times for 1/8, and the shelf height three times for 7/8. Ink the top lines only up to the board or the side edge.',shapes:[tk(160,y0),tk(170,y0),tk(180,y0),M([x1,288],[180,288],'1/8'),M([226,b7],[226,s1],'7/8'),L([160,s1],[160,b7]),L([170,s1],[170,b7]),L([180,s1],[180,b7]),L([160,b7],[x1,b7]),L(toV([160,b7],y0),[160,b7]),L(toV([170,b7],y0),[170,b7]),L(toV([180,b7],y0),[180,b7])]},
    {title:'Books on the middle shelf',text:'Draw two spines on the middle shelf, right side, 3/4 of the shelf tall. Draw lines from the VP to their top-left corners; ink only up to the board.',tip:'Halve the middle shelf\'s height twice to find 3/4.',shapes:[M([238,b34],[238,s2],'3/4'),L([170,s2],[170,b34]),L([180,s2],[180,b34]),L([170,b34],[x1,b34]),L(toV([170,b34],s1),[170,b34]),L(toV([180,b34],s1),[180,b34])]},
    {title:'The leaning book',text:'Bottom shelf: a book as big as the middle ones leans on the side, foot on the 1/8 mark of the front edge. It is tipped: slanted is allowed.',tip:'It tips only inside the front plane, so it keeps its true shape. Its depth edges still run to the VP: two short lines that vanish behind the side.',shapes:[tk(180,y1),M([272,b34],[272,s2],'1 book'),M([lb0[0]-nrm[0]*1.2,lb0[1]-nrm[1]*1.2],[lb1[0]-nrm[0]*1.2,lb1[1]-nrm[1]*1.2],''),L(lb0,lb1),L(lb3,lb2),L(lb2,lb1),L(lb3,lb0),L(atX(lb2,V,x1),lb2),L(atX(lb0,V,x1),lb0)]},
    {title:'A spot for the pot',text:'Draw an X on the thin top to find its middle. From the VP, draw light lines to the eighth marks either side of the front edge\'s middle.',tip:'The pot is a quarter unit wide. The two lines carry that width back to the middle of the top.',shapes:[U(G(TL,bTR)),U(G(TR,bTL)),tk(140,y0),tk(150,y0),tk(160,y0),M([140,112],[160,112],'1/4'),U(G(V,[140,y0])),U(G(V,[160,y0]))]},
    {title:'The plant pot',text:'Rim: an ellipse as wide as the two lines, one pot-width above the X. Bottom: a smaller, rounder ellipse on the X, joined by two slanted sides.',tip:'Add a few free leaves. The pot faces you, so its height equals its width. The further below the horizon, the rounder the ellipse. Round sides and leaves are not box edges, so slanted and curved lines are allowed.',shapes:[M([cx+pw/2+8,rimY],[cx+pw/2+8,cX[1]],'= width'),E([cx,rimY],pw/2,2),U(E(bC,bRx,bRy)),L(...sideL),L(...sideR),E([cx-6.7,rimY-8.4],2.4,6.5),E([cx,rimY-11.4],2.8,9),E([cx+6.7,rimY-8.4],2.4,6.5)]},
    {title:'Erase what the books and the plant hide',text:'Erase what the books and the plant hide: the back-panel lines behind the books, the top\'s back edge behind the pot, and the back half of the pot\'s bottom ellipse.',tip:'What is behind disappears. If you like, shade the side panel and the inside walls a little darker.',shapes:[X([160,f1[1]],[x1,f1[1]]),X([170,f2[1]],[x1,f2[1]]),X([xl,f3[1]],[x1,f3[1]]),X([ex0,bTL[1]],[ex1,bTL[1]]),Object.assign(E(bC,bRx,bRy,'erase'),{half:'top'}),Sx(L(f1,[160,f1[1]])),Sx(L(f2,[170,f2[1]])),Sx(L(f3,[xl,f3[1]])),Sx(L(bTL,[ex0,bTL[1]])),Sx(L([ex1,bTL[1]],bTR)),Sx(Object.assign(E(bC,bRx,bRy),{half:'bottom'})),P([TR,bTR,bBR,BR])]}
  ]}
function box2geo(){const hy=100,V1=[20,hy],V2=[380,hy],F0=[200,150],F1=[200,240];
  const L0=atX(F0,V1,140),L1=atX(F1,V1,140),R0=atX(F0,V2,270),R1=atX(F1,V2,270),K=inter(L0,V2,R0,V1);
  return {hy,V1,V2,F0,F1,L0,L1,R0,R1,K}}
function box2(){const g=box2geo(),{hy,V1,V2,F0,F1,L0,L1,R0,R1,K}=g;
  return [
    {title:'Two vanishing points',text:'Draw the horizon and put a vanishing point near each end of it.',tip:'wide apart = less distortion',shapes:[G([10,hy],[390,hy]),D(V1,'VP1'),D(V2,'VP2')]},
    {title:'The nearest corner',text:'Draw one vertical line below the horizon. This is the corner of the box closest to you.',tip:'only verticals stay straight',shapes:[L(F0,F1)]},
    {title:'Connect to both VPs',text:'From the top and the bottom of that line, draw light lines to both vanishing points.',tip:'four guide lines',shapes:[G(F0,V1),G(F1,V1),G(F0,V2),G(F1,V2)]},
    {title:'Set the width',text:'Pick how wide each side is and draw two more verticals. Ink the edges between them.',tip:'the box now has two faces',shapes:[L(L0,L1),L(R0,R1),L(F0,L0),L(F1,L1),L(F0,R0),L(F1,R1)]},
    {title:'Close the top',text:'From the top of each new edge, draw a line to the opposite VP. Where they cross is the back corner of the top.',tip:'cross the lines, find the corner',shapes:[G(K,V2),G(K,V1),L(L0,K),L(R0,K)]},
    {title:'Shade it',text:'Shade the right side and give the top a light tone. That is a box in two-point perspective.',tip:'one light, one shadow',shapes:[P([F0,R0,R1,F1]),P([F0,L0,K,R0],'shadeLight')]}
  ]}
// One stroke per edge. Keep the construction guides out of the finished sketch.
function cornerBox(){
 const [horizon,front,rays,sides,top,shade]=box2();
 const split=(step,labels)=>step.shapes.map((s,i)=>({...step,title:labels[i],shapes:[s]}));
 return [horizon,front,...split(rays,['Top to left VP','Base to left VP','Top to right VP','Base to right VP']),
 ...split(sides,['Left upright','Right upright','Left top edge','Left bottom edge','Right top edge','Right bottom edge']),
 ...split(top,['Back guide to right VP','Back guide to left VP','Close the left edge','Close the right edge']),shade]
}
function atelierPaper(){
 const {V1,V2,F0,F1}=box2geo(),lines=[];
 for(const [vp,x1,x2] of [[V1,148,191],[V2,209,261]]){
  const a=lerp(F0,F1,.33),b=lerp(F0,F1,.88);
  const corners=[atX(a,vp,x1),atX(a,vp,x2),atX(b,vp,x2),atX(b,vp,x1)];
  lines.push(P(corners),...corners.map((p,j)=>L(p,corners[(j+1)%4])));
  const x=(x1+x2)/2;
  lines.push(Th(atX(a,vp,x),atX(b,vp,x)))
 }
 return [...cornerBox(),{shapes:lines}];
}
function house(){const {hy,V1,V2,F0,F1,L0,L1,R0,R1}=box2geo();
  const C=inter(L0,F1,F0,L1),topC=atX(F0,V1,C[0]),Pk=[C[0],topC[1]-58];
  const Rm=lerp(R0,R1,.5),Cb=inter(C,V2,Rm,V1),P2=inter(Pk,V2,[Cb[0],0],[Cb[0],300]);
  const dl=C[0]-11,dr=C[0]+11,dlb=atX(F1,V1,dl),drb=atX(F1,V1,dr),drt=[dr,drb[1]-44],dlt=atX(drt,V1,dl);
  const w0t=[222,168],w0b=[222,196],w1t=atX(w0t,V2,252),w1b=atX(w0b,V2,252);
  return [
    {title:'Start with a box',text:'Draw a two-point box, like the last lesson, but leave out the top face.',tip:'the roof will sit on top',shapes:[G([10,hy],[390,hy]),D(V1,'VP1'),D(V2,'VP2'),L(F0,F1),L(L0,L1),L(R0,R1),L(F0,L0),L(F1,L1),L(F0,R0),L(F1,R1)]},
    {title:'Find the centre',text:'Draw an X from corner to corner on the left face. Where the lines cross is the centre in perspective.',tip:'never measure the middle by eye',shapes:[G(L0,F1),G(F0,L1),D(C,'')]},
    {title:'Raise the peak',text:'Draw a vertical line up through the centre and mark the top of the roof on it.',tip:'taller peak = steeper roof',shapes:[G([C[0],L1[1]-4],[C[0],Pk[1]-14]),D(Pk,'')]},
    {title:'Draw the gable',text:'Connect the peak to the two top corners of the left face. That triangle is the end of the roof.',tip:'',shapes:[L(Pk,L0),L(Pk,F0)]},
    {title:'Run the ridge',text:'Draw the ridge from the peak toward VP2. Bring the back roof edge down to the far corner of the box.',tip:'the ridge points to VP2',shapes:[G(P2,V2),L(Pk,P2),L(P2,R0)]},
    {title:'The door',text:'Draw the right side of the door. From VP1, draw a light line to its top. Draw the left side up to that line, then the top of the door.',tip:'door edges point to VP1',shapes:[L(drb,drt),G(V1,drt),L(dlb,dlt),L(dlt,drt)]},
    {title:'The window',text:'Draw the left side of the window. From VP2, draw light lines to its top and its bottom. Draw the right side between them, then the top and the bottom.',tip:'window edges point to VP2',shapes:[L(w0b,w0t),G(V2,w0t),G(V2,w0b),L(w1b,w1t),L(w0t,w1t),L(w0b,w1b)]},
    {title:'Shade and finish',text:'Tone the roof lightly and shade the long wall. Your house is finished.',tip:'',shapes:[P([Pk,F0,R0,P2],'shadeLight'),P([F0,R0,R1,F1])]}
  ]}
const away=(V,p,s)=>[p[0]+(p[0]-V[0])*s,p[1]+(p[1]-V[1])*s];
function cafe(){const hy=205,V1=[2,hy],V2=[398,hy],F0=[140,70],F1=[140,262];
  const L0=atX(F0,V1,70),L1=atX(F1,V1,70),R0=atX(F0,V2,322),R1=atX(F1,V2,322);
  const at=(p,x)=>atX(p,V2,x),cH=y=>[140,y];
  const dt=cH(165),dtt=at(dt,158),db=at(F1,158),dtr=at(dt,186),dbr=at(F1,186);
  const wt=cH(165),wbb=cH(232),wtl=at(wt,202),wbl=at(wbb,202),wtr=at(wt,300),wbr=at(wbb,300);
  const a1=cH(120),c1=cH(154),a2=at(a1,306),c2=at(c1,306);
  const b1=away(V1,c1,.15),b2=inter(b1,V2,c2,away(V1,c2,1));
  const stripes=[.2,.4,.6,.8].map(s=>Th(lerp(a1,a2,s),lerp(b1,b2,s)));
  const s1=cH(82),s2=cH(108),sa=at(s1,172),sb=at(s2,172),sc=at(s1,300),sd=at(s2,300);
  const lw0=cH(118),lw1=cH(190),lx0=atX(lw0,V1,122),lx1=atX(lw1,V1,122),lx2=atX(lw0,V1,92),lx3=atX(lw1,V1,92);
  return [
    {title:'Eye level and two VPs',text:'Draw the horizon low, at the height of your eyes when you stand in the street. Put VP1 and VP2 near the ends.',tip:'',shapes:[G([4,hy],[396,hy]),D(V1,'VP1'),D(V2,'VP2')]},
    {title:'The corner of the building',text:'Draw one tall vertical line on the left part of the page. This is the corner of the café.',tip:'',shapes:[L(F0,F1)]},
    {title:'Top and bottom edges',text:'Put your ruler on VP1 and draw light lines to the top and bottom of the corner. Do the same from VP2.',tip:'start every guide at a VP',shapes:[G(V1,F0),G(V1,F1),G(V2,F0),G(V2,F1)]},
    {title:'Close the walls',text:'Draw a vertical line for the end of each wall. Ink the top and the bottom edges.',tip:'',shapes:[L(L0,L1),L(R0,R1),L(F0,L0),L(F1,L1),L(F0,R0),L(F1,R1)]},
    {title:'The door',text:'Mark the door height on the corner and draw a light line from VP2 to it. Draw the two sides of the door up to that line, then the top.',tip:'door tops point to VP2',shapes:[G(V2,dt),L(db,dtt),L(dbr,dtr),L(dtt,dtr)]},
    {title:'The shop window',text:'Mark the bottom of the window on the corner and draw a light line from VP2. Draw the two sides of the window, then the top and the bottom.',tip:'',shapes:[G(V2,wbb),L(wbl,wtl),L(wbr,wtr),L(wtl,wtr),L(wbl,wbr)]},
    {title:'Awning: the wall line',text:'Above the door and window, mark a point on the corner and draw a line toward VP2. This is where the awning is fixed to the wall.',tip:'',shapes:[L(a1,a2)]},
    {title:'Awning: the front edge',text:'The awning sticks out over the street. Draw a light line from VP1 through a point a little lower on the corner, and keep going past it. Do the same at the far end.',tip:'out from the wall = away from VP1',shapes:[G(V1,b1),G(V1,b2),D(b1,''),D(b2,'')]},
    {title:'Ink the awning',text:'Connect the two points with a line toward VP2. Close the sides and add stripes from the wall to the front edge.',tip:'',shapes:[L(b1,b2),L(a1,b1),L(a2,b2),...stripes]},
    {title:'Sign and side window',text:'Draw the sign board above the awning with edges toward VP2. On the short wall, add a window with edges toward VP1.',tip:'each wall uses its own VP',shapes:[L(sa,sc),L(sb,sd),L(sa,sb),L(sc,sd),L(lx0,lx1),L(lx2,lx3),L(lx0,lx2),L(lx1,lx3)]},
    {title:'Shade and finish',text:'Shade the short wall and tone the awning. Your café is open!',tip:'',shapes:[P([F0,L0,L1,F1]),P([a1,a2,b2,b1],'shadeLight')]}
  ]}

