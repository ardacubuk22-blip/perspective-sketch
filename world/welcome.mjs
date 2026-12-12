export const WELCOME='Welcome to Perspective World, a dream city for artists to build together. I’m Delara. Learn the tools through short drawing exercises, then put your own ideas on the map. Start with a line and see where it takes you.';

export function wireWelcome({opener,dialog,play,close,status,stopOther}){
 const synth=globalThis.speechSynthesis;
 const Utterance=globalThis.SpeechSynthesisUtterance;
 let token=0,speaking=false;
 function stop(message=''){
   token++;if(speaking)synth?.cancel();
   speaking=false;play.textContent='Play voice';status.textContent=message;
 }
 function speak(){
   stop();
   const voice=synth?.getVoices().find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang));
   if(!voice||!Utterance){status.textContent='An offline English voice isn’t available on this device. You can read the welcome above.';return}
   const current=++token, u=new Utterance(WELCOME);
   u.voice=voice;u.lang=voice.lang;u.rate=.92;
   u.onend=()=>{if(token===current)stop()};
   u.onerror=()=>{if(token===current)stop('Voice playback is unavailable. You can read the welcome above.')};
   speaking=true;play.textContent='Stop voice';
   try{synth.speak(u)}catch{stop('Voice playback is unavailable. You can read the welcome above.')}
 }
 opener.onclick=()=>{stopOther();dialog.showModal();speak();};
 play.onclick=()=>{if(speaking)stop();else speak()};
 close.onclick=()=>{stop();dialog.close()};
 dialog.addEventListener('close',()=>{stop();opener.focus()});
 return stop;
}
