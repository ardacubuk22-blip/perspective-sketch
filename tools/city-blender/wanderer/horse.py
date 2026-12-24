"""The antlered horse: an original beast in turquoise and plum. y up, it walks along +z."""
from sdf import *
rng=np.random.default_rng(9); PI=math.pi
WHITE=(.80,.74,.76); PLUM=(.25,.13,.18); TURQ=(.36,.62,.55); FUR=(.93,.88,.88); GOLDC=(.86,.62,.26); MANE=(.66,.75,.75)
HIP=(.150,1.14,-.60); HK1=(.165,.76,-.50); HK2=(.165,.50,-.70); HFT=(.165,.10,-.665)     # hind: hip, stifle, hock, fetlock
SHO=(.150,1.05,.50); KN=(.150,.56,.545); FFT=(.150,.12,.545)                               # fore: elbow, knee, fetlock
BONES=[('body',-1,(0,1.18,0)),('neck1',0,(0,1.36,.60)),('neck2',1,(0,1.68,.80)),('head',2,(0,1.93,.93)),('tail1',0,(0,1.36,-.80)),('tail2',4,(0,1.12,-1.02))]
for s,n in((1,'L'),(-1,'R')): i=len(BONES); m=lambda p:(p[0]*s,p[1],p[2]); BONES+=[('fore'+n,0,m(SHO)),('fcan'+n,i,m(KN)),('fhoof'+n,i+1,m(FFT))]
for s,n in((1,'L'),(-1,'R')): i=len(BONES); m=lambda p:(p[0]*s,p[1],p[2]); BONES+=[('hind'+n,0,m(HIP)),('gask'+n,i,m(HK1)),('hcan'+n,i+1,m(HK2)),('hhoof'+n,i+2,m(HFT))]
def trunk(P):
    M=mir(P); b=U(ell(P,(0,1.17,-.02),(.265,.285,.60)),ell(M,(.075,1.21,-.56),(.20,.265,.30)),ell(M,(.07,1.14,.46),(.185,.290,.26)),ell(P,(0,1.36,.33),(.10,.115,.24)),k=.10)
    return U(b,cone(P,(0,1.24,.52),(0,1.62,.79),.195,.125),cone(P,(0,1.62,.79),(0,1.90,.915),.125,.095),k=.10)
def skull(P):
    M=mir(P); f=U(cone(P,(0,1.905,.945),(0,1.72,1.20),.092,.060),ell(P,(0,1.845,.985),(.074,.105,.10)),ell(P,(0,1.690,1.235),(.055,.060,.062)),k=.05); f=U(f,ell(M,(.040,1.80,1.01),(.040,.070,.075)),k=.04); f=U(f,ell(M,(.058,1.885,1.035),(.022,.020,.030),rot(.6)),k=.025); f=cut(f,ell(M,(.040,1.705,1.279),(.013,.020,.013),rot(.4,.3)),k=.012); f=cut(f,box(P,(0,1.655,1.262),(.07,.0025,.045),0,rot(.55)),k=.006); f=cut(f,ell(M,(.078,1.872,1.052),(.016,.015,.021)),k=.010)
    e=ell(M,(.062,2.035,.905),(.021,.075,.030),rot(-.15,.3,-.28)); e=cut(e,ell(M,(.068,2.045,.925),(.011,.060,.018),rot(-.15,.3,-.28)),k=.008); return U(f,e,k=.02)
def eyes(P): return ln(mir(P)-V(.0665,1.870,1.049))-.0165
def legs(P):
    M=mir(P); f=U(cone(M,(.135,1.12,.47),SHO,.125,.108),cone(M,SHO,(.150,.80,.52),.105,.066),cone(M,(.150,.80,.52),KN,.066,.052),k=.05); f=U(f,ell(M,KN,(.050,.062,.056)),k=.02); f=U(f,cone(M,(.150,.52,.545),(.150,.17,.545),.041,.036),ell(M,(.150,.125,.545),(.045,.045,.049)),cone(M,FFT,(.150,.055,.585),.040,.043),k=.025)
    h=U(ell(M,(.140,1.12,-.58),(.140,.25,.23)),cone(M,(.150,1.0,-.56),HK1,.155,.098),k=.08); h=U(h,cone(M,HK1,HK2,.095,.052),k=.05); h=U(h,ell(M,(.165,.515,-.715),(.045,.065,.055)),cone(M,HK2,(.165,.17,-.665),.046,.038),ell(M,(.165,.110,-.665),(.045,.045,.050)),cone(M,HFT,(.165,.055,-.625),.040,.043),k=.03); return np.minimum(f,h)
def hoof(P):
    M=mir(P); o=None
    for x,z in((.150,.602),(.165,-.608)): y=M[...,1]; q=np.maximum(np.hypot((M[...,0]-x),(M[...,2]-z+.35*(y-.04))/1.18)-(.066-.24*y),np.maximum(-y,y-.082+.25*(M[...,2]-z))); o=q if o is None else np.minimum(o,q)
    return o
def guards(P): # leather on the legs
    M=mir(P); f=both(cone(M,KN,(.150,.17,.545),.059,.050),np.maximum(M[...,1]-.50,.215-M[...,1])); h=both(cone(M,(.165,.47,-.697),(.165,.17,-.665),.060,.052),np.maximum(M[...,1]-.455,.215-M[...,1])); return np.minimum(f,h)
def guardgold(P):
    M=mir(P); o=None
    for a,b,ys in((KN,(.150,.17,.545),(.50,.355,.215)),((.165,.47,-.697),(.165,.17,-.665),(.455,.335,.215))):
        for y0 in ys: t=(a[1]-y0)/(a[1]-b[1]); c=V(*a)*(1-t)+V(*b)*t; q=torus(M,c,.060-.008*t,.0078); o=q if o is None else np.minimum(o,q)
    return o
def drape(P,z0,z1,y0,top,flare):
    """cloth hung over the back: an arch in section, open below"""
    y=P[...,1]; z=P[...,2]; x=P[...,0]; body=trunk(P)-.022; w=.292+flare*np.clip(1.18-y,0,1)+.018*np.sin(z*26+2*np.sin(y*5))*np.clip((1.12-y)*2.2,0,1); side=np.abs(x)-w; k=np.clip((y-1.06)/.18,0,1); k=k*k*(3-2*k); f=side*(1-k)+body*k
    return np.maximum(np.abs(f)-.010,np.maximum(np.maximum(z0-z,z-z1),np.maximum(y0(z)-y,y-top)))
yr=lambda z:.60+.10*np.clip((z+.45)/.3,0,1)+.02*np.sin(z*9); yf=lambda z:.74-.05*np.sin((z-.1)*5)
def cloth(P): return np.minimum(drape(P,-.90,-.16,yr,1.60,.22),drape(P,.12,.60,yf,1.42,.18))
def runner(P): return drape(P,-.18,.16,lambda z:.98+.03*np.cos(z*40),1.60,.10)
def bandof(P,lo,hi): return np.maximum(np.abs(trunk(P)-.034)-.010,np.maximum(lo-P[...,1],P[...,1]-hi))
def armour(P):
    M=mir(P); t=trunk(P); r=np.maximum(np.abs(t-.040)-.013,np.maximum(ln((P-V(0,1.40,-.62))/V(1,1,1.0))-.33,1.20-P[...,1])); c=np.maximum(np.abs(t-.046)-.014,ln((M-V(.235,1.12,.56))/V(1.2,1.1,.85))-.165); return np.minimum(r,c)
def armourgold(P):
    M=mir(P); t=trunk(P); r=np.hypot(t-.054,np.maximum(ln(P-V(0,1.40,-.62))-.33,1.20-P[...,1]))-.0115; c=np.hypot(t-.060,ln((M-V(.235,1.12,.56))/V(1.2,1.1,.85))-.165)-.011; g=np.hypot(t-.052,P[...,2]-.40+.10*(P[...,1]-1.1))-.010; return U(r,c,np.maximum(g,.88-P[...,1]))
def saddle(P):
    M=mir(P); t=trunk(P); seat=np.maximum(np.abs(t-.052)-.022,np.maximum(np.abs(P[...,2]-.02)-.25,1.30-P[...,1])); flap=np.maximum(np.abs(t-.048)-.012,np.hypot((P[...,2]-.05)/.155,(P[...,1]-1.24)/.27)*.155-.155); can=ell(P,(0,1.60,-.235),(.165,.105,.040),rot(-.35)); pom=ell(P,(0,1.585,.235),(.075,.075,.040),rot(.3)); return U(seat,flap,can,pom,k=.035)
def saddlegold(P):
    t=trunk(P); a=np.hypot(t-.062,np.hypot((P[...,2]-.05)/.155,(P[...,1]-1.24)/.27)*.155-.155)-.0085; q=(P-V(0,1.60,-.235))@rot(-.35); c=np.hypot(np.hypot(q[...,0]/.165,q[...,1]/.105)*.12-.12,q[...,2])-.013; M=mir(P); st=np.maximum(np.abs(np.hypot((M[...,2]-.06)/.060,(M[...,1]-.795)/.078)*.065-.065)-.008,np.abs(M[...,0]-.372)-.017); tr=box(M,(.372,.728,.06),(.026,.009,.058),.004); return np.minimum(np.minimum(a,np.maximum(c,1.50-P[...,1])),np.minimum(st,tr))
def leather(P):
    M=mir(P); s=box(M,(.350,1.0,.06),(.0045,.135,.020),.002,rot(0,0,.09)); t=trunk(P); g=np.maximum(np.abs(t-.028)-.008,np.minimum(np.abs(P[...,2]-.06)-.03,np.abs(P[...,2]-.18)-.018)); g=np.maximum(g,P[...,1]-1.02); br=np.maximum(np.abs(t-.040)-.009,np.maximum(np.abs(P[...,1]-1.10+.12*(P[...,2]-.5))-.026,.50-P[...,2])); return np.minimum(np.minimum(s,g),br)
def mask(P): s=skull(P); M=mir(P); q=(P-V(0,1.80,1.09))@rot(-.62); lim=np.maximum(np.abs(q[...,0])-.052-.18*np.clip(q[...,1],-.1,.12),np.abs(q[...,1]-.015)-.125); return np.maximum(np.abs(s-.012)-.007,np.maximum(lim,-(P[...,2]-.98)))
def bridle(P):
    s=skull(P); M=mir(P); a=np.abs((P[...,1]-1.735)*.80+(P[...,2]-1.165)*-.60); a=np.maximum(np.abs(s-.008)-.007,a-.013); b=np.maximum(np.abs(s-.008)-.007,np.abs((M[...,2]-1.0)+.35*(M[...,1]-1.85))-.012); b=np.maximum(b,P[...,1]-1.97); r=path(M,[(.066,1.715,1.17),(.13,1.50,1.10),(.17,1.36,.90),(.12,1.52,.42),(.03,1.62,.27)],[.0085]*5); return np.minimum(np.minimum(a,b),r)
def headgold(P):
    s=skull(P); q=(P-V(0,1.80,1.09))@rot(-.62); lim=np.maximum(np.abs(q[...,0])-.052-.18*np.clip(q[...,1],-.1,.12),np.abs(q[...,1]-.015)-.125); g=np.maximum(np.hypot(s-.018,lim)-.0065,.99-P[...,2]); M=mir(P); ring=torus(M,(.070,1.712,1.168),.019,.0055,rot(0,0,1.57)); base=cone(M,(.050,2.00,.955),(.068,2.075,.945),.026,.022)+.002*np.sin(M[...,1]*220); return np.minimum(np.minimum(g,ring),base)
def gem(P): q=(P-V(0,1.900,1.082))@rot(-.62); return (np.abs(q[...,0])/.021+np.abs(q[...,1])/.034+np.abs(q[...,2])/.022-1)*.016
def bells(P): M=mir(P); b=U(ell(M,(.040,.965,.790),(.030,.036,.030)),cone(M,(.040,.945,.792),(.040,.925,.794),.034,.037),k=.01); return b
def furtrim():
    L=[]
    def line(f,ts,r): p=np.array([f(t) for t in ts]); L.append((p,np.full(len(p),r)))
    X=lambda y,z,fl:.292+fl*max(0,1.18-y)+.018*math.sin(z*26+2*math.sin(y*5))*max(0,min(1,(1.12-y)*2.2))
    for s in(1,-1):
        a=lambda t:(lambda z:(s*X(yr(z),z,.22),float(yr(z)),z))(-.90+.74*t); line(a,np.linspace(0,1,30),.036)
        for z in(-.90,-.16): line(lambda t:(lambda y:(s*X(y,z,.22) if y<1.12 else s*(X(1.12,z,.22)-(y-1.12)*.25),y,z))(float(yr(z))+t*(1.22-float(yr(z)))),np.linspace(0,1,18),.032)
        b=lambda t:(lambda z:(s*X(yf(z),z,.18),float(yf(z)),z))(.12+.48*t); line(b,np.linspace(0,1,22),.034); line(lambda t:(lambda y:(s*X(y,.60,.18),y,.60))(float(yf(.60))+t*(1.10-float(yf(.60)))),np.linspace(0,1,12),.032)
    out=[]
    for p,r in L: # shaggy: many short curls round the line
        n=int(np.linalg.norm(np.diff(p,axis=0),axis=1).sum()/.0125); q=np.stack([np.interp(np.linspace(0,1,n),np.linspace(0,1,len(p)),p[:,i]) for i in range(3)],1); out.append((p,r*.80))
        for c in q:
            for _ in range(1): d=rng.normal(size=3); d/=np.linalg.norm(d); o=c+d*r[0]*.62; e=d*.5+rng.normal(size=3)*.45+[0,-.35,0]; out.append((np.array([o,o+e*.018,o+e*.034]),np.array([.0125,.011,.003])))
    return tubes(out,5)
def antlers():
    L=[]
    for s in(1,-1):
        m=lambda q:np.array([[a*s,b,c] for a,b,c in q]); j=lambda:rng.normal(size=3)*.012
        B=bez(m([(.066,2.06,.945),(.13,2.22,.86),(.34,2.30,.66),(.30,2.62,.62),(.36,2.80,.74)]),22); r=np.interp(np.linspace(0,1,22),[0,.15,.6,1],[.026,.024,.019,.003]); L.append((B,r,0,1.))
        for i,dv,l in((3,(.05,.20,.30),.26),(8,(.22,.24,-.06),.30),(12,(-.05,.30,.20),.30),(15,(.22,.16,-.12),.24),(18,(-.12,.18,.02),.18)):
            o=B[i]; dv=np.array(dv)*[s,1,1]; dv/=np.linalg.norm(dv); u=np.array([0,1,0]); p=bez([o,o+dv*l*.55+j(),o+dv*l*.75+u*l*.35+j(),o+dv*l*.62+u*l*.85+j()],12); L.append((p,np.interp(np.linspace(0,1,12),[0,.5,1],[r[i]*.88,.012,.002]),i/22,1.))
    v,n,t=tubes([(p,r) for p,r,_,_ in L],8); c=[]
    for p,r,a,_ in L: q=np.linspace(0,1,len(p)); c.append(np.repeat(np.clip((q*(1-a*.3)+a*.3-.30)/.60,0,1),8))
    c=np.concatenate(c)[:,None]; return v,n,t,np.array([.90,.74,.63])*(1-c)+np.array([.42,.78,.76])*c
def locks(roots,n,make,seg=9,rad=.0135):
    L=[]
    for i in range(n): p,k=make(i,n); L.append((bez(p,seg),np.interp(np.linspace(0,1,seg),[0,.25,.7,1],[.6,1,.75,.10])*rad*k))
    v,nn,t=tubes(L,5); c=np.repeat(np.concatenate([np.full(seg,rng.uniform(.80,1.12)) for _ in L]),5)[:,None]; g=np.array(MANE)*c; return v,nn,t,np.clip(g,0,1)
CR=np.array([(0,2.00,.93),(0,1.86,.80),(0,1.70,.68),(0,1.56,.56),(0,1.48,.42)])
def mane(i,n):
    u=rng.random(); q=np.array([np.interp(u*4,range(5),CR[:,k]) for k in range(3)]); s=1 if rng.random()<.60 else -1; l=.30+.26*rng.random(); w=rng.normal(size=3)*.05; o=np.array([s*1.,0,0]); return [q+[s*.01,-.01,.0],q+o*.13+[0,.07,-.06]+w,q+o*.21+[0,-.12,-.14]+w*1.5,q+o*.20+[0,-l*.8,-.12]+w*2,q+o*(.25+.05*rng.normal())+[0,-l,-.24-.12*rng.random()]+w*2,q+o*.24+[0,-l-.02,-.34-.14*rng.random()]+w*3],rng.uniform(.8,1.35)
def forelock(i,n): a=rng.normal()*.05; return [(a*.3,2.01,.965),(a,2.03,1.06),(a*1.4,1.93,1.13),(a*1.7+rng.normal()*.02,1.83,1.15)],.8
def tail(i,n):
    a=rng.uniform(0,2*PI); r=.05*math.sqrt(rng.random()); w=rng.normal(size=3)*[.055,.03,.05]; e=np.array([math.cos(a),0,math.sin(a)]); l=rng.uniform(.72,1.02); b=np.array([0,1.40,-.86])+e*r*.6; return [b,b+[0,.13,-.12]+w*.4,b+[0,.10,-.30]+e*.08+w,b+[0,-.28,-.36]+e*.13+w*1.6,b+[w[0]*2,-l*.60,-.10]+e*.15+w*2,b+[-w[0]*3,-l*.85,-.42]+e*.12+w*2,b+[0,-l,-.24]+e*.10+w*3],rng.uniform(.9,1.6)
def tailband(P): return cone(P,(0,1.36,-.80),(0,1.44,-.89),.062,.056)-.003*np.sin(P[...,1]*160)
def flowers():
    vs,ns,ts,cs=[],[],[],[]; o=0
    for c,f,R in(((0,1.10,.765),(0,.15,1),.115),((.098,1.965,1.005),(.9,.25,.45),.070),((-.098,1.965,1.005),(-.9,.25,.45),.070)):
        f=np.array(f,float); f/=np.linalg.norm(f); a=np.cross([0,1,0],f); a/=np.linalg.norm(a); b=np.cross(f,a)
        for ring,(n,k,l,col) in enumerate(((9,1.15,-.012,(.55,.40,.16)),(6,1.0,0,(.40,.68,.62)),(6,.68,.016,(.58,.80,.74)))):
            for i in range(n):
                an=(i+ring*.5)*2*PI/n; d=a*math.cos(an)+b*math.sin(an); s=np.cross(f,d); L=R*k; wd=L*(.30 if ring else .10); u=np.linspace(0,1,7); pr=np.sin(PI*np.minimum(u*1.0,1)**.8)*wd; ct=np.array(c)[None]+d*(u*L)[:,None]+f*(l+.22*L*np.sin(u*2.2))[:,None]; q=np.concatenate([ct-s*pr[:,None]+f*.006,ct,ct+s*pr[:,None]+f*.006]); nn=np.tile(f*.9+d*.3,(21,1)); nn[:7]-=s*.4; nn[14:]+=s*.4; vs.append(q); ns.append(nn/np.linalg.norm(nn,axis=1,keepdims=True)); cs.append(np.array(col)*np.concatenate([np.full(7,1.),np.full(7,.72),np.full(7,1.)])[:,None])
                for r in(0,7):
                    for j in range(6): A,B,C_,D=o+r+j,o+r+j+1,o+r+8+j,o+r+7+j; ts.extend([(A,B,C_),(A,C_,D)])
                o+=21
    return [np.concatenate(x).astype(F) for x in(vs,ns)]+[np.array(ts),np.concatenate(cs)]
def hearts(P): M=mir(P); return np.minimum(ell(P,(0,1.105,.795),(.017,.017,.012)),ell(M,(.118,1.970,1.015),(.011,.011,.011)))
B=(-.46,.0,-1.0),(.46,1.75,1.1)
P_=[('trunk',8,WHITE,trunk,(-.32,.82,-.92),(.32,2.02,1.06),.016,5000),('skull',8,WHITE,skull,(-.13,1.60,.82),(.13,2.13,1.32),.0055,4600),('eyes',5,(1,1,1),eyes,(-.09,1.85,1.03),(.09,1.89,1.07),.004,300),('legs',8,WHITE,legs,(-.34,.02,-.88),(.34,1.38,.66),.013,7500),('hoof',6,(.24,.14,.15),hoof,(-.25,-.01,-.72),(.25,.10,.72),.007,1500),
 ('guards',1,PLUM,guards,(-.24,.20,-.78),(.24,.52,.62),.008,1700),('guardgold',6,GOLDC,guardgold,(-.24,.20,-.78),(.24,.52,.62),.0055,2200),
 ('cloth',9,TURQ,cloth,(-.47,.55,-.93),(.47,1.55,.63),.0095,7000),('runner',9,(.30,.55,.49),runner,(-.40,.92,-.20),(.40,1.56,.18),.0095,2600),('armour',10,PLUM,armour,(-.40,.90,-.97),(.40,1.60,.84),.010,2600),('armourgold',6,GOLDC,armourgold,(-.40,.84,-.99),(.40,1.62,.86),.0075,3000),
 ('saddle',1,(.27,.13,.15),saddle,(-.38,.93,-.32),(.38,1.74,.33),.009,4200),('saddlegold',6,GOLDC,saddlegold,(-.42,.70,-.33),(.42,1.74,.24),.0062,3200),('leather',1,(.22,.12,.11),leather,(-.40,.80,-.02),(.40,1.24,.84),.007,2600),
 ('mask',10,PLUM,mask,(-.12,1.62,.95),(.12,2.0,1.30),.005,2300),('bridle',1,(.20,.11,.10),bridle,(-.20,1.33,.22),(.20,1.99,1.27),.0066,2600),('headgold',6,GOLDC,headgold,(-.12,1.62,.90),(.12,2.10,1.30),.0045,2600),('gem',11,(.80,.06,.10),gem,(-.03,1.86,1.05),(.03,1.94,1.11),.004,160),('bells',6,GOLDC,bells,(-.09,.88,.74),(.09,1.02,.84),.005,700),('tailband',6,GOLDC,tailband,(-.08,1.28,-.98),(.08,1.53,-.72),.007,500),('hearts',6,GOLDC,hearts,(-.14,1.08,.77),(.14,1.99,1.04),.004,300)]
def weights(v,name):
    n=len(v); W=np.zeros((n,len(BONES)),F); I={b[0]:i for i,b in enumerate(BONES)}; x,y,z=v.T; st=lambda a,b,q:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1)); r=np.arange(n); L=x>=0
    if name in('legs','hoof','guards','guardgold'):
        f=z>0; a=np.where(f,np.where(L,I['foreL'],I['foreR']),np.where(L,I['hindL'],I['hindR']))
        k1=np.where(f,st(.62,.50,y),st(.84,.68,y)); k2=np.where(f,st(.15,.09,y),st(.56,.45,y)); k3=np.where(f,0,st(.14,.085,y)); top=np.where(f,st(1.10,.92,y),st(1.24,.98,y))
        if name!='legs': top=np.ones(n)
        W[:,0]=1-top; W[r,a]+=top*(1-k1); W[r,a+1]+=top*k1*(1-k2); W[r,a+2]+=top*k1*k2*(1-k3); h=~f; W[r[h],a[h]+3]+=(top*k1*k2*k3)[h]; return W
    s=(np.stack([y,z],1)-[1.30,.55])@(np.array([.63,.38])/np.linalg.norm([.63,.38]))   # how far up the neck
    if name in('tail','tailband'): k=st(1.22,1.0,y); W[:,4]=1-k; W[:,5]=k; return W
    if name in('skull','eyes','mask','headgold','gem','forelock','antlers'): W[:,3]=1; k=st(.74,.62,s)*(z<.93); W[:,3]-=k; W[:,2]=k; return W
    if name in('trunk','mane','bridle'):
        a=st(.05,.28,s)*(z>.30); b=st(.34,.52,s)*(z>.30); c=st(.62,.76,s)*(z>.80); W[:,0]=1-a; W[:,1]=a*(1-b); W[:,2]=a*b*(1-c); W[:,3]=a*b*c; return W
    if name in('flowers','hearts'): h=y>1.6; W[h,3]=1; W[~h,0]=1; return W
    W[:,0]=1; return W
def build():
    out=[]
    for nm,k,c,f,lo,hi,s,t in P_: v,n,tr=skin(f,lo,hi,s,t); out.append((nm,k,c,v,n,tr,weights(v,nm)))
    for nm,k,q in(('mane',7,locks(None,105,mane,10,.0165)),('forelock',7,locks(None,12,forelock,7,.012)),('tail',7,locks(None,110,tail,12,.0175)),('antlers',12,antlers()),('flowers',2,flowers())): v,n,t,c=q; out.append((nm,k,c,v,n,t,weights(v,nm)))
    v,n,t=furtrim(); out.append(('fur',13,FUR,v,n,t,weights(v,'fur'))); return out
