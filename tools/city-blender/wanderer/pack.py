"""Puts a figure into one small file: corners, colour + kind, shade of the folds, two or three bones per corner."""
import sys,importlib,json,gzip,os,numpy as np
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../play/surface/city3d/')
def go(mod):
    M=importlib.import_module(mod); L=M.build(); o=0; V,N,C,K,T,W=[],[],[],[],[],[]; SK={'fur','flowers','hearts','bells','hair','laces','metal','eyes','gem','guards','guardgold','saddlegold','armourgold','headgold','bits','straps','sole','forelock','bridle','leather','shirt','mask','runner'}; TS=0; L=sorted(L,key=lambda q:q[0] in SK) # what throws the shadow comes first
    for nm,k,c,v,n,t,w in L:
        c=np.asarray(c,float); V.append(v); N.append(n); C.append(np.broadcast_to(c,(len(v),3)) if c.ndim==1 else c); K.append(np.full(len(v),k)); T.append(t+o); TS+=0 if nm in SK else len(t); W.append(w); o+=len(v); print(f'{nm:10s}{len(v):6d}{len(t):7d}')
    V,N,C,K,T,W=[np.concatenate(x) for x in(V,N,C,K,T,W)]; W=W/np.maximum(W.sum(1,keepdims=True),1e-6); assert not np.isnan(V).any() and not np.isnan(N).any()
    S=rs.EmbreeScene(); TriangleMesh(S,V[T].astype(np.float32)); rng=np.random.default_rng(1); ao=np.zeros(len(V)); m=48
    for _ in range(m): d=rng.normal(size=V.shape); d/=np.linalg.norm(d,axis=1,keepdims=True); d+=N; d/=np.linalg.norm(d,axis=1,keepdims=True); h=S.run((V+N*.004).astype(np.float32),d.astype(np.float32),query='DISTANCE'); ao+=np.clip(h/.45,0,1)
    ao/=m; idx=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,idx,1); w4/=w4.sum(1,keepdims=True); w8=np.round(w4*255).astype(int); w8[:,0]+=255-w8.sum(1)
    lo,hi=V.min(0),V.max(0); parts=[np.round((V-lo)/(hi-lo)*65535).astype(np.uint16),np.concatenate([np.round(N*127),np.zeros((len(N),1))],1).astype(np.int8),np.concatenate([np.round(np.clip(C,0,1)*255),(K*16)[:,None]],1).astype(np.uint8),np.round(ao*255).astype(np.uint8),idx.astype(np.uint8),w8.astype(np.uint8),T.astype(np.uint32)]
    b=b''; off=[]
    for a in parts: b+=b'\0'*(-len(b)%4); off.append(len(b)); b+=a.tobytes()
    J=json.dumps(dict(v=len(V),t=len(T),ts=TS,lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),off=off,bones=[[n,p,[round(float(x),4) for x in q]] for n,p,q in M.BONES]),separators=(',',':')).encode(); J+=b' '*(-(len(J)+4)%4); g=gzip.compress(np.uint32(len(J)).tobytes()+J+b,9,mtime=0); open(D+M.__name__+'.bin.gz','wb').write(g); print(mod,len(V),len(T),len(g)); np.savez('/tmp/'+mod+'.npz',V=V,N=N,C=C,T=T,ao=ao)
for m in sys.argv[1:]: go(m)
