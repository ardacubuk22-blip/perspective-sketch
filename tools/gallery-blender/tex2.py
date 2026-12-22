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
# 3 glazed scales for the shell
reset(512,1,1); memo={}
poly([(-1,-1),(2,-1),(2,2),(-1,2)],-.1,-.02,mat((.05,.25,.27)),0)
n=6
for r in range(-2,2*n+3):
    for q in range(-1,n+2):
        x=(q+(.5 if r%2 else 0))/n; y=1-r/(2*n)-0.02; key=(r%(2*n),q%n)
        if key not in memo: memo[key]=random.choice([(.10,.50,.50),(.14,.57,.55),(.07,.41,.44),(.24,.64,.58),(.50,.70,.58)])
        R=.5/n*1.0; pts=[(x+math.cos(a)*R,y+math.sin(a)*R*1.25) for a in [math.pi+i*math.pi/14 for i in range(15)]]+[(x+R,y+R*1.3),(x-R,y+R*1.3)]
        o=poly([(a-x,b-y) for a,b in pts],0,.014,mat(memo[key],.2),.005); o.location=(x,y,.02+.0); o.rotation_euler=(-.17,0,0)
render('/home/claude/bl/tex/roof.png')
# 4 stained glass: a net of lozenges on 24 spokes, closing on the vanishing point
S=reset(900,1,1.75,64); S.world.node_tree.nodes['Background'].inputs[1].default_value=.3
lead=mat((.70,.42,.12),.35,.6); poly([(-.2,-.2),(1.2,-.2),(1.2,1.95),(-.2,1.95)],-.06,0,lead,0)
cx,cy,n=.5,.98,24; R=[.085*1.155**k for k in range(22)]; pt=lambda k,i:(cx+math.cos((i+(k%2)/2)*TAU/n+TAU/4)*R[k],cy+math.sin((i+(k%2)/2)*TAU/n+TAU/4)*R[k])
def lerp(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
stops=[(1,.86,.52),(1,.68,.26),(.93,.42,.20),(.55,.70,.56),(.10,.55,.60),(.03,.33,.46),(.04,.20,.36)]
def grad(t): t=min(.999,max(0,t))*(len(stops)-1); return lerp(stops[int(t)],stops[int(t)+1],t%1)
for k in range(1,21):
    for i in range(n):
        o_=1 if k%2 else 0; q=[pt(k-1,i+o_*1 if k%2 else i),pt(k,i),pt(k+1,i+o_ if k%2 else i),pt(k,i-1 if not k%2 else i)]
        # lozenge around ring k between spokes: vertices on rings k-1 and k+1 share an angle
        a=(i+((k+1)%2)/2)*TAU/n+TAU/4; hw=TAU/n/2; P_=[(cx+math.cos(b)*r,cy+math.sin(b)*r) for b,r in((a,R[k-1]),(a+hw,R[k]),(a,R[k+1]),(a-hw,R[k]))]
        mx,my=sum(p[0] for p in P_)/4,sum(p[1] for p in P_)/4
        if not(-.15<mx<1.15 and -.15<my<1.9): continue
        c=grad((k-1)/19*1.0+(.10 if k%3==0 else 0)); 
        if k%4==0: c=(.98,.90,.70)
        if k%5==3 and i%2: c=lerp(c,(.90,.34,.18),.6)
        e=max(.18,.75-k*.03); s=min(.90,1-.0065/ (R[k]*hw)) if R[k]*hw>.02 else .74
        poly([(mx+(x-mx)*s,my+(y-my)*s) for x,y in P_],0,.02,mat(c,.12,0,e,.10),.005)
        if k>5: # a small jewel in each larger pane
            s2=.34; poly([(mx+(x-mx)*(s2+.09),my+(y-my)*(s2+.09)) for x,y in P_],0,.026,lead,.002); poly([(mx+(x-mx)*s2,my+(y-my)*s2) for x,y in P_],0,.034,mat(lerp(c,(1,.93,.72),.55),.12,0,e*1.1,.08),.004)
poly(star(cx,cy,.098,.86,24),0,.03,lead,.003); poly(star(cx,cy,.086,.86,24),0,.04,mat((1,.94,.74),.3,0,1.0),.006)
render('/home/claude/bl/tex/glass.png')
