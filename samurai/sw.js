const CACHE='samurai-v14';
const FILES=["./", "index.html", "privacy.html", "manifest.webmanifest", "three.module.min.js", "fonts.css", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "icons/maskable-512.png", "fonts/fredoka-hebrew-400-normal.woff2", "fonts/fredoka-hebrew-500-normal.woff2", "fonts/fredoka-hebrew-600-normal.woff2", "fonts/fredoka-hebrew-700-normal.woff2", "fonts/fredoka-latin-400-normal.woff2", "fonts/fredoka-latin-500-normal.woff2", "fonts/fredoka-latin-600-normal.woff2", "fonts/fredoka-latin-700-normal.woff2", "fonts/gveret-levin-hebrew-400-normal.woff2", "fonts/gveret-levin-latin-400-normal.woff2", "fonts/suez-one-hebrew-400-normal.woff2", "fonts/suez-one-latin-400-normal.woff2"];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url);
  const isPage=req.mode==='navigate'||(url.origin===location.origin&&/\/(index\.html)?$/.test(url.pathname))||url.pathname.endsWith('sw.js')||url.pathname.endsWith('.webmanifest');
  if(isPage){
    // always try the network first, so a new version shows up right away; offline → cached copy
    const fresh=new URL(req.url); fresh.searchParams.set('_v',Date.now()); // skip the CDN's short cache
    e.respondWith(fetch(fresh.toString(),{cache:'no-store'}).then(res=>{ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)); return res; })
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(h=>h||caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)); return res; }).catch(()=>caches.match('index.html'))));
});
