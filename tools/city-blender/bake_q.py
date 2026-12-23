import bpy,math,time,sys,json,random,numpy as np
from mathutils import Vector
mode,what=sys.argv[1],sys.argv[2]; night=mode=='night'; random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=True; S.cycles.max_bounces=4; S.cycles.diffuse_bounces=3; S.cycles.sample_clamp_indirect=3; S.cycles.sample_clamp_direct=12 if night else 0
GLOW={'shop','shop2','shop3','shop4','home','stone','classic','shutter','brick','timber','atelier'}; IM={}
def tex(p,cs=None):
    if p not in IM: IM[p]=bpy.data.images.load(p)
    return IM[p]
def material(m,im,uvn):
    M=bpy.data.materials.new(m); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.75; b.inputs['Specular IOR Level'].default_value=.15
    a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='col'; x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; t.links.new(a.outputs[0],x.inputs[7]); u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='uv'
    f={'iron':None,'bulb':None,'pond':None,'mark':None,'plain':None}.get(m,m)
    if f:
        i=t.nodes.new('ShaderNodeTexImage'); i.image=tex(f'/home/claude/bl/city/out/{f}.webp'); t.links.new(u.outputs[0],i.inputs[0]); t.links.new(i.outputs[0],x.inputs[6])
    else: x.inputs[6].default_value={'iron':(1,1,1,1),'bulb':(1,.85,.6,1),'pond':(.10,.30,.34,1),'mark':(.8,.76,.66,1),'plain':(.62,.60,.57,1)}[m]
    t.links.new(x.outputs[2],b.inputs['Base Color'])
    if night and m in GLOW and m.startswith('shop'):
        g=t.nodes.new('ShaderNodeTexImage'); g.image=tex('/home/claude/bl/city/out/shop-glow.webp'); t.links.new(u.outputs[0],g.inputs[0]); t.links.new(g.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=2.2
    if m=='bulb': b.inputs['Emission Color'].default_value=(1,.68,.32,1); b.inputs['Emission Strength'].default_value=20 if night else .3
    L=t.nodes.new('ShaderNodeTexImage'); L.image=im; q=t.nodes.new('ShaderNodeUVMap'); q.uv_map='lm'; t.links.new(q.outputs[0],L.inputs[0]); t.nodes.active=L; return M
def load(p,n,own=True):
    D=np.load(p,allow_pickle=True); mats=[str(m) for m in D['mats']]; T=np.concatenate([D['t_'+m] for m in mats]); idx=np.concatenate([np.full(len(D['t_'+m]),i) for i,m in enumerate(mats)]); V=D['V']; B=np.stack([V[:,0],-V[:,2],V[:,1]],1)
    me=bpy.data.meshes.new(n); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3)); me.polygons.foreach_set('loop_total',np.full(len(T),3)); me.polygons.foreach_set('material_index',idx); me.update()
    o=bpy.data.objects.new(n,me); S.collection.objects.link(o); im=None
    if own:
        for k,q in(('uv',D['UV']),('lm',D['LM'])): l=me.uv_layers.new(name=k); l.data.foreach_set('uv',q[T.ravel()].astype(np.float32).ravel())
        c=me.color_attributes.new('col','FLOAT_COLOR','CORNER'); c.data.foreach_set('color',np.c_[D['C'][T.ravel()],np.ones(T.size)].astype(np.float32).ravel())
        im=bpy.data.images.new('L'+n,2048,2048,float_buffer=True); im.colorspace_settings.name='Non-Color'; [me.materials.append(material(m,im,n)) for m in mats]
    else:
        for m in mats: M=bpy.data.materials.new(m); M.use_nodes=True; M.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value={'court':(.8,.74,.6,1),'roof':(.2,.5,.5,1)}.get(m,(.6,.55,.42,1)); me.materials.append(M)
    return o,im
bo,bi=load('city/quarter.npz','quarter'); go,gi=bo,bi
bpy.ops.mesh.primitive_plane_add(size=1200,location=(0,0,-3.3)); p=bpy.context.object; M=bpy.data.materials.new('w'); M.use_nodes=True; M.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.30,.30,1); p.data.materials.append(M)
Q=json.load(open('city/quarter.json')); lf=bpy.data.materials.new('lf'); lf.use_nodes=True; lf.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.28,.08,1)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); cr=bpy.context.object; cr.data.materials.append(lf); bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.13,depth=3); tk=bpy.context.object; tk.data.materials.append(lf)
BL=[(0,5.0,0,1.25),(.95,4.2,.2,.95),(-.8,4.3,.55,.95),(.1,4.1,-.95,.95),(-.35,3.9,.95,.85),(.5,5.0,.6,.85)]
for x,z,k,v,a,kd,gy in Q['trees']:
    for dx,y,dz,r in BL: o=bpy.data.objects.new('c',cr.data); c,s=math.cos(a),math.sin(a); o.location=(x+(dx*c-dz*s)*k,-(z+(dx*s+dz*c)*k),y*k+gy); o.scale=(r*k*.82,)*3; S.collection.objects.link(o)
    o=bpy.data.objects.new('t',tk.data); o.location=(x,-z,1.5*k+gy); o.scale=(k,k,k); S.collection.objects.link(o)
cr.hide_render=tk.hide_render=True
su=bpy.data.lights.new('s','SUN'); so=bpy.data.objects.new('s',su); S.collection.objects.link(so); so.rotation_euler=Vector((.78,-.60,.66)).to_track_quat('Z','Y').to_euler()
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; bg=W.node_tree.nodes['Background']
if night: su.energy=.42; su.color=(.55,.70,1); su.angle=.03; bg.inputs[0].default_value=(.10,.17,.42,1); bg.inputs[1].default_value=.30
else: su.energy=6.2; su.color=(1,.74,.43); su.angle=.010; bg.inputs[0].default_value=(.40,.62,.86,1); bg.inputs[1].default_value=.52
if night:
    for x,z,gy in Q['lamps']: l=bpy.data.lights.new('l','POINT'); l.energy=260; l.color=(1,.66,.32); l.shadow_soft_size=.25; q=bpy.data.objects.new('l',l); q.location=(x,-z,4.75+gy); S.collection.objects.link(q)
    for x in(-66,-22,22,66): l=bpy.data.lights.new('g','AREA'); l.energy=2600; l.color=(1,.74,.44); l.size=9; q=bpy.data.objects.new('g',l); q.location=(x,-203,1.2); q.rotation_euler=(math.radians(118),0,0); S.collection.objects.link(q)
if what=='bake':
    which=sys.argv[4]; o,im=(bo,bi) if which=='build' else (go,gi); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; S.cycles.samples=int(sys.argv[3]); b=S.render.bake; b.margin=2; o.data.uv_layers.active=o.data.uv_layers['lm']; t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=2); a=np.empty(2048*2048*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(2048,2048,4)[...,:3]; np.save(f'city/lm-q{which}-{mode}.npy',a.astype(np.float16)); print('BAKED',which,mode,round(time.time()-t),'mean',a.mean((0,1)),flush=True)
else:
    S.cycles.samples=10; S.view_settings.view_transform='AgX'; c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.clip_end=1500; S.render.resolution_x,S.render.resolution_y=720,480
    for i,(p,q,l) in enumerate((((40,26,258),(-6,4,190),24),((-66,3,222),(-66,10,185),20),((-22,3,224),(-22,11,185),20),((22,3,222),(22,9,185),20),((52,4,220),(66,8,185),20),((0,5,296),(0,6,200),22))): c.lens=l; co.location=(p[0],-p[2],p[1]); co.rotation_euler=(Vector((q[0],-q[2],q[1]))-co.location).to_track_quat('-Z','Y').to_euler(); S.render.filepath=f'/home/claude/bl/city/qv-{mode}-{i}.png'; bpy.ops.render.render(write_still=True)
