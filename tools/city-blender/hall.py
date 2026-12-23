# One museum enfilade: three vaulted rooms in line, seen through two arches, with daylight from above. Every museum hangs its own walls in it.
q=open('/home/claude/bl/city/quarter.py').read(); exec(q[:q.index('# ---------- 1. Van Gogh')]); G.clear()
Wd,H,RISE,ROOM,TH=7.,5.2,2.7,16.,1.0; WHITE=(1,1,1); SL=[]
f0=Fr((0,0,0),X,-Z)  # l = x, d = how far in; the front is at d = 0
rooms=[(k*(ROOM+TH),k*(ROOM+TH)+ROOM) for k in range(3)]; END=rooms[-1][1]
a=np.linspace(0,math.pi,15); vx=lambda t:-Wd*math.cos(t); vy=lambda t:H+.35+RISE*math.sin(t)
for i,(z0,z1) in enumerate(rooms):
    for s in(-1,1):
        n=8; zz=np.linspace(z0,z1,n+1)
        for b,c in zip(zz,zz[1:]): quad(f0(s*Wd,.32,b),f0(s*Wd,.32,c),f0(s*Wd,H,c),f0(s*Wd,H,b),'wall',UV(b*.4,0,c*.4,2),f0.dir(-s,0,0),WHITE,1.3)
        bx(f0,min(s*Wd,s*(Wd-.10)),max(s*Wd,s*(Wd-.10)),0,.32,z0,z1,'trim',CREAM,1.); bx(f0,min(s*Wd,s*(Wd-.42)),max(s*Wd,s*(Wd-.42)),H,H+.35,z0,z1,'trim',CREAM,1.,bottom=True); bx(f0,min(s*Wd,s*(Wd-.20)),max(s*Wd,s*(Wd-.20)),H-.20,H,z0,z1,'trim',CREAM,1.,bottom=True); bx(f0,min(s*Wd,s*(Wd-.05)),max(s*Wd,s*(Wd-.05)),4.45,4.50,z0,z1,'gold',WHITE,1.,bottom=True)
    for j in range(14):
        t0,t1=a[j],a[j+1]; m=(t0+t1)/2; sky=j in(5,6,7,8)
        for b,c in zip(np.linspace(z0,z1,9),np.linspace(z0,z1,9)[1:]): quad(f0(vx(t0),vy(t0),b),f0(vx(t0),vy(t0),c),f0(vx(t1),vy(t1),c),f0(vx(t1),vy(t1),b),'sky' if sky and z0+.9<(b+c)/2<z1-.9 else 'vault',UV(0,0,1,1),f0.dir(math.cos(m),-math.sin(m)-.01,0),WHITE,.8)
    for b in np.linspace(z0,z1,9): # ribs over the vault
        for t0,t1 in zip(a,a[1:]): m=(t0+t1)/2; quad(f0(vx(t0)*.985,vy(t0)-.07,b-.11),f0(vx(t0)*.985,vy(t0)-.07,b+.11),f0(vx(t1)*.985,vy(t1)-.07,b+.11),f0(vx(t1)*.985,vy(t1)-.07,b-.11),'trim',UV(0,0,.2,.5),f0.dir(math.cos(m),-math.sin(m)-.01,0),CREAM,.8)
    for t in(a[5],a[7],a[9]): quad(f0(vx(t)-.06,vy(t)-.06,z0),f0(vx(t)+.06,vy(t)-.06,z0),f0(vx(t)+.06,vy(t)-.06,z1),f0(vx(t)-.06,vy(t)-.06,z1),'trim',UV(0,0,.1,6),f0.dir(0,-1,0),CREAM,.8)
    ground_=[quad(f0(x0,0,b),f0(x1,0,b),f0(x1,0,c),f0(x0,0,c),'floor',UV(x0*.33,b*.33,x1*.33,c*.33),(0,1,0),WHITE,1.) for x0,x1 in zip(np.linspace(-Wd,Wd,5),np.linspace(-Wd,Wd,5)[1:]) for b,c in zip(np.linspace(z0,z1,6),np.linspace(z0,z1,6)[1:])]
    c=(z0+z1)/2; bx(f0,-.42,.42,.36,.50,c-1.7,c+1.7,'bench',WHITE,1.5,bottom=True); [bx(f0,-.34,.34,0,.36,c+e-.08,c+e+.08,'trim',(.7,.62,.52),1.) for e in(-1.3,1.3)]
    for s in(-1,1): [SL.append((s*(Wd-.03),2.42,z0+e,-s,0,3.5,2.9)) for e in(2.9,8.,13.1)]
def lunette(d,s): # the half-round wall above the cornice
    patch([[f0(vx(t),H+.35,d) for t in a],[f0(vx(t),vy(t),d) for t in a]],'wall',np.zeros((2,15,2)),f0.dir(0,0,s),WHITE,.8)
for k in range(2): # the two arches between the rooms
    d0,d1=rooms[k][1],rooms[k+1][0]
    for d,s in((d0,-1),(d1,1)):
        g=Fr(f0(-Wd if s<0 else Wd,0,d),X if s<0 else -X,-Z if s<0 else Z); arch_wall(g,0,2*Wd,0,H,0,5.0,4.75,'wall',WHITE,1,TH/2+.001,inner=None,dens=1.3) if False else None
        ow,oh=5.0,4.75; r=ow/2; sp=oh-r; b=np.sort(np.r_[np.linspace(math.pi,0,17),math.acos(2/3),math.acos(-2/3)])[::-1]; arc=[(-r,0),(-r,sp)]+[(r*math.cos(t),sp+r*math.sin(t)) for t in b[1:-1]]+[(r,sp),(r,0)]; top=[(-r-.6,0),(-r-.6,sp)]+[((r+.6)*max(-1,min(1,math.cos(t)*1.5)),H if abs(math.cos(t)*1.5)<=1.0001 else sp+(H-sp)*(1-(abs(math.cos(t))*1.5-1)/.5)) for t in b[1:-1]]+[(r+.6,sp),(r+.6,0)]
        patch([[f0(l,y,d) for l,y in arc],[f0(l,y,d) for l,y in top]],'wall',np.zeros((2,len(arc),2)),f0.dir(0,0,s),WHITE,1.3); [quad(f0(e*(r+.6),0,d),f0(e*Wd,0,d),f0(e*Wd,H,d),f0(e*(r+.6),H,d),'wall',UV(0,0,2,2),f0.dir(0,0,s),WHITE,1.3) for e in(-1,1)]
        o=[(l*(1+.36/r),sp+(y-sp)*(1+.36/r) if y>sp else y) for l,y in arc]; patch([[f0(l,y,d+s*.10) for l,y in arc],[f0(l,y,d+s*.10) for l,y in o]],'trim',np.stack([np.stack([np.arange(len(arc))*.2,np.full(len(arc),e*.2)],1) for e in(0,1)]),f0.dir(0,0,s),CREAM,1.2); patch([[f0(l,y,d+s*.10) for l,y in o],[f0(l,y,d) for l,y in o]],'trim',np.zeros((2,len(arc),2)),f0.dir(0,1,s*.2),CREAM,1.); lunette(d,s)
        [bx(f0,min(e*(r+.4),e*Wd),max(e*(r+.4),e*Wd),0,.32,min(d,d+s*.1),max(d,d+s*.1),'trim',CREAM,1.) for e in(-1,1)]; [bx(f0,-Wd,Wd,y0,y1,min(d,d+s*w),max(d,d+s*w),'trim',CREAM,1.,bottom=True) for y0,y1,w in((H,H+.35,.42),(H-.2,H,.2))]; [SL.append((e*4.95,2.35,d+s*.03,0,s,2.7,2.7)) for e in(-1,1)]
    for q,p in zip(arc,arc[1:]): m=((q[0]+p[0])/2,(q[1]+p[1])/2-sp); quad(f0(q[0],q[1],d0-.1),f0(p[0],p[1],d0-.1),f0(p[0],p[1],d1+.1),f0(q[0],q[1],d1+.1),'trim',UV(0,0,.5,.5),f0.dir(-m[0],-max(m[1],0) if min(q[1],p[1])>sp-.01 else 0,0),CREAM,1.)
    quad(f0(-r,0,d0),f0(r,0,d0),f0(r,0,d1),f0(-r,0,d1),'trim',UV(0,0,2,.4),(0,1,0),(.95,.9,.82),1.)
# the two ends
for d,s in((0,1),(END,-1)):
    if d==0: [quad(f0(e*1.6,0,d),f0(e*Wd,0,d),f0(e*Wd,H,d),f0(e*1.6,H,d),'wall',UV(0,0,2,2),f0.dir(0,0,s),WHITE,1.3) for e in(-1,1)]; quad(f0(-1.6,3.7,d),f0(1.6,3.7,d),f0(1.6,H,d),f0(-1.6,H,d),'wall',UV(0,0,1,1),f0.dir(0,0,s),WHITE,1.3); [bx(f0,min(e*1.6,e*1.95),max(e*1.6,e*1.95),0,3.7,-.1,.12,'trim',CREAM,1.) for e in(-1,1)]; bx(f0,-2.1,2.1,3.7,4.1,-.1,.16,'trim',CREAM,1.,bottom=True); [bx(f0,min(e*.04,e*1.6),max(e*.04,e*1.6),0,3.7,-.12,-.02,'bench',(1,1,1),1.5) for e in(-1,1)]; [bx(f0,min(e*x0,e*x1),max(e*x0,e*x1),y0,y1,-.03,.02,'bench',(1.3,1.25,1.2),1.) for e in(-1,1) for x0,x1 in((.3,1.35),) for y0,y1 in((.3,1.5),(1.75,3.4))]; [bx(f0,min(e*.12,e*.2),max(e*.12,e*.2),1.4,1.9,.02,.09,'gold') for e in(-1,1)]; [SL.append((e*4.5,2.35,d+.03,0,1,2.8,2.7)) for e in(-1,1)]
    else: [quad(f0(x0,0,d),f0(x1,0,d),f0(x1,H,d),f0(x0,H,d),'wall',UV(0,0,2,2),f0.dir(0,0,s),WHITE,1.3) for x0,x1 in zip(np.linspace(-Wd,Wd,5),np.linspace(-Wd,Wd,5)[1:])]; SL.append((0,2.55,d-.03,0,-1,8.4,3.7))
    lunette(d,s); [bx(f0,-Wd,Wd,y0,y1,min(d,d+s*w),max(d,d+s*w),'trim',CREAM,1.,bottom=True) for y0,y1,w in((H,H+.35,.42),(H-.2,H,.2))]; [bx(f0,min(e*(1.95 if d==0 else 0),e*Wd),max(e*(1.95 if d==0 else 0),e*Wd),0,.32,min(d,d+s*.1),max(d,d+s*.1),'trim',CREAM,1.) for e in(-1,1)]
for g in G: g['P']=g['P'].copy(); g['P'][...,2]*=-1; g['P']=g['P'][:,::-1]; g['uv']=np.asarray(g['uv'])[:,::-1]
i=next(k for k,l in enumerate(src) if l.startswith('SIZE=')); j=next(k for k,l in enumerate(src) if l.startswith('for g in GR: g')); exec('\n'.join(src[i:j]).replace('SIZE=2048','SIZE=1024').replace('print(','(lambda *a:None)(')); i=next(k for k,l in enumerate(src) if l.startswith('def flat(')); j=next(k for k,l in enumerate(src) if l.startswith('for nme,L in')); exec('\n'.join(src[i:j]))
V,U,M,C,T=flat(G); print('hall verts',len(V),{k:len(v) for k,v in T.items()},'slots',len(SL),'density',round(lo,1),V.min(0),V.max(0)); np.savez('city/hall.npz',V=V,UV=U,LM=M,C=C,mats=list(T),**{'t_'+k:v for k,v in T.items()}); json.dump(dict(slots=[[round(float(v),3) for v in s] for s in SL],rooms=rooms,half=Wd),open('city/hall.json','w'))
