// Lets the rep tool open with bad or no signal. Map photos are not stored here (map provider rules).
const V='fp-sketch-v22';
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','errors.js','maps-config.js','yard.js','st-send.js','analytics.js','report.js','vendor/html2canvas.min.js','ar.js','ar/fence-builder.js','vendor/leaflet.js','vendor/leaflet.css','vendor/supabase.js','vendor/jspdf.umd.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fp-sketch-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),root=new URL('./',self.location).pathname;
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(root)||u.pathname.startsWith(root+'draw'))return;
  const rel=u.pathname.slice(root.length),key=(rel===''||rel==='index.html')?'./':rel;if(!FILES.includes(key))return;
  // newest copy when there is signal, saved copy after 4 seconds or when offline
  e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(key);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(key,r.clone());return r});
    if(!hit)return net;net.catch(()=>{});
    return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),4000))])})());
});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='fp-report-version'&&e.ports[0])e.ports[0].postMessage({version:V})});
