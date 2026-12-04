// Offline support for the Home Screen app.
// Same-origin files: network first, so new uploads (including config.js) reach the phone on the
// next open; the cached copy is used only when offline. Supabase requests (other origin) are
// never cached here.
const CACHE='sports-samaan-v21-shared-db';
const ASSETS=['./','./index.html','./config.js','./cloud.js','./vendor/supabase-js-2.120.0.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png','./label-template.jpg','./sports-samaan-logo.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 e.respondWith(fetch(req).then(r=>{if(r&&r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return r})
  .catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('./index.html'):undefined))));
});
