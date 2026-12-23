import numpy as np, json, gzip, os, sys, shutil
from PIL import Image
os.chdir('/home/claude/bl'); DST='/home/claude/perspective-sketch/play/surface/city3d/'; os.makedirs(DST,exist_ok=True)
U8=lambda c:np.clip(np.round(c*127.5),0,255).astype('u1')
def pack(p,name,extra={}):
    D=np.load(p,allow_pickle=True); mats=[str(m) for m in D['mats']]; V=D['V']; h={'verts':len(V),'pos':175/32767,'uv':1/256,'groups':[],**extra}; idx=[];n=0
    for m in mats: t=D['t_'+m]; h['groups'].append([m,n,int(t.size)]); idx.append(t.ravel()); n+=t.size
    h=json.dumps(h,separators=(',',':')).encode(); h+=b' '*((4-(len(h)+4)%4)%4); C=np.c_[U8(D['C']),np.full(len(V),255,'u1')]; assert abs(D['UV']).max()<127.98,abs(D['UV']).max()
    raw=np.uint32(len(h)).tobytes()+h+np.concatenate(idx).astype('<u4').tobytes()+np.round(V/175*32767).astype('<i2').tobytes()+np.round(D['UV']*256).astype('<i2').tobytes()+np.round(np.clip(D['LM'],0,1)*65535).astype('<u2').tobytes()+C.tobytes(); open(DST+name+'.bin.gz','wb').write(gzip.compress(raw,9))
pack('city/build.npz','build',json.load(open('city/things.json'))); pack('city/ground.npz','ground')
def light(w,mode,ex,floor,sat,gam):
    f=f'city/lm-{w}-{mode}.npy'
    if not os.path.exists(f): return
    a=np.maximum(np.load(f).astype(np.float32),0)*ex+np.array(floor); l=(a*[.3,.55,.15]).sum(2,keepdims=True); a=l+(a-l)*sat; k=np.power(np.maximum(l,1e-5),gam); k=np.where(k>.6,.6+.62*(1-np.exp(-(k-.6)/.62)),k); a=np.maximum(a,0)*k/np.maximum(l,1e-5); a=np.clip(a/2,0,1); s=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055); im=Image.fromarray((s[::-1]*255+.5).astype('uint8')); im.save(DST+f'light-{w}-{mode}.webp',quality=82,method=6); im.resize((1024,1024),Image.BOX).save(DST+f'light-{w}-{mode}-s.webp',quality=84,method=6)
for w in('ground','build'): light(w,'day',1.,(.02,.025,.04),.7,.70); light(w,'night',1.45,(.018,.028,.07),.9,.80)
for f in os.listdir('city/out'): shutil.copy('city/out/'+f,DST+f)
z={f:os.path.getsize(DST+f)//1024 for f in sorted(os.listdir(DST))}; print(z,sum(v for k,v in z.items() if '-s.' not in k))
