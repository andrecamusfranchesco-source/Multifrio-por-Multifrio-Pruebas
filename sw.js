const PREFIX="multifrio-"+encodeURIComponent(self.registration.scope)+"-";
const CACHE=PREFIX+"v4936";
const ARCHIVOS=["./","index.html","explorador.html","agenda.html","estilos.css","comun.js","datos.js","nieve-light.svg","nieve-dark.svg","icon.svg","icon-192.png","icon-512.png","manifest.webmanifest","agenda.webmanifest","icon-180.png","icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
/* Red primero; caché de respaldo. Clonar antes de devolver la respuesta. */
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  e.respondWith((async()=>{
    try {
      if(e.request.mode!=="navigate"&&ARCHIVOS.some(x=>new URL(x,self.registration.scope).pathname===u.pathname)){const hit=await (await caches.open(CACHE)).match(e.request);if(hit)return hit;}
      const r=await fetch(e.request);
      if(r.ok){const copia=r.clone();try{const c=await caches.open(CACHE);await c.put(e.request,copia)}catch(_){} }
      return r;
    } catch(_) {return (await (await caches.open(CACHE)).match(e.request))||Response.error()}
  })());
});

self.addEventListener("push",e=>{let p;try{p=e.data.json()}catch(x){return}const d=p.data;if(!d||!d.title)return;e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:"icon-192.png",badge:"icon-192.png",data:{vista:d.vista}}));});
self.addEventListener("notificationclick",e=>{e.notification.close();const url=new URL("agenda.html"+(e.notification.data?.vista==="consultas"?"#consultas":""),self.registration.scope).href;e.waitUntil(clients.openWindow(url));});
