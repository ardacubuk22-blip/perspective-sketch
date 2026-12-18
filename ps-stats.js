/* GoatCounter for the new pages. Same account as the app; skips the owner and automated browsers. */
(function(){
  try{
    if(localStorage.getItem('skipgc')||navigator.webdriver)return;
    window.psTrack=function(ev){try{window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:ev,title:ev,event:true})}catch(e){}};
    var g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';
    g.dataset.goatcounter='https://perspective-sketch.goatcounter.com/count';
    document.head.appendChild(g);
  }catch(e){}
})();
