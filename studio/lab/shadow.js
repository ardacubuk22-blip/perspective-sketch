import {sunDirection,groundShadow,shadowHull} from '../studio-shadow.mjs';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg',scene=$('scene');
const fields=['azimuth','elevation','height','opacity'];let guides=false;
function element(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));scene.append(n);return n;}
function render(){
 const [az,el,h,alpha]=fields.map(k=>Number($(k).value));const sun=sunDirection(az,el);
 for(const [i,k] of fields.entries())$(k+'-out').textContent=[az+'°',el+'°',h+' units',alpha+'%'][i];
 const base=[[-1.3,-1],[1.3,-1],[1.3,1],[-1.3,1]].map(([x,z])=>({x,y:0,z})),top=base.map(p=>({...p,y:h})),hull=shadowHull([...base,...top],sun);
 const shadow=top.map(p=>groundShadow(p,sun));if(!hull||shadow.some(p=>!p))return;
 const project=p=>({x:(p.x-p.z)*.8660254,y:(p.x+p.z)*.5-p.y});
 const all=[...base,...top,...hull].map(project),xmin=Math.min(...all.map(p=>p.x)),xmax=Math.max(...all.map(p=>p.x)),ymin=Math.min(...all.map(p=>p.y)),ymax=Math.max(...all.map(p=>p.y));
 const k=Math.min(65,600/Math.max(1,xmax-xmin),320/Math.max(1,ymax-ymin));
 const S=p=>{const q=project(p);return [360+(q.x-(xmin+xmax)/2)*k,210+(q.y-(ymin+ymax)/2)*k];};
 const poly=(p,fill,stroke='none',extra={})=>element('polygon',{points:p.map(q=>S(q).join(',')).join(' '),fill,stroke,'stroke-linejoin':'round',...extra});
 const line=(a,b,attrs)=>{const [x1,y1]=S(a),[x2,y2]=S(b);element('line',{x1,y1,x2,y2,...attrs});};
 scene.replaceChildren();
 for(let i=-12;i<=12;i++){line({x:i,y:0,z:-12},{x:i,y:0,z:12},{stroke:'#ccd1ca','stroke-width':.7});line({x:-12,y:0,z:i},{x:12,y:0,z:i},{stroke:'#ccd1ca','stroke-width':.7});}
 poly(hull,'#263a4c','none',{opacity:alpha/100});
 if(guides)for(let i=0;i<4;i++){line(top[i],shadow[i],{stroke:'#a35b30','stroke-width':1.5,'stroke-dasharray':'5 4'});line(base[i],shadow[i],{stroke:'#386b77','stroke-width':1.3,'stroke-dasharray':'3 3'});}
 const color=dot=>{const t=.35+.65*Math.max(0,dot);return 'rgb('+[226,203,166].map(v=>Math.round(v*t)).join(',')+')';};
 poly([base[1],base[2],top[2],top[1]],color(sun.x),'#52615d',{'stroke-width':1.3});
 poly([base[2],base[3],top[3],top[2]],color(sun.z),'#52615d',{'stroke-width':1.3});
 poly(top,color(sun.y),'#52615d',{'stroke-width':1.3});
 $('measure').textContent='Shadow extension: '+(h*Math.hypot(sun.x,sun.z)/sun.y).toFixed(2)+' ground units. Lower sun = longer shadow.';
}
for(const k of fields)$(k).addEventListener('input',render);
$('reset').addEventListener('click',()=>{[135,35,4,40].forEach((v,i)=>$(fields[i]).value=v);render();});
$('guides').addEventListener('click',()=>{guides=!guides;$('guides').setAttribute('aria-pressed',String(guides));render();});render();
