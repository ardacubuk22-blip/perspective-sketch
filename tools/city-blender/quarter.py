# The Museum Quarter, across the river: four museums on a sunny square, a park with a long pond, streets that join the two old bridges.
import re
src=open('/home/claude/bl/city/model.py').read().split('\n'); n0=next(i for i,l in enumerate(src) if l.startswith('X,Z=')); exec('\n'.join(src[:n0+1])); 
def grab(a,b): i=next(k for k,l in enumerate(src) if l.startswith(a)); j=next(k for k,l in enumerate(src) if k>i and l.startswith(b)); exec('\n'.join(src[i:j]),globals())
W0=Fr((0,0,0),X,Z); grab('def lathe','for x in range(-72'); 
rg=np.random.default_rng(23); R=rg.random; G.clear(); TREES.clear(); LAMPS.clear()
Y0=-.03; CREAM=(1.06,1.02,.94); GOLD=(1.55,1.05,.36)
P=lambda x,y,zs:(x,y,-zs)
def ground(x0,x1,z0,z1,mat,y=Y0,col=(1,1,1),d=.10,s=.42):
    patch([[(x,y,-z) for z in(z0,z1)] for x in(x0,x1)],mat,[[(x*s,z*s) for z in(z0,z1)] for x in(x0,x1)],(0,1,0),col,d)
def grid(x0,x1,z0,z1,mat,y=Y0,col=(1,1,1),step=30,**k):
    xs=np.linspace(x0,x1,max(2,round((x1-x0)/step)+1)); zs=np.linspace(z0,z1,max(2,round((z1-z0)/step)+1)); [ground(a,b,c,e,mat,y,col,**k) for a,b in zip(xs,xs[1:]) for c,e in zip(zs,zs[1:])]
def disc(x,zs,r,y,mat,col=(1,1,1),n=32,d=.3,s=.42,r0=0):
    a=np.linspace(0,TAU,n+1); patch([[(x+q*math.cos(t),y,-zs+q*math.sin(t)) for t in a] for q in(r0,r)],mat,[[((x+q*math.cos(t))*s,(q*math.sin(t))*s) for t in a] for q in(r0,r)],(0,1,0),col,d)
def turn(x,zs,y,prof,mat,n=24,col=(1,1,1),dens=.8,smooth=1):
    "a turned shape; prof = [(radius, height)…]; colour may be a function of (k, j)"
    a=np.linspace(0,TAU,n+1); 
    for i in range(len(prof)-1):
        (r0,h0),(r1,h1)=prof[i],prof[i+1]; nr=(h1-h0,-(r1-r0))
        if callable(col):
            for j in range(n): t=(a[j],a[j+1]); m=(t[0]+t[1])/2; patch([[(x+q*math.cos(b),y+h,-zs+q*math.sin(b)) for b in t] for q,h in((r0,h0),(r1,h1))],mat,[[(b*q*.4,h*.4) for b in t] for q,h in((r0,h0),(r1,h1))],(math.cos(m)*nr[0],nr[1],math.sin(m)*nr[0]),col(i,j),dens)
        else: 
            for k in range(0,n,n//4): b=a[k:k+n//4+1]; m=(b[0]+b[-1])/2; patch([[(x+q*math.cos(t),y+h,-zs+q*math.sin(t)) for t in b] for q,h in((r0,h0),(r1,h1))],mat,[[(t*max(r0,r1)*.4,h*.4) for t in b] for q,h in((r0,h0),(r1,h1))],(math.cos(m)*nr[0],nr[1],math.sin(m)*nr[0]),col,dens)
def spiral(x,zs,y,prof,n,twist,cols,mat='plain',dens=.9):
    "bands that wind up a dome"
    H=np.linspace(0,1,len(prof))
    for s in range(n):
        for i in range(len(prof)-1):
            T=[[TAU*(s+e)/n+twist*H[k] for e in(0,.5,1)] for k in(i,i+1)]; m=(T[0][1]+T[1][1])/2; q=prof[i:i+2]; nr=(q[1][1]-q[0][1],-(q[1][0]-q[0][0]))
            patch([[(x+q[k][0]*math.cos(t),y+q[k][1],-zs+q[k][0]*math.sin(t)) for t in T[k]] for k in(0,1)],mat,[[(e,k) for e in(0,.5,1)] for k in(0,1)],(math.cos(m)*nr[0],nr[1],math.sin(m)*nr[0]),cols[s%len(cols)],dens)
def ball(x,y,zs,r,mat='bulb',col=(1,1,1),n=8): lathe_(x,y,zs,[(0,-r),(r*.7,-r*.7),(r,0),(r*.7,r*.7),(0,r)],mat,n,col)
def lathe_(x,y,zs,pr,mat,n,col,d=.8): turn(x,zs,y,[(max(a,1e-3),b) for a,b in pr],mat,n if n%4==0 else 8,col,d)
def column(x,zs,y,h,r,col=(1,1,1),mat='trim'): turn(x,zs,y,[(r*1.45,0),(r*1.45,.18),(r*1.1,.32),(r,.4),(r*.86,h-.5),(r*1.0,h-.42),(r*1.35,h-.2),(r*1.5,h-.18),(r*1.5,h)],mat,12,col,.8)
def arch_wall(f,l0,l1,y0,y1,d,ow,oh,mat,col,k=1,deep=1.2,inner=(.5,.46,.42),dens=1.,trim=CREAM,back='plain',backcol=(.30,.27,.25)):
    "a wall with k round-headed openings of width ow and height oh, each with a deep reveal and a moulding"
    n=(l1-l0)/k; nr=f.dir(0,0,-1); a=np.sort(np.r_[np.linspace(math.pi,0,17),math.acos(2/3),math.acos(-2/3)])[::-1]
    for i in range(k):
        c=l0+n*(i+.5); r=ow/2; sp=y0+oh-r; arc=[(c-r,y0),(c-r,sp)]+[(c+r*math.cos(t),sp+r*math.sin(t)) for t in a[1:-1]]+[(c+r,sp),(c+r,y0)]
        top=[(c-n/2,y0),(c-n/2,sp)]+[(c+ (n/2)*max(-1,min(1,math.cos(t)*1.5)), y1 if abs(math.cos(t)*1.5)<=1.0001 else sp+(y1-sp)*(1-(abs(math.cos(t))*1.5-1)/.5)) for t in a[1:-1]]+[(c+n/2,sp),(c+n/2,y0)]
        patch([[f(l,y,d) for l,y in arc],[f(l,y,d) for l,y in top]],mat,[[(l*.4,y*.4) for l,y in arc],[(l*.4,y*.4) for l,y in top]],nr,col,dens)
        for q,p in zip(arc,arc[1:]): m=((q[0]+p[0])/2-c,(q[1]+p[1])/2-sp); quad(f(q[0],q[1],d),f(p[0],p[1],d),f(p[0],p[1],d+deep),f(q[0],q[1],d+deep),mat,UV(0,0,.5,.5),f.dir(-m[0],-max(m[1],0) if q[1]>sp-.01 and p[1]>sp-.01 else 0,0),A(col)*.95,.7)
        o=[(c+(q[0]-c)*(1+.32/r),sp+(q[1]-sp)*(1+.32/r) if q[1]>sp else q[1]) for q in arc]; patch([[f(l,y,d-.09) for l,y in arc],[f(l,y,d-.09) for l,y in o]],'trim',[[(j*.2,0) for j in range(len(arc))],[(j*.2,.2) for j in range(len(arc))]],nr,trim,1.)
        quad(f(c-r,y0,d+deep),f(c+r,y0,d+deep),f(c+r,y0+oh,d+deep),f(c-r,y0+oh,d+deep),back,UV(0,0,1,1),nr,backcol,.6)
def door(f,c,y,w,h,d,col): # tall double door with panels and a warm light above
    bx(f,c-w/2,c+w/2,y,y+h,d-.12,d,'plain',col,1.5,skip='b'); [bx(f,c+s*w/4-w*.17,c+s*w/4+w*.17,y+a,y+b,d-.18,d-.12,'plain',A(col)*1.25,1.2,skip='b') for s in(-1,1) for a,b in((.3,h*.42),(h*.48,h-.3))]; [ball(*(lambda q:(q[0],q[1],-q[2]))(f(c+s*.12,y+h*.45,d-.24)),.07,'plain',GOLD) for s in(-1,1)]
def steps(f,l0,l1,d,n=4,run=.42,rise=.2): [bx(f,l0-run*(n-1-k),l1+run*(n-1-k),0 if 0 else Y0,rise*(k+1)+Y0,d-run*(n-k)-0,d+.6,'trim',CREAM,.8,skip='b') for k in range(n)]
F0=190. # where the fronts stand
def frame(xc,w): return Fr((xc-w/2,0,-F0),X,Z)
def banner(f,l,y0,y1,w,d,col,line): 
    quad(f(l-w/2,y0,d),f(l+w/2,y0,d),f(l+w/2,y1,d),f(l-w/2,y1,d),'plain',UV(0,0,1,2),f.dir(0,0,-1),col,1.5); [quad(f(l-w/2+.12,a,d-.01),f(l+w/2-.12,a,d-.01),f(l+w/2-.12,b,d-.01),f(l-w/2+.12,b,d-.01),'plain',UV(0,0,1,1),f.dir(0,0,-1),line,1.) for a,b in((y0+.3,y0+.42),(y1-.42,y1-.3))]
# ---------- 1. Van Gogh: a rotunda under a turning night sky ----------
x,zc=-66.,F0-14; BL=[(.16,.28,.62),(.24,.42,.86),(.13,.22,.50),(.36,.62,1.0),(.20,.34,.74),(1.45,1.12,.42),(.17,.30,.66),(.55,.85,1.05)]
turn(x,zc,Y0,[(16.4,0),(16.4,.25),(15.9,.25),(15.9,.5),(15.4,.5),(15.4,.75),(0.01,.75)],'trim',32,CREAM,.6)
turn(x,zc,.72,[(12.2,0),(12.2,1.1)],'plain',32,(.30,.26,.24)); turn(x,zc,1.8,[(12,0),(12,6.4)],'plain',32,lambda i,j:(1.42,1.02,.34) if j%2 else (1.5,1.14,.44),.9)
for j in range(16):
    t=TAU*(j+.5)/16; 
    if abs(t-TAU*.75)<.30: continue
    column(x+14.1*math.cos(t),zc-14.1*math.sin(t),.72,7.4,.42,(.55,.80,1.15) if j%2 else CREAM)
    g=Fr((x+11.96*math.cos(t),0,-zc+11.96*math.sin(t)),A((-math.sin(t),0,math.cos(t))),A((-math.cos(t),0,-math.sin(t)))); bx(g,-.95,.95,3.0,6.6,-.10,.05,'trim',CREAM,1.); quad(g(-.75,3.2,-.12),g(.75,3.2,-.12),g(.75,6.4,-.12),g(-.75,6.4,-.12),'classic',UV((1.3-.50)/7.8,.68/6.8,(1.3+.50)/7.8,2.68/6.8),g.dir(0,0,-1),(1,1,1),1.)
turn(x,zc,8.1,[(12.2,0),(15.0,0),(15.0,.55),(15.35,.62),(15.35,1.05),(14.7,1.05),(14.7,1.5),(13.2,1.7)],'trim',32,CREAM,.8)
pr=[(13.4*math.cos(q)**.8,11.5*math.sin(q)) for q in np.linspace(0,math.pi/2*.93,13)]; spiral(x,zc,9.7,pr,24,2.6,BL)
turn(x,zc,9.7+11.5*math.sin(math.pi/2*.93)-.15,[(2.6,0),(2.6,.5),(2.1,.55),(2.1,2.4),(2.7,2.5),(2.7,2.8),(1.2,4.0),(.25,4.7),(.2,6.0),(.01,6.1)],'plain',16,GOLD,1.)
for k in range(26): # stars that light up
    u=.10+.78*((k*.618)%1); q=u*math.pi/2; t=k*2.4; r=13.55*math.cos(q)**.8; ball(x+r*math.cos(t),9.7+11.6*math.sin(q),zc-r*math.sin(t),.20+.16*((k*.37)%1))
f=frame(x,9.); [bx(f,a,b,.72,9.0,-3.2,3.4,'trim',CREAM,.9,skip='b') for a,b in((0,1.9),(7.1,9))]; bx(f,1.9,7.1,8.2,9.0,-3.2,3.4,'trim',CREAM,.9,skip='b'); arch_wall(f,0,9,.72,9.0,-3.22,5.0,6.8,'trim',CREAM,1,2.6,back='plain',backcol=(.20,.36,.78)); door(f,4.5,.72,3.2,4.6,-.66,(1.45,1.0,.36)); [ball(*(lambda q:(q[0],q[1],-q[2]))(f(4.5+a,6.2+b,-.75)),c,'bulb') for a,b,c in((0,.4,.34),(-1.2,-.2,.2),(1.25,-.1,.22),(-.6,.75,.14),(.7,.7,.15))]; bx(f,-.4,9.4,9.0,9.6,-3.7,2.4,'trim',CREAM,.9,bottom=True); steps(f,.6,8.4,-3.2,4); [banner(f,l,3.0,8.2,1.1,-3.3,(1.5,1.1,.35),(.16,.28,.62)) for l in(1.0,8.0)]
# ---------- 2. Leonardo: the church he drew and never built, four small domes round a great one ----------
x=-22.; W=26.; f=frame(x,W); D=24.; ST=(1.05,.98,.86)
bx(f,-1,W+1,Y0,.72,-1.4,D+1,'trim',CREAM,.5); steps(f,W/2-5,W/2+5,-1.4,4)
arch_wall(f,0,W,.72,8.6,0,3.2,6.2,'trim',ST,5,1.6,backcol=(.62,.42,.30)); [bx(f,l-.38,l+.38,.72,8.6,-.28,0,'trim',CREAM,1.,skip='b') for l in np.linspace(.4,W-.4,6)]
for l,nr in((0,(-1,0,0)),(W,(1,0,0))): quad(f(l,.72,0),f(l,.72,D),f(l,8.6,D),f(l,8.6,0),'trim',UV(0,0,9,3),f.dir(*nr),ST,.7); [quad(f(l+nr[0]*.05,2.4,d-1.1),f(l+nr[0]*.05,2.4,d+1.1),f(l+nr[0]*.05,6.6,d+1.1),f(l+nr[0]*.05,6.6,d-1.1),'brick',UV(.35/7.8+0,.55/6.8,2.25/7.8,2.95/6.8),f.dir(*nr),(1,1,1),1.) for d in(4.5,12,19.5)]
quad(f(0,.72,D),f(W,.72,D),f(W,8.6,D),f(0,8.6,D),'trim',UV(0,0,9,3),f.dir(0,0,1),ST,.4); bx(f,-.9,W+.9,8.6,9.5,-.9,D+.9,'trim',CREAM,.7,bottom=True); bx(f,.2,W-.2,9.5,10.5,.2,D-.2,'trim',ST,.6)
door(f,W/2,.72,2.7,4.4,1.5,(.42,.24,.15)); c=(x,F0-12.)
def dome(cx,cz,y,r,h,seg,dr): # an eight-sided drum with arched windows and a ribbed shell
    a=[TAU*(k+.5)/seg for k in range(seg+1)]; pt=lambda t,q,yy:(cx+q*math.cos(t),yy,-cz+q*math.sin(t))
    for k in range(seg):
        m=(a[k]+a[k+1])/2; nr=(math.cos(m),0,math.sin(m)); w=2*r*math.sin(math.pi/seg); quad(pt(a[k],r,y),pt(a[k+1],r,y),pt(a[k+1],r,y+dr),pt(a[k],r,y+dr),'trim',UV(0,0,w*.4,dr*.4),nr,ST,.9)
        if r>4: ap=r*math.cos(math.pi/seg); g=Fr((cx+ap*math.cos(m),0,-cz+ap*math.sin(m)),A((-math.sin(m),0,math.cos(m))),A((-math.cos(m),0,-math.sin(m)))); arch_wall(g,-1.5,1.5,y+.7,y+dr-.4,-.08,1.7,dr-1.7,'trim',CREAM,1,.35,backcol=(.22,.30,.38)); 
        for i in range(8):
            q0,q1=[math.pi/2*e/8 for e in(i,i+1)]; R0,R1=[(r+.25)*math.cos(q)**.85 for q in(q0,q1)]; H0,H1=[y+dr+.35+h*math.sin(q) for q in(q0,q1)]; R1=max(R1,.35); quad(pt(a[k],R0,H0),pt(a[k+1],R0,H0),pt(a[k+1],R1,H1),pt(a[k],R1,H1),'clay',UV(0,H0*.4,w*.42*R0/r,H1*.4),(nr[0]*(H1-H0),R0-R1,nr[2]*(H1-H0)),(1,.95,.9),.8)
            e0,e1=pt(a[k],R0+.16,H0+.05),pt(a[k],R1+.16,H1+.08); s=A((-math.sin(a[k]),0,math.cos(a[k])))*.17; quad(A(e0)-s,A(e0)+s,A(e1)+s,A(e1)-s,'trim',UV(0,0,.2,1),(math.cos(a[k]),.6,math.sin(a[k])),CREAM,1.)
    turn(cx,cz,y+dr-.15,[(r+.05,0),(r+.55,.1),(r+.55,.5),(r,.55)],'trim',seg if seg%4==0 else 8,CREAM,1.); L=r*.17; turn(cx,cz,y+dr+h+.1,[(L*1.7,0),(L*1.7,.25),(L,.3),(L,L*2.2),(L*1.5,L*2.3),(L*1.5,L*2.6),(.12,L*4.2),(.1,L*5),(.01,L*5)],'trim',12,CREAM,1.); ball(cx,y+dr+h+L*5.3,cz,L*.5,'plain',GOLD)
dome(c[0],c[1],10.4,8.2,9.2,8,4.8); [dome(c[0]+a*9.6,c[1]+b*8.6,10.4,2.5,2.9,8,1.9) for a in(-1,1) for b in(-1,1)]
# ---------- 3. Vermeer: five stepped Dutch gables and a floor of black and white ----------
x=22.; hs=[9.6,11.2,12.6,11.0,9.8]; w=5.6; cs=[(1.02,.86,.80),(1.12,.72,.58),(.92,.64,.54),(1.10,.80,.62),(.98,.82,.78)]
for i,h in enumerate(hs):
    f=Fr((x-14+i*w,0,-F0-(0 if i!=2 else .9)),X,Z); D=20; c=A(cs[i]); mid=i==2; g='stone' if mid else 'home'
    nb=2; u=0 if i%2 else 1/3; vs=.5*(i%2)
    quad(f(0,Y0,0),f(w,Y0,0),f(w,4,0),f(0,4,0),'brick' if mid else 'home',UV(0,0,.02,.3) if mid else UV(0 if i%2 else 1/3,0,(0 if i%2 else 1/3)+2/3,1),f.dir(0,0,-1),c if mid else c*(1.0,.95,.9)); quad(f(0,4,0),f(w,4,0),f(w,h,0),f(0,h,0),'brick',UV(u,vs,u+2/3,vs+(h-4)/6.8),f.dir(0,0,-1),c)
    for s,l in((-1,0),(1,w)): quad(f(l,Y0,0),f(l,Y0,D),f(l,h,D),f(l,h,0),'plain',UV(0,0,6,4),f.dir(s,0,0),(.80,.52,.42),.6)
    quad(f(0,Y0,D),f(w,Y0,D),f(w,h,D),f(0,h,D),'brick',UV(0,0,2/3,h/6.8),f.dir(0,0,1),c,.5); n=5; rh=4.4
    for k in range(n): a=k*w/2/n; y0,y1=h+rh*k/n,h+rh*(k+1)/n; bx(f,a,w-a,y0,y1,-.02,.5,'plain',c*(.80,.42,.33),1.); [bx(f,(a if s<0 else w-a-w/2/n)-.06,(a+w/2/n if s<0 else w-a)+.06,y1,y1+.16,-.12,.6,'trim',CREAM,.8,bottom=True) for s in(-1,1)]
    bx(f,w/2-w/2/n*.7,w/2+w/2/n*.7,h+rh,h+rh+.9,-.02,.5,'plain',c*(.80,.42,.33)); ball(*(lambda q:(q[0],q[1],-q[2]))(f(w/2,h+rh+1.2,.24)),.22,'plain',GOLD); quad(f(w/2-.62,h+1.0,-.03),f(w/2+.62,h+1.0,-.03),f(w/2+.62,h+2.9,-.03),f(w/2-.62,h+2.9,-.03),'brick',UV(.60/7.8,.62/6.8,2.0/7.8,2.9/6.8),f.dir(0,0,-1),(1,1,1),1.)
    for s in(-1,1): quad(f(w/2+s*(w/2+.15),h-.1,.5),f(w/2+s*(w/2+.15),h-.1,D+.2),f(w/2,h+rh-.3,D+.2),f(w/2,h+rh-.3,.5),'clay',UV(0,0,8,2),f.dir(s*rh,w/2,0),(.95,.88,.85),.6)
    bx(f,0,w,3.9,4.12,-.14,0,'trim',CREAM,1.,skip='b')
f=Fr((x-2.8,0,-F0-.9),X,Z); arch_wall(f,.5,5.1,Y0,4.3,-.95,2.6,3.6,'trim',CREAM,1,.8,back='plain',backcol=(1.5,.98,.42)); [quad(f(l,Y0,-.95),f(l,Y0,0),f(l,4.3,0),f(l,4.3,-.95),'trim',UV(0,0,.4,2),f.dir(e,0,0),CREAM,1.) for l,e in((.5,-1),(5.1,1))]; bx(f,.3,5.3,4.3,4.6,-1.15,0,'trim',CREAM,1.,bottom=True); door(f,2.8,Y0,2.2,2.6,-.20,(.10,.24,.20)); [banner(f,l,4.6,8.6,.9,-.12,(.24,.42,.66),(1.4,1.15,.45)) for l in(.55,5.05)]
for i in range(14):
    for j in range(7): ground(x-14+2*i,x-12+2*i,F0+1.0+2*j,F0+3.0+2*j,'trim',Y0+.012,(.20,.20,.23) if (i+j)%2 else (1.12,1.10,1.04),.5)
# ---------- 4. Monet: a glasshouse by a lily pond ----------
x=66.; GR_=(.36,.62,.50); f=frame(x,32.); r=8.; 
bx(f,-.4,32.4,Y0,1.1,0,2*r,'trim',CREAM,.7)
def vault(f,l0,l1,y,r,dc,n=14,rib=2.0,col=None):
    a=np.linspace(0,math.pi,n+1); m=round((l1-l0)/rib)
    for i in range(n):
        q=(a[i]+a[i+1])/2
        for k in range(m): L=[l0+(l1-l0)*(k+e)/m for e in(0,1)]; c=A((.62,.98,.98))*(.86+.24*((i*7+k*3)%5)/4); quad(f(L[0],y+r*math.sin(a[i]),dc-r*math.cos(a[i])),f(L[1],y+r*math.sin(a[i]),dc-r*math.cos(a[i])),f(L[1],y+r*math.sin(a[i+1]),dc-r*math.cos(a[i+1])),f(L[0],y+r*math.sin(a[i+1]),dc-r*math.cos(a[i+1])),'plain',UV(0,0,.1,.1),f.dir(0,math.sin(q),-math.cos(q)),c,.6)
        for k in range(m+1): l=l0+(l1-l0)*k/m; quad(*[f(l+e,y+(r+.07)*math.sin(t),dc-(r+.07)*math.cos(t)) for e,t in((-.09,a[i]),(.09,a[i]),(.09,a[i+1]),(-.09,a[i+1]))],'plain',UV(0,0,.1,.1),f.dir(0,math.sin(q),-math.cos(q)),GR_,.8)
    for i in range(0,n+1,2): t=a[i]; q=lambda l,e:f(l,y+(r+.06)*math.sin(t+e),dc-(r+.06)*math.cos(t+e)); quad(q(l0,-.009),q(l1,-.009),q(l1,.009),q(l0,.009),'plain',UV(0,0,.1,.1),f.dir(0,math.sin(t)+1e-3,-math.cos(t)),GR_,.6)
    for l,s in((l0,-1),(l1,1)):
        patch([[f(l,y,dc) for _ in a],[f(l,y+r*math.sin(t),dc-r*math.cos(t)) for t in a]],'plain',np.zeros((2,n+1,2)),f.dir(s,0,0),(.60,.92,.92),.7)
        for t in a[1:-1:2]: p0,p1=A(f(l+s*.06,y,dc)),A(f(l+s*.06,y+r*math.sin(t),dc-r*math.cos(t))); v=(p1-p0)/r; w_=np.cross(v,A(f.dir(s,0,0),float)); w_=w_/np.linalg.norm(w_)*.09; quad(p0-w_,p0+w_,p1+w_,p1-w_,'plain',UV(0,0,.1,.1),f.dir(s,0,0),GR_,.8)
vault(f,0,11,1.1,7.2,8); vault(f,21,32,1.1,7.2,8)
bx(f,10.6,21.4,Y0,1.1,-1.2,17.2,'trim',CREAM,.7); # the tall middle hall
for s,d in((-1,-1.2),(1,17.2)):
    for k in range(6): l0,l1=10.6+1.8*k,10.6+1.8*(k+1); [quad(f(l0,y,d),f(l1,y,d),f(l1,y+2.2,d),f(l0,y+2.2,d),'plain',UV(0,0,.1,.1),f.dir(0,0,s),A((.62,.98,.98))*(.85+.25*((k*3+int(y))%4)/3),.8) for y in(1.1,3.3,5.5,7.7)]
    [bx(f,l-.10,l+.10,1.1,9.9,min(d,d+s*.12),max(d,d+s*.12),'plain',GR_,.8) for l in np.linspace(10.7,21.3,7)]; [bx(f,10.6,21.4,y-.08,y+.08,min(d,d+s*.1),max(d,d+s*.1),'plain',GR_,.8) for y in(3.3,5.5,7.7)]
for l,s in((10.6,-1),(21.4,1)): quad(f(l,7,-1.2),f(l,7,17.2),f(l,9.9,17.2),f(l,9.9,-1.2),'plain',UV(0,0,.1,.1),f.dir(s,0,0),(.62,.95,.95),.6)
bx(f,10.2,21.8,9.9,10.3,-1.6,17.6,'trim',CREAM,.8,bottom=True); pr=[(6.6*math.cos(q),6.0*math.sin(q)) for q in np.linspace(0,math.pi/2*.94,9)]; turn(x,F0-8,10.3,[(7.6,-.05),(6.9,0),(6.9,1.2),(6.5,1.35)],'plain',24,GR_,.8); turn(x,F0-8,11.6,pr,'plain',24,lambda i,j:A((.62,1.0,1.0))*(.85+.3*((i*5+j*3)%7)/6),.8)
for j in range(12):
    t=TAU*j/12; [quad(*[(x+(q+.08)*math.cos(t+e/max(q,.6)),11.6+h+.04,-(F0-8)+(q+.08)*math.sin(t+e/max(q,.6))) for (q,h),e in((pr[i],-.09),(pr[i],.09),(pr[i+1],.09),(pr[i+1],-.09))],'plain',UV(0,0,.1,.1),(math.cos(t),.8,math.sin(t)),GR_,.8) for i in range(8)]
turn(x,F0-8,11.6+pr[-1][1]-.1,[(.9,0),(.9,.9),(1.1,1.0),(.1,2.2),(.01,3.2)],'plain',12,GOLD,1.); arch_wall(f,13.2,18.8,1.1,7.2,-1.34,3.0,4.8,'plain',GR_,1,.6,back='plain',backcol=(1.5,1.05,.5)); door(f,16,1.1,2.4,3.4,-.76,(.92,1.05,.92)); steps(f,13.6,18.4,-1.3,5,.4,.226)
# the lily pond and its green bridge
px,pz=66.,F0+11.5; a=np.linspace(0,TAU,41); rr=lambda t:(11.5+1.2*math.sin(2*t+1)+.8*math.sin(5*t),4.4+.5*math.sin(3*t)); O=[(px+rr(t)[0]*math.cos(t),pz+rr(t)[1]*math.sin(t)) for t in a]; patch([[P(px,.02,pz) for _ in a],[P(u,.02,v) for u,v in O]],'pond',np.zeros((2,41,2)),(0,1,0),(1,1,1),.6); patch([[P(u,.03,v) for u,v in O],[P(px+(u-px)*1.05,.16,pz+(v-pz)*1.12) for u,v in O],[P(px+(u-px)*1.09,Y0,pz+(v-pz)*1.2) for u,v in O]],'trim',[[(k*.4,j) for k in range(41)] for j in range(3)],(0,1,0),(.9,.92,.84),.8)
for k in range(46): t=k*2.4; q=.25+.62*((k*.618)%1); u,v=px+rr(t)[0]*q*math.cos(t),pz+rr(t)[1]*q*math.sin(t); (abs(u-px)>2.2) and disc(u,v,.30+.22*((k*.37)%1),.045,'plain',(.42,.72,.34),8,1.); (abs(u-px)>2.2 and k%4==0) and turn(u,v,.05,[(.13,0),(.16,.10),(.01,.17)],'plain',8,(1.6,1.0,1.15) if k%8 else (1.6,1.55,1.3),1.)
zz=np.linspace(-6.4,6.4,17); by=lambda q:Y0+1.55*(1-(q/6.4)**2); patch([[P(px+s*1.1,by(q),pz+q) for q in zz] for s in(-1,1)],'plain',np.zeros((2,17,2)),(0,1,0),(.55,.74,.52),1.); [patch([[P(px+s*1.12,by(q)-.22,pz+q) for q in zz],[P(px+s*1.12,by(q)+.02,pz+q) for q in zz]],'plain',np.zeros((2,17,2)),(s,0,0),(.32,.62,.42),1.) for s in(-1,1)]
for s in(-1,1):
    [patch([[P(px+s*1.12+e*.05,by(q)+h,pz+q) for q in zz],[P(px+s*1.12+e*.05,by(q)+h+.09,pz+q) for q in zz]],'plain',np.zeros((2,17,2)),(e,0,0),(.36,.70,.48),1.) for h in(.55,1.0) for e in(-1,1)]; [bx(W0,px+s*1.12-.05,px+s*1.12+.05,by(q)-.1,by(q)+1.12,-(pz+q)-.05,-(pz+q)+.05,'plain',(.36,.70,.48),1.) for q in zz[::2]]
# ---------- the square, the streets, the park ----------
RD=(208.,216.)
for s in(-1,1): grid(s*84-4,s*84+4,152,RD[0],'asphalt',-.012,step=18,s=.22); grid(s*84-6.5,s*84-4,153,RD[0]-2.5,'paver',-.004,step=20); grid(s*84+4,s*84+6.5,153,RD[1]+2.5,'paver',-.004,step=20)
grid(-88,88,RD[0],RD[1],'asphalt',-.012,step=22,s=.22); grid(-77.5,77.5,RD[0]-2.5,RD[0],'paver',-.004,step=26); grid(-90.5,90.5,RD[1],RD[1]+2.5,'paver',-.004,step=26)
for u in np.arange(-78,77,6): ground(u,u+2.4,211.92,212.08,'mark',.0,(1,1,1),.5)
for s in(-1,1): [ground(s*84-.08,s*84+.08,z,z+2.4,'mark',.0,(1,1,1),.5) for z in np.arange(156,200,6)]
for xc in(-66,-22,22,66): [ground(xc-3.5+k,xc-3+k,RD[0]+.6,RD[1]-.6,'mark',.0,(1,1,1),.5) for k in np.arange(0,7,1.0)]
grid(-77.5,77.5,F0-.0,RD[0]-2.5,'cobble',-.02,step=20,s=.36); grid(-77.5,77.5,154,F0,'grass',-.02,step=24,s=.3)
for u in(-44,0,44): ground(u-3.4,u+3.4,162,RD[0]-2.5,'grass',-.008,(1.02,1.02,1),.3,.3); ground(u-1.1,u+1.1,156,RD[0]-2.5,'paver',.0); [hedge(u+s*3.2-.25,u+s*3.2+.25,-(F0-1),-(F0-24),.8) for s in(-1,1)]; [TREES.append((u+s*2.2,-z,.95+.2*R(),int(R()*3),R()*TAU,pick([3,0,2]),0)) for s in(-1,1) for z in(166,174,182,192,200)]; bench(u,-(F0+8),A((1.,0,0)))
grid(-110,110,RD[1]+2.5,302,'grass',-.02,step=28,s=.3); [grid(s*90.5,s*110,152,RD[1]+2.5,'grass',-.02,step=24,s=.3) if s>0 else grid(-110,-90.5,152,RD[1]+2.5,'grass',-.02,step=24,s=.3) for s in(-1,1)]
ground(-3.2-6.5,-6.5,RD[1]+2.5,288,'paver',.0); ground(6.5,9.7,RD[1]+2.5,288,'paver',.0); ground(-6.5,6.5,RD[1]+2.5,226,'paver',.0); ground(-6.5,6.5,276,288,'paver',.0)
for zc in(236,262): ground(-78,-9.7,zc-1.3,zc+1.3,'paver',.0); ground(9.7,78,zc-1.3,zc+1.3,'paver',.0)
for u in(-60,-35,35,60): ground(u-1.2,u+1.2,RD[1]+2.5,280,'paver',.004)
ground(-78,78,279,281.4,'paver',.006)
ground(-6,6,227,275,'pond',.12,d=.25); 
for a_,b_,c_,d_ in((-6.5,-6,226.5,275.5),(6,6.5,226.5,275.5),(-6,6,226.5,227),(-6,6,275,275.5)): bx(W0,a_,b_,Y0,.42,-d_,-c_,'trim',CREAM,.8)
fountain(0,-251,2.2); [fountain(u,-249,2.4) for u in(-47.5,47.5)]
turn(0,288,Y0,[(8.2,0),(8.2,.25),(7.6,.25),(7.6,.5),(7,.5),(7,.75),(.01,.75)],'trim',24,CREAM,.6); [column(5.6*math.cos(t),288-5.6*math.sin(t),.72,5.2,.34) for t in np.arange(8)*TAU/8+.39]; turn(0,288,5.9,[(5,0),(6.4,0),(6.4,.5),(6.7,.55),(6.7,.9),(6.2,.95)],'trim',24,CREAM,.8); spiral(0,288,6.8,[(6.3*math.cos(q),3.6*math.sin(q)) for q in np.linspace(0,math.pi/2*.97,8)],16,0,[(1.05,.98,.86),(.62,.92,.90)]); ball(0,10.9,288,.4,'plain',GOLD)
for s in(-1,1):
    for z in range(224,284,8): TREES.append((s*13.5,-z,1.05+.2*R(),int(R()*3),R()*TAU,1,0)); 
    for z in(222,240,258,276): LAMPS.append((s*11,-z,0)); lamp_=1
    for u in(26,44,52,70): [TREES.append((s*u+2*R(),-z+2*R(),.9+.45*R(),int(R()*3),R()*TAU,pick([0,1,2,2,3,4]),0)) for z in(226,245,254,270,290)]
    for z in range(222,300,9): TREES.append((s*84+3*R(),-z,1.0+.4*R(),int(R()*3),R()*TAU,pick([0,1,2,4]),0)); TREES.append((s*98+6*R(),-z-3*R(),1.0+.5*R(),int(R()*3),R()*TAU,pick([1,2,4]),0))
    for z in(228,240,262,274): bench(s*11.2,-z,A((0,0,s*1.)))
    hedge(min(s*17,s*32),max(s*17,s*32),-230.3,-229.7); hedge(min(s*17,s*32),max(s*17,s*32),-268.3,-267.7); [planter(s*u,-(F0+14.4),2.2,.9,pick([(2,.8,.9),(2,1.6,.6),(1.7,1.2,2)])) for u in(36,52,8)]; planter(s*77,-(F0+6),1.4,1.4,(2,1.6,.6))
    for z in range(158,206,9): TREES.append((s*92.5,-z,.95+.3*R(),int(R()*3),R()*TAU,pick([1,2,0]),0))
for u in range(-84,85,8): TREES.append((u+2*R(),-298+2*R(),1.1+.45*R(),int(R()*3),R()*TAU,pick([1,1,4,2]),0))
L2=LAMPS[:]; LAMPS.clear(); [lamp(a,b) for a,b,_ in L2]; [lamp(u,-(RD[0]-1.6)) for u in(-77,-44,-9,9,44,77)]; [lamp(u,-(RD[1]+1.6)) for u in(-70,-40,-13,13,40,70)]; [lamp(s*79.2,-z) for s in(-1,1) for z in(162,185)]
quad(P(-110,-.02,302),P(110,-.02,302),P(110,-.5,308),P(-110,-.5,308),'grass',UV(0,0,60,2),(0,1,-.2),(1,1,1),.1); [quad(P(s*110,-.02,152),P(s*110,-.02,302),P(s*116,-.5,304),P(s*116,-.5,152),'grass',UV(0,0,40,2),(s*.2,1,0),(1,1,1),.1) for s in(-1,1)]
# ---------- pack and save, as in model.py ----------
for g in G: g['P']=g['P'].copy(); g['P'][...,2]*=-1; g['P']=g['P'][:,::-1]; g['uv']=np.asarray(g['uv'])[:,::-1]
i=next(k for k,l in enumerate(src) if l.startswith('SIZE=')); j=next(k for k,l in enumerate(src) if l.startswith('for g in GR: g')); exec('\n'.join(src[i:j])); i=next(k for k,l in enumerate(src) if l.startswith('def flat(')); j=next(k for k,l in enumerate(src) if l.startswith('for nme,L in')); exec('\n'.join(src[i:j]))
for g in G: g['uv']=np.asarray(g['uv']); m=np.floor(g['uv'].reshape(-1,2).mean(0)); g['uv']=g['uv']-m if np.abs(g['uv']).max()>100 else g['uv']
V,U,M,C,T=flat(G); print('quarter verts',len(V),'tris',sum(map(len,T.values())),{k:len(v) for k,v in T.items()},'uv',np.abs(U).max()); np.savez('city/quarter.npz',V=V,UV=U,LM=M,C=C,mats=list(T),**{'t_'+k:v for k,v in T.items()})
json.dump(dict(lamps=[[round(float(l[0]),2),round(-float(l[1]),2),0.] for l in LAMPS],trees=[[round(float(a),2) for a in (t[0],-t[1])+tuple(t[2:])] for t in TREES]),open('city/quarter.json','w')); print('lamps',len(LAMPS),'trees',len(TREES))
