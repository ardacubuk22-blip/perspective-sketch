import bpy,math,time,sys,numpy as np
from mathutils import Vector
mode,what=sys.argv[1],sys.argv[2]; night=mode=='night'; D=np.load('model.npz',allow_pickle=True); mats=[str(m) for m in D['mats']]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=True; S.cycles.max_bounces=7; S.cycles.diffuse_bounces=5; S.cycles.sample_clamp_indirect=4
V,UV,LM=D['V'],D['UV'],D['LM']; T=np.concatenate([D['t_'+m] for m in mats]); idx=np.concatenate([np.full(len(D['t_'+m]),i) for i,m in enumerate(mats)])
B=np.stack([V[:,0],-V[:,2],V[:,1]],1); me=bpy.data.meshes.new('g'); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3)); me.polygons.foreach_set('loop_total',np.full(len(T),3)); me.polygons.foreach_set('material_index',idx); me.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); me.update(); me.validate()
for n,q in(('uv',UV),('lm',LM)): l=me.uv_layers.new(name=n); l.data.foreach_set('uv',q[T.ravel()].astype(np.float32).ravel())
im=bpy.data.images.new('L',2048,2048,float_buffer=True); im.colorspace_settings.name='Non-Color'
for m in mats:
    M=bpy.data.materials.new(m); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; me.materials.append(M); b.inputs['Roughness'].default_value={'gold':.28,'band':.25,'vault':.2,'roof':.22,'rope':.2}.get(m,.6)
    u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='uv'
    if m in('gold','lamp'): b.inputs['Base Color'].default_value=(.80,.50,.16,1); b.inputs['Metallic'].default_value=.0 if what=='bake' else .9
    else:
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'/home/claude/bl/out/{m}.webp'); t.links.new(u.outputs[0],i.inputs[0]); t.links.new(i.outputs[0],b.inputs['Base Color'])
        if m=='glass': t.links.new(i.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=7 if night else 3.2
    if m=='lamp': b.inputs['Emission Color'].default_value=(1,.62,.26,1); b.inputs['Emission Strength'].default_value=26 if night else 2.5
    L=t.nodes.new('ShaderNodeTexImage'); L.image=im; x=t.nodes.new('ShaderNodeUVMap'); x.uv_map='lm'; t.links.new(x.outputs[0],L.inputs[0]); t.nodes.active=L
o=bpy.data.objects.new('g',me); S.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=900,location=(-60,0,-.3)); gp=bpy.context.object; gm=bpy.data.materials.new('gm'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.55,.52,.36,1); gp.data.materials.append(gm)
su=bpy.data.lights.new('s','SUN'); so=bpy.data.objects.new('s',su); S.collection.objects.link(so); d=Vector((.78,-.60,.66)); so.rotation_euler=d.to_track_quat('Z','Y').to_euler()
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; bg=W.node_tree.nodes['Background']
if night: su.energy=.42; su.color=(.55,.70,1); su.angle=.03; bg.inputs[0].default_value=(.10,.17,.42,1); bg.inputs[1].default_value=.30
else: su.energy=6.2; su.color=(1,.76,.46); su.angle=.010; bg.inputs[0].default_value=(.40,.62,.86,1); bg.inputs[1].default_value=.52
def spot(p,to,e,c=(1,.68,.36),a=70,s=.4): l=bpy.data.lights.new('l','SPOT'); l.energy=e; l.color=c; l.spot_size=math.radians(a); l.spot_blend=.8; l.shadow_soft_size=s; q=bpy.data.objects.new('l',l); p=Vector((p[0],-p[2],p[1])); q.location=p; q.rotation_euler=(p-Vector((to[0],-to[2],to[1]))).to_track_quat('Z','Y').to_euler(); S.collection.objects.link(q)
def pt(p,e,c=(1,.66,.32)): l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=c; l.shadow_soft_size=.3; q=bpy.data.objects.new('l',l); q.location=(p[0],-p[2],p[1]); S.collection.objects.link(q)
if night:
    for s in(-1,1): spot((-104,.6,s*9),(-112,16,s*11),5200); spot((-106,.6,s*21.4),(-116,8,s*21.4),1500); [pt((x,.7,z),130) for x,z in((-108,s*31),(-100,s*31.5),(-96,s*25))]
    for x,y,z,k in D['lamps']: pt((x,y-1.1*k,z),420*k)
if what=='bake':
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; S.cycles.samples=int(sys.argv[3]); b=S.render.bake; b.use_pass_direct=b.use_pass_indirect=True; b.use_pass_color=False; b.margin=3; me.uv_layers.active=me.uv_layers['lm']; t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3); a=np.empty(2048*2048*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(2048,2048,4)[...,:3]; np.save(f'lm-{mode}.npy',a.astype(np.float16)); print('BAKED',mode,round(time.time()-t),'s mean',a.mean((0,1)),'p99',np.percentile(a,99),'max',a.max())
else:
    S.cycles.samples=40; S.view_settings.view_transform='AgX'; c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.lens=34; c.clip_end=1000; co.location=(-48,-26,11); co.rotation_euler=(Vector((-116,0,11))-co.location).to_track_quat('-Z','Y').to_euler(); S.render.resolution_x,S.render.resolution_y=1000,750; S.render.filepath=f'/home/claude/bl/prev-{mode}.png'; bpy.ops.render.render(write_still=True)
