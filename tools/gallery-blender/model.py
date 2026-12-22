# geometry as grids of points in the site's own coordinates (x toward the avenue, y up, z across)
import numpy as np, math
TAU=math.tau; A=np.array; G=[]   # list of patches
def patch(P,mat,uv,ref,dens=1.,smooth=True):
    P=np.asarray(P,float); m,n=P.shape[:2]; du=np.gradient(P,axis=0); dv=np.gradient(P,axis=1); N=np.cross(du,dv); c=P.reshape(-1,3).mean(0)
    want=(P-A(ref[1])) if ref[0]=='from' else np.broadcast_to(A(ref[1],float),P.shape)
    if ref[0]=='to': want=A(ref[1])-P
    if (N*want).sum()<0: P=P[:,::-1]; N=-N[:,::-1]; uv=np.asarray(uv,float)[:,::-1]
    N=N/np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
    lu=np.linalg.norm(np.diff(P,axis=0),axis=2).max(1).sum(); lv=np.linalg.norm(np.diff(P,axis=1),axis=2).max(0).sum()
    G.append(dict(P=P,N=N,uv=np.asarray(uv,float),mat=mat,L=(lu,lv),dens=dens))
def acc(p): return np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
def guv(a,b,su=1.,sv=1.): return np.stack(np.meshgrid(A(a)*su,A(b)*sv,indexing='ij'),-1)
def prof(w,h,seg=40,legs=6,sp=.36):
    s0=h*sp; p=[(w,s0*i/legs) for i in range(legs)] if s0>0 else []
    p+=[(w*(1-(i/seg)**2),s0+(h-s0)*i/seg) for i in range(seg+1)]; return A(p+[(-x,y) for x,y in p[:-1][::-1]])
def nrm(p): d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); return np.stack([d[:,1],-d[:,0]],1)
def lathe(c,rz,mat,n=16,uvs=.5,dens=2.,ref=None):
    rz=A(rz,float); a=np.linspace(0,TAU,n+1); P=np.stack([np.stack([c[0]+r*np.cos(a),np.full(n+1,c[1]+y),c[2]+r*np.sin(a)],-1) for r,y in rz])
    patch(P,mat,guv(acc(rz),a*max(rz[:,0].mean(),.05),uvs,uvs),('axis',c) if False else ('from',(c[0],c[1]+rz[:,1].mean(),c[2])),dens)
def box(x0,x1,y0,y1,z0,z1,mat,dens=1.,uvs=.4,bottom=False):
    c=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); q=lambda a,b,f:patch([[f(i,j) for j in b] for i in a],mat,guv(a,b,uvs,uvs),('from',c),dens)
    q((x0,x1),(z0,z1),lambda i,j:(i,y1,j))
    for x in(x0,x1): q((z0,z1),(y0,y1),lambda i,j,x=x:(x,j,i))
    for z in(z0,z1): q((x0,x1),(y0,y1),lambda i,j,z=z:(i,j,z))
FRONT=-112.; N=11; RATIO=.925
def ring(pl,dr,a0,a1,w,h,t,big=False,seg=40,sp=.36,mats=('band','vault','roof'),back=True,lite=False):
    O=prof(w,h,seg,sp=sp); I=prof(w-t,h-t*1.35 if sp else h-t,seg,sp=sp); m=len(O); mix=lambda k:O+(I-O)*k; L=acc(O); fw=dr(1,0,0)
    sweep=lambda ks,ds:A([[pl(a0+d,*mix(k)[i]) for k,d in zip(ks,ds)] for i in range(m)])
    mid=pl((a0+a1)/2,0,h*.45)
    if lite: patch(sweep((0,.5,1),(0,.12,0)),'stone',guv(L,(0,t/2,t),.4,.4),('dir',fw),1.5)
    else:
        e=.26; ks=[e*i/6 for i in range(7)]; patch(sweep(ks,[.05+.22*t**.5*math.sin(math.pi*min(1,i/6*1.0))**.7*(1-.35*math.cos(3*math.pi*i/6)) if i<6 else -.05 for i in range(7)]),'stone',guv(L,[k*t for k in ks],.4,.4),('dir',fw),1.5)
        bw=t*.58; rep=max(1,round(L[-1]/bw)); patch(sweep((.26,.84),(-.05,-.05)),'band',guv(L*rep/L[-1],(0,1)),('dir',fw),1.5)
        ks=[.84+.16*i/5 for i in range(6)]; patch(sweep(ks,[-.05+t*.10*math.sin(math.pi*i/5)+(.05 if i==5 else 0) for i in range(6)]),'gold',guv(L,ks),('dir',fw),1.)
    D=np.linspace(a0,a1,5 if big else 3); LI=acc(I); vs=.42
    patch([[pl(a,*I[i]) for a in D] for i in range(m)],mats[1],guv(LI*round(LI[-1]*vs)/LI[-1],-D,1,vs),('to',mid),1.2)
    g=a0+(a1-a0)*.09
    patch([[pl(a,*(O[i]+nrm(O)[i]*q)) for a,q in((a0+.02,0),(a0+.02,.12),(g,.12),(g,0))] for i in range(m)],'gold' if not lite else 'stone',guv(L,(0,1,2,3)),('from',mid),1.)
    patch([[pl(a,*O[i]) for a in(g,a1)] for i in range(m)],mats[2],guv(L*round(L[-1]*.45)/L[-1],(0,a0-a1),1,.45)[...,::-1],('from',mid),1.)
    if back: patch(A([[pl(a1,*O[i]),pl(a1,*I[i])] for i in range(m)]),'stone',guv(L,(0,t),.4,.4),('dir',tuple(-q for q in fw)),.7)
    return O,I
nave=[]
def telescope(cz,front,w,h,n,step,first,main):
    pl=lambda a,l,u:(a,u,cz+l); dr=lambda a,l,u:(a,u,l); x=front
    for i in range(n):
        t=w*first if i==0 else w*.066; O,I=ring(pl,dr,x,x-step-.02,w,h,t,big=main,seg=48 if main and i==0 else (34 if main else 24)); iw,ih=w-t,h-t*1.35
        if main: nave.append((x,iw,ih,step))
        if i==0:
            # twisted rope moulding along the inner edge
            p=prof(iw-.12,ih-.16,90 if main else 60,legs=26 if main else 14); L=acc(p); q=np.linspace(0,L[-1],560 if main else 300); C=np.stack([np.interp(q,L,p[:,0]),np.interp(q,L,p[:,1])],1); nn=nrm(C); r=.30 if main else .17; k=11; th=np.linspace(0,TAU,k)
            tw=q*TAU/(3.2 if main else 1.9); P=[[pl(x+.16+math.sin(a)*r*(1+.2*math.cos(3*(a-f))),*(c+nn_*math.cos(a)*r*(1+.2*math.cos(3*(a-f))))) for a in th] for c,nn_,f in zip(C,nn,tw)]
            patch(P,'rope',np.stack([(th[None]-tw[:,None])/TAU,np.zeros((len(q),k))],-1),('from',(x+.16,h*.4,cz)),1.)
            G[-1]['N']*=1
            # lobed screen hanging inside the arch
            nl=23 if main else 15; amp=.95 if main else .55; p=prof(iw,ih,120 if main else 70,legs=12); L=acc(p); q=np.linspace(0,L[-1],nl*11+1); C=np.stack([np.interp(q,L,p[:,0]),np.interp(q,L,p[:,1])],1); nn=nrm(C); f=(q/L[-1]*nl)%1; f[-1]=1; d=.16+amp*(1-np.sqrt(np.maximum(0,1-(2*f-1)**2)))*.8; d*=np.clip((C[:,1]-ih*.16)/(ih*.2),0,1); E=C-nn*d[:,None]; xs=x-1.1
            patch([[pl(xs,*C[i]),pl(xs,*E[i])] for i in range(len(q))],'band',guv(q*round(L[-1]/1.2)/L[-1],(0,.8)),('dir',(1,0,0)),1.5)
            patch([[pl(xs,*E[i]),pl(xs+.05,*(E[i]-nn[i]*.07)),pl(xs-.28,*(E[i]-nn[i]*.07)),pl(xs-.28,*E[i])] for i in range(len(q))],'gold',guv(q,(0,1,2,3)),('to',(xs,ih*.4,cz)),1.)
        x-=step; w,h=iw*.988,ih*.988; step*=RATIO
    # window: glass in a gold frame
    p=prof(w,h,30); half=(len(p)+1)//2; r=p[:half]; ys=r[:,1]; P=[[(x+.05,y,cz+a*xw) for a in np.linspace(-1,1,5)] for xw,y in r]; patch(P,'glass',np.stack([A([[.5+a*xw/(2*w) for a in np.linspace(-1,1,5)] for xw,y in r]),A([[y/h]*5 for xw,y in r])],-1),('dir',(1,0,0)),.3)
    return x,w,h
END,WW,WH=telescope(0,FRONT,15.5,28.,N,4.5,.15,True)
print('END',END,WW,WH)
for s in(-1,1): telescope(s*21.4,FRONT-3.5,7.6,14.2,8,3.,.13,False)
# courtyard arms: columns with arches on a gentle arc
for s in(-1,1):
    M=7; at=lambda k:(-111.5+20*math.cos(1.62-1.27*k/M),s*(14.5+20*math.sin(1.62-1.27*k/M)))
    for i in range(M+1):
        x,z=at(i); box(x-.62,x+.62,.05,.6,z-.62,z+.62,'stone',1.5)
        lathe((x,.6,z),[(.52,0),(.56,.1),(.5,.2),(.38,.28),(.42,.36),(.34,.44)],'gold',16); lathe((x,1.04,z),[(.33,0),(.35,1.2),(.33,2.6),(.29,3.7)],'stone',16)
        lathe((x,4.74,z),[(.29,0),(.36,.08),(.30,.16),(.34,.35),(.5,.62),(.66,.74),(.66,.86)],'gold',16); box(x-.62,x+.62,5.6,5.85,z-.62,z+.62,'stone',1.5)
    for i in range(M):
        p,q=at(i),at(i+1); c=((p[0]+q[0])/2,(p[1]+q[1])/2); t=A((q[0]-p[0],q[1]-p[1])); ln=np.linalg.norm(t); t=t/ln; n=A((-t[1],t[0])); n=n if n@A((-104-c[0],-c[1]))>0 else -n
        ring(lambda a,l,u,c=c,n=n,t=t:(c[0]+n[0]*a+t[0]*l,5.85+u,c[1]+n[1]*a+t[1]*l),lambda a,l,u,n=n,t=t:(n[0]*a+t[0]*l,u,n[1]*a+t[1]*l),.42,-.42,ln/2+.06,3.1,.42,seg=14,sp=0,mats=('band','vault','roof'),lite=True)
        # hedge behind the arcade
        o=A((c[0],c[1]))-n*2.6; hx=[(o[0]+t[0]*l+n[0]*a,y,o[1]+t[1]*l+n[1]*a) for l in(-ln*.56,ln*.56) for a,y in((-.7,.05),(-.62,.95),(0,1.12),(.62,.95),(.7,.05))]; patch(A(hx).reshape(2,5,3),'leaf',guv((0,ln),(0,.9,1.6,2.2,3.1),.5,.5),('from',(o[0],0,o[1])),1.2)
# base, finials, plinths of the great arch, benches
for i in range(3): box(END-1.2+i*.3,FRONT+2.1-i*.7,.05,.22+i*.2,-17+i*.4,17-i*.4,'stone',1.)
for x,y,z,k in((FRONT-.5,27.95,0,1.),(FRONT-4,14.15,-21.4,.6),(FRONT-4,14.15,21.4,.6)): lathe((x,y,z),[(a*k,b*k) for a,b in((.5,0),(.34,.3),(.2,.45),(.62,.95),(.7,1.25),(.5,1.6),(.16,1.85),(.36,2.2),(.4,2.4),(.12,2.75),(.06,3.6),(0.01,5.2))],'gold',14)
for s in(-1,1): box(FRONT-.4,FRONT+.75,.62,2.0,s*12.9-(1.5 if s<0 else 0)*1-.0-(1.0 if s<0 else 0),s*12.9+(2.5 if s>0 else 0),'stone',2.); box(FRONT-.45,FRONT+.82,2.0,2.14,min(s*12.85,s*15.45),max(s*12.85,s*15.45),'gold',2.)
for s in(-1,1):
    for x in(-108,-99): box(x-1.5,x+1.5,.42,.62,s*7.6-.45,s*7.6+.45,'stone',3.); box(x-1.2,x-.9,.05,.42,s*7.6-.35,s*7.6+.35,'stone',2.); box(x+.9,x+1.2,.05,.42,s*7.6-.35,s*7.6+.35,'stone',2.)
# hanging lamps down the nave
LAMPS=[]
for j,i in enumerate((1,2,4,6,8)):
    x,w,h,st=nave[i]; k=w/nave[0][1]
    for s in(-1,1):
        z=s*w*.40; y=h*.47; LAMPS.append((x-st/2,y,z,k)); lathe((x-st/2,y,z),[(a*k,b*k) for a,b in((.05,-.75),(.2,-.6),(.62,-.3),(.72,0),(.6,.32))],'lamp',12); lathe((x-st/2,y,z),[(a*k,b*k) for a,b in((.6,.32),(.68,.4),(.42,.62),(.2,.72),(.34,1.0),(.05,1.12))],'gold',12)
        top=(h-h*.36)*0; yy=np.interp(z*s,[0,w],[h,h*.36]); u=math.sqrt(max(0,1-abs(z)/w)); yt=h*.36+(h-h*.36)*u; lathe((x-st/2,y+1.1*k,z),[(.025,0),(.025,yt-y-1.1*k)],'gold',5,dens=.3)
# cypresses with an uneven, leafy surface
rg=np.random.default_rng(3)
def cypress(x,z,k):
    m,n=20,15; v=np.linspace(0,1,m); a=np.linspace(0,TAU,n); R=np.sin(np.pi*np.maximum(v,1e-4)**.62)*1.12+.03; J=1+.13*np.sin(a[None]*5+v[:,None]*31+x)+.11*rg.normal(size=(m,n)); J[:,-1]=J[:,0]; J[-1]=1
    P=np.stack([x+R[:,None]*np.cos(a)*J*k,np.repeat((v*9.6*k)[:,None],n,1)+rg.normal(size=(m,n))*.05,z+R[:,None]*np.sin(a)*J*k],-1); P[0,:,1]=0; P[:,-1]=P[:,0]; patch(P,'leaf',guv(v*9*k,a*k,.45,.45),('from',(x,4.5*k,z)),1.)
for s in(-1,1):
    for i in range(8): cypress(FRONT-2-i*5.2,s*(33.6+.3*(i%2)),1+(i%3)*.12)
    for i in range(4): cypress(-93.6-i*.9,s*(30.8+i*2.6),.66)
# ground pieces with their own pictures
def plane(x0,x1,z0,z1,y,mat,k,d): X=np.linspace(x0,x1,k); Z=np.linspace(z0,z1,k); patch([[(x,y,z) for z in Z] for x in X],mat,guv((X-x0)/(x1-x0),1-(Z-z0)/(z1-z0)),('dir',(0,1,0)),d)
plane(-158,-90,-41,41,.05,'court',2,1.7); plane(END,FRONT+1.4,-13.5,13.5,.645,'floor',2,2.4)
# pool rim
rim=[(-6.6,-4.8),(5.2,-4.8),(7.2,-3.9),(8.1,-2),(8.6,0),(8.1,2),(7.2,3.9),(5.2,4.8),(-6.6,4.8),(-6.6,-4.8)]; inn=[(-6,-4.2),(5,-4.2),(6.7,-3.3),(7.5,-1.6),(8,0),(7.5,1.6),(6.7,3.3),(5,4.2),(-6,4.2),(-6,-4.2)]
patch([[(-102.5+a[0],.05,a[1]),(-102.5+a[0],.34,a[1]),(-102.5+b[0],.34,b[1]),(-102.5+b[0],.12,b[1])] for a,b in zip(rim,inn)],'stone',guv(acc(A(rim)),(0,.3,.9,1.1),.4,.4),('dir',(0,1,0)),2.5)
# pack every grid as a rectangle of one light map
SIZE=2048; PAD=3
def pack(d):
    R=sorted([(max(3,math.ceil(min(g['L'])*g['dens']*d))+PAD*2,max(3,math.ceil(max(g['L'])*g['dens']*d))+PAD*2,i) for i,g in enumerate(G)],reverse=True); x=y=sh=0; pos={}
    for h,w,i in R:
        if w>SIZE: return None
        if x+w>SIZE: x=0; y+=sh; sh=0
        sh=max(sh,h); 
        if y+h>SIZE: return None
        pos[i]=(x,y,w,h); x+=w
    return pos
lo,hi=1.,40.
for _ in range(24):
    mid=(lo+hi)/2; lo,hi=(mid,hi) if pack(mid) else (lo,mid)
pos=pack(lo); print('texels per metre',round(lo,2),'patches',len(G))
for i,g in enumerate(G):
    x,y,w,h=pos[i]; P=g['P']; m,n=P.shape[:2]; su=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).max(1))]; sv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2).max(0))]; su/=max(su[-1],1e-9); sv/=max(sv[-1],1e-9); U,V=np.meshgrid(su,sv,indexing='ij')
    a,b=(U,V) if g['L'][0]>=g['L'][1] else (V,U); g['lm']=np.stack([(x+PAD+.5+a*(w-2*PAD-1))/SIZE,(y+PAD+.5+b*(h-2*PAD-1))/SIZE],-1)
pos_=[];nor=[];uv=[];lm=[];tri={};base=0
for g in G:
    m,n=g['P'].shape[:2]; k=np.arange(m*n).reshape(m,n)+base; a,b,c,d=k[:-1,:-1].ravel(),k[1:,:-1].ravel(),k[1:,1:].ravel(),k[:-1,1:].ravel(); tri.setdefault(g['mat'],[]).append(np.r_[np.stack([a,b,c],1),np.stack([a,c,d],1)]); base+=m*n
    for l,q in((pos_,'P'),(nor,'N'),(uv,'uv'),(lm,'lm')): l.append(g[q].reshape(-1,g[q].shape[-1]))
V=np.concatenate(pos_);NN=np.concatenate(nor);UV=np.concatenate(uv);LM=np.concatenate(lm);TR={k:np.concatenate(v) for k,v in tri.items()}
def clean(t): return t[np.linalg.norm(np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]),axis=1)>1e-7]
TR={k:clean(t) for k,t in TR.items()}
print('verts',len(V),'tris',sum(map(len,TR.values())),{k:len(v) for k,v in TR.items()})
np.savez('model.npz',V=V,N=NN,UV=UV,LM=LM,lamps=A(LAMPS),mats=list(TR),win=A([END,WW,WH]),**{'t_'+k:v for k,v in TR.items()})
