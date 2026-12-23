# Oil paint by code: strokes laid along a flow, with bristles and thick edges. Makes the turning sky and one tile of paint for everything else.
import numpy as np, math, cv2, sys
from numba import njit
from PIL import Image
@njit(cache=True)
def strokes(C,Hm,FX,FY,PX,PY,LEN,WID,COL,BR,wrapy):
    H,W=Hm.shape
    for i in range(len(PX)):
        x0,y0=PX[i],PY[i]; L=LEN[i]; w=WID[i]; sd=int(BR[i]*997)
        for s in (-1,1):
            x,y=x0,y0; n=int(L/2/0.7)
            for k in range(n):
                xi=int(x)%W; yi=int(y); 
                if wrapy: yi%=H
                elif yi<0 or yi>=H: break
                fx,fy=FX[yi,xi],FY[yi,xi]; m=math.sqrt(fx*fx+fy*fy)+1e-9; fx/=m; fy/=m; t=k/n; e=w*(1-.55*t*t*t)
                q=int(e/0.6)+1
                for j in range(-q,q+1):
                    d=j*0.6; u=d/e
                    if abs(u)>1: continue
                    b=((sd+int((u+1)*7.5)*7919)*2654435761%1000)/1000.; 
                    if t>.55 and b<(t-.55)*1.6: continue
                    X=int(x-fy*d)%W; Y=int(y+fx*d)
                    if wrapy: Y%=H
                    elif Y<0 or Y>=H: continue
                    a=1. if abs(u)<.8 else .72; v=.90+.20*b
                    for c in range(3): C[Y,X,c]=C[Y,X,c]*(1-a)+a*COL[i,c]*v
                    Hm[Y,X]=Hm[Y,X]*.25+.75*((1-u*u)*.55+.45*b+.18*(t if s>0 else -t*.4))
                x+=s*fx*.7; y+=s*fy*.7
def light(C,Hm,k=.55,wrap=True):
    h=cv2.GaussianBlur(Hm,(0,0),.7); gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); s=1+k*np.clip(-(gx*.6+gy*.8),-.6,.75); return np.clip(C*s[...,None],0,1)
hexc=lambda h:np.array([int(h[i:i+2],16)/255 for i in(0,2,4)])
rg=np.random.default_rng(5)
def sky():
    W,H=4096,1024; D=360/W; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); az=(xx-W/2)*D; el=(H-yy)*90/H
    V=[(-9,34,13,-1.25),(9.5,29,9,1.0)]; ST=[(-34,49,6.2),(-27,25,5.6),(-45,33,5),(-18,58,5.4),(3,55,5),(19,46,5.2),(27,60,5),(33,24,6),(-58,55,6),(-66,22,5.6),(63,30,5)]
    while len(ST)<32:
        a,e=rg.uniform(76,284),rg.uniform(20,66); a=a-360 if a>180 else a
        if all(math.hypot(((a-q[0]+180)%360-180)*math.cos(math.radians(e)),e-q[1])>15 for q in ST): ST.append((a,e,rg.uniform(4.4,6.6)))
    MO=(50,47,9.5); V+= [(120,36,12,1.2),(140,30,8,-1),(-122,38,12,-1.1),(178,34,11,1.1)]
    dist=lambda a,e:np.hypot(((az-a+180)%360-180)*np.cos(np.radians(np.clip((el+e)/2,0,80))),el-e)
    A=np.radians(az); psi=el*.105+.42*np.sin(A*3+el*.055+.4)+.30*np.sin(A*7-el*.09+1.7)+.12*np.sin(A*17+el*.2)
    for a,e,r,s in V: d=dist(a,e); psi+=s*2.6*np.exp(-(d/r)**2)
    for a,e,r in ST: d=dist(a,e); psi+=1.45*np.exp(-(d/(r*.62))**2)
    d=dist(MO[0],MO[1]); psi+=3.4*np.exp(-(d/(MO[2]*.78))**2)
    gy,gx=np.gradient(psi); FX,FY=gy,-gx; FX=cv2.GaussianBlur(FX,(0,0),2); FY=cv2.GaussianBlur(FY,(0,0),2)
    blues=[hexc(h) for h in('16264f','1d3a78','2a559c','3f74b4','6c9cc6','a5c4d2','2b4a8c','20407e')]; band=(np.sin(psi*5.2)*.5+.5); nse=cv2.resize(rg.random((24,96)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)
    base=np.zeros((H,W,3),'f4'); ix=np.clip(band*3.2+nse*1.6-.2,0,4.99); 
    for k in range(5): m=np.clip(1-np.abs(ix-k),0,1)[...,None]; base+=m*blues[k]
    mix=lambda b,c,m:b*(1-m[...,None])+np.asarray(c)*m[...,None]
    for a,e,r,s in V: d=dist(a,e); m=np.exp(-(d/(r*.95))**2)*(np.sin(psi*7.5)*.5+.5)*.85; base=mix(base,hexc('cfe0dc'),np.clip(m,0,1)); m2=np.exp(-(d/(r*.8))**2)*(np.sin(psi*7.5+2.4)*.5+.5)*.55; base=mix(base,hexc('8fb7c9'),m2)
    wob=9.5+3.2*np.sin(A*4+.8)+1.6*np.sin(A*11); m=np.exp(-((el-wob)/3.4)**2)*.82; base=mix(base,hexc('b9d1c4'),m); m=np.exp(-((el-wob-4.6)/2.0)**2)*.5; base=mix(base,hexc('dfe3c0'),m); base=mix(base,hexc('24427c'),np.clip((4-el)/5,0,1)*.7)
    for a,e,r in ST:
        d=dist(a,e)/r; ring=np.clip(1-d,0,1); base=mix(base,hexc('7fae b2'.replace(' ','')),np.clip(ring*1.5,0,1)*.85); base=mix(base,hexc('d7dca0'),np.clip((.68-d)*4,0,1)*(.6+.4*np.sin(d*26))); base=mix(base,hexc('f0cf58'),np.clip((.40-d)*6,0,1)); base=mix(base,hexc('fff3c4'),np.clip((.17-d)*14,0,1))
    d=dist(MO[0],MO[1])/MO[2]; base=mix(base,hexc('9fc0a8'),np.clip(1.15-d,0,1)); base=mix(base,hexc('e6dc86'),np.clip((.80-d)*4,0,1)*(.7+.3*np.sin(d*24))); base=mix(base,hexc('f2b630'),np.clip((.46-d)*8,0,1)); d2=dist(MO[0]+1.6,MO[1]+.9)/MO[2]; base=mix(base,hexc('e8d873'),np.clip((.30-d2)*9,0,1)*.9); 
    base=base.astype('f4'); C=base.copy(); Hm=np.zeros((H,W),'f4'); FXc,FYc=FX.astype('f4'),FY.astype('f4')
    for n,w,l in((9000,11,95),(26000,7.5,70),(42000,5.2,46)):
        px,py=rg.random(n)*W,rg.random(n)*H; c=base[np.clip(py,0,H-1).astype(int),px.astype(int)].copy(); j=rg.normal(0,.045,(n,1))+rg.normal(0,.022,(n,3)); c=np.clip(c*(1+j*1.6)+j*.4,0,1); hi=rg.random(n)<.07; c[hi]=np.clip(c[hi]*1.28+.05,0,1); lo=rg.random(n)<.08; c[lo]*=.70
        sc=1/np.maximum(np.cos(np.radians((H-py)*90/H)),.25)**.25; strokes(C,Hm,FXc,FYc,px,py,(l*rg.uniform(.6,1.35,n)*sc),(w*rg.uniform(.7,1.2,n)/2),c.astype('f4'),rg.random(n),False)
    out=light(C,Hm); Image.fromarray((out*255+.5).astype('uint8')).save('sky.png')
    m=np.hypot(FX,FY); sp=np.clip(m/np.percentile(m,97),0,1.6)/1.6; u,v=FX/(m+1e-9)*np.sqrt(sp),FY/(m+1e-9)*np.sqrt(sp); f=np.stack([u,v,sp],-1).astype('f4'); f=cv2.resize(cv2.GaussianBlur(f,(0,0),5),(512,128),interpolation=cv2.INTER_AREA); f[...,:2]=f[...,:2]*.5+.5; Image.fromarray((np.clip(f,0,1)*255+.5).astype('uint8')).save('flow.png')
def tile():
    N=1024; yy,xx=np.mgrid[0:N,0:N]/N*2*math.pi; a=.30*np.sin(xx+2*yy)+.24*np.sin(2*xx-yy+1)+.18*np.sin(3*yy+xx*1+2); FX,FY=np.cos(a).astype('f4'),np.sin(a).astype('f4'); C=np.full((N,N,3),.5,'f4'); Hm=np.zeros((N,N),'f4')
    for n,w,l in((1500,22,190),(3200,15,130),(4200,10,88)):
        c=np.stack([np.full(n,.62),rg.random(n),rg.random(n)],1).astype('f4'); strokes(C,Hm,FX,FY,rg.random(n)*N,rg.random(n)*N,l*rg.uniform(.6,1.4,n),w*rg.uniform(.7,1.2,n)/2,c,rg.random(n),True)
    s=light(np.repeat(C[...,:1],3,2),Hm,.8); C[...,0]=s[...,0]; Image.fromarray((np.clip(C,0,1)*255+.5).astype('uint8')).save('oil.png')
sky(); tile()
im=Image.open('sky.png'); im.crop((1300,150,2900,1024)).save('/home/claude/shots/sky.jpg',quality=85); Image.open('oil.png').resize((512,512)).save('/home/claude/shots/oil.png')
