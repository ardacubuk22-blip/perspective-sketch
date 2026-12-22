# textures composed from the renders and the Poly Haven stone
import numpy as np, cairocffi as cairo, math
from PIL import Image,ImageFilter,ImageEnhance
O='out/'
for k in('band','vault','roof'): Image.open(f'tex/{k}.png').convert('RGB').save(O+k+'.webp',quality=86,method=6)
g=Image.open('tex/glass.png').convert('RGB'); a=np.asarray(g).astype(float)/255; a=a**1.55; m=a.mean(2,keepdims=True); a=np.clip(m+(a-m)*1.45,0,1)
yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; r=np.hypot(xx/900-.5,(1-yy/a.shape[0])*1.75-.98); a=np.clip(a+np.exp(-(r/.16)**2)[...,None]*np.array([.55,.42,.18]),0,1)
Image.fromarray((a*255).astype('uint8')).resize((640,1120),Image.LANCZOS).save(O+'glass.webp',quality=86,method=6)
def tone(p,mean,contrast,size=512):
    a=np.asarray(Image.open(p).convert('RGB').resize((size,size),Image.LANCZOS)).astype(float)/255; a=a-a.mean((0,1)); g=a.mean(2,keepdims=True); return np.clip(np.array(mean)+(g*.6+a*.4)*contrast,0,1)
st=tone('ph/marble_01.jpg',(.90,.84,.72),1.0); Image.fromarray((st*255).astype('uint8')).save(O+'stone.webp',quality=82)
lf=tone('ph/leafy_grass.jpg',(.30,.42,.24),.9,384); Image.fromarray((lf*255).astype('uint8')).save(O+'leaf.webp',quality=70)
# rope stripes
s=Image.new('RGB',(96,96)); px=s.load()
for y in range(96):
    for x in range(96):
        t=((x)/96*3)%1; q=int(x/32); px[x,y]=[(24,120,132),(236,222,190),(214,158,66)][q] if .06<t<.94 else (150,104,40)
s.save(O+'rope.webp',lossless=True)
def tile(path,w,h,mpp,m): # tile a stone picture, m metres wide
    t=Image.open(path).convert('RGB').resize((int(m/mpp),)*2,Image.LANCZOS); o=Image.new('RGB',(w,h)); [o.paste(t,(x,y)) for x in range(0,w,t.width) for y in range(0,h,t.height)]; return np.asarray(o).astype(float)/255
def surf(w,h): s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); return s,cairo.Context(s)
def rgba(s): b=np.frombuffer(bytes(s.get_data()),np.uint8).reshape(s.get_height(),s.get_width(),4).astype(float)/255; return b[...,[2,1,0]],b[...,3:]
def over(base,s): c,al=rgba(s); return base*(1-al)+c
def star(c,x,y,r,k,n,a0=0):
    for i in range(2*n):
        a=a0+i*math.pi/n; q=r if i%2==0 else r*k; (c.line_to if i else c.move_to)(x+math.cos(a)*q,y+math.sin(a)*q)
    c.close_path()
IV,TE,GO,TR,DK=(.93,.87,.74),(.16,.47,.50),(.80,.60,.27),(.73,.45,.32),(.36,.33,.29)
def veined(base,rel): return np.clip(base+(rel-rel.mean((0,1)))*.55,0,1)
# forecourt: x -158..-90, z -41..41 ; picture x to the right = +x, y down = +z
K=2048/82; W,H=int(68*K),2048; mar=tile(O+'stone.webp',W,H,1/K,5); gr=tile('ph/sparse_grass.jpg',W,H,1/K,4); gr=np.clip(np.array((.47,.56,.33))+(gr-gr.mean((0,1)))*.55,0,1)
s,c=surf(W,H); X=lambda x:(x+158)*K; Z=lambda z:(z+41)*K; END=-147.2
def court(): c.save(); c.translate(X(-103.5),Z(0)); c.scale(14.2*K,37*K); c.arc(0,0,1,0,7); c.restore()
court(); c.rectangle(X(-101),Z(-10.5),11*K,21*K); c.rectangle(X(-149),Z(-30),39*K,60*K); c.set_source_rgb(*IV); c.fill()
al=rgba(s)[1]; base=gr*(1-al)+veined(rgba(s)[0]+0,mar)*al
s,c=surf(W,H); court(); c.rectangle(X(-101),Z(-10.5),11*K,21*K); c.clip(); c.set_source_rgba(*TR,.55); c.set_line_width(.16*K)
for z in range(-96,97,6): c.move_to(X(END),Z(0)); c.line_to(X(-88),Z(z)); c.stroke()
c.set_source_rgba(*DK,.35); c.set_line_width(.05*K)
for z in range(-93,97,6): c.move_to(X(END),Z(0)); c.line_to(X(-88),Z(z)); c.stroke()
x=-90; d=2.7
while x>-118: c.set_source_rgba(*DK,.38); c.move_to(X(x),0); c.line_to(X(x),H); c.stroke(); x-=d; d*=.93
c.restore() if False else None
c.reset_clip()
for r,col,w in((1,TE,.55),(.965,GO,.14),(1.02,GO,.14)):
    c.save(); c.translate(X(-103.5),Z(0)); c.scale(13.7*r*K,36.3*r*K); c.arc(0,0,1,0,7); c.restore(); c.set_source_rgb(*col); c.set_line_width(w*K); c.stroke()
for sg in(-1,1): # star medallions either side of the pool
    x,z=X(-104),Z(sg*14.5)
    for r,k,n,col in((5.2,.86,16,TE),(4.8,.86,16,IV),(3.9,.72,8,GO),(3.7,.72,8,TE),(2.5,.72,8,IV),(1.7,.6,8,TR),(.8,.7,8,GO)): star(c,x,z,r*K,k,n); c.set_source_rgb(*col); c.fill()
b=over(base,s); b=np.clip(b*(.93+.14*mar.mean(2,keepdims=True)),0,1); Image.fromarray((b*255).astype('uint8')).save(O+'court.webp',quality=74,method=6)
# nave floor: x END..-110.6 , z -13.5..13.5
K=1536/36.6; W,H=1536,int(27*K); mar=tile(O+'stone.webp',W,H,1/K,4); s,c=surf(W,H); X=lambda x:(x-END)*K; Z=lambda z:(z+13.5)*K
c.set_source_rgb(*IV); c.paint(); base=veined(rgba(s)[0],mar); s,c=surf(W,H); VP=(END-8,0)
fan=lambda z0,z1,col,a=1:(c.move_to(X(VP[0]),Z(0)),c.line_to(X(-110.6),Z(z0)),c.line_to(X(-110.6),Z(z1)),c.close_path(),c.set_source_rgba(*col,a),c.fill())
fan(-2.4,2.4,TE,.92); fan(-2.05,2.05,IV); fan(-2.4,-2.2,GO); fan(2.2,2.4,GO)
for z in range(4,16,2):
    for q in(-1,1): fan(q*z-.05,q*z+.05,DK,.6)
x=-110.6; d=3.4; rows=[]
while x>END: rows.append((x,d)); x-=d; d*=.915
for x,d in rows:
    c.set_source_rgba(*DK,.6); c.set_line_width(.07*K); c.move_to(X(x),0); c.line_to(X(x),H); c.stroke()
    k=(x-d/2-VP[0])/(-110.6-VP[0]); star(c,X(x-d/2),Z(0),1.45*k*K,.72,8); c.set_source_rgb(*GO); c.fill(); star(c,X(x-d/2),Z(0),1.28*k*K,.72,8); c.set_source_rgb(*TE); c.fill(); star(c,X(x-d/2),Z(0),.6*k*K,.7,8); c.set_source_rgb(*IV); c.fill()
    for q in(-5,5,-9,9): star(c,X(x),Z(q*(x-VP[0])/(-110.6-VP[0])),.42*k*K,.7,8); c.set_source_rgb(*(TR if abs(q)==5 else TE)); c.fill()
b=over(base,s); b=np.clip(b*(.90+.16*mar.mean(2,keepdims=True)),0,1); Image.fromarray((b*255).astype('uint8')).save(O+'floor.webp',quality=78,method=6)
