/* Narrated drawing studies. Each cue ends on a real construction step. */
window.lessonFilm = (() => {
  const scripts = [
    [
      [1,'Follow both edges of this level road into the distance.','Watch the sides of the flat road come together.'],
      [2,'Their meeting point is on the horizon. Draw the horizon at eye level.','Draw a line through the orange dot. This is your eye level.'],
      [3,'Stand taller without tilting your view. The visible ground changes, but the horizon stays still.','Stand tall. The green line stays still as you see more ground.']
    ],[
      [1,'Mark eye level. Choose a vanishing point to the right of centre.','Draw a line across the orange dot.'],
      [4,'Aim both curbs and the pavement edge at that same point.','Bring each side of the road to the same dot.'],
      [7,'Shorten each centre mark and leave smaller gaps in the distance.','Make the little stripes shorter as they go away.']
    ],[
      [4,'Start with a rectangle facing you. Keep its sides upright.','Make a rectangle for the front wall.'],
      [6,'Aim the two depth edges toward the road’s vanishing point.','Point the side lines toward the orange dot.'],
      [7,'Join their ends vertically. The side wall now has a near edge and a far edge.','Join the two ends. Now you have a box.']
    ],[
      [3,'On the front wall, keep the door frame upright and the lintel level.','Draw two tall sides and a flat top for the door.'],
      [5,'Cross the diagonals of the side wall to find its centre in perspective.','Draw a big X. It marks the middle of the wall.'],
      [9,'Aim the sill and top toward the vanishing point. Keep the sides vertical.','Point the window lines down the street. Keep the sides straight up.']
    ],[
      [3,'Find the centre of the front wall. Raise a guide to the roof peak.','Make an X. Go up from the middle to the roof tip.'],
      [5,'Connect the peak to the two front corners. These are the roof slopes.','Join the tip to the corners. You made a triangle.'],
      [7,'Aim the ridge toward the vanishing point. Close the roof with a parallel slope.','Send the roof line toward the dot. Finish the far side.']
    ]
  ];
  const dialog=document.createElement('dialog');
  dialog.id='film';
  dialog.setAttribute('aria-labelledby','film-title');
  dialog.innerHTML=`<div class="film-top"><b id="film-title"></b><button id="film-exit">Close</button></div>
    <canvas width="1040" height="780" aria-label="Animated construction"></canvas>
    <div class="film-track" aria-hidden="true"><div></div></div>
    <div class="film-count"></div><p id="film-caption" aria-live="polite"></p>
    <div class="film-top"><button id="film-back">Back</button><button id="film-play">Pause</button><button id="film-sound">Voice on</button><button id="film-next">Next</button></div>`;
  document.body.append(dialog);
  const get=s=>dialog.querySelector(s),canvas=get('canvas'),ctx=canvas.getContext('2d');
  const play=get('#film-play'),sound=get('#film-sound'),next=get('#film-next'),back=get('#film-back');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let cue, cues, lessonId=0, kid, paint, restore, running, finished, frame, generation=0, lastPaint;
  let voice=!!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  function stop(){
    ++generation;
    cancelAnimationFrame(frame);
    window.speechSynthesis?.cancel();
    running=false;
  }
  function showVoice(){
    sound.textContent=voice?'Voice on':'Voice off';
    sound.setAttribute('aria-pressed',String(voice));
  }
  function start(index,autoplay=true){
    stop();
    const token=generation;
    cue=index; finished=false;running=autoplay;
    const from=cue?cues[cue-1][0]:0,to=cues[cue][0];
    const caption=cues[cue][kid?2:1];
    get('#film-caption').textContent=caption;
    get('.film-count').textContent='Lesson 1.'+(lessonId+1)+' · Part '+(cue+1)+' of 3';
    back.disabled=!cue;
    next.textContent=cue===2?'Draw →':'Next';
    play.textContent=autoplay?'Pause':'Play';
    showVoice();
    const duration=Math.max(3400,(to-from)*1170,caption.split(' ').length*(kid?440:375));
    let began=performance.now(),spoken=!voice,started=false;
    function render(t){
      const z=t*(to-from),j=Math.min(Math.floor(z),to-from-1),u=Math.min(1,(z-j)*1.14);
      paint(ctx,from+j,u*u*(3-2*u));
      get('.film-track div').style.width=((cue+t)*100/3)+'%';
    }
    function silent(){
      if(token!==generation)return;
      spoken=true;voice=false;showVoice();
      get('.film-count').textContent+='  ·  CAPTIONS ONLY';
    }
    if(autoplay&&voice){
      try{
        const u=new SpeechSynthesisUtterance(caption);
        u.lang='en-US';u.rate=kid?.82:.94;
        u.onstart=()=>{if(token===generation&&!started){began=performance.now();started=true}};
        u.onend=()=>{if(token===generation)spoken=true};
        u.onerror=silent;
        speechSynthesis.speak(u);
      }catch{silent()}
    }
    render(reduced.matches?1:0);
    if(!autoplay)return;
    lastPaint=0;
    function tick(now){
      if(token!==generation)return;
      if(!started&&!spoken&&now-began<900){frame=requestAnimationFrame(tick);return}
      if(!started){started=true;began=now}
      const elapsed=now-began,t=Math.min(1,elapsed/duration);
      if(!reduced.matches&&now-lastPaint>32&&elapsed<duration+45){render(t);lastPaint=now}
      if(elapsed>9500&&!spoken){silent();speechSynthesis.cancel()}
      if(t===1&&spoken){
        render(1);
        if(cue<2){start(cue+1);return}
        running=false;finished=true;play.textContent='Replay';return
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function pause(){stop();play.textContent='Restart part'}
  play.onclick=()=>running?pause():start(finished?0:cue);
  sound.onclick=()=>{voice=!voice;showVoice();if(running)start(cue)};
  sound.disabled=!voice;
  back.onclick=()=>start(cue-1);
  next.onclick=()=>cue===2?dialog.close('draw'):start(cue+1);
  get('#film-exit').onclick=()=>dialog.close();
  dialog.onclose=()=>{stop();restore?.(dialog.returnValue==='draw');restore=null};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});
  window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();stop()});
  return (id,title,child,draw,cleanup)=>{
    cues=scripts[id];lessonId=id;kid=child;paint=draw;restore=cleanup;
    get('#film-title').textContent='Learn › 1.'+(id+1)+'  ·  '+title;
    dialog.returnValue='';dialog.showModal();start(0);
  };
})();
