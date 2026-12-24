"""Soft shapes: distances to simple bodies, melted together, then a skin drawn over them (marching cubes)."""
import numpy as np, math
from skimage.measure import marching_cubes
import fast_simplification as fs
F=np.float32
def V(*a): return np.array(a,F)
def ln(p): return np.sqrt((p*p).sum(-1))
def cone(P,a,b,r0,r1=None):
    r1=r0 if r1 is None else r1; a,b=V(*a),V(*b); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return ln(P-a-t[...,None]*d)-(r0+(r1-r0)*t)
def path(P,pts,rs):
    o=None
    for i in range(len(pts)-1): q=cone(P,pts[i],pts[i+1],rs[i],rs[i+1]); o=q if o is None else np.minimum(o,q)
    return o
def rot(rx=0,ry=0,rz=0):
    c,s=math.cos(rx),math.sin(rx); X=np.array([[1,0,0],[0,c,-s],[0,s,c]]); c,s=math.cos(ry),math.sin(ry); Y=np.array([[c,0,s],[0,1,0],[-s,0,c]]); c,s=math.cos(rz),math.sin(rz); Z=np.array([[c,-s,0],[s,c,0],[0,0,1]]); return (Y@X@Z).astype(F)
def ell(P,c,r,R=None): q=P-V(*c); q=q@R if R is not None else q; r=V(*r); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def box(P,c,h,r=.0,R=None): q=P-V(*c); q=q@R if R is not None else q; q=np.abs(q)-(V(*h)-r); return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def torus(P,c,R0,r,R=None,s=(1,1,1)): q=P-V(*c); q=q@R if R is not None else q; q=q/V(*s); return np.hypot(np.hypot(q[...,0],q[...,2])-R0,q[...,1])-r
def U(*a,k=0.):
    o=a[0]
    for b in a[1:]:
        if k: h=np.clip(.5+.5*(b-o)/k,0,1); o=b*(1-h)+o*h-k*h*(1-h)
        else: o=np.minimum(o,b)
    return o
def cut(a,b,k=0.): return -U(-a,b,k=k)
def both(a,b): return np.maximum(a,b)
def mir(P): return np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
def skin(f,lo,hi,s,tris=None,keep=1.):
    lo,hi=V(*lo),V(*hi); n=np.ceil((hi-lo)/s).astype(int)+1; g=[lo[i]+np.arange(n[i])*F(s) for i in range(3)]; D=np.empty(n,F); st=max(1,int(1.5e6//(n[1]*n[2])))
    for i in range(0,n[0],st): P=np.stack(np.meshgrid(g[0][i:i+st],g[1],g[2],indexing='ij'),-1).astype(F); D[i:i+st]=f(P)
    v,t,_,_=marching_cubes(D,0,spacing=(s,)*3); v=v.astype(F)+lo; t=t[:,::-1].astype(np.int64)
    if tris and len(t)>tris: v,t=fs.simplify(v.astype(F),t.astype(np.uint32),target_count=tris,agg=4); t=t.astype(np.int64)
    e=.0015; 
    def grad(p): return np.stack([f((p+d)[None,None])[0,0]-f((p-d)[None,None])[0,0] for d in np.eye(3,dtype=F)*F(e)],-1)
    N=np.concatenate([grad(v[i:i+200000]) for i in range(0,len(v),200000)]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (c*N[t[:,0]]).sum()<0: t=t[:,::-1]
    return v,N.astype(F),t
def tubes(curves,n=6):
    """many strands at once: each = (points, radii)"""
    vs,ns,ts=[],[],[]; o=0
    for p,r in curves:
        p=np.asarray(p,float); m=len(p); d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; a=np.cross(d,[.31,.2,.93]); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; b=np.cross(d,a); an=np.arange(n)*2*np.pi/n; N=np.cos(an)[None,:,None]*a[:,None]+np.sin(an)[None,:,None]*b[:,None]; q=p[:,None]+N*np.asarray(r)[:,None,None]; vs.append(q.reshape(-1,3)); ns.append(N.reshape(-1,3))
        for i in range(m-1):
            for j in range(n): k=(j+1)%n; A,B,C,D=o+i*n+j,o+i*n+k,o+(i+1)*n+k,o+(i+1)*n+j; ts+=[(A,B,C),(A,C,D)]
        o+=m*n
    return np.concatenate(vs).astype(F),np.concatenate(ns).astype(F),np.array(ts)
def bez(p,n):
    p=np.asarray(p,float); t=np.linspace(0,1,n)[:,None]
    while len(p)>1 and p.ndim==2: p=p[:,None]*np.ones((1,n,1))
    while len(p)>1: p=p[:-1]*(1-t)+p[1:]*t
    return p[0]
