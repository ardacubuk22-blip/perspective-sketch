import numpy as np, math, json
A=np.array; TAU=math.tau; rg=np.random.default_rng(11); R=rg.random; pick=lambda l:l[int(R()*len(l))]
G=[]; GR=[]
def patch(P,mat,uv,ref,col=(1,1,1),dens=1.,to=None):
    to=G if to is None else to; P=np.asarray(P,float); uv=np.asarray(uv,float); n=np.cross(P[-1,0]-P[0,0],P[0,-1]-P[0,0]); 
    if np.linalg.norm(n)<1e-9: n=np.cross(P[-1,-1]-P[0,0],P[0,-1]-P[0,0])
    if n@A(ref,float)<0: P=P[:,::-1]; uv=uv[:,::-1]
    to.append(dict(P=P,uv=uv,mat=mat,col=A(col,float),dens=dens,L=(np.linalg.norm(np.diff(P,axis=0),axis=2).max(1).sum(),np.linalg.norm(np.diff(P,axis=1),axis=2).max(0).sum())))
def quad(a,b,c,d,mat,uv,ref,col=(1,1,1),dens=1.): patch([[a,d],[b,c]],mat,[[uv[0],uv[3]],[uv[1],uv[2]]],ref,col,dens)  # a b along, d c up
def UV(u0,v0,u1,v1): return ((u0,v0),(u1,v0),(u1,v1),(u0,v1))
class Fr: # local frame: l along the street, y up, d away from the street
    def __init__(s,o,t,back): s.o=A(o,float); s.t=A(t,float); s.b=A(back,float)
    def __call__(s,l,y,d): return s.o+s.t*l+s.b*d+A((0,y,0))
    def dir(s,l,y,d): return s.t*l+s.b*d+A((0,y,0))
def bx(f,l0,l1,y0,y1,d0,d1,mat,col=(1,1,1),dens=1.,uvs=.5,bottom=False,skip=''):
    q=lambda a,b,c,d,w,h,n: quad(f(*a),f(*b),f(*c),f(*d),mat,UV(0,0,w*uvs,h*uvs),f.dir(*n),col,dens)
    q((l0,y1,d0),(l1,y1,d0),(l1,y1,d1),(l0,y1,d1),l1-l0,d1-d0,(0,1,0))
    if bottom: q((l0,y0,d0),(l1,y0,d0),(l1,y0,d1),(l0,y0,d1),l1-l0,d1-d0,(0,-1,0))
    q((l0,y0,d0),(l1,y0,d0),(l1,y1,d0),(l0,y1,d0),l1-l0,y1-y0,(0,0,-1))
    if 'b' not in skip: q((l0,y0,d1),(l1,y0,d1),(l1,y1,d1),(l0,y1,d1),l1-l0,y1-y0,(0,0,1))
    q((l0,y0,d0),(l0,y0,d1),(l0,y1,d1),(l0,y1,d0),d1-d0,y1-y0,(-1,0,0)); q((l1,y0,d0),(l1,y0,d1),(l1,y1,d1),(l1,y1,d0),d1-d0,y1-y0,(1,0,0))
B,FL,GH=2.6,3.4,4.0
PLAST=[(1.0,.76,.54),(1.0,.86,.56),(.98,.64,.50),(.70,.88,.74),(.68,.84,.96),(.88,.76,.92),(1.0,.93,.78),(.92,.56,.42),(.60,.80,.76),(1.0,.95,.88),(1.0,.72,.70)]
WOOD=[(.78,.90,.90),(1.0,.86,.62),(.86,.62,.50),(.70,.80,.66),(1.0,.97,.92),(.62,.76,.86),(.95,.76,.72)]
def house(f,W,D,n,left,right,near,spec=None):
    """W wide, D deep, n upper floors; left/right = height of the neighbour (0 = open)"""
    st=pick(['shutter','shutter','classic','classic','brick','timber','timber','atelier']); col=pick(WOOD) if st=='timber' else ((1,1,1) if st=='brick' else pick(PLAST)); col=A(col)*(.94+.1*R()); H=GH+n*FL
    gnd=pick(['shop','shop2','shop3','shop4','stone','home']) if near else pick(['shop','shop2','stone','home','home','home']); nb=round(W/B); us=int(R()*3)/3; vs=int(R()*2)/2; gcol=col if gnd=='home' else (1,1,1); gs=0 if nb>=3 else pick([0,1/3])
    face=lambda a,b,y0,y1,mat,uv,nr,c: quad(a(y0),b(y0),b(y1),a(y1),mat,uv,nr,c)
    fb=lambda d:(lambda y:f(0,y,d),lambda y:f(W,y,d))
    for d,nr,g in((0,(0,0,-1),gnd),(D,(0,0,1),'home')):
        a,b=fb(d); face(a,b,-.05,GH,g,UV(gs,0,gs+nb/3,1),f.dir(*nr),gcol if d==0 else col); face(a,b,GH,H,st,UV(us,vs,us+nb/3,vs+n/2),f.dir(*nr),col)
    ns=round(D/B)
    for l,nr,h in((0,(-1,0,0),left),(W,(1,0,0),right)):
        if h>=H-.2: continue
        y0=max(-.05,h-.6); a=lambda y,l=l:f(l,y,0); b=lambda y,l=l:f(l,y,D)
        if y0<GH: face(a,b,y0,GH,'home',UV(0,max(0,y0)/GH,ns/3,1),f.dir(*nr),col); y1=GH
        else: y1=y0
        if h<.1: face(a,b,y1,H,st,UV(0,vs+(y1-GH)/FL/2,ns/3,vs+n/2),f.dir(*nr),col)
        else: face(a,b,y1,H,'plain',UV(0,0,D*.4,(H-y1)*.4),f.dir(*nr),col if st!='brick' else (.86,.62,.50))
    white=(1.05,1.04,1.02); ov=.32; e0=-ov if left<H-.5 else 0; e1=W+ov if right<H-.5 else W
    bx(f,e0,e1,H-.30,H,-ov,D+ov,'trim',white,.8,bottom=True)
    if near: bx(f,max(e0,0)+.02,min(e1,W)-.02,H-.52,H-.30,-ov*.55,0,'trim',white,.8,bottom=True,skip='b')
    kind=pick(['gable','gable','gable','mansard','flat']) if st!='atelier' else pick(['flat','flat','gable'])
    rc=A((1,1,1))*(.9+.2*R())*A(pick([(1,1,1),(1.05,.95,.9),(.95,.92,.9)])); top=H
    if kind=='gable':
        rh=D*.30; m=D/2
        for d0,s in((-ov-.15,1),(D+ov+.15,-1)): quad(f(e0,H-.02,d0),f(e1,H-.02,d0),f(e1,H+rh,m),f(e0,H+rh,m),'clay',UV(0,0,(e1-e0)*.42,math.hypot(m+ov,rh)*.42),f.dir(0,1,-s*.4),rc)
        for l,nr,h in((e0+ov*(e0<0),(-1,0,0),left),(e1-ov*(e1>W),(1,0,0),right)):
            if h<H+rh: patch([[f(l,H,0),f(l,H,0)],[f(l,H,m),f(l,H+rh-.1,m)],[f(l,H,D),f(l,H,D)]],'plain',[[(0,0),(0,0)],[(m*.4,0),(m*.4,rh*.4)],[(D*.4,0),(D*.4,0)]],f.dir(*nr),col); 
        bx(f,e0,e1,H+rh-.08,H+rh+.10,m-.14,m+.14,'clay',rc*.85,.6); top=H+rh
        if near and nb>=3 and R()<.55: # roof window
            l=W*(.3+.4*R()); y0=H+rh*.16; d0=m*.22-.0; bx(f,l-.75,l+.75,y0-.3,y0+1.55,d0-.15,d0+2.3,'plain',col,1.); quad(f(l-.55,y0+.1,d0-.17),f(l+.55,y0+.1,d0-.17),f(l+.55,y0+1.4,d0-.17),f(l-.55,y0+1.4,d0-.17),'classic',UV((1.3-.52)/7.8,.66/6.8,(1.3+.52)/7.8,2.68/6.8),f.dir(0,0,-1)); [quad(f(l-s*.95,y0+1.5,d0-.35),f(l-s*.95,y0+1.5,d0+2.4),f(l,y0+2.1,d0+2.4),f(l,y0+2.1,d0-.35),'clay',UV(0,0,1.1,.45),f.dir(-s,1,0),rc) for s in(-1,1)]; patch([[f(l-.75,y0+1.55,d0-.16),f(l-.75,y0+1.55,d0-.16)],[f(l,y0+1.55,d0-.16),f(l,y0+2.02,d0-.16)],[f(l+.75,y0+1.55,d0-.16),f(l+.75,y0+1.55,d0-.16)]],'plain',np.zeros((3,2,2)),f.dir(0,0,-1),col)
    elif kind=='mansard':
        k=2.7; i=1.15; sc=A((1,1,1))*(.9+.25*R())
        for d,dd,s in((-.05,i,-1),(D+.05,D-i,1)): quad(f(0,H,d),f(W,H,d),f(W,H+k,dd),f(0,H+k,dd),'slate',UV(0,0,W*.45,k*.45),f.dir(0,.4,s),sc)
        for l,nr,h in((0,(-1,0,0),left),(W,(1,0,0),right)): quad(f(l,H,0),f(l,H,D),f(l,H+k,D-i),f(l,H+k,i),'slate',UV(0,0,D*.45,k*.45),f.dir(*nr),sc)
        quad(f(0,H+k,i),f(W,H+k,i),f(W,H+k,D-i),f(0,H+k,D-i),'slate',UV(0,0,W*.4,(D-2*i)*.4),(0,1,0),sc*.9); bx(f,0,W,H+k-.05,H+k+.14,i-.16,i+.05,'trim',white,.6); top=H+k
        for b in range(nb):
            l=(b+.5)*B
            for s,d in((-1,0),(1,D)):
                if s==1 and not near: continue
                g=(lambda a,y,q,s=s,d=d:f(a,y,d-s*q)); q0=.12; quad(g(l-.52,H+.35,q0),g(l+.52,H+.35,q0),g(l+.52,H+2.2,q0),g(l-.52,H+2.2,q0),'classic',UV((1.3-.72)/7.8,.60/6.8,(1.3+.72)/7.8,2.86/6.8),f.dir(0,0,s)); [quad(g(l+x*.52,H+.35,q0),g(l+x*.52,H+.35,1.1),g(l+x*.52,H+2.2,1.1),g(l+x*.52,H+2.2,q0),'plain',UV(0,0,.4,.7),f.dir(x,0,0),white) for x in(-1,1)]; quad(g(l-.66,H+2.2,q0-.14),g(l+.66,H+2.2,q0-.14),g(l+.66,H+2.42,1.3),g(l-.66,H+2.42,1.3),'slate',UV(0,0,.6,.6),(0,1,0),sc*.8)
    else:
        for a in((0,W,0,.22),(0,W,D-.22,D),(0,.22,.22,D-.22),(W-.22,W,.22,D-.22)): bx(f,a[0],a[1],H,H+.75,a[2],a[3],'trim',white,.7)
        quad(f(.2,H+.04,.2),f(W-.2,H+.04,.2),f(W-.2,H+.04,D-.2),f(.2,H+.04,D-.2),'paver',UV(0,0,W*.4,D*.4),(0,1,0)); top=H+.75
        for _ in range(3 if near else 1): l=.8+R()*(W-3); d=.8+R()*(D-3); w=1+R()*1.6; bx(f,l,l+w,H,H+.45,d,d+.7,'clay',(1,.9,.85),.8); bx(f,l+.08,l+w-.08,H+.45,H+.9+.4*R(),d+.08,d+.62,'hedge',(1.2,1.25,1.1),.8)
        if R()<.6: l,d=W*.5,D*.45; [bx(f,l+a,l+a+.12,H,H+2.4,d+b,d+b+.12,'trim',(.85,.68,.5),.6) for a in(0,2.6) for b in(0,2.6)]; [bx(f,l-.2+.42*k,l-.12+.42*k,H+2.4,H+2.55,d-.2,d+2.95,'trim',(.85,.68,.5),.5) for k in range(8)]
    for _ in range(1 if not near else 1+int(R()*2)):
        l=.5+R()*(W-1.4); d=D*(.35+.3*R()) if kind!='flat' else D*.75; y=H; bx(f,l,l+.8,y,top+.75+.3*R(),d,d+.6,'plain',(.80,.52,.42),.6)
    # oriel in the Istanbul manner, balconies, awnings
    if st=='timber' and n>=2 and R()<.8:
        b=int(R()*nb) if nb<4 else 1+int(R()*2); l0=b*B+.06; l1=l0+B-.12; y0=GH+.0; y1=GH+FL*(n if R()<.6 else n-1); q=1.0; c2=col*1.06; u=(b%3)/3
        quad(f(l0,y0,-q),f(l1,y0,-q),f(l1,y1,-q),f(l0,y1,-q),st,UV(u,vs,u+1/3,vs+(y1-y0)/FL/2),f.dir(0,0,-1),c2); [quad(f(l,y0,0),f(l,y0,-q),f(l,y1,-q),f(l,y1,0),'plain',UV(0,0,.4,2),f.dir(s,0,0),c2) for l,s in((l0,-1),(l1,1))]; quad(f(l0,y0,0),f(l1,y0,0),f(l1,y0,-q),f(l0,y0,-q),'trim',UV(0,0,1,.5),(0,-1,0),white); [bx(f,l0+a,l0+a+.2,y0-.7,y0,-.8,0,'trim',white,.8,bottom=True) for a in(.25,B-.6)]; bx(f,l0-.15,l1+.15,y1-.02,y1+.18,-q-.18,0,'clay' if y1<H-.5 else 'trim',rc,.8,bottom=True)
    elif near and st!='timber' and n>=1:
        for b in range(nb):
            for k in range(n):
                if (b*3+k*5+nb+int(vs*2))%4: continue
                l=(b+.5)*B; y=GH+k*FL+.42; w=.95; q=.85; bx(f,l-w,l+w,y-.14,y,-q,0,'trim',white,1.,bottom=True,skip='b'); [bx(f,l+s*.7-.08,l+s*.7+.08,y-.45,y-.14,-.5,0,'trim',white,.6,skip='b') for s in(-1,1)]
                ir=(.13,.17,.17); bx(f,l-w,l+w,y+.92,y+.98,-q,-q+.05,'iron',ir,.7); [bx(f,l+s*w-.025,l+s*w+.025,y+.92,y+.98,-q,0,'iron',ir,.6) for s in(-1,1)]
                for i in range(12): x=l-w+.02+(2*w-.04)*i/11; quad(f(x-.018,y,-q+.02),f(x+.018,y,-q+.02),f(x+.018,y+.93,-q+.02),f(x-.018,y+.93,-q+.02),'iron',UV(0,0,1,1),f.dir(0,0,-1),ir,.4)
                for s in(-1,1): [quad(f(l+s*w,y,-q+.17*i-.018),f(l+s*w,y,-q+.17*i+.018),f(l+s*w,y+.93,-q+.17*i+.018),f(l+s*w,y+.93,-q+.17*i-.018),'iron',UV(0,0,1,1),f.dir(s,0,0),ir,.4) for i in range(1,5)]
                if R()<.5: bx(f,l-.6,l+.6,y,y+.3,-q+.08,-q+.32,'clay',(1,.9,.85),.8); bx(f,l-.56,l+.56,y+.3,y+.62,-q+.10,-q+.30,'hedge',pick([(1.5,1.5,1.2),(2,.9,1.0),(2,1.6,.7)]),.8)
    if gnd.startswith('shop') and near:
        c=pick([(1,1,1),(.75,1.25,1.3),(1,1.35,1.0),(1.1,1.5,1.2)]); a,b=.35,W-.35; y=3.10; q=1.7; s=round((b-a)/.9)/2
        quad(f(a,y-.62,-q),f(b,y-.62,-q),f(b,y+.25,-.05),f(a,y+.25,-.05),'awning',UV(0,0,s,1),(0,1,0),c); quad(f(a,y-.66,-q+.03),f(b,y-.66,-q+.03),f(b,y+.21,-.05),f(a,y+.21,-.05),'awning',UV(0,0,s,1),(0,-1,0),A(c)*.8); [quad(f(a,y-.92,-q+.015*(k+1)),f(b,y-.92,-q+.015*(k+1)),f(b,y-.62,-q+.015*(k+1)),f(a,y-.62,-q+.015*(k+1)),'awning',UV(0,0,s,1),f.dir(0,0,k),c) for k in(-1,1)]
    return H
def row(o,t,back,L,D,near,lo=2,hi=5,gap=.16):
    l=0; hs=[]
    while l<L-5:
        nb=pick([2,3,3,3,4,4]); W=nb*B
        if l+W>L: W=(int((L-l)/B))*B
        if W<5: break
        hs.append((l,W,lo+int(R()*(hi-lo+1)))); l+=W
        if R()<gap and l<L-14: l+=3.2+R()*2.5; 
    off=(L-l)/2 if L-l<9 else 0
    top=lambda i:GH+hs[i][2]*FL
    for i,(l,W,n) in enumerate(hs):
        lf=top(i-1) if i and abs(hs[i-1][0]+hs[i-1][1]-l)<.1 else 0; rt=top(i+1) if i+1<len(hs) and abs(l+W-hs[i+1][0])<.1 else 0
        house(Fr(A(o,float)+A(t)*(l+off),t,back),W,D,n,lf,rt,near)
X,Z=A((1.,0,0)),A((0,0,1.))
D=11.
# behind the plots, facing the back streets; then rows across them
for s in(-1,1):
    b=A((0,0,-s*1.)); row((-77.5,0,s*41.5),X,b,155,D,True,1,3,.22); row((-77.5,0,s*54.5),X,-b,155,D,True,2,5,.12)
    row((-77.5,0,s*91),X,b,155,D,False,2,5); row((-77.5,0,s*100),X,-b,155,D,False,2,5)
    for x0 in(-150,90.5):
        L=59.5; row((x0,0,s*54.5),X,-b,L,D,True,2,5); row((x0,0,s*91),X,b,L,D,False,2,5); row((x0,0,s*100),X,-b,L,D,False,2,5)
    row((112,0,8 if s>0 else -41.5),Z,X,33.5,D,True,2,4); 
row((-77.5,0,122),X,Z,155,D,False,2,4); row((-150,0,122),X,Z,59.5,D,False,2,4); row((90.5,0,122),X,Z,59.5,D,False,2,4); row((134,0,-41.5),Z,X,83,D,False,2,5)
W0=Fr((0,0,0),X,Z)
# ---------- things in the street ----------
def lathe(x,y,z,rz,mat,n=10,col=(1,1,1),dens=1.):
    rz=A(rz,float); a=np.linspace(0,TAU,n+1); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(rz,axis=0),axis=1))]
    for i in range(len(rz)-1):
        P=A([[(x+rz[k,0]*math.cos(t),y+rz[k,1],z+rz[k,0]*math.sin(t)) for t in a] for k in(i,i+1)]); uv=A([[(t*max(rz[:,0].mean(),.05)*.5,u[k]*.5) for t in a] for k in(i,i+1)]); q=P[:,0]; nr=A((rz[i+1,1]-rz[i,1],-(rz[i+1,0]-rz[i,0]),0)) ; n0=np.cross(P[1,0]-P[0,0],P[0,1]-P[0,0]) if rz[i,0]>1e-6 else np.cross(P[1,0]-P[0,0],P[1,1]-P[1,0]); P,uv=(P[:,::-1],uv[:,::-1]) if n0@nr<0 else (P,uv)
        G.append(dict(P=P,uv=uv,mat=mat,col=A(col,float),dens=dens,L=(float(np.linalg.norm(rz[i+1]-rz[i])),float(TAU*rz[[i,i+1],0].max()))))
IR=(.16,.21,.20); LAMPS=[]; TREES=[]
def lamp(x,z): LAMPS.append((x,z)); lathe(x,-.03,z,[(.24,0),(.24,.16),(.13,.32),(.10,.9),(.065,1.1),(.055,3.5),(.12,3.6),(.05,3.7),(.17,3.78),(.13,3.82)],'iron',8,IR,.8); lathe(x,3.79,z,[(.12,0),(.21,.42),(.19,.46)],'bulb',6); lathe(x,4.23,z,[(.27,0),(.18,.14),(.05,.24),(.03,.42),(0,.44)],'iron',6,IR,.6)
def bench(x,z,ax): # ax: Fr
    f=Fr((x,0,z),ax,A((-ax[2],0,ax[0]))); wd=(.78,.52,.34); [bx(f,-.9,.9,.40,.45,-.24+.16*k,-.11+.16*k,'plain',wd,1.) for k in range(3)]; [bx(f,-.9,.9,.62+.17*k,.74+.17*k,.27+.03*k,.31+.03*k,'plain',wd,1.) for k in range(2)]; [bx(f,s*.75-.04,s*.75+.04,0,.9 if k else .4,-.2+.45*k,-.14+.45*k,'iron',IR,.8) for s in(-1,1) for k in(0,1)]
def planter(x,z,w=1.3,d=.6,c=(2,.9,1.0)): bx(W0,x-w/2,x+w/2,-.03,.5,z-d/2,z+d/2,'trim',(1,1,1),1.2); bx(W0,x-w/2+.07,x+w/2-.07,.5,.82,z-d/2+.07,z+d/2-.07,'hedge',c,1.)
def hedge(x0,x1,z0,z1,h=.75,c=(1.15,1.2,1.05)): bx(W0,x0,x1,-.03,h,z0,z1,'hedge',c,1.,.6)
def tree(x,z,k,kind=None): TREES.append((x,z,k,int(R()*3),R()*TAU,kind if kind is not None else pick([0,0,1,1,2,3]))); 
def fountain(x,z,r):
    lathe(x,-.03,z,[(r,0),(r+.05,.45),(r+.12,.5),(r+.12,.58),(r-.25,.58),(r-.28,.2)],'trim',24,(1,1,1),1.5); lathe(x,-.03,z,[(r-.28,.40),(0,.40)],'pond',24); lathe(x,-.03,z,[(.42,.3),(.30,.6),(.18,1.2),(.24,1.5),(1.05,1.72),(1.1,1.8),(.95,1.78),(.12,1.7),(.14,2.3),(.5,2.42),(.52,2.48),(.08,2.42),(.10,2.8),(0,2.95)],'trim',16,(1,1,1),1.5)
for x in range(-72,73,24): lamp(x,-4.8); lamp(x,4.8)
for x in(-89,-79,79,89):
    for z in(-90,-60,-30,30,60,90): 
        if not(x==-89 and abs(z)<41): lamp(x,z)
for x in(-60,-20,20,60):
    for z in(-53,-43,43,53): lamp(x+4,z)
XS=(-36,-12,12,36); SH=((-60,-14.5),(60,14.5)); PARK=((60,-14.5),(-60,14.5))
for s in(-1,1):
    for x in range(-76,77,8):
        if any(abs(x-q)<5 for q in XS) or any(abs(x-a)<9 and s*b>0 for a,b in SH): continue
        tree(x,s*5.55,.86+.18*R())
    for x in range(-74,75,9): tree(x+R(),s*42.7,.8+.25*R()); tree(x+4+R(),s*53.4,.85+.3*R())
    for x in(-91,-77.9,77.9,91.6):
        for z in range(12,96,10):
            if abs(z-48)<8 or (x<-80 and z<44) or (abs(x)<80 and z<44 and z>28): continue
            tree(x,s*z,.85+.25*R())
    for x in range(-74,78,7): tree(x+3*R(),s*(27+1.6*R()),.75+.45*R())            # gardens behind the plots
    for x in(-24,0,24,-48+0,48): # small gardens between plots
        if abs(x)==48 and ((x<0)==(s<0)): pass
        hedge(x-3.4,x+3.4,s*21-.3,s*21+.3); planter(x-2.2,s*8.2,1.4,.7,pick([(2,.8,.9),(2,1.6,.6),(1.7,1.2,2)])); planter(x+2.2,s*8.2,1.4,.7,pick([(2,.8,.9),(2,1.6,.6),(1.7,1.2,2)])); bench(x,s*11.5,A((1.*s,0,0))); tree(x-1.9,s*16.5,.75+.2*R(),pick([3,1])); tree(x+2.0,s*18,.7+.2*R(),0)
    for x in range(-150,151,8): 
        for z in(71,73,84.5*0+117): 
            if R()<.55 and abs(abs(x)-84)>7: tree(x+3*R(),s*z if s>0 else -z,.8+.5*R())
for x,z in PARK:
    fountain(x,z,2.6); [hedge(x+a*7.3-(.3 if a>0 else .3),x+a*7.3+.3,z-7.3,z+7.3) for a in(-1,1)]; q=1 if z>0 else -1; hedge(x-7.3,x+7.3,z+q*7.3-.3,z+q*7.3+.3); [bench(x+a*4.6,z,A((0,0,a*1.))) for a in(-1,1)]; [tree(x+a*5.6,z+b*5.4,1.0+.25*R(),k) for a,b,k in((-1,-1,3),(1,-1,3),(-1,1,0),(1,1,1))]; [planter(x+a*3.4,z-q*5.2,1.5,.7,(2,1.5,.6)) for a in(-1,1)]
fountain(101,0,4.0); [tree(101+a,b,1.05+.2*R(),k) for a,b,k in((-7,-13,3),(6,-14,1),(-7,13,3),(6,14,1),(-7,-24,0),(6,-25,0),(-7,24,0),(6,25,1),(-7,-35,1),(6,-36,0),(-7,35,0),(6,36,1))]; [bench(101+6.5*math.cos(t),6.5*math.sin(t),A((-math.sin(t),0,math.cos(t)))*-1) for t in(.8,2.35,3.93,5.5)]; [planter(94,z,1.2,1.2,(2,.8,.9)) for z in(-9,9,-18,18,-28,28)]
for x in range(-156,157,8):
    if abs(abs(x)-84)>7: tree(x+2*R(),-119.5,.95+.4*R()); tree(x+2*R(),-155.5,1.0+.5*R())
for x in(-84,84): # stone bridges
    for a in(-4.4,4.0): bx(W0,x+a,x+a+.4,-.6,.95,-153,-122,'trim',(1,.98,.94),1.); 
    for a,nr in((-4.4,-1),(4.4,1)):
        for k in range(3): # three arches
            z0=-153+k*10.33; zz=np.linspace(z0,z0+10.33,13); c=z0+5.165; yb=[-3.2+ (2.35*math.sqrt(max(0,1-((q-c)/4.3)**2)) if abs(q-c)<4.3 else -0.0) for q in zz]; patch([[(x+a,yb[i],q),(x+a,-.3,q)] for i,q in enumerate(zz)],'trim',[[(q*.5,yb[i]*.5),(q*.5,-.15)] for i,q in enumerate(zz)],(nr,0,0),(1,.97,.92))
    for k in range(3): zz=np.linspace(-153+k*10.33+.87,-153+k*10.33+9.46,11); c=-153+k*10.33+5.165; patch([[(x+a,-3.2+2.35*math.sqrt(max(0,1-((q-c)/4.3)**2)),q) for a in(-4.4,4.4)] for q in zz],'trim',[[(q*.5,0),(q*.5,4)] for q in zz],(0,-1,0),(.9,.88,.84))
    [lamp(x+a,z) for a in(-3.7,3.7) for z in(-150,-137.5,-125)]
patch([[(-160,-3.2,-124),(-160,-.05,-124)],[(160,-3.2,-124),(160,-.05,-124)]],'trim',[[(-80,0),(-80,1.5)],[(80,0),(80,1.5)]],(0,0,-1),(.95,.92,.88)); patch([[(-160,-3.2,-152),(-160,-.05,-152)],[(160,-3.2,-152),(160,-.05,-152)]],'trim',[[(-80,0),(-80,1.5)],[(80,0),(80,1.5)]],(0,0,1),(.95,.92,.88))
bx(W0,-160,-88.6,-.03,.85,-124,-123.6,'trim',(1,.98,.94),.7); bx(W0,-79.4,79.4,-.03,.85,-124,-123.6,'trim',(1,.98,.94),.7); bx(W0,88.6,160,-.03,.85,-124,-123.6,'trim',(1,.98,.94),.7)
# ---------- the ground: cells between the street lines, each with its own material ----------
xs=sorted({-160,-158,-96,-90.5,-88,-80,-77.5,77.5,80,88,90.5,96,112,123,134,145,160}|{q+d for q in XS for d in(-8,8)}|{q+d for q in(-60,60) for d in(-8,8)}); zs=sorted({-160,-152,-124,-121,-117,-111,-100,-96,-91,-80,-65.5,-54.5,-52,-44,-41.5,-41,-30.5,-22.5,-6.5,-4,4,6.5,22.5,30.5,41,41.5,44,52,54.5,65.5,80,91,96,100,111,122,133,160})
SC={'asphalt':.22,'paver':.42,'cobble':.36,'grass':.30,'trim':.40}
def gpatch(x0,x1,z0,z1,y,mat,col=(1,1,1)): s=SC.get(mat,.5); GR.append(dict(P=A([[(x,y,z) for z in(z1,z0)] for x in(x0,x1)]),uv=A([[(x*s,-z*s) for z in(z1,z0)] for x in(x0,x1)]),mat=mat,col=A(col,float)))
def cell(x,z):
    ax,az=abs(x),abs(z)
    if x<-90 and x>-158 and az<41: return None
    if -152<z<-124: return ('asphalt',-.13) if 80<ax<88 else None
    if 80<ax<88 and (az<96 or z<-90): return ('asphalt',-.13)
    if az<4 and ax<96: return ('asphalt',-.13)
    if 44<az<52: return ('asphalt',-.13)
    if (77.5<ax<90.5 and az<124) or (az<6.5 and ax<90.5) or 41.5<az<54.5: return ('paver',-.03)
    if 6.5<az<22.5 and ax<77.5:
        if any(abs(x-q)<8 for q in XS): return ('trim',-.03)
        if any(abs(x-a)<8 and z*b>0 for a,b in SH): return ('paver',-.03)
        return ('grass',-.03)
    if 22.5<az<30.5 and ax<77.5: return ('grass',-.03)
    if 65.5<az<80: return ('grass',-.03)
    if 90.5<x<112 and az<41.5: return ('cobble',-.03)
    if z<-152: return ('grass',-.03)
    if -124<z<-111: return ('cobble',-.03)
    return ('cobble',-.03) if (91<az<100 or 111<az<122) else ('grass',-.03)
for i in range(len(xs)-1):
    run=None
    for j in range(len(zs)-1):
        c=cell((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2)
        if run and run[0]==c: run[2]=zs[j+1]
        else:
            if run and run[0]: gpatch(xs[i],xs[i+1],run[1],run[2],run[0][1],run[0][0])
            run=[c,zs[j],zs[j+1]]
    if run and run[0]: gpatch(xs[i],xs[i+1],run[1],run[2],run[0][1],run[0][0])
def curb(x0,x1,z0,z1): f=W0; n0=len(G); bx(f,x0,x1,-.14,-.01,z0,z1,'trim',(.86,.85,.83),1.,.8)
for s in(-1,1):
    for a,b in((-79.9,79.9),): curb(a,b,min(s*4,s*4.25),max(s*4,s*4.25)); curb(a,b,min(s*44,s*43.75),max(s*44,s*43.75)); curb(a,b,min(s*52,s*52.25),max(s*52,s*52.25))
    for q in(-84,84):
        for z0,z1 in((4.25,43.75),(52.25,96)): curb(q-4.25,q-4,min(s*z0,s*z1),max(s*z0,s*z1)); curb(q+4,q+4.25,min(s*z0,s*z1),max(s*z0,s*z1))
mk=lambda x0,x1,z0,z1:gpatch(x0,x1,z0,z1,-.112,'mark')
for zc in(0,-48,48): [mk(x,x+2.4,zc-.08,zc+.08) for x in np.arange(-76,75,6)]
for q in(-84,84): [mk(q-.08,q+.08,z,z+2.4) for z in np.arange(-94,93,6) if min(abs(z+1.2-c) for c in(-48,0,48))>8]
for q in(-84,84):
    for zc in(0,-48,48):
        for k in np.arange(-3.5,3.4,1.0): mk(q+k,q+k+.5,zc-7.2,zc-4.6); mk(q+k,q+k+.5,zc+4.6,zc+7.2)
        for k in np.arange(-3.5,3.4,1.0): mk(q-7.2,q-4.6,zc+k,zc+k+.5) if q>0 or zc else mk(q+4.6,q+7.2,zc+k,zc+k+.5); mk(q+4.6,q+7.2,zc+k,zc+k+.5)
# park paths
for x,z in PARK: gpatch(x-7,x+7,z-1.1,z+1.1,-.015,'paver'); gpatch(x-1.1,x+1.1,z-8,z+8,-.012,'paver'); gpatch(x-4.2,x+4.2,z-4.2,z+4.2,-.009,'paver')
for x in(-24,0,24,-48,48):
    for s in(-1,1): gpatch(x-1,x+1,min(s*6.5,s*13),max(s*6.5,s*13),-.012,'paver')
# ---------- pack, flatten, save ----------
SIZE=2048; PAD=2
def pack(d):
    Q=sorted([(max(2,math.ceil(min(g['L'])*g['dens']*d))+PAD*2,max(2,math.ceil(max(g['L'])*g['dens']*d))+PAD*2,i) for i,g in enumerate(G)],reverse=True); x=y=sh=0; pos={}
    for h,w,i in Q:
        if w>SIZE: return None
        if x+w>SIZE: x=0; y+=sh; sh=0
        sh=max(sh,h)
        if y+h>SIZE: return None
        pos[i]=(x,y,w,h); x+=w
    return pos
lo,hi=.2,20.
for _ in range(18): mid=(lo+hi)/2; lo,hi=(mid,hi) if pack(mid) else (lo,mid)
pos=pack(lo); print('texels per metre',round(lo,2),'patches',len(G),'ground',len(GR))
for i,g in enumerate(G):
    x,y,w,h=pos[i]; m,n=g['P'].shape[:2]; U,Vv=np.meshgrid(np.linspace(0,1,m),np.linspace(0,1,n),indexing='ij'); a,b=(U,Vv) if g['L'][0]>=g['L'][1] else (Vv,U); g['lm']=np.stack([(x+PAD+.5+a*(w-2*PAD-1))/SIZE,(y+PAD+.5+b*(h-2*PAD-1))/SIZE],-1)
for g in GR: g['lm']=np.stack([(g['P'][...,0]+160)/320,1-(g['P'][...,2]+160)/320],-1)
def flat(L):
    V=[];U=[];M=[];C=[];T={};b=0
    for g in L:
        m,n=g['P'].shape[:2]; k=np.arange(m*n).reshape(m,n)+b; a,bb,c,d=k[:-1,:-1].ravel(),k[1:,:-1].ravel(),k[1:,1:].ravel(),k[:-1,1:].ravel(); T.setdefault(g['mat'],[]).append(np.r_[np.stack([a,bb,c],1),np.stack([a,c,d],1)]); b+=m*n; V.append(g['P'].reshape(-1,3)); U.append(g['uv'].reshape(-1,2)); M.append(g['lm'].reshape(-1,2)); C.append(np.repeat(np.clip(g['col'],0,2)[None],m*n,0))
    V=np.concatenate(V); T={k:np.concatenate(v) for k,v in T.items()}; T={k:t[np.linalg.norm(np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]),axis=1)>1e-7] for k,t in T.items()}; return V,np.concatenate(U),np.concatenate(M),np.concatenate(C),T
for nme,L in(('build',G),('ground',GR)): V,U,M,C,T=flat(L); print(nme,'verts',len(V),'tris',sum(map(len,T.values())),{k:len(v) for k,v in T.items()}); np.savez(f'city/{nme}.npz',V=V,UV=U,LM=M,C=C,mats=list(T),**{'t_'+k:v for k,v in T.items()})
json.dump(dict(lamps=[[round(float(a),2) for a in l] for l in LAMPS],trees=[[round(float(a),2) for a in t] for t in TREES]),open('city/things.json','w')); print('lamps',len(LAMPS),'trees',len(TREES))
