# The entrance drawing: traces the real first view of the city (cap.py) into pencil strokes, with its true horizon and perspective lines.
# Run again when VIEWS.dawn in surface-city.mjs or the town itself changes: cap.py, then trace.py, then copy tall/wide .json and .webp to play/surface/enter.
import cv2,numpy as np,json,math,sys,gzip
from skimage.morphology import skeletonize
K=.16; T=np.array([-30,10,-4.]); E=np.array([196,70,12.])-T; E=T+E*min(1,330*math.tan(math.radians(19))/math.tan(math.radians(30))/np.linalg.norm(E)) # the city never lets the eye further out than this
FOV=60
def project(P,a):
    f=T-E; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); d=np.asarray(P)-E; z=d@f
    if z<.5: return None
    h=math.tan(math.radians(FOV/2)); return lens((d@r)/z/h/a,(d@u)/z/h,a)
def direction(D,a): 
    f=T-E; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); d=np.array(D,float); z=d@f; h=math.tan(math.radians(FOV/2)); return lens((d@r)/z/h/a,(d@u)/z/h,a)
def lens(X,Y,a): # straight picture -> bent picture, 0..1 from the top left
    n=1+K*((1+a*a) if a<1 else 1+1/(a*a)); x,y=X*n,Y*n
    for _ in range(40):
        r=(x*x*a*a+y*y) if a<1 else (x*x+y*y/(a*a)); q=n/(1+K*r); x=X*q; y=Y*q
    return [(x+1)/2,(1-y)/2]
def trace(sk):
    H,W=sk.shape; S=sk.copy(); out=[]; nb=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
    cnt=cv2.filter2D(sk.astype(np.uint8),-1,np.ones((3,3),np.uint8),borderType=cv2.BORDER_CONSTANT)-1
    ys,xs=np.nonzero(sk); order=np.argsort((cnt[ys,xs]!=1),kind='stable')
    for i in order:
        y,x=ys[i],xs[i]
        if not S[y,x]: continue
        def walk(y,x):
            p=[]; dy=dx=0
            while True:
                best=None
                for a,b in nb:
                    q,w=y+a,x+b
                    if 0<=q<H and 0<=w<W and S[q,w]:
                        s=a*dy+b*dx-(.3 if a and b else 0)
                        if best is None or s>best[0]: best=(s,q,w,a,b)
                if not best: return p
                _,y,x,a,b=best; dy,dx=.6*dy+a,.6*dx+b; S[y,x]=0; p.append((x,y))
        S[y,x]=0; A=walk(y,x); B=walk(y,x); out.append(B[::-1]+[(x,y)]+A)
    return out
def make(k,a,W,H):
    ink=255-cv2.imread(f'l-{k}.png',0); ink=cv2.resize(ink,(W,H),interpolation=cv2.INTER_AREA)
    c=cv2.resize(cv2.imread(f'd-{k}.png'),(W,H),interpolation=cv2.INTER_CUBIC); c=cv2.bilateralFilter(c,7,38,5); g=cv2.GaussianBlur(c,(0,0),1.1)
    e=np.zeros((H,W),np.uint8)
    for ch in cv2.split(cv2.cvtColor(g,cv2.COLOR_BGR2LAB))[:2]: e|=cv2.Canny(ch,38,95)
    vp=direction([-1,0,0],a); hy=int(H*(vp[1]+.0))
    e[:int(H*(vp[1]-.02))]=0 # the painted sky has no pencil in it
    strong=(cv2.GaussianBlur(ink,(0,0),.6)>38).astype(np.uint8); near=cv2.dilate(strong,np.ones((5,5),np.uint8)); e[near>0]=0
    L=[]
    for src,w0 in ((skeletonize(strong>0),1),(skeletonize(e>0),0)):
        for p in trace(src):
            n=len(p)
            if n<(9 if w0 else 13): continue
            q=np.array(p,np.float32); s=np.stack([np.convolve(np.pad(q[:,j],2,'edge'),np.ones(5)/5,'valid') for j in (0,1)],1); s[0]=q[0]; s[-1]=q[-1]
            r=cv2.approxPolyDP(s.reshape(-1,1,2).astype(np.float32),.75,False).reshape(-1,2)
            dark=ink[q[:,1].astype(int),q[:,0].astype(int)].mean()/255 if w0 else .30
            L.append((n,dark,r,w0))
    V=np.array([vp[0]*W,vp[1]*H]); R=max(np.hypot(*(np.array(c)-V)) for c in ((0,0),(W,0),(0,H),(W,H))); rng=np.random.default_rng(3); S=[]
    for n,dark,r,w0 in L:
        if np.hypot(*(r[0]-V))>np.hypot(*(r[-1]-V)): r=r[::-1]
        d=np.hypot(*(r.mean(0)-V))/R; t0=.10+.72*d**.75+(0 if w0 else .10)+rng.uniform(-.05,.05); ln=min(.24,.03+n/900)
        t0=float(np.clip(t0,0,1-ln)); S.append([round(t0*250),round(ln*250),round(np.clip(.35+dark*.75,0,1)*9)]+[int(v) for v in np.round(r).astype(int).flatten()])
    S.sort(key=lambda s:s[0])
    G=[]
    for z,y in [(-4.1,0),(4.1,0),(-6.5,0),(6.5,0),(-22.5,0),(22.5,0),(-34,13),(34,13),(-34,0),(34,0),(-60,16),(60,16)]:
        pts=[project([x,y,z],a) for x in np.geomspace(1,3000,60)*-1+185]; pts=[p for p in pts if p]; pts.append(vp); pts=pts[::-1]
        pts=[p for p in pts if -.15<p[0]<1.15 and -.1<p[1]<1.15]; r=cv2.approxPolyDP(np.array(pts,np.float32).reshape(-1,1,2)*[[[W,H]]],.6,False).reshape(-1,2) if 0 else np.array(pts)*[W,H]
        keep=[r[0]]; 
        for q in r[1:]:
            if np.hypot(*(q-keep[-1]))>14: keep.append(q)
        G.append([int(v) for v in np.round(keep).astype(int).flatten()])
    hz=[]
    for th in np.linspace(-1.25,1.25,41):
        p=direction([-math.cos(th),0,math.sin(th)],a); 
        if -.4<p[0]<1.4: hz.append(p)
    hz=sorted(hz); H2=[int(v) for v in np.round(np.array(hz)*[W,H]).astype(int).flatten()]
    thin=lambda l,n:(l if len(l)<=2*n else [v for i in range(n) for v in l[2*round(i*(len(l)//2-1)/(n-1)):][:2]])
    print('GUIDES (surface-city-enter-draw.mjs)',k,json.dumps(dict(w=W,h=H,vp=[round(vp[0],4),round(vp[1],4)],horizon=thin(H2,30),guides=[thin(g,26) for g in G]),separators=(',',':')))
    s=json.dumps(dict(lines=S),separators=(',',':')); open(f'{k}.json','w').write(s)
    print(k,'strokes',len(S),'json',len(s)//1024,'gz',len(gzip.compress(s.encode()))//1024,'vp',vp)
    im=np.full((H,W,3),255,np.uint8); im[:]=(223,239,246)
    for s in S: cv2.polylines(im,[np.array(s[3:]).reshape(-1,1,2)],False,tuple(int(255-(255-c)*(.3+s[2]/13)) for c in (70,55,50)),1,cv2.LINE_AA)
    for g in G: cv2.polylines(im,[np.array(g).reshape(-1,1,2)],False,(63,119,217),1,cv2.LINE_AA)
    cv2.polylines(im,[np.array(H2).reshape(-1,1,2)],False,(63,119,217),2,cv2.LINE_AA); cv2.imwrite(f'v-{k}.png',im)
make('tall',.6,900,1500); make('wide',16/9,1920,1080)
