import bpy, numpy as np, gzip, math, sys
from mathutils import Vector
d=np.load('geo.npz'); B=lambda a: np.stack([a[:,0],-a[:,2],a[:,1]],1).astype(np.float64)   # three (y up) -> Blender (z up)
P=[B(d[f'P{i}']) for i in range(3)]; N=[B(d[f'N{i}']) for i in range(3)]
ROOM=np.array([0,-26,4.0])
def orient(P,N,k):
    p=P.reshape(-1,3,3); fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); c=p.mean(1)
    if k==0: want=N.reshape(-1,3,3).mean(1)          # furniture: the model's own normals
    elif k==1: want=ROOM-c; want[:,2]=0              # walls and what hangs on them: into the room
    else: want=np.tile([0,0,1.],(len(c),1))          # floor: up
    return (fn*want).sum(1)<0
flip=np.concatenate([orient(P[i],N[i],i) for i in range(3)]); V=np.concatenate(P); n=len(V)
furn=len(P[0])
def build(other):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    idx=np.arange(n).reshape(-1,3).copy(); f=flip.copy()
    if other: f[:furn//3]=~f[:furn//3]
    idx[f]=idx[f][:,[0,2,1]]
    me=bpy.data.meshes.new('room'); me.from_pydata(V.tolist(),[],idx.tolist()); me.update()
    col=me.color_attributes.new('lit','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=col
    ob=bpy.data.objects.new('room',me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    m=bpy.data.materials.new('w'); m.use_nodes=True; bs=m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value=(.62,.55,.48,1); bs.inputs['Roughness'].default_value=1; me.materials.append(m)
    w=bpy.data.worlds.new('s'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs['Color'].default_value=(.45,.58,.95,1); bg.inputs['Strength'].default_value=.55
    sun=bpy.data.lights.new('sun','SUN'); sun.energy=3.6; sun.color=(1,.82,.55); sun.angle=math.radians(4); so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so)
    so.rotation_euler=Vector((.55,-.30,.78)).to_track_quat('Z','Y').to_euler()      # towards the sun
    al=bpy.data.lights.new('win','AREA'); al.energy=900; al.color=(1,.86,.45); al.size=4.5; ao=bpy.data.objects.new('win',al); sc.collection.objects.link(ao)
    ao.location=(1.6,-35.2,8.0); ao.rotation_euler=Vector((.1,-1,.45)).to_track_quat('Z','Y').to_euler()   # shines back into the room, downwards
    sc.render.engine='CYCLES'; sc.cycles.samples=int(sys.argv[1]); sc.cycles.max_bounces=4; sc.render.bake.target='VERTEX_COLORS'
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})
    a=np.zeros(n*4,np.float32); ob.data.color_attributes['lit'].data.foreach_get('color',a); return a.reshape(-1,4)[:,:3].astype(np.float64)
L=build(False); L2=build(True)
lum=lambda x:x@[.3,.55,.15]
take=(lum(L2)>lum(L))&(np.arange(n)<furn); L[take]=L2[take]
# even out the grain: corners that share a place and a face direction share their light
tri=V.reshape(-1,3,3); fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12; fn[flip]*=-1
key=np.concatenate([np.round(V*200),np.round(np.repeat(fn,3,0)*1.5)],1); _,inv=np.unique(key,axis=0,return_inverse=True)
S=np.zeros((inv.max()+1,3)); C=np.zeros(inv.max()+1); np.add.at(S,inv,L); np.add.at(C,inv,1); L=S[inv]/C[inv,None]
fl=lum(L[-len(P[2]):]); mid=np.percentile(fl,65); Y=lum(L)/mid; tint=L/(lum(L)[:,None]+1e-6)
gain=np.clip(.24+.80*np.power(Y,1.05),.40,1.34); w=slice(furn,furn+len(P[1])); gain[w]=np.clip(.54+.52*Y[w],.66,1.28); out=gain[:,None]*(1+(np.clip(tint,.6,1.5)-1)*.7); out[w]=gain[w,None]*(1+(np.clip(tint[w],.7,1.4)-1)*.3)
print('mid',mid,'gain pct',np.percentile(gain,[2,25,50,75,98]))
b=np.clip(out*128+.5,0,255).astype(np.uint8).tobytes()
open(__import__('os').path.join(__import__('os').path.dirname(__file__),'../../../play/surface/city3d/bed-light.bin.gz'),'wb').write(gzip.compress(b,9,mtime=0))
