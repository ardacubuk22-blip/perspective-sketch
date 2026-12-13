import {WORLD,district,districtView,plotLocation,checkProposal} from './world-districts.mjs';
const $=id=>document.getElementById(id),svg=$('city'),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs={},parent=svg,text=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==null)el.textContent=text;parent.append(el);return el};
function render(){
 node('rect',{x:0,y:0,width:1200,height:640,fill:'#d8e4cd'});
 node('path',{d:'M0 80 Q270 15 480 83 T1200 70',fill:'none',stroke:'#a4c5c1','stroke-width':40});
 node('path',{d:'M0 335 H1200',fill:'none',stroke:'#b5ac96','stroke-width':36});
 node('path',{d:'M0 335 H1200',fill:'none',stroke:'#efe7cc','stroke-width':2,'stroke-dasharray':'12 12'});
 for(const d of WORLD.districts){
  const [x,y,w,h]=d.bounds;const g=node('g',{'data-district':d.id});
  node('rect',{x,y,width:w,height:h,rx:18,fill:d.state==='planned'?'#d6d5c7':'#c2d1a9',stroke:'#7e9480','stroke-width':2},g);
  node('rect',{x:x+20,y:y+16,width:w-40,height:40,rx:8,fill:'#385d4e'},g);
  node('text',{x:x+w/2,y:y+42,'text-anchor':'middle','font-size':22,fill:'#fff9e9'},g,d.name);
  for(let i=0;i<6;i++){const p=plotLocation(d.id,i);node('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:8,fill:'#f1edda',stroke:'#8a9a84','stroke-dasharray':d.state==='planned'?'6 4':'none','data-plot-id':p.id},g);node('text',{x:p.x+p.w/2,y:p.y+p.h/2,'text-anchor':'middle','font-size':14,fill:'#40594b'},g,(d.state==='planned'?'Plan ':'Plot ')+(i+1));}
  node('rect',{x:x+22,y:y+176,width:w-44,height:19,rx:6,fill:'#b2ab94'},g);
  for(const side of [0,1])for(let i=0;i<6;i++)node('circle',{cx:x+30+i*75,cy:y+(side?340:67),r:9,fill:d.state==='planned'?'#90a696':'#789b72'},g);
 }
 node('text',{x:600,y:303,'text-anchor':'middle','font-size':13,fill:'#3c544b'},svg,'Central');
 node('text',{x:600,y:319,'text-anchor':'middle','font-size':13,fill:'#3c544b'},svg,'Avenue');
 node('text',{x:600,y:590,'text-anchor':'middle','font-size':20,fill:'#526b60'},svg,'Infrastructure only · architecture belongs to artists');
}
render();
function select(id){
 const d=district(id);svg.setAttribute('viewBox',districtView(id).join(' '));
 for(const [button,key] of [['all',null],['garden','garden-street'],['modern','modern-district']])$(button).setAttribute('aria-pressed',String((d?.id||null)===key));
 $('state').textContent=d?(d.state==='planned'?'PLANNED · NOT OPEN':'EXISTING · INVITED PILOT'):'DISTRICT FRAMEWORK';
 $('district-name').textContent=d?.name||'Artist World';
 $('detail').textContent=d?d.theme+(d.state==='planned'?'. Proposed 12-floor cap. Standards are not enforced by a server yet.':'. The existing street retains its own artworks and invited publishing rules. This map does not show occupancy.'):'Two connected neighborhoods. Garden Street is the existing invited pilot. Modern District is a proposed expansion.';
 $('enter').hidden=d?.state!=='invited-pilot';$('plots').hidden=d?.state!=='planned';$('result').textContent='';
}
$('all').onclick=()=>select(null);$('garden').onclick=()=>select('garden-street');$('modern').onclick=()=>select('modern-district');
$('check').onclick=()=>{const q=checkProposal('modern-district',{floors:Number($('floor').value),width:78,depth:46});$('result').textContent=q.ok?'Declared proposal fits this draft standard. Not a building approval.':'Choose a declared floor count from 1 to 12.'};
select(null);
