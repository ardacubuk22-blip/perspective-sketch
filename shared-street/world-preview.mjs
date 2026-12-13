import {WORLD,district,districtView,plotLocation,checkProposal} from './world-districts.mjs';
import {paintWorld} from './world-art.mjs';
import {initialCamera,viewBox,pan,zoomAt,rotate,level,pinch} from './world-camera.mjs';
const $=id=>document.getElementById(id),svg=$('city'),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs={},parent=svg,text=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==null)el.textContent=text;parent.append(el);return el};
// Visual layer: Claude WORLD-01 art direction. Registry, IDs and view logic stay ChatGPT's.
function render(){svg.innerHTML=paintWorld(WORLD,plotLocation);}
render();
const scene=node('g',{'data-camera-scene':'true'});for(const child of [...svg.children])if(child!==scene&&child.localName!=='defs')scene.append(child);
let cam=initialCamera();
function apply(announce=false){svg.setAttribute('viewBox',viewBox(cam).join(' '));scene.setAttribute('transform','rotate('+cam.angle+' '+cam.x+' '+cam.y+')');svg.dataset.zoom=level(cam);if(announce)$('camera-status').textContent='Map zoom '+Math.round(1200/cam.w*100)+'% · bearing '+cam.angle+'°';}
function select(id){
 const d=district(id);cam=initialCamera(districtView(id));apply(true);
 for(const [button,key] of [['all',null],['garden','garden-street'],['modern','modern-district']])$(button).setAttribute('aria-pressed',String((d?.id||null)===key));
 $('state').textContent=d?(d.state==='planned'?'PLANNED · NOT OPEN':'EXISTING · INVITED PILOT'):'DISTRICT FRAMEWORK';
 $('district-name').textContent=d?.name||'Artist World';
 $('detail').textContent=d?d.theme+(d.state==='planned'?'. Proposed 12-floor cap. Standards are not enforced by a server yet.':'. The existing street retains its own artworks and invited publishing rules. This map does not show occupancy.'):'Two connected neighborhoods. Garden Street is the existing invited pilot. Modern District is a proposed expansion.';
 $('enter').hidden=d?.state!=='invited-pilot';$('plots').hidden=d?.state!=='planned';$('result').textContent='';
}
$('all').onclick=()=>select(null);$('garden').onclick=()=>select('garden-street');$('modern').onclick=()=>select('modern-district');
$('check').onclick=()=>{const q=checkProposal('modern-district',{floors:Number($('floor').value),width:78,depth:46});$('result').textContent=q.ok?'Declared proposal fits this draft standard. Not a building approval.':'Choose a declared floor count from 1 to 12.'};
select(null);

const pointers=new Map();let gesture=null;
function local(x,y){const p=svg.createSVGPoint();p.x=x;p.y=y;const m=svg.getScreenCTM();return m?p.matrixTransform(m.inverse()):null}
function begin(){const p=[...pointers.values()];if(!p.length){gesture=null;return}const q=p[1]||p[0],mx=(p[0][0]+q[0])/2,my=(p[0][1]+q[1])/2,at=local(mx,my),m=svg.getScreenCTM();if(!at||!m){gesture=null;return}gesture={cam,mx,my,span:p.length===2?Math.max(10,Math.hypot(p[0][0]-q[0],p[0][1]-q[1])):0,s:Math.hypot(m.a,m.b),ox:at.x-cam.x,oy:at.y-cam.y};}
svg.addEventListener('pointerdown',e=>{if(e.button!==0||pointers.size>=2)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);try{svg.setPointerCapture(e.pointerId)}catch{}begin()});
svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);const p=[...pointers.values()],q=p[1]||p[0],dx=((p[0][0]+q[0])/2-gesture.mx)/gesture.s,dy=((p[0][1]+q[1])/2-gesture.my)/gesture.s;cam=gesture.span&&p.length===2?pinch(gesture.cam,gesture.span,Math.max(10,Math.hypot(p[0][0]-q[0],p[0][1]-q[1])),dx,dy,gesture.ox,gesture.oy):pan(gesture.cam,-dx,-dy);apply()});
const finish=e=>{if(pointers.delete(e.pointerId)){begin();apply(true)}};
for(const n of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(n,finish);
svg.addEventListener('wheel',e=>{e.preventDefault();const p=local(e.clientX,e.clientY);if(p){cam=zoomAt(cam,Math.exp(Math.max(-2,Math.min(2,e.deltaY*.0015))),p.x-cam.x,p.y-cam.y);apply(true)}},{passive:false});
const zoom=f=>{cam=zoomAt(cam,f);apply(true)};
$('camera-in').onclick=()=>zoom(.72);$('camera-out').onclick=()=>zoom(1/.72);
$('camera-rotate').onclick=()=>{cam=rotate(cam,90);apply(true)};
$('camera-reset').onclick=()=>select(null);
svg.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();cam=pan(cam,d[0]*cam.w*.08,d[1]*cam.h*.08);apply(true)}else if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/.72:.72)}});
