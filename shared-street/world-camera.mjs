// One logical camera. No artwork or ownership changes.
const limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const initialCamera=(box=[0,0,1200,640])=>({x:box[0]+box[2]/2,y:box[1]+box[3]/2,w:box[2],h:box[3],angle:0});
export const viewBox=c=>[c.x-c.w/2,c.y-c.h/2,c.w,c.h];
export function orbit(dx,dy,angle){const a=angle*Math.PI/180;return [dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)]}
export function pan(c,dx,dy){if(![dx,dy].every(Number.isFinite))return c;const [x,y]=orbit(dx,dy,-c.angle);return {...c,x:limit(c.x+x,0,1200),y:limit(c.y+y,0,640)}}
export function zoomAt(c,f,dx=0,dy=0){if(!Number.isFinite(f)||f<=0||![dx,dy].every(Number.isFinite))return c;const w=limit(c.w*f,120,1200),ratio=w/c.w;return pan({...c,w,h:c.h*ratio},dx*(1-ratio),dy*(1-ratio))}
export function rotate(c,d){return Number.isFinite(d)?{...c,angle:((c.angle+d)%360+360)%360}:c}
export const level=c=>c.w>800?'overview':c.w>300?'district':'street';
export function pinch(c,span,nextSpan,dx,dy,oldX,oldY){if(![span,nextSpan,dx,dy,oldX,oldY].every(Number.isFinite)||span<=0||nextSpan<=0)return c;const z=zoomAt(c,span/nextSpan,oldX,oldY);return pan(z,-dx*z.w/c.w,-dy*z.w/c.w)}
