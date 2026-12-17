// ===================== ONLINE: AMIGOS Y TRADEOS (Supabase) =====================
// Habla directo con la API de Supabase (sin librerías): cuenta sin registro (apodo), código de amigo,
// colección en la nube (para validar los tradeos) y la mesa de tradeo.
// Reglas de tradeo (también las revisa el servidor): solo cartas repetidas, sin evoluciones ni copias ganadas
// en el Modo Historia u objetivos, sin monedas, hasta 3 cartas por lado, Listo + Confirmar de los dos.

const SB_URL = "https://ksbaqwygbihcnausiabk.supabase.co";
const SB_KEY = "sb_publishable_XVk3gEx7q2d3c8yUnscsvw_FUn3Ujxe"; // clave pública: se puede tener en el juego
const CLAVE_ONLINE = "draftCanalla.online.v1";
const CLAVE_TRADEOS_APLICADOS = "draftCanalla.tradeosAplicados.v1";
const MAX_CARTAS_TRADEO = 3;
const MAX_WISHLIST = 40;

// ---------- wishlist (se guarda en la colección y se sube a la nube para que la vean tus amigos) ----------
const miWishlist = () => (Array.isArray(coleccion.wishlist) ? coleccion.wishlist : (coleccion.wishlist = []));
const enWishlist = (id) => miWishlist().includes(id);
function alternarWishlist(id) {
  const w = miWishlist();
  if (w.includes(id)) coleccion.wishlist = w.filter((x) => x !== id);
  else { if (w.length >= MAX_WISHLIST) return avisar(`La wishlist tiene un máximo de ${MAX_WISHLIST} cartas.`, { titulo: "Wishlist llena" }), false; w.push(id); }
  guardarColeccion();
  if (online.sesion && online.perfil) sincronizarColeccion().catch(() => {});
  return true;
}

let online = cargarOnline(); // { sesion: {access_token, refresh_token, expira, uid}, perfil: {apodo, codigo} }
let mesa = null;             // tradeo abierto en pantalla: { t, amigo, timer, conteo }

function cargarOnline() { try { return JSON.parse(localStorage.getItem(CLAVE_ONLINE)) || {}; } catch (e) { return {}; } }
function guardarOnline() { try { localStorage.setItem(CLAVE_ONLINE, JSON.stringify(online)); } catch (e) {} }
const yoOnline = () => (online.sesion ? online.sesion.uid : null);

// ---------- API ----------
class ErrorOnline extends Error {}
async function sbFetch(ruta, { metodo = "GET", cuerpo, auth = true, prefer } = {}) {
  const h = { apikey: SB_KEY, "Content-Type": "application/json" };
  if (auth) { await asegurarSesion(); h.Authorization = `Bearer ${online.sesion.access_token}`; }
  if (prefer) h.Prefer = prefer;
  let r;
  try { r = await fetch(SB_URL + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }); }
  catch (e) { throw new ErrorOnline("Sin conexión. Revisá tu internet y probá de nuevo."); }
  const txt = await r.text();
  let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
  if (!r.ok) {
    const msj = (data && (data.message || data.msg || data.error_description || data.error)) || `Error ${r.status}`;
    throw new ErrorOnline(String(msj));
  }
  return data;
}
function guardarSesion(d) {
  online.sesion = { access_token: d.access_token, refresh_token: d.refresh_token, expira: Date.now() + (d.expires_in || 3600) * 1000, uid: d.user ? d.user.id : yoOnline() };
  guardarOnline();
}
async function asegurarSesion() {
  if (!online.sesion) throw new ErrorOnline("No estás conectado");
  if (Date.now() < online.sesion.expira - 60000) return;
  const d = await sbFetch("/auth/v1/token?grant_type=refresh_token", { metodo: "POST", cuerpo: { refresh_token: online.sesion.refresh_token }, auth: false });
  guardarSesion(d);
}
const rpc = (fn, args = {}) => sbFetch(`/rest/v1/rpc/${fn}`, { metodo: "POST", cuerpo: args });

// ---------- cuenta ----------
async function conectarOnline(apodo) {
  if (!online.sesion) guardarSesion(await sbFetch("/auth/v1/signup", { metodo: "POST", cuerpo: { data: {} }, auth: false }));
  const p = await rpc("crear_perfil", { p_apodo: apodo, p_escudo: typeof perfil !== "undefined" && perfil.escudo ? perfil.escudo : null });
  online.perfil = { apodo: p.apodo, codigo: p.codigo };
  guardarOnline();
  await sincronizarColeccion();
}

// ---------- colección en la nube ----------
// copias que no se pueden tradear: las ganadas en el Modo Historia u objetivos (coleccion.bloqueadas) y las evoluciones
const esEvoId = (id) => /\|Evo /.test(id);
function copiasTradeables(id) {
  if (esEvoId(id)) return 0;
  if (typeof cartaEnEvo === "function" && cartaEnEvo(id)) return 0;
  const n = coleccion.cartas[id] || 0, b = (coleccion.bloqueadas || {})[id] || 0;
  return Math.max(0, n - 1 - b);
}
function leerAplicados() { try { return JSON.parse(localStorage.getItem(CLAVE_TRADEOS_APLICADOS)) || []; } catch (e) { return []; } }
// aplica en este celular los tradeos que el servidor ya hizo (una sola vez cada uno)
async function aplicarTradeosHechos() {
  const yo = yoOnline();
  const hechos = await sbFetch(`/rest/v1/tradeos?select=*&estado=eq.hecho&or=(de.eq.${yo},para.eq.${yo})&order=actualizado.desc&limit=50`);
  const aplicados = new Set(leerAplicados());
  const nuevos = [];
  hechos.filter((t) => !aplicados.has(t.id)).forEach((t) => {
    const doy = t.de === yo ? t.cartas_de : t.cartas_para, recibo = t.de === yo ? t.cartas_para : t.cartas_de;
    doy.forEach((id) => { coleccion.cartas[id] = Math.max(0, (coleccion.cartas[id] || 0) - 1); if (!coleccion.cartas[id]) delete coleccion.cartas[id]; });
    recibo.forEach((id) => { coleccion.cartas[id] = (coleccion.cartas[id] || 0) + 1; });
    coleccion.wishlist = miWishlist().filter((id) => !recibo.includes(id)); // lo que te llegó sale de tu wishlist
    aplicados.add(t.id);
    nuevos.push(t);
  });
  if (nuevos.length) {
    guardarColeccion();
    try { localStorage.setItem(CLAVE_TRADEOS_APLICADOS, JSON.stringify([...aplicados].slice(-300))); } catch (e) {}
  }
  return nuevos;
}
async function sincronizarColeccion() {
  const nuevos = await aplicarTradeosHechos();
  const bloq = {};
  Object.entries(coleccion.bloqueadas || {}).forEach(([id, n]) => { if (n > 0 && coleccion.cartas[id]) bloq[id] = n; });
  // las cartas en evolución se mandan como bloqueadas para que el servidor tampoco las deje tradear
  if (typeof evos !== "undefined") evos.activas.forEach((a) => { if (coleccion.cartas[a.carta]) bloq[a.carta] = coleccion.cartas[a.carta]; });
  const club = typeof equipo !== "undefined" ? { formacion: equipo.formacion, titulares: equipo.titulares } : null;
  await sbFetch("/rest/v1/colecciones?on_conflict=user_id", { metodo: "POST", prefer: "resolution=merge-duplicates,return=minimal",
    cuerpo: { user_id: yoOnline(), cartas: coleccion.cartas, bloqueadas: bloq, club, deseadas: miWishlist().slice(0, MAX_WISHLIST), actualizado: new Date().toISOString() } });
  return nuevos;
}

// ---------- pantalla principal ----------
async function abrirOnline() {
  mostrarPantalla("pantalla-online");
  window.scrollTo(0, 0);
  cerrarMesa();
  await dibujarOnline();
}
function mensajeOnline(txt, tipo = "") { const m = $("#online-msj"); if (m) { m.textContent = txt; m.className = "online-msj " + tipo; } }

async function dibujarOnline() {
  const cont = $("#online-contenido");
  if (!online.sesion || !online.perfil) {
    cont.innerHTML = `<div class="online-caja">
      <p>Conectate para agregar amigos y <b>tradear cartas repetidas</b>. No hace falta mail ni contraseña: solo elegí un apodo.</p>
      <label class="online-campo">Tu apodo <input id="online-apodo" maxlength="20" placeholder="Ej: Agus Canalla" value="${esc(online.perfil ? online.perfil.apodo : typeof perfil !== "undefined" ? perfil.nombre || "" : "")}"></label>
      <button class="btn principal" id="online-conectar">Conectarme</button>
      <small class="online-nota">Tu cuenta queda guardada en este celular. Si borrás los datos del navegador, se pierde el acceso online (tu colección del juego no cambia).</small>
      <p class="online-msj" id="online-msj"></p></div>`;
    $("#online-conectar").onclick = async () => {
      const ap = $("#online-apodo").value.trim();
      if (ap.length < 2) return mensajeOnline("El apodo tiene que tener al menos 2 letras.", "error");
      $("#online-conectar").disabled = true; mensajeOnline("Conectando…");
      try { await conectarOnline(ap); await dibujarOnline(); }
      catch (e) { mensajeOnline(e.message, "error"); $("#online-conectar").disabled = false; }
    };
    return;
  }
  cont.innerHTML = `<div class="online-caja online-yo">
      <div><small>Conectado como</small><b>${esc(online.perfil.apodo)}</b></div>
      <div class="online-codigo"><small>Tu código de amigo</small><b id="online-mi-codigo">${esc(online.perfil.codigo)}</b>
        <button class="btn chico" id="online-copiar">Copiar</button></div>
    </div>
    <p class="online-msj" id="online-msj">Cargando…</p>
    <div class="online-caja">
      <h3>➕ Agregar amigo</h3>
      <div class="online-fila"><input id="online-cod-amigo" placeholder="CANALLA-0000" maxlength="12"><button class="btn" id="online-agregar">Agregar</button></div>
    </div>
    <div class="online-caja"><h3>🎯 Mi wishlist <small id="wish-cuenta"></small></h3>
      <p class="online-nota">Las cartas que querés conseguir. Tus amigos las ven al tradear con vos. También podés agregar desde la ficha de cualquier carta.</p>
      <input id="wish-buscar" class="online-input" placeholder="Buscar jugador para agregar…">
      <div class="wish-resultados" id="wish-resultados"></div>
      <div class="wish-lista" id="wish-lista"></div></div>
    <div class="online-caja bat-caja"><h3>⚔ Batallas de draft</h3><div id="online-batallas"><small>…</small></div></div>
    <div class="online-caja"><h3>🤝 Tradeos abiertos</h3><div id="online-tradeos"><small>…</small></div></div>
    <div class="online-caja"><h3>👥 Amigos</h3><div id="online-amigos"><small>…</small></div></div>
    <div class="online-caja"><h3>📜 Últimos tradeos</h3><div id="online-historial"><small>…</small></div></div>`;
  $("#online-copiar").onclick = () => { try { navigator.clipboard.writeText(online.perfil.codigo); mensajeOnline("Código copiado ✓", "ok"); } catch (e) {} };
  $("#online-agregar").onclick = async () => {
    const cod = $("#online-cod-amigo").value.trim().toUpperCase();
    if (!/^CANALLA-\d{4}$/.test(cod)) return mensajeOnline("El código es tipo CANALLA-1234.", "error");
    try { const p = await rpc("agregar_amigo", { p_codigo: cod }); mensajeOnline(`¡${p.apodo} ya es tu amigo!`, "ok"); $("#online-cod-amigo").value = ""; await cargarListasOnline(); }
    catch (e) { mensajeOnline(e.message, "error"); }
  };
  dibujarWishlist();
  $("#wish-buscar").oninput = () => {
    const q = $("#wish-buscar").value.trim().toLowerCase();
    const res = q.length < 2 ? [] : CARTAS.filter((c) => !esEvoId(c.id) && (c.n.toLowerCase().includes(q) || String(c.anio) === q)).sort((a, b) => b.val - a.val).slice(0, 24);
    $("#wish-resultados").innerHTML = res.map((c) => `<button class="wish-opcion${enWishlist(c.id) ? " ya" : ""}" data-id="${esc(c.id)}">
      <b>${c.val}</b><span>${esc(c.n)}<small>${esc(c.icono ? `Ícono ${c.version}` : c.heroe ? `Héroe ${c.anio}` : c.etiqueta || c.anio)}${coleccion.cartas[c.id] ? " · la tenés" : ""}</small></span><i>${enWishlist(c.id) ? "✓" : "+"}</i></button>`).join("");
    $("#wish-resultados").querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { if (alternarWishlist(b.dataset.id) !== false) { $("#wish-buscar").oninput(); dibujarWishlist(); } }));
  };
  try {
    const nuevos = await sincronizarColeccion();
    mensajeOnline(nuevos.length ? `Se aplicaron ${nuevos.length} ${nuevos.length === 1 ? "tradeo" : "tradeos"} a tu colección ✓` : "", nuevos.length ? "ok" : "");
    await cargarListasOnline();
  } catch (e) { mensajeOnline(e.message, "error"); }
}

function dibujarWishlist() {
  const cont = $("#wish-lista"); if (!cont) return;
  const w = miWishlist().map((id) => CARTA_POR_ID[id]).filter(Boolean);
  $("#wish-cuenta").textContent = `${w.length}/${MAX_WISHLIST}`;
  cont.innerHTML = w.length ? w.map((c) => `<div class="wish-carta"><div class="carta chica nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>
    <button class="tradeo-sacar" data-quitar-wish="${esc(c.id)}" aria-label="Quitar">✕</button></div>`).join("") : `<small class="online-nota">Todavía no agregaste cartas.</small>`;
  cont.querySelectorAll("[data-quitar-wish]").forEach((b) => (b.onclick = () => { alternarWishlist(b.dataset.quitarWish); dibujarWishlist(); }));
}

let amigosOnline = {};
async function cargarListasOnline() {
  const yo = yoOnline();
  const rel = await sbFetch(`/rest/v1/amigos?select=amigo_id&user_id=eq.${yo}`);
  const ids = rel.map((r) => r.amigo_id);
  const perfiles = ids.length ? await sbFetch(`/rest/v1/perfiles?select=id,apodo,codigo&id=in.(${ids.join(",")})&order=apodo`) : [];
  amigosOnline = Object.fromEntries(perfiles.map((p) => [p.id, p]));
  $("#online-amigos").innerHTML = perfiles.length ? perfiles.map((p) => `<div class="online-amigo">
      <div><b>${esc(p.apodo)}</b><small>${esc(p.codigo)}</small></div>
      <div class="online-botones"><button class="btn chico principal" data-tradear="${p.id}">🤝 Tradear</button>
      <button class="btn chico bat-boton" data-batalla="${p.id}">⚔ Batalla</button>
      <button class="btn chico" data-quitar="${p.id}" title="Quitar amigo">✕</button></div></div>`).join("")
    : `<small>Todavía no agregaste amigos. Pasales tu código <b>${esc(online.perfil.codigo)}</b>.</small>`;
  $("#online-amigos").querySelectorAll("[data-tradear]").forEach((b) => (b.onclick = async () => {
    try { const t = await rpc("tradeo_crear", { p_amigo: b.dataset.tradear }); abrirMesa(t); } catch (e) { mensajeOnline(e.message, "error"); }
  }));
  $("#online-amigos").querySelectorAll("[data-batalla]").forEach((b) => (b.onclick = () => invitarBatalla(b.dataset.batalla)));
  if (typeof cargarBatallasOnline === "function") cargarBatallasOnline().catch(() => {});
  $("#online-amigos").querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = async () => {
    const p = amigosOnline[b.dataset.quitar];
    if (!(await confirmar(`Se cancelan los tradeos abiertos con ${p.apodo}.`, { titulo: `¿Quitar a ${p.apodo}?`, si: "Quitar" }))) return;
    try { await rpc("quitar_amigo", { p_amigo: p.id }); await cargarListasOnline(); } catch (e) { mensajeOnline(e.message, "error"); }
  }));
  const todos = await sbFetch(`/rest/v1/tradeos?select=*&or=(de.eq.${yo},para.eq.${yo})&order=actualizado.desc&limit=30`);
  const nombre = (t) => { const o = t.de === yo ? t.para : t.de; return amigosOnline[o] ? amigosOnline[o].apodo : "Ex amigo"; };
  const abiertos = todos.filter((t) => t.estado === "abierto");
  $("#online-tradeos").innerHTML = abiertos.length ? abiertos.map((t) => {
    const doy = t.de === yo ? t.cartas_de : t.cartas_para, recibo = t.de === yo ? t.cartas_para : t.cartas_de;
    const listoYo = t.de === yo ? t.listo_de : t.listo_para, listoEl = t.de === yo ? t.listo_para : t.listo_de;
    return `<button class="online-tradeo" data-abrir="${t.id}"><b>Con ${esc(nombre(t))}</b>
      <small>Das ${doy.length} · Recibís ${recibo.length}${listoEl && !listoYo ? " · <em>¡te está esperando!</em>" : ""}</small></button>`;
  }).join("") : "<small>No tenés tradeos abiertos. Tocá «Tradear» en un amigo.</small>";
  $("#online-tradeos").querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = () => abrirMesa(abiertos.find((t) => t.id === b.dataset.abrir))));
  const viejos = todos.filter((t) => t.estado !== "abierto").slice(0, 10);
  $("#online-historial").innerHTML = viejos.length ? viejos.map((t) => {
    const doy = t.de === yo ? t.cartas_de : t.cartas_para, recibo = t.de === yo ? t.cartas_para : t.cartas_de;
    const ap = (l) => l.map((id) => (CARTA_POR_ID[id] ? apellido(CARTA_POR_ID[id].n) + " " + CARTA_POR_ID[id].val : id)).join(", ") || "—";
    return `<div class="online-hist ${t.estado}"><b>${t.estado === "hecho" ? "✓" : "✕"} ${esc(nombre(t))}</b>
      <small>${t.estado === "hecho" ? `Diste: ${esc(ap(doy))} · Recibiste: ${esc(ap(recibo))}` : esc(t.motivo || "Cancelado")}</small></div>`;
  }).join("") : "<small>Todavía no hiciste tradeos.</small>";
}

// ---------- mesa de tradeo ----------
function cerrarMesa() {
  if (mesa) { clearInterval(mesa.timer); clearInterval(mesa.conteo); }
  mesa = null;
  const m = $("#modal-tradeo"); if (m) m.classList.remove("abierto");
}
function abrirMesa(t) {
  cerrarMesa();
  const otro = t.de === yoOnline() ? t.para : t.de;
  mesa = { t, amigo: amigosOnline[otro] || { apodo: "Amigo" }, timer: null, conteo: null, cuenta: 0, deseaEl: new Set() };
  $("#modal-tradeo").classList.add("abierto");
  dibujarMesa();
  // la wishlist del amigo: para saber qué de lo tuyo le sirve
  sbFetch(`/rest/v1/colecciones?select=deseadas&user_id=eq.${otro}`).then((r) => {
    if (!mesa || !r[0]) return;
    mesa.deseaEl = new Set(r[0].deseadas || []);
    dibujarMesa();
  }).catch(() => {});
  mesa.timer = setInterval(refrescarMesa, 2500);
}
async function refrescarMesa() {
  if (!mesa) return;
  try {
    const [t] = await sbFetch(`/rest/v1/tradeos?select=*&id=eq.${mesa.t.id}`);
    if (!t || !mesa) return;
    const cambio = t.version !== mesa.t.version || t.estado !== mesa.t.estado || t.ok_de !== mesa.t.ok_de || t.ok_para !== mesa.t.ok_para;
    mesa.t = t;
    if (t.estado !== "abierto") return terminarMesa();
    if (cambio) dibujarMesa();
  } catch (e) {}
}
async function terminarMesa() {
  const t = mesa.t;
  clearInterval(mesa.timer); clearInterval(mesa.conteo);
  if (t.estado === "hecho") {
    await sincronizarColeccion().catch(() => {});
    const recibo = (t.de === yoOnline() ? t.cartas_para : t.cartas_de).map((id) => CARTA_POR_ID[id]).filter(Boolean);
    cerrarMesa();
    if (recibo.length) mostrarApertura(recibo.map((c) => ({ ...c, nueva: (coleccion.cartas[c.id] || 0) <= 1 })), "Tradeo hecho");
  } else {
    cerrarMesa();
    await avisar(t.motivo || "El tradeo se canceló.", { titulo: "Tradeo cancelado" });
  }
  if ($("#pantalla-online").classList.contains("activa")) cargarListasOnline().catch(() => {});
}
const ladoMio = (t) => (t.de === yoOnline() ? { doy: t.cartas_de, recibo: t.cartas_para, listo: t.listo_de, listoEl: t.listo_para, ok: t.ok_de, okEl: t.ok_para }
  : { doy: t.cartas_para, recibo: t.cartas_de, listo: t.listo_para, listoEl: t.listo_de, ok: t.ok_para, okEl: t.ok_de });

// etiqueta debajo de cada carta: en lo que das, si le sirve (está en su wishlist); en lo que recibís, si es nueva o ya la tenés
function etiquetaTradeo(c, esMia) {
  if (esMia) return mesa.deseaEl.has(c.id) ? `<span class="tradeo-tag sirve">🎯 Le sirve</span>` : "";
  const n = coleccion.cartas[c.id] || 0;
  return `${enWishlist(c.id) ? `<span class="tradeo-tag sirve">🎯 Tu wishlist</span>` : ""}${n ? `<span class="tradeo-tag tengo">Ya la tenés${n > 1 ? ` (×${n})` : ""}</span>` : `<span class="tradeo-tag nueva">✨ Nueva</span>`}`;
}
function huecosTradeo(lista, mio, esMia = mio) {
  const cartas = lista.map((id) => CARTA_POR_ID[id]).filter(Boolean);
  let html = cartas.map((c, i) => `<div class="tradeo-hueco lleno"><div class="carta chica nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>
    <div class="tradeo-tags">${etiquetaTradeo(c, esMia)}</div>
    ${mio ? `<button class="tradeo-sacar" data-sacar="${i}" aria-label="Sacar">✕</button>` : ""}</div>`).join("");
  for (let i = cartas.length; i < MAX_CARTAS_TRADEO; i++) html += mio ? `<button class="tradeo-hueco vacio" data-poner>+<small>Agregar</small></button>` : `<div class="tradeo-hueco vacio"><small>vacío</small></div>`;
  return html;
}
function dibujarMesa() {
  const t = mesa.t, L = ladoMio(t), ambos = L.listo && L.listoEl;
  const estado = L.ok ? `Confirmaste. Esperando a ${mesa.amigo.apodo}…` : ambos ? "Los dos están listos: revisá y confirmá."
    : L.listo ? `Estás listo. Esperando a ${mesa.amigo.apodo}…` : L.listoEl ? `${mesa.amigo.apodo} está listo. ¿Y vos?` : "Armen el cambio: hasta 3 cartas cada uno.";
  $("#tradeo-caja").innerHTML = `<div class="modal-cabecera"><h2>🤝 Tradeo con ${esc(mesa.amigo.apodo)}</h2><button class="cerrar" id="tradeo-cerrar" aria-label="Cerrar">×</button></div>
    <div class="tradeo-lados">
      <section class="tradeo-lado mio${L.listo ? " listo" : ""}"><h3>Vos das ${L.listo ? "<span>✓ Listo</span>" : ""}</h3><div class="tradeo-huecos">${huecosTradeo(L.doy, !L.listo, true)}</div></section>
      <div class="tradeo-flechas">⇄</div>
      <section class="tradeo-lado suyo${L.listoEl ? " listo" : ""}"><h3>${esc(mesa.amigo.apodo)} da ${L.listoEl ? "<span>✓ Listo</span>" : ""}</h3><div class="tradeo-huecos">${huecosTradeo(L.recibo, false, false)}</div></section>
    </div>
    ${wishlistAmigoHTML()}
    <p class="tradeo-estado">${esc(estado)}</p>
    <p class="online-msj" id="tradeo-msj"></p>
    <div class="acciones tradeo-acciones">
      <button class="btn" id="tradeo-cancelar">Cancelar tradeo</button>
      <button class="btn ${L.listo ? "" : "principal"}" id="tradeo-listo">${L.listo ? "No estoy listo" : "Estoy listo"}</button>
      <button class="btn principal" id="tradeo-confirmar" ${ambos && !L.ok ? "" : "disabled"}>${L.ok ? "Confirmado ✓" : "Confirmar"}</button>
    </div>
    <small class="online-nota">Solo cartas repetidas (te queda al menos 1). No se pueden tradear evoluciones ni cartas ganadas en el Modo Historia u objetivos. Si alguien cambia algo, se saca el «Listo» de los dos.</small>`;
  $("#tradeo-cerrar").onclick = () => { cerrarMesa(); cargarListasOnline().catch(() => {}); };
  $("#tradeo-cancelar").onclick = async () => {
    if (!(await confirmar("Nadie pierde ninguna carta.", { titulo: "¿Cancelar el tradeo?", si: "Cancelar tradeo", no: "Seguir" }))) return;
    try { mesa.t = await rpc("tradeo_cancelar", { p_id: t.id }); terminarMesa(); } catch (e) { msjMesa(e.message); }
  };
  $("#tradeo-listo").onclick = async () => {
    try { mesa.t = await rpc("tradeo_listo", { p_id: t.id, p_listo: !L.listo }); dibujarMesa(); } catch (e) { msjMesa(e.message); }
  };
  $("#tradeo-confirmar").onclick = () => empezarConteo();
  $("#tradeo-caja").querySelectorAll("[data-poner]").forEach((b) => (b.onclick = elegirCartaTradeo));
  $("#tradeo-caja").querySelectorAll("[data-sacar]").forEach((b) => (b.onclick = () => ponerMisCartas(L.doy.filter((_, i) => i !== Number(b.dataset.sacar)))));
}
// lo que busca tu amigo: marca cuáles tenés repetidas para darle
function wishlistAmigoHTML() {
  const cartas = [...mesa.deseaEl].map((id) => CARTA_POR_ID[id]).filter(Boolean);
  if (!cartas.length) return `<p class="online-nota tradeo-wish-vacia">${esc(mesa.amigo.apodo)} todavía no armó su wishlist.</p>`;
  const puedo = cartas.filter((c) => copiasTradeables(c.id) > 0);
  return `<details class="tradeo-wish"${puedo.length ? " open" : ""}><summary>🎯 Wishlist de ${esc(mesa.amigo.apodo)} · <b>${puedo.length ? `tenés ${puedo.length} repetida${puedo.length === 1 ? "" : "s"} que le sirve${puedo.length === 1 ? "" : "n"}` : "no tenés ninguna repetida"}</b></summary>
    <div class="tradeo-wish-lista">${cartas.sort((a, b) => (copiasTradeables(b.id) > 0) - (copiasTradeables(a.id) > 0) || b.val - a.val).map((c) =>
      `<span class="wish-chip${copiasTradeables(c.id) > 0 ? " tengo" : ""}">${c.val} ${esc(apellido(c.n))} ${esc(String(c.etiqueta || c.anio))}${copiasTradeables(c.id) > 0 ? " ✓" : ""}</span>`).join("")}</div></details>`;
}
const msjMesa = (txt) => { const m = $("#tradeo-msj"); if (m) { m.textContent = txt; m.className = "online-msj error"; } };

async function ponerMisCartas(lista) {
  try {
    await sincronizarColeccion(); // el servidor revisa contra la colección en la nube
    mesa.t = await rpc("tradeo_poner", { p_id: mesa.t.id, p_cartas: lista });
    dibujarMesa();
  } catch (e) { msjMesa(e.message); }
}
// conteo de 3 segundos antes de confirmar (si algo cambia, se corta)
function empezarConteo() {
  const b = $("#tradeo-confirmar"), v = mesa.t.version;
  mesa.cuenta = 3; b.disabled = true; b.textContent = "Confirmar en 3…";
  mesa.conteo = setInterval(async () => {
    if (!mesa) return;
    if (mesa.t.version !== v) { clearInterval(mesa.conteo); msjMesa("El tradeo cambió: revisalo de nuevo."); return dibujarMesa(); }
    mesa.cuenta--;
    if (mesa.cuenta > 0) { b.textContent = `Confirmar en ${mesa.cuenta}…`; return; }
    clearInterval(mesa.conteo);
    try {
      await sincronizarColeccion();
      mesa.t = await rpc("tradeo_confirmar", { p_id: mesa.t.id, p_version: v });
      if (mesa.t.estado !== "abierto") return terminarMesa();
      dibujarMesa();
    } catch (e) { msjMesa(e.message); dibujarMesa(); }
  }, 1000);
}

// elegir cuál de tus repetidas poner
function elegirCartaTradeo() {
  const L = ladoMio(mesa.t);
  const usadas = {}; L.doy.forEach((id) => (usadas[id] = (usadas[id] || 0) + 1));
  // solo tus repetidas tradeables; primero las que están en la wishlist de tu amigo
  const lista = CARTAS.filter((c) => copiasTradeables(c.id) - (usadas[c.id] || 0) > 0)
    .sort((a, b) => mesa.deseaEl.has(b.id) - mesa.deseaEl.has(a.id) || b.val - a.val);
  const caja = $("#tradeo-caja");
  caja.insertAdjacentHTML("beforeend", `<div class="tradeo-elegir" id="tradeo-elegir">
    <div class="modal-cabecera"><h2>Elegí una repetida</h2><button class="cerrar" id="tradeo-elegir-cerrar">×</button></div>
    <input id="tradeo-buscar" placeholder="Buscar jugador o año…">
    <div class="tradeo-repetidas" id="tradeo-repetidas"></div></div>`);
  const pintar = () => {
    const q = $("#tradeo-buscar").value.trim().toLowerCase();
    const vis = lista.filter((c) => !q || c.n.toLowerCase().includes(q) || String(c.anio) === q).slice(0, 120);
    $("#tradeo-repetidas").innerHTML = vis.length ? vis.map((c) => `<button class="tradeo-opcion" data-id="${esc(c.id)}">
      <div class="carta chica nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>${mesa.deseaEl.has(c.id) ? `<span class="tradeo-tag sirve">🎯 Le sirve</span>` : ""}<small>×${copiasTradeables(c.id) - (usadas[c.id] || 0)} para tradear</small></button>`).join("")
      : `<p class="online-nota">${lista.length ? "No hay coincidencias." : "No tenés cartas repetidas para tradear. ¡Abrí sobres!"}</p>`;
    $("#tradeo-repetidas").querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => { $("#tradeo-elegir").remove(); ponerMisCartas([...L.doy, b.dataset.id]); }));
  };
  $("#tradeo-buscar").oninput = pintar;
  $("#tradeo-elegir-cerrar").onclick = () => $("#tradeo-elegir").remove();
  pintar();
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-online")) $("#btn-online").onclick = abrirOnline;
});
