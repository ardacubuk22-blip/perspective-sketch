// Scheduled exhibitions reuse the signed-in Artist Network and the existing City passport.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date=v=>new Date(v).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
export async function open({app,profile,shell,node,button,note,run,request,eventId}){
 const rpc=(op,data={})=>request('/rest/v1/rpc/ps_artist_events',{op,data});
 const tabs=[['list','Calendar'],['mine','My events'],['schedule','Schedule exhibition'],...(profile.reviewer?[['queue','Review events']]:[])];
 function frame(tab){
  shell('events');node(app,'h2','Live exhibitions');
  const nav=node(app,'nav');nav.setAttribute('aria-label','Live exhibitions');
  for(const [id,label] of tabs){const b=button(nav,label,()=>show(id));b.setAttribute('aria-pressed',String(tab===id))}
 }
 function card(parent,e){const a=node(parent,'article');node(a,'div',e.state==='approved'?e.phase:e.state,'event-phase');
  node(a,'h3',e.title);node(a,'p','@'+e.handle+' · '+e.work_count+' works');node(a,'p',date(e.starts_at)+' – '+date(e.ends_at));
  if(e.mine){node(a,'p',(e.attendance||0)+' confirmed visitor check-ins');if(!e.available)node(a,'p','A selected work is no longer available.');}
  return a
 }
 async function show(tab){
  frame(tab);
  if(tab==='schedule'){await schedule();return}
  const rows=await rpc(tab);
  if(!rows.length)node(app,'p',tab==='list'?'No upcoming approved exhibitions.':tab==='mine'?'You have not scheduled an exhibition.':'No events awaiting review.','notice');
  const list=node(app,'section','','event-list');
  for(const e of rows){const a=card(list,e);button(a,tab==='queue'?'Review details':'Open event',()=>detail(e.id,tab));}
 }
 async function detail(id,tab='list',visit=false){
  if(!UUID.test(id))throw Error('Invalid event.');
  frame(tab);const e=await rpc(visit?'visit':'detail',{id});const a=card(app,e);
  if(e.state==='approved'&&e.available){
   if(e.phase==='live'&&!visit&&!e.mine)button(a,e.checked_in?'View works again':'Check in and view works',()=>detail(id,tab,true),'primary');
   if(e.phase==='upcoming')node(a,'p','Returns to the calendar at its opening time. Check in only while it is open.');
   if(e.phase==='ended'&&!e.mine)node(a,'p','This exhibition has ended.');
   if(visit&&!e.mine&&e.checked_in)node(a,'p','Your check-in is confirmed.','notice');
   if(e.phase!=='ended')button(a,'Invitation link',async()=>{
    const url=new URL(location.pathname,location.origin);url.searchParams.set('from','surface');url.searchParams.set('event',id);url.hash='events';
    const box=node(a,'input');box.readOnly=true;box.value=url.href;box.setAttribute('aria-label','Invitation link');box.select();
    try{await navigator.clipboard.writeText(url.href);note('Invitation copied. Share it with your guests.')}catch{note('Select and copy the invitation link.')}
   });
  }
  if(e.works?.length){
   const works=node(app,'section','','event-list');for(const w of e.works){const item=node(works,'article');const img=node(item,'img');img.src='data:image/jpeg;base64,'+w.jpeg;img.alt=w.title;node(item,'h3',w.title)}
  }
  if(e.mine&&e.qualified)button(a,'Claim City mission · 50 XP',async()=>{
   const receipt=await rpc('claim',{id});if(!receipt?.qualified||receipt.event_id!==id)throw Error('Your exhibition is not yet eligible.');
   const m=await import('../play/surface/surface-city-expedition-core.mjs?v=3');
   const r=m.record(m.load(localStorage),'hosted',id);
   if(!m.save(localStorage,r.state))throw Error('Could not save your City passport.');
   note(r.changed?'First live exhibition complete · +50 XP in your City passport.':'This City mission is already complete.');
  },'primary');
  if(e.mine&&['pending','approved'].includes(e.state)&&e.phase!=='ended')button(a,'Cancel exhibition',async()=>{if(confirm('Cancel this scheduled exhibition?')){await rpc('cancel',{id});await show('mine');note('Exhibition cancelled.')}},'danger');
  if(!e.mine&&!profile.reviewer&&e.state==='approved')button(a,'Report exhibition',async()=>{if(confirm('Hide this exhibition and send it for review?')){await rpc('report',{id});await show('list');note('Reported for review.')}});
  if(profile.reviewer&&tab==='queue'&&['pending','approved'].includes(e.state)){
   for(const op of ['approve','reject'])button(a,op==='approve'?'Approve exhibition':'Reject exhibition',async()=>{if(confirm(op==='approve'?'Approve this exhibition and its title?':'Reject and hide this exhibition?')){await rpc(op,{id});await show('queue');note('Review saved.')}});
  }
 }
 async function schedule(){
  const works=await rpc('works');if(!works.length){node(app,'p','Share a drawing in + Share and wait for approval before scheduling.','notice');return}
  const f=node(app,'form','','event-schedule');f.innerHTML='<h3>Schedule an opening</h3><label>Exhibition title<input name="title" required maxlength="64"></label><label>Opening time (your local time)<input name="start" type="datetime-local" required></label><label>Duration<select name="minutes"><option value="30">30 minutes</option><option value="60" selected>1 hour</option><option value="120">2 hours</option><option value="240">4 hours</option></select></label><h3>Choose 1–8 approved works in display order</h3><p id="event-order">0 selected</p><div class="event-works"></div><label><input name="consent" type="checkbox" required> I agree to submit this exhibition title and these reviewed works for event review.</label><button class="primary" type="submit">Submit exhibition</button>';
  const selected=[],grid=f.querySelector('.event-works'),count=f.querySelector('#event-order');
  for(const w of works){
   const b=node(grid,'button');b.type='button';b.setAttribute('aria-pressed','false');
   const img=node(b,'img');img.src='data:image/jpeg;base64,'+w.jpeg;img.alt='';const label=node(b,'span',w.title);
   b.onclick=()=>{const i=selected.indexOf(w.id);if(i>=0)selected.splice(i,1);else if(selected.length<8)selected.push(w.id);else {note('Select at most 8 works.',true);return}
    [...grid.children].forEach((el,j)=>{const ix=selected.indexOf(works[j].id);el.setAttribute('aria-pressed',String(ix>=0));el.querySelector('span').textContent=(ix>=0?(ix+1)+'. ':'')+works[j].title});count.textContent=selected.length+' selected';f.elements.consent.checked=false;
   }
  }
  f.onsubmit=ev=>{ev.preventDefault();run(async()=>{
   const title=f.elements.title.value.trim(),start=new Date(f.elements.start.value),delay=start-Date.now();
   if(!title||!selected.length||!f.elements.consent.checked||!Number.isFinite(+start)||delay<120000||delay>90*86400000)throw Error('Choose 1–8 works, an opening 2 minutes to 90 days in the future, and confirm.');
   await rpc('create',{title,starts_at:start.toISOString(),minutes:Number(f.elements.minutes.value),works:[...selected],consent:true});
   await show('mine');note('Exhibition submitted for review. It is not public yet.');
  })};
 }
 if(eventId)await detail(eventId);else await show('list');
}
