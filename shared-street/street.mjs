import {cityPlan,cityDistrict,cityLot} from '../world/city-plan.mjs';
import {cutoutOK,studioAvailable} from '../world/studio-bridge.mjs?v=city-object-1';
import {bridgeMessage} from './studio-link.mjs';
import {localBuildingImage,pose,objectTransform} from '../world/city-object.mjs';
import {streetClient} from './client.mjs?v=street-studio-1';
import {explore,streetDecor} from './explore.mjs';
import {stage} from './stage-config.mjs';

const $=id=>document.getElementById(id),api=streetClient(stage);
const canPublish=()=>studioAvailable(localStorage);
let houses=new Map(),mine=null,chosen=null,loaded=false,busy=false,read=0,signature=null,reading=false;
const validPlot=n=>Number.isInteger(n)&&n>=0&&n<6;
const status=t=>$('street-status').textContent=t;
const camera=explore($('map'),cityDistrict(0),msg=>$('explore-status').textContent=msg);
let inside=new Map(),zones={},streetRights=null,detailsReady=false,roomId=null;
const presets={flowers:['sage','wildflowers','roses'],paving:['stone','brick','gravel']};
let landscapeDraft=null;
const canLandscape=()=>detailsReady&&loaded&&api.signed()&&canPublish()&&streetRights?.steward===true;
function clearLandscapeDraft(){landscapeDraft=null;$('landscape-preview').replaceChildren();$('landscape-review').hidden=true;$('landscape-consent').checked=false;$('publish-landscape').disabled=true;}
function previewLandscape(k){
 if(busy||!canLandscape()||!Object.hasOwn(presets,k)||!presets[k].includes($(k).value))return;
 const target=$(k).value,rev=streetRights.landscape?.find(item=>item.zone===k)?.rev||null;
 const snapshot={...zones,[k]:target};
 const plots=Object.fromEntries([...houses].map(([i,h])=>[i,{name:h.title,image:h.art,pose:h.pose}]));
 const markup=cityPlan({plots},0).replace(/id="([\w-]+)"/g,'id="landscape-preview-$1"').replace(/url\(#([\w-]+)\)/g,'url(#landscape-preview-$1)');
 $('landscape-preview').innerHTML=markup;
 const svg=$('landscape-preview').firstElementChild;streetDecor(svg,snapshot);
 svg.setAttribute('role','img');svg.setAttribute('aria-label','Private preview of selected street change');
 const [x,y]=cityDistrict(0);svg.setAttribute('viewBox',[x-192,y-132,384,264].join(' '));
 for(const el of svg.querySelectorAll('[tabindex]'))el.removeAttribute('tabindex');
 landscapeDraft={k,target,rev,scope:api.localScope()};
 $('landscape-review').hidden=false;$('landscape-consent').checked=false;$('publish-landscape').disabled=true;
 $('landscape-choice').textContent=(k==='flowers'?'Flower beds: ':'Sidewalk: ')+$(k).selectedOptions[0].textContent;
 $('landscape-status').textContent='Private preview. The shared street has not changed.';
}
function explorerState(){
 const walking=camera.mode==='walk';$('walk-mode').setAttribute('aria-pressed',String(walking));$('walk-controls').hidden=!walking;
}
$('zoom-in').onclick=()=>camera.zoom(1.3);$('zoom-out').onclick=()=>camera.zoom(1/1.3);
$('rotate').onclick=()=>camera.rotate(90);
$('overview').onclick=()=>{camera.reset();explorerState()};
$('studio-view').onclick=()=>{
 const active=document.body.classList.toggle('studio');$('studio-view').setAttribute('aria-pressed',String(active));
 $('studio-view').textContent=active?'Exit Studio view':'Studio view';
};
$('walk-mode').onclick=()=>{if(camera.mode==='walk')camera.reset();else camera.walkMode();explorerState()};
$('walk-prev').onclick=()=>camera.step(-1);$('walk-next').onclick=()=>camera.step(1);
$('walk-to').onclick=()=>{if(validPlot(chosen)){camera.stroll(chosen,cityLot(chosen));explorerState();$('map').scrollIntoView({block:'center'});$('map').focus({preventScroll:true})}};
function stewards(reset=false){
 const editable=canLandscape();
 $('landscape').hidden=!editable;
 if(!editable||reset)clearLandscapeDraft();
 if(editable&&reset)for(const k of Object.keys(presets))$(k).value=zones[k]||presets[k][0];
}
function room(reset=false){
 if(!validPlot(roomId)||!houses.has(roomId)){
  if($('room').open)$('room').close();return;
 }
 const home=houses.get(roomId),view=inside.get(roomId),mineRoom=streetRights?.interior;
 const edit=detailsReady&&loaded&&api.signed()&&canPublish()&&mine?.plot===roomId;
 $('room-name').textContent=view?.title||home.title;$('room-credit').textContent='By '+home.artist+' · @'+home.handle;
 const img=$('room-image');img.hidden=!view;
 if(view){if(img.getAttribute('src')!==view.art)img.src=view.art;img.alt='Interior artwork for '+home.title}
 else img.removeAttribute('src');
 $('room-edit').hidden=!edit;$('withdraw-room').hidden=!(edit&&mineRoom?.plot===roomId);
 $('draw-room').hidden=!edit||!api.localScope();$('draw-room').textContent=localProject(roomId,'interior')?'Continue interior in Studio':'Draw interior in Studio';
 if(reset){$('room-edit').reset();$('room-title').value=view?.title||'';$('room-status').textContent=view?'An artist-published interior illustration.':'This artist has not published an interior yet.'}
}
$('visit-room').onclick=()=>{if(houses.has(chosen)){roomId=chosen;room(true);$('room').showModal()}};
$('close-room').onclick=()=>$('room').close();
$('room').addEventListener('close',()=>{roomId=null;clearRoomDraft();$('room-edit').reset();if(!$('visit-room').hidden)$('visit-room').focus()});
async function rights(){streetRights=null;if(api.signed())try{streetRights=await api.detailsMine()}catch{}stewards(true)}

function paint(){
 const plots=Object.fromEntries([...houses].map(([i,h])=>[i,{name:h.title,image:h.art,pose:h.pose}]));
 $('map').innerHTML=cityPlan({plots},0);
 const map=$('map').firstElementChild;camera.install(map,zones);
 map.setAttribute('aria-label','Garden Street, six shared plots');
 $('plots').replaceChildren(...Array.from({length:6},(_,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.choice=i;b.textContent='Plot '+(i+1)+(houses.has(i)?' · built':'');return b;
 }));
 for(const g of map.querySelectorAll('[data-plot]'))g.setAttribute('tabindex','-1');
 selection(false);
}
function selection(reset=true){
 for(const b of $('plots').children)b.setAttribute('aria-pressed',String(Number(b.dataset.choice)===chosen));
 for(const g of $('map').querySelectorAll('[data-plot]'))g.toggleAttribute('data-selected',chosen===Number(g.dataset.plot));
 const h=houses.get(chosen),edit=mine?.plot===chosen&&!!mine;
 $('plot-kicker').textContent=chosen===null?'THE SHARED STREET':'GARDEN STREET · PLOT '+(chosen+1);
 $('plot-name').textContent=h?.title||(chosen===null?'Explore the neighborhood':'Available plot');
 $('plot-info').textContent=h?('By '+h.artist+' · @'+h.handle):(chosen===null?'Choose a plot to see the building and artist.':'An invited artist can publish a building here.');
 $('art').hidden=!(loaded&&api.signed()&&canPublish()&&validPlot(chosen)&&(edit||!mine&&!h));
 $('building-actions').hidden=!validPlot(chosen);$('visit-room').hidden=!h;
 $('withdraw').hidden=!edit;
 $('open-street-studio').hidden=!api.localScope();$('open-street-studio').textContent=localProject(chosen)?'Continue in Studio':'Draw in Studio';
 if(reset)$('art').reset();
}
function choose(i){if(!validPlot(i)||busy)return;chosen=i;status('');selection()}
$('plots').onclick=e=>{const b=e.target.closest('[data-choice]');if(b)choose(Number(b.dataset.choice))};
$('map').onclick=e=>{const g=e.target.closest('[data-plot]');if(g)choose(Number(g.dataset.plot))};
function account(){
 const s=api.signed();$('login').hidden=s;$('signout').hidden=!s;$('signin').hidden=!canPublish()||!api.enabled;
}
async function refresh(interactive=false,priority=interactive){
 if(reading&&!priority)return;
 reading=true;const request=++read;
 try{
  const [rows,detail]=await Promise.all([api.list(),api.details().catch(()=>null)]);if(request!==read)return;
  if(!Array.isArray(rows))throw Error('Invalid listing');
  if(interactive&&api.signed()){
   try{const [current,privateDetails]=await Promise.all([api.mine(),detail?api.detailsMine().catch(()=>null):null]);if(request!==read)return;mine=current;streetRights=privateDetails;}
   catch{api.clear();mine=null;account();}
  }
  const next=new Map(rows.filter(r=>validPlot(r?.plot)&&typeof r.title==='string'&&r.title.length<=48&&typeof r.artist==='string'&&r.artist.length<=80&&typeof r.handle==='string'&&/^[a-z][a-z0-9_]{2,23}$/.test(r.handle)&&cutoutOK(r.art)).map(r=>[r.plot,{...r,pose:pose(r.pose)}]));
  detailsReady=!!detail;
  inside=new Map((Array.isArray(detail?.interiors)?detail.interiors:[]).filter(row=>validPlot(row?.plot)&&typeof row.title==='string'&&row.title.length<=48&&cutoutOK(row.art)).map(row=>[row.plot,row]));
  zones=Object.fromEntries((Array.isArray(detail?.landscape)?detail.landscape:[]).filter(row=>Object.hasOwn(presets,row?.zone)&&presets[row.zone].includes(row.preset)).map(row=>[row.zone,row.preset]));
  const stamp=JSON.stringify([[...next.values()],zones]);houses=next;loaded=true;
  if(stamp!==signature){signature=stamp;paint()}else selection(false);
  stewards(interactive);if($('room').open)room(false);
  if(interactive)status('You’re seeing the latest published artwork.');
 }catch{if(request===read){loaded=false;status('Couldn’t reach the shared street. Refresh to try again.');selection(false)}}
 finally{if(request===read)reading=false}
}
$('refresh').onclick=()=>refresh(true);
$('login').onsubmit=async e=>{
 e.preventDefault();if(busy||!canPublish()||!$('adult').checked)return;
 busy=true;$('login').querySelector('button').disabled=true;
 try{
  mine=await api.login($('email').value.trim(),$('password').value);await rights();account();selection();$('account-status').textContent='Signed in to the artist pilot.';
 }catch{$('account-status').textContent='Sign-in requires a verified account invited to this pilot.';}
 finally{$('password').value='';$('login').querySelector('button').disabled=false;busy=false}
};
$('signout').onclick=async()=>{if(busy)return;mine=null;streetRights=null;const q=api.logout();account();selection();stewards();$('account-status').textContent='Signed out.';await q};

let studioLaunch=null,review=null,roomDraft=null;
function clearRoomDraft(){roomDraft=null;$('room-draft').hidden=true;$('room-draft-image').removeAttribute('src');$('room-consent').checked=false;}
function canDrawRoom(i){return loaded&&detailsReady&&api.signed()&&canPublish()&&validPlot(i)&&houses.has(i)&&mine?.plot===i&&!!streetRights&&!!api.localScope();}
const validProjectId=id=>typeof id==='string'&&/^p-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
const draftKey=(i,kind='exterior')=>validPlot(i)&&api.localScope()?'ps-shared-studio-draft:'+api.localScope()+':'+i+(kind==='interior'?':interior':''):null;
function localProject(i,kind='exterior'){
 const k=draftKey(i,kind);if(k)try{const id=localStorage.getItem(k);if(validProjectId(id))return id;}catch{}
 return null;
}
function canPlace(i){
 return loaded&&api.signed()&&canPublish()&&validPlot(i)&&(mine?.plot===i||(!mine&&!houses.has(i)));
}
function closeStudio(){
 const kind=studioLaunch?.kind;studioLaunch=null;$('street-frame').removeAttribute('src');
 if($('street-studio').open)$('street-studio').close();
 (kind==='interior'?$('draw-room'):$('open-street-studio')).focus();
}
$('abort-studio').onclick=()=>{
 const s=studioLaunch;if(!s?.ready){closeStudio();return;}
 $('street-frame').contentWindow.postMessage({type:'ps-street-studio-close-v1',nonce:s.nonce,plot:s.plot},location.origin);
};
$('street-studio').addEventListener('cancel',e=>{e.preventDefault();$('abort-studio').click();});
function launchStudio(plot,kind='exterior'){
 if(busy||studioLaunch||!api.localScope()||!(kind==='interior'?canDrawRoom(plot):canPlace(plot)))return;
 const nonce=crypto.randomUUID(),url=new URL('../studio/',location.href),p=localProject(plot,kind);
 url.searchParams.set('cityPlot',plot);url.searchParams.set('streetBridge',nonce);
 if(kind==='interior')url.searchParams.set('streetPurpose','interior');
 if(p)url.searchParams.set('cityProject',p);
 studioLaunch={nonce,plot,kind,scope:api.localScope(),houseRev:mine?.rev,interiorRev:streetRights?.interior?.rev||null};
 $('street-studio-label').textContent=kind==='interior'?'PRIVATE INTERIOR STUDIO · nothing is published':'PRIVATE STUDIO · nothing is published';
 $('street-frame').src=url;$('street-studio').showModal();
}
$('open-street-studio').onclick=()=>launchStudio(chosen);
$('draw-room').onclick=()=>launchStudio(roomId,'interior');
$('discard-room-draft').onclick=()=>{clearRoomDraft();$('room-status').textContent='Private preview cleared. Your Studio drawing is still saved.';};
$('room-file').onchange=()=>{clearRoomDraft();};
window.addEventListener('message',e=>{
 const s=studioLaunch;if(!s||!api.signed()||!canPublish()||api.localScope()!==s.scope)return;
 const d=bridgeMessage(e,location.origin,$('street-frame').contentWindow,s.nonce,s.plot);
 if(!d||!['ready','back','preview'].includes(d.stage))return;
 if(validProjectId(d.project))try{localStorage.setItem(draftKey(s.plot,s.kind),d.project);}catch{}
 if(d.stage==='ready'){s.ready=true;selection(false);if(s.kind==='interior'&&roomId===s.plot)room(false);return;}
 closeStudio();
 if(s.kind==='interior'){
  if(roomId!==s.plot||!canDrawRoom(s.plot))return;
  room(false);
  if(d.stage==='preview'&&validProjectId(d.project)&&cutoutOK(d.image)){
   if(mine.rev!==s.houseRev||(streetRights?.interior?.rev||null)!==s.interiorRev){clearRoomDraft();$('room-status').textContent='The published room changed. Your Studio drawing is saved; reopen it to preview again.';return;}
   roomDraft={plot:s.plot,scope:s.scope,house:s.houseRev,rev:s.interiorRev,art:d.image};
   $('room-file').value='';$('room-draft-image').src=d.image;$('room-draft').hidden=false;$('room-consent').checked=false;$('room-status').textContent='Private interior preview. Only publish if you are ready.';
  }
 }else if(d.stage==='preview'&&validProjectId(d.project)&&cutoutOK(d.image))openReview(s.plot,d.image);
});
function fitReview(id){
 const svg=$('placement-map').firstElementChild,[x,y]=cityLot(id);
 const p=review.pose,m=new DOMMatrix().translate(x+p.x,y+p.y).rotate(p.angle).skewX(p.lean).scale(p.scale/100,p.scale*p.depth/10000);
 const pts=[{x:x-114,y:y-124},{x:x+114,y:y+48}];
 if(m)for(const dx of [-62,62])for(const dy of [-108,0])pts.push(new DOMPoint(dx,dy).matrixTransform(m));
 const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),l=Math.min(...xs),t=Math.min(...ys);
 svg.setAttribute('viewBox',[l-4,t-4,Math.max(...xs)-l+8,Math.max(...ys)-t+8].join(' '));
}
function openReview(id,art){
 if(!canPlace(id)||!cutoutOK(art))return;
 const h=houses.get(id),t=pose(h?.pose);
 review={id,art,pose:t,initialPose:{...t},rev:mine?.plot===id?mine.rev:null};
 $('placement-form').reset();$('title').value=h?.title||'';
 const lots=Object.fromEntries([...houses].map(([i,v])=>[i,{name:v.title,image:v.art,pose:v.pose}]));
 lots[id]={name:'Your draft',image:art,pose:t};
 // Prefix the local SVG definitions so they do not shadow the underlying map.
 const markup=cityPlan({plots:lots},0).replace(/id="([\w-]+)"/g,'id="preview-$1"').replace(/url\(#([\w-]+)\)/g,'url(#preview-$1)');
 $('placement-map').innerHTML=markup;
 const svg=$('placement-map').firstElementChild;fitReview(id);
 svg.setAttribute('aria-label','Private preview of your building on plot '+(id+1));
 for(const el of svg.querySelectorAll('[tabindex]'))el.removeAttribute('tabindex');
 $('advanced-pose').open=false;syncPoseControls();
 $('placement-status').textContent='Only you can see this preview.';
 $('street-review').showModal();
}
const POSE_FIELDS=['scale','angle','x','y','depth','lean'];
function syncPoseControls(){
 if(!review)return;const f=$('placement-form');
 for(const n of POSE_FIELDS){const v=review.pose[n];f.elements[n].value=v;$('pose-'+n).textContent=v+(['scale','depth'].includes(n)?'%':['angle','lean'].includes(n)?'°':'');}
}
function updatePlacement(){
 if(!review)return;const [x,y]=cityLot(review.id);
 $('placement-map').querySelector('[data-plot="'+review.id+'"] [data-city-art]')?.setAttribute('transform',objectTransform(x,y,review.pose));
 syncPoseControls();fitReview(review.id);
}
$('placement-form').oninput=e=>{
 if(busy||!review||!POSE_FIELDS.includes(e.target.name))return;
 review.pose=pose({...review.pose,[e.target.name]:Number(e.target.value)});updatePlacement();
};
$('reset-pose').onclick=()=>{if(!busy&&review){review.pose=pose(review.initialPose);updatePlacement();}};
$('close-review').onclick=()=>{if(!busy)$('street-review').close()};
$('street-review').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
$('street-review').addEventListener('close',()=>{review=null;$('placement-map').replaceChildren();$('consent').checked=false;});
$('art').onsubmit=async e=>{
 e.preventDefault();if(busy||!canPlace(chosen))return;
 const id=chosen,f=$('file').files[0];busy=true;
 try{const image=f?await localBuildingImage(f,$('remove-paper').checked):houses.get(id)?.art;
  if(!cutoutOK(image))throw Error('Choose an image or draw in Studio first.');
  openReview(id,image);
 }catch(err){status(err.message||'Could not prepare the image.');}
 finally{busy=false}
};
$('placement-form').onsubmit=async e=>{
 e.preventDefault();const d=review;
 if(busy||!d||!canPlace(d.id)||!$('consent').checked)return;
 const title=$('title').value.trim();if(!title)return;
 busy=true;$('publish').disabled=true;
 try{
  const saved=await api.publishPlacement(d.id,title,d.art,d.rev,d.pose);
  mine={plot:d.id,rev:saved,title};
  $('street-review').close();
  await rights();await refresh(false,true);selection();status('Artwork published. Other visitors can see it now.');
 }catch(err){$('placement-status').textContent=err.status===409?'This plot changed. Your drawing is still private; close and refresh before trying again.':'Nothing was published. Try again.'}
 finally{busy=false;$('publish').disabled=false}
};
$('withdraw').onclick=async()=>{
 if(busy||!mine||mine.plot!==chosen||!canPublish()||!confirm('Take your artwork down from the shared street? Your original file is not affected.'))return;
 busy=true;$('withdraw').disabled=true;
 try{if(!await api.withdraw(mine.plot,mine.rev))throw Error('The published version changed.');mine=null;await rights();await refresh(false,true);selection();status('Artwork removed from the shared street.');}
 catch(e){status(e.message||'Could not take down artwork.');}
 finally{busy=false;$('withdraw').disabled=false}
};

$('room-edit').onsubmit=async e=>{
 e.preventDefault();
 if(busy||!canPublish()||!api.signed()||!detailsReady||!mine||mine.plot!==roomId||!$('room-consent').checked)return;
 const id=roomId,house=mine.rev,prev=streetRights?.interior?.rev||null,f=$('room-file').files[0],title=$('room-title').value.trim();
 busy=true;$('save-room').disabled=true;
 try{
  const draft=roomDraft;
  if(draft&&(draft.plot!==id||draft.scope!==api.localScope()||draft.house!==house||draft.rev!==prev))throw Error('The published room changed. Reopen your saved Studio drawing and preview again.');
  const art=f?await localBuildingImage(f,false):draft?.art||inside.get(id)?.art;
  if(!title||!cutoutOK(art))throw Error('Choose an interior drawing and give it a title.');
  await api.interior(id,title,art,house,prev);clearRoomDraft();await rights();await refresh(false,true);
  if(roomId===id){room(true);$('room-status').textContent='Interior published for visitors.'}
 }catch(e){if(roomId===id)$('room-status').textContent=e.status===409?'The street changed. Refresh before editing.':e.message}
 finally{busy=false;$('save-room').disabled=false}
};
$('withdraw-room').onclick=async()=>{
 if(busy||!canPublish()||!mine||mine.plot!==roomId||!streetRights?.interior||!confirm('Take down this interior illustration? The outside artwork stays.'))return;
 const id=roomId;busy=true;$('withdraw-room').disabled=true;
 try{if(!await api.removeInterior(id,mine.rev,streetRights.interior.rev))throw Error('The interior changed. Refresh and try again.');
  await rights();await refresh(false,true);if(roomId===id)room(true);
 }catch(e){if(roomId===id)$('room-status').textContent=e.message}
 finally{busy=false;$('withdraw-room').disabled=false}
};
for(const k of Object.keys(presets)){$(k).onchange=()=>{clearLandscapeDraft();$('landscape-status').textContent='Choose Preview to review your change.';};$('preview-'+k).onclick=()=>previewLandscape(k);}
$('cancel-landscape').onclick=()=>{clearLandscapeDraft();$('landscape-status').textContent='Preview discarded. The shared street is unchanged.';};
$('landscape-consent').onchange=()=>{$('publish-landscape').disabled=!landscapeDraft||!$('landscape-consent').checked;};
$('landscape-form').onsubmit=async e=>{
 e.preventDefault();const d=landscapeDraft;
 if(busy||!canLandscape()||!d||!$('landscape-consent').checked||d.scope!==api.localScope()||!presets[d.k].includes(d.target))return;
 if((streetRights.landscape?.find(item=>item.zone===d.k)?.rev||null)!==d.rev){clearLandscapeDraft();$('landscape-status').textContent='The street changed. Preview again.';return;}
 busy=true;$('publish-landscape').disabled=true;
 try{await api.landscape(d.k,d.target,d.rev);await rights();await refresh(false,true);stewards(true);$('landscape-status').textContent='Street change published.';}
 catch(err){if(err.status===409){await rights();await refresh(false,true);stewards(true)}$('landscape-status').textContent=err.status===409?'The street changed. Choose your preset again.':'This change could not be published.';}
 finally{busy=false;$('publish-landscape').disabled=!landscapeDraft||!$('landscape-consent').checked;}
};

paint();account();
// The overview can select a plot, never claim it or trigger an edit.
const requested=new URLSearchParams(location.search).getAll('plot');if(requested.length===1&&/^[0-5]$/.test(requested[0]))choose(Number(requested[0]));
if(api.enabled){
 refresh();
 setInterval(()=>{if(!document.hidden&&!busy){if(!api.signed()) {mine=null;streetRights=null;account();selection(false);stewards()}refresh()}},30000);
}else{status('This is not connected to the pilot database. Your local city is unchanged.');}
