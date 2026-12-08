/* Perspective Sketch offline support: isolated page caches */
const V='ps-v2';
const CORE=['./','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>Promise.allSettled(CORE.map(p=>c.add(p)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ps-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function offlinePage(request){
  const cache=await caches.open(V);
  // Never cache personalized query parameters or substitute one page for another.
  const url=new URL(request.url);
  url.search='';url.hash='';
  const key=url.href;
  try{
    const response=await fetch(request,{cache:'no-cache'});
    if(response.ok&&!response.redirected){try{await cache.put(key,response.clone())}catch(_){}}
    return response;
  }catch(_){
    return (await cache.match(key))||new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Perspective Sketch</title><body style="font:16px system-ui;max-width:32rem;margin:15vh auto;padding:20px;color:#12283e"><h1>You are offline.</h1><p>This page is not saved on your device yet. Connect to the internet and try again.</p><a href="./">Open Perspective Sketch</a></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
  }
}
async function offlineAsset(request){
  const cache=await caches.open(V);
  const hit=await cache.match(request);
  if(hit)return hit;
  const response=await fetch(request);
  if(response.ok){try{await cache.put(request,response.clone())}catch(_){}}
  return response;
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==self.location.origin)return;
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html')){
    e.respondWith(offlinePage(r));return;
  }
  if(u.pathname.includes('/audio/')||u.pathname.includes('/worksheets/')||/\.(png|jpg|jpeg|webp|svg|woff2?)$/i.test(u.pathname)||u.pathname.includes('/lib/'))e.respondWith(offlineAsset(r));
});
