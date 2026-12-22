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

/* v2 · what visitors actually do: worksheet downloads and first drawing. No cookies, no personal data. */
(function(){
  var seen={};
  window.psOnce=function(n){if(seen[n])return;seen[n]=1;window.psTrack&&window.psTrack(n)};
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href').split('?')[0];if(/\.pdf$/i.test(h))window.psTrack('pdf-'+h.split('/').pop())},true);
  var p=location.pathname;
  if(/\/play\/surface\//.test(p)){var start=null,count=function(){var d=window.__surface&&window.__surface.doc;return d?d.planes.reduce(function(n,q){return n+q.strokes.length},0):0};
    addEventListener('pointerdown',function(){if(start===null)start=count()},true);
    addEventListener('pointerup',function(){setTimeout(function(){if(start!==null&&count()>start)window.psOnce('first-line-surface')},60)},true)}
  else if(/\/play\/(level-\d+\/)?(index\.html)?$/.test(p)){
    addEventListener('click',function(e){if(e.target.closest&&e.target.closest('button'))window.psOnce('lesson-start'+p)},true);
    var set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/^ps-play-l\d+$/.test(k))window.psOnce('lesson-done'+p);return set.call(this,k,v)}}
  else if(/\/studio\//.test(p)){var x=null,y=0;
    addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('#view,canvas')){x=e.clientX;y=e.clientY}},true);
    addEventListener('pointerup',function(e){if(x!==null&&Math.hypot(e.clientX-x,e.clientY-y)>20)window.psOnce('first-line-studio');x=null},true)}
})();

/* "Send your drawing": opens an Instagram message to @perspective.sketch. Adults only (callers pass show=false for kids). */
window.psSend=function(after,show){
  var old=document.getElementById('ps-send');if(old)old.remove();if(!show||!after)return;
  var box=document.createElement('p');box.id='ps-send';box.style.cssText='margin:14px 0;text-align:center';
  box.innerHTML='<a href="https://ig.me/m/perspective.sketch" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:999px;background:#17594e;color:#fff;font:700 16px system-ui,sans-serif;text-decoration:none">Send your drawing \u2192</a><span style="display:block;margin-top:6px;font:14px system-ui,sans-serif;color:#566860">Take a photo and message it to @perspective.sketch on Instagram for feedback.</span>';
  box.querySelector('a').addEventListener('click',function(){window.psTrack&&window.psTrack('send-drawing'+location.pathname)});
  after.parentNode.insertBefore(box,after.nextSibling);
};
