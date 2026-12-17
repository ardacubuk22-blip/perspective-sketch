// Read the same local work as Learn. Nothing is sent to the network here.
function youth(){
 try{return sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}
 catch{return true}
}
export function openExhibition(state,opener,context={},selected=null,direct=false){
 if(document.getElementById('district-gallery'))return;
 const kid=youth(),works=streetStudy.drawings(kid);
 if(!kid&&state.exhibit&&state.art?.length)works.push({name:state.exhibit,art:state.art});
 const modal=document.createElement('dialog');
 modal.id='district-gallery';modal.setAttribute('aria-labelledby','district-title');
 modal.innerHTML=`<div class="dg-head"><small>PRIVATE · THIS DEVICE</small><button autofocus>← City</button></div>
 <h2 id="district-title">My exhibition</h2>
 <a class="study-return" hidden style="margin:0 0 10px">← Back to lesson</a>
 <button id="walk-inside">Walk inside →</button><div role="status" class="walk-status"></div>
 <figure><canvas width="1040" height="780"></canvas><figcaption aria-live="polite"></figcaption></figure>
 <nav aria-label="View drawings"><button>← Previous</button><span></span><button>Next →</button></nav>
 <p class="empty">Your first drawing goes here. Finish a lesson and choose Draw freely to make your own study.</p>
 <a class="dg-local" href="../preview/horizon/?from=city#gallery">My private gallery →</a>
 <a class="dg-community" href="../community/?from=city">Community exhibition →<span>Sign in to see reviewed work by other adult artists.</span></a> <section class="walk" hidden>
  <div class="walk-view"></div>
  <a class="walk-return" hidden style="position:absolute;top:max(10px,env(safe-area-inset-top));right:12px;margin:0">← Lesson</a>
  <button class="walk-close">← Gallery</button>
  <div class="walk-tools">
   <div class="walk-picker"><button data-jump="-1" aria-label="Go to previous drawing">‹</button><button class="walk-title" aria-live="polite"></button><button data-jump="1" aria-label="Go to next drawing">›</button></div>
   <div class="walk-pad"><button data-move="left" aria-label="Turn left">↶</button><button data-move="forward" aria-label="Walk forward">↑</button><button data-move="back" aria-label="Walk back">↓</button><button data-move="right" aria-label="Turn right">↷</button></div>
   <div class="walk-hint">Hold arrows to walk · Drag to look · Tap art to zoom</div>
  </div>
 </section>
 <section class="detail" hidden><div class="dg-head"><button class="detail-back"></button><button class="magnify">Zoom in</button></div><div class="detail-view"><canvas width="1560" height="1170"></canvas></div><div class="detail-title"></div></section>
`;
 const find=q=>modal.querySelector(q),paper=find('canvas');
 let index=works.findIndex(w=>(w.key||'mission')===selected);
 const original=works[index];
 const enter=direct&&original?.key&&original.key===selected;
 if(enter){
  const href=selected==='horizon'?'./':selected==='box'?'spaces.html?lesson=box':'chapter.html?free=1#'+encodeURIComponent(selected);
  for(const link of modal.querySelectorAll('.walk-return,.study-return')){
   link.hidden=false;link.href='../preview/horizon/'+href
  }
  find('.study-return').textContent='← Back to '+original.name
 }else if(direct){
  find('.walk-status').textContent='This drawing is unavailable in this profile. Check your lesson on the original device.'
 }
 if(index<0)index=works.length-1;
 modal.addEventListener('click',e=>{
  if(!e.target.closest('.dg-local,.dg-community'))return;
  try{sessionStorage.setItem('ps.city.visit',JSON.stringify({...context,kid,study:works[index]?.key||'mission',time:Date.now()}))}catch{}
 });
 try{
  const signature=localStorage.getItem('ps.preview.op.artist');
  if(!kid&&signature?.trim())find('h2').textContent=signature.slice(0,40)+' · Exhibition';
 }catch{}
 if(kid)find('.dg-community').remove();
 const paintWork=(paper,work)=>{
  const ctx=paper.getContext("2d");
  if(work.art){
   const scale=paper.width/640;ctx.setTransform(scale,0,0,scale,0,50*scale);ctx.fillStyle='#f7f4eb';ctx.fillRect(0,-50,640,480);
   ctx.lineCap=ctx.lineJoin='round';
   for(const line of work.art){
    ctx.strokeStyle=line.color;ctx.lineWidth=line.width;ctx.beginPath();
    for(const point of line.points)ctx.lineTo(...point);
    ctx.stroke()
   }
  }else streetStudy.drawStudy(paper,work);
 };
 const draw=()=>{
  const work=works[index];paintWork(paper,work);
  paper.setAttribute('aria-label',work.name);
  find('figcaption').textContent=work.name;
  find('nav span').textContent=(index+1)+' / '+works.length;
  find('.dg-local').href='../preview/horizon/?from=city#gallery';
  if(work.art){
   find('.dg-local').textContent='My private gallery →';
  }else{
   find('.dg-local').textContent='Open this study in my gallery →';
   find('.dg-local').href='../preview/horizon/?from=city&study='+encodeURIComponent(work.key)+'#gallery'
  }
 };
 find('nav').hidden=works.length<2;
 find('figure').hidden=!works.length;
 find('.empty').hidden=!!works.length;
 if(!works.length){
  find('.dg-local').href='../preview/horizon/?from=city#learn';
  find('.dg-local').textContent='Choose a lesson →'
 }else draw();
 const step=d=>{if(works.length>1){index=(index+d+works.length)%works.length;draw()}};
 find('nav button').onclick=()=>step(-1);
 find('nav button:last-child').onclick=()=>step(1);
 const walk=find('#walk-inside'),stage=find('.walk'),view=find('.walk-view'),detail=find('.detail');
 let room=null,loading=false,zoom=1,order=[];
 if(!works.length)find('.walk-hint').textContent='Hold arrows to walk · Drag to look around';
 const names=()=>{find('.walk-title').textContent=works.length?(index+1)+' / '+works.length+' · '+works[index].name:'Choose a lesson →'};
 function leave(){
  room?.dispose();room=null;stage.hidden=true;detail.hidden=true;
  modal.classList.remove('walking','inspecting');view.replaceChildren();
  walk.focus({preventScroll:true})
 }
 function fallback(){
  leave();walk.textContent='Retry 3D';
  find('.walk-status').textContent=!works.length?'3D is unavailable. You can still start a lesson.':'3D is unavailable. Tap the drawing below to see it up close.'
 }
 function magnify(amount){
  zoom=amount;const img=find('.detail canvas');
  img.style.width=zoom*100+'%';img.style.maxHeight=zoom===1?'100%':'none';
  find('.magnify').textContent=zoom===1?'Zoom in':'Fit drawing';
  const pane=find('.detail-view');pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2;pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2
 }
 function inspect(i){
  if(!works[i])return;
  index=i;draw();names();room?.pause(true);
  const img=find('.detail canvas');paintWork(img,works[index]);img.setAttribute('aria-label',works[index].name);
  find('.detail-title').textContent=works[index].name;
  find('.detail-back').textContent=room?'← Room':'← Gallery';
  modal.classList.add('inspecting');detail.hidden=false;modal.scrollTop=0;
  find('.detail-back').focus();magnify(1)
 }
 function back(){
  detail.hidden=true;modal.classList.remove('inspecting');room?.pause(false);
  (room?find('.walk-close'):paper).focus({preventScroll:true})
 }
 find('.detail-back').onclick=back;find('.magnify').onclick=()=>magnify(zoom===1?2.4:1);
 paper.tabIndex=0;paper.setAttribute('role','button');paper.title='View drawing up close';
 paper.onclick=()=>inspect(index);
 paper.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(index)}};
 find('.walk-close').onclick=leave;
 find('.walk-title').onclick=()=>works.length?inspect(index):find('.dg-local').click();
 for(const b of modal.querySelectorAll('[data-jump]')){
  b.hidden=works.length<2;
  b.onclick=()=>{step(Number(b.dataset.jump));names();room?.focus(order.indexOf(index))}
 }
 for(const b of modal.querySelectorAll('[data-move]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);room?.move(e.pointerId,b.dataset.move)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>room?.move(e.pointerId,null);
  b.onclick=e=>{if(!e.detail){const id=Symbol();room?.move(id,b.dataset.move);setTimeout(()=>room?.move(id,null),190)}}
 }
 walk.onclick=async()=>{
  if(loading)return;loading=true;walk.disabled=true;walk.textContent='Opening…';
  try{
   const {createRoom}=await import('./room.mjs');
   if(!modal.open||youth()!==kid)return;
   order=index<0?[]:[index,...works.map((_,i)=>i).filter(i=>i!==index)];
   const images=order.map(i=>{const img=document.createElement('canvas');img.width=1040;img.height=780;paintWork(img,works[i]);return img});
   const screen=document.createElement('canvas');screen.setAttribute('aria-label','Drag to look around. Tap a drawing to inspect it.');
   view.replaceChildren(screen);stage.hidden=false;modal.classList.add('walking');modal.scrollTop=0;
   names();find('.walk-status').textContent='';
   room=createRoom(screen,images,i=>inspect(order[i]),fallback);
   find('.walk-close').focus();walk.textContent='Walk inside →'
  }catch{if(modal.open)fallback()}
  finally{loading=false;walk.disabled=false}
 };
 const directions={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'left',d:'right'};
 modal.onkeyup=e=>room?.move(e.key,null);
 modal.oncancel=e=>{
  if(!detail.hidden||room){e.preventDefault();if(!detail.hidden)back();else leave()}
 };
 modal.onkeydown=e=>{
  e.stopPropagation();
  if(!detail.hidden)return;
  if(room){
   if(Object.hasOwn(directions,e.key)){e.preventDefault();room.move(e.key,directions[e.key])}
   return
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  e.stopPropagation()
 };
 find('button').onclick=()=>modal.close();
 const changed=()=>{if(youth()!==kid)modal.close()};
 const exit=()=>modal.close();
 modal.onclose=()=>{
  room?.dispose();room=null;
  removeEventListener('storage',changed);removeEventListener('pagehide',exit);
  modal.remove();opener?.focus({preventScroll:true})
 };
 addEventListener('storage',changed);addEventListener('pagehide',exit);
 document.body.append(modal);modal.showModal();
 if(enter)walk.click()
}
