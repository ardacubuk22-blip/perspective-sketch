import numpy as np, colorsys
from PIL import Image, ImageFilter
O='city/out/'; T='city/tex/'; f=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(float)/255
def save(a,n,q=80,size=None):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')); im=im.resize(size,Image.LANCZOS) if size else im; im.save(O+n+'.webp',quality=q,method=6)
def neutral(a): # greyed plaster becomes clean, so each house can carry its own colour
    m=a.mean(2,keepdims=True); s=(a.max(2)-a.min(2))[...,None]; k=np.clip(1-s/.16,0,1)*np.clip((m-.5)/.2,0,1); return a*(1-k)+np.minimum(m*1.16,1)*k
for k in('shutter','classic','brick','timber','atelier','stone','home','shop'):
    a=f(T+k+'.png'); a=neutral(a) if k in('shutter','classic','atelier','home') else a; h,w=a.shape[:2]; a=a**1.35*1.10
    blue=(a[...,2]>a[...,0]*1.25)&(a.mean(2)<.45); y=np.linspace(0,1,h)[:,None]; x=np.linspace(0,1,w)[None]; sheen=(.75+.55*np.clip(np.sin((x*3*1.0+y*2)*6.283),0,1)); 
    if k!='shop': a[blue]*=sheen[blue][:,None]*np.array([.95,1.02,1.08])
    save(a,k,82)
    if k=='shop':
        t=(a[...,1]>a[...,0]*1.08)&(a[...,1]>a[...,2]*.98); g=a.mean(2)
        for n,c in(('shop2',(1.12,.56,.48)),('shop3',(.66,.80,1.08)),('shop4',(1.18,.98,.56))): b=a.copy(); b[t]=(g[...,None]*np.array(c)*1.05)[t]; save(b,n,82)
    g=np.asarray(Image.open(T+k+'-glow.png').convert('RGB').resize((w//2,h//2),Image.LANCZOS)); Image.fromarray(g).save(O+k+'-glow.webp',quality=72,method=6)
def tone(p,mean,con,sat=.5,size=512):
    a=np.asarray(Image.open('ph/'+p+'.jpg').convert('RGB').resize((size,size),Image.LANCZOS)).astype(float)/255; a-=a.mean((0,1)); g=a.mean(2,keepdims=True); a=g+(a-g)*sat; lo=np.asarray(Image.fromarray(((g[...,0]+.5).clip(0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(60))).astype(float)/255-.5; return np.array(mean)+(a-lo[...,None]*.7)*con
save(tone('clay_roof_tiles_02',(.74,.37,.20),1.15,.6),'clay'); save(tone('roof_slates_02',(.36,.40,.45),1.1,.25),'slate'); save(tone('herringbone_pavement',(.74,.62,.45),1.4,.45),'paver'); save(tone('cobblestone_floor_08',(.60,.55,.48),1.25,.6),'cobble')
save(tone('leafy_grass',(.50,.51,.21),1.2,.8),'grass'); save(tone('marble_01',(.84,.76,.61),1.0,.6),'trim'); save(tone('leafy_grass',(.27,.33,.13),1.3,.5,256),'hedge',70)
rg=np.random.default_rng(1); n=rg.normal(size=(512,512)); F=np.fft.fft2(n); k=np.hypot(np.fft.fftfreq(512)[:,None],np.fft.fftfreq(512)[None]); q=np.fft.ifft2(F/(k+.004)**.9).real; q/=q.std(); fine=np.fft.ifft2(F*np.exp(-(k/.33)**2)).real; fine/=fine.std(); a=np.array((.36,.37,.385))[None,None]+(q*.012+fine*.030)[...,None]; save(a,'asphalt',72)
s=np.ones((8,128,3))*.94; s[:,64:]=(.80,.27,.20); save(s,'awning',95); 

# a painted sky: the photographed clouds become flat strokes in a small palette, from teal overhead to cream at the horizon
import cv2
im=cv2.imread('ph/sky.jpg'); h,w=im.shape[:2]; im=cv2.resize(im[:int(h*.54)],(2048,553),interpolation=cv2.INTER_AREA); g=im.astype(np.float32).mean(2)/255; y=np.linspace(0,1,553)[:,None]; sat=(im.max(2).astype(np.float32)-im.min(2))/255
c=np.clip((g-cv2.GaussianBlur(g,(0,0),160)*.75-.06)*2.2-sat*1.3+.22,0,1); c=cv2.GaussianBlur(c,(0,0),1.2); c8=(c*255).astype('uint8'); c8=cv2.cvtColor(cv2.pyrMeanShiftFiltering(cv2.cvtColor(c8,cv2.COLOR_GRAY2BGR),9,26),cv2.COLOR_BGR2GRAY)
rg=np.random.default_rng(4); yy,xx=np.mgrid[0:553,0:2048].astype(np.float32); per=lambda s,a:cv2.resize(cv2.copyMakeBorder((lambda q:np.c_[q,q[:,:1]])(rg.normal(size=(max(2,int(553/s/a))+1,int(2048/s)))).astype(np.float32),0,0,0,0,cv2.BORDER_REPLICATE),(2048,553),interpolation=cv2.INTER_CUBIC)
flow=cv2.GaussianBlur(per(60,2),(0,0),14)*26; c=cv2.remap(c8,xx+flow,yy+flow*.5,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP).astype(np.float32)/255
lerp=lambda a,b,t:np.array(a)*(1-t[...,None])+np.array(b)*t[...,None]; Y=np.repeat(y,2048,1)
base=lerp((.20,.50,.54),(.45,.72,.70),np.clip(Y/.55,0,1)); base=np.where(Y[...,None]>.55,lerp((.45,.72,.70),(.93,.88,.70),np.clip((Y-.55)/.40,0,1)),base)
q=np.floor(c*5+per(26,3)*.10)/5; q=cv2.GaussianBlur(np.clip(q,0,1).astype(np.float32),(0,0),.8)
cl=lerp((.62,.70,.66),(.98,.92,.76),np.clip(q*1.25,0,1)); warm=np.clip((Y-.45)/.4,0,1); cl=cl*(1-warm[...,None]*.35)+np.array((.98,.76,.50))*warm[...,None]*.35; m=np.clip(q*1.9-.12,0,1)[...,None]; a=base*(1-m)+cl*m
st=cv2.GaussianBlur(rg.normal(size=(553,2048)).astype(np.float32),(0,0),sigmaX=9,sigmaY=.8); st/=st.std(); st=cv2.remap(st,xx+flow*.7,yy+flow*.9,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); a=a*(1+st[...,None]*.030)+rg.normal(size=(553,2048,1))*.012
e=cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(q,(0,0),1.6),cv2.CV_32F)),(0,0),.8); a=a*(1-np.clip(e*2.2,0,.28)[...,None])
a[-5:]=a[-6]; save(a,'sky',84)
