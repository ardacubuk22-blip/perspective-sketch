import {WORLD,district,districtView,plotLocation,checkProposal} from './world-districts.mjs';
import {paintWorld} from './world-art.mjs';
import {parsePublishedGarden,discoverPublished,artistPortfolio} from './world-published.mjs';
import {streetClient} from './client.mjs';
import {stage} from './stage-config.mjs';
import {initialCamera,viewBox,pan,zoomAt,rotate,level,pinch} from './world-camera.mjs';
const $=id=>document.getElementById(id),svg=$('city'),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs={},parent=svg,text=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==null)el.textContent=text;parent.append(el);return el};
// Visual layer: Claude WORLD-01 art direction. Registry, IDs and view logic stay ChatGPT's.
function render(){svg.innerHTML=paintWorld(WORLD,plotLocation);}
render();
const scene=node('g',{'data-camera-scene':'true'});for(const child of [...svg.children])if(child!==scene&&child.localName!=='defs')scene.append(child);
let cam=initialCamera(),selectedDistrict=null,selectedPlot=null,published=new Map(),artLoaded=false,artRequest=0;
const publicStreet=streetClient(stage);
function apply(announce=false){svg.setAttribute('viewBox',viewBox(cam).join(' '));scene.setAttribute('transform','rotate('+cam.angle+' '+cam.x+' '+cam.y+')');svg.dataset.zoom=level(cam);if(announce)$('camera-status').textContent='Map zoom '+Math.round(1200/cam.w*100)+'% · bearing '+cam.angle+'°';}
function select(id){
 const d=district(id);selectedDistrict=d?.id||null;selectedPlot=null;cam=initialCamera(districtView(id));apply(true);
 for(const [button,key] of [['all',null],['garden','garden-street'],['modern','modern-district']])$(button).setAttribute('aria-pressed',String((d?.id||null)===key));
 $('state').textContent=d?(d.state==='planned'?'PLANNED · NOT OPEN':'EXISTING · INVITED PILOT'):'DISTRICT FRAMEWORK';
 $('district-name').textContent=d?.name||'Artist World';
 $('detail').textContent=d?d.theme+(d.state==='planned'?'. Proposed 12-floor cap. Standards are not enforced by a server yet.':'. The existing street retains its own artworks and invited publishing rules. Load the public snapshot to see published artwork.'):'Two connected neighborhoods. Garden Street is the existing invited pilot. Modern District is a proposed expansion.';
 $('enter').hidden=d?.state!=='invited-pilot';$('garden-plots').hidden=d?.state!=='invited-pilot';$('plots').hidden=d?.state!=='planned';$('result').textContent='';updateChoices();
}
$('all').onclick=()=>select(null);$('garden').onclick=()=>select('garden-street');$('modern').onclick=()=>select('modern-district');
$('check').onclick=()=>{const q=checkProposal('modern-district',{floors:Number($('floor').value),width:78,depth:46});$('result').textContent=q.ok?'Declared proposal fits this draft standard. Not a building approval.':'Choose a declared floor count from 1 to 12.'};
const buttons=$('garden-choices');for(let i=0;i<6;i++){const b=document.createElement('button');b.type='button';b.dataset.gardenPlot=i;b.onclick=()=>choosePlot(i);buttons.append(b);}
function updateChoices(){for(const b of buttons.children){const i=Number(b.dataset.gardenPlot);b.textContent='Plot '+(i+1)+(published.has('garden-street:'+i)?' · Art':'');b.setAttribute('aria-pressed',String(selectedPlot===i));}const a=selectedPlot===null?null:published.get('garden-street:'+selectedPlot);$('chosen-plot').textContent=selectedPlot===null?'':a?a.title+' · '+a.artist:'Plot '+(selectedPlot+1)+(artLoaded?' · No artwork in this snapshot':' · Artwork not loaded');$('plot-enter').hidden=selectedPlot===null;if(selectedPlot!==null)$('plot-enter').href='./index.html?plot='+selectedPlot;for(const g of svg.querySelectorAll('[data-plot-id]'))g.toggleAttribute('data-selected',g.dataset.plotId==='garden-street:'+selectedPlot);}
function choosePlot(i){if(!Number.isInteger(i)||i<0||i>5)return;if(selectedDistrict!=='garden-street')select('garden-street');selectedPlot=i;updateChoices();}
let activeArtist=null;
function closeArtist(){if($('artist-profile').open)$('artist-profile').close();activeArtist=null;}
$('profile-close').onclick=closeArtist;
$('artist-profile').addEventListener('close',()=>{activeArtist=null;});
function showArtist(index){
 const p=artistPortfolio(published,index);if(!artLoaded||!p)return;
 activeArtist=index;
 $('profile-name').textContent=p.name;
 $('profile-handle').textContent=p.handle?'@'+p.handle:'Public artwork credit';
 $('profile-count').textContent=p.works.length+' published building artwork'+(p.works.length===1?'':'s')+' in this snapshot';
 const root=$('profile-works');root.replaceChildren();
 for(const a of p.works){
  const item=document.createElement('article');item.className='profile-work';
  const img=document.createElement('img');img.src=a.art;img.alt='Published artwork: '+a.title;img.loading='lazy';img.decoding='async';
  const title=document.createElement('h3');title.textContent=a.title;
  const loc=document.createElement('p');loc.textContent='Garden Street · Plot '+(a.index+1);
  const visit=document.createElement('a');visit.href='./index.html?plot='+a.index;visit.textContent='Visit artwork';
  item.append(img,title,loc,visit);root.append(item);
 }
 if(!$('artist-profile').open)$('artist-profile').showModal();
}
function renderGallery(){
 const root=$('gallery-results');root.replaceChildren();$('artist-gallery').hidden=!artLoaded;
 if(!artLoaded){$('gallery-count').textContent='';$('gallery-search').value='';return;}
 const entries=discoverPublished(published,$('gallery-search').value);
 $('gallery-count').textContent=entries.length+' of '+published.size+' artworks';
 if(!entries.length){const p=document.createElement('p');p.textContent=published.size?'No matching artworks.':'No published building artworks in this snapshot.';root.append(p);return;}
 for(const a of entries){
  const item=document.createElement('article');item.className='artist-work';item.dataset.galleryPlot=a.index;
  const img=document.createElement('img');img.src=a.art;img.alt='Published building artwork: '+a.title;img.loading='lazy';img.decoding='async';
  const info=document.createElement('div');info.className='artist-work-info';
  const title=document.createElement('h3');title.textContent=a.title;
  const credit=document.createElement('button');credit.type='button';credit.className='artist-credit';credit.dataset.artistOpen=a.index;credit.textContent='By '+a.artist;credit.setAttribute('aria-label','View public portfolio of '+a.artist);credit.onclick=()=>showArtist(a.index);
  const location=document.createElement('p');location.className='gallery-note';location.textContent='Garden Street · Plot '+(a.index+1);
  const visit=document.createElement('a');visit.href='./index.html?plot='+a.index;visit.textContent='Visit artwork';visit.setAttribute('aria-label','Visit '+a.title+' by '+a.artist);
  const locate=document.createElement('button');locate.type='button';locate.textContent='Find on map';locate.setAttribute('aria-label','Find plot '+(a.index+1)+' on map');locate.onclick=()=>{choosePlot(a.index);svg.scrollIntoView({block:'center'});svg.focus({preventScroll:true});};
  const actions=document.createElement('div');actions.className='gallery-actions';actions.append(visit,locate);
  info.append(title,credit,location,actions);item.append(img,info);root.append(item);
 }
}
$('gallery-search').oninput=renderGallery;
function showArt(){closeArtist();$('profile-works').replaceChildren();for(const g of svg.querySelectorAll('[data-public-art]'))g.remove();for(const [id,a] of published){const p=plotLocation('garden-street',a.index),g=svg.querySelector('[data-plot-id="'+id+'"]');if(!p||!g)continue;const layer=node('g',{'data-public-art':id,'pointer-events':'none'},g);node('rect',{x:p.x+4,y:p.y+4,width:p.w-8,height:p.h-8,rx:4,fill:'#f4efe4'},layer);node('image',{href:a.art,x:p.x+6,y:p.y+6,width:p.w-12,height:p.h-12,preserveAspectRatio:'xMidYMid meet'},layer);node('title',{},layer,a.title+' · '+a.artist);}updateChoices();renderGallery();}
$('load-art').onclick=async()=>{const n=++artRequest;$('load-art').disabled=true;$('art-status').textContent='Loading public snapshot…';try{const rows=await publicStreet.list();if(n!==artRequest)return;published=parsePublishedGarden(rows);artLoaded=true;showArt();$('art-status').textContent=published.size+' published artwork(s) · snapshot, refresh to update.';$('load-art').textContent='Refresh published art';}catch{if(n!==artRequest)return;published=new Map();artLoaded=false;showArt();$('art-status').textContent='Public art unavailable. Plot occupancy is unknown.';}finally{if(n===artRequest)$('load-art').disabled=false;}};
select(null);

const pointers=new Map();let gesture=null,tap=null;
function local(x,y){const p=svg.createSVGPoint();p.x=x;p.y=y;const m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):null}
function begin(){const p=[...pointers.values()];if(!p.length){gesture=null;return}const q=p[1]||p[0],mx=(p[0][0]+q[0])/2,my=(p[0][1]+q[1])/2,at=local(mx,my),m=svg.getScreenCTM();if(!at||!m){gesture=null;return}gesture={cam,mx,my,span:p.length===2?Math.max(10,Math.hypot(p[0][0]-q[0],p[0][1]-q[1])):0,s:Math.hypot(m.a,m.b),ox:at.x-cam.x,oy:at.y-cam.y};}
svg.addEventListener('pointerdown',e=>{if(e.button!==0||pointers.size>=2)return;if(!pointers.size){const g=e.target.closest('[data-plot-id]');tap=g?{id:g.dataset.plotId,x:e.clientX,y:e.clientY,pointer:e.pointerId}:null;}else tap=null;pointers.set(e.pointerId,[e.clientX,e.clientY]);try{svg.setPointerCapture(e.pointerId)}catch{}begin()});
svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;pointers.set(e.pointerId,[e.clientX,e.clientY]);const p=[...pointers.values()],q=p[1]||p[0],dx=((p[0][0]+q[0])/2-gesture.mx)/gesture.s,dy=((p[0][1]+q[1])/2-gesture.my)/gesture.s;cam=gesture.span&&p.length===2?pinch(gesture.cam,gesture.span,Math.max(10,Math.hypot(p[0][0]-q[0],p[0][1]-q[1])),dx,dy,gesture.ox,gesture.oy):pan(gesture.cam,-dx,-dy);apply()});
const finish=e=>{if(pointers.delete(e.pointerId)){const hit=tap;tap=null;begin();apply(true);if(e.type==='pointerup'&&hit?.pointer===e.pointerId&&Math.hypot(e.clientX-hit.x,e.clientY-hit.y)<=6){if(/^garden-street:[0-5]$/.test(hit.id))choosePlot(Number(hit.id.at(-1)));else if(/^modern-district:[0-5]$/.test(hit.id))select('modern-district');}}};
for(const n of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(n,finish);
svg.addEventListener('wheel',e=>{e.preventDefault();const p=local(e.clientX,e.clientY);if(p){cam=zoomAt(cam,Math.exp(Math.max(-2,Math.min(2,e.deltaY*.0015))),p.x-cam.x,p.y-cam.y);apply(true)}},{passive:false});
const zoom=f=>{cam=zoomAt(cam,f);apply(true)};
$('camera-in').onclick=()=>zoom(.72);$('camera-out').onclick=()=>zoom(1/.72);
$('camera-rotate').onclick=()=>{cam=rotate(cam,90);apply(true)};
$('camera-reset').onclick=()=>select(null);
svg.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();cam=pan(cam,d[0]*cam.w*.08,d[1]*cam.h*.08);apply(true)}else if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/.72:.72)}});
