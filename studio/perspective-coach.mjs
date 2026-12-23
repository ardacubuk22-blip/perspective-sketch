// CSS-pixel samples before stabilisation. Ignore stroke direction in the Studio inspector.
export function inspect(points, vp) {
  const a=points[0], b=points.at(-1), dx=b.x-a.x, dy=b.y-a.y;
  const length=Math.hypot(dx,dy), x=vp.x-a.x, y=vp.y-a.y;
  if(length<24 || Math.hypot(x,y)<8) return null;
  const dot=dx*x+dy*y, cross=dx*y-dy*x;
  let deviation=0;
  for(const p of points) deviation=Math.max(deviation,Math.abs(dx*(p.y-a.y)-dy*(p.x-a.x))/length);
  return {angle:Math.atan2(Math.abs(cross),Math.abs(dot))*180/Math.PI,
    forward:dot>0, bend:deviation/length, turn:cross>0?'clockwise':'counterclockwise'};
}

const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export function scene(w,h,m,eye) {
  const at=(x,y)=>({x:x*w,y:y*h}), horizon=h*eye;
  const vps=m===1?[at(.5,eye)]:[at(.065,eye),at(.935,eye)];
  const edges=[], faces=[], ticks=[];
  const add=(a,i,t,label)=>edges.push({a,b:mix(a,vps[i],t),i,label});
  if(m===1){
    const a=at(.13,.91), b=at(.87,.91);
    add(a,0,.94,'Left curb');add(b,0,.94,'Right curb');
    faces.push([a,b,vps[0]]);
    for(let i=0;i<=12;i++){
      const t=1-1/(1+i*.48);
      ticks.push([mix(a,vps[0],t),mix(b,vps[0],t)]);
    }
  } else {
    const foot=at(.5,.89), roof=at(.5,m===3?.31:.14);
    if(m===3) vps.push(at(.5,.065));
    // Intersect each receding roof line with the corresponding upright.
    for(let i=0;i<2;i++){
      const base=mix(foot,vps[i],.69);
      const t=m===2?.69:.69*(roof.y-vps[2].y)/(base.y-vps[2].y-.69*(vps[i].y-roof.y));
      const top=mix(roof,vps[i],t);
      faces.push([foot,base,top,roof]);
      add(foot,i,.69,i?'Right base':'Left base');
      add(roof,i,t,i?'Right roof':'Left roof');
      if(m===3)add(base,2,(base.y-top.y)/(base.y-vps[2].y),i?'Right upright':'Left upright');
    }
  }
  return {vps,edges,faces,ticks,horizon};
}

export function mountCoach(dialog,initial=1){
  const $=s=>dialog.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d');
  const colors=['#176a87','#a74823','#7050a2'];
  let m,step,model,active,raw=[],done=[],review=false,guide=true,frame;
  const status=$('output'), next=$('.pc-next'), eye=$('input');
  const current=()=>model.edges[step];
  function line(a,b,color,width=1,dash=[]){
    c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;
    c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);
  }
  function dot(p,r,color){
    c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function paint(){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    const {faces,ticks,horizon,vps}=model, e=current();
    c.clearRect(0,0,w,h);c.lineCap='round';
    c.fillStyle='#e9f1ee';c.fillRect(0,0,w,horizon);
    if(guide||review||!e) faces.forEach(([a,b,d,f],i)=>{
      c.beginPath(); c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);
      if(f)c.lineTo(f.x,f.y);
      c.fillStyle=i?'#dfcfb9':'#eee4d4';c.fill();
      if(f){
        line(a,f,'#776955',1.4);
        if(m===2)line(b,d,'#776955');
        for(let k=1;k<5;k++){
          const t=k/5;
          // Horizontal bands share the wall's horizontal vanishing point.
          const l=mix(a,f,t), v=vps[i];
          const u=(b.x-l.x)/(v.x-l.x), z=(d.x-b.x)/(v.x-l.x);
          const q=(l.y+u*(v.y-l.y)-b.y)/(d.y-b.y-z*(v.y-l.y));
          line(l,mix(b,d,q),'#79694e38');
        }
      }
    });
    if(guide||review||!e) ticks.forEach(([a,b])=>line(a,b,'#a8937366'));
    line({x:0,y:horizon},{x:w,y:horizon},colors[0],1,[6,5]);
    c.font='600 11px system-ui';c.fillStyle=colors[0];c.textAlign='center';
    c.fillText('EYE LEVEL',w*(m===1?.76:.5),horizon-10);
    vps.forEach((v,i)=>{
      dot(v,9,'white');dot(v,6,colors[i]);c.fillStyle=colors[i];
      c.fillText('VP '+(i+1),v.x,v.y+23);
    });
    for(const path of [...done,raw]){
      if(!path.length)continue;
      c.beginPath();c.strokeStyle='#272922';c.lineWidth=2.6;c.lineJoin='round';
      for(const p of path)c.lineTo(p.x,p.y);
      c.stroke();
    }
    if(!e)return;
    if(guide||review){
      line(e.a,vps[e.i],colors[e.i],1.6,[5,5]);
      dot(e.b,4,colors[e.i]);
    }
    dot(e.a,11,'white');dot(e.a,8,'#176555');dot(e.a,3,'white');
    if(review && raw.length>1){
      const a=raw[0],b=raw.at(-1);
      line(b,mix(a,b,10),'#b3532d',1.4,[3,4]);
    }
  }
  function prompt(){
    const e=current();
    $('.pc-step').textContent=e?(step+1)+' / '+model.edges.length+'   ·   '+e.label:'Study complete';
    status.textContent=e?'From the green dot, draw toward VP '+(e.i+1)+'.':[
      '', 'Equal distances look shorter near eye level. Try a lower horizon.',
      'Both walls share eye level. Their vertical edges stay parallel.',
      'The uprights narrow toward VP 3 above the roof.'][m];
    next.disabled=!!e;next.textContent=e?'Next':'Again';
    paint();
  }
  function resize(){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h||(model?.w===w&&model?.h===h))return;
    const k=Math.min(2,devicePixelRatio||1);
    if(model){
      const x=w/model.w,y=h/model.h;
      done=done.map(path=>path.map(p=>({x:p.x*x,y:p.y*y})));
    }
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);c.setTransform(k,0,0,k,0,0);
    model={...scene(w,h,m,+eye.value/100),w,h};
    active=null;raw=[];review=false;prompt();
  }
  function reset(mode){
    m=mode;step=0;done=[];model=null;
    for(const b of dialog.querySelectorAll('[data-study]'))b.setAttribute('aria-pressed',+b.dataset.study===m);
    resize();
  }
  function sample(e){
    const r=canvas.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  canvas.onpointerdown=e=>{
    if(!current()||active!=null||e.button!==0)return;
    const p=sample(e),a=current().a;
    if(Math.hypot(p.x-a.x,p.y-a.y)>22){status.textContent='Start on the green dot.';return;}
    canvas.setPointerCapture(e.pointerId);active=e.pointerId;raw=[p];review=false;next.disabled=true;paint();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==active)return;
    const events=e.getCoalescedEvents?.();
    for(const q of events?.length?events:[e])if(raw.length<8192)raw.push(sample(q));
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});
  };
  canvas.onpointerup=e=>{
    if(e.pointerId!==active)return;
    active=null;raw.push(sample(e));review=true;
    const {a,b,i}=current(),p=raw[0],q=raw.at(-1),r=inspect(raw,model.vps[i]);
    const brief=Math.hypot(q.x-p.x,q.y-p.y)<.55*Math.hypot(b.x-a.x,b.y-a.y);
    const overshot=Math.hypot(q.x-p.x,q.y-p.y)>1.26*Math.hypot(b.x-a.x,b.y-a.y);
    const msg=!r||brief?'Draw a longer edge.':!r.forward?'Reverse direction toward VP '+(i+1)+'.':
      r.angle>5?r.angle.toFixed(1)+'° off · Turn '+r.turn+'.':guide&&overshot?'Stop at the small coloured dot.':r.bend>.1?'Aim is close. Straighten the middle.':'';
    status.textContent=msg||'On target · '+r.angle.toFixed(1)+'° off. Draw again or tap Next.';
    next.disabled=!!msg;paint();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(active===e.pointerId){active=null;raw=[];prompt();}
  };
  next.onclick=()=>{
    if(!current()){reset(m);return;}
    done.push(raw);raw=[];review=false;step++;prompt();
  };
  $('.pc-guide').onclick=e=>{guide=!guide;e.currentTarget.setAttribute('aria-pressed',guide);paint();};
  for(const b of dialog.querySelectorAll('[data-study]'))b.onclick=()=>{eye.value=+b.dataset.study===3?68:45;reset(+b.dataset.study);};
  eye.oninput=()=>reset(m);
  $('.pc-close').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>{active=null;});
  new ResizeObserver(()=>{if(dialog.open&&model)resize();}).observe(canvas);
  return (mode=initial)=>{guide=true;$('.pc-guide').setAttribute('aria-pressed','true');dialog.showModal();eye.value=mode===3?68:45;reset(mode<=3?mode:1);};
}
