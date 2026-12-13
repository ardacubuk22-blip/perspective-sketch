import {camera,projectPolygon,vanishing,horizon,visibleFaces,BLOCK,toCamera,screen} from './projection.mjs';
import {facade,cameraOptions,STATIONS,SITE} from './facade.mjs';
import {plotId,localPlot,drawPlot,availablePlots} from './local-art.mjs';
import {DEFAULT,validModel,modelBlock,modelJSON} from './architecture.mjs';
import {readModels,writeModel} from './model-placement.mjs';
import {LIGHTS,litColor} from './lighting.mjs';
const $=id=>document.getElementById(id),svg=$('scene'),NS='http://www.w3.org/2000/svg';
let mode='map',selected='tower',guides=false,station=0,design=false,model={...DEFAULT},light='day';
const buildings=()=>design?modelBlock(model):BLOCK;
function add(tag,attrs={},label=''){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(label)e.textContent=label;svg.append(e);return e}
const poly=(points,fill,stroke='none',extra={})=>add('polygon',{points:points.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':1,...extra});
function render(){if(studying)return;const w=Math.max(1,svg.clientWidth),h=Math.max(1,svg.clientHeight);svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();
 const b=buildings().find(b=>b.id===selected),palette=LIGHTS[light];svg.dataset.light=light;
 if(mode==='map'){
  add('rect',{width:w,height:h,fill:palette.map});
  const s=Math.min(w/36,h/28),p=(x,z)=>[w/2+x*s,h/2+(z-3)*s];
  const ground=(x,z,X,Z,color)=>poly([p(x,z),p(X,z),p(X,Z),p(x,Z)],litColor(color,light));
  ground(-16,-4,18,-.7,'#d2c5ac');ground(-2,-12,-.2,16,'#d2c5ac');
  for(const a of buildings()){const pts=[p(a.x,a.z),p(a.x+a.w,a.z),p(a.x+a.w,a.z+a.d),p(a.x,a.z+a.d)];const el=poly(pts,litColor(a.colors[2],light),a.id===selected?'#31594d':'#82938b',{'stroke-width':a.id===selected?3:1,'data-id':a.id});el.addEventListener('click',()=>choose(a.id));const q=p(a.x+a.w/2,a.z+a.d/2);add('text',{x:q[0],y:q[1]+4,'text-anchor':'middle'},a.id==='tower'?(design?'My model':'Tower'):a.id==='west'?'West':'East');}
  $('status').textContent=b.name+' selected · Tap a building or choose Street or Frog to explore the same block.';
 }else{
  const c=camera(cameraOptions(mode,w,h,station));
  const defs=add('defs'),gradient=document.createElementNS(NS,'linearGradient');
  gradient.id='sky';gradient.setAttribute('x2','0');gradient.setAttribute('y2','1');defs.append(gradient);
  for(const [offset,color] of [['0%',palette.sky[0]],['65%',palette.sky[1]],['100%',palette.sky[2]]]){const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);gradient.append(stop)}
  add('rect',{width:w,height:h,fill:'url(#sky)'});const hy=horizon(c);
  add('rect',{x:0,y:Math.max(0,hy),width:w,height:Math.max(0,h-hy),fill:palette.land});
  for(const s of SITE){const p=projectPolygon(c,s.points);if(p.length)poly(p,litColor(s.fill,light));}
  for(const f of visibleFaces(c,buildings())){
   const a=buildings().find(b=>b.id===f.id);
   const el=poly(f.points,litColor(a.colors[f.tone],light),palette.edge,{'stroke-width':1.2,'data-id':a.id});el.addEventListener('click',()=>choose(a.id));
   let detailIndex=0;for(const d of facade(a,f.tone,c.position)){const p=projectPolygon(c,d.points);if(p.length)poly(p,litColor(d.fill,light,d.kind,detailIndex++),'none',{'pointer-events':'none','data-facade':d.kind});}
   poly(f.points,'none',a.id===selected?'#314f59':'#526e71',{'stroke-width':a.id===selected?1.6:.8,'pointer-events':'none'});
  }
  let desc=b.name+' selected · '+STATIONS[station].name+' · '+(mode==='street'?'Eye level (1.6 m) · two-point perspective; vertical edges stay parallel.':'Ground level (0.25 m) · three-point perspective; vertical edges converge.');
  if(guides){
   const {x,z,w:bw,d,h:bh}=b;
   const families=[
    {axis:0,color:'#9a421f',dash:'8 4',edges:[[[x,0,z],[x+bw,0,z]],[[x,bh,z],[x+bw,bh,z]],[[x,0,z+d],[x+bw,0,z+d]],[[x,bh,z+d],[x+bw,bh,z+d]]]},
    {axis:2,color:'#245b88',dash:'3 4',edges:[[[x,0,z],[x,0,z+d]],[[x+bw,0,z],[x+bw,0,z+d]],[[x,bh,z],[x,bh,z+d]],[[x+bw,bh,z],[x+bw,bh,z+d]]]},
    {axis:1,color:'#734482',dash:'12 4 2 4',edges:[[x,z],[x+bw,z],[x,z+d],[x+bw,z+d]].map(([X,Z])=>[[X,0,Z],[X,bh,Z]])}
   ];
   for(const family of families)for(const edge of family.edges){const q=edge.map(p=>toCamera(c,p));if(q.some(p=>p[2]<c.near))continue;const [a,b]=q.map(p=>screen(c,p));add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:family.color,'stroke-width':2,'stroke-dasharray':family.dash,'pointer-events':'none','data-family':family.axis});}
   add('line',{x1:0,y1:hy,x2:w,y2:hy,stroke:'#704a24','stroke-width':2,'stroke-dasharray':'7 5','pointer-events':'none'});
   if(hy>=12&&hy<h-8)add('text',{x:8,y:hy-6},'Horizon');else desc+=' Horizon is off screen.';
   [[1,0,0],[0,0,1],[0,1,0]].forEach((d,i)=>{const p=vanishing(c,d);if(p&&p[0]>=10&&p[0]<=w-10&&p[1]>=10&&p[1]<=h-10){add('circle',{cx:p[0],cy:p[1],r:5,fill:'#fff',stroke:'#704a24','stroke-width':2,'pointer-events':'none'});add('text',{x:p[0]+8,y:p[1]-8},'VP '+(i+1));}else desc+=p?' VP '+(i+1)+' is off screen.':' VP '+(i+1)+' is at infinity (parallel edges).';});
  }$('status').textContent=desc;
 }
 svg.setAttribute('aria-label',mode==='map'?'Top view of the three-building schematic block':mode==='street'?'Eye-level perspective of the same three buildings':'Low-angle perspective of the same three buildings');
}
function choose(id){if(studying)return;selected=id;for(const b of document.querySelectorAll('[data-building]'))b.setAttribute('aria-pressed',String(b.dataset.building===id));render()}
function syncControls(){$('study').disabled=mode==='map';for(const id of ['map','street','frog'])$(id).setAttribute('aria-pressed',String(mode===id));$('guides').disabled=mode==='map';$('walk').hidden=mode==='map';$('prev').disabled=station===0;$('next').disabled=station===STATIONS.length-1;$('station').textContent=STATIONS[station].name+' · '+(station+1)+' / '+STATIONS.length;}
function setMode(value){mode=value;syncControls();render()}
function move(delta){station=Math.max(0,Math.min(STATIONS.length-1,station+delta));syncControls();render()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('map').onclick=()=>setMode('map');$('street').onclick=()=>setMode('street');$('frog').onclick=()=>setMode('frog');$('guides').onclick=()=>{guides=!guides;$('guides').setAttribute('aria-pressed',String(guides));render()};for(const b of document.querySelectorAll('[data-building]'))b.onclick=()=>choose(b.dataset.building);
// Practice freezes the chosen scene and its viewBox. All ink is temporary and separate.
let studying=false,reference=null,ink=null,active=null,strokes=[],dim=null,showReference=true;
const requestedPlot=plotId(new URLSearchParams(location.search).get('plot'));let ownArt=null;
if(requestedPlot!==null){try{ownArt=localPlot(localStorage,requestedPlot)}catch{}$('my-art').hidden=false;$('back-world').href='../?studyPlot='+requestedPlot;$('my-art-title').textContent=ownArt?ownArt.name:'Artwork unavailable';$('my-art-copy').textContent=ownArt?'Plot '+(requestedPlot%6+1)+' · Your saved artwork is shown separately from the teaching buildings.':'The selected plot has no readable saved artwork on this device.';$('study-original').disabled=!ownArt;if(ownArt)drawPlot($('my-art-preview'),ownArt);else $('my-art-preview').hidden=true;}

const disabledDuringStudy=()=>[...document.querySelectorAll('nav button,#walk button,#light-toggle,[data-building],#study,#study-original,#architecture-toggle,#architecture-controls input,#architecture-controls select,#architecture-controls button')];
function studyControls(){ $('undo-study').disabled=strokes.length===0; $('save-study').disabled=strokes.length===0; }
function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return [Math.max(0,Math.min(dim[0],q.x)),Math.max(0,Math.min(dim[1],q.y))];}
function pathFor(points){return points.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(2)).join(' ')).join(' ')+(points.length===1?' l .01 0':'');}
function paintInk(){ink.replaceChildren();for(const stroke of strokes){const p=document.createElementNS(NS,'path');p.setAttribute('d',pathFor(stroke));p.setAttribute('fill','none');p.setAttribute('stroke','#263b42');p.setAttribute('stroke-width','2');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');ink.append(p);}studyControls();}
function beginStudy(original=false){if(studying||(!original&&mode==='map')||(original&&!ownArt))return;if(original){drawPlot(svg,ownArt);svg.setAttribute('aria-label','Study of your saved original artwork');}else{guides=true;$('guides').setAttribute('aria-pressed','true');render();}dim=[svg.viewBox.baseVal.width,svg.viewBox.baseVal.height];reference=document.createElementNS(NS,'g');while(svg.firstChild)reference.append(svg.firstChild);svg.append(reference);ink=document.createElementNS(NS,'g');svg.append(ink);strokes=[];active=null;studying=true;showReference=true;reference.setAttribute('opacity','.38');svg.classList.add('studying');disabledDuringStudy().forEach(b=>b.disabled=true);$('practice').hidden=false;$('ref-study').setAttribute('aria-pressed','true');$('status').textContent=(original?'Study your original 2D artwork. No geometric guides are inferred from it. ':'Draw the selected building. The view is locked. ')+'Hide the reference to draw independently. Download your ink before ending.';studyControls();$('ref-study').focus();}
function endStudy(){if(!studying)return;if(strokes.length&&!confirm('End this study? Unsaved ink will be cleared.'))return;studying=false;active=null;strokes=[];svg.classList.remove('studying');$('practice').hidden=true;disabledDuringStudy().forEach(b=>b.disabled=false);syncControls();render();$('study-original').disabled=!ownArt;if(design){readDesign();syncPlots();}(ownArt?$('study-original'):$('study')).focus();}
svg.addEventListener('pointerdown',e=>{if(!studying||active!==null||e.button!==0||strokes.length>=1000)return;e.preventDefault();active=e.pointerId;svg.setPointerCapture(e.pointerId);strokes.push([point(e)]);paintInk();});
svg.addEventListener('pointermove',e=>{if(!studying||e.pointerId!==active)return;const stroke=strokes.at(-1);if(stroke.length>=2000)return;const p=point(e),last=stroke.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])>=1){stroke.push(p);ink.lastElementChild.setAttribute('d',pathFor(stroke));}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,e=>{if(e.pointerId===active)active=null;});
$('study').onclick=()=>beginStudy(false);$('study-original').onclick=()=>beginStudy(true);$('end-study').onclick=endStudy;
$('undo-study').onclick=()=>{if(active===null&&strokes.length){strokes.pop();paintInk();}};
$('ref-study').onclick=()=>{showReference=!showReference;reference.setAttribute('opacity',showReference?'.38':'0');$('ref-study').setAttribute('aria-pressed',String(showReference));};
$('save-study').onclick=()=>{const out=document.createElementNS(NS,'svg');out.setAttribute('xmlns',NS);out.setAttribute('viewBox','0 0 '+dim.join(' '));out.setAttribute('width',dim[0]);out.setAttribute('height',dim[1]);out.append(ink.cloneNode(true));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(out)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='perspective-study.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
let modelSnapshot=null;try{modelSnapshot=readModels(localStorage)}catch{}let modelPlot=requestedPlot;
const fields=['width','depth','height','floors','windows','material'];
function readDesign(){const next=Object.fromEntries(fields.map(k=>[k,k==='material'?$('arch-'+k).value:Number($('arch-'+k).value)]));if(!validModel(next)){$('arch-status').textContent='Choose at least 2 m of height per floor. Last valid model is unchanged.';$('arch-export').disabled=true;$('model-place').disabled=true;return;}model=next;$('arch-status').textContent=model.width+' × '+model.depth+' × '+model.height+' m · '+model.floors+' floors · '+model.material;$('arch-export').disabled=false;$('model-place').disabled=!modelSnapshot?.ok||modelPlot===null;render();}
function syncDesign(){for(const k of fields)$('arch-'+k).value=model[k];readDesign();}
$('architecture-toggle').onclick=()=>{if(studying)return;design=!design;$('architecture-toggle').setAttribute('aria-pressed',String(design));$('architecture-controls').hidden=!design;document.querySelector('[data-building="tower"]').textContent=design?'My model':'Artist Tower';if(design){selected='tower';choose('tower');setMode('frog');syncDesign();}else render();};
for(const k of fields)$('arch-'+k).addEventListener('input',readDesign);
$('arch-reset').onclick=()=>{model={...DEFAULT};syncDesign();};
$('arch-export').onclick=()=>{if(!validModel(model))return;const url=URL.createObjectURL(new Blob([modelJSON(model)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='my-building-model.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function syncPlots(){
 const select=$('model-plot');select.replaceChildren();
 const option=document.createElement('option');option.value='';option.textContent='Choose an unlocked plot';select.append(option);
 let ids=[];try{ids=availablePlots(localStorage)}catch{}
 for(const id of ids){const opt=document.createElement('option');opt.value=String(id);opt.textContent='District '+(Math.floor(id/6)+1)+' · Plot '+(id%6+1)+(modelSnapshot?.plots[id]?' · Model saved':'');select.append(opt);}
 if(!ids.includes(modelPlot))modelPlot=null;select.value=modelPlot===null?'':String(modelPlot);
 $('model-load').disabled=!modelSnapshot?.ok||modelPlot===null||!modelSnapshot.plots[modelPlot];
 $('model-remove').disabled=$('model-load').disabled;
 $('model-place').disabled=!modelSnapshot?.ok||modelPlot===null||!validModel(model)||$('arch-export').disabled;
}
function refreshModels(){try{modelSnapshot=readModels(localStorage)}catch{modelSnapshot=null;}syncPlots();}
$('model-plot').onchange=()=>{modelPlot=plotId($('model-plot').value);syncPlots();$('model-status').textContent='Choose Place model to save a separate model on this plot.';};
$('model-load').onclick=()=>{if(modelSnapshot?.plots[modelPlot]){model={...modelSnapshot.plots[modelPlot]};syncDesign();$('model-status').textContent='Saved model loaded. Original artwork unchanged.';}};
function persistModel(value){if(studying||modelPlot===null)return;if(value!==null&&(!validModel(value)||$('arch-export').disabled))return;
 if(modelSnapshot?.plots[modelPlot]&&!confirm(value===null?'Remove only the saved model from this plot?':'Replace the saved model on this plot? The original drawing is unchanged.'))return;
 let result='unavailable';try{result=writeModel(localStorage,modelSnapshot,modelPlot,value,id=>availablePlots(localStorage).includes(id))}catch{}
 if(result==='saved'){$('model-status').textContent=value===null?'Model removed. Original artwork unchanged.':'Model placed on District '+(Math.floor(modelPlot/6)+1)+' · Plot '+(modelPlot%6+1)+'. Original artwork unchanged.';$('back-world').href='../?studyPlot='+modelPlot;}else $('model-status').textContent=result==='changed'?'Models changed in another tab. Nothing overwritten. Review and try again.':'Model could not be saved. Original artwork unchanged.';
 refreshModels();
}
$('model-place').onclick=()=>persistModel(model);$('model-remove').onclick=()=>persistModel(null);
refreshModels();
if(new URLSearchParams(location.search).get('model')==='1'){$('architecture-toggle').click();if(modelSnapshot?.plots[modelPlot])$('model-load').click();}
$('light-toggle').onclick=()=>{if(studying)return;light=light==='day'?'night':'day';$('light-toggle').setAttribute('aria-pressed',String(light==='night'));$('light-toggle').textContent=light==='day'?'Night':'Day';render();};
new ResizeObserver(render).observe(svg);syncControls();render();
