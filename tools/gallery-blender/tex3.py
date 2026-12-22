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
# 2 vault lattice: lozenges between gold ribs
reset(512,1,1); gold=mat(GOLD,.3,.55); poly([(-1,-1),(2,-1),(2,2),(-1,2)],-.1,.012,gold,0)
N=4; h=1/N; memo={}
for i in range(-2,2*N+3):
    for j in range(-2,2*N+3):
        if (i+j)%2: continue
        x,y=i*h/2,j*h/2; key=(i%(2*N),j%(2*N))
        if key not in memo: memo[key]=(.82,.75,.58) if (key[0]%4==0 and key[1]%4==0) else ((.02,.24,.34) if (key[0]%4==2 and key[1]%4==2) else random.choice([(.04,.38,.42),(.05,.41,.44),(.04,.35,.40)]))
        c=memo[key]; s=h/2*.90; poly([(x+s,y),(x,y+s),(x-s,y),(x,y-s)],0,.03,mat(c,.2),.01)
        poly(star(x,y,h*.17),.02,.04,gold,.004); poly(star(x,y,h*.13),.02,.05,mat((.88,.80,.62) if sum(c)<1.6 else (.03,.33,.38),.25),.006)
render('/home/claude/bl/tex/vault.png')
