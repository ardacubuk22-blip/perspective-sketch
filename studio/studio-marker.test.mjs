import {readFileSync} from 'node:fs';
const js=readFileSync(new URL('./studio.js',import.meta.url),'utf8');
const source=js.slice(js.indexOf('function markerPos('),js.indexOf('function pill('));
let n=0;for(const ang of [0,.4,1.5,2.7])for(const tx of [-2200,-1600,-400,0,400,1600])for(const ty of [-1000,-100,0,500]){
 const T=p=>({x:p.x*Math.cos(ang)-p.y*Math.sin(ang)+tx,y:p.x*Math.sin(ang)+p.y*Math.cos(ang)+ty}),g={horizon:300,vps:[{x:-600,y:300},{x:1800,y:300}]};
 const m=new Function('W','H','PAGE','toScreen',source+'\nreturn markerPos')(400,600,{width:1200,height:1600},T);
 for(let i=0;i<2;i++){const p=m(g,i);if(!(p.x>=24-1e-7&&p.x<=376+1e-7&&p.y>=24-1e-7&&p.y<=576+1e-7))throw Error('marker bounds');if(!p.lineOutside){const a=T(g.vps[0]),b=T(g.vps[1]);if(Math.abs((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))/Math.hypot(b.x-a.x,b.y-a.y)>1e-7)throw Error('horizon');}n++;}
}
console.log(n+' marker checks passed');
