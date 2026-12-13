// A street-level 2.5D teaching view of the actual saved plots, not a generated 3D mesh.
import {cityObject,unlocked,DISTRICTS} from './builder.mjs?v=city-object-1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function streetView(state,district=0,stop=0,frog=false,portrait=false,showGuide=false){
 district=Number.isInteger(district)&&unlocked(state,district)?district:0;stop=clamp(Number.isInteger(stop)?stop:0,0,2);
 const w=portrait?600:960,h=portrait?820:540,cx=w/2,hy=h*(frog?.72:.48);
 const point=(side,t)=>[cx+side*w*(.10+.44*t),hy+(h-hy)*t];
 const xy=p=>p.map(n=>n.toFixed(1)).join(',');
 const road=side=>xy([cx,hy])+' '+xy([cx+side*w*.39,h]);
 let html='<svg class="map-art street-art" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(DISTRICTS[district])+' street perspective, '+(frog?'low viewpoint':'eye level')+'"><defs><linearGradient id="street-sky" x2="0" y2="1"><stop stop-color="#527d91"/><stop offset="1" stop-color="#e5d9b6"/></linearGradient></defs><rect width="'+w+'" height="'+h+'" fill="url(#street-sky)"/><circle cx="'+w*.76+'" cy="'+h*.15+'" r="40" fill="#f3dfab" opacity=".8"/><path d="M0 '+hy+'H'+w+'V'+h+'H0Z" fill="#b4be9b"/><polygon points="'+road(-1)+' '+road(1).split(' ').reverse().join(' ')+'" fill="#657875"/>';
 for(const side of [-1,1]){
  const edge=point(side,1),end=[cx,hy];
  html+='<path d="M'+xy(end)+'L'+xy(edge)+'" stroke="#e8d6aa" stroke-width="14"/>';
 }
 for(let i=0;i<8;i++){const t=(i/8)**1.7,a=hy+(h-hy)*t,b=hy+(h-hy)*Math.min(1,t+.018+.04*t);html+='<path d="M'+cx+' '+a+'V'+b+'" stroke="#eadbb3" stroke-width="'+(1+4*t)+'"/>'}
 for(let offset=2;offset>=0;offset--){
  const row=(stop+offset)%3,t=[.86,.49,.24][offset];
  for(const side of [-1,1]){
   const id=district*6+row*2+(side===1?1:0),p=state.plots[id];
   const [x,y]=point(side,t),scale=(portrait?.95:1.15)*(.30+t*1.45)*(frog?1.2:1);
   const groundX=clamp(x,w*.14,w*.86);
   html+='<g transform="translate('+groundX+' '+y+') scale('+scale+')" data-street-plot="'+id+'"><ellipse rx="58" ry="12" fill="#334e42" opacity=".25"/>';
   if(p){html+=cityObject(p,0,0)+'<rect x="-63" y="12" width="126" height="22" rx="8" fill="#263e41"/><text y="27" text-anchor="middle" font-size="10" fill="#fff5dc">'+esc(p.name.length>19?p.name.slice(0,18)+'…':p.name)+'</text>'}
   else {html+='<path d="M-55 2L0 -17 55 2 0 21Z" fill="#c6cda8" stroke="#80936f" stroke-dasharray="5 4"/><path d="M0 0v-25m-10 10h20" stroke="#718b75" stroke-width="2"/>'}
   html+='</g>';
  }
 }
 if(showGuide){html+='<g data-street-guide="true" pointer-events="none" stroke="#fff4d3" stroke-width="2" stroke-dasharray="8 5" fill="none"><path d="M0 '+hy+'H'+w+' M'+(cx-w*.39)+' '+h+'L'+cx+' '+hy+'L'+(cx+w*.39)+' '+h+'"/><text x="12" y="'+(hy-10)+'" stroke="none" fill="#fff4d3" font-size="16">Horizon</text><text x="'+(cx+12)+'" y="'+(hy-10)+'" stroke="none" fill="#fff4d3" font-size="16">VP</text></g>'}
 return html+'<g pointer-events="none"><path d="M'+(cx-12)+' '+hy+'h24M'+cx+' '+(hy-12)+'v24" stroke="#fff4d3" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="'+cx+'" cy="'+hy+'" r="4" fill="#fff4d3"/></g></svg>';
}
