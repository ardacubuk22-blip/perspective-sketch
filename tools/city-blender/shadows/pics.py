"""The pictures of the City of Long Shadows: four house fronts on linen, the eye, stone, sky. All drawn here."""
import numpy as np, cairocffi as cairo, cv2, math, os, sys
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../play/surface/city3d/'); rng=np.random.default_rng(5); T=math.tau
def fft_noise(h,w,p,seed,lo=0):
    r=np.random.default_rng(seed); f=np.hypot(np.fft.fftfreq(h)[:,None]*h,np.fft.rfftfreq(w)[None]*w); a=np.where(f>lo,1/np.maximum(f,1)**p,0); z=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(a.shape)),(h,w)); return (z-z.mean())/z.std()
def save(n,im,q): cv2.imwrite(OUT+n+'.webp',np.clip(im,0,255).astype(np.uint8)[...,::-1] if im.ndim==3 else np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,os.path.getsize(OUT+n+'.webp'))
def arr(s): h,w=s.get_height(),s.get_width(); return np.frombuffer(s.get_data(),np.uint8).reshape(h,s.get_stride()//4,4)[:,:w,2::-1].astype(np.float32)
# ---- house fronts
def front(k,S=1024):
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,S,S); c=cairo.Context(s); c.scale(S/1000,S/1000)
    wall,trim,shut,roof=[((.90,.70,.46),(.97,.91,.78),(.20,.42,.44),(.62,.27,.19)),((.78,.40,.32),(.96,.87,.72),(.22,.30,.42),(.30,.34,.42)),((.52,.66,.68),(.96,.92,.82),(.66,.28,.20),(.66,.36,.24)),((.94,.86,.66),(.80,.52,.32),(.28,.46,.34),(.36,.24,.26))][k]
    R=lambda x,y,w,h,col,a=1:(c.set_source_rgba(*col,a),c.rectangle(x,y,w,h),c.fill()); dk=lambda q,m:tuple(v*m for v in q)
    def grad(x,y,w,h,a,b,v=True): g=cairo.LinearGradient(x,y,x if v else x+w,y+h if v else y); g.add_color_stop_rgb(0,*a); g.add_color_stop_rgb(1,*b); c.set_source(g); c.rectangle(x,y,w,h); c.fill()
    grad(0,0,1000,1000,dk(wall,1.08),dk(wall,.90)); grad(0,0,1000,120,dk(roof,.8),roof)
    for y in range(0,120,20):
        for x in range(-10,1000,25): c.set_source_rgba(*dk(roof,.72+.4*rng.random()),1); c.arc(x+12+(y//20%2)*12,y+6,13,0,math.pi); c.fill()
    def cornice(y,h=26):
        R(0,y+h,1000,18,(.12,.08,.10),.28); grad(0,y,1000,h,dk(trim,1.05),dk(trim,.80))
        for x in range(6,1000,28): R(x,y+h-9,14,9,dk(trim,.62))
    def win(x,y,w,h,arch=False,sh=True,lit=False,ped=False):
        R(x-14,y-10,w+28,h+24,trim); R(x-14+9,y+h+14,w+28,10,(.1,.07,.1),.3); 
        def shape(e=0):
            c.new_path()
            if arch: c.move_to(x+e,y+h-e); c.line_to(x+e,y+w/2); c.arc(x+w/2,y+w/2,w/2-e,math.pi,T); c.line_to(x+w-e,y+h-e); c.close_path()
            else: c.rectangle(x+e,y+e,w-2*e,h-2*e)
        shape(); g=cairo.LinearGradient(x,y,x+w,y+h); [g.add_color_stop_rgb(t,*q) for t,q in(((0,(1,.86,.52)),(1,(.95,.58,.22))) if lit else ((0,(.10,.13,.22)),(.55,(.24,.34,.44)),(1,(.09,.10,.16))))]; c.set_source(g); c.fill_preserve(); c.clip(); R(x,y,9,h,(0,0,0),.4); R(x,y,w,10,(0,0,0),.4); c.reset_clip()
        R(x+w/2-3,y+3,6,h-6,trim); [R(x+3,y+h*t,w-6,5,trim) for t in(.36,.68)]
        if sh:
            for e in(-1,1):
                sx=x-w*.52-12 if e<0 else x+w+12; R(sx+6,y+8,w*.52,h,(.1,.06,.1),.3); R(sx,y,w*.5,h,shut); 
                for yy in np.arange(y+10,y+h-10,11): R(sx+6,yy,w*.5-12,5,dk(shut,.62)); R(sx+6,yy+5,w*.5-12,2,dk(shut,1.35))
        if ped: c.move_to(x-26,y-14); c.line_to(x+w/2,y-58); c.line_to(x+w+26,y-14); c.close_path(); c.set_source_rgb(*trim); c.fill_preserve(); c.set_source_rgba(.2,.12,.12,.5); c.set_line_width(3); c.stroke()
    cornice(116,30)
    n=[4,3,5,3][k]; W=1000/n
    for r,y in enumerate((190,420)):
        for i in range(n): w=[84,104,70,112][k]; win(W*(i+.5)-w/2,y+(8 if r else 0),w,150,arch=(k in(1,2) and r==1) or k==3,sh=k!=3 and n<5,lit=rng.random()<.3,ped=k==1 and r==0)
        cornice(y+186 if r==0 else 640,18)
    if k in(0,3): # a balcony
        x,w=(W*1-90,2*W*.5+180) if k==0 else (W*1+20,W-40); R(x,575,w,14,trim); R(x+8,589,w,10,(.1,.07,.1),.35); c.set_source_rgb(.12,.12,.16); c.set_line_width(4)
        for q in np.arange(x+6,x+w,15): c.move_to(q,575); c.curve_to(q-7,555,q+7,540,q,520); c.stroke()
        c.set_line_width(7); c.move_to(x,520); c.line_to(x+w,520); c.stroke()
        for q in np.arange(x+15,x+w-10,34):
            for _ in range(16): c.set_source_rgba(*[(.86,.22,.16),(.92,.42,.30),(.24,.42,.22),(.32,.52,.26)][rng.integers(4)],1); c.arc(q+rng.normal()*13,512+rng.normal()*8,4+3*rng.random(),0,T); c.fill()
    # ground floor
    m=[3,3,4,1][k]; W=1000/m
    for i in range(m):
        w=min(W*.62,330); x=W*(i+.5)-w/2; y=700; h=300; r=w/2 if k!=3 else 0
        R(x-22,y-18,w+44,h+20,trim); c.new_path(); c.move_to(x,1000); c.line_to(x,y+min(r,120)); c.save(); c.translate(x+w/2,y+min(w/2,120)); c.scale(w/2,min(w/2,120)); c.arc(0,0,1,math.pi,T); c.restore(); c.line_to(x+w,1000); c.close_path(); g=cairo.LinearGradient(x,y,x,1000); g.add_color_stop_rgb(0,.08,.07,.12); g.add_color_stop_rgb(1,*((.55,.32,.16) if i%2 else (.16,.15,.22))); c.set_source(g); c.fill()
        if i==m//2: R(x+w*.18,y+90,w*.64,210,shut); [R(x+w*.18+12+q*w*.32,y+106,w*.32-24,80,dk(shut,.7)) for q in(0,1)]; [R(x+w*.18+12+q*w*.32,y+200,w*.32-24,90,dk(shut,.7)) for q in(0,1)]; R(x+w*.5-2,y+90,4,210,dk(shut,.4)); c.set_source_rgb(.95,.75,.3); c.arc(x+w*.54,y+196,6,0,T); c.fill()
    im=arr(s); q=fft_noise(S,S,1.5,k+3); im*=(1+.055*q[...,None]); st=np.clip(fft_noise(S,S//8,1.2,k+9),0,3); st=cv2.resize(st.astype(np.float32),(S,S)); im*=1-.07*st[...,None]
    g=np.arange(S); im*=(1+.030*np.sin(g*math.pi/1.5)[None,:,None]*np.sin(g*math.pi/1.5+1)[:,None,None]); hem=np.minimum(np.minimum(g,S-1-g)[:,None],np.minimum(g,S-1-g)[None]); im*=np.where((hem>11)&(hem<14),.72,1)[...,None]; return im
F=np.zeros((2048,2048,3)); 
for k in range(4): F[(k//2)*1024:(k//2+1)*1024,(k%2)*1024:(k%2+1)*1024]=front(k)
save('shadows-fronts',cv2.GaussianBlur(F,(0,0),.5),80)
# ---- the eye: a sun of rays, an iris, a keyhole with the night in it
S=1536; y,x=np.mgrid[0:S,0:S]; x=(x-S/2)/(S*.485); y=-(y-S/2)/(S*.485); r=np.hypot(x,y); a=np.arctan2(y,x); mix=lambda A,B,t:A*(1-t[...,None])+B*t[...,None]; C=lambda *v:np.array(v,float)*255; sm=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1)); n1=fft_noise(S,S,1.7,1); n2=fft_noise(S,S,1.2,2,6)
ray=np.sin(a*18+2.2*np.sin(r*5)+.25*n1); im=mix(np.broadcast_to(C(.16,.32,.46),(S,S,3)),C(.96,.66,.22),sm(-.12,.12,ray)); im=mix(im,C(.80,.26,.15),sm(.55,.75,ray)*sm(1.05,.6,r)); im=im*(1.12-.35*r)[...,None]
ex=x/.80; up=.43*np.sqrt(np.clip(1-np.abs(ex)**1.9,0,1))*(1+.10*x); lo=-.33*np.sqrt(np.clip(1-np.abs(ex)**1.7,0,1)); ins=np.minimum(up-y,y-lo); ins=np.where(np.abs(ex)<1,ins,-1); lid=np.minimum(up+.13*np.sqrt(np.clip(1-np.abs(x/.92)**2,0,1))-y,y-lo+.09*np.sqrt(np.clip(1-np.abs(x/.92)**2,0,1)))
lid=np.where(np.abs(x)<.92,np.where(np.abs(ex)<1,lid,np.minimum(.13*np.sqrt(np.clip(1-(x/.92)**2,0,1))-y,.09*np.sqrt(np.clip(1-(x/.92)**2,0,1))+y)),-1); im=mix(im,C(.90,.62,.48)*1.0,sm(-.004,.004,lid)); im*=(1-.42*np.exp(-(ins/.045)**2)*(ins<0))[...,None]
wh=mix(np.broadcast_to(C(.95,.90,.82),(S,S,3)),C(.62,.60,.68),sm(.16,-.02,ins)); wh=mix(wh,C(.82,.42,.36),sm(.5,.8,np.abs(x))*sm(.2,1.2,np.abs(n2))*.5); im=mix(im,wh,sm(-.003,.004,ins))
ri=np.hypot(x,y-.05); ai=np.arctan2(y-.05,x); fib=np.sin(ai*64+3*n1)*.5+.5; ir=mix(np.broadcast_to(C(.08,.40,.46),(S,S,3)),C(.98,.74,.26),sm(.27,.12,ri+.035*fib)); ir=mix(ir,C(.03,.14,.24),sm(.29,.335,ri)); ir*=(.74+.45*fib)[...,None]; isin=sm(.338,.330,ri)*sm(-.003,.004,ins); im=mix(im,ir,isin)
key=np.minimum(.085-np.hypot(x,y-.085),9); tri=np.minimum(np.minimum(.035+(.06-y)*.22-np.abs(x),y+.10),.085-y); key=np.maximum(key,tri); night=mix(np.broadcast_to(C(.03,.05,.14),(S,S,3)),C(.16,.30,.52),sm(.12,-.1,y)); st=(np.random.default_rng(4).random((S//5,S//5))>.985).astype(np.float32); st=cv2.resize(st,(S,S),interpolation=cv2.INTER_NEAREST); night=mix(night,C(1,.95,.8),cv2.GaussianBlur(st,(0,0),1.2)); im=mix(im,night,sm(-.003,.003,key)); im=mix(im,C(.98,.85,.5),sm(.012,.004,np.abs(key+.008))*.8)
im*=(1-.45*sm(.10,0,up-y)*(ins>0))[...,None]; gl=np.exp(-(((x+.13)/.05)**2+((y-.19)/.035)**2)); im=mix(im,C(1,1,1),np.clip(gl*1.4,0,.95))
for q in np.linspace(-.72,.72,34): # lashes
    b=.43*math.sqrt(1-abs(q/.8)**1.9)*(1+.1*q); L=.15+.03*math.sin(q*40); p=np.array([[q,b],[q*1.10,b+L*.6],[q*1.22,b+L]]); t=np.linspace(0,1,14)[:,None]; c_=(1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2]
    for i in range(13): f=lambda v:(int((v[0]*.485+.5)*S*8),int((.5-v[1]*.485)*S*8)); cv2.line(im,f(c_[i]),f(c_[i+1]),(38,22,26),max(1,int(9-i*.62)),cv2.LINE_AA,3)
im*=(1+.05*n2+.05*n1)[...,None]; save('shadows-eye',im,84)
# ---- stone: r = broad stains, g = fine grain, b = cracks and veins
S=1024; g1=fft_noise(S,S,1.6,31); g2=fft_noise(S,S,.75,32,14); v=np.abs(fft_noise(S,S,1.75,33,2)); v2=np.abs(fft_noise(S,S,1.6,34,5)); cr=np.clip(1-v/.035,0,1)*np.clip(fft_noise(S,S,1.8,35)+.3,0,1)+.5*np.clip(1-v2/.03,0,1)*np.clip(fft_noise(S,S,1.8,36),0,1); save('shadows-stone',np.stack([128+42*g1,128+36*g2,255*np.clip(cr,0,1)],-1),82)
# ---- the sky: an evening that never ends. u runs round (sun in the middle), v from the zenith down to the horizon
H,W=1024,5120; vv,uu=np.mgrid[0:H,0:W]; el=(1-(vv+.5)/H)*math.pi/2; az=((uu+.5)/W-.5)*T; e=el/(math.pi/2)
P=np.array([[0,(1.,.83,.50)],[.05,(1.,.76,.44)],[.13,(.97,.72,.52)],[.24,(.72,.74,.66)],[.38,(.34,.62,.70)],[.62,(.12,.38,.58)],[1,(.05,.19,.40)]],dtype=object); im=np.stack([np.interp(e,P[:,0].astype(float),[q[i] for q in P[:,1]]) for i in range(3)],-1)
sel=math.asin(.38/np.linalg.norm([.76,.38,.54])); cd=np.sin(el)*math.sin(sel)+np.cos(el)*math.cos(sel)*np.cos(az); ang=np.arccos(np.clip(cd,-1,1)); im+=np.exp(-ang/.10)[...,None]*[.55,.40,.12]+np.exp(-ang/.55)[...,None]*[.26,.14,.02]
def per(seed,p,sx,sy): z=fft_noise(H*2,W,p,seed); return z[:H]
yy=np.tan(np.clip(e,.02,.92)*math.pi/2.4); base=per(41,1.75,1,1); wx=per(42,1.9,1,1)*62; wy=per(43,1.9,1,1)*21
def warp(z,kx,ky,sx): m1=((uu*kx+wx*sx)%W).astype(np.float32); m2=np.clip((np.log1p(yy*3.2)*H*ky+wy*sx)%(H-1),0,H-2).astype(np.float32); return cv2.remap(np.concatenate([z,z[:,:2]],1).astype(np.float32),m1,m2,cv2.INTER_LINEAR)
n=warp(base,1,.62,1.6)+.42*warp(per(44,1.5,1,1),2,1.3,1.1)+.20*warp(per(45,1.15,1,1),3,2.2,.7)+.11*warp(per(46,.9,1,1),5,4,.5); band=np.exp(-((e-.20)/.11)**2)*.80+np.exp(-((e-.52)/.16)**2)*.45-.72; d=sm(.15,1.15,n+band*1.5)*sm(.80,.62,e); 
dx=cv2.GaussianBlur(np.concatenate([n[:,-60:],n,n[:,:60]],1).astype(np.float32),(0,0),7)[:,60:-60]; gy,gx=np.gradient(dx); side=np.sign(-np.sin(az)); lit=np.clip(.5+ (gx*np.where(az>0,1,-1)*16 + gy*22),0,1); cl=mix(np.broadcast_to(np.array([.52,.40,.46]),im.shape),np.array([1.05,.88,.66]),lit); cl=mix(cl,np.array([1.1,.74,.38]),np.exp(-ang/.5)*.7); im=mix(im,cl,d*np.clip(e*9,0,1)*.92)
im+=((np.exp(-(ang/.024)**2)*1.5)[...,None]*[1,.95,.75]); im=mix(im,np.array([1.,.80,.50]),np.exp(-e/.022)*.75); save('shadows-sky-all',np.clip(im,0,1)*255,84)
