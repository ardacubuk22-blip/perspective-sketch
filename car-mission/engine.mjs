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
export const FINISHES=['satin','metallic','matte'];
export const RIMS=['sport','classic','turbine'];
export const LIGHTS=['studio','warm','night'];
export const DESIGN_KEY='ps-car-design-v2';
export function design(raw){return {finish:FINISHES.includes(raw?.finish)?raw.finish:'metallic',rims:RIMS.includes(raw?.rims)?raw.rims:'sport',light:LIGHTS.includes(raw?.light)?raw.light:'studio'};}
export function carArt(color=COLORS[0],yaw=.64,options={},prefix='car'){
 const d=design(options);color=COLORS.includes(color)?color:COLORS[0];prefix=/^[a-z][a-z0-9-]{0,20}$/.test(prefix)?prefix:'car';
 const faces=[],P=(x,y,z)=>[x,y,z],depth=v=>v.reduce((n,p)=>n+project(p,yaw)[2],0)/v.length;
 const surface=(v,c,edge='none',w=.6)=>faces.push({depth:depth(v),svg:'<path d="'+path3(v,yaw)+'Z" fill="'+c+'" stroke="'+edge+'" stroke-width="'+w+'" stroke-linejoin="round"/>'});
 const curve=(v,c,w=1.4,bias=.1)=>faces.push({depth:depth(v)+bias,svg:'<path d="'+path3(v,yaw)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'});
 const ring=(x,z,r,y=32)=>Array.from({length:65},(_,i)=>P(x+r*Math.cos(i*Math.PI/32),y+r*Math.sin(i*Math.PI/32),z));
 const grad=(id,a,b,c)=>'<linearGradient id="'+prefix+'-'+id+'" '+(['rim','rubber'].includes(id)?'x1="0" y1="0" x2=".15" y2="1"':'gradientUnits="userSpaceOnUse" x1="330" y1="100" x2="410" y2="340"')+'><stop stop-color="'+a+'"/><stop offset=".38" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
 const url=id=>'url(#'+prefix+'-'+id+')',lit=d.light==='warm'?1.13:d.light==='night'?.79:1,gloss=d.finish==='metallic'?1.48:d.finish==='satin'?1.25:1.10;
 const defs='<defs>'+grad('paint',shade(color,gloss*lit),shade(color,lit),shade(color,.58*lit))+grad('top',shade(color,gloss*lit),shade(color,1.18*lit),shade(color,.88*lit))+grad('glass','#a3bec1','#4a6874','#233941')+grad('rim','#eef2ec','#9daaaa','#45565d')+grad('rubber','#445052','#273135','#111b20')+'</defs>';
 // The original trace geometry is preserved. Rounded cross sections create bonnet, tail and shoulder surfaces.
 const stations=[[-174,60,38,49],[-169,65,34,55],[-145,74,30,59],[-123,78,30,59],[-87,81,30,59],[-62,82,30,59],[20,82,30,59],[65,81,30,59],[94,81,30,59],[125,76,30,59],[145,72,30,57],[165,64,34,54],[174,57,38,49]];
 const shell=(st,t)=>{const [x,top,bottom,w]=st;return P(x,top+6*Math.cos(t),w*Math.sin(t));};
 for(let i=0;i<stations.length-1;i++){for(let j=0;j<8;j++){const a=-Math.PI/2+j*Math.PI/8,b=a+Math.PI/8;surface([shell(stations[i],a),shell(stations[i+1],a),shell(stations[i+1],b),shell(stations[i],b)],url('top'));}}
 // Wheel wells are cut into the continuous side silhouette rather than covering the tyre faces.
 for(const side of [-1,1]){
  const z=side*59,sideOutline=[P(-174,38,z),...stations.map(([x,y,bottom,w])=>P(x,y,side*w)),P(174,38,z),P(151,27,z)];
  for(const x of [112,-112]){for(let j=0;j<=20;j++){const a=j*Math.PI/20;sideOutline.push(P(x+34*Math.cos(a),32+34*Math.sin(a),z));}if(x===112)sideOutline.push(P(-78,29,z));}
  sideOutline.push(P(-151,27,z));surface(sideOutline,url('paint'),'#26383b',.8);
  for(const x of [-112,112]){
   const outer=ring(x,z,31),inner=ring(x,z-side*13,31);
   for(let i=0;i<64;i++)surface([outer[i],outer[i+1],inner[i+1],inner[i]],'#242f33');
   surface(inner,'#172329');surface(outer,url('rubber'),'#142025',1);
   surface(ring(x,z+side,23),url('rim'),'#202f36');surface(ring(x,z+side*2,18),'#26363c');
   const spokes=d.rims==='classic'?10:d.rims==='turbine'?12:5;
   for(let i=0;i<spokes;i++){const a=i*2*Math.PI/spokes,k=d.rims==='turbine'?.4:.1;surface([P(x+5*Math.cos(a),32+5*Math.sin(a),z+side*3),P(x+20*Math.cos(a+k-.07),32+20*Math.sin(a+k-.07),z+side*3),P(x+20*Math.cos(a+k+.09),32+20*Math.sin(a+k+.09),z+side*3),P(x+7*Math.cos(a+.45),32+7*Math.sin(a+.45),z+side*3)],url('rim'));}
   surface(ring(x,z+side*4,6),'#d7ded9','#53636a');
  }
  surface([P(-87,82,z),P(-55,122,side*44),P(42,126,side*44),P(94,81,z)],url('glass'),'#26383b',1);
  curve([P(-10,124,side*44),P(-4,82,z)],'#26383b',3);
  curve([P(-65,77,z+side),P(-65,38,z+side),P(69,38,z+side),P(81,77,z+side)],shade(color,.48),.9,1);
  curve([P(-167,65,z),P(-108,72,z),P(20,73,z),P(145,65,z)],shade(color,1.48),1.4,2);
  curve([P(-76,45,z+side),P(75,45,z+side)],shade(color,.57),2,1);
  curve([P(29,68,z+side),P(44,68,z+side)],'#b8c2bc',1.6,1);
 }
 surface([P(-87,82,-59),P(-55,122,-44),P(-55,122,44),P(-87,82,59)],url('glass'),'#344a50');
 surface([P(42,126,-44),P(94,81,-59),P(94,81,59),P(42,126,44)],url('glass'),'#344a50');
 surface([P(-55,122,-44),P(42,126,-44),P(42,126,44),P(-55,122,44)],url('top'),'#52605a',.7);
 surface([P(174,57,-49),P(174,57,49),P(174,38,49),P(174,38,-49)],url('paint'),'#37494c');
 surface([P(175,49,-34),P(175,49,34),P(175,39,34),P(175,39,-34)],'#17272d');
 for(let i=-3;i<=3;i++)curve([P(176,40,i*8),P(176,48,i*8)],'#56686b',.9);
 for(const side of [-1,1]){surface([P(174.8,56,side*49),P(174.8,56,side*30),P(170,64,side*23),P(168,65,side*51)],'#dce9e7','#526c73');curve([P(175,57,side*48),P(174.9,57,side*31)],'#fff8ce',2.4,1);}
 surface([P(-174,38,-49),P(-174,38,49),P(-174,60,49),P(-174,60,-49)],url('paint'));
 for(const side of [-1,1])curve([P(-175,55,side*24),P(-175,55,side*47)],'#ff9a83',3,1);
 return defs+faces.sort((a,b)=>a.depth-b.depth).map(x=>x.svg).join('');
}
