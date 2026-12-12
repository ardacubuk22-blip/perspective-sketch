import {assess,validate as validateCar} from '../car-mission/engine.mjs';
export const KEY='ps-world-chapter-v1';
export const MISSIONS=Object.freeze([
 {id:'road',name:'The First Line',skill:'Learn depth and the horizon',reward:'A road for your city'},
 {id:'house',name:'The Architect',skill:'Build volume with perspective',reward:'Your first house'},
 {id:'car',name:'Design Garage',skill:'Shape a car in perspective',reward:'A concept car'},
 {id:'atelier',name:'Artist Atelier',skill:'Create your own original artwork',reward:'Your personal studio'},
 {id:'gallery',name:'The Art District',skill:'Curate and exhibit your artwork',reward:'Your own gallery'}]);
const line=(a,b)=>Array.from({length:33},(_,i)=>a.map((x,j)=>x+(b[j]-x)*i/32));
export const TARGETS={
 road:[line([100,340],[320,125]),line([540,340],[320,125])],
 house:[line([125,185],[265,185]),line([265,185],[265,320]),line([125,185],[125,320]),line([125,320],[265,320]),line([265,185],[382.5,155]),line([265,320],[382.5,222.5]),line([125,185],[312.5,155]),line([312.5,155],[382.5,155]),line([382.5,155],[382.5,222.5])]
};
export const PALETTE=['#31474c','#a63f36','#456f83','#66836b','#bd9051','#744c7c'];
const finitePoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=640&&p[1]>=0&&p[1]<=380;
const validPoints=p=>Array.isArray(p)&&p.length>=4&&p.length<=256&&p.every(finitePoint);
export const fresh=()=>({version:1,road:[],house:[],car:null,art:[],studioDone:false,exhibit:null});
export function artLength(p){return p.slice(1).reduce((n,b,i)=>n+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);}
function goodArt(a){return a&&PALETTE.includes(a.color)&&[2,5,12].includes(a.width)&&validPoints(a.points)&&artLength(a.points)>=8;}
export function validate(raw){const s=fresh();if(raw?.version!==1)return s;
 for(const id of ['road','house']){if(!Array.isArray(raw[id]))continue;for(const [i,p] of raw[id].slice(0,TARGETS[id].length).entries()){if(!validPoints(p)||!assess(p,TARGETS[id][i],12).pass)break;s[id].push(p.map(q=>[...q]));}}
 if(s.road.length!==TARGETS.road.length)s.house=[];
 if(s.house.length===TARGETS.house.length&&raw.car){const c=validateCar(raw.car);if(c.done&&c.step===4&&c.strokes.length===6)s.car=c;}
 if(s.car&&Array.isArray(raw.art))s.art=raw.art.slice(0,80).filter(goodArt).map(a=>({color:a.color,width:a.width,points:a.points.map(p=>[...p])}));
 s.studioDone=s.art.length>=3&&raw.studioDone===true;
 if(s.studioDone&&typeof raw.exhibit==='string'&&raw.exhibit.trim().length>0&&raw.exhibit.length<=64)s.exhibit=raw.exhibit.trim();return s;}
export function current(s){return s.road.length<TARGETS.road.length?'road':s.house.length<TARGETS.house.length?'house':!s.car?'car':!s.studioDone?'atelier':!s.exhibit?'gallery':null;}
export function completed(s,id){const i=MISSIONS.findIndex(m=>m.id===id),j=MISSIONS.findIndex(m=>m.id===current(s));return i>=0&&(j<0||i<j);}
export function trace(s,id,p){if(current(s)!==id||!TARGETS[id]||!validPoints(p)||!assess(p,TARGETS[id][s[id].length],12).pass)return s;return {...s,[id]:[...s[id],p.map(q=>q.map(x=>Math.round(x*10)/10))]};}
export function importCar(s,raw){if(current(s)!=='car')return s;const c=validateCar(raw);return c.done&&c.step===4&&c.strokes.length===6?{...s,car:c}:s;}
export function addArt(s,a){if(!s.car||s.art.length>=80||!goodArt(a)||s.exhibit)return s;return {...s,art:[...s.art,{color:a.color,width:a.width,points:a.points.map(p=>[...p])}]};}
export function undoArt(s){return current(s)==='atelier'&&s.art.length?{...s,art:s.art.slice(0,-1)}:s;}
export function finishArt(s){return current(s)==='atelier'&&s.art.length>=3?{...s,studioDone:true}:s;}
export function exhibit(s,title){return current(s)==='gallery'&&typeof title==='string'&&title.trim()&&title.trim().length<=64?{...s,exhibit:title.trim()}:s;}
// True when validate(raw) would discard anything that was stored, so the original must be protected first.
export function dropped(raw,s){if(!raw||typeof raw!=='object'||raw.version!==1)return true;const n=k=>Array.isArray(raw[k])?raw[k].length:0;return n('road')>s.road.length||n('house')>s.house.length||n('art')>s.art.length||(!!raw.car&&!s.car)||(raw.studioDone===true&&!s.studioDone)||(typeof raw.exhibit==='string'&&raw.exhibit.trim().length>0&&!s.exhibit);}
export const path=p=>'M'+p.map(q=>q.map(x=>x.toFixed(1)).join(' ')).join('L');

/* Practice is deliberately transient and never writes chapter progress. */
export function beginPractice(s,id){
 return Object.hasOwn(TARGETS,id)&&completed(s,id)?{id,lines:[]}:null;
}
export function practiceTrace(practice,p){
 if(!practice||!Object.hasOwn(TARGETS,practice.id)||!Array.isArray(practice.lines))return practice;
 const target=TARGETS[practice.id][practice.lines.length];
 if(!target||!validPoints(p)||!assess(p,target,12).pass)return practice;
 return {...practice,lines:[...practice.lines,p.map(q=>[...q])]};
}
