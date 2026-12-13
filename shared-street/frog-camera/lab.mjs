import {camera,projectPolygon,vanishing,horizon,visibleFaces,BLOCK} from './projection.mjs';
const $=id=>document.getElementById(id),svg=$('scene'),NS='http://www.w3.org/2000/svg';
let mode='map',selected='tower',guides=false;
function add(tag,attrs={},label=''){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(label)e.textContent=label;svg.append(e);return e}
const poly=(points,fill,stroke='none',extra={})=>add('polygon',{points:points.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':1,...extra});
function render(){const w=Math.max(1,svg.clientWidth),h=Math.max(1,svg.clientHeight);svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();
 const b=BLOCK.find(b=>b.id===selected);
 if(mode==='map'){
  add('rect',{width:w,height:h,fill:'#dce8cd'});
  const s=Math.min(w/36,h/28),p=(x,z)=>[w/2+x*s,h/2+(z-3)*s];
  const ground=(x,z,X,Z,color)=>poly([p(x,z),p(X,z),p(X,Z),p(x,Z)],color);
  ground(-16,-4,18,-.7,'#d2c5ac');ground(-2,-12,-.2,16,'#d2c5ac');
  for(const a of BLOCK){const pts=[p(a.x,a.z),p(a.x+a.w,a.z),p(a.x+a.w,a.z+a.d),p(a.x,a.z+a.d)];const el=poly(pts,a.colors[2],a.id===selected?'#31594d':'#82938b',{'stroke-width':a.id===selected?3:1,'data-id':a.id});el.addEventListener('click',()=>choose(a.id));const q=p(a.x+a.w/2,a.z+a.d/2);add('text',{x:q[0],y:q[1]+4,'text-anchor':'middle'},a.id==='tower'?'Tower':a.id==='west'?'West':'East');}
  $('status').textContent=b.name+' selected · Tap a building or switch to Frog to view the same block from below.';
 }else{
  const c=camera({width:w,height:h,position:[-12,.25,-14],yaw:40,pitch:27,fov:70});
  add('rect',{width:w,height:h,fill:'#bcd7e5'});const hy=horizon(c);
  add('rect',{x:0,y:Math.max(0,hy),width:w,height:Math.max(0,h-hy),fill:'#d1c6ad'});
  const ground=projectPolygon(c,[[-30,0,-30],[30,0,-30],[30,0,30],[-30,0,30]]);if(ground.length)poly(ground,'#d1c6ad');
  for(const f of visibleFaces(c,BLOCK)){const a=BLOCK.find(b=>b.id===f.id);const el=poly(f.points,a.colors[f.tone],a.id===selected?'#294c55':'#526e71',{'stroke-width':a.id===selected?2:1,'data-id':a.id});el.addEventListener('click',()=>choose(a.id));}
  let desc=b.name+' selected · Low camera, tilted upward. Vertical edges converge above.';
  if(guides){add('line',{x1:0,y1:hy,x2:w,y2:hy,stroke:'#704a24','stroke-width':2,'stroke-dasharray':'7 5','pointer-events':'none'});
   if(hy>=12&&hy<h-8)add('text',{x:8,y:hy-6},'Horizon');else desc+=' Horizon is off screen.';
   [[1,0,0],[0,0,1],[0,1,0]].forEach((d,i)=>{const p=vanishing(c,d);if(p&&p[0]>=10&&p[0]<=w-10&&p[1]>=10&&p[1]<=h-10){add('circle',{cx:p[0],cy:p[1],r:5,fill:'#fff',stroke:'#704a24','stroke-width':2,'pointer-events':'none'});add('text',{x:p[0]+8,y:p[1]-8},'VP '+(i+1));}else desc+=' VP '+(i+1)+' is off screen.';});
  }$('status').textContent=desc;
 }
 svg.setAttribute('aria-label',mode==='map'?'Top view of the three-building schematic block':'Low-angle perspective of the same three buildings');
}
function choose(id){selected=id;for(const b of document.querySelectorAll('[data-building]'))b.setAttribute('aria-pressed',String(b.dataset.building===id));render()}
function setMode(value){mode=value;$('map').setAttribute('aria-pressed',String(mode==='map'));$('frog').setAttribute('aria-pressed',String(mode==='frog'));$('guides').disabled=mode==='map';render()}
$('map').onclick=()=>setMode('map');$('frog').onclick=()=>setMode('frog');$('guides').onclick=()=>{guides=!guides;$('guides').setAttribute('aria-pressed',String(guides));render()};for(const b of document.querySelectorAll('[data-building]'))b.onclick=()=>choose(b.dataset.building);
new ResizeObserver(render).observe(svg);render();
