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
save(tone('clay_roof_tiles_02',(.68,.41,.30),1.0,.5),'clay'); save(tone('roof_slates_02',(.44,.48,.53),1.0,.2),'slate'); save(tone('herringbone_pavement',(.76,.68,.56),1.3,.4),'paver'); save(tone('cobblestone_floor_08',(.66,.62,.55),1.0,.5),'cobble')
save(tone('leafy_grass',(.40,.52,.27),.9,.7),'grass'); save(tone('marble_01',(.86,.81,.71),.8,.5),'trim'); save(tone('leafy_grass',(.24,.37,.19),1.2,.4,256),'hedge',70)
rg=np.random.default_rng(1); n=rg.normal(size=(512,512)); F=np.fft.fft2(n); k=np.hypot(np.fft.fftfreq(512)[:,None],np.fft.fftfreq(512)[None]); q=np.fft.ifft2(F/(k+.004)**.9).real; q/=q.std(); fine=np.fft.ifft2(F*np.exp(-(k/.33)**2)).real; fine/=fine.std(); a=np.array((.36,.37,.385))[None,None]+(q*.012+fine*.030)[...,None]; save(a,'asphalt',72)
s=np.ones((8,128,3))*.94; s[:,64:]=(.80,.27,.20); save(s,'awning',95); 
sky=Image.open('ph/sky.jpg').convert('RGB'); w,h=sky.size; sky=sky.crop((0,0,w,int(h*.54))).resize((2048,553),Image.LANCZOS); a=np.asarray(sky).astype(float)/255; print('sky',w,h,a.mean((0,1)))
y=np.linspace(0,1,553)[:,None,None]; g=a.mean(2,keepdims=True); a=g+(a-g)*.85; a=np.clip(a,0,1)**.78*np.array((.96,1.06,1.04))*.90+np.array((.07,.085,.07)); hz=np.array((.84,.90,.91)); k=np.clip((y-.72)/.28,0,1)**1.4; m=a.mean(2,keepdims=True); a=m+(a-m)*1.35; a=a*(1-k*.8)+hz*k*.8; save(a,'sky',78)
