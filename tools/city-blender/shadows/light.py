"""Sun and sky light for the City of Long Shadows, by ray tracing (embree). Writes shadows.bin.gz and the two ground pictures."""
import numpy as np, json, gzip, sys, os, cv2
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
import model as M
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../play/surface/city3d/'); rng=np.random.default_rng(3); SUN=M.SUN; Q=1 if len(sys.argv)<2 else float(sys.argv[1])
def scene(gs): s=rs.EmbreeScene(); TriangleMesh(s,np.concatenate([M.OUT[g][0] for g in gs]).astype(np.float32)); return s
ISL=[g for g in M.OUT if g.startswith('isle')]
S_all=scene(['main','cloth','pencil']+ISL); S_gnd=scene(['main','cloth','treeshade']+ISL)
def hit(s,o,d): 
    r=np.empty(len(o),bool)
    for i in range(0,len(o),1<<20): r[i:i+(1<<20)]=s.run(o[i:i+(1<<20)].astype(np.float32),d[i:i+(1<<20)].astype(np.float32),query='OCCLUDED')!=-1 if False else s.run(o[i:i+(1<<20)].astype(np.float32),d[i:i+(1<<20)].astype(np.float32))>=0
    return r
def basis(n): a=np.where(np.abs(n[:,1:2])>.9,[1.,0,0],[0,1.,0]); t=M.norm(np.cross(a,n)); return t,np.cross(n,t)
def sundirs(n,k,wide=.022): a=rng.random(n)*6.283; r=np.sqrt(rng.random(n))*wide; t,b=basis(SUN[None]); return M.norm(SUN+t*(np.cos(a)*r)[:,None]+b*(np.sin(a)*r)[:,None])
def sky(d): # what the painted sky gives from each side
    y=np.clip(d[:,1],0,1)[:,None]; s=np.clip(d@SUN,0,1)[:,None]; return (np.array([1.02,.74,.50])*(1-y)**2.2+np.array([.30,.50,.78])*(1-(1-y)**2.2))+np.array([1.,.62,.28])*s**5*.7
def outward():
    """every piece is turned so that its face looks into the open air: rays decide, not the order of the corners"""
    for g,L in M.G.items():
        if g=='treeshade': continue
        S=S_all if g in('main','cloth','pencil') or g in ISL else scene([g]); n=np.array([len(q[0]) for q in L]); own=np.repeat(np.arange(len(L)),n); P=M.OUT[g][0]; fn=M.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])); c=P.mean(1); v=[]
        for s in(1,-1):
            f=np.zeros(len(P))
            for _ in range(10): f+=~hit(S,c+fn*s*.02,hemi(fn*s))
            v.append(np.bincount(own,f,len(L))/n)
        if g=='cloth': continue
        fl=(v[1]>v[0])[own]; print('turned',g,fl.mean().round(2)); P,N=M.OUT[g][0],M.OUT[g][1]; q=[x.copy() for x in M.OUT[g]]
        for i in range(6): q[i][fl]=q[i][fl][:,[0,2,1]]
        fn=np.where(fl[:,None],-fn,fn); w=(q[1]*fn[:,None]).sum(2)<0; q[1]=np.where(w[...,None],-q[1],q[1]); M.OUT[g]=tuple(q)
X0,X1,Z0,Z1=-60,60,-20,140
def ground():
    w=int(2048*Q); h=int(w*(Z1-Z0)/(X1-X0)); x,z=np.meshgrid(X0+(np.arange(w)+.5)*(X1-X0)/w,Z0+(np.arange(h)+.5)*(Z1-Z0)/h); o=np.stack([x.ravel(),np.full(x.size,.03),z.ravel()],1); v=np.zeros(len(o)); n=6
    for k in range(n): v+=~hit(S_gnd,o,sundirs(len(o),k))
    v=(v/n).reshape(h,w).astype(np.float32); v=cv2.GaussianBlur(v,(0,0),.7)
    w2=w//4; h2=h//4; x,z=np.meshgrid(X0+(np.arange(w2)+.5)*(X1-X0)/w2,Z0+(np.arange(h2)+.5)*(Z1-Z0)/h2); o=np.stack([x.ravel(),np.full(x.size,.03),z.ravel()],1); a=np.zeros((len(o),3)); m=56
    for k in range(m): d=hemi(np.tile([0,1.,0],(len(o),1))); q=hit(S_all,o,d); a+=np.where(q[:,None],[.30,.20,.14],sky(d))
    a=(a/m).reshape(h2,w2,3).astype(np.float32); return v,cv2.GaussianBlur(a,(0,0),1.6)
def hemi(n): u=rng.random(len(n)); p=rng.random(len(n))*6.283; r=np.sqrt(u); t,b=basis(n); return t*(r*np.cos(p))[:,None]+b*(r*np.sin(p))[:,None]+n*np.sqrt(1-u)[:,None]
def tess(q,S):
    q=list(q)
    while True:
        P=q[0]; e=np.stack([np.linalg.norm(P[:,(i+1)%3]-P[:,i],axis=1) for i in range(3)],1); i=e.argmax(1); big=e.max(1)>S
        if not big.any(): return q
        keep=[x[~big] for x in q]; out=[]
        for x in q:
            y=x[big]; k=i[big]; r=np.arange(len(y)); a,b,c=y[r,k],y[r,(k+1)%3],y[r,(k+2)%3]; m=(a+b)/2; out.append(np.concatenate([np.stack([a,m,c],1),np.stack([m,b,c],1)]))
        q=[np.concatenate(z) for z in zip(keep,out)]
outward(); print('ground'); gv,ga=ground(); os.makedirs('out',exist_ok=True)
cv2.imwrite(OUT+'shadows-sun.webp',(gv*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,72]); cv2.imwrite(OUT+'shadows-sky.webp',(np.clip(ga/1.6,0,1)[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
def gsun(p): h,w=gv.shape; i=((p[:,2]-Z0)/(Z1-Z0)*h).astype(int); j=((p[:,0]-X0)/(X1-X0)*w).astype(int); ok=(i>=0)&(j>=0)&(i<h)&(j<w); r=np.ones(len(p)); r[ok]=gv[i[ok],j[ok]]; return r
head=[]; blob=b''
for g,q in M.OUT.items():
    if g=='treeshade': continue
    P,N,C,K,UV,W=tess(q,{'main':1.25,'pencil':2.5}.get(g,99)); fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); fn=M.norm(fn); ar=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1); keep=ar>1e-7; P,N,C,K,UV,W,fn=[x[keep] for x in(P,N,C,K,UV,W,fn)]
    n=len(P)*3; p,nn,c,k,uv,w=P.reshape(-1,3),N.reshape(-1,3),C.reshape(-1,3),K.ravel(),UV.reshape(-1,2),W.ravel(); f=np.repeat(fn,3,0); nn=np.where(np.linalg.norm(nn,axis=1,keepdims=True)<.5,f,nn); s=np.sign((f*nn).sum(1)); bad=(s<0).mean(); nn=np.where(s[:,None]<0,-nn,nn)
    if bad>.02: print('  normals turned',g,round(bad,3))
    key=np.concatenate([np.round(p*400),np.round(nn*24),np.round(c*60),k[:,None],np.round(uv*2000),np.round(w[:,None]*200)],1).astype(np.int64); _,fst,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=len(fst)
    ctr=np.repeat(P.mean(1),3,0); o=p+(ctr-p)*.06+nn*.035; vis=np.ones(n); amb=np.zeros((n,3))
    if g not in('whale','far','eye'):
        two=g=='cloth'; o2=o if not two else p+SUN*.25; ns=5; vis=sum((~hit(S_all,o2,sundirs(n,j))).astype(float) for j in range(ns))/ns; m=int(28*Q)+4
        for j in range(m):
            d=hemi(nn); h=hit(S_all,o,d); L=sky(d); dn=d[:,1]<-.02
            if dn.any(): t=o[dn,1]/-d[dn,1]; e=o[dn]+d[dn]*t[:,None]; L[dn]=np.array([.86,.62,.42])*(.25+.62*gsun(e)[:,None])
            amb+=np.where(h[:,None],[.34,.23,.16],L)
        amb/=m
    else:
        d=nn; amb=np.array([.78,.68,.62])*(.62+.38*nn[:,1:2])
    def av(x): 
        s_=np.zeros((V,)+x.shape[1:]); np.add.at(s_,inv,x); return s_/np.bincount(inv,minlength=V).reshape((-1,)+(1,)*(x.ndim-1))
    vis,amb=av(vis),av(amb); p,nn,c,k,uv,w=[x[fst] for x in(p,nn,c,k,uv,w)]; lo,hi=p.min(0),p.max(0); idx=inv.reshape(-1,3).astype(np.uint32)
    # order the corners as they are used, so that the file packs well
    order=np.full(V,-1); _,first=np.unique(idx.ravel(),return_index=True); seq=idx.ravel()[np.sort(first)]; order[seq]=np.arange(V); idx=order[idx].astype(np.uint32); p,nn,c,k,uv,w,vis,amb=[x[seq] for x in(p,nn,c,k,uv,w,vis,amb)]
    has=g in('cloth','eye'); parts=[np.round((p-lo)/(hi-lo+1e-9)*65535).astype(np.uint16),np.concatenate([np.round(nn*127),np.zeros((V,1))],1).astype(np.int8),np.concatenate([np.round(np.clip(c/1.1,0,1)*255),np.round(k*8)[:,None]],1).astype(np.uint8),np.concatenate([np.round(np.clip(amb/1.6,0,1)*255),np.round(vis*255)[:,None]],1).astype(np.uint8)]
    parts.append(np.round(np.concatenate([uv,w[:,None]],1)*65535).astype(np.uint16) if has else np.round(w*255).astype(np.uint8)); off=[]
    for a in parts+[idx]:
        blob+=b'\0'*(-len(blob)%4); off.append(len(blob)); blob+=a.T.copy().tobytes() if False else a.tobytes()
    head.append(dict(n=g,v=V,t=len(idx),lo=lo.round(4).tolist(),hi=hi.round(4).tolist(),off=off,uv=has)); print(g,V,len(idx),'vis',vis.mean().round(2),'amb',amb.mean(0).round(2),flush=True)
J=json.dumps(dict(g=head,blocks=M.BL,spots=M.SPOTS,sun=SUN.round(5).tolist(),isl=[[*c,r] for c,r,_ in M.ISL],rect=[X0,X1,Z0,Z1]),separators=(',',':')).encode(); J+=b' '*(-(len(J)+4)%4); raw=np.uint32(len(J)).tobytes()+J+blob
open(OUT+'shadows.bin.gz','wb').write(gzip.compress(raw,9,mtime=0)); print('bytes',len(raw),os.path.getsize(OUT+'shadows.bin.gz'))
