/* Perspective Sketch — one persistent 4-destination tab bar.
   Learn · Studio · Library · City. Every new feature lives inside one of these four. */
(function(){
  if(document.getElementById('ps-tabs'))return;
  var s=document.currentScript,active=(s&&s.dataset.active)||'';
  var items=[
    ['learn','Learn','/','<path d="M4 6.5C4 5.7 4.7 5 5.5 5H11v14H5.5C4.7 19 4 18.3 4 17.5z"/><path d="M20 6.5c0-.8-.7-1.5-1.5-1.5H13v14h5.5c.8 0 1.5-.7 1.5-1.5z"/>'],
    ['studio','Studio','/studio-hub/','<path d="M4 20l4.5-1 10-10a2.1 2.1 0 00-3-3l-10 10z"/><path d="M14 7l3 3"/>'],
    ['library','Library','/library/','<rect x="4" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><path d="M16.5 5.5l3.5 1-3.2 13-3.5-1z"/>'],
    ['city','City','/city/','<path d="M4 20V10l5-3v13M9 20V5l7 3v12M16 20v-8l4 2v6M3 20h18"/>']
  ];
  var css=document.createElement('style');
  css.textContent='#ps-tabs{position:fixed;left:0;right:0;bottom:0;z-index:50;height:68px;display:flex;gap:4px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:#fffdf6;border-top:1px solid #d9d2be;font:600 12px system-ui,sans-serif}'+
  '#ps-tabs a{flex:1;max-width:160px;margin:0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:14px;color:#566860;text-decoration:none;min-height:44px}'+
  '#ps-tabs a[aria-current="page"]{background:#e1eee4;color:#17594e}'+
  '#ps-tabs a:focus-visible{outline:3px solid #aa642c;outline-offset:-3px}'+
  'body.ps-has-tabs{padding-bottom:76px!important}';
  css.textContent+='#ps-tabs{margin:0!important;box-sizing:border-box;align-items:stretch;border-width:1px 0 0!important}#ps-tabs a{border:0!important;padding:0!important;box-sizing:border-box;font:600 12px system-ui,sans-serif}';
  document.head.appendChild(css);
  var nav=document.createElement('nav');nav.id='ps-tabs';nav.setAttribute('aria-label','Perspective Sketch');
  nav.innerHTML=items.map(function(i){
    var on=i[0]===active;
    return '<a href="'+i[2]+'"'+(on?' aria-current="page"':'')+'><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+i[3]+'</svg><span>'+i[1]+'</span></a>';
  }).join('');
  function mount(){document.body.appendChild(nav);document.body.classList.add('ps-has-tabs')}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
})();
