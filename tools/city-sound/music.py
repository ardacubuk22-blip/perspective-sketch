# one piece of 32 s in seven voices (each letter adds one), beds for the places, and small sounds. All synthesised here.
import numpy as np, subprocess, os
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
SR=44100; rng=np.random.default_rng(5); L=32.0; N=int(L*SR); BEAT=1.0
f=lambda m:440*2**((m-69)/12)
def lp(x,c,o=2): return sosfilt(butter(o,c,'low',fs=SR,output='sos'),x)
def hp(x,c,o=2): return sosfilt(butter(o,c,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def verb(sec=2.6,c=4200):
    n=int(sec*SR); r=rng.normal(size=n)*np.exp(-np.arange(n)/SR*6.9/sec); r=lp(r,c); r[:int(.012*SR)]*=.2; return r/np.sqrt((r**2).sum())
R=verb()
def loop(x,wet=.3): # wrap the tail round, so that it goes on for ever
    y=np.concatenate([x*1.0,np.zeros(len(R))]); w=fftconvolve(x,R); w=np.pad(w,(0,len(y)-len(w))); y=y*(1-wet*.4)+wet*w
    o=y[:N].copy(); t=y[N:]; o[:len(t)]+=t[:N]; return o
def put(b,s,t): 
    i=int(t*SR); s=s[:]; idx=(i+np.arange(len(s)))%N; np.add.at(b,idx,s)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def felt(m,v=1,d=1.8):
    n=int(min(5,d*3)*SR); t=np.arange(n)/SR; F=f(m); y=sum((v**(k*.35))*np.sin(2*np.pi*F*k*np.sqrt(1+.0004*k*k)*t+k)*np.exp(-t*(.55+k*.55)/d*1.2)/k**1.7 for k in range(1,8)); y+=.05*lp(rng.normal(size=n),900)*np.exp(-t*60)*8; return y*np.minimum(1,t/.006)*np.minimum(1,(n/SR-t)/.3)*v*.5
def pluck(m,v=1,br=.5,d=.996):
    p=int(round(SR/f(m)-.5)); n=int(2.6*SR); e=np.zeros(n); e[:p]=lp(rng.normal(size=p),2000+6000*br)
    a=np.zeros(p+2); a[0]=1; a[p]=-d*.5; a[p+1]=-d*.5; y=lfilter([1],a,e); y/=np.abs(y).max()+1e-9; return y*np.minimum(1,(n-np.arange(n))/(.3*SR))*v*.5
def bow(m,dur,v=1,br=6,det=(0,)):
    n=int((dur+.9)*SR); t=np.arange(n)/SR; y=0
    for c in det:
        F=f(m+c); ph=2*np.pi*F*t+np.minimum(1,t/1.2)*.09*np.sin(2*np.pi*(5+.3*c)*t+c*9)*F/110; y=y+sum(np.sin(k*ph+k*c)/k**1.35*np.exp(-k/br) for k in range(1,14))
    e=np.minimum(1,t/.45)*np.clip((dur+.9-t)/.9,0,1); return y*e**1.4*v*.3/len(det)
def flute(m,dur,v=1):
    n=int((dur+.35)*SR); t=np.arange(n)/SR; F=f(m); vib=np.minimum(1,t/.7)*.012*np.sin(2*np.pi*4.8*t)*F/4.8; ph=2*np.pi*F*t+vib; y=np.sin(ph)+.22*np.sin(2*ph)+.06*np.sin(3*ph)+.05*bp(rng.normal(size=n),F*.9,F*1.6)*4; e=np.minimum(1,t/.12)*np.clip((dur+.35-t)/.35,0,1); return y*e*v*.35
def bell(m,v=1):
    n=int(3*SR); t=np.arange(n)/SR; F=f(m); return (np.sin(2*np.pi*F*t)*np.exp(-t*1.6)+.35*np.sin(2*np.pi*F*3.93*t)*np.exp(-t*5)+.12*np.sin(2*np.pi*F*9.2*t)*np.exp(-t*12))*np.minimum(1,t/.002)*v*.4
# E minor to G: Em C G D | Em C Am D(sus)  -- 4 beats each
CH=[(40,[64,67,71]),(36,[60,64,67]),(43,[62,67,71]),(38,[62,66,69]),(40,[64,67,71]),(36,[60,64,67]),(45,[60,64,69]),(38,[62,67,69])]
MEL=[(0,71,2),(2,76,1),(3,74,1),(4,72,3),(7,71,1),(8,74,2),(10,71,1),(11,67,1),(12,69,4),(16,71,2),(18,76,1),(19,79,1),(20,76,3),(23,74,1),(24,72,1.5),(25.5,71,.5),(26,69,2),(28,69,1.5),(29.5,67,.5),(30,66,2)]
st=[]
b=np.zeros(N); [put(b,felt(m,.95,1.4+d*.4),t) for t,m,d in MEL]; st.append(loop(b,.42))
b=np.zeros(N)
for i,(ro,c) in enumerate(CH):
    for j,m in enumerate([c[0]-12,c[1]-12,c[2]-12,c[0],c[2]-12,c[1]-12,c[2]-12,c[1]-12]): put(b,felt(m,.5+.15*(j==0),1.1),i*4+j*.5+rng.uniform(0,.012))
st.append(loop(b,.35)*.8)
b=np.zeros(N); [put(b,bow(ro if ro>38 else ro+0,3.9,1,4),i*4) for i,(ro,c) in enumerate(CH)]; st.append(loop(b,.3))
b=np.zeros(N)
for i,(ro,c) in enumerate(CH):
    for j,m in enumerate([c[0],c[1],c[2],c[0]+12,c[1]+12,c[2]+12]): put(b,pluck(m,.55),i*4+2+j*.25+rng.uniform(0,.01))
st.append(loop(b,.4))
b=np.zeros(N)
for i,(ro,c) in enumerate(CH):
    for m in c: put(b,bow(m,3.8,.42,3.2,(-.07,.0,.06)),i*4)
st.append(loop(lp(b,2600),.5))
CO=[(1,67,3),(5,64,2),(7,67,1),(9,71,3),(13,66,3),(17,67,2),(19,71,1),(21,72,2),(23,67,1),(25,64,3),(29,62,1),(30,69,2)]
b=np.zeros(N); [put(b,flute(m+5*0,d,.7),t) for t,m,d in CO]; st.append(loop(b,.5))
b=np.zeros(N)
for i,(ro,c) in enumerate(CH): 
    for j,(q,o) in enumerate([(2,24),(1,24),(0,24),(1,24)]): put(b,bell(c[q]+o-12*(c[q]+o>94),.28),i*4+j+.5)
st.append(loop(b,.6))
rms=lambda x:np.sqrt((x**2).mean())
T=[.075,.05,.06,.045,.045,.045,.03]
def save(name,x,br='56k',pad=0.0,ch=1):
    if pad: p=int(pad*SR); x=np.concatenate([x[...,-p:],x,x[...,:p]],-1)
    y=(np.clip(x,-1,1)*32767).astype('<i2'); y=y.T.tobytes() if ch==2 else y.tobytes()
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac',str(ch),'-i','-','-b:a',br,f'out/{name}.mp3'],input=y,check=True)
st=[s*t/rms(s) for s,t in zip(st,T)]
for i,s in enumerate(st): print('stem',i+1,round(np.abs(s).max(),2)); save(f'stem{i+1}',s,'56k',.2)
mix=sum(st); print('mix peak',np.abs(mix).max()); save('mix-check',mix*.8,'128k')
# ---------- places: 20 s loops ----------
N=int(20*SR); n=N
def noise(): # a loop of noise without a seam, shaped in the frequency domain
    return rng.normal(size=N)
def shaped(fn,seed=0):
    r=np.fft.rfft(np.random.default_rng(seed).normal(size=N)); q=np.fft.rfftfreq(N,1/SR); y=np.fft.irfft(r*fn(np.maximum(q,1)),N); return y/rms(y)
def slow(seed,a=.5,cyc=(1,2,3,5)): 
    r=np.random.default_rng(seed); t=np.arange(N)/N; return 1+a*sum(np.sin(2*np.pi*(c*t+r.random()))/c**.5 for c in cyc)/2
band=lambda lo,hi,s=1:(lambda q:(q/lo)**2/(1+(q/lo)**2)/(1+(q/hi)**2)**s/q**.25)
def st2(fn): return np.stack([fn(0),fn(1)])
def drops(seed,cnt,fa,fb,v): 
    r=np.random.default_rng(seed); b=np.zeros(N)
    for _ in range(cnt):
        F=r.uniform(fa,fb); m=int(.09*SR); t=np.arange(m)/SR; idx=(int(r.random()*N)+np.arange(m))%N; np.add.at(b,idx,np.sin(2*np.pi*(F*t+F*3*t*t))*np.exp(-t*50)*np.minimum(1,t/.002)*r.uniform(.2,1)*v)
    return b
river=st2(lambda c:shaped(band(250,900),c+1)*.045*slow(c+3,.3)+shaped(band(1200,3500),c+5)*.016*slow(c+8,.6,(3,5,7,11))+drops(c+20,150,500,1500,.03)); save('bed-river',river,'72k',.2,2)
def crick(seed,F,rate,v):
    t=np.arange(N)/SR; r=np.random.default_rng(seed); g=np.clip(np.sin(2*np.pi*round(rate*20)/20*t)*3-1,0,1)*np.clip(np.sin(2*np.pi*31*t)*.5+.5,0,1); return np.sin(2*np.pi*round(F*20)/20*t)*g*v*np.clip(slow(seed,.8,(1,2,3)),0,2)
wind=lambda c,s:shaped(band(110,420),c+s)*.06*np.clip(slow(c+s,.8,(1,2,3)),.15,3)+shaped(band(900,2400),c+s+9)*.011*np.clip(slow(c+s+1,1,(1,2,3,5)),0,3)
starry=st2(lambda c:wind(c,40)+crick(50+c,4150,.9,.010)+crick(60-c,3720,1.15,.008)); save('bed-starry',starry,'72k',.2,2)
t=np.arange(N)/SR; q20=lambda F:round(F*20)/20
hall=st2(lambda c:shaped(band(70,260),c+70)*.018+shaped(band(500,1500),c+75)*.0035); 
for k in range(7): # far steps in a big room
    p=np.random.default_rng(80+k); m=int(.12*SR); s=lp(p.normal(size=m),700)*np.exp(-np.arange(m)/SR*45); w=fftconvolve(s,R); w=w/np.abs(w).max()*.05; i=int((1+k*.62+(6 if k>3 else 0))*SR); pan=.3+.4*k/7; idx=(i+np.arange(len(w)))%N; np.add.at(hall[0],idx,w*(1-pan)); np.add.at(hall[1],idx,w*pan)
save('bed-museum',hall,'56k',.2,2)
dream=np.zeros((2,N))
for c in (0,1):
    for m,a in [(33,.05),(40,.035),(45,.03),(52,.022),(59,.018),(66,.010)]: 
        F=f(m); dream[c]+=a*np.sin(2*np.pi*q20(F*(1+.0025*(c*2-1)))*t+m)*np.clip(slow(m+c,.9,(1,2,3)),0,3)
    b=np.zeros(N) # bells played backwards
    for k in range(9): 
        g=np.random.default_rng(100+k); w=bell(int(g.choice([64,67,71,74,76,78,83])),.10)[::-1]*(.35+.65*((k+c)%2)); idx=(int((k*2.2+.3)*SR)+np.arange(len(w)))%N; np.add.at(b,idx,w)
    dream[c]+=b+shaped(band(200,500),c+90)*.010
save('bed-dream',dream,'72k',.2,2)
room=st2(lambda c:wind(c,120)*.28+shaped(band(80,220),c+130)*.006)
for k in range(5): # birds outside the window
    g=np.random.default_rng(140+k); b=np.zeros(N); at0=g.random()*18
    for j in range(int(g.integers(3,7))):
        m=int(.11*SR); u=np.arange(m)/SR; F=g.uniform(2400,3900); w=np.sin(2*np.pi*(F*u+g.uniform(-9000,9000)*u*u))*np.sin(np.pi*np.arange(m)/m)**2*.022; idx=(int((at0+j*.17)*SR)+np.arange(m))%N; np.add.at(b,idx,w)
    pan=g.random(); room[0]+=b*(1-pan); room[1]+=b*pan
save('bed-room',room,'56k',.2,2)
pen=np.zeros(N); g=np.random.default_rng(9); u=.2 # a pen on paper: strokes in words
while u<19:
    for _ in range(int(g.integers(3,8))):
        d=g.uniform(.06,.2); m=int(d*SR); s=bp(g.normal(size=m),1800,g.uniform(5200,8000))*np.sin(np.pi*np.arange(m)/m)**.7*(1+.5*np.sin(2*np.pi*g.uniform(30,70)*np.arange(m)/SR))*g.uniform(.5,1); i=int(u*SR); 
        if i+m<N: pen[i:i+m]+=s
        u+=d+g.uniform(.01,.05)
    u+=g.uniform(.25,.8)
save('pen',pen/np.abs(pen).max()*.5,'56k',.2)
# ---------- small sounds ----------
def tail(x,w=.35): y=np.concatenate([x,np.zeros(len(R))]); c=fftconvolve(x,R); y[:len(c)]+=w*c; return y
b=np.zeros(int(2.4*SR))
for j,m in enumerate([64,67,71,76,79,83]): s=bell(m,.5)[:len(b)-int(j*.11*SR)]; b[int(j*.11*SR):][:len(s)]+=s
x=tail(b,.5); save('found',x/np.abs(x).max()*.7,'72k')
m=int(.55*SR); s=bp(rng.normal(size=m),900,6500)*(np.exp(-((np.arange(m)/m-.25)/.13)**2)+.7*np.exp(-((np.arange(m)/m-.68)/.1)**2)); save('paper',s/np.abs(s).max()*.45,'56k')
b=np.zeros(int(1.6*SR)); [b.__setitem__(slice(int(q*SR),None),b[int(q*SR):]+bell(88,.6)[:len(b)-int(q*SR)]) for q in (0,.22)]; save('busbell',b/np.abs(b).max()*.4,'56k')
m=int(2.8*SR); u=np.arange(m)/SR; s=bp(rng.normal(size=m),260,900)*np.abs(np.sin(2*np.pi*(7+4*u)*u))**6*np.exp(-u*.6); s=s/np.abs(s).max()*.4+lp(rng.normal(size=m),160)*0; x=tail(s,.3); save('door',x/np.abs(x).max()*.5,'56k')
def step(lo,hi,d,v,seed): g=np.random.default_rng(seed); m=int(.16*SR); u=np.arange(m)/SR; return (bp(g.normal(size=m),lo,hi)*np.exp(-u*d)*np.minimum(1,u/.002)+.5*np.sin(2*np.pi*95*u)*np.exp(-u*45))*v
ss=[]; 
for kind,(lo,hi,d) in enumerate([(300,2600,42),(1200,6500,24),(140,900,34)]): # stone, grass, wood: 4 of each, 0.25 s apart
    for k in range(4): s=step(lo,hi,d,1,300+kind*10+k); c=np.zeros(int(.25*SR)); c[:len(s)]=s/np.abs(s).max(); ss.append(c)
save('steps',np.concatenate(ss)*.5,'72k')
# one file for each letter: the first k voices together
N=int(L*SR)
for k in range(1,8): save(f'call{k}',sum(st[:k])*(1.25-.05*k),'64k',.2)
