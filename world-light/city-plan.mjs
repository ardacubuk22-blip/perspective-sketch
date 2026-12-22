import {MATERIALS,validModel} from '../world/perspective-city/architecture.mjs';
import {unlocked,cityObject} from '../world/builder.mjs?v=city-object-1';
const W=216,H=188;
const project=(u,v)=>[650+u-v*.56,140+u*.30+v*.54];
const n=(x)=>Math.round(x*10)/10;
const xy=([x,y])=>n(x)+','+n(y);
const quad=(u,v,w,d,z=0)=>[[u,v],[u+w,v],[u+w,v+d],[u,v+d]].map(p=>{
 const [x,y]=project(...p);return [x,y-z];
});
const face=(pts,fill,attrs='')=>'<polygon points="'+pts.map(xy).join(' ')+'" fill="'+fill+'" '+attrs+'/>';
const surface=(u,v,w,d,c,attrs='')=>face(quad(u,v,w,d),c,attrs);
const line=(u,v,w,d,attrs)=>'<path d="M'+xy(project(u,v))+'L'+xy(project(w,d))+'" '+attrs+'/>';
const starts=[[1,2],[4,1],[6,3]];
const nameText=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function lotCoords(id){
 const d=starts[Math.floor(id/6)],i=id%6;
 return [d[0]*W+27+(i%2)*91,d[1]*H+17+Math.floor(i/2)*56];
}
export function cityLot(id){const [u,v]=lotCoords(id);return project(u+39,v+23);}
export const cityDistrict=d=>project(starts[d][0]*W+103,starts[d][1]*H+92);
const palette=[['#e1aa8d','#a76e5c','#f6cdb0'],['#c9b9a5','#8e9387','#f0ddc2'],['#e1bc79','#a88a53','#f8dfa5'],['#9fb9a0','#678c82','#d4e2ba'],['#b7b6c9','#807e9a','#e5d4da']];
const RNG=(i,j,k)=>((i*1640531513^j*3266489917^k*2246822519)>>>0)%997/997;
// One sun for the whole city (upper left): shadows fall down and to the right, length follows height.
function hull(pts){
 const p=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const half=list=>{const out=[];for(const q of list){while(out.length>1&&turn(out.at(-2),out.at(-1),q)<=0)out.pop();out.push(q)}out.pop();return out};
 return [...half(p),...half([...p].reverse())];
}
const TEXTURES='<pattern id="mx-grass" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M4 8l2-4 2 4M22 25l2-4 2 4M27 6h2M10 28h2" stroke="#4f7558" stroke-width="1.1" fill="none" opacity=".45"/><path d="M15 14h2M30 18h2M3 20h2" stroke="#e8e6b4" stroke-width="1.4" opacity=".55"/></pattern>'+
 '<pattern id="mx-asphalt" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".9" fill="#c9d0c8" opacity=".3"/><circle cx="13" cy="9" r="1.1" fill="#2f403f" opacity=".3"/><circle cx="7" cy="15" r=".8" fill="#2f403f" opacity=".26"/></pattern>'+
 '<pattern id="mx-paving" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .3 -.56 .54 0 0)"><path d="M0 .5H16M.5 0V16" stroke="#8f8566" stroke-width="1" opacity=".3"/></pattern>'+
 '<pattern id="mx-ripple" width="90" height="34" patternUnits="userSpaceOnUse"><path d="M6 10q11 -5 22 0t22 0M48 27q9 -4 18 0t18 0" stroke="#d9efe8" stroke-width="1.3" fill="none" opacity=".42"/></pattern>'+
 '<linearGradient id="mx-wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0c4" stop-opacity=".34"/><stop offset=".45" stop-color="#fff0c4" stop-opacity="0"/><stop offset="1" stop-color="#1d2f45" stop-opacity=".34"/></linearGradient>'+
 '<linearGradient id="mx-shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#27405e" stop-opacity=".08"/><stop offset="1" stop-color="#182a40" stop-opacity=".48"/></linearGradient>'+
 '<radialGradient id="mx-sun" gradientUnits="userSpaceOnUse" cx="150" cy="-80" r="2100"><stop stop-color="#ffc869" stop-opacity=".22"/><stop offset=".5" stop-color="#ffc869" stop-opacity="0"/><stop offset="1" stop-color="#284a78" stop-opacity=".07"/></radialGradient>';
const texture=(u,v,w,d,id)=>surface(u,v,w,d,'url(#mx-'+id+')','pointer-events="none"');
const streetLamp=(u,v)=>{const [x,y]=project(u,v);return '<g transform="translate('+n(x)+' '+n(y)+')" pointer-events="none"><path d="M0 0L14 6" stroke="#2c403d" stroke-width="3" opacity=".2"/><path d="M0 0V-24h6" fill="none" stroke="#34494a" stroke-width="2"/><circle cx="7" cy="-22" r="6" fill="#ffe4a3" opacity=".35"/><circle cx="7" cy="-22" r="2.4" fill="#fff0c0"/></g>'};
function mass(u,v,w,d,h,p){
 const floor=quad(u,v,w,d),roof=quad(u,v,w,d,h);
 const shade=face(hull([...floor,...floor.map(([x,y])=>[x+10+h*.42,y+6+h*.2])]),'#1f3148','opacity=".34"')+
 face(floor.map(([x,y])=>[x+4,y+3]),'#22333a','opacity=".28"');
 let detail='';
 const rows=Math.min(9,Math.max(1,Math.floor((h-7)/14)));
 if(h>25){
  for(let r=0;r<rows;r++){
   const z=8+r*14;
   if(z+7>h-3)break;
   for(let k=0;k<Math.max(1,Math.floor(w/13));k++){
    const x=u+4+k*13,ww=Math.min(7,u+w-x-3);if(ww<3)continue;
    const A=project(x,v+d),C=project(x+ww,v+d);
    detail+=face([[A[0],A[1]-z],[C[0],C[1]-z],[C[0],C[1]-z-7],[A[0],A[1]-z-7]],r===0&&k%3===0?'#e6c98d':'#466c72','stroke="#f3e1bd" stroke-width=".55"');
   }
   for(let k=0;k<Math.max(1,Math.floor(d/13));k++){
    const y=v+4+k*13,dd=Math.min(7,v+d-y-3);if(dd<3)continue;
    const A=project(u+w,y),C=project(u+w,y+dd);
    detail+=face([[A[0],A[1]-z],[C[0],C[1]-z],[C[0],C[1]-z-7],[A[0],A[1]-z-7]],'#5e8181','stroke="#d7d0ad" stroke-width=".5"');
   }
  }
 }
 const terrace=h>45?face(quad(u+4,v+4,w-8,d-8,h+1),p[0],'opacity=".48" stroke="#f1d9b0" stroke-width="1.2"')+
 face(quad(u+w*.26,v+d*.28,w*.40,d*.42,h+2),'#66888a','stroke="#c8d2bc" stroke-width="1"'):'';
 const side=[floor[1],floor[2],roof[2],roof[1]],front=[floor[2],floor[3],roof[3],roof[2]];
 return shade+face(side,p[1],'stroke="#6c655c" stroke-width=".55"')+
 face(front,p[0],'stroke="#6c655c" stroke-width=".55"')+
 face(roof,p[2],'stroke="#fff0c8" stroke-width="1.3"')+terrace+detail+
 face(side,'url(#mx-shade)')+face(front,'url(#mx-wall)');
}
function canopy(u,v,k=1,color='#789168'){
 const [x,y]=project(u,v);
 return `<g transform="translate(${n(x)} ${n(y)}) scale(${k})"><ellipse cx="3" cy="2" rx="11" ry="5" fill="#3b6256" opacity=".25"/><path d="M0 2v-12" stroke="#715d4e" stroke-width="2"/><path d="M-10 -6Q-17 -14 -7 -18Q-5 -28 4 -23Q15 -21 12 -10Q8 -3 -10 -6Z" fill="${color}"/><path d="M-8 -9Q-12 -17 -4 -20" fill="none" stroke="#d3d0a0" opacity=".42"/></g>`;
}
function buildingLot(g,id,interactive=true,model=null){
 const [u,v]=lotCoords(id),[x,y]=cityLot(id),p=g.plots[id],allowed=unlocked(g,Math.floor(id/6));
 const shape=quad(u,v,78,46),hasModel=allowed&&validModel(model);
 return `<g class="city-plot ${p?'occupied':'vacant'}" data-plot="${id}" role="button" tabindex="${allowed&&interactive?'0':'-1'}" aria-disabled="${!allowed}" aria-label="${nameText(p?'Adjust '+p.name:'Build on plot '+(id%6+1))}">
 ${face(shape,p?'#d4bf92':'#afba91','stroke="#6c826c" stroke-width="1.4"')}
 ${p?'<ellipse class="object-contact" cx="'+(x+(p.pose?.x||0))+'" cy="'+(y+(p.pose?.y||0)+2)+'" rx="'+(24*(p.pose?.scale||100)/100)+'" ry="6" fill="#394c3b" opacity=".19" pointer-events="none"/>'+cityObject(p,x,y):allowed?`<circle cx="${x}" cy="${y}" r="15" fill="#f2e6bc" stroke="#617e6c"/><path d="M${x-6} ${y}h12m-6 -6v12" stroke="#375c54" stroke-width="2.5"/>`:''}
 ${hasModel?'<g data-plot-model="'+id+'" pointer-events="none">'+(p?'<g transform="translate('+(x+26)+' '+(y-12)+')"><rect x="-12" y="-11" width="24" height="18" rx="5" fill="#31594d"/><text text-anchor="middle" y="2" font-size="10" fill="#fff">3D</text></g>':mass(u+14,v+9,model.width*5,model.depth*3,model.height*2.3,MATERIALS[model.material]))+'</g>':''}
 ${face(shape,'transparent','class="plot-hit"')}
 </g>`;
}
function streetScape(g,district=null,models={}){
 let html='<defs><linearGradient id="metro-land" gradientUnits="userSpaceOnUse" x1="0" x2="1300" y1="0" y2="1600"><stop stop-color="#d0c9a6"/><stop offset=".5" stop-color="#aab396"/><stop offset="1" stop-color="#7e9c85"/></linearGradient><linearGradient id="metro-water"><stop stop-color="#6b9aa0"/><stop offset=".55" stop-color="#82adb1"/><stop offset="1" stop-color="#629295"/></linearGradient>'+TEXTURES+'</defs><rect x="-10000" y="-10000" width="20000" height="20000" fill="url(#metro-land)"/><rect x="-10000" y="-10000" width="20000" height="20000" fill="url(#mx-grass)"/>';
 // Wider city fabric fades into a green belt rather than leaving a floating tile.
 html+=surface(-1500,-1080,5380,365,'#a0ae8c','opacity=".58"');
 html+=surface(-1250,1190,4740,180,'#879f86','opacity=".48"');
 html+=surface(-960,1370,4240,230,'#829e87','opacity=".40"');
 for(let j=0;j<5;j++)for(let i=-5;i<15;i++){
  const u=i*141+(j%2)*54,v=1210+j*56+RNG(i,j,5)*52;
  if(RNG(i,j,6)>.25)html+=canopy(u,v,.7+RNG(i,j,4)*.8,'#748e6c');
 }
 // A river edge and a single continuous street network; plots are part of blocks, never extruded tiles.
 html+=face(quad(-2400,-695,6100,720),'url(#metro-water)')+texture(-2400,-695,6100,720,'ripple');
 for(let i=-5;i<15;i++)html+=line(i*210,-50,i*210+103,-50,'stroke="#b9ccba" stroke-width="2" opacity=".39"');
 html+=surface(-1200,5,4250,48,'#c8c09d')+texture(-1200,5,4250,48,'paving');
 html+=line(-1200,6,3000,6,'stroke="#ece0b5" stroke-width="3" opacity=".65"');
 for(let i=-2;i<13;i++){
  const u=i*187;
  html+=canopy(u+57,39,.8)+canopy(u+84,38,.7);
  if(i%4===0)html+=surface(u+114,-38,28,52,'#bca883','stroke="#dcceaa" stroke-width="2"');
 }
 html+=surface(1115,-540,35,598,'#75817b','stroke="#c3bf9d" stroke-width="3"');
 html+=line(1133,-534,1133,54,'stroke="#e2d3a7" stroke-width="2" stroke-dasharray="12 10"');
 // Far bank and a small warehouse district provide landmarks at city scale.
 for(let i=0;i<10;i++)html+=mass(580+i*132,-735+(i%3)*28,65+i%2*18,39+i%3*10,22+i%4*12,palette[(i+1)%5]);
 for(let i=-2;i<12;i++){
  const u=i*W;
  html+=surface(u-13,53,26,1128,'#657875')+texture(u-13,53,26,1128,'asphalt');
  html+=line(u,53,u,1181,'stroke="#ddd1a4" stroke-width="1.2" stroke-dasharray="9 8" opacity=".5"');
 }
 for(let j=1;j<7;j++){
  const v=j*H-6;
  html+=surface(-430,v-14,3020,28,'#657875')+texture(-430,v-14,3020,28,'asphalt');
  html+=line(-430,v,2590,v,'stroke="#ddd1a4" stroke-width="1.3" stroke-dasharray="12 10" opacity=".52"');
 }
 // Avenues appear continuous, with crossings and cobbled sidewalks.
 for(let j=0;j<5;j++)for(let i=-1;i<9;i++){
  const u=i*W,v=j*H+8,d=starts.findIndex(([a,b])=>a===i&&b===j);
  html+=surface(u+13,v,W-26,H-28,'#d3cbb0','stroke="#e4dabc" stroke-width="2"');
  html+=texture(u+13,v,W-26,H-28,'paving');
  html+=surface(u+20,v+8,W-40,H-45,d>=0?'#a8b594':(i+j)%4===0?'#9fb38a':'#b1b394')+texture(u+20,v+8,W-40,H-45,'grass');
  for(let r=0;r<4;r++)html+=line(u-9+r*5,v-8,u-9+r*5,v+1,'stroke="#eee3c8" stroke-width="2"');
  if(d>=0){
   // Rebase the construction block to its selected location without changing plot IDs.
   continue;
  }
  if(i===1&&j===1&&district===null){
   // A landmark on an existing non-buildable block, north of the first six plots.
   html+='<g data-gallery-door role="button" tabindex="0" aria-label="Enter City Gallery">'+
    surface(u+18,v+10,180,140,'#c7baa1')+
    mass(u+32,v+18,146,95,76,['#f3d6a6','#ad8067','#ffefbf'])+
    face(quad(u+53,v+35,100,45,77),'#427476','stroke="#fff2c7" stroke-width="5"')+
    canopy(u+26,v+138,1.25)+canopy(u+175,v+136,1.4);
   const [gx,gy]=project(u+105,v+112);
   html+='<g transform="translate('+gx+' '+gy+')"><path d="M-16 -42l32 10v37l-32 -10z" fill="#214f4c" stroke="#f2dbac" stroke-width="4"/><path d="M0 -37V0" stroke="#e8c282" stroke-width="2"/><rect x="-77" y="-91" width="154" height="49" rx="15" fill="#163f3b" stroke="#ffe5ac" stroke-width="3"/><text y="-57" text-anchor="middle" fill="#fff2cc" font-size="30" font-family="Georgia">Gallery</text></g></g>';
   continue
  }
  html+=streetLamp(u+19,v+H-32);
  if((i*2+j*3)%6===0){
   html+=surface(u+27,v+64,157,12,'#d6c7a1')+surface(u+100,v+14,12,124,'#d6c7a1');
   html+=surface(u+65,v+48,85,35,'#799c9a','stroke="#e5dac1" stroke-width="3"')+texture(u+65,v+48,85,35,'ripple');
   for(let k=0;k<7;k++)html+=canopy(u+25+k*24,v+25+(k%2)*90,.83);
  }else{
   for(let k=0;k<4;k++){
    const bx=u+25+k%2*91,by=v+20+Math.floor(k/2)*65;
    const r=RNG(i,j,k);html+=mass(bx,by,37+r*39,34+r*22,20+r*(i>4?103:61),palette[(i+2*j+k+15)%5]);
   }
   html+=canopy(u+111,v+87,.76);
  }
 }
 // Plot blocks sit flush in the landscape. Paint from the far ground towards the viewer.
 for(let d=0;d<3;d++){
  if(district!==null&&d!==district)continue;
  const [i,j]=starts[d],u=i*W,v=j*H;
  html+=surface(u+10,v+6,W-20,H-14,'#bcc49e','stroke="#d9d1aa" stroke-width="4"')+
   surface(u+108,v+8,9,H-16,'#dbd0ad');
  for(let r=0;r<3;r++)html+=surface(u+14,v+65+r*56,187,5,'#d6cbaf');
  html+=canopy(u+19,v+35,.72)+canopy(u+195,v+100,.8)+canopy(u+28,v+174,.86);
  html+=Array.from({length:6},(_,k)=>d*6+k).sort((a,b)=>cityLot(a)[1]-cityLot(b)[1]).map(id=>buildingLot(g,id,true,models[id])).join('');
 }
 html+='<rect x="-10000" y="-10000" width="20000" height="20000" fill="url(#mx-sun)" pointer-events="none"/>';
 if(district===null){
  const labels=[[1110,382,'WATERFRONT'],[865,596,'GARDEN QUARTER'],[1560,690,'DESIGN AVENUE'],[2000,1080,'CREATIVE HEIGHTS']];
  html+='<g class="metro-labels" aria-hidden="true" pointer-events="none">'+labels.map(([x,y,label])=>'<g transform="translate('+x+' '+y+')"><rect x="-117" y="-17" width="234" height="34" rx="13" fill="#294942" opacity=".90"/><text y="6" text-anchor="middle" font-size="18" font-weight="700" letter-spacing="2.5" fill="#fff5d8">'+label+'</text></g>').join('')+'</g>';
 }
 return html;
}
export function cityPlan(g,district=null,models={}){
 const [x,y]=district===null?[0,0]:cityDistrict(district);
 const box=district===null?'0 0 2400 1350':[x-215,y-170,430,330].join(' ');
 return '<svg class="'+(district===null?'map-art city-map metro-map':'expansion-map place-metro')+'" viewBox="'+box+'" role="group" aria-label="Artist City. Explore streets and select a plot.">'+streetScape(g,district,models)+'</svg>';
}
