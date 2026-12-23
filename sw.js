const CACHE='pixel-fall-offline-v1';
const BASE=new URL('./',self.registration.scope);
const FILES=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>new URL(name,BASE).href);
const INDEX=FILES[0];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const acceptable=r=>r.ok&&r.type==='basic'&&!r.redirected;
function fallback(){return new Response('Pixel Fall is not cached on this browser yet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
function cachedPage(response){
 const headers=new Headers(response.headers);headers.delete('Content-Encoding');headers.delete('Content-Length');headers.set('Server-Timing','pf-cache');return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==BASE.origin)return;
 const page=e.request.mode==='navigate'&&(u.pathname===BASE.pathname||u.pathname===new URL(INDEX).pathname);
 const asset=FILES.slice(1).includes(u.href);
 if(!page&&!asset)return;
 const key=page?INDEX:u.href;
 const task=(async()=>{
  const cache=await caches.open(CACHE).catch(()=>null);
  try{
   const r=await fetch(e.request,{cache:'no-cache'});
   if(cache&&acceptable(r)){
    const save=cache.put(key,r.clone()).catch(()=>{});
    return {r,save};
   }
   if(cache&&r.status>=500){const prior=await cache.match(key).catch(()=>null);if(prior)return {r:page?cachedPage(prior):prior};}
   return {r};
  }catch{const prior=await cache?.match(key).catch(()=>null);return {r:prior?(page?cachedPage(prior):prior):fallback()};}
 })();
 e.respondWith(task.then(x=>x.r));e.waitUntil(task.then(x=>x.save??null));
});
