import {camera,projectPolygon,vanishing,horizon,visibleFaces,BLOCK} from './projection.mjs';
import {facade,cameraOptions,STATIONS,SITE} from './facade.mjs';
const $=id=>document.getElementById(id),svg=$('scene'),NS='http://www.w3.org/2000/svg';
let mode='map',selected='tower',guides=false,station=0;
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
  $('status').textContent=b.name+' selected · Tap a building or choose Street or Frog to explore the same block.';
 }else{
  const c=camera(cameraOptions(mode,w,h,station));
  const defs=add('defs'),gradient=document.createElementNS(NS,'linearGradient');
  gradient.id='sky';gradient.setAttribute('x2','0');gradient.setAttribute('y2','1');defs.append(gradient);
  for(const [offset,color] of [['0%','#719fbe'],['65%','#c9e0e6'],['100%','#f2e9d2']]){const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);gradient.append(stop)}
  add('rect',{width:w,height:h,fill:'url(#sky)'});const hy=horizon(c);
  add('rect',{x:0,y:Math.max(0,hy),width:w,height:Math.max(0,h-hy),fill:'#c4c8bd'});
  for(const s of SITE){const p=projectPolygon(c,s.points);if(p.length)poly(p,s.fill);}
  for(const f of visibleFaces(c,BLOCK)){
   const a=BLOCK.find(b=>b.id===f.id);
   const el=poly(f.points,a.colors[f.tone],'#435961',{'stroke-width':1.2,'data-id':a.id});el.addEventListener('click',()=>choose(a.id));
   for(const d of facade(a,f.tone,c.position)){const p=projectPolygon(c,d.points);if(p.length)poly(p,d.fill,'none',{'pointer-events':'none','data-facade':d.kind});}
   poly(f.points,'none',a.id===selected?'#314f59':'#526e71',{'stroke-width':a.id===selected?1.6:.8,'pointer-events':'none'});
  }
  let desc=b.name+' selected · '+STATIONS[station].name+' · '+(mode==='street'?'Eye level (1.6 m) · two-point perspective; vertical edges stay parallel.':'Ground level (0.25 m) · three-point perspective; vertical edges converge.');
  if(guides){add('line',{x1:0,y1:hy,x2:w,y2:hy,stroke:'#704a24','stroke-width':2,'stroke-dasharray':'7 5','pointer-events':'none'});
   if(hy>=12&&hy<h-8)add('text',{x:8,y:hy-6},'Horizon');else desc+=' Horizon is off screen.';
   [[1,0,0],[0,0,1],[0,1,0]].forEach((d,i)=>{const p=vanishing(c,d);if(p&&p[0]>=10&&p[0]<=w-10&&p[1]>=10&&p[1]<=h-10){add('circle',{cx:p[0],cy:p[1],r:5,fill:'#fff',stroke:'#704a24','stroke-width':2,'pointer-events':'none'});add('text',{x:p[0]+8,y:p[1]-8},'VP '+(i+1));}else desc+=p?' VP '+(i+1)+' is off screen.':' VP '+(i+1)+' is at infinity (parallel edges).';});
  }$('status').textContent=desc;
 }
 svg.setAttribute('aria-label',mode==='map'?'Top view of the three-building schematic block':mode==='street'?'Eye-level perspective of the same three buildings':'Low-angle perspective of the same three buildings');
}
function choose(id){selected=id;for(const b of document.querySelectorAll('[data-building]'))b.setAttribute('aria-pressed',String(b.dataset.building===id));render()}
function syncControls(){for(const id of ['map','street','frog'])$(id).setAttribute('aria-pressed',String(mode===id));$('guides').disabled=mode==='map';$('walk').hidden=mode==='map';$('prev').disabled=station===0;$('next').disabled=station===STATIONS.length-1;$('station').textContent=STATIONS[station].name+' · '+(station+1)+' / '+STATIONS.length;}
function setMode(value){mode=value;syncControls();render()}
function move(delta){station=Math.max(0,Math.min(STATIONS.length-1,station+delta));syncControls();render()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('map').onclick=()=>setMode('map');$('street').onclick=()=>setMode('street');$('frog').onclick=()=>setMode('frog');$('guides').onclick=()=>{guides=!guides;$('guides').setAttribute('aria-pressed',String(guides));render()};for(const b of document.querySelectorAll('[data-building]'))b.onclick=()=>choose(b.dataset.building);
new ResizeObserver(render).observe(svg);syncControls();render();
