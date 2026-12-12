// Original car mission: all trace targets and finished panels share one 3D model.
export const COLORS=['#a63f36','#416f83','#577b66','#b28b48','#666879'];
export const KEY='ps-car-mission-v1';
export const STEPS=[{title:'Draw the wheels',hint:'Trace the highlighted wheel from any point around the circle.'},{title:'Shape the body',hint:'Follow the lower silhouette in one continuous line.'},{title:'Build the roof',hint:'Connect the windscreen, roof and rear window.'},{title:'Add the details',hint:'Trace the shoulder line and the headlight.'}];
const line=(a,b,n=18)=>Array.from({length:n+1},(_,i)=>a.map((x,j)=>x+(b[j]-x)*i/n));
const poly=p=>p.slice(1).flatMap((b,i)=>line(p[i],b,Math.max(3,Math.ceil(Math.hypot(...b.map((x,j)=>x-p[i][j]))/6))).slice(i?1:0));
const wheel=(x,z,r=31)=>Array.from({length:73},(_,i)=>[x+r*Math.cos(i*Math.PI/36),32+r*Math.sin(i*Math.PI/36),z]);
const side=(x,y)=>[x,y,59];
export const targets=[
 [wheel(-112,59),wheel(112,59)],
 [poly([side(-174,38),side(-169,65),side(-123,78),side(-62,82),side(65,81),side(143,72),side(174,57),side(174,38)])],
 [poly([side(-87,82),[-55,122,44],[42,126,44],side(94,81)])],
 [poly([side(-166,65),side(-107,72),side(20,73),side(145,65)]),poly([[174,57,55],[174,66,26],[170,65,12]])]
];
export const project=(p,yaw=.64,pitch=.22)=>{
 const [x,y,z]=p,c=Math.cos(yaw),s=Math.sin(yaw),u=x*c-z*s,d=x*s+z*c,v=(y-57)*Math.cos(pitch)-d*Math.sin(pitch),depth=(y-57)*Math.sin(pitch)+d*Math.cos(pitch),k=750/(750-depth);
 return [380+u*k*1.63,225-v*k*1.63,depth];
};
const distance=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
export function assess(points,target,tol=15){
 if(!Array.isArray(points)||points.length<4||points.length>4096||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return {pass:false,coverage:0,precision:0};
 const close=(p,path)=>path.slice(1).some((b,i)=>distance(p,path[i],b)<=tol);
 const covered=target.filter(p=>close(p,points)).length/target.length;
 const length=points.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-points[i][0],b[1]-points[i][1]),0),ref=target.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-target[i][0],b[1]-target[i][1]),0);
 const precision=points.filter(p=>close(p,target)).length/points.length;
 return {pass:covered>=.78&&precision>=.83&&length>=ref*.62&&length<=ref*1.65,coverage:covered,precision};
}
export function fresh(){return {version:1,step:0,part:0,color:COLORS[0],done:false,strokes:[]};}
export function validate(raw){
 if(!raw||raw.version!==1||!Number.isInteger(raw.step)||raw.step<0||raw.step>4||!Number.isInteger(raw.part)||raw.part<0||raw.part>(targets[raw.step]?.length||1)||!COLORS.includes(raw.color)||typeof raw.done!=='boolean'||(raw.done&&raw.step!==4)||!Array.isArray(raw.strokes)||raw.strokes.length>6)return fresh();
 const expected=targets.slice(0,raw.step).reduce((n,x)=>n+x.length,0)+raw.part;
 if(raw.strokes.length!==expected||raw.strokes.some((s,i)=>{const flat=targets.flat(),t=flat[i];return !t||!Array.isArray(s)||s.length<4||s.length>512||!s.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<2000))||!assess(s,t.map(q=>project(q).slice(0,2))).pass}))return fresh();
 return {version:1,step:raw.step,part:raw.part,color:raw.color,done:raw.done,strokes:raw.strokes.map(s=>s.map(p=>[...p]))};
}
export function advance(s,points){if(s.step>=4||s.part>=targets[s.step].length)return s;const p=targets[s.step][s.part].map(q=>project(q).slice(0,2));if(!assess(points,p).pass)return s;const part=s.part+1;return {...s,part,strokes:[...s.strokes,points.map(q=>q.map(x=>Math.round(x*10)/10))]};}
export function next(s){return s.step<4&&s.part===targets[s.step].length?{...s,step:s.step+1,part:0}:s;}
const shade=(hex,k)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('');
const coords=(p,yaw)=>project(p,yaw).slice(0,2).map(x=>x.toFixed(1)).join(' ');
export function path3(p,yaw=.64){return 'M'+p.map(q=>coords(q,yaw)).join('L');}
export function path2(p){return 'M'+p.map(q=>q.map(x=>x.toFixed(1)).join(' ')).join('L');}
export function carArt(color=COLORS[0],yaw=.64){
 const faces=[],P=(x,y,z)=>[x,y,z],surface=(v,c,stroke='#26363a')=>faces.push({depth:v.reduce((n,p)=>n+project(p,yaw)[2],0)/v.length,svg:'<path d="'+path3(v,yaw)+'Z" fill="'+c+'" stroke="'+stroke+'" stroke-width="1.3" stroke-linejoin="round"/>'});
 const sideBody=[[-174,38],[-170,65],[-125,78],[-62,82],[65,81],[145,72],[174,57],[174,38],[155,27],[145,32],[140,53],[126,65],[105,66],[88,56],[80,32],[-80,32],[-88,56],[-105,66],[-126,65],[-140,53],[-145,32],[-157,27]];
 for(const z of [-59,59]){
  surface(sideBody.map(([x,y])=>P(x,y,z)),shade(color,z===59?.8:.72));
  for(const x of [-112,112]){
   const z0=z*.79;surface(wheel(x,z0,32),'#202a2b');surface(wheel(x,z,32),'#293438');surface(wheel(x,z+Math.sign(z)*.5,22),'#bfc4be');surface(wheel(x,z+Math.sign(z),16),'#576667');
   for(let j=0;j<5;j++){const a=j*Math.PI*2/5,rr=17;surface([P(x+3*Math.cos(a+.8),32+3*Math.sin(a+.8),z+Math.sign(z)*2),P(x+rr*Math.cos(a-.12),32+rr*Math.sin(a-.12),z+Math.sign(z)*2),P(x+rr*Math.cos(a+.12),32+rr*Math.sin(a+.12),z+Math.sign(z)*2)],'#d6d8d0');}
   surface(wheel(x,z+Math.sign(z)*3,5),'#e8d7a8');
  }
 }
 const strip=(a,b,y1,y2,c)=>surface([P(a,y1,-59),P(b,y2,-59),P(b,y2,59),P(a,y1,59)],c);
 strip(-170,-87,65,82,shade(color,1.16));strip(94,174,81,57,shade(color,1.23));
 surface([P(-87,82,-59),P(-55,122,-44),P(-55,122,44),P(-87,82,59)],'#617a80');
 surface([P(42,126,-44),P(94,81,-59),P(94,81,59),P(42,126,44)],'#759397');
 surface([P(-55,122,-44),P(42,126,-44),P(42,126,44),P(-55,122,44)],shade(color,1.28));
 for(const z of [-1,1])surface([P(-87,82,z*59),P(-55,122,z*44),P(42,126,z*44),P(94,81,z*59)],'#40565d');
 surface([P(174,57,-59),P(174,57,59),P(174,38,59),P(174,38,-59)],shade(color,.72));
 surface([P(174.5,50,-36),P(174.5,50,36),P(174.5,41,36),P(174.5,41,-36)],'#27383b');
 for(const z of [-1,1])surface([P(174.8,56,z*55),P(174.8,56,z*34),P(174.8,63,z*27),P(171,65,z*54)],'#f8e6b1');
 surface([P(-174,38,-59),P(-174,38,59),P(-170,65,59),P(-170,65,-59)],shade(color,.68));
 return faces.sort((a,b)=>a.depth-b.depth).map(x=>x.svg).join('');
}
