(()=>{
'use strict';
const endpoint='https://qrbojitoclgqulokyobf.supabase.co',key='sb_publishable_pjbLqnnn_GpmSglIsFrmZw_jeHyRi6B';
const app=document.querySelector('#app'),status=document.querySelector('#status');
let token='',profile=null,busy=false,epoch=0;
const fromSurface=new URLSearchParams(location.search).get('from')==='surface';
if(fromSurface){const back=document.querySelector('header a');back.href='../play/surface/?city=1&from=home';back.textContent='← Artist City'}
if(new URLSearchParams(location.search).get('from')==='city'){
 const back=document.querySelector('header a');
 back.href='../world/?view=city#gallery';back.textContent='← City Gallery';
 document.querySelector('header a:last-child').href='../learn/horizon/?from=city#gallery'
}
function kid(){
 try{return sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}
 catch{return true}
}
function reset(){epoch++;token='';profile=null;app.replaceChildren();status.textContent=''}
function note(s,error=false){status.textContent=s;status.className=error?'error':''}
async function request(path,data){
 const version=epoch,headers={apikey:key,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(endpoint+path,{headers,method:'POST',body:JSON.stringify(data),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 const value=await res.json().catch(()=>null);
 if(version!==epoch||kid())throw Error('Session closed.');
 if(!res.ok){
  if(path.endsWith('/ps_artist_events')&&(res.status===404||value?.code==='PGRST202'))throw Error('Live events are not activated on this server yet.');
  if(path.endsWith('/ps_artist_events')&&value?.code==='42501')throw Error('This event is unavailable or not permitted.');
  if(res.status===401||value?.code==='42501'){reset();login();throw Error('Sign in again with a confirmed email.')}
  if(value?.code==='23505')throw Error('This artist name is taken. Try another.');
  if(value?.message==='Submission limit')throw Error('Wait 30 seconds between works. Keep up to 3 pending and 30 total.');
  if(res.status===429)throw Error('Too many requests. Please wait and try again.');
  throw Error(path.includes('auth/')?'Check your email, password and confirmation link.':'Could not complete this request. Check the details and try again.');
 }
 return value
}
const rpc=(op,data={})=>request('/rest/v1/rpc/ps_artist_network',{op,data});
async function run(fn){
 if(busy||kid())return;
 busy=true;note('Working…');document.body.classList.add('busy');app.setAttribute('aria-busy','true');
 try{await fn();if(status.textContent==='Working…')note('')}
 catch(e){note(e instanceof TypeError?'Connection unavailable. Try again.':e.message,true);status.scrollIntoView({block:'nearest'})}
 finally{busy=false;document.body.classList.remove('busy');app.removeAttribute('aria-busy')}
}
function node(parent,tag,text,cls){const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el}
function button(parent,text,fn,cls){const b=node(parent,'button',text,cls);b.type='button';b.onclick=()=>run(fn);return b}
function pending(){
 if(kid()||fromSurface||location.hash!=='#share')return null;
 try{
  const study=JSON.parse(sessionStorage.getItem('ps.share.study'));
  return study&&Date.now()-study.at>=0&&Date.now()-study.at<1800000?study.key:null
 }catch{return null}
}
const eventId=()=>{const v=new URLSearchParams(location.search).get('event');return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'')?v:null};
let initialEvent=eventId();
function initialTab(){return wantsShare()?'share':location.hash==='#events'||initialEvent?'events':'feed'}
function wantsShare(){return !!pending()||(fromSurface&&location.hash==='#share')}
function clearChoice(){
 try{sessionStorage.removeItem('ps.share.study')}catch{}
 if(location.hash==='#share')history.replaceState(null,'',location.pathname+location.search)
}
function login(){
 app.innerHTML=`<form><h2>Meet artists through their work</h2><p>Explore reviewed drawings, follow artists and share a study. Only signed-in adult members can see the exhibition.</p>
 <label>Email<input required type="email" name="email" autocomplete="email"></label>
 <label>Password<input required name="password" type="password" autocomplete="current-password" minlength="6" maxlength="128"></label>
 <label><input type="checkbox" required> I am 18 or older.</label>
 <div class="row"><button class="primary">Sign in</button><button value="signup">Create account</button></div>
 <p>New account? Use at least 12 characters. Confirm your email, then return here to sign in.</p><p>Your private drawings stay on this device. Leaving this page signs you out of this view.</p></form>`;
 const form=app.querySelector('form');
 if(wantsShare()){
  form.querySelector('h2').textContent=fromSurface?'Share from your studio':'Preview your study';
  form.querySelector('p').textContent='Sign in to preview your drawing. It stays on this device until you submit it for review.';
 }
 form.onsubmit=e=>{e.preventDefault();const signup=e.submitter?.value==='signup';
 run(async()=>{
  const email=form.elements.email.value.trim(),password=form.elements.password.value;
  if(signup&&password.length<12)throw Error('Use at least 12 characters.');
  token='';
  const auth=await request(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{email,password});
  form.elements.password.value='';
  if(signup){note('Check your inbox for a confirmation link. If already registered, sign in.');return}
  if(!auth?.access_token||!auth.user?.email_confirmed_at||auth.user.is_anonymous)throw Error('Confirm your email first.');
  token=auth.access_token;profile=await rpc('self');
  if(profile.handle)await view(initialTab());else join()
 })};
}
async function logout(){
 try{if(token)await request('/auth/v1/logout?scope=local',{})}finally{clearChoice();reset();login()}
}
function join(){
 app.innerHTML=`<form><h2>Choose an artist name</h2><p>Members see this name beside approved work. Your email stays private.</p>
 <label>Artist name<input name="alias" required pattern="[a-z][a-z0-9_]{2,22}" maxlength="23" placeholder="studio_ink"></label>
 <p>3–23 lowercase letters, digits or underscores. Start with a letter. Avoid contact details.</p>
 <label><input type="checkbox" required> I am 18 or older and agree to share only my own work, without contact details or abusive content.</label>
 <button class="primary">Join the exhibition</button></form>`;
 button(app,'Sign out',logout);
 const f=app.querySelector('form');f.onsubmit=e=>{e.preventDefault();run(async()=>{profile=await rpc('join',{handle:f.elements.alias.value,adult:true});await view(initialTab())})}
}
function shell(tab){
 app.replaceChildren();
 const row=node(app,'div','','row');node(row,'strong','@'+profile.handle);button(row,'Sign out',logout);
 const nav=node(app,'nav');
 for(const [id,label] of [['feed','Exhibition'],['following','Following'],['mine','My work'],['events','Events'],['share','+ Share'],...(profile.reviewer?[['queue','Review']]:[])]){
  const b=button(nav,label,()=>view(id));b.setAttribute('aria-pressed',String(tab===id))
 }
}
async function view(tab='feed',handle='',offset=0){
 if(tab==='share'){share();return}
 if(tab==='events'){const {open}=await import('./artist-events.mjs?v=1');if(kid()||!profile)return;const id=initialEvent;initialEvent=null;await open({app,profile,shell,node,button,note,run,request,eventId:id});return}
 const rows=await rpc(tab,{handle,offset});shell(tab);
 const refresh=()=>view(tab,handle,offset);
 node(app,'h2',({feed:'Community exhibition',following:'Artists I follow',mine:'My submissions',queue:'Pending & reported',artist:'Exhibition by @'+handle})[tab]);
 if(tab==='mine'){node(app,'p','Only approved works are visible to members. Removing a copy leaves your original untouched.');button(app,'View my approved exhibition',()=>view('artist',profile.handle));}
 if(tab==='artist')node(app,'p','Reviewed works visible to signed-in adult members.');
 if(tab==='queue')node(app,'p','Review both the artist name and drawing. Reject unsafe content, personal details or impersonation.');
 if(!rows.length)node(app,'p',tab==='queue'?'No works awaiting review.':tab==='following'?'Follow an artist in the exhibition to see their work here.':tab==='mine'?'Choose + Share to submit your first drawing.':'No approved works here yet.','notice');
 const list=node(app,'section');list.id='list';
 for(const w of rows){
  const card=node(list,'article'),img=node(card,'img');img.alt=w.title;img.src='data:image/jpeg;base64,'+w.jpeg;
  node(card,'h3',w.title);
  const actions=node(card,'div','','row');
  if(tab==='queue'){
   node(card,'p','@'+w.handle+' · '+(w.state==='pending'?'Pending':'Reported'));
   for(const op of ['approve','reject'])button(actions,op==='approve'?(w.state==='pending'?'Approve':'Keep visible'):'Reject',async()=>{
    if(confirm(op==='approve'?'Show this work to all adult members?':'Reject and hide this work?')){await rpc(op,{id:w.id});await refresh()}
   });continue
  }
  button(actions,'@'+w.handle,()=>view('artist',w.handle));
  if(tab==='mine'){
   node(card,'p',w.state);button(actions,'Remove',async()=>{if(confirm('Remove this network copy?')){await rpc('remove',{id:w.id});await refresh()}},'danger')
  }else if(w.handle!==profile.handle){
   button(actions,w.following?'Unfollow':'Follow',async()=>{await rpc(w.following?'unfollow':'follow',{handle:w.handle});await refresh()});
   const menu=node(card,'details');node(menu,'summary','Safety');
   button(menu,'Report work',async()=>{if(confirm('Hide this work and send it for review?')){await rpc('report',{id:w.id});await refresh();note('Reported for review.')}});
   button(menu,'Block artist',async()=>{if(confirm('Hide each other’s work and stop following?')){await rpc('block',{handle:w.handle});await view()}})
  }
 }
 const pages=node(app,'nav');
 if(offset)button(pages,'← Previous',()=>view(tab,handle,Math.max(0,offset-6)));
 if(rows.length===6)button(pages,'More →',()=>view(tab,handle,offset+6));
 if(tab==='mine'||tab==='following'){
  const settings=node(app,'details');node(settings,'summary','Connections & privacy');
  for(const kind of ['connections','blocked']){
   const names=await rpc(kind);
   for(const name of names)button(settings,(kind==='blocked'?'Unblock @':'Unfollow @')+name,async()=>{await rpc(kind==='blocked'?'unblock':'unfollow',{handle:name});await refresh()})
  }
  button(settings,'Leave Artist Network',async()=>{if(confirm('Delete your network profile, submissions and connections? Your sign-in account and original files remain.')){await rpc('leave');await logout()}},'danger')
 }
}
function share(){
 shell('share');
 const form=node(app,'form');
 form.innerHTML=`<h2>Share one drawing</h2><p>Choose a private study or a file. Reviewers see a resized copy, title and artist name. Once approved, all adult members can view and copy it.</p>
 <div id="studies"></div><div id="studio-works" hidden><h3>My city studio</h3><div id="studio-studies"></div></div>
 <label>From a file<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <img alt="Selected drawing" hidden>
 <label>Title<input required name="titleText" maxlength="64"></label>
 <label><input type="checkbox" required disabled> This is my work. I agree to share this copy with members after review.</label>
 <button class="primary">Submit for review</button></form>`;
 const file=form.querySelector('input'),preview=form.querySelector('img'),send=form.querySelector('button'),consent=form.querySelector('[type=checkbox]');
 const title=form.elements.titleText,grid=form.querySelector('#studies'),studioGrid=form.querySelector('#studio-studies');
 const works=window.streetStudy?.drawings(false)||[];
 title.oninput=()=>{consent.checked=false};
 let version=0;
 function clear(){
  version++;preview.hidden=true;preview.removeAttribute('src');send.disabled=true;
  consent.checked=false;consent.disabled=true;title.value='';
  for(const b of [...grid.children,...studioGrid.children])b.setAttribute('aria-pressed','false');
 }
 function show(c){
  for(const q of [.86,.72,.55,.38]){
   const url=c.toDataURL('image/jpeg',q);
   if(url.startsWith('data:image/jpeg;base64,')&&url.length<360000){
    preview.src=url;preview.hidden=false;send.disabled=false;consent.disabled=false;note('');return
   }
  }
  throw Error('Choose a smaller drawing.')
 }
 function select(work,b){
  clear();file.value='';
  const c=document.createElement('canvas');c.width=960;c.height=720;
  streetStudy.drawStudy(c,work);show(c);title.value=work.name;
  b.setAttribute('aria-pressed','true');
  preview.scrollIntoView({block:'nearest'})
 }
 clear();
 const selected=pending();clearChoice();
 for(const work of works){
  const b=button(grid,work.name,()=>select(work,b));
  const thumb=document.createElement('canvas');thumb.width=240;thumb.height=180;
  b.prepend(thumb);streetStudy.drawStudy(thumb,work);
  if(work.key===selected)select(work,b)
 }
 if(selected&&preview.hidden)note('This drawing is no longer available. Choose another study.',true);
 // Read the canonical private studio only after entering Share. No copy or API request until consent.
 import('../play/surface/surface-city-studio.mjs?v=7').then(m=>{
  if(!form.isConnected||kid())return;
  const local=m.readProfile(),section=form.querySelector('#studio-works');
  if(!local?.works.length)return;section.hidden=false;
  for(const work of local.works){
   const b=button(studioGrid,work.title||'Untitled',async()=>{
    clear();file.value='';const v=version;
    try{
     const im=new Image();im.src=work.image;await im.decode();
     if(v!==version||!form.isConnected||kid())return;
     const c=document.createElement('canvas'),scale=Math.min(1,960/Math.max(im.naturalWidth,im.naturalHeight));
     c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
     const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
     show(c);title.value=(work.title||'Untitled').slice(0,64);b.setAttribute('aria-pressed','true');preview.scrollIntoView({block:'nearest'});
    }catch{if(v===version&&form.isConnected)note('This studio work could not be opened. Choose another work.',true)}
   });
   b.setAttribute('aria-pressed','false');const thumb=document.createElement('img');thumb.src=work.image;thumb.alt='';thumb.loading='lazy';b.prepend(thumb);
  }
 }).catch(()=>{});

 file.onchange=async()=>{
  clear();const item=file.files[0],v=version;
  if(!item)return;
  try{
   if(item.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(item.type))throw Error();
   const bitmap=await createImageBitmap(item);const c=document.createElement('canvas');
   const scale=Math.min(1,960/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   if(v===version&&form.isConnected)show(c)
  }catch{if(v===version&&form.isConnected)note('Select a smaller JPEG, PNG or WebP up to 8 MB.',true)}
 };
 form.onsubmit=e=>{e.preventDefault();run(async()=>{
  const name=title.value.trim();if(!name||preview.hidden||send.disabled||!consent.checked)throw Error('Choose a drawing, enter a title and confirm sharing.');
  await rpc('submit',{title:name,jpeg:preview.src.split(',')[1],consent:true});
  clear();file.value='';
  try{await view('mine');note('Submitted. Your work stays out of the exhibition until approved.')}
  catch{note('Submitted for review. Open My work to check its status.')}
 })};
}
function start(){reset();if(kid()){clearChoice();node(app,'p','This area is for adult artists. Return to your lessons.');return}login()}
addEventListener('pagehide',reset);addEventListener('pageshow',e=>{if(e.persisted)start()});
addEventListener('storage',()=>{if(kid())start()});addEventListener('hashchange',()=>{if(kid())start()});start()
})();
