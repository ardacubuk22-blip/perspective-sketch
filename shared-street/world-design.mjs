// Renders the WORLD-01 visual language board from the same painters the live map uses.
import {WORLD,plotLocation} from './world-districts.mjs';
import {paintWorld,paintVignette,emptyPlot,defs,BASE,DISTRICT_STYLES} from './world-art.mjs';
const $=id=>document.getElementById(id);
const t=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const map=paintWorld(WORLD,plotLocation);
for(const svg of document.querySelectorAll('svg.map')){svg.setAttribute('viewBox',svg.dataset.view);svg.innerHTML=map;}
// plot anatomy
const g=DISTRICT_STYLES['garden-street'];
$('plot-empty').innerHTML=defs()+'<rect width="240" height="190" fill="'+g.ground+'"/>'+emptyPlot({id:'sample-empty',x:20,y:20,w:200,h:150},g,'Plot',false,{'data-plot-id':null});
$('plot-published').innerHTML='<defs><clipPath id="pub-clip"><rect x="20" y="20" width="200" height="150" rx="6"/></clipPath></defs><rect width="240" height="190" fill="'+g.ground+'"/>'
 +'<rect x="26" y="28" width="200" height="150" rx="6" fill="'+BASE.shadow+'" opacity=".1"/>'
 +'<rect x="20" y="20" width="200" height="150" rx="6" fill="#fffdf8" stroke="'+BASE.ink+'" stroke-opacity=".35"/>'
 +'<g clip-path="url(#pub-clip)" stroke="'+g.accent+'" stroke-opacity=".28">'+Array.from({length:14},(_,i)=>'<line x1="'+(20+i*16)+'" y1="20" x2="'+(i*16-40)+'" y2="170"/>').join('')+'</g>'
 +'<rect x="20" y="20" width="200" height="150" rx="6" fill="none" stroke="'+g.accent+'" stroke-width="1.5"/>'
 +'<text x="120" y="92" text-anchor="middle" class="board-note">Artist’s published drawing</text>'
 +'<rect x="128" y="148" width="86" height="16" rx="8" fill="#fffdf8" stroke="'+BASE.pencil+'"/><text x="171" y="160" text-anchor="middle" class="board-credit">artist credit</text>';
// palette
const names={paper:'Paper',ink:'Ink',pencil:'Pencil',meadow:'Meadow',water:'Water',road:'Road',walk:'Sidewalk',lamp:'Lamp light',plot:'Empty plot'};
$('palette').innerHTML=Object.entries(names).map(([k,n])=>'<li><span style-key="'+k+'" data-c="'+BASE[k]+'"></span><b>'+n+'</b><code>'+BASE[k]+'</code></li>').join('');
for(const s of document.querySelectorAll('[data-c]')){const v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 10 10');v.setAttribute('aria-hidden','true');v.innerHTML='<rect x=".5" y=".5" width="9" height="9" rx="2" fill="'+s.dataset.c+'" stroke="#8a7d63" stroke-opacity=".45" stroke-width=".6"/>';s.replaceWith(v);}
// district boards
const state={'garden-street':'Existing · invited pilot','modern-district':'Planned · not open'};
$('boards').innerHTML=Object.entries(DISTRICT_STYLES).map(([id,s])=>'<article class="board" data-board="'+id+'"><svg viewBox="0 0 400 260" role="img" aria-label="'+t(s.name)+' identity vignette with empty plots">'+paintVignette(id)+'</svg><div><p class="eyebrow">'+t(state[id]||'Future · direction only')+'</p><h3>'+t(s.name)+'</h3><p class="mood">'+t(s.mood)+'</p><ul class="chips">'+[['Ground',s.ground],['Path',s.path],['Accent',s.accent]].map(([n,c])=>'<li><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="5" fill="'+c+'"/></svg>'+n+'</li>').join('')+'</ul><p><b>Motif</b> '+t(s.motif)+'</p><p><b>Use</b> '+t(s.rule)+'</p></div></article>').join('');
// performance budget, measured live
const live=document.querySelector('svg.map');const count=live.querySelectorAll('*').length,detail=live.querySelectorAll('.lod-d *,.lod-s *').length;
const rows=[['SVG elements, whole two-district map','≤ 900',count],['Elements hidden at overview (level of detail)','—',detail],['SVG filters (blur, turbulence)','0',document.querySelectorAll('svg.map filter').length],['Raster images / textures','0',document.querySelectorAll('svg.map image').length],['Web fonts','0','0 (system serif/sans)'],['Network requests for the map','0','0 (CSP connect-src none)']];
$('budget').innerHTML=rows.map(r=>'<tr>'+r.map(c=>'<td>'+t(c)+'</td>').join('')+'</tr>').join('');
