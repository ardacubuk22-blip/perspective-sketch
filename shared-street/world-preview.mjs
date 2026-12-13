import {WORLD,district,districtView,plotLocation,checkProposal} from './world-districts.mjs';
import {paintWorld} from './world-art.mjs';
const $=id=>document.getElementById(id),svg=$('city'),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs={},parent=svg,text=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==null)el.textContent=text;parent.append(el);return el};
// Visual layer: Claude WORLD-01 art direction. Registry, IDs and view logic stay ChatGPT's.
function render(){svg.innerHTML=paintWorld(WORLD,plotLocation);}
render();
function select(id){
 const d=district(id);svg.setAttribute('viewBox',districtView(id).join(' '));svg.dataset.zoom=d?'district':'overview';
 for(const [button,key] of [['all',null],['garden','garden-street'],['modern','modern-district']])$(button).setAttribute('aria-pressed',String((d?.id||null)===key));
 $('state').textContent=d?(d.state==='planned'?'PLANNED · NOT OPEN':'EXISTING · INVITED PILOT'):'DISTRICT FRAMEWORK';
 $('district-name').textContent=d?.name||'Artist World';
 $('detail').textContent=d?d.theme+(d.state==='planned'?'. Proposed 12-floor cap. Standards are not enforced by a server yet.':'. The existing street retains its own artworks and invited publishing rules. This map does not show occupancy.'):'Two connected neighborhoods. Garden Street is the existing invited pilot. Modern District is a proposed expansion.';
 $('enter').hidden=d?.state!=='invited-pilot';$('plots').hidden=d?.state!=='planned';$('result').textContent='';
}
$('all').onclick=()=>select(null);$('garden').onclick=()=>select('garden-street');$('modern').onclick=()=>select('modern-district');
$('check').onclick=()=>{const q=checkProposal('modern-district',{floors:Number($('floor').value),width:78,depth:46});$('result').textContent=q.ok?'Declared proposal fits this draft standard. Not a building approval.':'Choose a declared floor count from 1 to 12.'};
select(null);
