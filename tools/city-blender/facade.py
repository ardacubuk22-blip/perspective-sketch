import bpy,math,random,sys,os
from mathutils import Vector
random.seed(5); TAU=math.tau
def reset(res,w,h,samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.max_bounces=5; S.view_settings.view_transform='Standard'
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; c.type='ORTHO'; c.ortho_scale=max(w,h); o.location=(w/2,h/2,5); S.render.resolution_x=res; S.render.resolution_y=round(res*h/w)
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); W.node_tree.nodes['Background'].inputs[1].default_value=.55
    s=bpy.data.lights.new('s','SUN'); s.energy=1.9; s.angle=.5; so=bpy.data.objects.new('s',s); so.rotation_euler=(.55,-.5,0); S.collection.objects.link(so); return S
def mat(c,r=.25,m=0,e=0,var=0):
    M=bpy.data.materials.new('m'); M.use_nodes=True; b=M.node_tree.nodes['Principled BSDF']; c=[max(0,min(1,x*(1+random.uniform(-var,var)))) for x in c]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    return M
def poly(pts,z0,z1,m,bev=.012,tilt=0):
    n=len(pts); me=bpy.data.meshes.new('p'); me.from_pydata([(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts],[],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]); me.materials.append(m); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o)
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=3; q.limit_method='ANGLE'
    o.rotation_euler=(random.uniform(-tilt,tilt),random.uniform(-tilt,tilt),0) if tilt else (0,0,0); return o
star=lambda x,y,r,k=.7,n=8,a0=0:[(x+math.cos(a0+i*math.pi/n)*(r if i%2==0 else r*k),y+math.sin(a0+i*math.pi/n)*(r if i%2==0 else r*k)) for i in range(2*n)]
def render(p): S=bpy.context.scene; S.render.filepath=p; bpy.ops.render.render(write_still=True)
GOLD=(.95,.62,.20)

def imat(path,scale,mul=(1,1,1),r=.85,rot=0):
    M=bpy.data.materials.new('i'); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=r
    g=t.nodes.new('ShaderNodeNewGeometry'); m=t.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value=(1/scale,)*3; m.inputs['Rotation'].default_value=(0,0,rot); i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(path)
    x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*mul,1)
    t.links.new(g.outputs['Position'],m.inputs['Vector']); t.links.new(m.outputs[0],i.inputs[0]); t.links.new(i.outputs[0],x.inputs[6]); t.links.new(x.outputs[2],b.inputs['Base Color']); return M
def R(x0,y0,x1,y1,z0,z1,m,b=.012): return poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,m,b)
def arch(cx,y0,w,h,n=14): return [(cx-w/2,y0),(cx+w/2,y0)]+[(cx+math.cos(a)*w/2,y0+h-w/2+math.sin(a)*w/2) for a in [i*math.pi/n for i in range(n+1)]]
GL=[]
def hole(pts,z=-.16):
    m=mat(random.choice([(.10,.17,.22),(.13,.20,.25),(.09,.14,.19)]),.08); m.name='glass'; o=poly(pts,z-.02,z,m,0); return o
def wall(W,H,m,holes):
    """a wall with real openings: outer sheet minus holes, extruded back"""
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.09
    for pts in [[(-1,-1),(W+1,-1),(W+1,H+1),(-1,H+1)]]+holes:
        s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,pts): p.co=(*q,0,1)
    o=bpy.data.objects.new('w',cu); o.location.z=-.09; cu.materials.append(m); bpy.context.scene.collection.objects.link(o)
def frame(cx,y,w,h,m,cols=2,rows=3,t=.07,z=-.10,arched=False):
    x0,x1=cx-w/2,cx+w/2
    for i in range(cols+1): x=x0+w*i/cols; k=t if i in(0,cols) else t*.62; R(x-k/2,y,x+k/2,y+h,-.17,z,m,.006)
    for i in range(rows+1): q=y+h*i/rows; k=t if i in(0,rows) else t*.5; R(x0,q-k/2,x1,q+k/2,-.17,z,m,.006)
def curtains(cx,y,w,h,k):
    m=mat((.86,.80,.70),.9,var=.08)
    if k==0: return
    d=w*(.16+.12*random.random())
    for s in(-1,1): poly([(cx+s*w/2,y),(cx+s*(w/2-d*.7),y),(cx+s*(w/2-d*1.25),y+h),(cx+s*w/2,y+h)][::s],-.18,-.155,m,.004)
    if k==2: R(cx-w/2,y+h*.62,cx+w/2,y+h,-.18,-.15,m,.004)
def flowers(cx,y,w):
    R(cx-w/2,y-.24,cx+w/2,y,.02,.26,mat((.55,.28,.18),.8)); g=mat((.12,.26,.10),.9); reds=[mat(c,.7) for c in((.85,.16,.14),(.92,.50,.60),(.95,.80,.30))]
    for i in range(46):
        a=cx-w/2+random.random()*w; b=y+random.random()*.24-.04; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.035+.035*random.random(),location=(a,b,.16+.1*random.random())); bpy.context.object.data.materials.append(g if i%3 else random.choice(reds))
def shot(name,W,H,px,night):
    S=bpy.context.scene; S.render.resolution_x=round(W*px); S.render.resolution_y=round(H*px); c=S.camera; c.data.ortho_scale=max(W,H); c.location=(W/2,H/2,6); S.render.filepath=f'/home/claude/bl/city/tex/{name}.png'; bpy.ops.render.render(write_still=True)
    warm=[mat(c,.5,0,e) for c,e in(((1,.62,.26),1.),((1,.74,.42),1.),((1,.55,.20),.85))]; blk=mat((0,0,0),1)
    for o in S.objects:
        if o.type in('MESH','CURVE'):
            g=o.data.materials and o.data.materials[0].name.startswith('glass'); 
            for i in range(len(o.data.materials)): o.data.materials[i]=random.choice(warm) if g else blk
        if o.type=='LIGHT': o.hide_render=True
    S.world.node_tree.nodes['Background'].inputs[1].default_value=0; S.cycles.samples=8; S.render.filepath=f'/home/claude/bl/city/tex/{name}-glow.png'; bpy.ops.render.render(write_still=True)
def begin(W,H): 
    S=reset(100,W,H,48); S.world.node_tree.nodes['Background'].inputs[1].default_value=.62; S.objects['s'].data.energy=1.5; S.objects['s'].rotation_euler=(-.62,.42,0); S.objects['s'].data.angle=.25; return S
B,F=2.6,3.4; W,H=3*B,2*F; PL='/home/claude/bl/ph/painted_plaster_wall.jpg'
def cells(): return [(i*B+B/2,j*F,i,j) for j in range(2) for i in range(3)]
want=sys.argv[1:]
def on(n): return not want or n in want
WHITE=(.86,.83,.76)
if on('shutter'):
    begin(W,H); random.seed(2); ho=[]; wh=mat(WHITE,.5)
    for cx,y,i,j in cells(): ho.append([(cx-.55,y+.75),(cx+.55,y+.75),(cx+.55,y+2.85),(cx-.55,y+2.85)])
    wall(W,H,imat(PL,2.6,(1.32,1.34,1.30)),ho)
    for (cx,y,i,j),h in zip(cells(),ho):
        hole(h); curtains(cx,y+.75,1.1,2.1,(i+j)%3); frame(cx,y+.8,1.0,2.0,wh,2,3); g=mat([(.10,.32,.30),(.10,.32,.30),(.12,.36,.33)][i],.55)
        for s in(-1,1):
            closed=(i==1 and j==0 and s==1); x=cx+s*(.28 if closed else .86); R(x-.27,y+.74,x+.27,y+2.86,-.05 if closed else .0,.0 if closed else .06,g)
            for k in range(17): R(x-.21,y+.86+k*.115,x+.21,y+.93+k*.115,.05,.085,g,.004) if not closed else None
        R(cx-.72,y+.62,cx+.72,y+.74,0,.16,wh); R(cx-.66,y+2.88,cx+.66,y+3.0,0,.08,wh)
        if (i+2*j)%3==0: flowers(cx,y+.98,1.05)
    for j in(0,1,2): R(-1,j*F-.07,W+1,j*F+.07,0,.09,wh)
    shot('shutter',W,H,110,0)
if on('classic'):
    begin(W,H); random.seed(4); ho=[]; wh=mat((.88,.85,.78),.55); st=imat(PL,3,(1.30,1.27,1.18))
    for cx,y,i,j in cells(): ho.append([(cx-.52,y+.62),(cx+.52,y+.62),(cx+.52,y+2.72),(cx-.52,y+2.72)])
    wall(W,H,st,ho)
    for (cx,y,i,j),h in zip(cells(),ho):
        hole(h); curtains(cx,y+.62,1.04,2.1,(i*2+j)%3); frame(cx,y+.66,.96,2.02,wh,2,1); R(cx-.48,y+2.0,cx+.48,y+2.07,-.17,-.1,wh)
        for s in(-1,1): R(cx+s*.62-.10,y+.62,cx+s*.62+.10,y+2.74,0,.09,wh); R(cx+s*.60-.07,y+.30,cx+s*.60+.07,y+.52,0,.14,wh)
        R(cx-.80,y+.50,cx+.80,y+.62,0,.20,wh); R(cx-.76,y+2.74,cx+.76,y+2.86,0,.14,wh)
        if (i+j)%2==0: poly([(cx-.84,y+2.86),(cx+.84,y+2.86),(cx,y+3.22)],0,.17,wh); poly([(cx-.5,y+2.92),(cx+.5,y+2.92),(cx,y+3.12)],.1,.12,mat((.70,.66,.58),.7),.004)
        else: poly([(cx-.84,y+2.86),(cx+.84,y+2.86)]+[(cx+.84*math.cos(a),y+2.86+.36*math.sin(a)) for a in [k*math.pi/12 for k in range(1,12)]],0,.17,wh)
    for i in range(4): R(i*B-.14,-1,i*B+.14,H+1,0,.07,wh)
    for j in(0,1,2): R(-1,j*F-.10,W+1,j*F+.10,0,.13,wh)
    shot('classic',W,H,110,0)
if on('brick'):
    begin(W,H); random.seed(6); ho=[]; wh=mat(WHITE,.55); br=imat('/home/claude/bl/ph/brick_wall_10.jpg',1.95,(4.6,3.5,2.7))
    for cx,y,i,j in cells(): ho.append(arch(cx,y+.7,1.25,2.25))
    wall(W,H,br,ho)
    for (cx,y,i,j),h in zip(cells(),ho):
        hole(h); curtains(cx,y+.7,1.25,1.6,(i+j*2)%3); frame(cx,y+.72,1.18,1.6,wh,2,2); R(cx-.02,y+2.3,cx+.02,y+2.94,-.17,-.1,wh,.004)
        n=11
        for k in range(n):
            a0,a1=k*math.pi/n+.02,(k+1)*math.pi/n-.02; c=(cx,y+.7+2.25-.625); big=.20 if k!=n//2 else .30; poly([(c[0]+math.cos(a)*r,c[1]+math.sin(a)*r) for a,r in((a0,.64),(a1,.64),(a1,.64+big),(a0,.64+big))][::-1],0,.06 if k!=n//2 else .11,wh,.008)
        R(cx-.80,y+.58,cx+.80,y+.70,0,.17,wh)
    for j in(0,1,2): R(-1,j*F-.09,W+1,j*F+.09,0,.08,wh); [R(x*.26-1,j*F-.22,x*.26-.87,j*F-.09,0,.06,br,.004) for x in range(40)]
    shot('brick',W,H,110,0)
if on('timber'):
    begin(W,H); random.seed(8); ho=[]; wh=mat((.90,.87,.80),.5); pk=mat((.80,.78,.72),.65)
    for cx,y,i,j in cells(): ho+=[[(cx+s*.45-.36,y+.72),(cx+s*.45+.36,y+.72),(cx+s*.45+.36,y+2.86),(cx+s*.45-.36,y+2.86)] for s in(-1,1)]
    wall(W,H,mat((.62,.60,.55),.8),ho)
    for cx,y,i,j in cells():
        for s in(-1,1): h=(cx+s*.45); hole([(h-.36,y+.72),(h+.36,y+.72),(h+.36,y+2.86),(h-.36,y+2.86)]); curtains(h,y+.72,.72,2.14,(i+j+(s>0))%3); frame(h,y+.75,.68,2.08,wh,1,2); frame(h,y+1.79,.68,1.04,wh,2,1,.05)
        R(cx-.94,y+.58,cx+.94,y+.72,0,.15,wh); R(cx-.94,y+2.86,cx+.94,y+3.02,0,.12,wh); [R(cx+x-.07,y+.72,cx+x+.07,y+2.86,0,.08,wh) for x in(-.87,0,.87)]
    n=int(H/.17)
    for k in range(-2,n+3):
        y=k*H/40.0
        for x0,x1 in ((-1,B/2-.94),)+tuple((i*B+B/2+.94,(i+1)*B+B/2-.94) for i in range(3)): 
            o=R(x0,0,x1,H/40+.012,0,.022,pk,.003); o.location=(0,y,.0); o.rotation_euler=(-.10,0,0)
    for cx,y,i,j in cells():
        for lo,hi in((y-.4,y+.58),(y+3.02,y+3.4)):
            k0=int(lo/(H/40)); 
            for k in range(k0,int(hi/(H/40))+1): o=R(cx-.96,0,cx+.96,H/40+.012,0,.022,pk,.003); o.location=(0,k*H/40,0); o.rotation_euler=(-.10,0,0)
    for j in(0,1,2): R(-1,j*F-.11,W+1,j*F+.11,0,.12,wh)
    shot('timber',W,H,110,0)
if on('atelier'):
    begin(W,H); random.seed(9); ho=[]; fr=mat((.10,.16,.16),.45); wh=mat((.80,.76,.68),.7)
    for cx,y,i,j in cells(): ho.append([(cx-1.0,y+.62),(cx+1.0,y+.62),(cx+1.0,y+2.95),(cx-1.0,y+2.95)])
    wall(W,H,imat(PL,2.6,(1.28,1.26,1.20)),ho)
    for (cx,y,i,j),h in zip(cells(),ho):
        hole(h); 
        if (i+j)%3==1: curtains(cx,y+.62,2.0,2.3,1)
        frame(cx,y+.65,1.95,2.27,fr,4,4,.06); R(cx-1.12,y+.50,cx+1.12,y+.62,0,.16,wh); R(cx-1.12,y+2.95,cx+1.12,y+3.10,0,.07,fr)
        if i==2 and j==1: flowers(cx,y+.86,1.6)
    for i in range(4): R(i*B-.13,-1,i*B+.13,H+1,0,.05,wh)
    for j in(0,1,2): R(-1,j*F-.12,W+1,j*F+.12,0,.08,wh)
    shot('atelier',W,H,110,0)
G=4.0
if on('shop'):
    begin(W,G); random.seed(12); wd=mat((.13,.30,.27),.4); wd2=mat((.18,.38,.34),.4); gd=mat((.90,.68,.32),.3,.5); ho=[[(.35,.65),(2.45,.65),(2.45,2.95),(.35,2.95)],[(2.95,.08),(4.0,.08),(4.0,2.95),(2.95,2.95)],[(4.5,.65),(7.45,.65),(7.45,2.95),(4.5,2.95)]]
    wall(W,G,wd,ho); [hole(h,-.2) for h in ho]
    frame(1.4,.65,2.1,2.3,wd2,2,1); frame(5.975,.65,2.95,2.3,wd2,3,1); frame(3.475,.1,1.05,2.85,wd2,1,1,.12); R(2.95,.1,4.0,.75,-.2,-.1,wd2); R(3.8,1.1,3.86,1.6,-.1,-.02,gd)
    cols=[(.80,.36,.24),(.92,.74,.40),(.30,.52,.50),(.86,.80,.68),(.52,.30,.24)]
    for x0,x1 in((.45,2.35),(4.6,7.35)): # things in the window
        R(x0-.1,.68,x1+.1,.86,-.2,-.15,mat((.50,.34,.20),.7)); x=x0
        while x<x1-.2: w=.18+.3*random.random(); h=.25+.75*random.random(); R(x,.86,min(x+w,x1),.86+h,-.2,-.155,mat(random.choice(cols),.6,var=.1),.01); x+=w+.1+.12*random.random()
    for x0,x1 in((.35,2.45),(4.5,7.45)): R(x0,.12,x1,.55,0,.04,wd2); R(x0+.12,.2,x1-.12,.47,.03,.05,wd,.01); R(x0-.1,.55,x1+.1,.65,0,.12,wd2)
    for x in(.12,2.70,4.25,7.68): R(x-.12,0,x+.12,3.05,0,.10,wd2); R(x-.15,2.8,x+.15,3.05,0,.15,gd,.01)
    R(-1,3.05,W+1,3.65,0,.12,wd); R(-1,3.65,W+1,3.80,0,.26,wd2); R(-1,2.98,W+1,3.06,0,.16,gd,.01); R(-1,0,W+1,.10,0,.08,mat((.45,.42,.38),.8))
    for k in range(3): # painted sign: a palette and strokes, no lettering
        c=1.4+k*2.55; [R(c-.62+q*.21,3.27,c-.62+q*.21+.12+.05*(q%2),3.44,.12,.135,gd,.006) for q in range(6)]
    shot('shop',W,G,110,0)
if on('stone'):
    begin(W,G); random.seed(14); st=imat('/home/claude/bl/ph/marble_01.jpg',3.2,(1.35,1.40,1.50)); wh=mat((.84,.80,.71),.6); dr=mat((.24,.13,.07),.45); ho=[arch(i*B+B/2,.0 if i==1 else .75,1.5,3.2 if i==1 else 2.45) for i in range(3)]
    wall(W,G,st,ho)
    for i,h in enumerate(ho):
        cx=i*B+B/2; hole(h,-.17)
        if i==1: [R(cx+s*.36-.35,.02,cx+s*.36+.35,2.3,-.2,-.08,dr,.02) for s in(-1,1)]; [R(cx+s*.36-.23,a,cx+s*.36+.23,b,-.09,-.05,dr,.015) for s in(-1,1) for a,b in((.25,.95),(1.1,2.1))]; R(cx-.75,2.3,cx+.75,2.4,-.18,-.05,dr); [R(cx+s*.06-.015,1.05,cx+s*.06+.015,1.35,-.08,-.02,mat((.9,.68,.32),.3,.5)) for s in(-1,1)]
        else: frame(cx,.78,1.44,1.7,dr,2,2)
        n=13; c=(cx,(3.2 if i==1 else 3.2)-.75)
        for k in range(n): a0,a1=k*math.pi/n+.015,(k+1)*math.pi/n-.015; r1=1.0 if k!=6 else 1.12; poly([(c[0]+math.cos(a)*r,c[1]+math.sin(a)*r) for a,r in((a0,.76),(a1,.76),(a1,r1),(a0,r1))][::-1],0,.05 if k!=6 else .12,wh,.01)
        if i!=1: R(cx-.92,.62,cx+.92,.75,0,.16,wh)
    for j in range(8): # rusticated courses at the piers
        for i in range(4): w=.46 if j%2 else .36; R(i*B-w/2,j*.42+.04,i*B+w/2,j*.42+.42,0,.05,wh,.02)
    R(-1,3.72,W+1,3.92,0,.16,wh); R(-1,-1,W+1,.28,0,.10,mat((.55,.51,.45),.85))
    shot('stone',W,G,110,0)
if on('home'):
    begin(W,G); random.seed(16); wh=mat(WHITE,.55); dr=mat((.10,.24,.34),.4); st=imat('/home/claude/bl/ph/marble_01.jpg',2.6,(1.0,1.02,1.06)); ho=[[(i*B+B/2-.5,1.15),(i*B+B/2+.5,1.15),(i*B+B/2+.5,2.95),(i*B+B/2-.5,2.95)] for i in(0,1)]+[[(2.5*B-.55,.3),(2.5*B+.55,.3),(2.5*B+.55,3.1),(2.5*B-.55,3.1)]]
    wall(W,G,imat(PL,2.6,(1.30,1.30,1.26)),ho); [hole(h) for h in ho]
    for i in(0,1): cx=i*B+B/2; curtains(cx,1.15,1.0,1.8,1+i); frame(cx,1.18,.94,1.74,wh,2,3); R(cx-.66,1.0,cx+.66,1.14,0,.17,wh); R(cx-.62,2.96,cx+.62,3.1,0,.1,wh); flowers(cx,1.38,.95) if i==0 else None
    cx=2.5*B; R(cx-.52,.3,cx+.52,2.55,-.17,-.06,dr,.015); [R(cx+s*.25-.18,a,cx+s*.25+.18,b,-.07,-.03,dr,.012) for s in(-1,1) for a,b in((.45,1.05),(1.2,1.75),(1.9,2.42))]; frame(cx,2.58,1.04,.5,wh,3,1); [R(cx+s*.68-.12,.3,cx+s*.68+.12,3.15,0,.12,wh) for s in(-1,1)]; R(cx-.92,3.15,cx+.92,3.32,0,.24,wh); R(cx-.85,0,cx+.85,.16,0,.5,wh); R(cx-.72,.16,cx+.72,.3,0,.28,wh)
    R(-1,-1,cx-.9,.85,0,.07,st); R(cx+.9,-1,W+1,.85,0,.07,st); R(-1,.85,cx-.82,.93,0,.12,wh); R(cx+.82,.85,W+1,.93,0,.12,wh); R(-1,3.80,W+1,3.95,0,.12,wh)
    shot('home',W,G,110,0)
