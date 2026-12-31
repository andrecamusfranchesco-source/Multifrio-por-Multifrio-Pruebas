const PREFIX="multifrio-"+encodeURIComponent(self.registration.scope)+"-";
const CACHE=PREFIX+"v531f";
const ARCHIVOS=["./","index.html","explorador.html","agenda.html","estilos.css","comun.js","datos.js","nieve-light.svg","nieve-dark.svg","icon.svg","icon-192.png","icon-512.png","manifest.webmanifest","agenda.webmanifest","icon-180.png","icon-maskable-512.png"];
const recursos=new Set(ARCHIVOS.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ARCHIVOS.map(x=>new Request(new URL(x,self.registration.scope),{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
// Solo se persisten los archivos instalados. Las navegaciones consultan la red.
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  url.search="";url.hash="";
  if(!recursos.has(url.href))return;
  e.respondWith((async()=>{
    const respaldo=async()=> (await caches.open(CACHE)).match(url.href);
    if(req.mode!=="navigate"&&!new URL(req.url).search){
      const local=await respaldo().catch(()=>null);
      if(local)return local;
    }
    try{return await fetch(req)}
    catch(_){return (await respaldo())||Response.error()}
  })());
});

self.addEventListener("push",e=>{let p;try{p=e.data.json()}catch(x){return}const d=p.data;if(!d||!d.title)return;e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:"icon-192.png",badge:"icon-192.png",data:{vista:d.vista}}));});
self.addEventListener("notificationclick",e=>{e.notification.close();const url=new URL("agenda.html"+(e.notification.data?.vista==="consultas"?"#consultas":e.notification.data?.vista==="planes"?"#planes":""),self.registration.scope).href;e.waitUntil(clients.openWindow(url));});
