# White where paint may lie on a wall, black over windows, frames, shutters and doors (sizes in metres, one bay = 2.6 m).
import numpy as np, cv2, os
D='/home/claude/perspective-sketch/play/surface/city3d/'; B,F=2.6,3.4; S=64; out=[]
R={'shutter':[(1.14,.62,3.0,0)],'classic':[(.76,.50,2.88,0)],'brick':[(.78,.48,2.98,1)],'timber':[(.88,.52,3.02,0)],'atelier':[(1.12,.46,3.06,0)]}
def save(k,H,shapes):
    m=np.full((round(H*S),round(3*B*S)),255,np.uint8); h=m.shape[0]
    for cx,w,y0,y1,ar in shapes:
        p=lambda x,y:(int(round(x*S)),int(round(h-y*S))); top=y1-(w if ar else 0); cv2.rectangle(m,p(cx-w,y0),p(cx+w,top),0,-1)
        if ar: cv2.ellipse(m,p(cx,top),(int(w*S),int(w*S)),0,180,360,0,-1)
    m=cv2.GaussianBlur(m,(3,3),0); cv2.imwrite(D+k+'-wall.webp',m,[cv2.IMWRITE_WEBP_QUALITY,85]); f=f'tex/{k}.png'; t=cv2.imread(f if os.path.exists(f) else f'out/{k}.webp'); t=cv2.resize(t,m.shape[::-1]).astype(float); a=(m/255.)[...,None]; o=np.zeros((450,m.shape[1],3)); o[:h]=(t*(1-a)+(t*.35+np.array([180,60,220])*.65)*a)[:450]; out.append(o)
for k,r in R.items(): save(k,2*F,[(i*B+B/2,w,j*F+a,j*F+b,ar) for w,a,b,ar in r for i in range(3) for j in range(2)])
save('stone',4,[(B/2,.80,.55,3.35,1),(B*1.5,.74,-.1,3.35,1),(B*2.5,.80,.55,3.35,1)]); save('home',4,[(B/2,.74,.88,3.2,0),(B*1.5,.74,.88,3.2,0),(B*2.5,.95,-.1,3.4,0)])
for k in('shop','shop2','shop3','shop4'): save(k,4,[(3*B/2,3.72,-.1,3.05,0)])
cv2.imwrite('/home/claude/shots/wm.png',np.vstack([np.hstack(out[:6]),np.hstack(out[6:]+[out[0]*0])]))
