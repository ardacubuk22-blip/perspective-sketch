# The great skull at the end: a solid described by formulas, turned into a mesh. Its open mouth is a door.
import numpy as np, json, gzip
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
def sm(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def el(p,c,r): q=(p-np.array(c))/np.array(r); k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/np.array(r),axis=-1)+1e-9; return k0*(k0-1)/k1
def cap(p,a,b,r0,r1=None): a,b=np.array(a,float),np.array(b,float); r1=r0 if r1 is None else r1; d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def rb(p,c,h,r): q=np.abs(p-np.array(c))-np.array(h)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def sdf(p):
    p=p.copy(); p[...,0]=np.abs(p[...,0]); x,y,z=p[...,0],p[...,1],p[...,2]
    d=el(p,(0,12.4,7.2),(6.9,6.3,8.4)); d=sm(d,el(p,(0,12.6,2.2),(5.4,4.6,4.4)),1.6)          # brain case, forehead
    d=sm(d,cap(p,(0.6,10.9,-1.6),(4.6,10.5,.2),1.0,.9),.9)                                        # brow
    d=sm(d,el(p,(0,7.6,1.6),(4.1,3.6,3.2)),1.2); d=sm(d,el(p,(0,5.2,.9),(3.3,1.9,3.0)),.9)       # face, upper jaw
    d=sm(d,cap(p,(3.4,7.0,-.6),(6.0,7.6,2.6),.95,.8),.8); d=sm(d,cap(p,(6.0,7.6,2.6),(6.3,8.6,6.6),.75,.7),.5)   # cheek bones
    j=cap(p,(5.7,8.0,6.4),(5.0,2.2,5.2),1.0,1.05); j=sm(j,cap(p,(5.0,2.2,5.2),(3.5,.55,-.6),1.05,1.0),.8); d=sm(d,j,.5)   # the lower jaw comes down at both sides and lies on the ground
    s=lambda d,c,k:-sm(-d,c,k)
    d=s(d,el(p,(2.55,8.85,-1.7),(1.75,1.62,3.1)),.5)                                               # eyes
    n=np.maximum(np.abs(x)-np.clip((8.1-y)*.55,0,1.05),0); d=s(d,np.maximum(np.sqrt(n**2+np.maximum(np.maximum(5.75-y,y-8.1),0)**2)-.18,np.abs(z+1.2)-1.9),.3); d=sm(d,cap(p,(0,8.2,-1.9),(0,5.9,-1.1),.13,.10),.15) # nose
    d=s(d,el(p,(7.4,11.2,1.2),(1.9,2.6,3.0)),1.2)                                                   # temples
    d=np.maximum(d,-rb(p,(0,1.0,4),(2.35,2.9,9),1.2))                                               # the way through the mouth
    for i in range(6): a=(i+.5)*.235; c=(3.05*np.sin(a),3.75,1.55-3.25*np.cos(a)); q=p-np.array(c); ca,sa=np.cos(a),np.sin(a); q=np.stack([q[...,0]*ca+q[...,2]*sa,q[...,1],-q[...,0]*sa+q[...,2]*ca],-1); d=sm(d,rb(q,(0,0,0),(.33,.72-.03*i,.26),.16),.07)
    for i in range(3): d=sm(d,rb(p,(3.0+.27*i,1.75,-.75+.72*i),(.26,.55,.30),.15),.07)
    return d
def noise(P,f,seed):
    r=np.random.default_rng(seed); v=0
    for k in range(5): w=r.normal(size=3); w*=f/np.linalg.norm(w); v=v+np.sin(P@w+r.uniform(0,6.28))
    return v/5
def mesh(h):
    ax=[np.arange(-8.2,8.2+h,h),np.arange(-.4,20,h),np.arange(-5,17,h)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=sdf(P); D+= .055*noise(P,1.7,1)+.035*noise(P,4.1,2)
    # sutures: thin wandering cracks over the brain case
    cr=np.abs(P[...,0]+.55*np.sin(P[...,2]*2.3)+.25*np.sin(P[...,2]*6.1)); cr=np.where(P[...,1]>14,cr,9); D+=.16*np.exp(-(cr/.16)**2); c2=np.abs(P[...,2]-6.2-.5*np.sin(P[...,0]*2.4)-.2*np.sin(P[...,0]*7)); c2=np.where(P[...,1]>11,c2,9); D+=.14*np.exp(-(c2/.16)**2)
    V,F,_,_=marching_cubes(D,0,spacing=(h,)*3); V+=[a[0] for a in ax]; e=.05; g=np.stack([sdf(V+e*u)-sdf(V-e*u) for u in np.eye(3)],-1); N=g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
    ao=np.ones(len(V))
    for t,w in((.35,.9),(.9,.55),(2.,.30),(4.,.16)): ao-=w*np.clip(t-sdf(V+N*t),0,None)/t*.62
    ao=np.clip(ao,.06,1)**1.25; n1=noise(V,1.1,7)*.5+.5; bone=np.array([.93,.86,.69])*(1-n1[:,None]*.20)+np.array([.62,.50,.33])*n1[:,None]*.16; dirt=np.clip(1-V[:,1]/5,0,1)*.35; bone*=(1-dirt)[:,None]
    L=lambda d:np.clip(N@(np.array(d)/np.linalg.norm(d)),0,1)[:,None]; lum=np.array([.23,.21,.44])*(.55+.45*N[:,1:2])*ao[:,None]+np.array([1.05,.66,.34])*L((0,.35,-1))*ao[:,None]*.95+np.array([.10,.55,.60])*L((-1,.45,.1))*ao[:,None]+np.array([.75,.16,.46])*L((1,.45,.1))*ao[:,None]
    glow=np.exp(-((np.linalg.norm(np.abs(V)*[1,1,0]-np.array([2.55,8.85,0]),axis=1)/1.5)**2))*(V[:,2]>-1.4)*(V[:,2]<3); lum+=glow[:,None]*np.array([.15,.75,.42])*1.1
    C=np.clip(bone*lum,0,1); C=np.where(C<=.0031308,C*12.92,1.055*C**(1/2.4)-.055); return V,F[:,::-1],C
out={}; raw=b''
for name,h in(('big',.21),('small',.42)):
    V,F,C=mesh(h); a=V[F]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); g=a.mean(1); s=np.sign((sdf(g+n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)*.1)-sdf(g)).mean()); F=F if s>0 else F[:,::-1]
    print(name,len(V),len(F),V.min(0).round(1),V.max(0).round(1)); out[name]=[len(V),len(F)]; raw+=F.astype('<u4').tobytes()+np.round(V/24*32767).astype('<i2').tobytes()+b'\0'*(len(V)*6%4)+np.c_[(C*255+.5).astype('u1'),np.full(len(V),255,'u1')].tobytes()
h=json.dumps(out).encode(); h+=b' '*((4-(len(h)+4)%4)%4); open('dream/skull.bin.gz','wb').write(gzip.compress(np.uint32(len(h)).tobytes()+h+raw,9))
import os; print(os.path.getsize('dream/skull.bin.gz')//1024,'KB'); np.savez('dream/skull.npz',V=V,F=F,C=C)
