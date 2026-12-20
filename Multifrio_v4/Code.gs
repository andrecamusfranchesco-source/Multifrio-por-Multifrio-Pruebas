/**
 * AGENDA DE TURNOS - Multifrío  (Google Apps Script)
 *
 * CÓMO INSTALARLO (10 minutos, gratis):
 * 1. Entrá a sheets.google.com y creá una planilla nueva (ej: "Turnos Multifrío").
 * 2. Menú Extensiones > Apps Script. Borrá lo que haya y pegá TODO este archivo.
 * 3. Cambiá CLAVE por una clave larga que solo sepa tu viejo (la usará para entrar a agenda.html).
 * 4. Tocá Implementar > Nueva implementación > tipo "Aplicación web".
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 * 5. Autorizá los permisos y copiá la URL que termina en /exec.
 * 6. Pegá esa URL en comun.js, en CONFIG.apiUrl, y volvé a subir los archivos.
 * Si cambiás este código, hacé Implementar > Administrar implementaciones > Editar > Nueva versión.
 */
const CLAVE = "CAMBIAR-ESTA-CLAVE"; // Reemplazar antes de implementar; nunca publicar este archivo en la web.
const EMAIL_ADMIN = "jonatancamus819@gmail.com";
function aviso_(tipo,id) {
  try { MailApp.sendEmail(EMAIL_ADMIN, "Multifrío: " + tipo, "Hay una nueva solicitud en tu agenda privada. Referencia: " + id + ". Abrí la aplicación Agenda Multifrío para gestionarla."); return true; }
  catch(e) { console.error("No se pudo enviar aviso: " + id); return false; }
}
function probarAvisos() { if (!aviso_("Prueba de notificaciones", "PRUEBA")) throw new Error("No se pudo enviar el correo"); }
const HORARIOS = ["8:00 a 10:00","10:00 a 12:00","14:00 a 16:00","16:00 a 18:00"];
const ZONA = "America/Argentina/Buenos_Aires";
function autorizado_(d) { return CLAVE !== "CAMBIAR-ESTA-CLAVE" && CLAVE.length >= 16 && d.clave === CLAVE; }
function fechaValida_(f, admin) {
  if (typeof f !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const dia = new Date(f + "T12:00:00Z");
  if (!Number.isFinite(dia.getTime()) || dia.toISOString().slice(0,10) !== f) return false;
  const hoy = Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd");
  const base = new Date(hoy + "T12:00:00Z");
  const distancia = (dia - base) / 86400000;
  return admin ? distancia >= 0 : distancia >= 1 && distancia <= 14 && dia.getUTCDay() !== 0;
}
const CONSULTAS = ["id","creado","nombre","telefono","mensaje","estado"];
function consultas_() { const ss=SpreadsheetApp.getActive(); let sh=ss.getSheetByName("Consultas"); if(!sh){sh=ss.insertSheet("Consultas");sh.getRange("A:F").setNumberFormat("@");sh.appendRow(CONSULTAS);sh.setFrozenRows(1);} return sh; }
function leerConsultas_(){return consultas_().getDataRange().getValues().slice(1).map(r=>Object.fromEntries(CONSULTAS.map((k,i)=>[k,String(r[i] ?? "")])));}
const HOJA = "Turnos";
const COLS = ["id","creado","fecha","horario","servicio","equipo","problema","direccion","nombre","telefono","pago","estado","importe"];

function hoja_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) {
    sh = ss.insertSheet(HOJA);
    sh.appendRow(COLS);
    sh.getRange("A:L").setNumberFormat("@");   // todo como texto (evita que las fechas se conviertan)
    sh.setFrozenRows(1);
  }
  return sh;
}
function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function filas_() {
  const v = hoja_().getDataRange().getValues();
  v.shift();
  return v.map(r => Object.fromEntries(COLS.map((k, i) => [k, String(r[i] ?? "")])));
}
function limpio_(s, n) { return String(s || "").trim().slice(0, n || 200).replace(/^[=+@\-]/, c => "'" + c); }

function doGet(e) {
  const p = e.parameter || {};
  if (p.action === "libres") {
    const ocupados = filas_()
      .filter(t => t.fecha === p.fecha && t.estado !== "Cancelado")
      .map(t => t.horario);
    return salida_({ ok: true, ocupados });          // solo horarios, sin datos personales
  }
  return salida_({ ok: false, error: "accion" });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return salida_({ ok: false, error: "datos" }); }
  if (!d || typeof d !== "object" || Array.isArray(d)) return salida_({ok:false,error:"datos"});
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return salida_({ok:false,error:"ocupado_servidor"});
  try {
    if (d.accion === "lista") return autorizado_(d) ? salida_({ok:true,turnos:filas_(),consultas:leerConsultas_()}) : salida_({ok:false,error:"clave"});
    if(d.accion === "consulta") {
      if(![d.nombre,d.telefono,d.mensaje].every(x=>typeof x==="string"&&x.trim()) || !/^[+\d ()-]{7,25}$/.test(d.telefono)) return salida_({ok:false,error:"datos"});
      if(leerConsultas_().filter(t=>t.telefono.replace(/\D/g,"")===d.telefono.replace(/\D/g,"")&&Date.now()-Date.parse(t.creado)<86400000).length>=3)return salida_({ok:false,error:"limite"});
      const id=Utilities.getUuid(); consultas_().appendRow([id,new Date().toISOString(),limpio_(d.nombre,80),limpio_(d.telefono,40),limpio_(d.mensaje,1000),"Nueva"]); SpreadsheetApp.flush(); lock.releaseLock(); return salida_({ok:true,id,aviso:aviso_("Nueva consulta",id)});
    }
    if(d.accion === "consultaEstado" || d.accion === "reprogramar" || d.accion === "importe") {
      if(!autorizado_(d))return salida_({ok:false,error:"clave"});
      const sh=d.accion==="consultaEstado"?consultas_():hoja_(), rows=sh.getDataRange().getValues(), i=rows.findIndex((r,j)=>j>0&&String(r[0])===d.id);
      if(i<1)return salida_({ok:false,error:"noexiste"});
      if(d.accion==="consultaEstado")sh.getRange(i+1,6).setValue("Respondida");
      else if(d.accion==="importe") {if(rows[i][11]!=="Terminado"||typeof d.importe!=="number"||!Number.isFinite(d.importe)||d.importe<0||d.importe>1e9)return salida_({ok:false,error:"datos"});sh.getRange(1,13).setValue("importe");sh.getRange(i+1,13).setValue(d.importe);}
      else {if(!["Pendiente","Confirmado"].includes(rows[i][11])||!fechaValida_(d.fecha,false)||!HORARIOS.includes(d.horario))return salida_({ok:false,error:"datos"});if(filas_().some(t=>t.id!==d.id&&t.fecha===d.fecha&&t.horario===d.horario&&t.estado!=="Cancelado"))return salida_({ok:false,error:"ocupado"});sh.getRange(i+1,3,1,2).setValues([[d.fecha,d.horario]]);sh.getRange(i+1,12).setValue("Pendiente");}
      return salida_({ok:true});
    }
    if (d.accion === "crear" || d.accion === "bloquear") {
      const admin = d.accion === "bloquear";
      if (admin && !autorizado_(d)) return salida_({ ok: false, error: "clave" });
      if (!fechaValida_(d.fecha, admin) || !HORARIOS.includes(d.horario)) return salida_({ ok: false, error: "datos" });
      if (!admin && (![d.nombre,d.telefono,d.direccion,d.servicio].every(x => typeof x === "string" && x.trim()) || !/^[+\d ()-]{7,25}$/.test(d.telefono) || d.telefono.replace(/\D/g, "").length < 7 || !["Efectivo","Transferencia"].includes(d.pago))) return salida_({ ok: false, error: "datos" });
      const registros = filas_();
      if (!admin && registros.filter(t => t.telefono.replace(/\D/g, "") === d.telefono.replace(/\D/g, "") && t.estado === "Pendiente" && Date.now()-Date.parse(t.creado)<86400000).length >= 3) return salida_({ok:false,error:"limite"});
      const ocupado = registros.some(t => t.fecha === d.fecha && t.horario === d.horario && t.estado !== "Cancelado");
      if (ocupado) return salida_({ ok: false, error: "ocupado" });
      const id = Utilities.getUuid().slice(0, 8);
      hoja_().appendRow([id, new Date().toISOString(), d.fecha, limpio_(d.horario, 30),
        admin ? "Horario bloqueado" : limpio_(d.servicio), limpio_(d.equipo), limpio_(d.problema, 500),
        limpio_(d.direccion), admin ? "—" : limpio_(d.nombre, 80), limpio_(d.telefono, 40),
        limpio_(d.pago, 20), admin ? "Confirmado" : "Pendiente"]);
      SpreadsheetApp.flush(); lock.releaseLock(); return salida_({ ok: true, id, aviso: admin ? false : aviso_("Nueva reserva",id) });
    }
    if (d.accion === "estado") {
      if (!autorizado_(d)) return salida_({ ok: false, error: "clave" });
      if (["Pendiente", "Confirmado", "Terminado", "Cancelado"].indexOf(d.estado) < 0) return salida_({ ok: false, error: "datos" });
      const sh = hoja_(), ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === d.id) {
          const celda = sh.getRange(i + 2, 12), actual = String(celda.getValue());
          const cambios = {Pendiente:["Confirmado","Cancelado"],Confirmado:["Terminado","Cancelado"]};
          if (actual === d.estado) return salida_({ok:true});
          if (!(cambios[actual] || []).includes(d.estado)) return salida_({ok:false,error:"estado"});
          celda.setValue(d.estado); return salida_({ ok: true });
        }
      }
      return salida_({ ok: false, error: "noexiste" });
    }
    return salida_({ ok: false, error: "accion" });
  } catch (err) { return salida_({ok:false,error:"servidor"}); } finally { if(lock.hasLock()) lock.releaseLock(); }
}
