exec(open('/home/claude/bl/tex.py').read().split('# 1 star band')[0])
random.seed(21); S=reset(256,2,2,48); S.render.film_transparent=True; S.camera.location=(0,0,5); S.world.node_tree.nodes['Background'].inputs[1].default_value=.75
def leaf(x,y,z,a,l,m):
    pts=[]; n=7
    for i in range(n+1): t=i/n; pts.append((t*l,.30*l*math.sin(math.pi*t**.8)))
    P=pts+[(p,-q) for p,q in pts[1:-1][::-1]]; o=poly(P,0,.004,m,0); o.location=(x,y,z); o.rotation_euler=(random.uniform(-.7,.7),random.uniform(-.7,.7),a)
ms=[mat((v,v,v*.92),.6) for v in(.42,.52,.62,.74,.84)]
for i in range(210):
    r=.80*math.sqrt(random.random()); a=random.random()*TAU; z=random.random()*.5; leaf(math.cos(a)*r,math.sin(a)*r,z,a+random.uniform(-1.0,1.0),random.uniform(.17,.29),ms[min(4,int(z*8+random.random()*1.6))])
S.render.image_settings.color_mode='RGBA'; render('/home/claude/bl/city/tex/leafcard.png')
