// Kalm offline cache.
// Whenever you change any app file, raise the version below (kalm-v10 -> kalm-v11) so phones fetch the new files.
const C='kalm-v10',F=['./','index.html','manifest.webmanifest','icon.svg','features.js','native.js','alive.js','himalaya.js','nepali.js','sounds/list.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{
  // add files one by one, so one missing file does not stop the rest from being saved
  await Promise.all(F.map(u=>c.add(u).catch(()=>{})));
  // also save your own recordings listed in sounds/list.json, so they play offline in the web version
  try{const l=await (await fetch('sounds/list.json')).json();await Promise.all(l.filter(s=>s&&s.file).map(s=>c.add('sounds/'+s.file).catch(()=>{})))}catch(x){}
}));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// network first (always get the newest version when online), cache as the offline fallback
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{
    if(res&&res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}   // only save good, complete responses
    return res;
  }).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):undefined))));
});
