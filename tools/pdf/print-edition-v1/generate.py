from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.utils import simpleSplit
from reportlab.lib.colors import HexColor
from math import sin, cos, pi
from pathlib import Path
import random, sys, os

OUT=Path(sys.argv[1] if len(sys.argv)>1 else 'output/pdf');OUT.mkdir(parents=True,exist_ok=True)
W,H=landscape(A4); M=38
FONTS=Path(os.environ.get('PS_FONT_DIR',Path(__file__).resolve().parent/'fonts'))
if not FONTS.exists():FONTS=Path('/usr/share/fonts/truetype/artifacts')
for name,path in [('Display','playfair-display/PlayfairDisplay_400Regular.ttf'),('Sans','jost/Jost_400Regular.ttf'),('Bold','jost/Jost_700Bold.ttf'),('Note','caveat/Caveat_400Regular.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(FONTS/path)))
INK='#263735'; GRAPH='#464e4b'; MUTED='#637471'; LIGHT='#b6c0ba'; PALE='#dce6e1'; TEAL='#2e726a'; RUST='#bc6545'; PAPER='#ffffff'; WARM='#f5f4ef'; SKY='#eef4f1'; SHADE='#d9dcd4'; SAND='#e9e3d5'; ROAD='#f0eee7'; DARK='#213f3a'
c=None;page=0;total=0;document_kind=''
def color(x):return HexColor(x)
def txt(x,y,s,size=12,font='Sans',col=INK,align='left'):
    c.setFont(font,size);c.setFillColor(color(col));{'left':c.drawString,'right':c.drawRightString,'center':c.drawCentredString}[align](x,y,s)
def para(x,y,s,w,size=13,lead=None,font='Sans',col=INK):
    for l in simpleSplit(s,font,size,w): txt(x,y,l,size,font,col);y-=lead or size*1.35
    return y
def line(a,b,col=INK,w=1,dash=None):
    c.setStrokeColor(color(col));c.setLineWidth(w);c.setDash(dash or []);c.line(*a,*b);c.setDash([])
def poly(pts,fill=None,stroke=GRAPH,w=1,closed=True):
    p=c.beginPath();p.moveTo(*pts[0])
    for q in pts[1:]:p.lineTo(*q)
    if closed:p.close()
    if fill:c.setFillColor(color(fill))
    if stroke:c.setStrokeColor(color(stroke));c.setLineWidth(w)
    c.drawPath(p,fill=int(fill is not None),stroke=int(stroke is not None))
def rect(x,y,w,h,fill=None,stroke=None,lw=.7):
    if fill:c.setFillColor(color(fill))
    if stroke:c.setStrokeColor(color(stroke));c.setLineWidth(lw)
    c.rect(x,y,w,h,fill=int(fill is not None),stroke=int(stroke is not None))
def circle(p,r=3,fill=RUST,stroke=None):
    if fill:c.setFillColor(color(fill))
    if stroke:c.setStrokeColor(color(stroke));c.setLineWidth(.8)
    c.circle(*p,r,fill=int(fill is not None),stroke=int(stroke is not None))
def lerp(a,b,t):return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def dotvp(v,lab=True):
    circle(v,3.9,RUST)
    if lab:txt(v[0]+9,v[1]+8,'VP',14,'Note',RUST)
def guide(a,b,w=1):line(a,b,TEAL,w,[5,4])
def horizon(v,label=True):
    guide((15,v[1]),(585,v[1]),1)
    if label:txt(19,v[1]+9,'eye level',15,'Note',TEAL)
    dotvp(v,label)
def rough(a,b,col=GRAPH,w=.8,seed=1):
    # Fine graphite construction, with small pressure variation; geometry stays exact.
    line(a,b,col,w)
    if ((a[0]-b[0])**2+(a[1]-b[1])**2)**.5>22:
        rr=random.Random(seed+int(a[0]*11+a[1]*13+b[0]*3))
        t=rr.uniform(.12,.4);u=rr.uniform(.67,.94)
        aa=lerp(a,b,t);bb=lerp(a,b,u)
        line((aa[0]+.38,aa[1]+.32),(bb[0]+.38,bb[1]+.32),LIGHT,.28)
def hatch_quad(p,q,r,s,n=12,shade=LIGHT):
    # stroke in the depth direction on a planar quadrilateral
    for j in range(1,n):
        t=j/n;line(lerp(p,q,t),lerp(s,r,t),shade,.48)
def art(x,y,w,h,fn,*args,frame=False):
    if frame:rect(x,y,w,h,None,PALE,.75)
    c.saveState()
    p=c.beginPath();p.rect(x,y,w,h);c.clipPath(p,stroke=0,fill=0)
    scale=min(w/600,h/330)
    c.translate(x+(w-600*scale)/2,y+(h-330*scale)/2);c.scale(scale,scale)
    fn(*args);c.restoreState()

def plant(x,y,s=1,seed=4):
    rr=random.Random(seed)
    for i in range(30):
        a=rr.uniform(0,pi);rad=rr.uniform(.45,1)*s
        x1=x+cos(a)*rad*22;y1=y+sin(a)*rad*22
        x2=x1+rr.uniform(-4,4)*s;y2=y1+rr.uniform(3,10)*s
        line((x1,y1),(x2,y2),'#7b8b7d',.55)
    line((x,y),(x,y+9*s),GRAPH,.7)

def street(mode='finished',vh=153,vx=300,decor=True):
    v=(vx,vh);eye=1.65;f=280
    def P(X,Y,Z):return (vx+f*X/Z,vh+f*(Y-eye)/Z)
    if mode in ('start','extend','found','road','roadguides','roadanswer','guided'):
        a=(36,24);b=(564,24)
        if mode in ('start','extend','found','guided'):
            for q in (a,b):
                stop=lerp(q,v,.43)
                rough(q,stop,GRAPH,1.9)
                if mode in ('extend','found'):guide(stop,v,1.15)
            if mode=='found':horizon(v)
        else:
            for q in (a,b):rough(q,v,GRAPH,1.7)
            horizon(v)
            if mode in ('roadguides','roadanswer'):
                for q in ((5,24),(595,24)):rough(q,v,TEAL,1.05)
                for i in range(7):
                    z=3.4+i*2.6; a0=1-3.4/z;a1=1-3.4/(z+1.1)
                    line(lerp((300,24),v,a0),lerp((300,24),v,a1),GRAPH,max(.65,1.55-i*.11))
                if mode=='roadanswer':
                    base=(70,36); top=(70,237)
                    line(base,top,GRAPH,2.0)
                    line(top,(98,237),GRAPH,1.4)
                    line((98,237),(98,228),GRAPH,1.25)
                    guide(base,v,.8); guide(top,v,.8)
        return
    # world-space projection, all street-aligned depth edges meet the same point
    rect(0,0,600,330,None,None)
    ground=[P(-15,0,2.5),P(15,0,2.5),P(15,0,90),P(-15,0,90)]
    poly(ground,'#f8f7f2',None)
    poly([P(-3,0,2.5),P(3,0,2.5),P(3,0,90),P(-3,0,90)],ROAD,None)
    for X in [-4,-3,3,4]:rough(P(X,0,2.5),P(X,0,90),GRAPH,1.05)
    # sidewalks and rhythmic floor marks at equal world intervals
    for z in [3.8,5,6.2,7.4,9.2,11,14,17,21,26,32,39,47,58,74]:
        for a,b in [(-4,-3),(3,4)]:line(P(a,0,z),P(b,0,z),'#a9aaa2',.58)
    for z in [3.5,6.5,9.5,12.5,15.5,18.5,21.5,24.5,27.5,30.5,36.5,42.5,48.5,54.5]:
        line(P(0,.012,z),P(0,.012,z+1.3),'#9b978b',1.8 if z<10 else .8)
    if decor:
        for side in [-1,1]:
            for i,z in enumerate([47,35,25,17,10.7,6.4]):
                near=side*4.12; outer=side*(7.6+(i%2)*.5)
                far=z+(6.5 if z>20 else 4.4)
                high=(3.0+(i%3)*.37)
                wall=[P(near,0,z),P(near,0,far),P(near,high,far),P(near,high,z)]
                front=[P(outer,0,z),P(near,0,z),P(near,high,z),P(outer,high,z)]
                # Varied roof silhouettes and material texture, projected in the same coordinate system.
                if i%3!=1:
                    ridge=(near+outer)/2; roofH=high+(.72 if i%2 else .96)
                    r1=P(ridge,roofH,z);r2=P(ridge,roofH,far)
                    roof=[P(near,high,z),P(near,high,far),r2,r1]
                    poly(roof,'#c3ccc0',GRAPH,.8)
                    for j in range(1,10):
                        zz=z+(far-z)*j/10
                        line(P(near,high,zz),P(ridge,roofH,zz),'#9ba89d',.42)
                    poly([P(near,high,z),P(outer,high,z),r1],'#edeae0',GRAPH,.8)
                poly(wall,'#dedfd8' if side==1 else '#f1efe6',GRAPH,.9)
                poly(front,'#f7f5ed' if side==1 else '#e8e5db',GRAPH,.9)
                # cornices
                for lev in [0.18,high*.52,high-.15]:
                    line(P(near,lev,z),P(near,lev,far),LIGHT,.6)
                    line(P(near,lev,z),P(outer,lev,z),LIGHT,.6)
                # side windows in correct planes
                for za,zb in [(z+.6,z+1.45),(far-1.75,far-.65)]:
                    for ya,yb in [(0.65,1.65),(high-1.15,high-.35)]:
                        if ya<yb:
                            ws=[P(near,ya,za),P(near,ya,zb),P(near,yb,zb),P(near,yb,za)]
                            poly(ws,'#c0d0ca',GRAPH,.58)
                            line(P(near,(ya+yb)*.5,za),P(near,(ya+yb)*.5,zb),GRAPH,.35)
                            line(P(near,ya,(za+zb)*.5),P(near,yb,(za+zb)*.5),GRAPH,.35)
                for u in [.24,.68]:
                    x0=near+(outer-near)*u;x1=x0+(outer-near)*.14
                    for ya,yb in [(0.25,1.48),(high-1.17,high-.32)]:
                        poly([P(x0,ya,z),P(x1,ya,z),P(x1,yb,z),P(x0,yb,z)],'#cbd7d0',GRAPH,.65)
                # awning above the nearest face opening, with receding support edges
                if i in (2,4,5):
                    z1,z2=z+.42,z+2.1;xx=near-side*.48
                    aw=[P(near,2.06,z1),P(near,2.06,z2),P(xx,1.86,z2),P(xx,1.86,z1)]
                    poly(aw,'#9fb6a9' if side==1 else '#d1c2a8',GRAPH,.65)
                    for j in range(1,6):
                        zz=z1+(z2-z1)*j/6
                        line(P(near,2.06,zz),P(xx,1.86,zz),'#f4f3eb',.65)
                    poly([P(xx,1.86,z1),P(xx,1.86,z2),P(xx,1.74,z2),P(xx,1.74,z1)],'#78998a',GRAPH,.45)
                # Fine facade hatching
                for lev in [.29,.42]:
                    for j in range(4):
                        xx=near+(outer-near)*(j+.12)/4
                        line(P(xx,lev,z),P(xx+(outer-near)*.12,lev,z),'#aeb6aa',.45)
                # top and side texture
                for j in range(5):
                    px=near+(outer-near)*j/6
                    line(P(px,high-.12,z),P(px,high,z),LIGHT,.35)
                for j in range(6):
                    zz=z+(far-z)*j/6
                    line(P(near,high-.09,zz),P(near,high,zz),GRAPH,.4)
        # street lamps using upright world verticals
        for side in [-1,1]:
            for z in [41,24,13,7]:
                X=side*3.55; a=P(X,0,z);b=P(X,2.3,z)
                line(a,b,GRAPH,1.2)
                tip=P(X-side*.26,2.3,z)
                line(b,tip,GRAPH,.8)
                line(tip,P(X-side*.26,2.18,z),GRAPH,.9)
        # foliage in modest planters beside near curbs
        for i,(X,Z) in enumerate([(-3.65,5.3),(3.68,6.6),(-3.67,10.8),(3.65,17.4)]):
            xy=P(X,0,Z); s0=f/Z/24
            plant(xy[0],xy[1],s0,35+i)
            line(P(X-.22,0,Z),P(X+.22,0,Z),GRAPH,.8)
        # person silhouette, scaled consistently at eye level
        for x,z in [(3.28,10.2),(-3.35,15.5)]:
            base=P(x,0,z);head=P(x,1.69,z);s=f/z
            circle(head,0.105*s,'#64736e')
            a=P(x,1.53,z);b=P(x,0.79,z)
            line(a,b,'#64736e',max(1,.14*s));line(b,P(x-.12,0,z),GRAPH,max(.7,.055*s));line(b,P(x+.12,0,z),GRAPH,max(.7,.055*s))
            line(a,P(x-.19,.98,z),GRAPH,max(.7,.06*s))
            line(a,P(x+.17,.97,z),GRAPH,max(.7,.06*s))
    if mode=='annotated':
        horizon(v)
        guide(P(-3,0,3),v,1.1);guide(P(3,0,3),v,1.1)
    if mode=='curbs':
        # intentionally no guides to expose the problem
        pass

def geometry(kind='house',stage=4,eye=None,vx=474,scene=False,peak_y=300):
    v=(vx, eye if eye is not None else (253 if kind=='volume' else 154))
    F=[(94,58),(288,58),(288,231),(94,231)]
    t=.54;B=[lerp(p,v,t) for p in F]
    A,D,E,G=F;Ab,Db,Eb,Gb=B
    def plane(face,fill=None,w=1.3):poly(face,fill,GRAPH,w)
    def front_window(x0,y0,x1,y1,fill='#cad8d1'):
        rect(x0,y0,x1-x0,y1-y0,fill,GRAPH,.9)
        line(((x0+x1)/2,y0),((x0+x1)/2,y1),GRAPH,.65)
        line((x0,(y0+y1)/2),(x1,(y0+y1)/2),GRAPH,.65)
    def zt(z):return 1-4/z
    def sidewin(z0,z1,ya=112,yb=183,fill='#cad8d1'):
        t0,t1=zt(z0),zt(z1);a=(D[0],ya);b=(D[0],yb)
        pts=[lerp(a,v,t0),lerp(a,v,t1),lerp(b,v,t1),lerp(b,v,t0)]
        plane(pts,fill,.9)
        line(lerp(a,v,zt((z0+z1)/2)),lerp(b,v,zt((z0+z1)/2)),GRAPH,.65)
        line(lerp((D[0],(ya+yb)/2),v,t0),lerp((D[0],(ya+yb)/2),v,t1),GRAPH,.65)
        return pts
    def block(full=True,shade=True):
        if v[1]>E[1]:
            plane([G,E,Eb,Gb],SAND if shade else None)
            if shade:hatch_quad(G,E,Eb,Gb,14,'#bbbdb3')
        elif v[1]<D[1]:
            plane([A,D,Db,Ab],SAND if shade else None)
        plane([D,Db,Eb,E],SHADE if shade else None)
        if shade:hatch_quad(D,E,Eb,Db,18,'#b8bdb4')
        plane(F,'#fbfaf6' if shade else None,1.55)
    if kind=='volume':
        if stage<=2:
            horizon(v);plane(F,None,1.6)
            if stage==2:
                for p in F:guide(p,v)
            return
        if stage==3:
            horizon(v)
            for p in F:guide(p,v)
            plane(F,None,1.4);plane(B,None,.8)
            for a,b in zip(F,B):line(a,b,GRAPH,1.05)
            return
        block(True,True);horizon(v)
        for a,b in [(E,Eb),(D,Db)]:guide(b,v)
        return
    if kind=='windows':
        block(True,stage>=4)
        if stage==0:horizon(v);return
        if stage==1:horizon(v);rect(127,58,50,115,None,TEAL,1.2);return
        rect(127,58,50,115,'#d9e1db' if stage>=4 else None,GRAPH,1.25)
        if stage>=4:circle((166,112),2,GRAPH)
        if stage==2:
            horizon(v)
            for y in (112,183):guide((D[0],y),v)
            a=lerp((D[0],112),v,zt(4.65));b=lerp((D[0],183),v,zt(4.65));line(a,b,GRAPH,1.8);return
        if stage==3:
            horizon(v)
            for y in (112,183):guide((D[0],y),v)
            sidewin(4.65,5.45,fill=None);return
        # two equal real widths on receding wall, true centre indicated by X
        front_window(208,120,261,182)
        sidewin(4.65,5.45)
        sidewin(6.55,7.35)
        a,b,d,e=D,Db,Eb,E
        if not scene:
            guide(a,d,.8);guide(b,e,.8)
            tm=t/(2-t); center=lerp(lerp(D,E,.5),v,tm)
            circle(center,3,RUST);line(center,(center[0]+23,center[1]-55),RUST,.6);txt(center[0]+25,center[1]-60,'true middle',13,'Note',RUST)
            horizon(v)
        return
    # house: gable is frontal; all ridge/eaves recede to VP
    if stage==0:block(True,False);horizon(v);return
    if stage==1:block(True,False);horizon(v);guide(A,E);guide(D,G);return
    peak=((G[0]+E[0])/2,peak_y);peakb=lerp(peak,v,t)
    if stage==2:
        block(True,False);horizon(v);guide(A,E);guide(D,G)
        guide(((A[0]+D[0])/2,A[1]),peak)
        plane([G,E,peak],None,1.6);return
    if stage==4 and scene:
        for a,b in [((48,35),lerp((48,35),v,.55)),((298,35),lerp((298,35),v,.62)),((27,50),(573,50))]:line(a,b,LIGHT,.65)
        for ss in range(4):
            z=ss/9
            a=lerp((42,27),v,z);b=lerp((295,27),v,z);line(a,b,LIGHT,.5)
    block(True,stage>=4)
    if stage==3:
        horizon(v);plane([G,E,peak],None,1.5);guide(peak,v);line(peak,peakb,GRAPH,1.6);line(peakb,Eb,GRAPH,1.4)
        return
    plane([E,Eb,peakb,peak],'#b5c1b9',1.2)
    hatch_quad(E,peak,peakb,Eb,18,'#82948c')
    plane([G,E,peak],'#f6f3e9',1.5)
    # roof seam and restrained eave
    rough(G,peak,GRAPH,1.5);rough(E,peak,GRAPH,1.5);rough(peak,peakb,GRAPH,1.65)
    rect(132,58,52,109,'#bfcac1',GRAPH,1.1);circle((173,111),2,GRAPH)
    for xx in [120,221]:front_window(xx,175,xx+39,209)
    if peak_y>=289: front_window(173,243,200,265)
    sidewin(4.65,5.45);sidewin(6.55,7.35)
    # fine masonry and base shadow
    for j in range(6):
        yy=70+j*8
        for l in [102,262]:line((l,yy),(l+12+(j%3)*4,yy),'#b6b9b0',.45)
    if scene:
        for i,(x,y,s) in enumerate([(75,54,1.2),(57,47,.8),(396,55,1.2),(427,49,.85),(455,45,.6)]):plant(x,y,s,10+i)
        for j in range(18):
            a=(92+j*11,48-j*.11);line(a,(a[0]+18,a[1]-3),'#b1b9ae',.55)
        # draw light projection extensions only as a secondary teaching layer on the hero
        guide(peakb,v);guide(Eb,v);horizon(v)
    else:
        horizon(v);guide(peakb,v)

def book_edge(y=165):
    # three level books relative to eye height; the viewer keeps gaze level
    v=(535,y);horizon(v)
    for idx,(yy,cap) in enumerate([(52,'below'),(y,'at'),(276,'above')]):
        cx=110+idx*155
        a=(cx-54,yy);b=(cx+34,yy);tb=lerp(b,v,.18);ta=lerp(a,v,.18)
        if idx==1:line(a,b,GRAPH,3.2)
        else:
            poly([a,b,tb,ta],SAND,GRAPH,1.1)
            poly([a,b,(b[0],b[1]-8),(a[0],a[1]-8)],'#bfc9bf',GRAPH,.8)
        txt(cx,yy-26,cap,17,'Note',MUTED,'center')

def volume_variants():
    # Each mini panel has its own aligned rectangular face and identical VP.
    for i,eye in enumerate([275,146,20]):
        c.saveState();c.translate(i*200,88);c.scale(.33,.5)
        geometry('volume',4,eye)
        c.restoreState()
        txt(i*200+100,44,['Below eye level','Across eye level','Above eye level'][i],15,'Sans',MUTED,'center')

def horizon_variants():
    for i,eye in enumerate([73,165,255]):
        c.saveState();c.translate(i*200,88);c.scale(.33,.5)
        street('found',eye,300,False);c.restoreState()
        txt(i*200+100,44,['Tilt up','Level view','Tilt down'][i],15,'Sans',MUTED,'center')

L=[
dict(no='1.1',id='op.horizon',title='The Horizon',subtitle='Find the height of your eyes.',idea='The horizon is your eye level. In a level view, parallel horizontal lines going away from you meet at a vanishing point on it.',observe='Stand facing a flat street. Follow the two curbs with your eyes. Indoors, lift a flat book until its cover looks edge-on.',rule='The horizon exists even when no skyline is visible.',hero=lambda:street('annotated'),
steps=[('Trace the curbs','Start with two fragments of a straight, level road.',lambda:street('start')),('Extend lightly','Continue both edges until they intersect.',lambda:street('extend')),('Mark VP and horizon','Draw a horizontal line through their meeting point.',lambda:street('found')),('Change your view','Tilt down and the horizon rises in the frame. Compare other viewpoints on the next page.',lambda:street('found',255,300,False))],
guided='Extend the curb fragments. Mark the vanishing point, then draw the horizon through it. Try a second view on spare paper with the horizon higher.',starter=lambda:street('guided',176,370,False),answer=lambda:street('found',176,370,False),
free='Draw a straight corridor or flat street from life. Start with the horizon, establish one VP, then add the floor or road edges.',
checks=['My horizon marks eye level.','Both depth edges meet at one VP.','I kept the horizon horizontal.'],extra='A level book cover looks edge-on at eye level; raising your body alone does not move the horizon in a level, centered camera.',reward='Your plot: sky and ground.'),
dict(no='1.2',id='op.road',title='The Road',subtitle='Create depth with converging lines.',idea='In a straight, level road aligned with the view, both curbs, pavement edges and road markings share one vanishing point.',observe='Lay two pencils parallel on a table. View them from the end. Their apparent gap narrows with distance.',rule='Depth goes to the VP; crosswise joins stay horizontal.',hero=lambda:street('annotated'),
steps=[('Horizon and VP','Choose eye level. Put the VP on the horizon.',lambda:horizon((300,153))),('Draw the road','Join the two near road edges to the same VP.',lambda:street('road')),('Add the pavement','Add two more depth lines and shorter distant dashes.',lambda:street('roadguides')),('Build a street','Add upright posts and building faces. Finish with light tone.',lambda:street('finished'))],
guided='From the marked VP, draw two road edges. Add pavements, centre dashes and one upright lamp post. Keep the far marks smaller.',
starter=lambda:horizon((365,174)),answer=lambda:street('roadanswer',174,365),
free='Design a railway track. Draw the rails toward one VP and place horizontal sleepers between them. Make the intervals appear closer farther away.',
checks=['Rails share the same VP.','Sleepers stay horizontal.','Gaps shrink into the distance.'],extra='For this lesson estimate the gaps by eye; precise equal spacing is a separate Unit 2 construction.',reward='Road and pavement.'),
dict(no='1.3',id='op.volume',title='The First Volume',subtitle='Turn a flat shape into space.',idea='A frontal rectangle becomes a box when its corners project toward the vanishing point. Move the back edge to choose its depth.',observe='Lift a small box without tilting it. Below your eyes you see its top; above your eyes you see its underside.',rule='Front and back edges stay horizontal or vertical.',hero=lambda:geometry('volume',4),
steps=[('Draw a front face','Draw the horizon, VP and a frontal rectangle.',lambda:geometry('volume',1)),('Project the corners','Use light lines from all four corners to the VP.',lambda:geometry('volume',2)),('Choose the depth','Place the back rectangle on those rays.',lambda:geometry('volume',3)),('Ink visible edges','Erase hidden lines. Hatch the top and side with different tones.',lambda:geometry('volume',4))],
guided='Complete the rectangle into a box using the marked VP. Choose a depth and ink only visible edges. Shade one plane.',
starter=lambda:geometry('volume',1),answer=lambda:geometry('volume',4),
free='Draw three boxes: one entirely below the horizon, one crossing it and one entirely above it. Keep each front face parallel to the picture plane.',
checks=['Each box recedes to the VP.','Top is visible below the horizon.','Bottom is visible above the horizon.'],extra='The face that crosses eye level shows neither its horizontal top nor its bottom.',reward='Your first building block.'),
dict(no='1.4',id='op.windows-doors',title='Windows & Doors',subtitle='Place details on a receding wall.',idea='A door on the frontal wall stays rectangular. A window on a receding wall uses the same depth VP as that wall.',observe='Draw an X on a rectangular card. Turn it slowly. Its apparent midpoint shifts, but the diagonals still find the projected centre.',rule='The diagonals find the true middle of a plane in perspective.',hero=lambda:geometry('windows',4,scene=True),
steps=[('The front door','Start with a box and a rectangular front door.',lambda:geometry('windows',1)),('Window height','Mark the near vertical edge. Aim top and bottom guides at the VP.',lambda:geometry('windows',2)),('Close the window','Choose the far vertical edge between those guides.',lambda:geometry('windows',3)),('Repeat in depth','Draw an X across the wall to find its centre. Fit a window in each half.',lambda:geometry('windows',4))],
guided='Draw the front door. Add two windows to the side wall using light VP guides. Find the wall centre with an X before placing the second window.',
starter=lambda:geometry('windows',0),answer=lambda:geometry('windows',4),
free='Design your own studio facade. Include a front door and at least two side windows. Extend their horizontal depth edges in pencil to test the alignment.',
checks=['Front door is rectangular.','Side window guides meet the VP.','Far window appears narrower than near.'],extra='Equal physical windows look narrower farther away. Use the wall centre to plan the two bays; exact repeated widths are taught in Unit 2.',reward='Doors and windows for your block.'),
dict(no='1.5',id='op.first-house',title='My First House',subtitle='Build a roof from a simple box.',idea='Find the centre of the frontal wall with its diagonals. Raise the roof peak above that centre; project the ridge toward the same VP as the side wall.',observe='Look at a gabled roof. Separate the house into a rectangular block and a triangular prism. Notice how the ridge runs in depth.',rule='Only edges parallel to the depth direction use this VP.',hero=lambda:geometry('house',4,scene=True),
steps=[('Find the centre','Draw the block and its front-face diagonals.',lambda:geometry('house',1)),('Raise the peak','Place the peak vertically above the centre. Draw the front gable.',lambda:geometry('house',2)),('Project the roof','Aim the ridge at the VP; stop at the back plane and connect to the back eave.',lambda:geometry('house',3)),('Complete the house','Ink the visible outline, add windows and a door, then shade one roof slope.',lambda:geometry('house',4,scene=True))],
guided='Complete the house from the starter box. Find the centre, construct a gable, project the ridge and close the back roof. Add a door and windows.',
starter=lambda:geometry('house',0),answer=lambda:geometry('house',4,scene=True),
free='Invent a small house for your street. Change its height, roof pitch, door and windows. Add one path or planted area as a finishing detail.',
checks=['Peak sits above the front centre.','Ridge and side-wall edges meet one VP.','Hidden lines are erased.'],extra='Your house is the end of the first chapter. Try drawing it again without guides, then compare your two sketches.',reward='Your finished house.')
]
def start(name,n,title):
    global c,page,total,document_kind
    document_kind='book' if name.endswith('_Book.pdf') else ('workbook' if name.endswith('_Workbook.pdf') else 'lesson')
    c=canvas.Canvas(str(OUT/name),pagesize=(W,H),pageCompression=1)
    c.setTitle(title);c.setAuthor('Perspective Sketch');c.setSubject('Original one-point perspective learning materials');page=0;total=n
def begin(section,tag):
    # functional reading and lesson identification
    txt(M,H-33,'PERSPECTIVE / SKETCH',10,'Bold',DARK)
    txt(W-M,H-33,tag.upper(),10,'Bold',MUTED,'right')
    line((M,H-44),(W-M,H-44),PALE,.65)
    rect(M,H-53,28,2,TEAL,None)
def end(l=None):
    global page
    page+=1
    line((M,35),(W-M,35),PALE,.6)
    label='MY FIRST STREET  /  ONE-POINT FOUNDATIONS'
    if l:label+='  /  '+l['no']+' '+l['title'].upper()
    txt(M,19,label,8.4,'Bold',MUTED)
    txt(W-M-52,19,'perspective-sketch.com',8.5,'Sans',MUTED,'right')
    c.linkURL('https://perspective-sketch.com',(W-M-159,12,W-M-51,29),relative=0)
    txt(W-M,19,f'{page:02d} / {total:02d}',8.8,'Bold',DARK,'right')
    c.showPage()
def title(t,sub=None):
    txt(M,H-97,t,35,'Display',DARK)
    if sub:txt(M,H-122,sub,14,'Sans',MUTED)
def label(x,y,s):txt(x,y,s.upper(),10.5,'Bold',TEAL)
def observe(l):
    if document_kind=='book':
        c.bookmarkPage(l['id']);c.addOutlineEntry(l['no']+' '+l['title'],l['id'])
    begin('observe',l['no']+' / OBSERVE')
    title(l['title'],l['subtitle'])
    x=M;y=H-174
    label(x,y,'The principle');y=para(x,y-20,l['idea'],184,14,19)-22
    label(x,y,'Look around');y=para(x,y-20,l['observe'],184,12.5,17)-21
    rect(x,y-69,182,70,WARM,None)
    label(x+11,y-16,'Remember')
    para(x+11,y-33,l['rule'],159,11.7,14.6,font='Sans')
    # big illustration, no grid bars
    art(243,130,560,302,l['hero'])
    if l['id'] in ['op.horizon','op.road']:
        txt(523,113,'A flat street. Every curb runs toward the same point.',11,'Sans',MUTED,'center')
    elif l['id']=='op.volume':
        txt(523,113,'The face stays true; the side edges reveal depth.',11,'Sans',MUTED,'center')
    elif l['id']=='op.windows-doors':txt(523,113,'Notice how the side windows shrink into the distance.',11,'Sans',MUTED,'center')
    else:txt(523,113,'The ridge and the receding wall share one vanishing point.',11,'Sans',MUTED,'center')
    line((244,88),(804,88),PALE,.65)
    txt(244,67,'CITY RESULT',9,'Bold',TEAL);txt(334,67,l['reward'],12,'Sans',INK)
    end(l)
def construct(l):
    begin('construct',l['no']+' / CONSTRUCT')
    title('Build it, line by line',l['title']+'  /  Work lightly before you ink.')
    # slight offset in composition: step image on top, concise instruction directly below
    left=38;gap=28;cw=(W-2*M-gap)/2
    for i,(t,caption,fn) in enumerate(l['steps']):
        col=i%2;row=i//2;xx=left+col*(cw+gap); yy=280-row*194
        line((xx,yy+162),(xx+cw,yy+162),PALE,.55)
        txt(xx,yy+143,f'0{i+1}',13,'Bold',RUST)
        txt(xx+32,yy+143,t,16,'Bold',INK)
        art(xx+8,yy+1,cw-16,138,fn)
        para(xx,yy-10,caption,cw,11.6,14.4,'Sans',MUTED)
    end(l)
def guided(l):
    if document_kind=='workbook':
        c.bookmarkPage(l['id']);c.addOutlineEntry(l['no']+' '+l['title'],l['id'])
    begin('guided',l['no']+' / PRACTICE 01')
    title('Your turn',l['title']+'  /  Guided construction')
    label(M,422,'Task')
    y=para(M,400,l['guided'],157,13.2,18)-28
    label(M,y,'Pencil first')
    para(M,y-19,'Use an HB pencil or a light digital brush. Ink only when the geometry is correct.',152,12,16,col=MUTED)
    rect(215,92,589,345,None,LIGHT,.7)
    art(222,101,575,329,l['starter'])
    txt(215,72,'Complete the drawing inside this frame.',11,'Sans',MUTED)
    end(l)
def independent(l):
    begin('independent',l['no']+' / PRACTICE 02')
    title('Draw from observation',l['title']+'  /  Independent sketch')
    para(M,438,l['free'],W-2*M,13,16,col=INK)
    rect(M,126,W-2*M,284,None,LIGHT,.7)
    label(M,101,'Check your work')
    for i,s in enumerate(l['checks']):
        x=M+i*258;rect(x,67,10,10,None,TEAL,.8);para(x+16,70,s,225,11,13)
    end(l)

def bookview(yy):
    v=(490,164);horizon(v)
    a=(100,yy);b=(325,yy);ta=lerp(a,v,.33);tb=lerp(b,v,.33)
    if abs(yy-v[1])<2:line(a,b,GRAPH,4.0);line(b,tb,GRAPH,2)
    elif yy<v[1]:
        poly([a,b,tb,ta],SAND,GRAPH,1.7)
        poly([a,b,(b[0],b[1]-11),(a[0],a[1]-11)],SHADE,GRAPH,1.2)
        for j in range(1,8):
            x=lerp(a,b,j/8);xx=lerp(ta,tb,j/8);line(x,xx,LIGHT,.6)
    else:
        poly([a,b,tb,ta],SHADE,GRAPH,1.7)
        poly([a,b,(b[0],b[1]+10),(a[0],a[1]+10)],SAND,GRAPH,1.2)
        for j in range(1,8):
            x=lerp(a,b,j/8);xx=lerp(ta,tb,j/8);line(x,xx,LIGHT,.6)
def track(vx=335,vy=186):
    v=(vx,vy);a=(95,20);b=(535,20)
    poly([a,b,v],ROAD,None)
    for j in range(12):
        z=3+j*1.9; t=1-3/z;ta=lerp(a,v,t);tb=lerp(b,v,t)
        t2=1-3/(z+.32);qa=lerp(a,v,t2);qb=lerp(b,v,t2)
        poly([ta,tb,qb,qa],'#c4c8bc',GRAPH,.65)
    for q in (a,b):
        rough(q,v,GRAPH,2)
        rough((q[0]+(5 if q==a else -5),q[1]),v,GRAPH,.9)
    horizon(v)
def wall_x(stage):
    v=(535,161);a=(65,50);b=(65,278);depth=.69;da=lerp(a,v,depth);db=lerp(b,v,depth)
    poly([a,da,db,b],'#f6f5ef',GRAPH,1.6)
    horizon(v)
    tm=depth/(2-depth)
    center=lerp(lerp(a,b,.5),v,tm)
    if stage>=2:
        guide(a,db,1.3);guide(b,da,1.3)
        circle(center,4,RUST)
        line(lerp(a,v,tm),lerp(b,v,tm),TEAL,1.2)
        if stage==2:txt(center[0]+8,center[1]-16,'middle',16,'Note',RUST)
    if stage>=3:
        for z0,z1 in [(4.7,5.9),(9.2,10.4)]:
            t0,t1=1-4/z0,1-4/z1
            low=lerp(a,b,.33);hi=lerp(a,b,.78)
            poly([lerp(low,v,t0),lerp(low,v,t1),lerp(hi,v,t1),lerp(hi,v,t0)],'#c6d8cc',GRAPH,1.2)
def field(l):
    no=l['no'];begin('field',no+' / VISUAL STUDY')
    data={
    '1.1':('One eye level, three views','Keep your head still. Lift a flat sketchbook without tilting it.',
      [('Below your eyes','You can see the top surface.',lambda:bookview(55)),('At eye level','The flat cover appears edge-on.',lambda:bookview(164)),('Above your eyes','You can see the underside.',lambda:bookview(272))],
      'Now try it in a room.','Find a shelf at eye height; its level plane lines up with the horizon. In a level camera the horizon remains centered as camera height changes. Tilting up or down shifts it in the frame.'),
    '1.2':('Same rule, new scenes','One family of parallel horizontal depth lines, one VP.',
      [('Centered road','Start with a central VP.',lambda:street('roadguides',153,300)),('Off-center road','A cropped view can shift the VP.',lambda:street('roadguides',170,422)),('Railway','The crosswise sleepers stay horizontal.',lambda:track())],
      'Look for the rhythm.','Compare the spacing between sleepers near you and far away. Draw the gaps smaller in the distance; Unit 2 explains how to construct exact equal spacing.'),
    '1.3':('Above, on and below','Keep the front face unchanged. Change its relationship to eye level.',
      [('Below the horizon','You see the top and the side.',lambda:geometry('volume',4,eye=275)),('Crossing the horizon','Neither top nor bottom is visible.',lambda:geometry('volume',4,eye=145)),('Above the horizon','You see the underside and the side.',lambda:geometry('volume',4,eye=21))],
      'Observe before drawing.','Move a box up and down without tilting it. Try to predict which horizontal face you will see before you look. Then repeat on paper with three different shapes.'),
    '1.4':('Find the middle in depth','A wall is still a rectangle in the world, even when it looks narrower on paper.',
      [('Project the wall','Both depth edges meet the VP.',lambda:wall_x(1)),('Cross the diagonals','Their intersection finds the true centre.',lambda:wall_x(2)),('Place the openings','Use both halves. The farther window looks smaller.',lambda:wall_x(3))],
      'Check the geometry.','Run a ruler along the top and bottom of each side window. Both edges must aim at the same VP. Vertical window edges must stay upright.'),
    '1.5':('One house, three roof pitches','Keep the block and VP fixed. Change only the height of the front peak.',
      [('Low pitch','A shallow triangular gable.',lambda:geometry('house',4,scene=True,peak_y=270)),('Medium pitch','Raise the centre peak.',lambda:geometry('house',4,scene=True,peak_y=298)),('Steep pitch','A taller gable, same ridge VP.',lambda:geometry('house',4,scene=True,peak_y=321))],
      'Design with a purpose.','Choose a roof pitch and make your own variation. The front gable changes shape, but its ridge continues toward the same depth VP. Keep the back gable on the back plane.')
    }
    t,sub,items,note,desc=data[no];title(t,sub)
    cw=(W-2*M-28)/3
    for i,(cap,small,fn) in enumerate(items):
        x=M+i*(cw+14)
        line((x,433),(x+cw,433),PALE,.65)
        art(x,239,cw,178,fn)
        txt(x,222,cap,16,'Bold',DARK)
        para(x,204,small,cw,12,15,col=MUTED)
    rect(M,78,W-2*M,88,WARM,None)
    label(M+14,145,note)
    para(M+14,125,desc,W-2*M-28,13.2,17)
    end(l)

def answer(l):
    if document_kind=='workbook':c.bookmarkPage('answer_'+l['id'])
    begin('solution',l['no']+' / CHECK')
    title('Compare & correct','Guided solution. Your independent sketch may look different.')
    label(M,418,'What matters')
    y=400
    for i,s in enumerate(l['checks']):
        txt(M,y,str(i+1).zfill(2),10,'Bold',RUST)
        y=para(M+25,y,s,153,12,16)-15
    label(M,y-6,'Field note')
    para(M,y-26,l['extra'],175,11.7,16,col=MUTED)
    art(230,101,574,329,l['answer'])
    line((230,89),(804,89),PALE,.7)
    txt(230,67,'Review your independent sketch before moving to the next lesson.',11,'Sans',MUTED)
    end(l)
def cover(kind):
    begin('cover','CHAPTER 01 / '+kind)
    title('My First Street')
    txt(M,H-132,'ONE-POINT FOUNDATIONS',15,'Bold',TEAL)
    # bold cover plate with large original architectural composition
    art(220,125,584,337,lambda:street('finished',160,350) if kind=='Illustrated handbook' else geometry('house',4,scene=True))
    txt(M,338,'Learn to see',25,'Display',DARK)
    txt(M,306,'in perspective.',25,'Display',DARK)
    para(M,264, 'Five lessons take you from a line on paper to a small house of your own.',176,14,19,col=MUTED)
    rect(M,155,158,43,DARK,None)
    txt(M+79,172,kind.upper(),10.2,'Bold','#ffffff','center')
    line((M,118),(W-M,118),PALE,.65)
    txt(M,92,'Pencil, eraser, ruler and a curious eye.',12,'Sans',MUTED)
    txt(W-M,92,'A4 LANDSCAPE  /  PRINT EDITION',10,'Bold',TEAL,'right')
    end()
def contents(kind):
    begin('contents','CHAPTER 01 / CONTENTS')
    title('A street, one lesson at a time','Five small drawings. One connected idea.')
    for i,l in enumerate(L):
        y=419-68*i
        line((M,y+17),(W-M,y+17),PALE,.7)
        txt(M,y-4,l['no'],15,'Bold',RUST)
        txt(M+53,y-2,l['title'],22,'Display',DARK)
        txt(M+53,y-22,l['subtitle'],12,'Sans',MUTED)
        art(W-M-226,y-34,145,49,l['hero'])
        p=(3+i*(3 if kind=='Book' else 2))
        txt(W-M,y-2, f'{p:02d}',13,'Bold',TEAL,'right')
        c.linkRect('',l['id'],(M,y-34,W-M,y+16),relative=0,thickness=0)
    end()
def final_street():
    v=(474,154)
    poly([(405,4),(591,4),v],ROAD,None)
    for q in [(405,4),(591,4),(376,4),(600,4)]:rough(q,v,GRAPH,1.1)
    for k in [0,.27,.46,.61,.72,.80,.85,.9]:
        a=lerp((498,4),v,k);b=lerp((498,4),v,k+.035)
        line(a,b,'#92998d',1.1)
    # Keep landscaping off the roadway in the capstone.
    line((45,51),(357,51),LIGHT,.7)
    line((82,42),(335,42),LIGHT,.55)
    geometry('house',4,scene=False)
    for i,(x,y,k) in enumerate([(68,54,1.0),(48,44,.75),(345,46,.8)]):plant(x,y,k,51+i)
def capstone():
    begin('chapter','CHAPTER 01 / FIELD STUDY')
    title('The street is yours','One project brings all five lessons together.')
    label(M,422,'Your challenge')
    y=para(M,401,'Draw a straight street with a house in the foreground. Start with eye level, set a VP, establish the road, build a volume, then place the openings and roof.',194,13,18)-22
    label(M,y,'Finish with care')
    para(M,y-20,'Use fine graphite or ink; reserve your darkest strokes for nearby edges. Reduce details in the distance.',194,12,17,col=MUTED)
    art(250,130,554,300,final_street)
    line((M,92),(W-M,92),PALE,.65);txt(M,66,'Continue online: open Learn in Perspective Sketch and practise with the same tools.',12,'Sans',MUTED)
    end()
def answer_index():
    begin('contents','CHAPTER 01 / SOLUTIONS')
    title('Check your construction','Compare after drawing. Correct geometry matters more than identical style.')
    for i,l in enumerate(L):
        y=406-i*65;txt(M,y,l['no'],12,'Bold',RUST);txt(M+50,y,l['title'],19,'Display',DARK);txt(W-M,y,f'{14+i:02d}',12,'Bold',TEAL,'right')
        para(M+50,y-19,l['checks'][0]+' '+l['checks'][1],600,11.5,14,col=MUTED)
        line((M,y-29),(W-M,y-29),PALE,.6)
        c.linkRect('','answer_'+l['id'],(M,y-29,W-M,y+20),relative=0,thickness=0)
    end()
# Five complete independent lesson PDFs
for l in L:
    name='PS_Lesson_'+l['no'].replace('.','_')+'_'+l['title'].replace(' ','_').replace('&','and')+'.pdf'
    start(name,6,'Perspective Sketch | '+l['title'])
    for fn in [observe,construct,field,guided,independent,answer]:fn(l)
    c.save()
# Chapter book: instructional pages only, plus chapter project.
start('PS_My_First_Street_Book.pdf',18,'Perspective Sketch | My First Street - Book')
cover('Illustrated handbook');contents('Book')
for l in L:observe(l);construct(l);field(l)
capstone();c.save()
# Chapter workbook: two pages per lesson, and individual solutions.
start('PS_My_First_Street_Workbook.pdf',18,'Perspective Sketch | My First Street - Workbook')
cover('Practice workbook');contents('Workbook')
for l in L:guided(l);independent(l)
answer_index()
for l in L:answer(l)
c.save()
