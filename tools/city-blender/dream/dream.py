# The Upside-Down City: strict symmetry, arches that shrink with every step, stairs that lead nowhere. Its sky is the real town, hung upside down (done in the browser).
q=open('/home/claude/bl/city/quarter.py').read(); exec(q[:q.index('# ---------- 1. Van Gogh')]); G.clear()
f0=Fr((0,0,0),X,-Z); WHITE=(1,1,1); IV=(1.06,1.0,.88); BK=(.13,.12,.17); TE=(.16,.50,.52); RU=(.80,.27,.20); OC=(1.0,.68,.26); VI=(.40,.30,.62); BL=[]  # BL: x0,z0,x1,z1,h blocks for walking
def blk(x0,z0,x1,z1,h=8): BL.append([round(float(v),2) for v in(min(x0,x1),min(z0,z1),max(x0,x1),max(z0,z1),h)])
def flatq(x0,x1,z0,z1,c,y=0,d=.25,m='floor'): quad(f0(x0,y,z0),f0(x1,y,z0),f0(x1,y,z1),f0(x0,y,z1),m,UV(x0*.2,z0*.2,x1*.2,z1*.2),(0,1,0),c,d)
# ---- floors: a chessboard that runs to one point
HW=15.
for i in range(10):
    for k in range(13):
        x0,z0=-HW+3*i,-1+3*k; flatq(x0,x0+3,z0,z0+3,IV if (i+k)%2 else BK)
SC=[]; z=38.; s=1.
while s>.17: SC.append((z,s)); z+=9.2*s; s*=.80
ZE=z  # end of the shrinking way
for n,(z,s) in enumerate(SC):
    ln=9.2*s; r=max(2,3); 
    for a in range(r):
        z0=z+ln*a/r; z1=z+ln*(a+1)/r; s0=s*.80**(a/r); s1=s*.80**((a+1)/r)
        for i in range(10):
            u0,u1=-1+.2*i,-1+.2*(i+1); quad(f0(HW*u0*s0,0,z0),f0(HW*u1*s0,0,z0),f0(HW*u1*s1,0,z1),f0(HW*u0*s1,0,z1),'floor',UV(0,0,.5,.5),(0,1,0),IV if (i+a+n*r+1)%2 else BK,.3)
        for e in(-1,1): # low walls that close in
            P=[f0(e*HW*s0,0,z0),f0(e*HW*s1,0,z1),f0(e*HW*s1,3.4*s1,z1),f0(e*HW*s0,3.4*s0,z0)]; quad(*P,'plain',UV(0,0,1,1),(-e,0,0),TE if a%2 else (.13,.38,.42),.6); quad(P[3],P[2],f0(e*(HW*s1+1.2*s1),3.4*s1,z1),f0(e*(HW*s0+1.2*s0),3.4*s0,z0),'trim',UV(0,0,1,1),(0,1,0),IV,.5); quad(f0(e*(HW*s0+1.2*s0),-3,z0),f0(e*(HW*s1+1.2*s1),-3,z1),f0(e*(HW*s1+1.2*s1),3.4*s1,z1),f0(e*(HW*s0+1.2*s0),3.4*s0,z0),'plain',UV(0,0,1,1),(e,0,0),VI,.2)
            blk(e*HW*s1,z0,e*(HW+4),z1)
CZ=ZE+20.; RR=19.   # the round place with the skull
flatq(-3,3,ZE,ZE+2.5,IV,d=.4)
for r in range(12):
    a0,a1=RR*(r/12)**1.35,RR*((r+1)/12)**1.35
    for k in range(32):
        t0,t1=(k+r*.5)*TAU/32,(k+1+r*.5)*TAU/32; patch([[f0(a0*math.sin(t0),0,CZ-a0*math.cos(t0)),f0(a0*math.sin(t1),0,CZ-a0*math.cos(t1))],[f0(a1*math.sin(t0),0,CZ-a1*math.cos(t0)),f0(a1*math.sin(t1),0,CZ-a1*math.cos(t1))]],'floor',np.array([[[0,0],[.4,0]],[[0,.4],[.4,.4]]]),(0,1,0),IV if (k+r)%2 else (BK if r%3 else RU),.3)
t=np.linspace(0,TAU,65); patch([[f0(RR*math.sin(a),0,CZ-RR*math.cos(a)) for a in t],[f0(RR*.4*math.sin(a),-26,CZ-RR*.4*math.cos(a)) for a in t]],'plain',np.zeros((2,65,2)),(0,-1,0),VI,.12) if 0 else None
for a,b in zip(t,t[1:]): m=(a+b)/2; quad(f0(RR*math.sin(a),0,CZ-RR*math.cos(a)),f0(RR*math.sin(b),0,CZ-RR*math.cos(b)),f0(RR*.35*math.sin(b),-26,CZ-RR*.35*math.cos(b)),f0(RR*.35*math.sin(a),-26,CZ-RR*.35*math.cos(a)),'plain',UV(0,0,1,1),f0.dir(math.sin(m),0,-math.cos(m)),(.30,.24,.46),.12)
# ---- arches
def arch(f,c,y,w,h,d0,d1,mat,col,ow,oh,cin=None,den=1.,n=10):
    """a free wall piece ow x oh with an arched opening w x h, from depth d0 to d1"""
    r=w/2; sp=max(h-r,.02); a=np.linspace(math.pi,0,2*n+1); arc=[(c-r,y),(c-r,y+sp)]+[(c+r*math.cos(t),y+sp+r*math.sin(t)) for t in a[1:-1]]+[(c+r,y+sp),(c+r,y)]; H=ow/2
    top=[(c-H,y),(c-H,y+sp)]+[(c+H*max(-1,min(1,math.cos(t)*1.42)),y+oh if abs(math.cos(t)*1.42)<=1 else y+sp+(oh-sp)*(1-(abs(math.cos(t))*1.42-1)/.42)) for t in a[1:-1]]+[(c+H,y+sp),(c+H,y)]
    for d,s in((d0,-1),(d1,1)): patch([[f(l,v,d) for l,v in arc],[f(l,v,d) for l,v in top]],mat,np.zeros((2,len(arc),2))+np.array([[[l*.3,v*.3] for l,v in arc],[[l*.3,v*.3] for l,v in top]]),f.dir(0,0,s),col,den)
    for p,g in zip(arc,arc[1:]): mx,my=(p[0]+g[0])/2-c,(p[1]+g[1])/2-y-sp; quad(f(p[0],p[1],d0),f(g[0],g[1],d0),f(g[0],g[1],d1),f(p[0],p[1],d1),mat,UV(0,0,.4,.4),f.dir(-mx,-max(my,0) if min(p[1],g[1])>y+sp-.01 else 0,0),cin or col,den)
    for q0,q1,nr in(((c-H,y),(c-H,y+oh),(-1,0,0)),((c+H,y),(c+H,y+oh),(1,0,0)),((c-H,y+oh),(c+H,y+oh),(0,1,0))): quad(f(*q0,d0),f(*q1,d0),f(*q1,d1),f(*q0,d1),mat,UV(0,0,oh*.3,.5),f.dir(*nr),col,den)
# the shrinking gates: every one is four fifths of the one before
for n,(z,s) in enumerate(SC):
    c=[IV,RU,OC,TE][n%4]; arch(f0,0,0,10.*s,14*s,z,z+1.6*s,'plain',c,2*HW*s*1.02,19*s,cin=tuple(np.array(c)*.8),den=1.2); 
    bx(f0,-HW*s*1.06,HW*s*1.06,19*s,20*s,z-.35*s,z+1.95*s,'trim',IV,1.,bottom=True); bx(f0,-HW*s*1.03,HW*s*1.03,20*s,20.6*s,z-.1*s,z+1.7*s,'gold',WHITE,.6)
    r=5.*s; sp=9.*s
    if n<6: # striped voussoirs, and an eye above the first two
        for q_ in range(17):
            a0,a1=math.pi*q_/17,math.pi*(q_+1)/17; R1=r*1.34; P=lambda t,k,d=z-.12*s:f0(k*math.cos(t),sp+k*math.sin(t),d); cc=IV if q_%2 else [RU,TE,VI,RU,TE,VI][n]
            quad(P(a0,r),P(a1,r),P(a1,R1),P(a0,R1),'plain',UV(0,0,.4,.4),f0.dir(0,0,-1),cc,1.); quad(P(a0,R1),P(a1,R1),P(a1,R1,z),P(a0,R1,z),'plain',UV(0,0,.4,.1),(math.cos((a0+a1)/2),math.sin((a0+a1)/2),0),cc,.6)
    if n<2:
        yy=17.2*s; ring=[(1.0,IV),(.82,TE if n==0 else RU),(.52,(1.1,.75,.25)),(.30,BK)]
        for k_,(q_,cc) in enumerate(ring): t=np.linspace(0,TAU,33); w_,h_=(2.6*s*q_/1.0 if k_>1 else 4.2*s*q_),1.35*s*(q_ if k_>1 else q_); w_=h_ if k_>1 else w_; ey=lambda t,w_=w_,h_=h_,k_=k_:(w_*math.cos(t),h_*(math.sin(t) if k_>1 else math.copysign(abs(math.sin(t))**1.5,math.sin(t)))); dd=z-(.10+.05*k_)*s; patch([[f0(0,yy,dd) for _ in t],[f0(ey(x)[0],yy+ey(x)[1],dd) for x in t]],'glow' if k_==2 else 'plain',np.zeros((2,33,2)),f0.dir(0,0,-1),(1.7,1.2,.5) if k_==2 else cc,1.)
    for e in(-1,1): bx(f0,min(e*5.*s,e*5.9*s),max(e*5.*s,e*5.9*s),0,1.1*s,z-.3*s,z+1.9*s,'trim',IV,1.); blk(e*5.*s,z,e*HW,z+1.6*s,20*s)
# ---- the two palaces: five storeys, each lower and narrower than the one below, mirrored to the last stone
for e in(-1,1):
    f=Fr(f0(e*HW,0,-1),-Z,A((float(e),0,0)))   # along the street / up / out of the street
    y=0.
    for k,(h,nb) in enumerate(((8.4,5),(6.2,7),(4.6,10),(3.4,13),(2.5,17))):
        w=39./nb; c=[(1.0,.80,.52),(.92,.56,.38),(.70,.42,.44),(.52,.36,.52),(.40,.32,.58)][k]; d=.9*k
        for b in range(nb):
            arch(f,w*(b+.5),y,w*.60,h*.80,d,d+1.5,'plain',c,w,h,cin=tuple(np.array(c)*.72),den=1.1 if k<3 else .8,n=8 if k<3 else 5); lit=(b*7+k*3)%5 in(0,3)
            quad(f(w*b,y,d+1.5),f(w*(b+1),y,d+1.5),f(w*(b+1),y+h,d+1.5),f(w*b,y+h,d+1.5),'glow' if lit else 'plain',UV(0,0,1,1),f.dir(0,0,-1),(1.7,1.1,.5) if lit else (.20,.16,.34),.3)
        bx(f,-.3,39.3,y+h,y+h+.55*(.8**k),d-.5*(.85**k),d+2.4,'trim',IV,.9,bottom=True); y+=h+.55*(.8**k)
    blk(e*HW,-1,e*(HW+4),38,30)
    # stairs up the front, and the same stairs hanging upside down above them
    def flight(l0,y0,n,sg,inv=0,run=.55,rise=.42,wd=1.5):
        for j in range(n):
            l=l0+sg*run*j; a,b=sorted((l,l+sg*run)); yy=y0+rise*j
            if not inv: bx(f,a,b,yy-.55,yy+rise,-wd,.02,'trim',IV if j%2 else (.86,.78,.66),.8,bottom=True)
            else: bx(f,a,b,yy,yy+rise+.55,-wd,.02,'trim',(.60,.52,.74) if j%2 else (.70,.62,.84),.8,bottom=True)
    flight(3,0,19,1); flight(3+.55*19,8.1,1,1); bx(f,13.2,17.4,7.55,8.1,-1.7,.02,'trim',IV,.8,bottom=True); flight(17.4,8.1,16,1); flight(36,0,19,-1); bx(f,21.7,25.7,7.55,8.1,-1.7,.02,'trim',IV,.8,bottom=True)
    flight(8,14.6,18,1,1); flight(31,14.6,18,-1,1); bx(f,17.8,21.2,22.1,22.7,-1.9,.02,'trim',(.70,.62,.84),.8,bottom=True)
    blk(e*HW,1.5,e*(HW-1.6),15,3); blk(e*HW,24,e*(HW-1.6),36,3)
    for l,yy,inv,w in((14.9,8.1,0,1),(23.7,8.1,0,1),(19.5,22.1,1,1),(29.,15.0,0,.8),(10.,15.0,0,.8)): # doors in the wrong places
        y0,y1=(yy,yy+3*w) if not inv else (yy-3*w,yy); bx(f,l-.95*w,l+.95*w,y0,y1,-.22,.03,'trim',IV,.8,bottom=True); bx(f,l-.72*w,l+.72*w,y0+(.2 if inv else 0),y1-(0 if inv else .2),-.30,-.2,'plain',RU if inv else TE,1.2,bottom=True); g=l+.5*w; bx(f,g-.07,g+.07,(y0+y1)/2-.12,(y0+y1)/2+.12,-.42,-.3,'glow',(1.6,1.2,.6),.5)
# ---- a double stair that climbs out of the place into the town above
for e in(-1,1):
    for j in range(92):
        a=math.pi*.62*e+e*j*.115; y=.5+j*.46; r0,r1=RR-3.6,RR-.6; b=a+e*.13; P=lambda t,r,h:f0(r*math.sin(t),h,CZ-r*math.cos(t)); c=IV if j%2 else [RU,TE][e>0]
        for h,nr in((y,1),(y-.35,-1)): quad(P(a,r0,h),P(b,r0,h),P(b,r1,h),P(a,r1,h),'trim',UV(0,0,1,1),(0,nr,0),c,.6)
        for t,sg in((a,-1),(b,1)): quad(P(t,r0,y-.35),P(t,r1,y-.35),P(t,r1,y),P(t,r0,y),'trim',UV(0,0,1,.2),f0.dir(sg*e*math.cos(t),0,sg*e*math.sin(t)),c,.5)
        for r,sg in((r0,-1),(r1,1)): quad(P(a,r,y-.35),P(b,r,y-.35),P(b,r,y),P(a,r,y),'trim',UV(0,0,1,.2),f0.dir(sg*math.sin(a),0,-sg*math.cos(a)),c,.5)
# pedestals for the small skulls, with candles
PD=[]
for e in(-1,1):
    for t_ in(.42,.86,1.32): x,zz=RR*.70*math.sin(e*t_),CZ-RR*.70*math.cos(t_); PD.append([round(x,2),1.55,round(zz,2),round(math.atan2(-x,-(zz-CZ+4)),3),.115]); bx(f0,x-.95,x+.95,0,.35,zz-.95,zz+.95,'trim',IV,1.); bx(f0,x-.7,x+.7,.35,1.3,zz-.7,zz+.7,'plain',TE,1.2); bx(f0,x-.95,x+.95,1.3,1.55,zz-.95,zz+.95,'trim',IV,1.,bottom=True); blk(x-1,zz-1,x+1,zz+1,3); [(turn(x+a,zz+b,0,[(.09,0),(.09,h_)],'trim',8,(1.2,1.15,1.0),.5),turn(x+a,zz+b,h_,[(.045,0),(.07,.10),(.001,.30)],'glow',8,(1.9,1.4,.6),.3)) for a,b,h_ in((-1.25,-1.1,.8),(1.25,-1.1,1.1),(1.3,1.0,.6))]
# the threshold behind you
arch(f0,0,0,4.2,6.4,-1.6,-1.,'plain',VI,HW*2,9.,cin=(.3,.22,.5),den=.8); blk(-HW,-3,-2.1,-.8); blk(2.1,-3,HW,-.8); bx(f0,-HW,HW,9,9.7,-1.9,-.7,'trim',IV,.8,bottom=True)
LN=[]; lr=np.random.default_rng(3)
for zz in(5,12,19,26,33): 
    for x,h_ in((4.6,6.+2.2*lr.random()),(9.2,9.5+4*lr.random())): [LN.append([e*x,round(h_,2),zz+ (1.2 if x>5 else 0),1.]) for e in(-1,1)]
for k in range(7): LN.append([0,round(9.5+3.2*math.sin(k*1.9),2),round(2+5.6*k,2),1.15])
for k in range(14): a=(k+.5)/14*TAU; LN.append([round(11.5*math.sin(a),2),round(5.6+2.6*math.sin(2*a+math.pi/2),2),round(CZ-11.5*math.cos(a),2),1.])
for k in range(9): a=(k+.5)/9*TAU; LN.append([round(5.5*math.sin(a),2),round(11+1.6*math.cos(3*a),2),round(CZ-5.5*math.cos(a),2),.9])
for g in G: g['P']=g['P'].copy(); g['P'][...,2]*=-1; g['P']=g['P'][:,::-1]; g['uv']=np.asarray(g['uv'])[:,::-1]
i=next(k for k,l in enumerate(src) if l.startswith('SIZE=')); j=next(k for k,l in enumerate(src) if l.startswith('for g in GR: g')); exec('\n'.join(src[i:j])); i=next(k for k,l in enumerate(src) if l.startswith('def flat(')); j=next(k for k,l in enumerate(src) if l.startswith('for nme,L in')); exec('\n'.join(src[i:j]))
V,U,M,C,T=flat(G); print('dream verts',len(V),{k:len(v) for k,v in T.items()},V.min(0).round(1),V.max(0).round(1),'end',ZE,CZ,'gates',[(round(a,1),round(b,2)) for a,b in SC]); np.savez('dream/dream.npz',V=V,UV=U,LM=M,C=C,mats=list(T),**{'t_'+k:v for k,v in T.items()}); json.dump(dict(blocks=BL,lanterns=LN,skulls=PD,end=round(ZE,2),cz=round(CZ,2),rr=RR,half=HW),open('dream/dream.json','w'))
