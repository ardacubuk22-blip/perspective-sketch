"""The City of Long Shadows: an original surreal desert town. y up, z = the way you walk, +x = on your left hand.
model.py makes the shapes, light.py works out sun and sky light by ray tracing, pics.py draws the pictures."""
import numpy as np, math
rng=np.random.default_rng(11); TAU=math.tau; A=lambda *v:np.array(v,float)
SUN=A(.76,.38,.54); SUN/=np.linalg.norm(SUN)
STONE,WOOD,CLOTH,SHARD,GOLD,ROCK,GLOW,SKYIN,PAINT,WHALE,WATER=range(11)
G={}
def add(g,P,N,C,k,UV=None,W=0.):
    P=np.asarray(P,float).reshape(-1,3,3); n=len(P); C=np.asarray(C,float)
    C=np.broadcast_to(C if C.ndim>1 else C[None,None],(n,3,3)) if C.ndim!=2 else np.repeat(C[:,None],3,1)
    if N is None: N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; N=np.repeat(N[:,None],3,1)
    G.setdefault(g,[]).append((P,np.asarray(N,float).reshape(-1,3,3),C.copy(),np.full((n,3),k,float),np.zeros((n,3,2)) if UV is None else np.asarray(UV,float).reshape(-1,3,2),np.broadcast_to(np.asarray(W,float).reshape(-1,1) if np.ndim(W) else W,(n,3)).copy()))
def norm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def sheet(g,Q,c,k,flat=False,flip=False,uv=None,W=0.,wrap=False):
    """a skin over a net of points Q[i,j]"""
    Q=np.asarray(Q,float); a,b=Q.shape[:2]
    if flat: N=None
    else:
        du=np.gradient(Q,axis=0) if not wrap else (np.roll(Q[:-1],-1,0)-np.roll(Q[:-1],1,0)); du=np.concatenate([du,du[:1]]) if wrap else du
        N=norm(np.cross(du,np.gradient(Q,axis=1))); N=-N if flip else N
    i,j=np.meshgrid(np.arange(a-1),np.arange(b-1),indexing='ij'); i=i.ravel(); j=j.ravel()
    T=[(i,j),(i+1,j),(i+1,j+1),(i,j),(i+1,j+1),(i,j+1)]
    if flip: T=[T[0],T[2],T[1],T[3],T[5],T[4]]
    pick=lambda X:np.stack([X[u,v] for u,v in T],1).reshape(-1,3,X.shape[-1])
    C=np.asarray(c,float); C=pick(C) if C.ndim==3 else C
    w=pick(np.asarray(W,float)[...,None])[...,0] if np.ndim(W)==2 else W
    P=pick(Q); add(g,P,None if N is None else pick(N),C,k,None if uv is None else pick(np.asarray(uv,float)),0. if np.ndim(w) else w)
    if np.ndim(w): G[g][-1]=G[g][-1][:5]+(w,)
class Fr:
    def __init__(s,o=(0,0,0),ry=0.,sc=1.,rx=0.,rz=0.):
        c,n=math.cos(ry),math.sin(ry); Y=A([c,0,n],[0,1,0],[-n,0,c]); c,n=math.cos(rx),math.sin(rx); X=A([1,0,0],[0,c,-n],[0,n,c]); c,n=math.cos(rz),math.sin(rz); Z=A([c,-n,0],[n,c,0],[0,0,1]); s.M=Y@X@Z*sc; s.o=A(*o)
    def __call__(s,p): return np.asarray(p,float)@s.M.T+s.o
I=Fr()
def box(g,f,lo,hi,c,k,b=.04,st=None):
    """a box with cut edges; long faces are divided so that light has somewhere to fall"""
    lo,hi=A(*lo),A(*hi); b=min(b,(hi-lo).min()*.3); st=st or 1e9
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]
        for s in(0,1):
            def face(uu,vv,d):
                q=np.zeros((len(uu),len(vv),3)); q[...,ax]=d; q[...,u]=uu[:,None]; q[...,v]=vv[None]; return f(q)
            nu=max(1,int(np.ceil((hi-lo)[u]*np.linalg.norm(f.M[:,0])/st))); nv=max(1,int(np.ceil((hi-lo)[v]*np.linalg.norm(f.M[:,0])/st)))
            sheet(g,face(np.linspace(lo[u]+b,hi[u]-b,nu+1),np.linspace(lo[v]+b,hi[v]-b,nv+1),(hi if s else lo)[ax]),c,k,flat=True,flip=not s)
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]; n=max(1,int(np.ceil((hi-lo)[ax]*np.linalg.norm(f.M[:,0])/st))); t=np.linspace(lo[ax]+b,hi[ax]-b,n+1)
        for a in(0,1):
            for e in(0,1):
                q=np.zeros((n+1,2,3)); q[...,ax]=t[:,None]; eu=(hi if a else lo)[u]; ev=(hi if e else lo)[v]; su=-b if a else b; sv=-b if e else b
                q[:,0,u]=eu; q[:,0,v]=ev+sv; q[:,1,u]=eu+su; q[:,1,v]=ev; sheet(g,f(q),np.asarray(c)*1.05,k,flat=True,flip=(a!=e))
def tube(g,pts,r,c,k,n=10,W=0.):
    pts=np.asarray(pts,float); r=np.broadcast_to(r,(len(pts),)); t=norm(np.gradient(pts,axis=0)); up=np.where(np.abs(t[:,1:2])>.9,A(1,0,0),A(0,1,0)); a=norm(np.cross(t,up)); 
    for i in range(1,len(a)): a[i]=norm(a[i-1]-t[i]*(a[i-1]@t[i]))
    b=np.cross(t,a); an=np.linspace(0,TAU,n+1); Q=pts[None]+(np.cos(an)[:,None,None]*a+np.sin(an)[:,None,None]*b)*r[None,:,None]; sheet(g,Q,c,k,flip=True,wrap=True,W=W)
def lathe(g,f,prof,c,k,n=24):
    p=A(*prof); an=np.linspace(0,TAU,n+1); Q=np.stack([np.cos(an)[:,None]*p[None,:,0],np.broadcast_to(p[:,1],(n+1,len(p))),np.sin(an)[:,None]*p[None,:,0]],-1); sheet(g,f(Q),c,k,wrap=True,flip=True)
def noise(p,seed=0,oct=4):
    r=np.random.default_rng(seed); o=0; a=1.; f=1.; p=np.asarray(p,float)
    for _ in range(oct):
        for _ in range(3): d=r.normal(size=3); o=o+a*np.sin((p@d)*f+r.uniform(0,TAU)+.8*np.sin((p@r.normal(size=3))*f*.7))/3
        a*=.5; f*=2.03
    return o
BL=[]  # x0,z0,x1,z1,h : where nobody can walk
def blk(x0,z0,x1,z1,h=8): BL.append([round(float(v),2) for v in(min(x0,x1),min(z0,z1),max(x0,x1),max(z0,z1),h)])

CREAM=A(.93,.80,.60); OCHRE=A(.90,.63,.34); ROSE=A(.86,.56,.44); IVORY=A(.95,.89,.77); SLATE=A(.36,.42,.52); DARK=A(.10,.09,.14); TIMBER=A(.52,.30,.16); GOLDC=A(1.,.74,.30)
# ================= 1. the arcade that rolls up like a wave
R=26.; Zb=44.; n=22; w=4.8; X0=16.; D=5.2; H=9.2
def bend(q):
    q=np.array(q,float); z=q[...,2]; s=np.maximum(z-Zb,0); a=s/R; h=q[...,1]; on=z>Zb
    q[...,2]=np.where(on,Zb+(R-h)*np.sin(a),z); q[...,1]=np.where(on,R-(R-h)*np.cos(a),h); return q
class Bent:
    M=np.eye(3)
    def __call__(s,p): return bend(p)
BE=Bent()
def arch_wall(z0,x,ow,oh,aw,sp,c,side,k=STONE):
    """a wall piece along z with one round-headed opening"""
    r=aw/2; zc=z0+ow/2; t=np.concatenate([np.linspace(0,1,7)[:-1]*0-1,[0]]); th=np.linspace(math.pi,0,17)
    arc=[(zc-r,y) for y in np.linspace(0,sp,6)[:-1]]+[(zc+r*math.cos(a),sp+r*math.sin(a)) for a in th]+[(zc+r,y) for y in np.linspace(sp,0,6)[1:]]
    out=[]
    for i,(z,y) in enumerate(arc):
        if i<5: out.append((z0,y))
        elif i>=len(arc)-5: out.append((z0+ow,y))
        else:
            a=th[i-5]; cx,sx=math.cos(a),math.sin(a); m=min((ow/2)/max(abs(cx),1e-6),(oh-sp)/max(sx,1e-6)); out.append((zc+cx*m,sp+sx*m))
    # the two upper corners exactly
    for tgt in((z0,oh),(z0+ow,oh)): i=min(range(5,len(out)-5),key=lambda i:math.hypot(out[i][0]-tgt[0],out[i][1]-tgt[1])); out[i]=tgt
    a,o=A(*arc),A(*out); L=np.linspace(0,1,5)[:,None,None]; q=a[None]*(1-L)+o[None]*L; Q=np.stack([np.full(q.shape[:2],x),q[...,1],q[...,0]],-1); sheet('main',bend(Q),c,k,flat=True,flip=side>0)
    return a
for i in range(n):
    z0=2+i*w; c=CREAM*(.95+.08*rng.random())
    a=arch_wall(z0,X0,w,H,3.3,4.4,c,1); arch_wall(z0,X0+.85,w,H,3.3,4.4,c*.95,-1)
    Q=np.stack([np.stack([np.full(len(a),x),a[:,1],a[:,0]],-1) for x in np.linspace(X0,X0+.85,3)]); sheet('main',bend(Q),c*.97,STONE,flat=True,flip=False)
    # raised ring round the opening, and a keystone
    th=np.linspace(math.pi,0,15); ring=lambda r,x:np.stack([np.full(15,x),4.4+r*np.sin(th),z0+w/2+r*np.cos(th)],-1)
    sheet('main',bend(np.stack([ring(1.66,X0-.12),ring(2.02,X0-.12)])),IVORY,STONE,flat=True,flip=True); sheet('main',bend(np.stack([ring(2.02,X0-.12),ring(2.02,X0)])),IVORY*.9,STONE,flat=True,flip=True); sheet('main',bend(np.stack([ring(1.66,X0),ring(1.66,X0-.12)])),IVORY*.9,STONE,flat=True,flip=True)
    box('main',BE,(X0-.26,5.95,z0+w/2-.24),(X0+.05,6.75,z0+w/2+.24),IVORY,STONE)
    for e in(0,): box('main',BE,(X0-.18,0,z0-.62),(X0+1.0,.5,z0+.62),IVORY*.94,STONE); box('main',BE,(X0-.14,4.2,z0-.68),(X0+.98,4.5,z0+.68),IVORY,STONE)
    # open at the back as well: the evening comes through and lays arches of light on the square
    cb=ROSE*(.9+.1*rng.random()); a=arch_wall(z0,X0+D,w,H,3.5,4.5,cb,1); arch_wall(z0,X0+D+.6,w,H,3.5,4.5,cb*.95,-1); Q=np.stack([np.stack([np.full(len(a),x),a[:,1],a[:,0]],-1) for x in(X0+D,X0+D+.6)]); sheet('main',bend(Q),cb,STONE,flat=True)
    # little windows above
    box('main',BE,(X0-.05,7.25,z0+w/2-.45),(X0+.3,8.2,z0+w/2+.45),DARK,STONE); box('main',BE,(X0-.2,7.05,z0+w/2-.65),(X0+.02,7.25,z0+w/2+.65),IVORY,STONE)
    box('main',BE,(X0-.35,H,z0),(X0+D+.7,H+.35,z0+w),IVORY,STONE,b=.05,st=1.3); box('main',BE,(X0-.6,H+.35,z0),(X0+D+.9,H+.62,z0+w),IVORY*1.02,STONE,b=.05,st=1.3)
    if z0+w<Zb+1: blk(X0-.2,z0-.5,X0+1,z0+.5); blk(X0+D-.1,z0-.5,X0+D+.7,z0+.5)
blk(X0-.2,Zb+3,X0+D+1,Zb+9)
box('main',I,(X0-.3,0,1.2),(X0+D+.6,H+.6,2.0),CREAM,STONE,st=1.2); blk(X0-.3,1,X0+D+.6,2)

# ================= 2. the washing line: a street of houses hung out to dry
XL=-13.
MZ=[6,18.5,31,43.5,56]
for z in MZ: tube('main',[(XL,0,z),(XL,6,z),(XL,14.6,z)],[.26,.22,.16],TIMBER,WOOD,10); lathe('main',Fr((XL,14.6,z)),[(0,.5),(.24,.32),(.3,.1),(.2,0)],GOLDC,GOLD,12); box('main',I,(XL-.5,0,z-.5),(XL+.5,.55,z+.5),IVORY*.9,STONE); blk(XL-.4,z-.4,XL+.4,z+.4); box('main',I,(XL-.12,13.6,z-1.1),(XL+.12,13.85,z+1.1),TIMBER,WOOD)
sag=lambda t:13.7-1.0*4*t*(1-t)
for a,b in zip(MZ,MZ[1:]): t=np.linspace(0,1,25); tube('main',np.stack([np.full(25,XL),sag(t),a+(b-a)*t],-1),.045,A(.86,.78,.62),WOOD,6)
for s in range(4):
    a,b=MZ[s],MZ[s+1]; m=1.0; nu,nv=56,44; u=np.linspace(0,1,nu); v=np.linspace(0,1,nv); U,V=np.meshgrid(u,v,indexing='ij'); t=(m+(b-a-2*m)*U)/(b-a); pin=np.abs(np.sin(U*math.pi*5))   # pegs at every fifth
    top=sag(t)-.05-.38*pin**1.5*np.exp(-V*3); y=top-V*(11.6+.35*np.sin(U*9+s)); fold=(.10+.42*V)*np.sin(U*math.pi*10+1.1*np.sin(V*3+s))*(.45+.55*np.sin(U*3+s*2)**2)+.5*V*V*math.sin(s*1.9+1)
    Q=np.stack([XL+fold,y,a+t*(b-a)],-1); ox,oy=(s%2)*.5,(s//2)*.5; uv=np.stack([ox+.5*(.004+.992*(1-U)),oy+.5*(.004+.992*V)],-1); sheet('cloth',Q,(1,1,1),CLOTH,uv=uv,W=V*V*.9+.02,flip=True)
    for k in range(6): tz=(m+(b-a-2*m)*(k/5))/(b-a); zz=a+(b-a)*tz; box('main',Fr((XL,sag(tz)-.12,zz)),(-.13,-.42,-.07),(.13,.34,.07),TIMBER*1.35,WOOD)

# ================= 3. the peeled tower
TZ=104.; T=7.1; nu=int(T*66); u=np.linspace(0,1,nu); th=u*T*TAU+2.2; H2=43.; loose=np.clip((u-.80)/.20,0,1); rad=7.4-2.0*u+15*loose**2.1; y0=.0+H2*u-5*loose**2.4; hh=4.35*(1-.45*loose)*np.clip(u*14,.12,1); lean=.35*loose
def rib(off,v): r=rad+off+lean*(v-.5)*4; return np.stack([r*np.sin(th)*1.,y0+hh*v+.10*np.sin(th*3)*loose*4,TZ-r*np.cos(th)],-1)
vs=np.linspace(0,1,8); band=np.stack([rib(.28,v) for v in vs],1); c0=np.where((np.arange(8)[None,:,None]==7)|(np.arange(8)[None,:,None]==0),IVORY,CREAM*A(1.,.92,.86)); sheet('main',band,np.broadcast_to(c0,band.shape),STONE,flip=True)
sheet('main',np.stack([rib(-.28,v) for v in vs],1),(1,1,1),SKYIN,flip=False)
for v,f_ in((0,False),(1,True)): sheet('main',np.stack([rib(-.28,v),rib(.28,v)],1),IVORY,STONE,flip=f_)
for v in(0.,.93): sheet('main',np.stack([rib(.28,v),rib(.52,v),rib(.52,v+.07),rib(.28,v+.07)],1),IVORY,STONE,flat=True,flip=True)
for k in range(int(T*13)): # windows along the band
    q=(k+.5)/(T*13); i=int(q*(nu-1)); 
    if q<.05 or q>.985: continue
    p=lambda da,v,off:(lambda a,r,yy,hv:A(r*math.sin(a),yy+hv*v,TZ-r*math.cos(a)))(th[i]+da,rad[i]+off+lean[i]*(v-.5)*4,y0[i],hh[i])
    lit=rng.random()<.42; W2=.085*7/rad[i]; vv=[.24,.24,.62,.70,.73,.70,.62]; aa=[-W2,W2,W2,W2*.62,0,-W2*.62,-W2]
    for off,sc,c,kk in((.31,1.28,IVORY,STONE),(.34,1.,(1.,.68,.30) if lit else (.12,.13,.22),GLOW if lit else STONE)):
        P=[p(a*sc,.45+(v-.45)*(1+(sc-1)*.55),off) for a,v in zip(aa,vv)]; tri=[(P[0],P[j],P[j+1]) for j in range(1,6)]; N_=norm(P[0]*A(1,0,1)-A(0,0,TZ)); tri=[t_ if np.cross(t_[1]-t_[0],t_[2]-t_[0])@N_>0 else (t_[0],t_[2],t_[1]) for t_ in tri]; add('main',tri,None,c,kk)
lathe('main',Fr((0,0,TZ)),[(9.3,0),(9.3,.35),(8.9,.4),(8.9,.75),(8.4,.8)],IVORY,STONE,64); lathe('main',Fr((0,0,TZ)),[(8.4,.8),(6,.8),(3,.8),(0,.8)],IVORY*.96,STONE,64); lathe('main',Fr((0,.8,TZ)),[(.55,0),(.42,.5),(.30,8),(.26,38),(.9,39),(0,40.5)],GOLDC,GOLD,16)
blk(-8.6,TZ-7,8.6,TZ+7,40); blk(-7,TZ-8.6,7,TZ+8.6,40)

# ================= 4. stairs that turn into water
foot=A(-13.,0,64.); d=norm(A(-.90,0,.34)); sd=A(-d[2],0,d[0])*-1; rise,run,ns=.46,.66,46
s_=[]; hgt=[]
for k in range(ns):
    for f_ in(0,.02,.5,.98): s_.append((k+f_)*run); hgt.append((k+(0 if f_==0 else 1))*rise)
s_=A(*s_); hgt=A(*hgt); m=1-np.clip((s_-4)/9,0,1); m=m*m*(3-2*m); smooth=s_*rise/run*np.clip(s_/7,0,1)**.8; v=np.linspace(-1,1,25)
half=2.6+3.6*np.clip(1-s_/8,0,1)**1.7; Hh=hgt[:,None]*(1-m[:,None])+m[:,None]*(smooth[:,None]*(1-.30*np.abs(v[None])**3)+.10*np.sin(s_[:,None]*2.1+3*v[None])+.07*np.sin(s_[:,None]*4.7-5*v[None])*np.clip(s_/3,0,1)[:,None]); Hh=np.maximum(Hh,.012)
Q=foot+s_[:,None,None]*d+(half[:,None]*v[None])[...,None]*sd+Hh[...,None]*A(0,1,0); i0=int(np.argmax(s_>8.5)); col=np.where(((s_[:,None]/run).astype(int)%2)[...,None]==0,IVORY,IVORY*.93); col=np.broadcast_to(col,Q.shape)*(1-m[:,None,None])+A(.62,.80,.92)*m[:,None,None]
sheet('main',Q[:i0+1],col[:i0+1],STONE,flip=True,W=np.broadcast_to(m[:i0+1,None],Hh[:i0+1].shape)); sheet('main',Q[i0:],col[i0:],STONE,flat=True,flip=True)
und=foot+s_[:,None,None]*d+(half[:,None]*A(-1,1)[None])[...,None]*sd+np.maximum(Hh[:,[0,-1]]*0+(s_*rise/run-1.1)[:,None],0)[...,None]*A(0,1,0); sheet('main',und,CREAM*.9,STONE,flat=True,flip=False)
for e,fl in((0,True),(1,False)): sheet('main',np.stack([Q[:,-e] if e else Q[:,0],und[:,e]],1),CREAM,STONE,flat=True,flip=not fl)
top=foot+s_[-1]*d+A(0,ns*rise,0); fd=Fr(top,math.atan2(d[0],d[2])); 
def doorframe(g,f,c,lit,ajar=.9,w=1.2,h=2.6):
    for e in(-1,1): box(g,f,(e*w/2-.12,0,-.12),(e*w/2+.12,h+.12,.12),c,WOOD,st=1.)
    box(g,f,(-w/2-.3,h,-.16),(w/2+.3,h+.3,.16),c*1.1,WOOD); 
    if lit is not None: box(g,f,(-w/2+.12,0.02,-.01),(w/2-.12,h,.01),lit,GLOW,b=.001)
    M=Fr((w/2-.12,0,0),ajar); f2=lambda p:f(M(p)); 
    class F2: pass
    F=Fr(); F.M=f.M@M.M; F.o=f(M.o); box(g,F,(-w+.24,.02,-.04),(0,h-.03,.04),c*.85,WOOD,st=1.)
    for y in(.25,1.4): box(g,F,(-w+.42,y,-.06),(-.18,y+.95,.06),c*1.05,WOOD)
    lathe(g,Fr(F((-w+.34,1.25,-.1))),[(0,-.05),(.05,0),(0,.05)],GOLDC,GOLD,8)
doorframe('main',Fr(top-d*.6,math.atan2(-d[0],-d[2]),1.7),A(.20,.42,.50),(1.,.80,.46))
for k in range(1,ns): 
    if k*rise<2.6: q=foot+d*k*run; blk(q[0]-2.2,q[2]-2.2,q[0]+2.2,q[2]+2.2,3) if k*run>4 else None
# doors that stand alone in the sand
for x,z,r,c in((5.5,61,.5,A(.72,.22,.16)),(-5.5,83,-.6,A(.16,.36,.42)),(31,70,2.4,A(.84,.58,.20))): doorframe('main',Fr((x,0,z),r),c,None,1.1); blk(x-.5,z-.4,x+.5,z+.4,2)

# ================= 5. two chairs that are one chair
def chair(g,o,ry,sc,st=.9):
    f=Fr(o,ry,sc); c=A(.80,.47,.17)
    def leg(p,q,r0,r1): tube(g,f(A(p,(A(*p)*.5+A(*q)*.5).tolist(),q)),np.linspace(r0,r1,3)*sc,c,WOOD,10)
    for x in(-.2,.2): leg((x*1.08,0,-.2),(x,.46,-.18),.016,.023); leg((x*1.04,0,.22),(x*1.0,.46,.19),.018,.024); leg((x,.44,.19),(x*1.05,1.04,.27),.023,.017); lathe(g,Fr(f((x*1.05,1.055,.272)),0,sc),[(0,.03),(.02,.012),(.022,-.004),(.012,-.022)],c*1.15,WOOD,10); leg((x*1.03,.16,-.19),(x*1.03,.16,.2),.011,.011); leg((x*1.03,.27,-.19),(x*1.03,.27,.2),.011,.011)
    for y in(.2,.31): leg((-.2,y,-.19),(.2,y,-.19),.011,.011)
    box(g,f,(-.235,.445,-.225),(.235,.475,.225),c*1.05,WOOD,b=.008,st=st); u=np.linspace(-1,1,25); U,V=np.meshgrid(u,u,indexing='ij'); q=np.stack([U*.212,.476+.022*np.sqrt(np.clip((1-U**6)*(1-V**6),0,1))-.010*np.exp(-3*(U*U+V*V)),V*.202],-1); rib_=.90+.12*np.sin(np.maximum(np.abs(U),np.abs(V))*46); sheet(g,f(q),A(.93,.78,.36)*rib_[...,None],CLOTH if 0 else WOOD,flip=True)
    for y,h in((.60,.07),(.75,.075),(.90,.09)): t=np.linspace(-1,1,13); z=.19+.08*(y-.44)/.6+.03*(1-t*t); P=lambda yy,off:f(np.stack([t*.20,np.full(13,yy)+.012*(1-t*t),z+off],-1)); sheet(g,np.stack([P(y,-.009),P(y+h,-.009),P(y+h,.009),P(y,.009),P(y,-.009)],1),c*1.02,WOOD,flat=True,flip=False)
E_CH=A(-5.,1.7,53.); big=A(-30.,0,119.); sB,sS=20.,1.25; rat=sB/sS; dB=big+A(0,1.7*0,0)-E_CH*A(1,0,1); D2=np.linalg.norm(dB*A(1,0,1)); a_=.155; dr=dB/D2; c_,s1=math.cos(a_),math.sin(a_); dr2=A(dr[0]*c_+dr[2]*s1,0,-dr[0]*s1+dr[2]*c_); small=E_CH*A(1,0,1)+dr2*D2/rat; small[1]=1.7-1.7/rat
ryc=2.75; chair('main',big,ryc,sB); chair('main',small,ryc+a_,sS,.3); lathe('main',Fr(small-A(0,small[1],0)),[(.62,0),(.62,.12),(.48,.18),(.42,.3),(.40,1.2),(.46,1.35),(.60,1.42),(.60,small[1])],IVORY,STONE,28); lathe('main',Fr(small-A(0,small[1],0)),[(.60,small[1]),(.3,small[1]),(0,small[1])],IVORY,STONE,28); blk(small[0]-.7,small[2]-.7,small[0]+.7,small[2]+.7,2)
fb=Fr(big,ryc,sB)
for x in(-.2,.2):
    for z in(-.2,.21): p=fb((x,0,z)); blk(p[0]-.4,p[2]-.4,p[0]+.4,p[2]+.4,10)

# ================= 6. the triangle that cannot be
E_TR=A(5.,1.7,68.); ct=A(22.,6.4,83.); fw=norm(ct-E_TR); rt=norm(np.cross(fw,A(0,1,0))); upv=np.cross(rt,fw); DT=np.linalg.norm(ct-E_TR)
iso=norm(A(1,1,1)); ir=norm(np.cross(-iso,A(0,1,0))); iu=np.cross(ir,-iso); NQ=6; cs=.74; cen=A(NQ,NQ*.5,NQ*.5)  # looking along -(1,1,1)
def toworld(p):
    q=(np.asarray(p,float)+.5-(A(2*NQ/3.,NQ/3.,NQ/3.)*1.0+0))*cs; x,y,dp=q@ir,q@iu,-(q@iso); k=(DT+dp)/DT; return E_TR+fw*(DT+dp)[...,None]+rt*(x*k)[...,None]+upv*(y*k)[...,None]
cubes=[(i,0,0) for i in range(NQ+1)]+[(NQ,0,j) for j in range(1,NQ+1)]+[(NQ,j,NQ) for j in range(1,NQ)]
S_=set(cubes); hx0=np.array([A(*p)-.0 for p in np.ndindex(2,2,2)]); hexp=np.stack([hx0@ir,hx0@iu],1); hc=hexp.mean(0); hr=np.linalg.norm(hexp-hc,axis=1).max()
from math import cos,pi
def inhex(p): q=np.stack([p@ir,p@iu],-1)-hc; ang=[np.arctan2(*(hexp[i]-hc)[::-1]) for i in range(8) if np.linalg.norm(hexp[i]-hc)>.1]; return all(q@A(cos(x+pi/6),math.sin(x+pi/6))<hr*cos(pi/6)-1e-6 for x in ang)
TONE={0:A(.88,.44,.24),1:A(.98,.86,.62),2:A(.20,.36,.46)}
for cb in cubes:
    for ax in range(3):
        for s in(0,1):
            nb=list(cb); nb[ax]+=1 if s else -1
            if tuple(nb) in S_: continue
            u,v=[(1,2),(2,0),(0,1)][ax]
            sub=4
            for a in range(sub):
                for b in range(sub):
                    def P(uu,vv): q=A(*cb).copy(); q[ax]+=s; q[u]+=uu/sub; q[v]+=vv/sub; return q
                    for t3 in((P(a,b),P(a+1,b),P(a+1,b+1)),(P(a,b),P(a+1,b+1),P(a,b+1))):
                        near=cb[1]>0
                        if near and inhex(sum(t3)/3-0) : continue
                        if not s: t3=(t3[0],t3[2],t3[1])
                        add('main',toworld(A(*[x.tolist() for x in t3])-.5+0.0),None,TONE[ax],PAINT)
low=toworld(A(NQ*.45,0,0)); tube('main',[(ct[0],0,ct[2]+.2),(ct[0],1.2,ct[2]+.2),low+A(0,-.1,0)],[.34,.22,.16],SLATE,GOLD,12); lathe('main',Fr((ct[0],0,ct[2]+.2)),[(1.5,0),(1.5,.3),(1.1,.4),(.5,.7),(0,.75)],IVORY,STONE,32); blk(ct[0]-1.3,ct[2]-1.1,ct[0]+1.3,ct[2]+1.5,2)

# ================= 7. pencils that throw the shadows of trees
PC=[]; cols=[A(.93,.68,.12),A(.80,.20,.15),A(.13,.36,.50),A(.20,.48,.36),A(.92,.50,.18),A(.40,.22,.42)]
for k,(x,z) in enumerate(((17,97),(23,102),(29,96),(20,110),(27,110),(33,105),(16,121),(33,118),(24,121))):
    h=9+4*rng.random(); f=Fr((x,-.55,z),rng.random()*6,1,(rng.random()-.5)*.16,(rng.random()-.5)*.16); c=cols[k%6]; r=.62; a6=np.linspace(0,TAU,7); ringp=lambda r_,y:np.stack([np.cos(a6)*r_,np.full(7,y),np.sin(a6)*r_],-1)
    lathe('pencil',f,[(.0,0),(.13,.45)],DARK,STONE,12); lathe('pencil',f,[(.13,.45),(r*.96,2.0)],A(.92,.72,.46),WOOD,18); ys=np.linspace(1.9,h,8); Q=np.stack([ringp(r,y) for y in ys],1); Q[:,0,1]+=0; sheet('pencil',f(Q),c,WOOD,flat=True,flip=True); lathe('pencil',f,[(r*1.0,h),(r*1.04,h+.1),(r*.96,h+.25),(r*1.04,h+.4),(r*.96,h+.55),(r*1.02,h+.75)],GOLDC,GOLD,20); lathe('pencil',f,[(r*.92,h+.75),(r*.95,h+1.4),(r*.7,h+1.75),(0,h+1.85)],A(.86,.45,.42),CLOTH if 0 else STONE,20)
    blk(x-.6,z-.6,x+.6,z+.6,h)
    def br(p,dv,L,r_,dep):
        q=p+dv*L; md=(p+q)/2+rng.normal(size=3)*L*.05; tube('treeshade',[p,md,q],[r_,r_*.85,r_*.7],DARK,WOOD,5)
        if dep==0:
            for _ in range(7): o=q+rng.normal(size=3)*.55; e1,e2=rng.normal(size=(2,3))*.17; add('treeshade',[o,o+e1,o+e2],None,DARK,WOOD)
            return
        for _ in range(3 if dep>2 else 2): br(q,norm(dv+rng.normal(size=3)*.55+A(0,.10,0)),L*(.70+.12*rng.random()),r_*.62,dep-1)
    br(A(x,0,z),norm(A((rng.random()-.5)*.15,1,(rng.random()-.5)*.15)),3.1,.34,5)

# ================= 8. islands with houses, let down on ropes
ISL=[((-7,21,31),3.6,1),((27,25,66),4.6,2),((-33,17,34),5.2,3),((-21,34,86),3.4,4)]
for (cx,cy,cz),r,sd_ in ISL:
    g=f'isle{sd_}'; f=Fr((cx,cy,cz)); th_=np.linspace(0,TAU,41); v=np.linspace(0,1,18); TT,VV=np.meshgrid(th_,v,indexing='ij'); rr=r*np.where(VV<.25,VV/.25,np.clip(1-(np.maximum(VV-.25,0)/.75)**1.35,0,1)); yy=np.where(VV<.25,.25-.25*(VV/.25)**3,-(np.maximum(VV-.25,0)/.75)**1.1*r*1.55); dirv=np.stack([np.cos(TT),VV*2,np.sin(TT)],-1); nn=noise(dirv*2.1,sd_); dd=1+.20*nn*np.clip((VV-.18)*6,0,1); Q=np.stack([np.cos(TT)*rr*dd,yy+.35*nn*(VV>.3),np.sin(TT)*rr*dd],-1); Q[-1]=Q[0]
    cc=np.where((VV<.27)[...,None],A(.62,.58,.30),A(.72,.50,.36)*(1+.12*np.sin(yy*3+nn*2))[...,None]); sheet(g,f(Q),cc,ROCK,flip=True,wrap=True)
    hw=r*.30; F=Fr(f((r*.12,.2,0)),.4*sd_); box(g,F,(-hw,0,-hw*.9),(hw,hw*1.9,hw*.9),IVORY,STONE,st=.8)
    for s in(1,-1): Q=A([[-hw*1.15*s*0+s*hw*1.2,hw*1.75,-hw*1.1],[s*hw*1.2,hw*1.75,hw*1.1]],[[0,hw*2.8,-hw*1.1],[0,hw*2.8,hw*1.1]]); sheet(g,F(Q),ROSE*A(1,.8,.7),STONE,flat=True,flip=s<0)
    for zz in(-hw*.9,hw*.9): add(g,F(A((-hw,hw*1.9,zz),(hw,hw*1.9,zz),(0,hw*2.75,zz)) if zz>0 else A((hw,hw*1.9,zz),(-hw,hw*1.9,zz),(0,hw*2.75,zz))),None,IVORY,STONE)
    for zz,xx in((-hw*.91,-hw*.45),(-hw*.91,hw*.45),(hw*.91,0)): box(g,F,(xx-.2*hw,hw*.95,zz-.02),(xx+.2*hw,hw*1.45,zz+.02),(1.,.72,.34),GLOW,b=.005)
    box(g,F,(-.18*hw,0,-hw*.93),(.18*hw,hw*.75,-hw*.88),A(.2,.4,.45),WOOD,b=.005); lathe(g,Fr(f((-r*.5,.15,.2*r))),[(.05,0),(.42*r*.33,.9),(.5*r*.33,1.8),(.3*r*.33,3.2),(0,4.6)],A(.16,.25,.18),ROCK,14)
    L=cy-r*1.2-2.4; t=np.linspace(0,1,9)
    for e in(-.22,.22): tube(g,np.stack([cx+e+.0*t,cy-r*1.2-L*t,cz+0*t],-1),.03,A(.80,.70,.52),WOOD,5)
    for k in range(int(L/.55)): yk=cy-r*1.2-.4-k*.55; tube(g,[(cx-.24,yk,cz),(cx,yk-.02,cz),(cx+.24,yk,cz)],.03,TIMBER,WOOD,5)

# ================= 9. the whale (it swims; its shapes are bent in the picture)
t=np.linspace(0,1,64); Lw=27.; zz=(.5-t)*Lw; rad_=3.5*np.power(np.sin(np.pi*np.clip(t,0,1)**.62),.75)*(1-.72*t**1.6)+.0; rad_[0]=.0; rad_[-1]=.12; an=np.linspace(0,TAU,37); AN,TT=np.meshgrid(an,t,indexing='ij'); RR=np.broadcast_to(rad_,AN.shape); sy=np.sin(AN); groove=1+.018*np.cos(AN*36)*(sy<-.25)*(TT<.55); Q=np.stack([np.cos(AN)*RR*1.02*groove,sy*RR*np.where(sy>0,.82,.98)*groove-.35*np.sin(TT*3.1),np.broadcast_to(zz,AN.shape)],-1); bel=np.clip(-sy*2.2-.35+.25*np.sin(TT*20),0,1)[...,None]; cc=A(.17,.26,.36)*(1-bel)+A(.88,.84,.76)*bel; spots=(noise(Q*1.4,5)>.75)[...,None]; cc=np.where(spots,cc*.6+A(.5,.6,.62)*.4,cc); sheet('whale',Q,cc,WHALE,flip=False,wrap=True)
def fin(o,dx,L,wd,dz,dy): # a tapered blade
    u=np.linspace(0,1,12); v=np.linspace(0,TAU,13); U,V=np.meshgrid(u,v,indexing='ij'); ww=wd*(1-U)**.55*(1+.3*np.sin(U*3)); Q=np.stack([o[0]+dx*L*U,o[1]+dy*U*L+.16*(1-U)*np.sin(V),o[2]+dz*U*L+ww*np.cos(V)],-1); sheet('whale',Q,A(.20,.30,.40),WHALE,flip=dx>0)
for s in(-1,1): fin((s*2.4,-1.4,5.2),s,6.2,1.15,-.62,-.28); fin((s*.05,-.1,-13.0),s,3.9,1.35,-.42,.05)
fin((0,1.6,-4.6),.001,1.,.9,-1.2,1.0)

# ================= 10. pieces of an eye, hung over the sea
E_EY=A(0.,1.7,119.5); fe=norm(A(-.06,.20,1.)); re=norm(np.cross(fe,A(0,1,0))); ue=np.cross(re,fe); W_=.135  # half width at distance 1
from scipy.spatial import Voronoi
pts=[]; 
while len(pts)<84:
    p=rng.uniform(-1,1,2)
    if np.hypot(*p)<1.02 and all(np.hypot(*(p-q))>.155 for q in pts): pts.append(p)
pts=np.array(pts); far=np.array([[math.cos(a)*1.17,math.sin(a)*1.17] for a in np.linspace(0,TAU,40)[:-1]]); vo=Voronoi(np.concatenate([pts,far])); SH=[]
for i in range(len(pts)):
    reg=vo.regions[vo.point_region[i]]; poly=vo.vertices[reg]; ce=poly.mean(0); poly=poly[np.argsort(np.arctan2(*(poly-ce).T[::-1]))]; poly=ce+(poly-ce)*1.004; r_=np.hypot(*poly.T)[:,None]; poly=poly/np.maximum(r_/1.03,1); dep=40+105*rng.random()**1.2; SH.append(dep)
    P=lambda q,dd:E_EY+(fe+re*q[0]*W_+ue*q[1]*W_)*dd; m=len(poly); fr=[P(q,dep) for q in poly]; bk=[P(ce+(q-ce)*.93,dep+.9+.012*dep) for q in poly]; uvp=[(.5+q[0]*.485,.5-q[1]*.485) for q in poly]; uvc=(.5+ce[0]*.485,.5-ce[1]*.485); c3=P(ce,dep); ph=(i*7%84)/84
    for j in range(m):
        k=(j+1)%m; tri=(c3,fr[j],fr[k]); 
        n_=np.cross(tri[1]-tri[0],tri[2]-tri[0]); ok=n_@fe<0; add('eye',tri if ok else (tri[0],tri[2],tri[1]),None,(1,1,1),SHARD,[uvc,uvp[j],uvp[k]] if ok else [uvc,uvp[k],uvp[j]],ph)
        sd2=[(fr[j],bk[j],bk[k]),(fr[j],bk[k],fr[k])]; add('eye',sd2 if ok else [(a,c,b) for a,b,c in sd2],None,ROSE*.8,ROCK,None,ph); b3=P(ce,dep+.9+.012*dep); add('eye',(b3,bk[k],bk[j]) if ok else (b3,bk[j],bk[k]),None,ROSE*.7,ROCK,None,ph)
# ================= far away
th_=np.linspace(-2.6,2.6,170); rr=np.linspace(0,1,16); TT,VV=np.meshgrid(th_,rr,indexing='ij'); rad2=250+190*VV; px=np.sin(TT)*rad2; pz=60+np.cos(TT)*rad2; ridge=np.abs(noise(np.stack([px*.012,VV*2,pz*.012],-1),21,5)); hgt2=(8+78*np.clip(1-ridge*1.25,0,1)**2)*np.sin(np.pi*VV)**.8*np.clip((np.abs(TT)-.25)*2.2,.0,1); Q=np.stack([px,hgt2-1,pz],-1); sheet('far',Q,A(.74,.47,.36),ROCK,flip=False)
# stones and pebbles in the sand
for k in range(70):
    x,z=rng.uniform(-37,37),rng.uniform(4,124)
    if abs(x)<4 or any(b[0]-1<x<b[2]+1 and b[1]-1<z<b[3]+1 for b in BL): continue
    r=.10+.32*rng.random()**2; a=np.linspace(0,TAU,9); v=np.linspace(0,math.pi*.62,5); AA,VV=np.meshgrid(a,v,indexing='ij'); dv=np.stack([np.cos(AA)*np.sin(VV),np.cos(VV)*.7,np.sin(AA)*np.sin(VV)],-1); q=dv*r*(1+.25*noise(dv*3+k,k))[...,None]; q[-1]=q[0]; sheet('main',q+A(x,r*.12,z),A(.78,.60,.46),ROCK,wrap=True,flip=True)
SPOTS=dict(chairs=[E_CH.tolist(),(E_CH+norm(dr+dr2)*20+A(0,3.6,0)).tolist()],triangle=[E_TR.tolist(),ct.tolist()],eye=[E_EY.tolist(),(E_EY+fe*20).tolist()])
OUT={g:tuple(np.concatenate([q[i] for q in L]) for i in range(6)) for g,L in G.items()}
if __name__=='__main__':
    for g,q in OUT.items(): print(g,len(q[0]),q[0].reshape(-1,3).min(0).round(1),q[0].reshape(-1,3).max(0).round(1),'nan' if np.isnan(q[0]).any() or np.isnan(q[1]).any() else '')
    print(SPOTS,len(BL))
