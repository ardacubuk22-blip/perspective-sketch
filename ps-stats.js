/* GoatCounter for the new pages. Same account as the app; skips the owner and automated browsers.
   psTrack(name) records an event; it waits for the counter script (up to ~10 s) instead of dropping early events. */
(function(){
  try{
    if(localStorage.getItem('skipgc')||navigator.webdriver){window.psTrack=function(){};return}
    window.psTrack=function(ev,n){n=n||0;try{if(window.goatcounter&&window.goatcounter.count){window.goatcounter.count({path:ev,title:ev,event:true});return}}catch(e){return}if(n<20)setTimeout(function(){window.psTrack(ev,n+1)},500)};
    var g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';
    g.dataset.goatcounter='https://perspective-sketch.goatcounter.com/count';
    document.head.appendChild(g);
  }catch(e){}
})();
