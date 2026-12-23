import bpy,math,json,numpy as np,time,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.diffuse_bounces=5; S.cycles.sample_clamp_indirect=4
C={'wall':(.62,.60,.57),'trim':(.80,.76,.68),'gold':(.8,.55,.2),'vault':(.82,.80,.75),'sky':(1,1,1),'floor':(.42,.27,.15),'bench':(.30,.16,.09)}
D=np.load('city/hall.npz',allow_pickle=True); mats=[str(m) for m in D['mats']]; T=np.concatenate([D['t_'+m] for m in mats]); idx=np.concatenate([np.full(len(D['t_'+m]),i) for i,m in enumerate(mats)]); V=D['V']; B=np.stack([V[:,0],-V[:,2],V[:,1]],1)
me=bpy.data.meshes.new('h'); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3)); me.polygons.foreach_set('loop_total',np.full(len(T),3)); me.polygons.foreach_set('material_index',idx); me.update()
o=bpy.data.objects.new('h',me); S.collection.objects.link(o); l=me.uv_layers.new(name='lm'); l.data.foreach_set('uv',D['LM'][T.ravel()].astype(np.float32).ravel()); im=bpy.data.images.new('L',1024,1024,float_buffer=True); im.colorspace_settings.name='Non-Color'
for m in mats:
    M=bpy.data.materials.new(m); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*C[m],1); b.inputs['Roughness'].default_value=.8
    if m=='sky': b.inputs['Emission Color'].default_value=(1,.95,.86,1); b.inputs['Emission Strength'].default_value=5.
    L=t.nodes.new('ShaderNodeTexImage'); L.image=im; t.nodes.active=L; me.materials.append(M)
for x,y,z,nx,nz,w,h in json.load(open('city/hall.json'))['slots']:
    q=bpy.data.lights.new('p','AREA'); q.shape='RECTANGLE'; q.size=min(w,4)*.8; q.size_y=.25; q.energy=34 if w<5 else 90; q.color=(1,.86,.66); u=bpy.data.objects.new('p',q); u.location=(x+nx*1.9,-(z+nz*1.9),4.7); u.rotation_euler=(Vector((x,-z,y))-u.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(u)
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[1].default_value=0
if sys.argv[1]=='bake':
    S.cycles.samples=int(sys.argv[2]); bpy.context.view_layer.objects.active=o; o.select_set(True); t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3); a=np.empty(1024*1024*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(1024,1024,4)[...,:3]; np.save('city/lm-hall-day.npy',a.astype(np.float16)); print('BAKED hall',round(time.time()-t),a.mean((0,1)),np.percentile(a,[50,90,99]))
else:
    S.cycles.samples=16; S.view_settings.view_transform='AgX'; c=bpy.data.cameras.new('c'); u=bpy.data.objects.new('c',c); S.collection.objects.link(u); S.camera=u; S.render.resolution_x,S.render.resolution_y=600,800; c.lens=24; u.location=(0,-1.2,1.7); u.rotation_euler=(Vector((0,-50,2.6))-u.location).to_track_quat('-Z','Y').to_euler(); S.render.filepath='/home/claude/shots/hall.png'; bpy.ops.render.render(write_still=True)
