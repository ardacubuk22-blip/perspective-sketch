# the town by day: a breeze in the trees, birds left and right, steps far away. No notes, so it never argues with the music.
src=open('music.py').read(); a=src.index("# E minor to G"); b=src.index("rms=lambda"); c=src.index("T=["); d=src.index("def save("); e=src.index("st=[s*t/rms"); f=src.index("# ---------- places"); g=src.index("river=st2(")
exec(src[:a]+src[b:c]+src[d:e]+src[f:g])
wind=lambda c,s:shaped(band(110,420),c+s)*.06*np.clip(slow(c+s,.8,(1,2,3)),.15,3)+shaped(band(900,2400),c+s+9)*.011*np.clip(slow(c+s+1,1,(1,2,3,5)),0,3)
x=st2(lambda c:wind(c,220)*.42+shaped(band(1800,5200),c+230)*.0035*np.clip(slow(c+231,1,(1,2,3,5)),0,3))
for k in range(9):
    g=np.random.default_rng(340+k); b=np.zeros(N); at0=g.random()*18; base=g.uniform(2300,3900); v=g.uniform(.010,.026)
    for j in range(int(g.integers(2,7))):
        m=int(g.uniform(.07,.14)*SR); u=np.arange(m)/SR; w=np.sin(2*np.pi*(base*g.uniform(.9,1.12)*u+g.uniform(-9000,9000)*u*u))*np.sin(np.pi*np.arange(m)/m)**2*v; np.add.at(b,(int((at0+j*.17)*SR)+np.arange(m))%N,w)
    p=g.random(); x[0]+=b*(1-p); x[1]+=b*p
for k in range(16):
    g=np.random.default_rng(400+k); m=int(.13*SR); s=bp(g.normal(size=m),250,1500)*np.exp(-np.arange(m)/SR*40); w=fftconvolve(s,R*.4); w[:m]+=s; w=w/np.abs(w).max()*.028*(np.sin(np.pi*(k+.5)/16)); i=int((3+k*.55)*SR); p=.1+.8*k/16; q=(i+np.arange(len(w)))%N; np.add.at(x[0],q,w*(1-p)); np.add.at(x[1],q,w*p)
save('bed-town',x*1.5,'72k',.2,2)
