/* ====== CONFIGURACIÓN: cambiá estos datos ====== */
const CONFIG={
  nombre:"Multifrío",
  whatsapp:"5493413759368", tel:"341 375-9368",   // WhatsApp principal: 54 9 + área + número
  whatsapp2:"5493415831747", tel2:"341 583-1747",
  email:"jonatancamus819@gmail.com",
  horarios:["8:00 a 10:00","10:00 a 12:00","14:00 a 16:00","16:00 a 18:00"],
  diasSinServicio:[0],                            // 0 = domingo: se trabaja de lunes a sábados
  diasAnticipacion:1,                             // los turnos se reservan desde mañana (0 = desde hoy)
  diasVisibles:14,                                // cuántos días hacia adelante se pueden elegir
  precios:{sin:150000,con:220000},                // instalación de aire
  cotizador:{                                     // COMPLETAR con los valores reales de tu viejo
    metrosIncluidos:3,                            // metros de cañería que incluye el precio base
    metroExtraSin:0,                              // precio por metro extra SIN materiales (0 = "a confirmar")
    metroExtraCon:0                               // precio por metro extra CON materiales (0 = "a confirmar")
  },
  alias:"",                                       // alias o CBU para transferencias (opcional)
  apiUrl:"https://script.google.com/macros/s/AKfycbxtM0EfMfeVkeFHC_0dLIuGlQJUYe7rfedeGCKYKnXl5nY2TJTb6ZDI6Wx0XAqPpa3v/exec"// URL de la agenda (ver Code.gs). Vacío = solo WhatsApp
};
/* =============================================== */
(function(){
  var r=document.documentElement,btns=document.querySelectorAll(".tema button"),
      mq=matchMedia("(prefers-color-scheme: dark)"),meta=document.querySelector("meta[name=theme-color]");
  function get(){try{return localStorage.getItem("tema")||"system"}catch(e){return"system"}}
  function aplicar(t){
    if(t==="system")r.removeAttribute("data-theme");else r.dataset.theme=t;
    btns.forEach(function(b){b.setAttribute("aria-pressed",b.dataset.t===t)});
    var oscuro=t==="dark"||(t==="system"&&mq.matches);
    if(meta)meta.content=oscuro?"#050D22":"#0A2F7D";
  }
  btns.forEach(function(b){b.onclick=function(){
    try{b.dataset.t==="system"?localStorage.removeItem("tema"):localStorage.setItem("tema",b.dataset.t)}catch(e){}
    aplicar(b.dataset.t)}});
  mq.addEventListener("change",function(){aplicar(get())});
  aplicar(get());
  if("serviceWorker" in navigator)addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
})();

// Nunca almacenar formularios privados ni reenviar escrituras al reconectar.
(function(){
 const aviso=document.createElement("div");
 aviso.setAttribute("role","status");
 aviso.style.cssText="position:sticky;top:0;z-index:999;background:#ffe4a0;color:#302000;padding:9px;text-align:center";
 document.body.prepend(aviso);
 function red(){
  aviso.hidden=navigator.onLine!==false;
  aviso.textContent=aviso.hidden?"":"Sin conexi\u00f3n. Los datos pueden estar desactualizados. Antes de repetir un env\u00edo, verific\u00e1 si se guard\u00f3.";
 }
 window.addEventListener("online",red);
 window.addEventListener("offline",red);
 red();
})();
function bloquesVisita(h,n,horarios){
 const i=horarios.indexOf(h);
 if(n===1)return [h];
 if(n===2&&(i===0||i===2))return horarios.slice(i,i+2);
 if(n===4&&i===0)return horarios.slice();
 return [];
}
function cargaVisita(cantidad,servicio){
 return cantidad===1?1:cantidad>=3||(cantidad>=2&&/instala/i.test(servicio))?4:2;
}
