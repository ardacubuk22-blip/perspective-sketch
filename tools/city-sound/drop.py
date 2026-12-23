src=open('music.py').read(); a=src.index("# E minor to G"); b=src.index("rms=lambda"); c=src.index("T=["); d=src.index("def save("); e=src.index("st=[s*t/rms")
exec(src[:a]+src[b:c]+src[d:e])
n=int(.9*SR); t=np.arange(n)/SR; x=bell(76,.6)[:n]*np.exp(-t*2.2)+felt(64,.4,.5)[:n]*.5; x[-2000:]*=np.linspace(1,0,2000); save('drop',x/np.abs(x).max()*.6,'56k')
