import bpy,math,random,sys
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
# 1 star band
reset(512,1,1); gold=mat(GOLD,.3,.55); 
poly([(-1,-1),(2,-1),(2,2),(-1,2)],-.1,0,mat((.02,.22,.27)),0)
W_=mat((.86,.78,.62),.35); T=mat((.02,.30,.36)); A=mat((.22,.62,.60)); K=mat((.01,.10,.20))
for i in range(-1,2):
    for j in range(-1,2):
        x,y=i+.5,j+.5
        poly(star(x,y,.47),0,.02,gold); poly(star(x,y,.435),.0,.045,W_,.018); poly(star(x,y,.25,.72),.03,.065,gold,.006); poly(star(x,y,.225,.72),.03,.075,T,.014); poly(star(x,y,.10,.5,8,.2),.06,.10,gold,.01)
        for k in range(8):
            a=k*TAU/8+TAU/16; poly(star(x+math.cos(a)*.315,y+math.sin(a)*.315,.035,.6,4,a),.03,.07,K,.005)
for i in range(-1,3):
    for j in range(-1,3): poly(star(i,j,.30),0,.02,gold); poly(star(i,j,.265),0,.05,A,.018); poly(star(i,j,.13),.03,.075,W_,.012); poly(star(i,j,.06),.05,.09,gold,.008)
render('/home/claude/bl/tex/band.png')
# 2 vault lattice: lozenges between gold ribs
reset(512,1,1); gold=mat(GOLD,.3,.55); poly([(-1,-1),(2,-1),(2,2),(-1,2)],-.1,.012,gold,0)
N=4; h=1/N; memo={}
for i in range(-2,2*N+3):
    for j in range(-2,2*N+3):
        if (i+j)%2: continue
        x,y=i*h/2,j*h/2; key=(i%(2*N),j%(2*N))
        if key not in memo: memo[key]=random.choice([(.03,.33,.38),(.05,.42,.45),(.02,.25,.33),(.10,.52,.52)]) if (key[0]//2+key[1]//2)%3 else (.80,.74,.58)
        c=memo[key]; s=h/2*.90; poly([(x+s,y),(x,y+s),(x-s,y),(x,y-s)],0,.03,mat(c,.2),.01)
        poly(star(x,y,h*.17),.02,.04,gold,.004); poly(star(x,y,h*.13),.02,.05,mat((.88,.80,.62) if sum(c)<1.6 else (.03,.33,.38),.25),.006)
render('/home/claude/bl/tex/vault.png')
# 3 glazed scales for the shell
reset(512,1,1); memo={}
poly([(-1,-1),(2,-1),(2,2),(-1,2)],-.1,-.02,mat((.05,.25,.27)),0)
n=6
for r in range(-2,2*n+3):
    for q in range(-1,n+2):
        x=(q+(.5 if r%2 else 0))/n; y=1-r/(2*n)-0.02; key=(r%(2*n),q%n)
        if key not in memo: memo[key]=random.choice([(.10,.50,.50),(.14,.57,.55),(.07,.41,.44),(.24,.64,.58),(.50,.70,.58)])
        R=.5/n*1.0; pts=[(x+math.cos(a)*R,y+math.sin(a)*R*1.25) for a in [math.pi+i*math.pi/14 for i in range(15)]]+[(x+R,y+R*1.3),(x-R,y+R*1.3)]
        o=poly([(a-x,b-y) for a,b in pts],0,.014,mat(memo[key],.2),.005); o.location=(x,y,.02+.0); o.rotation_euler=(.16,0,0)
render('/home/claude/bl/tex/roof.png')
# 4 stained glass window, 1 x 1.75, flower centred on the vanishing point
S=reset(900,1,1.75,48); S.world.node_tree.nodes['Background'].inputs[1].default_value=.25
lead=mat((.75,.46,.13),.3,.7); poly([(-.2,-.2),(1.2,-.2),(1.2,1.95),(-.2,1.95)],-.06,0,mat((.9,.62,.25),.5,0,.4),0)
cx,cy=.5,.98; P=[(1,.80,.42),(1,.60,.20),(.25,.72,.70),(.05,.45,.55),(.95,.36,.16),(1,.90,.66)]
def petal(a,r0,r1,wd,c,e):
    pts=[]; 
    for t in [i/8 for i in range(9)]: pts.append((r0+(r1-r0)*t,wd*math.sin(math.pi*t**.8)))
    pts=pts+[(r,-w) for r,w in pts[1:-1][::-1]]; R=lambda k:[(cx+math.cos(a)*(r0+(r-r0-(r1-r0)/2)*k+(r1-r0)/2)-math.sin(a)*w*k,cy+math.sin(a)*(r0+(r-r0-(r1-r0)/2)*k+(r1-r0)/2)+math.cos(a)*w*k) for r,w in pts]
    z=.02*random.random(); poly(R(1.09),0,.03+z,lead,.003); poly(R(.90),0,.04+z,mat(c,.12,0,e,.12),.008)
for ring in range(9,0,-1):
    r=.065*ring**1.12; n=16
    for i in range(n):
        a=(i+(ring%2)/2)*TAU/n; c=P[(ring*2+(i%2)*3)%6]; petal(a,r*.62,r*1.42,r*.215,c,max(.35,1.25-ring*.11))
poly(star(cx,cy,.085,.8,16),0,.06,lead,.004); poly(star(cx,cy,.07,.8,16),0,.075,mat((1,.96,.82),.3,0,1.6),.01)
render('/home/claude/bl/tex/glass.png')
