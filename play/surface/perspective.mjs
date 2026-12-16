// Project directions (homogeneous w=0), not distant world positions.
// Surface Studio uses a symmetric perspective lens and a Y-up world.
const axes = ['X','Y','Z'];
const colors = ['#bc432e','#23765a','#285eb3'];
export function guides(camera,w,h) {
  const m = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements;
  const fx = w*p[0]/2, fy = h*p[5]/2;
  const points = axes.map((axis,i)=>{
    const j=i*4, z=-m[j+2];
    if(Math.abs(z)<1e-7) return null;
    return {axis,x:w/2+fx*m[j]/z,y:h/2-fy*m[j+1]/z,color:colors[i]};
  });
  // Ground horizon is the projected line perpendicular to world up.
  const horizon = x => Math.abs(m[5])<1e-7 ? null :
    h/2+fy*((x-w/2)*m[4]/fx-m[6])/m[5];
  return {points,horizon};
}
function segment(g,x,y,u,v) {
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
}
function label(g,x,y,str,color){
  g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(str).width+16;
  g.fillStyle=color;g.beginPath();g.roundRect(x-w/2,y-11,w,22,9);g.fill();
  g.fillStyle='white';g.fillText(str,x,y);
}
export function drawGuides(g,camera,w,h,paper=false) {
  const {points,horizon}=guides(camera,w,h);
  const cx=w/2,cy=h/2;
  g.save();g.lineWidth=1.2;
  for (const v of points) {
    if(!v) continue;
    const vertical=v.axis==='Y';
    const dx=v.x-cx;
    g.strokeStyle=v.color;g.globalAlpha=paper ? .32 : .46;g.setLineDash([6,6]);
    for(const sign of [-1,1]) {
      const centered=!vertical&&Math.abs(dx)<w*.14;
      const x=cx+(vertical||centered?sign*w*.17:0);
      const y=cy+(vertical?0:centered?h*.23:sign*h*.17);
      const a=v.x-x,b=v.y-y;
      const k=2*Math.hypot(w,h)/(Math.hypot(a,b)||1);
      segment(g,x-a*k,y-b*k,x+a*Math.min(1,k),y+b*Math.min(1,k));
    }
  }
  g.setLineDash([]);g.strokeStyle='#81532d';g.globalAlpha=.8;
  const y=horizon(cx);
  if(y!=null){
    segment(g,0,horizon(0),w,horizon(w));
    if(y>16&&y<h-16)label(g,w*.36,Math.max(14,horizon(w*.36)-26),'Horizon','#795431');
    else if(!paper)label(g,cx,y<16?108:h-26,y<16?'↑ Horizon':'↓ Horizon','#795431');
  }
  g.globalAlpha=1;
  for(const v of points){
    if(!v)continue;
    const dx=v.x-cx,dy=v.y-cy;
    const left=paper?49:114, right=w-46, top=paper?24:104, bottom=h-24;
    const t=Math.min(1,(dx<0?left-cx:right-cx)/(dx||1e-12),(dy<0?top-cy:bottom-cy)/(dy||1e-12));
    let x=cx+dx*t, yy=cy+dy*t;
    if(v.axis!=='Y' && v.y>=top && v.y<=bottom && (v.x<0 || v.x>w)){
      x=v.x<0?left:right;
      yy=horizon(x);
    }
    if(v.x>=0&&v.x<=w&&v.y>=0&&v.y<=h){
      g.fillStyle=v.color;g.strokeStyle='white';g.lineWidth=2;
      g.beginPath();g.arc(v.x,v.y,6,0,Math.PI*2);g.fill();g.stroke();
      label(g,x,Math.min(h-15,yy+20),v.axis+' VP',v.color);
    }else{
      const arrow=Math.abs(dx)>Math.abs(dy)?(dx<0?'←':'→'):(dy<0?'↑':'↓');
      label(g,x,yy,arrow+' '+v.axis+' VP',v.color);
    }
  }
  g.restore();
}
export function installPerspective({camera, documentModel, basisOf, setView, notify, demo=false}){
  const overlay=document.createElement('canvas');
  overlay.setAttribute('aria-hidden','true');
  overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  const controls=document.createElement('div');
  controls.id='perspective-tools';
  controls.innerHTML=`<style>
  #perspective-tools{position:fixed;right:10px;top:calc(var(--st) + 70px);z-index:4;font:600 14px system-ui;color:#253c3c}
  #perspective-tools button{min-height:42px;padding:0 13px;border-radius:16px;color:inherit;background:#fffaf3;box-shadow:0 3px 15px #30201318;font:inherit}
  #perspective-tools button[aria-pressed=true],#perspective-tools .primary{background:#235c59;color:white}
  #perspective-tools .buttons{display:flex;justify-content:flex-end;gap:5px}
  #perspective-tools .panel{position:absolute;right:0;top:48px;width:min(305px,calc(100vw - 88px));max-height:calc(100dvh - 145px);overflow:auto;padding:15px;border-radius:18px;background:#fffaf5;box-shadow:0 8px 30px #37291828;touch-action:pan-y}
  #perspective-tools p{font:14px/1.45 system-ui;margin:10px 0}
  #perspective-tools .panel button{background:#f4eade;box-shadow:none;font-size:13px;padding:0 8px;border-radius:12px}
  #perspective-tools .panel .primary{background:#235c59;width:100%;color:white}
  #perspective-tools .views{display:flex;gap:5px}
  #perspective-tools .views button{flex:1}
  @media(max-width:480px){#perspective-tools{top:calc(var(--st) + 88px)}#perspective-tools button{padding:0 10px}}
  </style>
  <div class="buttons"><button id="vp-toggle" aria-label="Live vanishing points" title="Live vanishing points">VP</button><button id="vp-more" aria-label="Perspective practice and worksheet" aria-expanded="false" title="Perspective practice and worksheet">⋯</button></div>
  <section class="panel" hidden>
  <strong>Perspective practice</strong>
  <p>Choose a view. Follow each pair of dashed lines to find where parallel edges meet.</p>
  <div class="views"><button>1 point</button><button>2 point</button><button>3 point</button></div>
  <p class="readout"></p>
  <p>Arrows point outside the frame. Parallel lines with no finite vanishing point are marked ∞.</p>
  <button class="primary">Save A4 practice sheet</button>
  </section>`;
  document.body.append(overlay,controls);
  const find=q=>controls.querySelector(q);
  const toggle=find('#vp-toggle'),menu=find('.panel'),more=find('#vp-more');
  let enabled=demo;
  function render(){
    if(!enabled&&menu.hidden)return;
    const w=innerWidth,h=innerHeight;
    if(enabled){
      const ratio=Math.min(devicePixelRatio,2);
      if(overlay.width!==Math.round(w*ratio)||overlay.height!==Math.round(h*ratio)){
        overlay.width=Math.round(w*ratio);overlay.height=Math.round(h*ratio);
      }
      const g=overlay.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
      drawGuides(g,camera,w,h);
    }
    if(!menu.hidden){
      find('.readout').textContent=guides(camera,w,h).points.map((v,i)=>axes[i]+' '+(!v?'∞':v.x<0||v.x>w||v.y<0||v.y>h?'off screen':'visible')).join(' · ');
    }
  }
  function set(on){
    enabled=on;overlay.hidden=!on;toggle.setAttribute('aria-pressed',String(on));render();
  }
  function panel(open){menu.hidden=!open;more.setAttribute('aria-expanded',String(open));render()}
  toggle.onclick=()=>set(!enabled);
  more.onclick=()=>panel(menu.hidden);
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!controls.contains(e.target))panel(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')panel(false)});
  controls.querySelectorAll('.views button').forEach((button,i)=>button.onclick=()=>{
    set(true);panel(false);setView(i);notify(['Trace the depth lines toward Z.','Follow X and Z to the horizon.','Vertical lines now converge toward Y.'][i]);
  });
  find('.primary').onclick=()=>{
    const planes=documentModel().planes;
    if(!planes.some(p=>p.strokes.length)){panel(false);notify('Draw a few lines first');return}
    const page=worksheet(planes,basisOf,camera,innerWidth,innerHeight);
    page.toBlob(blob=>{
      if(!blob){notify('Could not save this sheet');return}
      const a=document.createElement('a');a.download='Perspective-practice-A4.png';
      a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    });
    panel(false);
  };
  set(enabled);return render;
}

// Work from the saved strokes. Reference photographs and UI never enter the export.
function worksheet(planes,basisOf,camera,w,h){
  const sheet=document.createElement('canvas'),wide=w>=h;
  sheet.width=wide?2480:3508;sheet.height=wide?3508:2480;
  const g=sheet.getContext('2d'),W=sheet.width,H=sheet.height;
  g.fillStyle='white';g.fillRect(0,0,W,H);
  g.fillStyle='#243b3c';g.font='bold 66px system-ui';g.fillText('Perspective Sketch',120,145);
  g.font='38px system-ui';g.fillText('Find the horizon. Follow the guides. Rebuild the scene in the empty frame.',120,223);
  const bw=wide?W-240:(W-320)/2,bh=wide?(H-540)/2:H-470;
  const scale=Math.min(bw/w,bh/h);
  for(let i=0;i<2;i++){
    const left=120+(wide?0:i*(bw+80)),top=355+(wide?i*(bh+110):0);
    g.fillStyle='#285452';g.font='bold 36px system-ui';
    g.fillText(i?'02    YOUR TURN':'01    STUDY',left,top-24);
    g.save();g.translate(left+(bw-w*scale)/2,top+(bh-h*scale)/2);g.scale(scale,scale);
    g.beginPath();g.rect(0,0,w,h);g.clip();
    g.strokeStyle='#ced3cd';g.lineWidth=5/scale;g.strokeRect(0,0,w,h);
    if(!i){
      g.strokeStyle='#343735';g.lineJoin=g.lineCap='round';g.lineWidth=Math.max(.9,2.4/scale);
      for(const plane of planes){
        const {O,U,V}=basisOf(plane),q=O.clone();
        for(const stroke of plane.strokes){
          let start=true,complete=true;
          g.beginPath();
          for(const [u,v] of stroke.p){
            q.copy(O).addScaledVector(U,u).addScaledVector(V,v).project(camera);
            if(q.z>1||q.z< -1||!Number.isFinite(q.x+q.y)){start=true;complete=false;continue}
            const x=(q.x+1)*w/2,y=(1-q.y)*h/2;
            if(start)g.moveTo(x,y);else g.lineTo(x,y);
            start=false;
          }
          if(stroke.t==='fill'&&complete)g.closePath();
          g.stroke();
        }
      }
    }
    drawGuides(g,camera,w,h,true);g.restore();
  }
  return sheet;
}
