import numpy as np, json, gzip, os
from PIL import Image
DST='/home/claude/perspective-sketch/play/surface/gallery/'; os.makedirs(DST,exist_ok=True)
D=np.load('model.npz',allow_pickle=True); mats=[str(m) for m in D['mats']]; V,N,UV,LM=D['V'],D['N'],D['UV'],D['LM']
head={'verts':len(V),'pos':170/32767,'uv':1/512,'groups':[]}; idx=[]; n=0
UV=UV.copy()
for m in mats:
    t=D['t_'+m]; head['groups'].append([m,n,int(t.size)]); idx.append(t.ravel()); n+=t.size
h=json.dumps(head).encode(); h+=b' '*((4-(len(h)+4)%4)%4)
raw=np.uint32(len(h)).tobytes()+h+np.concatenate(idx).astype('<u4').tobytes()+np.round(V/170*32767).astype('<i2').tobytes()
raw+=np.clip(np.round(UV*512),-32767,32767).astype('<i2').tobytes()+np.round(LM*65535).astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()
print('uv range',UV.min(),UV.max(),'raw',len(raw)); open(DST+'model.bin.gz','wb').write(gzip.compress(raw,9))
def light(mode,ex,floor,sat,gam):
    a=np.maximum(np.load(f'lm-{mode}.npy').astype(np.float32),0)*ex+np.array(floor); l=(a*[.3,.55,.15]).sum(2,keepdims=True); a=l+(a-l)*sat
    k=np.power(np.maximum(l,1e-5),gam); k=np.where(k>.6,.6+.62*(1-np.exp(-(k-.6)/.62)),k); a=np.maximum(a,0)*k/np.maximum(l,1e-5); print(mode,'mean',a.mean((0,1)),'p50/p95',np.percentile(a,[50,95]))
    a=np.clip(a/2,0,1); s=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055); im=Image.fromarray((s[::-1]*255+.5).astype('uint8')); im.save(DST+f'light-{mode}.webp',quality=88,method=6); im.resize((1024,1024),Image.BOX).save(DST+f'light-{mode}-s.webp',quality=88,method=6)
import sys
light('day',float(sys.argv[1]),(.02,.025,.04),.62,.66)
if os.path.exists('lm-night.npy'): light('night',float(sys.argv[2]),(.02,.03,.07),.9,.8)
for f in os.listdir('out'): os.system(f'cp out/{f} {DST}')
print({f:os.path.getsize(DST+f)//1024 for f in sorted(os.listdir(DST))})
