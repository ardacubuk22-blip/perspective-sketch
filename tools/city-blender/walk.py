# Where people can walk and what stands in the camera's way: one byte per square metre, the height of what stands there (x 0.2 m).
import numpy as np, gzip, sys
N,M,O=220,420,-110 # x -110…110, z -110…310
skip={'iron','awning','bulb','paver','grass','pond'}
H=np.zeros((M,N)); LOW=np.zeros((M,N),bool)
rng=np.random.default_rng(1)
for which in('build','quarter'):
  z=np.load(f'/home/claude/bl/city/{which}.npz',allow_pickle=True); V=z['V'].astype(float)
  for k in z.files:
      if not k.startswith('t_') or k[2:] in skip and not(which=='quarter' and k=='t_pond'): continue
      T=V[z[k]]; a,b,c=T[:,0],T[:,1],T[:,2]
      keep=(np.abs(T[:,:,0]).min(1)<112)&(T[:,:,2].min(1)<312)&(T[:,:,2].max(1)>-112); a,b,c=a[keep],b[keep],c[keep]
      area=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; n=np.maximum(4,np.ceil(area*14)).astype(int); i=np.repeat(np.arange(len(a)),n)
      u,v=rng.random(len(i)),rng.random(len(i)); f=u+v>1; u[f],v[f]=1-u[f],1-v[f]
      P=a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None]
      x,q=np.floor(P[:,0]-O).astype(int),np.floor(P[:,2]-O).astype(int); ok=(x>=0)&(x<N)&(q>=0)&(q<M); P,x,q=P[ok],x[ok],q[ok]
      np.maximum.at(H,(q,x),P[:,1])
      l=(P[:,1]>.45)&(P[:,1]<2.2) if k!='t_pond' else P[:,1]<9; LOW[q[l],x[l]]=True
# the river, open only on the two bridges
xx=np.arange(N)+O+.5; LOW[(124-O):(153-O)]|=(np.abs(np.abs(xx)-84)>3.9)
H[H<.45]=0
# trunks and lamp posts: people walk round them (they never hold the camera back)
import json; J=json.load(open('/home/claude/bl/city/things.json'))
K=json.load(open('/home/claude/bl/city/quarter.json'))
for t in [t for t in J['trees'][:581] if t[2]>.1]+J['lamps'][:64]+K['trees']+K['lamps']:
    x,q=int(np.floor(t[0]-O)),int(np.floor(t[1]-O))
    if 0<=x<N and 0<=q<M: LOW[q,x]=True
# overhangs above head height do not stop a walker: bit 0 of the byte says "stands on the ground"
G=(np.clip(np.round(H/.25),0,127).astype(np.uint8)<<1)|LOW.astype(np.uint8)
gzip.open(sys.argv[1],'wb').write(G.tobytes())
import os; print(G.shape,LOW.mean(),os.path.getsize(sys.argv[1]))
from PIL import Image
Image.fromarray(np.where(LOW,0,255-np.clip(H*8,0,200)).astype(np.uint8)).resize((660,1260),0).save('/home/claude/shots/walk.png')
