window.streetStudy=(()=>{
const keys=['horizon','road','volume','windows-doors','first-house'],names=['The Horizon','The Road','The First Volume','Windows & Doors','My First House'],rewards=['Land','Pavement','Structure','Windows','Roof'],totals=[7,7,7,9,7];
function read(k){try{let v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:{}}catch{return {}}}
const unitTwo=[["depth-steps", "Equal steps into depth", 4, "Space the poles along your road with one diagonal."],
 ["room", "Your first room", 5, "Build the walls and place a window."],
 ["street", "City street", 0, "Draw a street with receding shopfronts."],
 ["stairs", "Stairs in one-point", 11, "Use equal rises to build garden stairs."],
 ["bedroom", "Cozy bedroom", 0, "Measure a bed against the back wall."],
 ["bookshelf", "Bookshelf with books", 0, "Divide a cabinet into three shelves."],
 ["window-rhythm", "Window rhythm", 13, "Space a row of windows in depth."]];
const unitThree=[["box","Box in two-point",0,"Draw one corner and follow two vanishing points."],
 ["atelier","The Corner Atelier",2,"Turn your box into a corner café."],
 ["kiosk","The Corner Kiosk",14,"Build a kiosk from two sets of receding edges."],
 ["house","A simple house",0,"Find a wall’s centre and raise a roof.",true],
 ["gables","Gable Lane",8,"Study sloping roof edges and their elevated vanishing point."],
 ["cafe","Corner café",0,"Add a projecting awning to your shopfront.",true]];
function premium(){const state=read('ps-proto-v1');return !!state.pro||Date.now()<state.trialEnd}
function corners(kid){return spaces(kid,unitThree)}
function spaces(kid,unit=unitTwo){
 const prefix='ps.preview.'+(kid?'kd':'op')+'.';
 return unit.map(([key,name,level,goal,paid],i)=>{
  const id=prefix+key,done=read(id).completed===true,step=read(id+'.draft').i;
  const href=level?'../../play/level-'+level+'/?from=street':'spaces.html?lesson='+key;
  return {key,done,goal,locked:paid&&!premium(),title:(unit===unitTwo?'2.':'3.')+(i+1)+' · '+name,
   action:Number.isInteger(step)&&step>0?'Resume':done?'Review':'Start',
   href,pdf:level&&level!==2?'../../worksheets/play-level-'+level+'.pdf':null}
 });
}
function onward(kid,all=false){
 const list=spaces(kid),next=list.find(s=>s.action==='Resume')||list.find(s=>!s.done);
 const third=corners(kid),available=third.filter(s=>!s.locked),follow=available.find(s=>s.action==='Resume')||available.find(s=>!s.done);
 const link=s=>s.locked?'<p>'+s.title+' · Pro</p>':'<a class="tool-choice" href="'+s.href+'">'+(s.done?'✓ ':'')+s.action+' · '+s.title+' →<span>'+s.goal+'</span></a>';
 return '<small>CHAPTER 2 · ONE-POINT SPACES · '+list.filter(s=>s.done).length+' / 7</small>'+
 (next?link(next):'<p>✓ Chapter complete</p><small>CHAPTER 3 · TWO-POINT PERSPECTIVE · '+available.filter(s=>s.done).length+' / '+available.length+'</small>'+
 (follow?link(follow):'<p>✓ All available studies complete · See your work in My gallery.</p>')+
 (all?'<details><summary>Chapter 3 · All lessons</summary>'+third.map(link).join('')+'</details>':''))+
 (all?'<details><summary>All seven lessons</summary>'+list.map(link).join('')+'</details>':
 !next?'<a href="../../">All lessons →</a>':'')
}
function report(kid){
 const pre='ps.preview.'+(kid?'kd':'op')+'.';
 const rows=keys.map((k,j)=>{
 const item=read(pre+k),done=item.done===true;
 const progress=j?item.n:read(pre+k+'.draft.v1').phase;
 const strokes=Array.isArray(item.art)?item.art.filter(s=>Array.isArray(s)&&s.length>1&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))):[];
 return {name:names[j],reward:rewards[j],key:k,done,at:done?totals[j]:Number.isInteger(progress)?Math.max(0,Math.min(progress,totals[j]-1)):0,total:totals[j],strokes}
 });
 let last;
 try{last=localStorage.getItem(pre+'last')}catch{}
 const started=rows.findIndex(r=>r.key===last&&!r.done&&r.at>0);
 const next=started<0?rows.findIndex(r=>!r.done):started,count=rows.filter(r=>r.done).length;
 return {rows,next,count,spaces:spaces(kid),corners:corners(kid),art:rows.slice().reverse().find(r=>r.done&&r.strokes.length)}
}
function paint(canvas,data,night=false){
 const g=canvas.getContext('2d'),[land,road,box,windows,roof]=data.rows.map(r=>r.done);
 canvas.width=1440;canvas.height=720;g.scale(2,2);
 let seed=33;function random(){seed=seed*16807%2147483647;return seed/2147483647}
 function shape(color,...p){g.fillStyle=color;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()}
 const sky=g.createLinearGradient(0,0,0,240);sky.addColorStop(0,night?'#15243f':'#7fbac6');sky.addColorStop(1,night?'#ba7d82':'#ffe1ad');rect(0,0,720,360,sky);
 dot(543,71,35,night?'#fff9dd':'#fff3ca');
 if(night)for(let j=0;j<70;j++)dot(random()*720,random()*120,random()*1.2,'#fff6db')
 for(let j=0;j<3;j++)for(let x=0;x<720;x++){
 const y=138+24*j+14*Math.sin(x/64+j)+6*Math.cos(x/25)+3*random();
 rect(x,y,1.2,250-y,night?['#676180','#454969','#34445b'][j]:['#b6bbaa','#7fa4a1','#567e79'][j])
 }
 for(let x=0;x<720;x+=18){
 let y=166+random()*36;
 rect(x,y,17,60,night?'#3f445a':['#d9aa7a','#edcf9c','#bb967b'][x%5%3]);
 shape('#894e43',x-2,y,x+9,y-8,x+19,y);
 for(let a=0;a<2;a++)for(let b=0;b<4;b++)rect(x+3+a*7,y+5+b*10,4,6,night&&random()>.4?'#ffcf7c':'#516363')
 }
 rect(0,218,720,142,night?'#28484b':'#9cae77');
 function tree(x,y,h){rect(x-3,y-h,6,h,'#584639');for(let i=0;i<90;i++){let q=random(),r=h*(.035+.06*random());dot(x+(random()-.5)*h*.24*Math.sin(q*3.14),y-h*(.16+q),r,night?'#1a343b':['#204b43','#355e49','#517451','#759057'][i%4])}}
 for(let x of [16,53,98,127,588,625,667,710])tree(x,245,80+random()*96);
 if(data.spaces?.[2].done){
 for(const x of [10,570,646]){
  rect(x,172,59,63,night?'#516071':'#deae77');
  rect(x+4,199,50,34,night?'#edbd73':'#416863');
  for(let i=0;i<8;i++)rect(x+i*7.5,191,7.5,12,i%2?'#fbe3bc':'#b24d37');
  if(data.spaces?.[6].done)for(let i=0;i<4;i++)rect(x+5+13*i,176,9,12,night?'#ffdc83':'#365959')
 }
 }
 if(land)shape('#d9bf8c',96,283,337,207,602,250,358,329);
 if(road){
 shape('#d7bea2',0,235,720,334,720,360,0,360);
 shape(night?'#343844':'#6a787a',0,251,720,350,720,360,0,360);
 for(let x=0;x<630;x+=95)shape('#f7dfad',x,295+x*.137,x+52,302+x*.137,x+51,306+x*.137,x,299+x*.137);
 }
 if(box){g.save();g.translate(0,17);g.scale(1,.94);
 shape('#483a3940',159,263,421,214,643,235,403,301);
 shape(night?'#ae775e':'#f4cc8e',162,109,409,144,409,298,162,263);
 shape(night?'#724d50':'#c48460',409,144,542,98,542,252,409,298);
 shape('#e1b178',162,109,295,63,542,98,409,144);
 g.save();g.transform(1,.142,0,1,162,109);
 if(windows){
 rect(20,56,50,98,'#264846');rect(26,62,38,34,night?'#ffd887':'#81adab');dot(61,110,3,'#efb35b');
 for(let x of [95,172]){rect(x,42,47,69,'#764a39');rect(x+4,46,39,61,night?'#ffd27d':'#5e999e');if(data.spaces?.[1].done){rect(x+5,90,36,4,'#623f32');rect(x+8,94,3,13,'#623f32');rect(x+36,94,3,13,'#623f32');rect(x+10,84,9,6,'#ad533c');dot(x+14,81,5,'#375e45')}
 if(x===95&&data.spaces?.[4].done){rect(x+4,46,7,60,'#ab563c');rect(x+36,46,7,60,'#ab563c')}
 if(x===172&&data.spaces?.[5].done){rect(x+5,69,37,4,'#663d2e');for(let j=0;j<6;j++)rect(x+7+5*j,52+j,4,17-j,j%2?'#ebbd5a':'#883b2a')}
 rect(x+22,46,3,62,'#efcd99');rect(x+4,74,40,3,'#f4daad');rect(x-5,110,57,5,'#fff0cb')}
 }
 g.restore();
 g.save();g.transform(1,-.346,0,1,409,144);
 if(data.art){
 rect(9,28,114,90,'#704839');rect(12,31,108,84,'#fff7dc');g.translate(14,34);g.scale(.2,.2);g.beginPath();g.rect(0,0,520,390);g.clip();g.lineWidth=5;g.strokeStyle='#174e4c';g.lineCap='round';
 for(const stroke of data.art.strokes){g.beginPath();for(let p of stroke)g.lineTo(...p);g.stroke()}
 }else if(windows)for(let x of [21,76]){rect(x,48,34,60,'#69453b');rect(x+4,52,26,52,night?'#ffd983':'#4e7579')}
 g.restore();
 if(roof){
 shape('#ffda9d',162,109,285,46,409,144);
 shape(night?'#864143':'#bc5232',285,46,418,0,557,99,409,150);
 shape('#874031',151,111,286,40,418,0,418,5,286,49,154,120);
 shape('#8c3f2e',286,40,411,138,553,90,555,100,409,153,286,49);
 for(let j=1;j<8;j++){let x=285+j*15.5,y=46+j*12;shape('#e68555',x,y,x+133,y-46,x+134,y-44,x,y+2)}
 dot(285,94,18,'#f8ebc7');dot(285,94,13,night?'#ffcd75':'#23635e');
 }
 }
 if(box&&data.spaces?.[3].done){
 for(let j=0;j<3;j++){const x=182-j*6,y=263+j*5;shape('#e6cdad',x,y,x+51,y+7,x+47,y+10,x-4,y+3);shape('#9e7454',x-4,y+3,x+47,y+10,x+47,y+14,x-4,y+7)}
 }
 if(box)g.restore();
 // The same corner develops from solid to storefront to finished kiosk.
 if(data.corners?.some(c=>c.done)){
  const shop=data.corners[1].done,roof=data.corners[2].done;
  shape('#322d3044',552,264,621,256,700,273,622,292);
  shape(night?'#8c6456':'#e3a26c',554,199,620,210,620,286,554,264);
  shape(night?'#624946':'#ab6447',620,210,679,196,679,262,620,286);
  shape('#fae4b5',554,199,611,187,679,196,620,210);
  if(shop||roof){
   const glass=night?'#ffd588':'#27565a';
   shape(glass,562,213,612,223,612,263,562,248);
   shape(glass,628,223,672,211,672,247,628,263);
   rect(586,217,3,40,'#f4d9b5');rect(649,216,3,41,'#f4d9b5');
  }
  if(roof){
   shape('#20534c',548,194,611,179,684,191,620,207);
   if(data.corners[4]?.done){
    shape('#edbd78',548,194,580,155,620,207);
    shape('#ae5038',580,155,639,145,684,191,620,207);
    dot(581,181,7,night?'#ffda86':'#245550')
   }
   for(let i=0;i<8;i++){
    const x=548+9*i,y=194+13*i/8,c=i%2?'#f8e3af':'#c44f35';
    shape(c,x,y,x+9,y+1.625,x+9,y+16,x,y+14);
    shape(c,620+i*8,207-i*2,628+i*8,205-i*2,628+i*8,219-i*2,620+i*8,221-i*2)
   }
  }
 }

 if(road)for(let x of (data.spaces?.[0].done?[18,45,84,143,596,695]:[84,596])){let y=241+.137*x;g.save();g.translate(x,y);const scale=data.spaces?.[0].done?(y-207)/100:1;g.scale(scale,scale);g.translate(-x,-y);rect(x,y-93,4,93,'#283d3b');rect(x-7,y-109,18,23,'#333d34');rect(x-4,y-106,12,17,'#ffde8d');shape('#34413e',x-11,y-109,x+2,y-120,x+15,y-109);if(night)dot(x+2,y-98,26,'#ffbb472b');g.restore()}
 for(let j=0;j<4800;j++)rect(random()*720,random()*360,random()*2,1,'#422a1c0c')
}
function mount(host,kid,base='',lesson=-1){
 const d=report(kid),next=d.next;
 host.innerHTML='<section class="street-report"><canvas aria-label="Your street grows from the lessons you complete" style="width:100%;aspect-ratio:2;display:block;cursor:auto"></canvas><p><strong>'+d.count+' / 5 complete</strong> · '+(next<0?'One-point Foundations':'Next · '+names[next])+'</p><button type="button" class="light">Night view</button> <button type="button" class="photo">Save street ↓</button><details><summary>Progress report</summary>'+d.rows.map(r=>'<p>'+ (r.done?'✓ ':'')+r.name+' · '+r.at+'/'+r.total+' · '+r.strokes.length+' free strokes</p>').join('')+'<button class="download">Download report ↓</button></details></section>';
 const canvas=host.querySelector('canvas');let night=false,preview=false;
 const future={...d,rows:d.rows.map(r=>({...r,done:true}))};
 let before=false;
 const prior={...d,rows:d.rows.map((r,j)=>j===lesson?{...r,done:false}:r)};
 prior.art=prior.rows.slice().reverse().find(r=>r.done&&r.strokes.length);
 let compare;
 const redraw=()=>{
  paint(canvas,preview?future:before?prior:d,night);
  if(compare){
   compare.hidden=preview;
   compare.textContent=before?'Show '+rewards[lesson].toLowerCase()+' →':'Before this lesson';
   compare.setAttribute('aria-pressed',String(before))
  }
 };
 if(d.rows[lesson]?.done){
  const heading=document.createElement('h3');
  heading.textContent='My street · '+rewards[lesson];
  heading.style.cssText='font:25px Georgia;margin:2px 0 12px';
  canvas.before(heading);
  compare=document.createElement('button');
  compare.type='button';
  compare.onclick=()=>{before=!before;redraw()};
  host.querySelector('.light').before(compare,document.createTextNode(' '));
  if(lesson>=3&&!d.rows[2].done){
    compare.remove();compare=null;
    heading.textContent+=' · Finish The First Volume to see it on your house.'
  }
 }
 // the way from a finished lesson to the same street inside the city (adults; the city has public places)
 if(!base&&!kid&&d.rows[lesson]?.done){
  const city=document.createElement('a');city.className='to-city';
  city.href='../../play/surface/?city=1&street='+keys[lesson];city.textContent='See it in the City →';
  host.querySelector('.street-report').insertBefore(city,host.querySelector('.light'))
 }
 redraw();
 if(next>=0){
 const show=document.createElement('button');show.textContent='Preview finished house';
 show.onclick=()=>{before=false;preview=!preview;show.textContent=preview?'Preview · Back to my progress':'Preview finished house';redraw()};
 host.querySelector('.photo').after(show)
 }
 const save=(url,name)=>{const a=document.createElement('a');a.href=url;a.download=name;a.click()};
 host.querySelector('.light').onclick=e=>{night=!night;redraw();e.currentTarget.textContent=night?'Day view':'Night view'};
 host.querySelector('.photo').onclick=()=>save(canvas.toDataURL(),preview?'Street-preview.png':before?'Before-lesson.png':'My-street.png');
 host.querySelector('.download').onclick=()=>save('data:text/plain;charset=utf-8,'+encodeURIComponent(['Perspective Sketch / Chapter 1',new Date().toLocaleDateString(),d.count+' of 5 lessons completed',...d.rows.map(r=>r.name+'   '+r.at+'/'+r.total+'   '+(r.done?'Complete':'In progress')+'   Free strokes: '+r.strokes.length),next<0?'One-point Foundations':'Continue with '+names[next],'Chapter 2 · One-point spaces',...[...d.spaces,...d.corners].map(s=>s.title+' · '+(s.done?'Complete':s.action==='Resume'?'In progress':'Not started'))].join('\n')),'Street-progress.txt');
 if(next<0&&lesson<0){
  host.insertAdjacentHTML('beforeend',onward(kid));
  if(base)for(const a of host.querySelectorAll('a[href]'))a.href=new URL(a.getAttribute('href'),new URL(base,location.href)).href
 }
 if(next>=0&&lesson<0){const a=document.createElement('a');a.href=base+(next?'chapter.html#'+keys[next]:'./');a.textContent='Continue · '+names[next]+' →';host.append(a)}
 const extras=host.querySelector('.street-report details');
 extras.querySelector('summary').textContent='Street views & progress';
 const photo=host.querySelector('.photo');
 const previewButton=photo.nextElementSibling;
 extras.append(host.querySelector('.light'),photo);
 if(previewButton&&previewButton!==extras)extras.append(previewButton);
 return d
}
// The wall reads the same freehand marks that appear on the learner's street.
function drawings(kid,d=report(kid)){
 const works=d.rows.filter(r=>r.done&&r.strokes.some(s=>s.some(p=>Math.hypot(p[0]-s[0][0],p[1]-s[0][1])>1)));
 const box=read('ps.preview.'+(kid?'kd':'op')+'.box');
 if(box.completed&&Array.isArray(box.ink)&&box.ink.length&&box.ink.every(s=>Array.isArray(s)&&s.length>1&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))){
  works.push({key:'box',name:'Two-point box · guided drawing',strokes:box.ink})
 }
 return works
}
function drawStudy(paper,r){
   const g=paper.getContext('2d');
   g.setTransform(paper.width/520,0,0,paper.height/390,0,0);g.fillStyle='#fbf5e7';g.fillRect(0,0,520,390);
   g.strokeStyle='#314d48';g.lineWidth=1.8;g.lineCap='round';g.lineJoin='round';
   for(const stroke of r.strokes){g.beginPath();for(const p of stroke)g.lineTo(...p);g.stroke()}
}
function collection(host,kid,source){
 const d=report(kid),works=drawings(kid,d);
 const preferred=works.findIndex(r=>r.key===source);
 let current=preferred<0?works.length-1:preferred;
 const aliasKey='ps.preview.op.artist';
 let alias='',adult=false;
 if(!kid)try{
   adult=JSON.parse(localStorage.getItem('ps-proto-v1'))?.mode==='adult';
   alias=(localStorage.getItem(aliasKey)||'').slice(0,40)
 }catch{}
 const node=(tag,text,parent=host)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);return el
 };
 node('small','PRIVATE · ON THIS DEVICE');
 const signature=node('h3',alias||'My first street');
 node('p',d.count+' of 5 lessons complete · '+works.length+(works.some(r=>r.key==='box')?(works.length===1?' drawing':' drawings'):works.length===1?' free sketch':' free sketches'));
 const lesson=d.rows[d.next];
 const ready=d.rows.slice(1).find(r=>r.done);
 const nextStep=()=>{
  if(!lesson)return;
  const action=lesson.at?'Resume':d.count?'Next':'Start';
  const link=node('a',action+' · 1.'+(d.next+1)+' '+lesson.name+' →');
  link.className='gallery-next';
  link.href=d.next?'chapter.html#'+lesson.key:'./';
  const goals=['Find eye level and earn a plot.','Draw your road and pavement.','Build the frame of your house.','Add a door and a window.','Finish your roof and see your house.'];
  node('span',goals[d.next],link);
 };
 if(!works.length){
  node('p',ready?'Draw a version of your own. Your sketch will appear here.':'Your first gallery piece begins with a free sketch at the end of The Road.');
  nextStep();
  if(ready){
   const a=node('a','Draw freely · '+ready.name+' →');
   a.href='chapter.html?free=1#'+ready.key
  }
  if(!kid)node('p','Show your sketches privately or compare a friend’s drawing on this device.');
 }else{
  const wall=node('section');wall.className='art-frame';
  const paper=node('canvas','',wall);paper.width=1040;paper.height=780;
  const label=node('p','',wall);label.setAttribute('aria-live','polite');
  const controls=node('section','',wall);controls.className='art-controls';
  const prev=node('button','← Previous',controls),next=node('button','Next →',controls);
  if(works.length===1)controls.hidden=true;
  nextStep();
  const sharing=node('div');
  if(!kid){
   const share=node('button','Preview in Artist Network →',sharing);
   share.id='share-study';
   share.onclick=()=>{
    try{
     const choice={key:works[current].key,at:Date.now()};
     sessionStorage.setItem('ps.share.study',JSON.stringify(choice));
     location.assign(new URLSearchParams(location.search).get('from')==='city'?'../../community/?from=city#share':'../../community/#share')
    }catch{share.textContent='Save a copy and choose it in Artist Network.'}
   };
   const copy=node('button','Save a copy ↓',sharing);
   copy.onclick=()=>{const a=document.createElement('a');a.download='study-'+works[current].key+'.png';a.href=paper.toDataURL();a.click()}
  }
  const walk=node('a','Walk inside · 3D →');
  const show=node('button','Show exhibition');
  const edit=node('a','');
  const render=()=>{
   const r=works[current];
   drawStudy(paper,r);
   label.textContent=(current+1)+' / '+works.length+'  ·  '+r.name;
   paper.setAttribute('aria-label','Free drawing for '+r.name);
   edit.textContent='Keep drawing · '+r.name+' →';
   walk.href='../../world/?view=city&exhibit='+encodeURIComponent(r.key)+'#gallery';
   edit.href='chapter.html?free=1#'+r.key;
   if(r.key==='box'){paper.setAttribute('aria-label',r.name);edit.textContent='Review · 3.1 →';edit.href='spaces.html?lesson=box'}
  };
  prev.onclick=()=>{current=(current+works.length-1)%works.length;render()};
  next.onclick=()=>{current=(current+1)%works.length;render()};
  show.onclick=()=>{
   const active=host.classList.toggle('presenting');
   sharing.hidden=active;
   show.textContent=active?'End exhibition':'Show exhibition';
   show.setAttribute('aria-pressed',String(active));
   host.closest('dialog').scrollTop=0
  };
  render();
  if(!kid){
   const peer=node('details');
   node('summary','Study with a friend',peer);
   node('p','With permission, choose a friend’s drawing to compare here. It stays in this view. No upload.',peer);
   const input=node('input','',peer);input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Choose a drawing to compare');
   const status=node('p','',peer);status.setAttribute('role','status');
   const img=node('img','',peer);img.alt='Guest drawing';img.hidden=true;
   const remove=node('button','Remove guest drawing',peer);remove.hidden=true;
   let version=0;
   const clear=()=>{version++;img.removeAttribute('src');remove.hidden=img.hidden=true;input.value='';status.textContent=''};
   remove.onclick=clear;
   input.onchange=()=>{
    const file=input.files[0];clear();if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){status.textContent='Choose a PNG, JPG or WebP under 8 MB.';return}
    const ticket=version,reader=new FileReader();
    reader.onload=()=>{if(version!==ticket||!host.isConnected)return;
     img.onload=()=>{img.hidden=remove.hidden=false;status.textContent='Compare eye level and the direction of the depth edges.'};
     img.onerror=()=>{clear();status.textContent='Cannot open this drawing.'};img.src=reader.result};
    reader.readAsDataURL(file)
   };
   peer.ontoggle=()=>{if(!peer.open)clear()};
   host.closest('dialog').addEventListener('close',clear,{once:true});
   node('p','This comparison is private. Nothing is submitted to Artist Network.',peer)
  }
 }
 if(!kid){
  const network=node('a','Artist Network →');network.href='../../community/';
  node('span','Follow adult artists or share one study after you review it.',network);
  const sign=node('details');node('summary','Artist name',sign);
  const input=node('input','',sign);input.maxLength=40;input.value=alias;input.placeholder='Choose a display name';input.setAttribute('aria-label','Artist name');
  const save=node('button','Save on this device',sign);
  save.onclick=()=>{try{alias=input.value.trim();localStorage.setItem(aliasKey,alias);signature.textContent=alias||'My first street';sign.open=false}catch{save.textContent='Storage unavailable'}};
  if(adult){
   const link=node('a','Design & export exhibition →');
   link.href='../../?artist=gallery';
   node('p','Add original art from your device and export a gallery file. Nothing is posted online.')
  }
 }
}

return {report,paint,mount,collection,spaces,corners,onward,premium,drawings,drawStudy}
})();
