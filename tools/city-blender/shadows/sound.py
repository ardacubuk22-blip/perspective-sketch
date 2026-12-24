"""The sound of the City of Long Shadows: wind over sand, a slow chord that never lands, glass bells, linen, a far whale. All synthesised."""
import numpy as np, subprocess, os
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; L=40; N=L*SR; rng=np.random.default_rng(8); t=np.arange(N)/SR; T=2*np.pi
def f(x,a,b=None): 
    s=butter(2,a if b is None else [a,b],'low' if b is None else 'band',fs=SR,output='sos'); return sosfilt(s,np.concatenate([x,x]))[N:]
out=np.zeros((2,N)); hz=lambda m:440*2**((m-69)/12)
def put(s,at,pan,g): 
    i=(int(at*SR)+np.arange(len(s)))%N; np.add.at(out[0],i,s*g*np.cos((pan+1)*np.pi/4)); np.add.at(out[1],i,s*g*np.sin((pan+1)*np.pi/4))
q=lambda h:np.round(h*L)/L   # every wave closes with the loop
for ch in(0,1): # wind
    w=f(rng.normal(size=N),260,900)*(.5+.5*np.sin(T*t*2/L+ch))**2+f(rng.normal(size=N),900,2600)*.22*(.5+.5*np.sin(T*t*3/L+ch*2+1))**3; out[ch]+=w*.10
for k,ms in enumerate(((38,50,57,61,66),(40,52,56,59,66),(36,48,55,59,66),(43,50,57,59,64))): # four chords, each melts into the next
    n=int(15*SR); e=np.sin(np.linspace(0,np.pi,n))**1.6; u=np.arange(n)/SR
    for j,m in enumerate(ms):
        for dt in(-.12,.11): s=sum(np.sin(T*(hz(m)+dt)*h*u+h+j)*a for h,a in((1,1),(2,.32),(3,.13),(4,.05)))*(1+.12*np.sin(T*.21*u+j)); put(s*e,k*10-2.5,dt*5*(j%2*2-1),.030/(1+j*.12))
for at,m,p in((1.5,78,-.5),(4.2,85,.4),(8.8,81,.1),(13.1,90,-.3),(17.6,83,.6),(20.4,78,-.6),(24.9,88,.2),(29.3,85,-.2),(33.0,91,.5),(36.6,81,-.4)): # glass
    n=int(5*SR); u=np.arange(n)/SR; h=hz(m); s=(np.sin(T*h*u)+.45*np.sin(T*h*2.76*u)*np.exp(-u*3)+.2*np.sin(T*h*5.4*u)*np.exp(-u*7))*np.exp(-u*1.25)*np.minimum(1,u*200); put(s,at,p,.030); put(s,at+.62,-p,.012)
for at,a,b,d,p in((6,170,92,4.2,.7),(11.2,96,210,3.2,.6),(26,140,260,3.6,-.7),(30.5,250,78,5.0,-.6)): # the whale
    n=int(d*SR); u=np.linspace(0,1,n); fr=a*(b/a)**(u**1.4)*(1+.012*np.sin(T*5.2*u*d)); ph=T*np.cumsum(fr)/SR; s=(np.sin(ph)+.4*np.sin(2*ph)+.18*np.sin(3*ph))*np.sin(np.pi*u)**1.3
    for k in range(5): put(s,at+k*.55,p*(1-k*.4),.075*.55**k)
ir=rng.normal(size=(2,int(3.2*SR)))*np.exp(-np.arange(int(3.2*SR))/SR*2.1); ir=np.stack([sosfilt(butter(2,3800,fs=SR,output='sos'),x) for x in ir]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
wet=np.stack([(lambda c:c[N:2*N])(fftconvolve(np.concatenate([o,o]),r)) for o,r in zip(out,ir)]); out=out*.75+wet*.55; out*=.5/np.abs(out).max(); P=int(.2*SR); o=np.concatenate([out[:,-P:],out,out[:,:P]],1)
raw=(o.T*32767).astype('<i2').tobytes(); D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../play/surface/audio/bed-shadows.mp3')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-21:TP=-2','-ar','44100','-b:a','80k',D],input=raw,check=True); print(os.path.getsize(D))
