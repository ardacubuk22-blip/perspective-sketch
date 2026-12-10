/* V50: guided 3D gallery, shared by local preview and public exhibition. */
(function(g){
'use strict';
const THEMES={classic:{wall:0xeee3cf,floor:0xad8967,frame:0x806044,notes:[60,64,67,72,69,65,62,59]},modern:{wall:0xf0f2ee,floor:0xc2c6bf,frame:0x343b35,notes:[54,61,68,73,66,68,61,73]},atelier:{wall:0xd3ddc4,floor:0xb99a73,frame:0x72553b,notes:[57,60,64,69,67,64,60,55]}};
const styleOf=s=>Object.prototype.hasOwnProperty.call(THEMES,s)?s:'classic';
const validImage=s=>typeof s==='string'&&(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s)||/^blob:/.test(s));
const layout=n=>Array.from({length:Math.max(0,Math.min(8,Math.floor(Number(n)||0)))},(_,i)=>({x:i%2?4.43:-4.43,z:-Math.floor(i/2)*3.35,side:i%2?1:-1}));
function fit(w,h){const a=w/h;return !Number.isFinite(a)||a<=0?[1.7,1.7]:a>=1?[2.12,2.12/a]:[1.87*a,1.87]}
let libPromise;
function lib(){if(g.THREE)return Promise.resolve(g.THREE);if(!libPromise)libPromise=new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/three-r128.min.js';s.onload=()=>g.THREE?ok(g.THREE):no(Error('3D engine missing'));s.onerror=()=>no(Error('3D engine unavailable'));document.head.append(s)}).catch(e=>{libPromise=null;throw e});return libPromise}
function mount(root,cfg={}){
const rows=(Array.isArray(cfg.artworks)?cfg.artworks:[]).filter(a=>a&&validImage(a.image)).slice(0,8),style=styleOf(cfg.style),p=THEMES[style],positions=layout(rows.length),reduced=g.matchMedia('(prefers-reduced-motion: reduce)').matches;
let dead=false,index=0,room=false,renderer=null,scene,camera,T,observer,raf=0,last=0,targetPos,targetQuat,contextLost=false,tour=null,audio=null,bus=null,beat=null,soundOn=false,audioBusy=false,ni=0;const resources=new Set(),events=[],soundNodes=new Set();
const node=(tag,cls,parent,txt)=>{const n=document.createElement(tag);n.className=cls||'';if(txt!=null)n.textContent=String(txt);if(parent)parent.append(n);return n};
const on=(el,event,fn)=>{el.addEventListener(event,fn);events.push(()=>el.removeEventListener(event,fn))};
const button=(label,parent,fn)=>{const b=node('button','ig-btn',parent,label);b.type='button';on(b,'click',fn);return b};
root.replaceChildren();root.classList.add('ig50');const head=node('div','ig-head',root);node('span','ig-kicker',head,'PERSPECTIVE SKETCH / IMMERSIVE GALLERY');button('Exit 3D',head,()=>{dispose();cfg.onClose?.()});
const stage=node('div','ig-stage',root);stage.tabIndex=0;stage.setAttribute('aria-label','Gallery. Use left and right arrows to visit artwork.');const status=node('p','ig-status',stage,'Loading 3D gallery…');status.setAttribute('role','status');
const ctl=node('div','ig-controls',root);const prev=button('← Previous',ctl,()=>{stopTour();select(index-1)}),count=node('span','ig-count',ctl),next=button('Next →',ctl,()=>{stopTour();select(index+1)}),overview=button('Room view',ctl,()=>{stopTour();room=!room;overview.textContent=room?'Artwork view':'Room view';target()});overview.disabled=true;
const tourButton=button('Start tour',ctl,()=>{if(tour!==null){stopTour();return}if(index===rows.length-1)select(0);tourButton.textContent='Pause tour';tour=setInterval(()=>{if(index>=rows.length-1){stopTour();return}select(index+1)},6500)});tourButton.setAttribute('aria-label','Start or pause guided tour');
const detail=node('div','ig-detail',root),thumb=node('img','ig-thumb',detail),info=node('div','ig-info',detail),title=node('h3','',info),meta=node('p','',info),price=node('p','ig-price',info);count.setAttribute('aria-live','polite');
const pins=node('div','ig-pins',root);pins.setAttribute('aria-label','Artwork stops');const pinButtons=rows.map((a,i)=>{const b=button(String(i+1),pins,()=>{stopTour();select(i)});b.setAttribute('aria-label','Artwork '+(i+1)+': '+String(a.title||'Untitled'));return b});
const sound=node('div','ig-sound',root),soundButton=button('Play ambience',sound,()=>toggleAudio()),vol=node('input','',sound);soundButton.setAttribute('aria-pressed','false');vol.type='range';vol.min='0';vol.max='100';vol.value='30';vol.setAttribute('aria-label','Ambience volume');node('span','',sound,'Volume · '+style);
node('p','ig-note',root,'Guided movement · swipe or use arrow keys · original synthesized ambient sound. Prices are informational; checkout is not available.');
function stopTour(){if(tour!==null)clearInterval(tour);tour=null;tourButton.textContent='Start tour'}
function select(i){if(!rows.length)return;index=Math.max(0,Math.min(rows.length-1,i));room=false;overview.textContent='Room view';const a=rows[index];count.textContent=(index+1)+' / '+rows.length;prev.disabled=index===0;next.disabled=index===rows.length-1;thumb.src=a.image;thumb.alt=String(a.title||'Artwork');title.textContent=String(a.title||'Untitled');meta.textContent=[a.medium,a.year].filter(Boolean).join(' · ');price.textContent=Number.isFinite(a.price)&&a.price>0&&['USD','EUR','TRY'].includes(a.currency)?'Asking price · '+a.currency+' '+a.price.toFixed(2):'Price not listed';pinButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===index)));target()}
function target(){if(!T||!camera||!positions[index])return;const a=positions[index],pos=room?new T.Vector3(0,1.62,a.z+2):new T.Vector3(a.side*1.2,1.68,a.z),look=room?new T.Vector3(0,1.6,a.z-3):new T.Vector3(a.x,1.68,a.z);targetPos.copy(pos);const ghost=new T.PerspectiveCamera();ghost.position.copy(pos);ghost.lookAt(look);targetQuat.copy(ghost.quaternion);if(reduced){camera.position.copy(targetPos);camera.quaternion.copy(targetQuat)}}
function note(){if(!soundOn||!audio||audio.state!=='running')return;const t=audio.currentTime,o=audio.createOscillator(),v=audio.createGain(),n=p.notes[ni++%p.notes.length];o.type='sine';o.frequency.value=440*Math.pow(2,(n-69)/12);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.13,t+.15);v.gain.exponentialRampToValueAtTime(.0001,t+2.6);o.connect(v);v.connect(bus);soundNodes.add(o);o.onended=()=>{soundNodes.delete(o);o.disconnect();v.disconnect()};o.start(t);o.stop(t+2.65)}
function stopAudio(){if(beat!==null)clearInterval(beat);beat=null;soundOn=false;for(const o of soundNodes){try{o.stop()}catch(e){}}soundNodes.clear();if(bus&&audio)bus.gain.setTargetAtTime(0,audio.currentTime,.05);soundButton.textContent='Play ambience';soundButton.setAttribute('aria-pressed','false')}
async function toggleAudio(){if(dead||audioBusy)return;if(soundOn){stopAudio();return}audioBusy=true;try{const AC=g.AudioContext||g.webkitAudioContext;if(!AC)throw Error();if(!audio){audio=new AC();bus=audio.createGain();bus.gain.value=0;bus.connect(audio.destination)}await audio.resume();if(dead||document.hidden||audio.state!=='running')return;soundOn=true;bus.gain.setTargetAtTime(Number(vol.value)/100,audio.currentTime,.1);soundButton.textContent='Mute ambience';soundButton.setAttribute('aria-pressed','true');note();beat=setInterval(note,1550)}catch(e){soundButton.textContent='Audio unavailable'}finally{audioBusy=false}}
on(vol,'input',()=>{if(bus&&soundOn)bus.gain.setTargetAtTime(Number(vol.value)/100,audio.currentTime,.08)});
on(document,'visibilitychange',()=>{if(document.hidden){stopAudio();stopTour()}});
on(g,'pagehide',e=>{dispose();if(e.persisted)cfg.onClose?.()});on(stage,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stopTour();select(index+(e.key==='ArrowLeft'?-1:1))}});
let swipe=null;on(stage,'pointerdown',e=>{swipe=[e.clientX,e.clientY];try{stage.setPointerCapture(e.pointerId)}catch(_){}});on(stage,'pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){stopTour();select(index+(dx<0?1:-1))}});on(stage,'pointercancel',()=>{swipe=null});
function dispose(){if(dead)return;dead=true;cancelAnimationFrame(raf);observer?.disconnect();stopTour();stopAudio();if(audio)audio.close().catch(()=>{});events.forEach(f=>f());resources.forEach(v=>{try{v.dispose()}catch(e){}});resources.clear();if(renderer){renderer.dispose();try{renderer.forceContextLoss()}catch(e){}}}
function fallback(msg){status.hidden=false;status.textContent=msg;overview.disabled=true;stage.querySelector('canvas')?.remove()}
if(!rows.length){fallback('No artwork selected. Add artwork to the exhibition first.');prev.disabled=next.disabled=tourButton.disabled=soundButton.disabled=true;return dispose}select(0);
lib().then(t=>{if(dead||!root.isConnected)return;T=t;renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(g.devicePixelRatio||1,1.5));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;scene=new T.Scene();scene.background=new T.Color(p.wall);camera=new T.PerspectiveCamera(66,1,.08,120);targetPos=new T.Vector3();targetQuat=new T.Quaternion();
function material(color){const m=new T.MeshStandardMaterial({color,roughness:.85});resources.add(m);return m}
function box(w,h,d,x,y,z,m,parent=scene){const geo=new T.BoxGeometry(w,h,d);resources.add(geo);const ob=new T.Mesh(geo,m);ob.position.set(x,y,z);parent.add(ob);return ob}
const wall=material(p.wall),floor=material(p.floor),frame=material(p.frame),paper=material(0xfff9ee),ceiling=material(0xf4eee2),line=material(style==='modern'?0xaeb3ad:0x92775d),depth=Math.max(8,Math.ceil(rows.length/2)*3.35+3),mid=2.5-depth/2;
box(9,.12,depth,0,-.06,mid,floor);box(9,.1,depth,0,3.45,mid,ceiling);for(const side of [-1,1]){box(.12,3.4,depth,side*4.55,1.7,mid,wall);box(.08,.12,depth,side*4.46,.06,mid,frame)}box(9,3.4,.12,0,1.7,2.5,wall);box(9,3.4,.12,0,1.7,2.5-depth,wall);
for(let x=-4.2;x<=4.2;x+=style==='modern'?1.5:.48)box(.012,.006,depth,x,.008,mid,line);
for(let z=2;z>2.5-depth;z-=style==='modern'?1.5:2.1)box(9,.006,.012,0,.009,z,line);
scene.add(new T.HemisphereLight(0xfff9ee,0x8a8274,1.15));scene.add(new T.AmbientLight(0xffffff,.35));
const sun=new T.DirectionalLight(0xfff0d5,.65);sun.position.set(0,3.4,2.5);scene.add(sun);
const loader=new T.TextureLoader();
positions.forEach((a,i)=>{const group=new T.Group();group.position.set(a.x,1.68,a.z);group.rotation.y=-a.side*Math.PI/2;scene.add(group);
box(2.36,2.12,.10,0,0,0,frame,group);box(2.23,2,.025,0,0,.064,paper,group);box(.4,.17,.025,1.43,-.79,.06,paper,group);
const geo=new T.PlaneGeometry(1,1);resources.add(geo);const mat=new T.MeshBasicMaterial({color:0xded6c8});resources.add(mat);const art=new T.Mesh(geo,mat);art.position.z=.083;art.scale.set(1.7,1.7,1);group.add(art);
loader.load(rows[i].image,tex=>{if(dead){tex.dispose();return}resources.add(tex);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true;const [w,h]=fit(tex.image.width,tex.image.height);art.scale.set(w,h,1)},undefined,()=>{});
if(i%2===0){const lamp=new T.PointLight(0xfff3dd,0.28,8,2);lamp.position.set(0,3.15,a.z);scene.add(lamp);box(.65,.07,.18,0,3.33,a.z,frame)}
});
const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);status.hidden=true;overview.disabled=false;
function resize(){if(dead)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
if(g.ResizeObserver){observer=new ResizeObserver(resize);observer.observe(stage)}else on(g,'resize',resize);resize();target();camera.position.copy(targetPos);camera.quaternion.copy(targetQuat);
on(canvas,'webglcontextlost',e=>{e.preventDefault();contextLost=true;cancelAnimationFrame(raf);fallback('3D graphics interrupted. Artwork details remain available. Reopen 3D to retry.')});
function tick(t){if(dead||contextLost)return;if(!root.isConnected){dispose();return}const dt=Math.min(.08,(t-last)/1000||.016);last=t;if(!document.hidden){const a=reduced?1:1-Math.exp(-5*dt);camera.position.lerp(targetPos,a);camera.quaternion.slerp(targetQuat,a);renderer.render(scene,camera)}raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);
}).catch(()=>{if(!dead)fallback('3D is unavailable on this device. Browse artwork with the controls below.')});
return dispose
}
g.PerspectiveGallery3D={mount,layout,fit,styleOf,validImage};
})(window);
