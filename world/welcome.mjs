export const WELCOME='Welcome to Perspective World, a dream city for artists to build together. I’m Sakineh, your guide. Learn the tools through short drawing exercises, then put your own ideas on the map. Start with a line and see where it takes you.';

// An original UI character, not a portrait or likeness.
export function sakinehAvatar(){
 return '<svg class="sakineh-face" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+
 '<circle cx="32" cy="32" r="30" fill="#203b40" stroke="#e5c77c" stroke-width="2"/>'+
 '<path d="M13 56c1-9 9-15 19-15s18 6 19 15c-11 8-27 8-38 0Z" fill="#78aa9f"/>'+
 '<path d="M20 45c5 8 18 9 24 0l-2 11-10 3-10-3z" fill="#e2a767"/>'+
 '<circle cx="17" cy="32" r="5" fill="#d4a06e"/><circle cx="47" cy="32" r="5" fill="#d4a06e"/>'+
 '<path d="M17 28c0-13 7-20 15-20s15 7 15 20c0 11-6 18-15 18s-15-7-15-18Z" fill="#edbf8d"/>'+
 '<path d="M16 29C11 20 18 9 27 8c5-4 17 0 21 7l2 10c-4 1-10-3-14-10-5 8-11 11-20 14Z" fill="#302a2b"/>'+
 '<path d="M18 19c3-5 11-9 19-7-6 0-9 3-12 6Z" fill="#5c4440"/>'+
 '<circle cx="26" cy="30" r="2.3" fill="#242c31"/><circle cx="38" cy="30" r="2.3" fill="#242c31"/>'+
 '<circle cx="22" cy="35" r="2.5" fill="#d8887d" opacity=".83"/><circle cx="42" cy="35" r="2.5" fill="#d8887d" opacity=".83"/>'+
 '<path class="sakineh-smile" d="M28 36q4 5 8 0" fill="none" stroke="#643e39" stroke-width="1.8" stroke-linecap="round"/>'+
 '<ellipse class="sakineh-mouth" cx="32" cy="37.5" rx="3" ry="2.3" fill="#643e39"/>'+
 '<path d="M51 10v9m-4.5-4.5h9" stroke="#f5d17c" stroke-width="2" stroke-linecap="round"/></svg>';
}

export function wireWelcome({opener,dialog,play,close,status,stopOther}){
 const synth=globalThis.speechSynthesis;
 const Utterance=globalThis.SpeechSynthesisUtterance;
 let token=0,speaking=false;
 function stop(message=''){
   token++;if(speaking)synth?.cancel();
   speaking=false;dialog.removeAttribute('data-speaking');opener.removeAttribute('data-speaking');play.textContent='Play voice';status.textContent=message;
 }
 function speak(){
   stop();
   const voice=synth?.getVoices().find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang));
   if(!voice||!Utterance){status.textContent='An offline English voice isn’t available on this device. You can read the welcome above.';return}
   const current=++token, u=new Utterance(WELCOME);
   u.voice=voice;u.lang=voice.lang;u.rate=.92;
   u.onend=()=>{if(token===current)stop()};
   u.onerror=()=>{if(token===current)stop('Voice playback is unavailable. You can read the welcome above.')};
   speaking=true;dialog.setAttribute('data-speaking','');opener.setAttribute('data-speaking','');play.textContent='Stop voice';
   try{synth.speak(u)}catch{stop('Voice playback is unavailable. You can read the welcome above.')}
 }
 opener.onclick=()=>{stopOther();dialog.showModal();speak();};
 play.onclick=()=>{if(speaking)stop();else speak()};
 close.onclick=()=>{stop();dialog.close()};
 dialog.addEventListener('close',()=>{stop();opener.focus()});
 return stop;
}
