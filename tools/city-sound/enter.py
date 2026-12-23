# The sound of arriving in the city (surface-city-enter.js).
#   enter-draw: a pencil on paper and a harp that waits on D. 2 bars once, then 3 bars that can go round for as long as the city loads (the file holds them twice, so the tails are right).
#   enter-open: the moment the drawing opens: everything lands on G, birds, and a tail that makes room for bed-town.
import os; os.makedirs('out',exist_ok=True)
src=open('music.py').read(); a=src.index("# E minor to G"); b=src.index("rms=lambda"); c=src.index("T=["); d=src.index("def save("); e=src.index("st=[s*t/rms")
exec(src[:a]+src[b:c]+src[d:e])
B=.6; BAR=4*B; R1=[verb(2.8,5200),verb(2.8,5200)]
class Mix:
    def __init__(s,sec): s.n=int(sec*SR); s.d=np.zeros((2,s.n)); s.w=np.zeros((2,s.n))
    def add(s,x,t,pan=.5,v=1,wet=.35):
        i=int(t*SR); x=x[:max(0,s.n-i)]*v
        for c,g in ((0,np.cos(pan*np.pi/2)),(1,np.sin(pan*np.pi/2))): s.d[c,i:i+len(x)]+=x*g; s.w[c,i:i+len(x)]+=x*g*wet
    def out(s): return s.d+np.stack([fftconvolve(s.w[c],R1[c])[:s.n] for c in (0,1)])
def pencil(d,seed,lo=1700,hi=6500):
    g=np.random.default_rng(seed); m=int(d*SR); u=np.arange(m)/m; grain=1+.6*np.sin(2*np.pi*g.uniform(38,75)*np.arange(m)/SR+g.uniform(0,6)); return bp(g.normal(size=m),lo*g.uniform(.8,1.2),hi*g.uniform(.8,1.2))*np.sin(np.pi*u)**.6*grain
def bird(seed,v=.02):
    g=np.random.default_rng(seed); base=g.uniform(2300,3800); b=np.zeros(int(1.3*SR))
    for j in range(int(g.integers(3,7))):
        m=int(g.uniform(.07,.13)*SR); u=np.arange(m)/SR; w=np.sin(2*np.pi*(base*g.uniform(.9,1.12)*u+g.uniform(-9000,9000)*u*u))*np.sin(np.pi*np.arange(m)/m)**2*v; i=int(j*.16*SR); b[i:i+m]+=w
    return b
# ---------- drawing ----------
IN=2*BAR; LP=3*BAR; M=Mix(IN+2*LP+.3); g=np.random.default_rng(21)
t=.03
for d_,p in ((.55,.3),(.42,.62),(.34,.42)): M.add(pencil(d_,int(t*999),1500,5200),t,p,.17,.12); t+=d_+.09  # the horizon, then the first long lines
while t<IN+2*LP:
    d_=g.uniform(.06,.24); M.add(pencil(d_,int(t*999)),t,g.uniform(.2,.8),(.10 if t<IN else .055)*g.uniform(.6,1),.1); t+=d_+g.choice([.02,.04,.09,.2],p=[.4,.3,.2,.1])
for k,(m,q) in enumerate([(50,0),(57,1),(62,2),(64,3),(67,4),(69,4.5),(74,5),(76,5.5),(79,6),(81,6.5),(86,7),(88,7.5)]): M.add(pluck(m,.62+.02*k,.6),q*B,.35+.03*k,.55,.5)
M.add(bell(86,.4),4*B,.6,.35,.7); M.add(bow(38,2*BAR-.2,1,3),.2,.5,.34,.3)
CHR=[[62,67,69,74,79,81],[60,64,69,74,76,81],[62,66,72,74,78,81]] # G/D, Am7/D, D7: all of them lean towards G
for r in range(2):
    for i,ch in enumerate(CHR):
        t0=IN+r*LP+i*BAR
        for j,q in enumerate([0,1,2,3,4,5,4,3]): M.add(pluck(ch[q],.5+.22*(j==0),.6),t0+j*B/2+g.uniform(0,.008),.3+.07*q,.50,.5)
        for m in ch[:3]: M.add(lp(bow(m,BAR-.1,.5,3.4,(-.06,.05)),2600),t0,.5+.1*(m%3-1),.40,.5)
        M.add(bow(38,BAR-.1,1,3),t0,.5,.40,.3); M.add(felt(38,.6,1.2),t0,.5,.30,.4)
        for j,m in ((1.5,ch[4]+12),(3.5,ch[3]+12)): M.add(bell(m,.3),t0+j*B,.2+.6*(j>2),.26,.8)
x=M.out(); x*=.115/rms(x); x=np.tanh(x*1.1)/1.1; save('enter-draw',x,'80k',0,2); print('draw',round(x.shape[1]/SR,2),'loop',IN+LP,IN+2*LP,'peak',np.abs(x).max().round(2))
# ---------- opening ----------
M=Mix(9.0); H=.45 # everything lands here
u=np.arange(int(1.5*SR))/SR; sw=bp(rng.normal(size=len(u)),350,4200)*np.exp(-((u-H)/.26)**2)*np.where(u<H,1,.75); M.add(sw,0,.35,.16,.4); M.add(np.roll(sw,400),0,.65,.16,.4) # a wide wet brush
rb=bell(79,.5)[:int(H*SR)][::-1]; M.add(rb,0,.5,.4,.5)
n=int(1.6*SR); q=np.arange(n)/SR; M.add(np.sin(2*np.pi*(49*q+5*np.exp(-q*22)))*np.exp(-q*3.2)*np.minimum(1,q/.004),H,.5,.42,.25)
for m,v,p in ((31,.8,.5),(43,1,.5),(50,.7,.4),(55,.6,.6)): M.add(bow(m,3.6,v,4.5,(-.05,.05)),H-.12,p,.50,.4)
for m,p in ((59,.25),(62,.75),(67,.4),(69,.6),(74,.5)): M.add(lp(bow(m,3.9,.6,4,(-.07,0,.06)),3800),H-.1,p,.42,.6)
for j,m in enumerate([55,59,62,67,69,71,74,79,81,83,86,91]): M.add(pluck(m,.72,.75),H+j*.052,.2+.05*j,.62,.6)
for j,(m,s) in enumerate([(91,0),(86,.6),(95,1.2),(98,1.8)]): M.add(bell(m,.4),H+s,.3+.13*j,.40,.9)
for m,s,d_ in ((74,.6,1.0),(79,1.5,.55),(83,2.1,1.9)): M.add(flute(m,d_,.8),H+s,.56,.42,.8); M.add(felt(m,.6,1.6),H+s,.45,.30,.6)
for k,(s,p) in enumerate([(.9,.15),(1.7,.85),(2.6,.3),(3.4,.7),(4.6,.2)]): M.add(bird(900+k,.03),H+s,p,1,.35)
x=M.out(); x*=np.clip((9.0-np.arange(M.n)/SR)/3.2,0,1)**.8; x*=.80/np.abs(x).max(); x=np.tanh(x*1.35)/1.2; save('enter-open',x,'96k',0,2); print('open peak',np.abs(x).max().round(2),'rms 0.4-4s',rms(x[:,int(.4*SR):4*SR]).round(3))
