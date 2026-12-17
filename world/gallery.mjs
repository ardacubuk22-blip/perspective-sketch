// Read the same local work as Learn. Nothing is sent to the network here.
function youth(){
 try{return sessionStorage.getItem('ps.horizon.kids')==='1'||['kid','kids'].includes(JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode)}
 catch{return true}
}
export function openExhibition(state,opener,context={},selected=null){
 if(document.getElementById('district-gallery'))return;
 const kid=youth(),works=streetStudy.drawings(kid);
 if(!kid&&state.exhibit&&state.art?.length)works.push({name:state.exhibit,art:state.art});
 const modal=document.createElement('dialog');
 modal.id='district-gallery';modal.setAttribute('aria-labelledby','district-title');
 modal.innerHTML=`<div class="dg-head"><small>PRIVATE · THIS DEVICE</small><button autofocus>← City</button></div>
 <h2 id="district-title">My exhibition</h2>
 <figure><canvas width="1040" height="780"></canvas><figcaption aria-live="polite"></figcaption></figure>
 <nav aria-label="View drawings"><button>← Previous</button><span></span><button>Next →</button></nav>
 <p class="empty">Your first drawing goes here. Finish a lesson and choose Draw freely to make your own study.</p>
 <a class="dg-local" href="../preview/horizon/?from=city#gallery">My private gallery →</a>
 <a class="dg-community" href="../community/?from=city">Community exhibition →<span>Sign in to see reviewed work by other adult artists.</span></a>`;
 const find=q=>modal.querySelector(q),paper=find('canvas'),ctx=paper.getContext('2d');
 let index=works.findIndex(w=>(w.key||'mission')===selected);
 if(index<0)index=works.length-1;
 modal.addEventListener('click',e=>{
  if(!e.target.closest('a'))return;
  try{sessionStorage.setItem('ps.city.visit',JSON.stringify({...context,kid,study:works[index]?.key||'mission',time:Date.now()}))}catch{}
 });
 try{
  const signature=localStorage.getItem('ps.preview.op.artist');
  if(!kid&&signature?.trim())find('h2').textContent=signature.slice(0,40)+' · Exhibition';
 }catch{}
 if(kid)find('.dg-community').remove();
 const draw=()=>{
  const work=works[index];
  if(work.art){
   ctx.setTransform(1.625,0,0,1.625,0,81.25);ctx.fillStyle='#f7f4eb';ctx.fillRect(0,-50,640,480);
   ctx.lineCap=ctx.lineJoin='round';
   for(const line of work.art){
    ctx.strokeStyle=line.color;ctx.lineWidth=line.width;ctx.beginPath();
    for(const point of line.points)ctx.lineTo(...point);
    ctx.stroke()
   }
  }else streetStudy.drawStudy(paper,work);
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
 modal.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  e.stopPropagation()
 };
 find('button').onclick=()=>modal.close();
 const changed=()=>{if(youth()!==kid)modal.close()};
 const exit=()=>modal.close();
 modal.onclose=()=>{
  removeEventListener('storage',changed);removeEventListener('pagehide',exit);
  modal.remove();opener?.focus({preventScroll:true})
 };
 addEventListener('storage',changed);addEventListener('pagehide',exit);
 document.body.append(modal);modal.showModal()
}
