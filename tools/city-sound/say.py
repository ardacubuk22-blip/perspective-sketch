import numpy as np, soundfile as sf, json, subprocess
from kokoro_onnx import Kokoro
from story import S
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); SR=24000; out={}
fix=lambda t:t.replace('Theo','Tayo').replace('Saint-Rémy','San Raymee')
def trim(a):
    i=np.where(np.abs(a)>0.008)[0]; return a[max(0,i[0]-600):i[-1]+2400]
for id,place,year,lines,clue in S:
    buf=[np.zeros(int(.35*SR))]; t=[]; n=.35
    for j,l in enumerate(lines+([clue] if clue else [])):
        a,_=k.create(fix(l),voice='bm_george',speed=0.92,lang='en-gb'); a=trim(a)
        if clue and j==len(lines): buf.append(np.zeros(int(.7*SR))); n+=.7
        t.append(round(n,2)); buf.append(a); g=.42; buf.append(np.zeros(int(g*SR))); n+=len(a)/SR+g
    a=np.concatenate(buf); a=a/np.abs(a).max()*.89; sf.write(f'out/{id}.wav',a,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{id}.wav','-af','highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,aecho=0.9:0.5:38|61:0.07|0.05,loudnorm=I=-17:TP=-1.5','-ar','44100','-ac','1','-b:a','64k',f'out/say-{id}.mp3'],check=True)
    out[id]=dict(t=t,len=round(n,2)); print(id,n,flush=True)
json.dump(out,open('out/times.json','w'))
