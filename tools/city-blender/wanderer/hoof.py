"""Four hoof falls on stone, a quarter of a second each. Synthesised."""
import numpy as np,subprocess,os
from scipy.signal import butter,sosfilt
SR=44100; rng=np.random.default_rng(3); o=np.zeros(SR+2000)
for k,f in enumerate((640,560,700,600)):
    n=int(.2*SR); t=np.arange(n)/SR; b=lambda a,c,x:sosfilt(butter(2,[a,c],'band',fs=SR,output='sos'),x); s=b(f*.8,f*1.5,rng.normal(size=n))*np.exp(-t*70)*1.6+np.sin(2*np.pi*f*t*(1-.8*t))*np.exp(-t*85)*.5+np.sin(2*np.pi*150*t)*np.exp(-t*45)*.45+b(2200,5200,rng.normal(size=n))*np.exp(-t*220)*.5
    e=np.zeros(n); d=int(.028*SR); e[d:]=s[:-d]*.35; o[int((k*.25+.02)*SR):][:n]+=(s+e)*(.9+.1*rng.random())
o*=.8/np.abs(o).max(); D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../play/surface/audio/hoof.mp3')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',D],input=(o*32767).astype('<i2').tobytes(),check=True); print(os.path.getsize(D))
