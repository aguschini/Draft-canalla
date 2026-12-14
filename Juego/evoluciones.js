// ===================== EVOLUCIONES =====================
// Elegís una carta de tu colección que cumpla los requisitos y la mejorás cumpliendo tareas.
// Las tareas de partidos cuentan solo si la carta juega de titular en tu equipo del Squad Builder.
// Al terminar, la carta original se cambia por la evolucionada (también en el Squad Builder).
// Cada evolución se puede completar una sola vez y hay una sola activa a la vez.

const CLAVE_EVOS = "draftCanalla.evos.v1";
let evos = cargarEvos();

function cargarEvos() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CLAVE_EVOS)); } catch (e) {}
  return { activa: (d && d.activa) || null, hechas: { ...(d && d.hechas) }, cartas: (d && Array.isArray(d.cartas) && d.cartas) || [] };
}
function guardarEvos() {
  try { localStorage.setItem(CLAVE_EVOS, JSON.stringify(evos)); } catch (e) {}
}

// Las cartas evolucionadas se guardan enteras (se suman al álbum al cargar el juego, en sobres.js)
// (la persona se recalcula por si el jugador pasó a tener ícono o héroe después de evolucionar)
const cartasEvolucionadas = () => evos.cartas.map((c) => ({ ...c, persona: BASES_ICONO.has(c.base) ? "P|" + c.base : c.persona }));

const esComunEvo = (c) => !c.icono && !c.heroe && !c.promo;
const titularesClub = () => (typeof puestosEquipo === "function" ? puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => p.id) : []);

// tareas: cuenta(ev, d) devuelve cuánto suma ese evento (d.conCarta = la carta jugó de titular)
const EVOLUCIONES = [
  { id: "pibe", nombre: "Pibe de barrio", bonus: 8,
    acepta: "Carta común de bronce con media 60 o menos",
    filtro: (c) => esComunEvo(c) && c.val <= 60,
    tareas: [
      { id: "temp", txt: "Jugá 3 partidos de Temporada con él de titular", meta: 3, cuenta: (ev, d) => ev === "partido" && d.modo === "temporada" && d.conCarta },
      { id: "clas", txt: "Ganá 1 clásico con él de titular", meta: 1, cuenta: (ev, d) => ev === "partido" && d.modo === "clasico" && d.conCarta && d.gano },
      { id: "diario", txt: "Cumplí 1 draft del día", meta: 1, cuenta: (ev) => ev === "diario" },
    ] },
  { id: "motor", nombre: "Motor del medio", bonus: 6,
    acepta: "MCD o MC de plata (65 a 74)",
    filtro: (c) => esComunEvo(c) && ["MCD", "MC"].includes((c.q || [])[0]) && c.val >= 65 && c.val <= 74,
    tareas: [
      { id: "lib", txt: "Jugá 5 partidos de Libertadores (Squad Builder) con él de titular", meta: 5, cuenta: (ev, d) => ev === "partido" && d.modo === "libertadores" && d.conCarta },
      { id: "quim", txt: "Ganá 2 partidos con química 22 o más y él de titular", meta: 2, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano && d.quimica >= 22 },
    ] },
  { id: "nueve", nombre: "Nueve de área", bonus: 5,
    acepta: "Delantero centro (DC) común de 70 a 79",
    filtro: (c) => esComunEvo(c) && (c.q || [])[0] === "DC" && c.val >= 70 && c.val <= 79,
    tareas: [
      { id: "gan", txt: "Ganá 5 partidos con él de titular", meta: 5, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano },
      { id: "po", txt: "Salí campeón de los playoffs del draft", meta: 1, cuenta: (ev, d) => ev === "playoffs" && d.campeon },
    ] },
  { id: "muralla", nombre: "Muralla canalla", bonus: 4,
    acepta: "DFC o arquero común de oro, hasta 80",
    filtro: (c) => esComunEvo(c) && ["DFC", "POR"].includes((c.q || [])[0]) && c.val >= 75 && c.val <= 80,
    tareas: [
      { id: "cero", txt: "Terminá 3 partidos sin recibir goles con él de titular", meta: 3, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.recibidos === 0 },
    ] },
  { id: "dosmil", nombre: "Años 2000", bonus: 5,
    acepta: "Cualquier carta común de 2000 a 2009",
    filtro: (c) => esComunEvo(c) && c.anio >= 2000 && c.anio <= 2009,
    tareas: [
      { id: "gan", txt: "Ganá 3 partidos con él y al menos 4 titulares de los años 2000", meta: 3,
        cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano && d.titulares.filter((id) => { const c = CARTA_POR_ID[id]; return c && c.anio >= 2000 && c.anio <= 2009; }).length >= 4 },
    ] },
  { id: "joya", nombre: "Joya de la cantera", bonus: 6,
    acepta: "Una carta de la promo Cantera",
    filtro: (c) => c.promo === "cantera",
    tareas: [
      { id: "jug", txt: "Jugá 9 partidos con él de titular (Temporada, Libertadores o clásico)", meta: 9, cuenta: (ev, d) => ev === "partido" && d.conCarta },
    ] },
];

const evoPorId = (id) => EVOLUCIONES.find((e) => e.id === id);

// Cartas tuyas que puede usar una evolución (una por persona: la de más media)
function candidatasEvo(evo) {
  return CARTAS.filter((c) => (coleccion.cartas[c.id] || 0) > 0 && evo.filtro(c)).sort((a, b) => b.val - a.val);
}

function empezarEvolucion(evoId, cartaId) {
  if (evos.activa || evos.hechas[evoId]) return;
  evos.activa = { evo: evoId, carta: cartaId, prog: {} };
  guardarEvos();
  dibujarEvoluciones();
}

async function abandonarEvolucion() {
  if (!evos.activa || !(await confirmar("Se pierde el progreso (la carta queda como estaba).", { titulo: "¿Abandonar la evolución?", si: "Abandonar", peligro: true }))) return;
  evos.activa = null;
  guardarEvos();
  dibujarEvoluciones();
}

// Lo llama registrarEvento (objetivos.js) con cada evento del juego
function progresoEvolucion(ev, d = {}) {
  const a = evos.activa;
  if (!a) return;
  const evo = evoPorId(a.evo);
  if (!evo) return;
  if (ev === "partido") d = { ...d, conCarta: (d.titulares || []).includes(a.carta) };
  let cambio = false;
  evo.tareas.forEach((t) => {
    const v = a.prog[t.id] || 0;
    if (v < t.meta && t.cuenta(ev, d)) { a.prog[t.id] = v + 1; cambio = true; }
  });
  if (!cambio) return;
  guardarEvos();
  if (evo.tareas.every((t) => (a.prog[t.id] || 0) >= t.meta)) terminarEvolucion();
}

function terminarEvolucion() {
  const a = evos.activa;
  const evo = evoPorId(a.evo);
  const orig = CARTA_POR_ID[a.carta];
  if (!orig) { evos.activa = null; guardarEvos(); return; }
  const val = Math.min(99, orig.val + evo.bonus);
  const subir = (x) => Math.min(99, x + evo.bonus);
  const st = typeof statsDe === "function" ? statsDe(orig).map(subir) : undefined;
  const nueva = {
    n: orig.n, p: orig.p, q: orig.q, a: [orig.anio], v: [val], s: st ? [st] : undefined, anio: orig.anio, val,
    id: `${orig.n}|Evo ${evo.nombre} ${orig.anio}`, promo: "evo", etiqueta: "Evolución", base: orig.base || orig.n,
    persona: persona(orig), motivo: `${evo.nombre}: ${orig.etiqueta || orig.anio} ${orig.val} → ${val}`, desde: orig.id,
  };
  evos.cartas.push(nueva);
  evos.hechas[evo.id] = nueva.id;
  evos.activa = null;
  guardarEvos();
  // se suma al álbum y reemplaza a la original (en la colección y en el Squad Builder)
  CARTAS.push(nueva);
  CARTA_POR_ID[nueva.id] = nueva;
  if ((coleccion.cartas[orig.id] || 0) > 0) coleccion.cartas[orig.id]--;
  const dadas = sumarALaColeccion([nueva]);
  if (typeof equipo !== "undefined") {
    equipo.titulares = equipo.titulares.map((id) => (id === orig.id ? nueva.id : id));
    equipo.suplentes = equipo.suplentes.map((id) => (id === orig.id ? nueva.id : id));
    if (typeof guardarEquipo === "function") guardarEquipo();
  }
  registrarEvento("evolucion");
  evoListaParaMostrar = dadas;
}

// La apertura de la carta evolucionada se muestra después del partido (al volver a una pantalla)
let evoListaParaMostrar = null;
function mostrarEvolucionPendiente() {
  if (!evoListaParaMostrar) return false;
  const dadas = evoListaParaMostrar;
  evoListaParaMostrar = null;
  mostrarApertura(dadas, "¡Evolución completada!");
  return true;
}

// ---------- pantalla ----------
function abrirEvoluciones() {
  mostrarPantalla("pantalla-evoluciones");
  dibujarEvoluciones();
}

function dibujarEvoluciones() {
  const cont = $("#evoluciones-lista");
  if (!cont) return;
  const a = evos.activa;
  cont.innerHTML = EVOLUCIONES.map((evo) => {
    const hecha = evos.hechas[evo.id];
    const activa = a && a.evo === evo.id;
    const carta = activa ? CARTA_POR_ID[a.carta] : hecha ? CARTA_POR_ID[hecha] : null;
    const tareas = evo.tareas.map((t) => {
      const v = activa ? Math.min(t.meta, a.prog[t.id] || 0) : hecha ? t.meta : 0;
      return `<li><span>${esc(t.txt)}</span><div class="objetivo-pista"><div style="width:${(v / t.meta) * 100}%"></div></div><b>${v}/${t.meta}</b></li>`;
    }).join("");
    const n = candidatasEvo(evo).length;
    const accion = hecha ? `<span class="objetivo-estado">✓ Completada</span>`
      : activa ? `<button class="btn chico" data-abandonar>Abandonar</button>`
      : a ? `<small class="evo-nota">Terminá la evolución activa primero</small>`
      : `<button class="btn chico principal" data-elegir="${evo.id}"${n ? "" : " disabled"}>${n ? `Elegir carta (${n})` : "No tenés cartas que entren"}</button>`;
    return `<div class="evo${activa ? " activa" : ""}${hecha ? " hecha" : ""}">
      <div class="evo-cabecera"><div><h3>${esc(evo.nombre)} <span class="evo-bonus">+${evo.bonus}</span></h3><small>${esc(evo.acepta)}</small></div>${accion}</div>
      ${carta ? `<div class="evo-carta"><div class="carta chica nivel-${nivelCarta(carta)}" data-id="${esc(carta.id)}">${cartaHTML(carta)}</div>
        ${activa ? `<p>${esc(carta.n)} ${carta.val} → <b>${Math.min(99, carta.val + evo.bonus)}</b></p>` : ""}</div>` : ""}
      <ul class="evo-tareas">${tareas}</ul></div>`;
  }).join("");
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".carta[data-id]").forEach((el) => (el.onclick = () => abrirFichaCarta(CARTA_POR_ID[el.dataset.id])));
  cont.querySelectorAll("[data-elegir]").forEach((b) => (b.onclick = () => elegirCartaEvo(evoPorId(b.dataset.elegir))));
  cont.querySelectorAll("[data-abandonar]").forEach((b) => (b.onclick = abandonarEvolucion));
}

function elegirCartaEvo(evo) {
  const lista = candidatasEvo(evo);
  $("#evo-elegir-titulo").textContent = `${evo.nombre}: elegí la carta`;
  $("#evo-elegir-cartas").innerHTML = lista.slice(0, 120).map((c) =>
    `<div class="carta chica nivel-${nivelCarta(c)}" data-id="${esc(c.id)}">${cartaHTML(c)}</div>`).join("");
  $("#evo-elegir-cartas").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  $("#evo-elegir-cartas").querySelectorAll(".carta[data-id]").forEach((el) => (el.onclick = async () => {
    const c = CARTA_POR_ID[el.dataset.id];
    if (!(await confirmar(`Cuando completes las tareas va a quedar en ${Math.min(99, c.val + evo.bonus)}.`, { titulo: `¿Evolucionar a ${c.n} (${c.val}) con "${evo.nombre}"?`, si: "Evolucionar" }))) return;
    $("#modal-evo").classList.remove("abierto");
    empezarEvolucion(evo.id, c.id);
  }));
  $("#modal-evo").classList.add("abierto");
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-evoluciones")) $("#btn-evoluciones").onclick = abrirEvoluciones;
  if ($("#evo-cerrar")) $("#evo-cerrar").onclick = () => $("#modal-evo").classList.remove("abierto");
});
