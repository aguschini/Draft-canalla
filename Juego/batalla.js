// ===================== BATALLA DE DRAFT (online, sin premios) =====================
// Invitás a un amigo; cuando acepta, los dos arman un draft al mismo tiempo (3 minutos, solo los 11 titulares).
// Cuando se termina el tiempo o los dos tocan "¡Listo!", juegan un FATAL en vivo entre los dos equipos:
// 10 turnos alternados; el que ataca elige primero (queda oculto) y el otro elige quién defiende.
// Todo lo resuelve el servidor (supabase_batallas.sql). No da monedas ni cartas: es para divertirse.

let bat = null; // { id, row, lado, poll, tic, draft, subido, logVisto, ocupado }
const POLL_DRAFT = 2000, POLL_FATAL = 1200;

const rivalDe = (row, lado) => (lado === "de" ? row.para : row.de);
const nombreRival = () => (bat && amigosOnline[rivalDe(bat.row, bat.lado)] ? amigosOnline[rivalDe(bat.row, bat.lado)].apodo : "Tu rival");
const otroLado = (l) => (l === "de" ? "para" : "de");

async function invitarBatalla(amigoId) {
  try { abrirBatalla(await rpc("batalla_invitar", { p_amigo: amigoId })); }
  catch (e) { mensajeOnline(e.message, "error"); }
}
async function aceptarBatalla(id) {
  try { abrirBatalla(await rpc("batalla_aceptar", { p_id: id })); }
  catch (e) { mensajeOnline(e.message, "error"); cargarBatallasOnline().catch(() => {}); }
}

function abrirBatalla(row) {
  cerrarBatalla();
  bat = { id: row.id, row, lado: row.de === yoOnline() ? "de" : "para", poll: null, tic: null, draft: null, subido: false, logVisto: (row.log || []).length, ocupado: false };
  bat.recibido = Date.now();
  mostrarPantalla("pantalla-batalla");
  window.scrollTo(0, 0);
  dibujarBatalla();
  programarPoll();
  bat.tic = setInterval(tickBatalla, 500);
}
function cerrarBatalla() {
  if (bat) { clearTimeout(bat.poll); clearInterval(bat.tic); }
  bat = null;
}
function programarPoll() {
  if (!bat) return;
  clearTimeout(bat.poll);
  const fin = ["terminada", "cancelada"].includes(bat.row.estado);
  if (fin) return;
  bat.poll = setTimeout(async () => {
    if (!bat) return;
    try { actualizarRow(await rpc("batalla_ver", { p_id: bat.id })); } catch (e) {}
    programarPoll();
  }, bat.row.estado === "fatal" ? POLL_FATAL : POLL_DRAFT);
}
function actualizarRow(row) {
  if (!bat || !row) return;
  const antes = bat.row;
  bat.row = row; bat.recibido = Date.now();
  const cambio = row.version !== antes.version || row.estado !== antes.estado || row.atq_idx !== antes.atq_idx;
  if (cambio) dibujarBatalla();
  else if (row.estado === "draft") dibujarRelojBatalla();
}
// segundos que quedan de draft (los da el servidor; entre consultas se descuenta acá)
const quedanBatalla = () => (bat && bat.row.quedan != null ? Math.max(0, bat.row.quedan - Math.floor((Date.now() - bat.recibido) / 1000)) : null);

async function tickBatalla() {
  if (!bat) return;
  if (!$("#pantalla-batalla").classList.contains("activa")) return cerrarBatalla();
  if (bat.row.estado !== "draft") return;
  dibujarRelojBatalla();
  const q = quedanBatalla();
  // se terminó el tiempo: se completa lo que falte con jugadores al azar y se manda
  if (q === 0 && !bat.subido && !bat.ocupado) { bat.ocupado = true; await subirEquipoBatalla(true, true); bat.ocupado = false; }
  if (q === 0 && bat.subido && !bat.avanzando) {
    bat.avanzando = true;
    try { actualizarRow(await rpc("batalla_avanzar", { p_id: bat.id })); } catch (e) {}
    setTimeout(() => bat && (bat.avanzando = false), 1500);
  }
}

// ---------- draft de 3 minutos (solo titulares) ----------
function opcionesBatalla(rol) {
  const anterior = estado;
  estado = { usados: bat.draft.usados, puestos: bat.draft.puestos.map((p) => ({ grupo: "titular", rol: p.rol, jugador: p.jugador })) };
  try { return generarOpciones(rol); } finally { estado = anterior; }
}
function elegirFormacionBatalla(nombre) {
  bat.draft = { formacion: nombre, usados: new Set(), puestos: FORMACIONES[nombre].map(([rol, x, y]) => ({ rol, x, y, jugador: null, opciones: null })) };
  dibujarBatalla();
}
function completarAlAzar() {
  if (!bat.draft) elegirFormacionBatalla(bat.formaciones ? bat.formaciones[0] : Object.keys(FORMACIONES)[0]);
  bat.draft.puestos.forEach((p) => {
    if (p.jugador) return;
    const ops = p.opciones || opcionesBatalla(p.rol);
    const j = ops.find((o) => !bat.draft.usados.has(persona(o))) || ops[0];
    if (j) { p.jugador = j; bat.draft.usados.add(persona(j)); }
  });
}
function equipoParaSubir() {
  return bat.draft.puestos.map((p) => {
    const c = p.jugador, f = fatalDe(c);
    return { id: c.id || `${c.n}|${c.anio}`, n: c.n, rol: p.rol, val: c.val, anio: c.anio, p: c.p, q: c.q, promo: c.promo || null,
      icono: !!c.icono, version: c.version || null, heroe: !!c.heroe, atq: Math.max(1, f.atq), def: Math.max(1, f.def) };
  });
}
async function subirEquipoBatalla(listo, porTiempo = false) {
  if (porTiempo) completarAlAzar();
  if (!bat.draft || bat.draft.puestos.some((p) => !p.jugador)) return;
  try {
    actualizarRow(await rpc("batalla_subir", { p_id: bat.id, p_equipo: equipoParaSubir(), p_listo: listo }));
    bat.subido = true;
    if (porTiempo) notificar("⏱ ¡Tiempo! Se completó tu equipo con jugadores al azar");
    dibujarBatalla();
  } catch (e) { notificar(e.message, 3500); }
}

function dibujarRelojBatalla() {
  const el = $("#bat-reloj"); if (!el) return;
  const q = quedanBatalla() ?? 0;
  el.textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`;
  el.classList.toggle("urgente", q <= 30);
}

function fichaBatalla(p, i, activa) {
  if (!p.jugador) return `<button class="ficha vacia en-cancha" data-bi="${i}" style="left:${p.x}%;top:${p.y}%"${activa ? "" : " disabled"}><span class="ficha-mas">+</span><span class="ficha-rol">${p.rol}</span></button>`;
  const j = p.jugador;
  return `<div class="ficha llena en-cancha nivel-${nivelCarta(j)}" style="left:${p.x}%;top:${p.y}%" title="${esc(j.n)}"><span class="ficha-val">${j.val}</span>
    <span class="ficha-nombre">${esc(apellido(j.n))}</span><span class="ficha-pie"><span class="ficha-rol">${p.rol}</span><span class="ficha-anio">${String(j.anio).slice(2)}</span></span>${selloEspecial(j)}</div>`;
}

function dibujarDraftBatalla(cont) {
  const r = bat.row, rivalListo = r["listo_" + otroLado(bat.lado)];
  const cab = `<div class="bat-cabecera"><div><small>Tiempo</small><b id="bat-reloj" class="bat-reloj">3:00</b></div>
    <div class="bat-rival"><small>${esc(nombreRival())}</small><b>${rivalListo ? "✓ Listo" : "Armando…"}</b></div></div>`;
  if (!bat.draft) {
    bat.formaciones = bat.formaciones || mezclar(Object.keys(FORMACIONES)).slice(0, 3);
    cont.innerHTML = `${cab}<h3 class="bat-sub">Elegí tu formación</h3><div class="bat-formaciones">${bat.formaciones.map((f) => `<button class="tarjeta-formacion" data-form="${esc(f)}">
      <div class="mini-cancha">${FORMACIONES[f].map(([rol, x, y]) => `<span style="left:${x}%;top:${y}%">${rol}</span>`).join("")}</div><strong>${esc(f)}</strong></button>`).join("")}</div>`;
    cont.querySelectorAll("[data-form]").forEach((b) => (b.onclick = () => elegirFormacionBatalla(b.dataset.form)));
    dibujarRelojBatalla();
    return;
  }
  const d = bat.draft, hechos = d.puestos.filter((p) => p.jugador).length;
  const media = hechos ? Math.round(d.puestos.filter((p) => p.jugador).reduce((s, p) => s + p.jugador.val, 0) / hechos) : "–";
  cont.innerHTML = `${cab}
    <div class="col-cancha bat-cancha"><div class="cancha"><div class="lineas"><div class="mitad"></div><div class="circulo"></div><div class="area arriba"></div><div class="area abajo"></div></div>
      <div>${d.puestos.map((p, i) => fichaBatalla(p, i, !bat.subido)).join("")}</div></div></div>
    <p class="bat-info">${esc(d.formacion)} · ${hechos}/11 · Media ${media}</p>
    ${bat.subido ? `<p class="bat-espera">✓ Equipo enviado. ${rivalListo ? "Arrancando…" : `Esperando a ${esc(nombreRival())} (o que termine el tiempo)…`}</p>`
      : `<div class="acciones"><button class="btn principal" id="bat-listo" ${hechos === 11 ? "" : "disabled"}>¡Listo!</button></div>
         <p class="online-nota bat-nota">Si se termina el tiempo, los puestos vacíos se completan al azar. En el Fatal solo cuentan ataque ⚔ y defensa 🛡.</p>`}
    <div class="bat-opciones" id="bat-opciones" hidden></div>`;
  cont.querySelectorAll("[data-bi]").forEach((b) => (b.onclick = () => abrirOpcionesBatalla(+b.dataset.bi)));
  if ($("#bat-listo")) $("#bat-listo").onclick = () => subirEquipoBatalla(true);
  dibujarRelojBatalla();
}
function abrirOpcionesBatalla(i) {
  const p = bat.draft.puestos[i];
  if (!p.opciones) p.opciones = opcionesBatalla(p.rol);
  const caja = $("#bat-opciones");
  caja.hidden = false;
  caja.innerHTML = `<div class="modal-cabecera"><h2>Elegí tu ${p.rol}</h2><button class="cerrar" id="bat-op-cerrar">×</button></div>
    <div class="opciones">${p.opciones.map((op, k) => `<button class="carta nivel-${nivelCarta(op)}" data-k="${k}">${cartaHTML(op, p.rol)}${fatalHTML(op)}</button>`).join("")}</div>`;
  caja.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
    const op = p.opciones[+b.dataset.k];
    p.jugador = op; bat.draft.usados.add(persona(op));
    dibujarBatalla();
  }));
  $("#bat-op-cerrar").onclick = () => (caja.hidden = true);
  caja.scrollIntoView({ block: "start" });
}

// ---------- Fatal en vivo ----------
const cartaDeEquipo = (e) => ({ ...(CARTA_POR_ID[e.id] || {}), ...e });
function cartaBatHTML(e, clase = "", attrs = "") {
  const c = cartaDeEquipo(e);
  return `<div class="fatal-item ${clase}" ${attrs}><div class="carta chica fatal-carta nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>
    <span class="fatal-stats"><b class="f-atq">⚔ ${e.atq}</b><b class="f-def">🛡 ${e.def}</b></span></div>`;
}
async function jugarBatalla(i) {
  if (bat.ocupado) return;
  bat.ocupado = true;
  try { actualizarRow(await rpc("batalla_jugar", { p_id: bat.id, p_idx: i })); }
  catch (e) { notificar(e.message, 3000); }
  bat.ocupado = false;
}
function dibujarFatalBatalla(cont) {
  const r = bat.row, yo = bat.lado, el = otroLado(yo);
  const mio = r["equipo_" + yo] || [], suyo = r["equipo_" + el] || [];
  const usadosYo = r["usados_" + yo] || [], usadosEl = r["usados_" + el] || [];
  const ataca = (r.ronda % 2 === 0) === (r.empieza === "de") ? "de" : "para";
  const yoAtaco = ataca === yo, fin = r.estado === "terminada";
  const u = (r.log || [])[0];
  const nuevo = (r.log || []).length > bat.logVisto;
  bat.logVisto = (r.log || []).length;
  let duelo = "";
  if (u) {
    const atk = (u.ataca === "de" ? r.equipo_de : r.equipo_para)[u.ai], def = (u.ataca === "de" ? r.equipo_para : r.equipo_de)[u.di];
    const mioAtq = u.ataca === yo;
    duelo = `<div class="fatal-duelo ${u.gol ? (mioAtq ? "gol-mio" : "gol-rival") : "atajado"}${nuevo ? " recien" : ""}">
      ${cartaBatHTML(atk, "mini")}<div class="fatal-vs"><b>${u.fa}</b><span>vs</span><b>${u.fd}</b>
      <strong>${u.gol ? (mioAtq ? "¡GOOOL!" : `Gol de ${esc(nombreRival())}`) : mioAtq ? "Atajado" : "¡Bien defendido!"}</strong></div>${cartaBatHTML(def, "mini")}</div>`;
  }
  let centro = "", puedoJugar = false;
  if (fin) {
    const gane = r.ganador === yo;
    const pen = r.penales ? `<p class="fatal-pen">Penales: <b>${r.penales[yo]} - ${r.penales[el]}</b> ${r.penales.serie.map(([a, b]) => { const [m, s] = yo === "de" ? [a, b] : [b, a]; return `<span>${m ? "⚽" : "❌"}${s ? "⚽" : "❌"}</span>`; }).join("")}</p>` : "";
    centro = `${duelo}<div class="fatal-final ${gane ? "gane" : "perdi"}"><h3>${gane ? "¡Ganaste la batalla!" : "Perdiste la batalla"} ${r["goles_" + yo]} - ${r["goles_" + el]}</h3>
      ${r.motivo === "Abandono" ? `<p>${gane ? `${esc(nombreRival())} abandonó` : "Abandonaste"}.</p>` : ""}${pen}
      <div class="acciones"><button class="btn principal" id="bat-revancha">⚔ Revancha</button><button class="btn" id="bat-volver">Volver</button></div></div>`;
  } else if (yoAtaco && r.atq_idx == null) {
    centro = `${duelo}<p class="fatal-turno ataco">⚔ Te toca ATACAR: elegí una carta</p>`; puedoJugar = true;
  } else if (yoAtaco) {
    centro = `${duelo}<p class="fatal-turno espera">Atacás con <b>${esc(apellido(mio[r.atq_idx].n))}</b> (⚔ ${mio[r.atq_idx].atq}). Esperando que ${esc(nombreRival())} defienda…</p>`;
  } else if (r.atq_idx == null) {
    centro = `${duelo}<p class="fatal-turno espera">${esc(nombreRival())} está eligiendo con quién atacar…</p>`;
  } else {
    centro = `${duelo}<div class="fatal-ataque-rival"><p class="fatal-turno defiendo">🛡 ¡Te ataca ${esc(nombreRival())}! Elegí quién defiende</p>
      <div class="fatal-item grande"><div class="carta chica fatal-oculta"><span class="fatal-oculta-signo">?</span></div><span class="fatal-stats"><b class="f-atq">⚔ ??</b></span></div></div>`;
    puedoJugar = true;
  }
  cont.innerHTML = `<div class="fatal-marcador">
      <div><small>Vos</small><b>${r["goles_" + yo]}</b></div>
      <div class="fatal-info"><small>⚔ Batalla de draft</small><span>Turno ${Math.min(r.ronda + 1, 10)} de 10</span></div>
      <div><small>${esc(nombreRival())}</small><b>${r["goles_" + el]}</b></div></div>
    <div class="fatal-rival-mano">${suyo.map((c, i) => `<span class="fatal-ficha-rival${usadosEl.includes(i) ? " usada" : ""}" title="${esc(c.n)}">${c.rol}</span>`).join("")}</div>
    <div class="fatal-centro">${centro}</div>
    <h3 class="fatal-sub">Tu equipo <small>(${usadosYo.length}/11 usadas)</small></h3>
    <div class="fatal-mano${puedoJugar ? " puede" : ""}">${mio.map((c, i) => cartaBatHTML(c, usadosYo.includes(i) || r.atq_idx === i && yoAtaco ? "usada" : "", `data-i="${i}"`)).join("")}</div>
    ${fin ? "" : `<div class="acciones"><button class="btn chico" id="bat-abandonar">Abandonar</button></div>`}`;
  if (puedoJugar) cont.querySelectorAll(".fatal-mano .fatal-item:not(.usada)").forEach((x) => (x.onclick = () => jugarBatalla(+x.dataset.i)));
  if ($("#bat-abandonar")) $("#bat-abandonar").onclick = async () => {
    if (!(await confirmar("Si abandonás, gana tu rival.", { titulo: "¿Abandonar la batalla?", si: "Abandonar", peligro: true }))) return;
    try { actualizarRow(await rpc("batalla_cancelar", { p_id: bat.id })); } catch (e) { notificar(e.message); }
  };
  if ($("#bat-revancha")) $("#bat-revancha").onclick = () => invitarBatalla(rivalDe(r, yo));
  if ($("#bat-volver")) $("#bat-volver").onclick = () => { cerrarBatalla(); abrirOnline(); };
}

function dibujarBatalla() {
  if (!bat) return;
  const cont = $("#batalla-contenido"), r = bat.row;
  if (r.estado === "invitada") {
    const soyInvitado = bat.lado === "para";
    cont.innerHTML = `<div class="online-caja bat-invitacion"><h3>⚔ Batalla de draft ${soyInvitado ? `contra ${esc(nombreRival())}` : ""}</h3>
      <p>${soyInvitado ? `${esc(nombreRival())} te desafió. Tienen 3 minutos para armar un draft y después juegan un Fatal en vivo.` : `Esperando que <b>${esc(nombreRival())}</b> acepte… (la invitación dura 15 minutos)`}</p>
      <div class="acciones">${soyInvitado ? `<button class="btn principal" id="bat-aceptar">Aceptar</button><button class="btn" id="bat-rechazar">Rechazar</button>` : `<button class="btn" id="bat-rechazar">Cancelar invitación</button>`}</div>
      <p class="online-nota">Sin premios: es para divertirse. Solo cuentan los 11 titulares.</p></div>`;
    if ($("#bat-aceptar")) $("#bat-aceptar").onclick = async () => { try { actualizarRow(await rpc("batalla_aceptar", { p_id: bat.id })); programarPoll(); } catch (e) { notificar(e.message); } };
    $("#bat-rechazar").onclick = async () => { try { await rpc("batalla_cancelar", { p_id: bat.id }); } catch (e) {} cerrarBatalla(); abrirOnline(); };
    return;
  }
  if (r.estado === "cancelada") {
    cont.innerHTML = `<div class="online-caja"><h3>Batalla cancelada</h3><p>${esc(r.motivo || "")}</p><div class="acciones"><button class="btn principal" id="bat-volver">Volver</button></div></div>`;
    $("#bat-volver").onclick = () => { cerrarBatalla(); abrirOnline(); };
    return;
  }
  if (r.estado === "draft") return dibujarDraftBatalla(cont);
  if (r.estado === "fatal" && !bat.avisoFatal) { bat.avisoFatal = true; notificar(r.empieza === bat.lado ? "⚔ ¡Arranca el Fatal! Atacás primero" : "⚔ ¡Arranca el Fatal! Ataca primero tu rival"); }
  dibujarFatalBatalla(cont);
  programarPoll();
}

// ---------- invitaciones (en la pantalla de amigos) ----------
async function cargarBatallasOnline() {
  const cont = $("#online-batallas"); if (!cont) return;
  const yo = yoOnline();
  const lista = await sbFetch(`/rest/v1/batallas?select=*&or=(de.eq.${yo},para.eq.${yo})&estado=in.(invitada,draft,fatal)&order=creado.desc&limit=10`);
  const vivas = lista.filter((b) => b.estado !== "invitada" || Date.now() - new Date(b.creado).getTime() < 15 * 60000);
  const nombre = (b) => { const o = b.de === yo ? b.para : b.de; return amigosOnline[o] ? amigosOnline[o].apodo : "Amigo"; };
  cont.innerHTML = vivas.length ? vivas.map((b) => {
    const recibida = b.estado === "invitada" && b.para === yo;
    return `<div class="online-amigo"><div><b>${recibida ? "📩 " : ""}${esc(nombre(b))}</b><small>${b.estado === "invitada" ? (recibida ? "Te desafió" : "Esperando que acepte") : b.estado === "draft" ? "Armando el draft" : "Jugando el Fatal"}</small></div>
      <div class="online-botones">${recibida ? `<button class="btn chico principal" data-aceptar="${b.id}">Aceptar</button><button class="btn chico" data-rechazar="${b.id}">✕</button>`
        : `<button class="btn chico principal" data-volver="${b.id}">Ir</button>`}</div></div>`;
  }).join("") : "<small>No tenés batallas. Tocá «⚔ Batalla» en un amigo para desafiarlo.</small>";
  cont.querySelectorAll("[data-aceptar]").forEach((x) => (x.onclick = () => aceptarBatalla(x.dataset.aceptar)));
  cont.querySelectorAll("[data-rechazar]").forEach((x) => (x.onclick = async () => { try { await rpc("batalla_cancelar", { p_id: x.dataset.rechazar }); } catch (e) {} cargarBatallasOnline(); }));
  cont.querySelectorAll("[data-volver]").forEach((x) => (x.onclick = async () => { try { abrirBatalla(await rpc("batalla_ver", { p_id: x.dataset.volver })); } catch (e) { mensajeOnline(e.message, "error"); } }));
  return vivas;
}

// aviso de desafíos nuevos aunque estés en otra pantalla (si estás conectado)
let batallasAvisadas = new Set();
async function revisarDesafios() {
  if (!online.sesion || !online.perfil || bat) return;
  try {
    const yo = yoOnline();
    const l = await sbFetch(`/rest/v1/batallas?select=id,de,creado&para=eq.${yo}&estado=eq.invitada&order=creado.desc&limit=5`);
    l.filter((b) => !batallasAvisadas.has(b.id) && Date.now() - new Date(b.creado).getTime() < 15 * 60000).forEach((b) => {
      batallasAvisadas.add(b.id);
      notificar("⚔ ¡Te desafiaron a una Batalla de draft! Entrá a «Amigos y tradeos»", 4500);
    });
    if ($("#pantalla-online").classList.contains("activa")) cargarBatallasOnline().catch(() => {});
  } catch (e) {}
}
setInterval(revisarDesafios, 8000);
