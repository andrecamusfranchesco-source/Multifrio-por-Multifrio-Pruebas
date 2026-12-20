const CACHE="multifrio-v6";
const ARCHIVOS=["./","index.html","explorador.html","agenda.html","estilos.css","comun.js","datos.js","nieve-light.svg","nieve-dark.svg","icon.svg","icon-192.png","icon-512.png","manifest.webmanifest","agenda.webmanifest","icon-180.png","icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("multifrio-")&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
/* Mismo origen: responde al instante desde el caché y actualiza por detrás. La agenda (otro origen) nunca se cachea. */
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    const red=fetch(e.request).then(r=>{if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,r.clone()));return r}).catch(()=>hit||Response.error());
    return red;
  }));
});
