import bpy,math,json,numpy as np,time,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=True; S.cycles.max_bounces=4; S.cycles.diffuse_bounces=3; S.cycles.sample_clamp_indirect=4
D=np.load('dream/dream.npz',allow_pickle=True); J=json.load(open('dream/dream.json')); mats=[str(m) for m in D['mats']]; T=np.concatenate([D['t_'+m] for m in mats]); idx=np.concatenate([np.full(len(D['t_'+m]),i) for i,m in enumerate(mats)]); V=D['V']; B=np.stack([V[:,0],-V[:,2],V[:,1]],1)
me=bpy.data.meshes.new('h'); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3)); me.polygons.foreach_set('loop_total',np.full(len(T),3)); me.polygons.foreach_set('material_index',idx); me.update(calc_edges=True); me.validate()
o=bpy.data.objects.new('h',me); S.collection.objects.link(o); l=me.uv_layers.new(name='lm'); l.data.foreach_set('uv',D['LM'][T.ravel()].astype(np.float32).ravel()); N=2048; im=bpy.data.images.new('L',N,N,float_buffer=True); im.colorspace_settings.name='Non-Color'
ca=me.color_attributes.new('c','FLOAT_COLOR','CORNER'); ca.data.foreach_set('color',np.c_[np.clip(D['C'],0,1)*.75,np.ones(len(V))][T.ravel()].astype(np.float32).ravel())
for m in mats:
    M=bpy.data.materials.new(m); M.use_nodes=True; t=M.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.8; a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='c'; t.links.new(a.outputs[0],b.inputs['Base Color'])
    if m=='glow': b.inputs['Emission Color'].default_value=(1,.55,.18,1); b.inputs['Emission Strength'].default_value=2.2
    L=t.nodes.new('ShaderNodeTexImage'); L.image=im; t.nodes.active=L; me.materials.append(M)
def light(k,p,e,c,**kw):
    q=bpy.data.lights.new('l',k); q.energy=e; q.color=c; [setattr(q,a,b) for a,b in kw.items()]; u=bpy.data.objects.new('l',q); u.location=(p[0],-p[2],p[1]); S.collection.objects.link(u); return u
for x,y,z,k in J['lanterns']: light('POINT',(x,y,z),120*k,(1,.60,.24),shadow_soft_size=.35)
CZ=J['cz']
def area(p,to,e,c,s): u=light('AREA',p,e,c,size=s); u.rotation_euler=(Vector((to[0],-to[2],to[1]))-u.location).to_track_quat('-Z','Y').to_euler()
area((-60,46,30),(0,0,50),60000,(.10,.75,.85),26); area((60,46,30),(0,0,50),60000,(.95,.20,.62),26)   # a cold light from the left, a red one from the right: the only thing here that is not symmetrical
area((0,30,CZ+30),(0,0,CZ-6),9000,(.35,1,.70),10); light('POINT',(0,2.2,CZ+13.5),900,(.35,.62,1),shadow_soft_size=1.)
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.24,.22,.52,1); W.node_tree.nodes['Background'].inputs[1].default_value=.30
if sys.argv[1]=='bake':
    S.cycles.samples=int(sys.argv[2]); bpy.context.view_layer.objects.active=o; o.select_set(True); t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3); a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(N,N,4)[...,:3]; np.save('dream/lm.npy',a.astype('f2')); print('BAKED',int(time.time()-t),a[a.sum(2)>0].mean(0),np.percentile(a[a.sum(2)>0],[50,90,99]))
else:
    S.cycles.samples=12; S.view_settings.view_transform='AgX'; c=bpy.data.cameras.new('c'); u=bpy.data.objects.new('c',c); S.collection.objects.link(u); S.camera=u; S.render.resolution_x,S.render.resolution_y=520,700; c.lens=20
    for i,(p,q) in enumerate((((0,2.6,-.5),(0,4.5,40)),((0,2.6,20),(0,5,60)),((8,3,14),(-14,8,24)),((0,3,CZ-17),(0,7,CZ+10)),((0,60,-10),(0,0,55)))): u.location=(p[0],-p[2],p[1]); u.rotation_euler=(Vector((q[0],-q[2],q[1]))-u.location).to_track_quat('-Z','Y').to_euler(); S.render.filepath=f'/home/claude/shots/dr{i}.png'; bpy.ops.render.render(write_still=True)
