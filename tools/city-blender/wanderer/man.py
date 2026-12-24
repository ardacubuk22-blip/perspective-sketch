"""The wanderer: an original figure (green hood, ochre coat, basket). y up, he looks along +z, arms a little away from the body."""
from sdf import *
rng=np.random.default_rng(4); PI=math.pi
BONES=[('hips',-1,(0,.95,0)),('spine',0,(0,1.10,0)),('chest',1,(0,1.27,0)),('neck',2,(0,1.50,-.01)),('head',3,(0,1.57,.01))]
sa,ca=math.sin(.62),math.cos(.62); SH=(.185,1.42,-.005); EL=(SH[0]+.285*sa,SH[1]-.285*ca,-.01); WR=(EL[0]+.255*sa,EL[1]-.255*ca,.02)
for s,n in((1,'L'),(-1,'R')): i=len(BONES); m=lambda p:(p[0]*s,p[1],p[2]); BONES+=[('arm'+n,2,m(SH)),('fore'+n,i,m(EL)),('hand'+n,i+1,m(WR))]
for s,n in((1,'L'),(-1,'R')): i=len(BONES); BONES+=[('leg'+n,0,(.10*s,.90,0)),('shin'+n,i,(.112*s,.49,.01)),('foot'+n,i+1,(.12*s,.085,-.015))]
ix=lambda a,x,y:np.interp(x,a,y)
nz=lambda P,f,s=0:np.sin(P[...,0]*f+1.3*np.sin(P[...,1]*f*.7+s))*np.sin(P[...,1]*f*1.1+1.1*np.sin(P[...,2]*f*.8+s*2))*np.sin(P[...,2]*f+s)
def tor(P,ys,ax,az,cz,g=0,fold=0,nf=9):
    y=P[...,1]; a=ix(ys,y,ax)+g; b=ix(ys,y,az)+g; x=P[...,0]; z=P[...,2]-ix(ys,y,cz); th=np.arctan2(x,z); w=1+fold*np.clip((1.0-y)/.35,0,1)*np.sin(nf*th+2*np.sin(2*th)); return (np.hypot(x/a,z/b)-w)*np.minimum(a,b)
YS=[.60,.80,.99,1.05,1.12,1.25,1.38,1.46,1.52]; AX=[.255,.215,.158,.148,.158,.180,.185,.125,.06]; AZ=[.215,.175,.122,.110,.118,.130,.122,.085,.055]; CZ=[0,0,0,0,.004,.006,-.004,-.012,-.012]
def coat(P):
    M=mir(P); y=P[...,1]; th=np.arctan2(P[...,0],P[...,2]); hem=.605+.012*np.sin(th*7)+.010*np.sin(th*17+1)+.006*np.sin(th*41); d=both(tor(P,YS,AX,AZ,CZ,0,.055),np.maximum(hem-y,y-1.47)); d=d+.004*nz(P,34)-.010*np.exp(-((y-1.09)/.035)**2)*(.5+.5*np.sin(th*13))
    d=cut(d,both(np.abs(P[...,0]-.012)-.004-.05*np.clip(.93-y,0,1),np.maximum(y-.96,.02-P[...,2])),k=.012)      # the slit in front
    A=V(*SH); D=V(*EL)-A; D/=ln(D); t=(M-A)@D; t2=(M-V(*EL))@D; wr=.0075*np.sin(t*120+4*M[...,2]*9)*np.clip((t-.13)/.12,0,1); sl=U(cone(M,SH,EL,.076,.063),cone(M,EL,(EL[0]+.13*sa,EL[1]-.13*ca,.006),.064,.060),k=.02)+wr
    return U(d,sl,k=.035)
def cape(P):
    y=P[...,1]; x=P[...,0]; z=P[...,2]; th=np.arctan2(x,z); ys=[1.17,1.25,1.34,1.42,1.47,1.53]; a=ix(ys,y,[.300,.288,.262,.215,.150,.085]); b=ix(ys,y,[.205,.195,.175,.142,.110,.085]); r=(np.hypot(x/a,(z+.010)/b)-1-.03*np.sin(th*8+1)*np.clip((1.36-y)/.15,0,1))*np.minimum(a,b); hem=1.205+.022*np.cos(th*2)-.030*np.exp(-(np.abs(th)-.42)**2/.03)+.009*np.sin(th*13)+.005*np.sin(th*31); d=np.maximum(np.abs(r+.012)-.0125,np.maximum(hem-y,y-1.50))+.003*nz(P,40,2)
    M=mir(P); D=V(*EL)-V(*SH); D/=ln(D); e=V(*SH)+D*.150; sh=cone(M,(SH[0]-.03,SH[1]+.012,SH[2]),e,.099,.110); sh=np.maximum(np.abs(sh+.012)-.0125,np.maximum((M-V(*SH))@D-.135-.008*np.sin(np.arctan2(M[...,2],M[...,1]-1.4)*7),.02-M[...,0])); d=U(d,sh,k=.045)
    d=cut(d,both(np.abs(x)-.012-.30*np.clip(1.47-y,0,1),.0-z),k=.01)
    h=torus(P,(0,1.485,-.035),.112,.036,rot(.42),(1,1,1.02))+.010*np.sin(th*6)*(z<.05); pouch=ell(P,(0,1.42,-.165),(.135,.110,.070),rot(-.25)); pouch=cut(pouch,ell(P,(0,1.53,-.12),(.10,.07,.07)),k=.03); return U(d,U(h,pouch,k=.05),k=.022)
def shirt(P): M=mir(P); a=V(EL[0]+.105*sa,EL[1]-.105*ca,.004); b=V(EL[0]+.158*sa,EL[1]-.158*ca,.010); return U(cone(M,a,b,.050,.047)+.003*np.sin(M[...,1]*260),both(torus(P,(0,1.475,.012),.066,.016,rot(.30)),1.42-P[...,1]))
def wraps(P):
    M=mir(P); a=V(EL[0]+.15*sa,EL[1]-.15*ca,.010); b=V(EL[0]+.245*sa,EL[1]-.245*ca,.018); D=(b-a)/ln(b-a); t=(M-a)@D; return both(cone(M,a,b,.046,.043)-.0035*np.abs(np.sin(t*95+M[...,0]*14)),np.maximum(-t-.008,t-.106))
def head(P):
    M=mir(P); c=1.665; f=U(ell(P,(0,c+.028,-.012),(.076,.098,.095)),ell(P,(0,c-.040,.022),(.056,.072,.066)),ell(P,(0,c-.088,.052),(.030,.024,.026)),k=.035)     # skull, face, chin
    f=U(f,ell(M,(.040,c-.022,.052),(.026,.022,.026)),k=.022); f=U(f,ell(M,(.030,c+.030,.073),(.028,.010,.013),rot(0,.3,-.12)),k=.014); f=cut(f,ell(M,(.033,c+.010,.093),(.017,.011,.016)),k=.012)
    f=U(f,path(P,[(0,c+.024,.080),(0,c-.004,.098),(0,c-.020,.107)],[.008,.0095,.0135]),k=.011); f=U(f,ell(M,(.013,c-.022,.095),(.009,.008,.010)),k=.007)
    f=U(f,ell(P,(0,c-.050,.083),(.026,.0065,.011)),ell(P,(0,c-.0615,.081),(.021,.0065,.011)),k=.007); f=cut(f,ell(P,(0,c-.0555,.096),(.027,.0016,.010),rot(0,0,.06)),k=.003)
    lid=both(ln(M-V(.033,c+.0105,.077))-.0168,-(M[...,1]-c-.0178+.25*np.abs(M[...,0]-.033))); f=U(f,lid,k=.004); lid2=both(ln(M-V(.033,c+.0105,.077))-.0160,M[...,1]-c-.0022); f=U(f,lid2,k=.004)
    E=rot(0,.55,-.16); e=ell(M,(.086,c+.002,-.012),(.010,.036,.022),E); e=cut(e,ell(M,(.094,c+.004,-.004),(.008,.024,.013),E),k=.006); f=U(f,e,k=.008)
    return U(f,cone(P,(0,1.46,-.012),(0,1.60,.0),.050,.047),k=.03)
def eyes(P): return ln(mir(P)-V(.033,1.6755,.077))-.0150
def hand(P):
    M=mir(P); D=V(sa,-ca,.05); D/=ln(D); Wd=V(0,0,1.); w=V(*WR); up=np.cross(D,Wd); q=lambda a,b,c:tuple(w+D*a+Wd*b+up*c); R=np.stack([D,Wd,up],1).astype(F); h=box(M,q(.045,.002,0),(.045,.036,.014),.013,R); h=U(h,cone(M,q(-.03,0,0),q(.02,0,0),.024,.026),k=.02)
    for i,(o,l) in enumerate(((.030,.070),(.011,.078),(-.009,.072),(-.027,.056))): h=U(h,path(M,[q(.082,o,0),q(.082+l*.5,o*1.12,.010),q(.082+l*.9,o*1.15,.034)],[.0100,.0092,.0076]),k=.007)
    return U(h,path(M,[q(.015,.028,.004),q(.048,.060,.014),q(.078,.064,.028)],[.013,.0112,.0088]),k=.012)
def trousers(P): M=mir(P); return U(cone(M,(.085,.92,0),(.112,.49,.012),.078,.078)+.006*nz(M,38,1),ell(M,(.112,.475,.018),(.084,.060,.086))+.005*np.sin(M[...,1]*140+M[...,0]*30),k=.03)
def boots(P):
    M=mir(P); y=M[...,1]; g=cone(M,(.113,.415,.008),(.120,.13,-.012),.072,.055)+.0045*np.sin(y*85+3*np.sin(M[...,0]*30))*np.sin(M[...,2]*30+1); g=both(g,y-.435+.008*np.sin(np.arctan2(M[...,0]-.113,M[...,2])*5)); Q=rot(0,.20); fo=U(ell(M,(.121,.060,-.028),(.050,.058,.056),Q),ell(M,(.140,.046,.085),(.050,.044,.090),Q),ell(M,(.150,.046,.128),(.047,.041,.052),Q),ell(M,(.132,.088,.035),(.043,.050,.075),rot(.45,.20)),k=.045)-.002*np.sin(M[...,2]*150); return both(U(g,fo,k=.03),.018-y)
def sole(P): M=mir(P); Q=rot(0,.20); f=U(ell(M,(.121,.03,-.028),(.053,.06,.062),Q),ell(M,(.142,.03,.095),(.053,.06,.106),Q),k=.02); return both(f,np.maximum(-M[...,1]+.001,M[...,1]-.024))
def straps(P):
    M=mir(P); o=None
    for y0 in(.375,.235): r=np.interp(y0,[.13,.415],[.055,.072])+.006; c=np.interp(y0,[.13,.415],[.120,.113]); d=np.maximum(np.abs(np.hypot(M[...,0]-c,M[...,2]+.002)-r)-.004,np.abs(M[...,1]-y0-.1*(M[...,2]))-.011); o=d if o is None else np.minimum(o,d)
    return np.minimum(o,np.minimum(both(np.abs(tor(P,YS,AX,AZ,CZ,.009))-.0055,np.abs(P[...,1]-1.045-.05*P[...,0])-.021),box(P,(.020,.915,.150),(.016,.115,.004),.003,rot(-.20,0,.05))))
def metal(P):
    M=mir(P); b=box(P,(.005,1.045,.128),(.029,.029,.006),.004); b=cut(b,box(P,(.005,1.045,.128),(.019,.019,.02))); b=U(b,box(P,(.010,1.045,.134),(.022,.0035,.003),.002))
    for y0 in(.375,.235): r=np.interp(y0,[.13,.415],[.055,.072])+.013; c=np.interp(y0,[.13,.415],[.120,.113]); q=box(M,(c+r*.92,y0+.01,.03),(.004,.015,.013),.003); b=U(b,cut(q,box(M,(c+r*.92,y0+.01,.03),(.02,.008,.007))))
    return b
def basket(P): R=rot(0,.55,-.06); q=box(P,(.205,.955,.115),(.060,.056,.050),.012,R)-.0025*np.sin(P[...,1]*260); return q
def basketbits(P):
    R=rot(0,.55,-.06); c=V(.205,.955,.115); q=(P-c)@R; o=np.maximum(np.maximum(np.abs(q[...,0])-.040,np.abs(q[...,1]+.004)-.034),np.abs(q[...,2]-.050)-.007); o=cut(o,np.maximum(np.maximum(np.abs(q[...,0])-.030,np.abs(q[...,1]+.004)-.024),np.maximum(-q[...,2]+.035,.0045-np.abs((q[...,0]+.1)%.013-.0065)))); return U(o,path(P,[(.150,1.055,.085),(.185,1.030,.118),(.232,1.022,.120),(.250,.985,.090)],[.008]*4))
def laces(P):
    o=None
    for i,y0 in enumerate((1.33,1.27,1.21,1.15)): q=cone(P,(-.022,y0,.140),(.028,y0-.002,.140),.0045); o=q if o is None else np.minimum(o,q)
    for s in(1,-1): o=U(o,path(P,[(0,1.425,.110),(.028*s,1.440,.125),(.040*s,1.415,.140),(.008*s,1.418,.128)],[.004]*4),path(P,[(0,1.42,.118),(.014*s,1.37,.152),(.026*s,1.29,.160)],[.0042,.0038,.0036]))
    return o
def hair():
    L=[]; c=np.array([0,1.688,-.014])
    for i in range(330):
        u=rng.random(); th=rng.uniform(-PI,PI); front=abs(th)<.95; y=1-u*(.52 if front else 1.38 if abs(th)>1.75 else .78); r=math.sqrt(max(0,1-y*y)); d=np.array([math.sin(th)*r,y,math.cos(th)*r]); p=c+d*[.079,.092,.097]; dn=np.array([0,-1,0]); tn=dn-d*(dn@d); tn/=np.linalg.norm(tn)+1e-6; sw=np.cross(d,tn)*rng.normal()*.42; l=(.040+.030*rng.random())*(1.0 if not front else .62); p1=p+d*.013+(tn+sw)*l*.45; p2=p+d*(.004+.008*rng.random())+(tn+sw*1.3)*l; p2=(lambda q:(np.array([0,1.688,-.014])+q/max(1e-6,np.linalg.norm(q/[.086,.099,.104]))*max(1.0,np.linalg.norm(q/[.086,.099,.104]))) if q[1]>-.05 else np.array([0,1.688,-.014])+q)(p2-np.array([0,1.688,-.014])); p3=p2+(tn*.5+sw*.5+d*rng.normal()*.35)*l*.35
        L.append((bez([p-d*.006,p1,p2,p3],6),np.array([.0105,.0125,.0115,.0085,.0050,.0012])*(.8+.3*rng.random())))
    return tubes(L,5)
def haircap(P): c=1.688; q=ell(P,(0,c,-.016),(.081,.095,.099)); th=np.abs(np.arctan2(P[...,0],P[...,2]+.016)); low=np.interp(th,[0,.8,1.3,1.9,PI],[c+.050,c+.035,c-.015,c-.075,c-.085]); return np.maximum(q,low-P[...,1])
W={}
P_=[ # name, kind, colour, surface, box, step, triangles
 ('coat',2,(.62,.45,.19),coat,(-.62,.56,-.27),(.62,1.52,.27),.0085,9000),('cape',2,(.24,.30,.19),cape,(-.40,1.14,-.27),(.40,1.60,.24),.007,7500),('shirt',2,(.72,.67,.55),shirt,(-.52,1.0,-.10),(.52,1.53,.11),.006,1100),
 ('wraps',1,(.27,.17,.12),wraps,(-.57,.92,-.07),(.57,1.16,.09),.006,1500),('head',4,(.76,.54,.43),head,(-.115,1.46,-.125),(.115,1.80,.13),.0036,7000),('eyes',5,(1,1,1),eyes,(-.052,1.655,.058),(.052,1.695,.096),.003,500),
 ('hand',4,(.78,.52,.41),hand,(-.68,.80,-.07),(.68,1.06,.13),.0045,3800),('trousers',2,(.24,.20,.15),trousers,(-.22,.40,-.12),(.22,.98,.13),.010,1700),('boots',1,(.33,.21,.14),boots,(-.24,.0,-.11),(.24,.46,.21),.0065,4200),('sole',1,(.16,.12,.10),sole,(-.24,-.004,-.11),(.24,.03,.22),.007,700),
 ('straps',1,(.26,.13,.10),straps,(-.23,.77,-.16),(.23,1.09,.20),.006,1700),('straps',1,(.26,.13,.10),straps,(-.21,.21,-.09),(.21,.40,.09),.006,1300),('metal',6,(.80,.68,.44),metal,(-.05,1.0,.10),(.05,1.09,.15),.0035,500),('metal',6,(.80,.68,.44),metal,(-.22,.21,.0),(.22,.41,.06),.0035,700),
 ('basket',3,(.66,.50,.28),basket,(.10,.87,.02),(.31,1.03,.21),.006,1300),('bits',1,(.45,.29,.17),basketbits,(.12,.88,.05),(.30,1.08,.20),.0038,1500),('laces',1,(.40,.25,.14),laces,(-.06,1.13,.09),(.06,1.46,.175),.0036,1300),('haircap',7,(.33,.22,.11),haircap,(-.10,1.58,-.13),(.10,1.80,.10),.007,1000)]
def weights(v,name):
    n=len(v); W=np.zeros((n,len(BONES)),F); I={b[0]:i for i,b in enumerate(BONES)}; x,y=v[:,0],v[:,1]; S=np.where(x>=0,0,1); st=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1)); r=np.arange(n)
    if name in('head','eyes','hair','haircap'): k=st(1.50,1.59,y); W[:,I['head']]=k; W[:,I['neck']]=1-k; return W
    if name in('basket','bits','straps','metal') and y.mean()>.6: W[:,0]=1-st(1.0,1.12,y); W[:,1]=st(1.0,1.12,y); return W
    if name in('trousers','boots','sole','straps','metal'):
        k=st(.44,.55,y); f=st(.15,.075,y); L=[I['legL'],I['legR']]
        for s in(0,1): m=S==s; h=st(.98,.86,y)[m]; W[m,L[s]]=k[m]*h; W[m,0]=k[m]*(1-h); W[m,L[s]+1]=(1-k[m])*(1-f[m]); W[m,L[s]+2]=(1-k[m])*f[m]
        return W
    if name=='cape': k=st(1.44,1.53,y); W[:,2]=1-k; W[:,3]=k; a=.55*st(.15,.29,np.abs(x))*st(1.45,1.30,y); W[:,2]*=1-a; W[r,np.where(S==0,I['armL'],I['armR'])]=a*(1-k); W[:,2]=1-W.sum(1)+W[:,2]; return W
    M=np.abs(v*[1,0,0])+v*[0,1,1]; D=np.array(EL)-np.array(SH); L1=np.linalg.norm(D); D=D/L1; t=(M-np.array(SH))@D; pr=M-np.array(SH)-t[:,None]*D; off=np.linalg.norm(pr,axis=1); arm=st(-.03,.075,t)*st(.15,.105,off)*(np.abs(x)>.14)
    if name in('shirt',): arm=np.where(np.abs(x)>.2,1,0.)
    if name in('wraps','hand'): arm=np.ones(n)
    e=st(L1-.05,L1+.05,t); w=st(L1+.225,L1+.27,t) if name=='hand' else 0*t; A=np.where(S==0,I['armL'],I['armR']); W[r,A]=arm*(1-e); W[r,A+1]=arm*e*(1-w); W[r,A+2]+=arm*e*w; b=1-arm; c=st(1.14,1.32,y); s1=st(1.0,1.14,y); W[:,2]+=b*c; W[:,1]+=b*(1-c)*s1; lo=b*(1-c)*(1-s1); sk=.50*st(.90,.62,y)*st(.02,.12,np.abs(x)); W[:,0]+=lo*(1-sk); W[r,np.where(S==0,I['legL'],I['legR'])]+=lo*sk; return W
def build(): 
    out=[]
    for nm,k,c,f,lo,hi,s,t in P_: v,n,tr=skin(f,lo,hi,s,t); out.append((nm,k,c,v,n,tr,weights(v,nm)))
    v,n,tr=hair(); out.append(('hair',7,(.43,.29,.14),v,n,tr,weights(v,'hair'))); return out
