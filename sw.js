// Change ce numéro à chaque mise à jour des fichiers
const APP='parking-app-1.0', TILES='parking-tiles';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n.startsWith('parking-app-')&&n!==APP).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.hostname==='tile.openstreetmap.org'){            // cartes déjà vues : disponibles hors ligne
    e.respondWith(caches.open(TILES).then(async c=>{
      const h=await c.match(e.request);if(h)return h;
      const r=await fetch(e.request);
      if(r.ok){await c.put(e.request,r.clone()).catch(()=>{});const k=await c.keys();if(k.length>400)await Promise.all(k.slice(0,80).map(x=>c.delete(x)))}
      return r}));return}
  if(u.origin!==location.origin)return;
  e.respondWith((async()=>{                              // réseau d'abord (3 s), sinon copie locale
    const c=await caches.open(APP),local=()=>c.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?c.match('index.html'):undefined));
    const net=fetch(e.request).then(async r=>{if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});return r});net.catch(()=>{});
    try{const r=await Promise.race([net,new Promise((_,k)=>setTimeout(k,3000))]);if(r.ok)return r;return (await local())||r}
    catch(x){return (await local())||net}})());
});
