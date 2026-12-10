/* V55: full-viewport city, same geometry, navigation and unlock rules. */
(function(g){
'use strict';
let follow=false,evening=false,menu=false,lastFocus='',audioOpen=false,ambientMotion=true;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function camera(size,center,aspect,zoom=1.55){
 const w0=Math.min(size.w,580/zoom),h0=Math.min(size.h,440/zoom);
 const ratio=Math.max(.3,Math.min(4,Number(aspect)||1));
 let w=Math.min(size.w,Math.max(w0,h0*ratio)),h=Math.min(size.h,Math.max(h0,w0/ratio));
 return [clamp(center[0]-w/2,0,size.w-w),clamp(center[1]-h/2,0,size.h-h),w,h];
}
function control(act,label,content,attrs=''){return '<button type="button" class="v55-button" data-act="'+act+'" aria-label="'+label+'" '+attrs+'>'+content+'</button>'}
function renderCity(kid=false){
 const st=pwState(),plots=cdPlots(st),p=plots.find(q=>q[0]===ctSelected),info=p?(CE_ID(p[0])?ceInfo(st,p[0]):cdVenue(p[0])?cdInfo(st,p[0]):PW_PLACES.find(q=>q[0]===p[0])):null,door=p?ctDoor(p):null,arrived=!!door&&door.every((v,i)=>v===ctNode[i]),label=p?ceLabel(st,p[0]):'Choose a building';
 return '<section class="v55-world" data-evening="'+evening+'" data-ambient-motion="'+ambientMotion+'" aria-label="Artist World"><div id="ct-map" class="v55-map" aria-label="Interactive city">'+ctScene(st,kid)+'</div><div class="v55-hud"><div class="v55-hud-left">'+control('tab','Back to Arcade','←','data-tab="games"')+control('v55menu','City menu','☰','aria-expanded="'+menu+'"')+'</div><div class="v55-title"><b>Artist World</b><small>✦ '+esc(String(S.gems||0))+'</small></div><div class="v55-hud-right">'+(g.PS54?g.PS54.mini(S,artAvatarSvg(artAvatarState(),32)):control('artistavatar','Avatar',artAvatarSvg(artAvatarState(),32)))+'</div></div>'+
 '<div class="v55-camera">'+control('ctzoom','Zoom city',ctZoom===1?'＋':'−','aria-pressed="'+(ctZoom!==1)+'"')+control('v55follow','Follow artist','◎','aria-pressed="'+follow+'"')+control('v55light','Change light',evening?'☀':'☾','aria-pressed="'+evening+'"')+control('ctsketch','Graphite view','✎','aria-pressed="'+ctSketch+'"')+'</div>'+
 '<div class="v55-dpad" aria-label="Walk direction">'+[['0','-1','↖','North west'],['1','-1','↗','North east'],['1','1','↙','South west'],['0','1','↘','South east']].map(([axis,delta,icon,name])=>control('ctstep',name,icon,'data-axis="'+axis+'" data-delta="'+delta+'"')).join('')+'</div>'+
 '<div class="v55-destination"><label class="v55-sr" for="ct-select">Destination</label><select id="ct-select"><option value="">Choose a building</option>'+plots.map(q=>'<option value="'+q[0]+'" '+(q[0]===p?.[0]?'selected':'')+'>'+esc(ceLabel(st,q[0]))+'</option>').join('')+'</select><small id="ct-status" role="status">'+(arrived?'Arrived':p?'Walk to destination':'Tap a building')+'</small><div class="v55-actions">'+control('ctwalk','Walk to destination','Walk →',!p||arrived?'disabled':'')+control('ctenter','Enter building',p&&info?.[4]?'Enter':'—',!arrived||!info?.[4]?'disabled':'')+'</div></div>'+
 '<aside class="v55-drawer" '+(menu?'':'hidden')+' aria-label="City activities"><div class="v55-drawer-top"><b>Explore</b>'+control('v55menu','Close menu','×')+'</div><div class="v55-shortcuts">'+control('alopen','Art missions','✦ Missions')+control('dlopen','Meet Dilara','Dilara')+control('tab','Drawing academy','Learn','data-tab="learn"')+control('pwvisit','My gallery','Gallery','data-id="gallery"')+control('v56motion','Ambient motion',ambientMotion?'Motion on':'Motion off','aria-pressed="'+ambientMotion+'"')+'</div>'+cdPanel(st)+cbPanel(st)+'<details id="v55-audio" '+(audioOpen?'open':'')+'><summary>♪ Sound</summary><div id="v55-audio-slot"></div></details><small>Local city · private progress</small></aside></section>';
}
function updateCamera(svg,pos,st=pwState()){
 if(!follow||!svg||!pos)return;
 const rect=svg.getBoundingClientRect(),size=cdSize(st);
 svg.setAttribute('viewBox',camera(size,pos,rect.width/Math.max(1,rect.height)).map(v=>v.toFixed(2)).join(' '));
}
function bind(){
 const map=document.querySelector('#ct-map svg');if(!map)return;
 if(follow)updateCamera(map,ctPos(ctNode));
 const shell=document.querySelector('.v55-world');if(!shell)return;
 shell.querySelectorAll('#ct-map [data-act="ctpick"]').forEach(el=>{el.setAttribute('tabindex','0');el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ctAction('ctpick',el)}})});
 shell.addEventListener('keydown',e=>{if(e.target.closest('button,select,input,summary,[role=button]'))return;const d={ArrowUp:[0,-1],ArrowRight:[1,-1],ArrowDown:[0,1],ArrowLeft:[1,1]}[e.key];if(d){e.preventDefault();ctAction('ctstep',{dataset:{axis:String(d[0]),delta:String(d[1])}})}});
 map.setAttribute('tabindex','0');
 const audio=shell.querySelector('#v55-audio');if(audio)audio.addEventListener('toggle',()=>{if(audio.isConnected)audioOpen=audio.open});if(lastFocus){shell.querySelector('[data-act="'+lastFocus+'"]')?.focus({preventScroll:true});lastFocus=''}
 shell.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){e.preventDefault();action('v55menu')}});
}
function action(a){
 if(view.name!=='world')return false;
 if(a==='ctzoom'&&follow&&!ctMoving){follow=false;ctZoom=1;lastFocus='ctzoom';render(false);return true}
 if(!['v55menu','v55follow','v55light','v56motion'].includes(a))return false;
 if(ctMoving)return true;
 if(a==='v55menu')menu=!menu;
 if(a==='v55follow'){follow=!follow;ctZoom=follow?1.55:1}
 if(a==='v55light')evening=!evening;
 if(a==='v56motion')ambientMotion=!ambientMotion;
 lastFocus=a;render(false);return true;
}
function after(name){if(name!=='world'){menu=false;lastFocus='';audioOpen=false;return}const slot=document.getElementById('v55-audio-slot'),bar=document.getElementById('ws-bar');if(slot&&bar)slot.append(bar)}
function movement(marker,x,y){marker.classList.add('v55-walking');updateCamera(marker.ownerSVGElement,[x,y-12])}
g.PS55={camera,renderCity,bind,action,after,movement,version:55};
})(window);