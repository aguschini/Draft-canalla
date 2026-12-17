// ===================== EVOLUCIONES =====================
// Elegís una carta de tu colección que cumpla los requisitos y la mejorás cumpliendo tareas.
// Las tareas de partidos cuentan solo si la carta juega de titular en tu equipo del Squad Builder.
// Al terminar, la carta original se cambia por la evolucionada (también en el Squad Builder).
// Cada evolución se puede completar una sola vez y puede haber hasta MAX_EVOS_ACTIVAS (2) en curso a la vez
// (con cartas distintas). evos.activas es la lista; evos.activa (solo lectura) es la primera, por compatibilidad.

const CLAVE_EVOS = "draftCanalla.evos.v1";
const MAX_EVOS_ACTIVAS = 2;
let evos = cargarEvos();

function cargarEvos() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CLAVE_EVOS)); } catch (e) {}
  // guardados viejos tenían una sola "activa"
  const lista = (d && Array.isArray(d.activas) ? d.activas : d && d.activa ? [d.activa] : []).filter(Boolean);
  lista.forEach((act) => {
    act.etapa = act.etapa || 0; act.orig = act.orig || act.carta;
    // progreso guardado con los ids viejos de tareas (antes de las etapas)
    const viejos = { temp: "e0t0", diario: "e0t1", lib: "e0t0", gan: "e0t0", cero: "e0t0", jug: "e0t0" };
    act.prog = act.prog || {};
    Object.keys(act.prog).forEach((k) => { if (viejos[k] && !(viejos[k] in act.prog)) act.prog[viejos[k]] = act.prog[k]; });
  });
  const ev = { activas: lista.slice(0, MAX_EVOS_ACTIVAS), hechas: { ...(d && d.hechas) }, cartas: (d && Array.isArray(d.cartas) && d.cartas) || [] };
  Object.defineProperty(ev, "activa", { get() { return this.activas[0] || null; }, enumerable: false });
  return ev;
}
const evoActivaDe = (evoId) => evos.activas.find((a) => a.evo === evoId) || null;
const cartaEnEvo = (cartaId) => evos.activas.some((a) => a.carta === cartaId || a.orig === cartaId);
const quitarActiva = (a) => { evos.activas = evos.activas.filter((x) => x !== a); };
function guardarEvos() {
  try { localStorage.setItem(CLAVE_EVOS, JSON.stringify(evos)); } catch (e) {}
}

// Las cartas evolucionadas se guardan enteras (se suman al álbum al cargar el juego, en sobres.js)
// (la persona se recalcula por si el jugador pasó a tener ícono o héroe después de evolucionar)
const cartasEvolucionadas = () => evos.cartas.map((c) => ({ ...c, persona: BASES_ICONO.has(c.base) ? "P|" + c.base : c.persona }));

const esComunEvo = (c) => !c.icono && !c.heroe && !c.promo;
const titularesClub = () => (typeof puestosEquipo === "function" ? puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => p.id) : []);

// Cada evolución tiene ETAPAS: al completar las tareas de una etapa la carta ya sube esos puntos,
// y queda lista la etapa siguiente (como las evoluciones por niveles del FIFA).
// tareas: cuenta(ev, d) devuelve si ese evento suma (d.conCarta = la carta jugó de titular en el Squad Builder)
const T = {
  jugar: (n, txt = `Jugá ${n} partidos con él de titular`) => ({ txt, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta }),
  ganar: (n) => ({ txt: `Ganá ${n} ${n === 1 ? "partido" : "partidos"} con él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano }),
  ganarPor2: (n) => ({ txt: `Ganá ${n} ${n === 1 ? "partido" : "partidos"} por 2 goles o más con él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano && (d.marcados ?? 0) - (d.recibidos ?? 0) >= 2 }),
  cero: (n) => ({ txt: `Terminá ${n} ${n === 1 ? "partido" : "partidos"} sin recibir goles con él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.recibidos === 0 }),
  modo: (n, modo, nombre) => ({ txt: `Jugá ${n} ${n === 1 ? "partido" : "partidos"} de ${nombre} con él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.modo === modo }),
  clasico: (n) => ({ txt: `Ganá ${n} ${n === 1 ? "clásico" : "clásicos"} con él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.modo === "clasico" && d.conCarta && d.gano }),
  quimica: (n, q) => ({ txt: `Ganá ${n} ${n === 1 ? "partido" : "partidos"} con química ${q} o más y él de titular`, meta: n, cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano && d.quimica >= q }),
  diario: (n) => ({ txt: `Cumplí ${n} ${n === 1 ? "draft del día" : "drafts del día"}`, meta: n, cuenta: (ev) => ev === "diario" }),
  playoffs: () => ({ txt: "Salí campeón de los playoffs del draft", meta: 1, cuenta: (ev, d) => ev === "playoffs" && d.campeon }),
  fatal: (n) => ({ txt: `Ganá ${n} ${n === 1 ? "duelo" : "duelos"} del Modo Fatal`, meta: n, cuenta: (ev, d) => ev === "fatal-partido" && d.gano }),
  epoca: (n, desde, hasta, cuantos) => ({ txt: `Ganá ${n} partidos con él y al menos ${cuantos} titulares de ${desde} a ${hasta}`, meta: n,
    cuenta: (ev, d) => ev === "partido" && d.conCarta && d.gano && d.titulares.filter((id) => { const c = CARTA_POR_ID[id]; return c && c.anio >= desde && c.anio <= hasta; }).length >= cuantos }),
};
// Les pone id a las tareas de cada etapa (los ids no cambian: así se respeta el progreso guardado)
const etapas = (...lista) => lista.map(([bonus, tareas, extra], k) => ({ bonus, extra, tareas: tareas.map((t, i) => ({ ...t, id: `e${k}t${i}` })) }));
const pos = (c) => (c.q || [])[0];

const EVOLUCIONES = [
  { id: "pibe", nombre: "Pibe de barrio", acepta: "Carta común de bronce con media 60 o menos",
    filtro: (c) => esComunEvo(c) && c.val <= 60,
    etapas: etapas([4, [T.modo(3, "temporada", "Temporada"), T.diario(1)]], [4, [T.clasico(1)]], [3, [T.ganar(4)]]) },
  { id: "motor", nombre: "Motor del medio", acepta: "MCD o MC común de plata (65 a 74)",
    filtro: (c) => esComunEvo(c) && ["MCD", "MC"].includes(pos(c)) && c.val >= 65 && c.val <= 74,
    etapas: etapas([3, [T.modo(5, "libertadores", "Libertadores")]], [3, [T.quimica(2, 22)]], [2, [T.ganarPor2(2)], { pos: "MCO" }]) },
  { id: "nueve", nombre: "Nueve de área", acepta: "Delantero centro (DC) común de 70 a 79",
    filtro: (c) => esComunEvo(c) && pos(c) === "DC" && c.val >= 70 && c.val <= 79,
    etapas: etapas([3, [T.ganar(5)]], [2, [T.playoffs()]], [2, [T.ganarPor2(3)]]) },
  { id: "muralla", nombre: "Muralla canalla", acepta: "DFC o arquero común de oro, de 75 a 80",
    filtro: (c) => esComunEvo(c) && ["DFC", "POR"].includes(pos(c)) && c.val >= 75 && c.val <= 80,
    etapas: etapas([2, [T.cero(3)]], [2, [T.clasico(1)]], [2, [T.cero(3)]]) },
  { id: "dosmil", nombre: "Años 2000", acepta: "Cualquier carta común de 2000 a 2009",
    filtro: (c) => esComunEvo(c) && c.anio >= 2000 && c.anio <= 2009,
    etapas: etapas([3, [T.epoca(3, 2000, 2009, 4)]], [2, [T.modo(3, "libertadores", "Libertadores")]], [2, [T.epoca(3, 2000, 2009, 6)]]) },
  { id: "joya", nombre: "Joya de la cantera", acepta: "Una carta de la promo Cantera",
    filtro: (c) => c.promo === "cantera",
    etapas: etapas([3, [T.jugar(9, "Jugá 9 partidos con él de titular (Temporada, Libertadores o clásico)")]], [3, [T.ganar(4)]], [3, [T.clasico(1), T.diario(2)]]) },
  // --- nuevas ---
  { id: "extremo", nombre: "Extremo desequilibrante", acepta: "Extremo o volante por afuera común (EI, ED, MI, MD) de 68 a 80",
    filtro: (c) => esComunEvo(c) && ["EI", "ED", "MI", "MD"].includes(pos(c)) && c.val >= 68 && c.val <= 80,
    etapas: etapas([3, [T.ganar(3)]], [2, [T.ganarPor2(2)]], [2, [T.modo(3, "historia", "Modo Historia")], { pos: "DC" }]) },
  { id: "lateral", nombre: "Lateral moderno", acepta: "Lateral común (LD o LI) de 65 a 78",
    filtro: (c) => esComunEvo(c) && ["LD", "LI"].includes(pos(c)) && c.val >= 65 && c.val <= 78,
    etapas: etapas([3, [T.jugar(4)]], [3, [T.cero(2)]], [2, [T.quimica(2, 25)], { pos: "MI/MD" }]) },
  { id: "arco", nombre: "Arquero de noches grandes", acepta: "Arquero común de 70 a 82",
    filtro: (c) => esComunEvo(c) && pos(c) === "POR" && c.val >= 70 && c.val <= 82,
    etapas: etapas([2, [T.cero(2)]], [2, [T.modo(3, "libertadores", "Libertadores")]], [3, [T.clasico(1), T.cero(2)]]) },
  { id: "decada10", nombre: "Los 2010", acepta: "Cualquier carta común de 2010 a 2019",
    filtro: (c) => esComunEvo(c) && c.anio >= 2010 && c.anio <= 2019,
    etapas: etapas([3, [T.epoca(3, 2010, 2019, 4)]], [2, [T.modo(3, "temporada", "Temporada")]], [2, [T.epoca(3, 2010, 2019, 6)]]) },
  { id: "tots", nombre: "TOTS dorado", acepta: "Una carta TOTS de hasta 85",
    filtro: (c) => c.promo === "tots" && c.val <= 85,
    etapas: etapas([2, [T.jugar(5)]], [2, [T.ganar(5)]], [2, [T.clasico(1)]], [2, [T.playoffs()]]) },
  { id: "heroe", nombre: "Héroe eterno", acepta: "Un Héroe de hasta 88",
    filtro: (c) => c.heroe && c.val <= 88,
    etapas: etapas([1, [T.ganar(5)]], [1, [T.modo(3, "libertadores", "Libertadores")]], [2, [T.clasico(2), T.fatal(3)]]) },
  // --- ZARPADAS: subidas enormes de media y varias posiciones nuevas (tareas más largas) ---
  { id: "crack", nombre: "De pibe a crack", zarpada: true, tope: 88, acepta: "Carta común de media 62 o menos (queda hasta 88)",
    filtro: (c) => esComunEvo(c) && c.val <= 62,
    etapas: etapas([6, [T.jugar(5), T.diario(1)]], [7, [T.ganar(5)]], [6, [T.modo(4, "libertadores", "Libertadores")], { pos: posAfines, txt: "posiciones afines" }],
      [7, [T.clasico(2), T.ganarPor2(3)]]) },
  { id: "todocampista", nombre: "Todocampista", zarpada: true, tope: 91, acepta: "Mediocampista común (MCD, MC, MCO) de 68 a 76 (queda hasta 91)",
    filtro: (c) => esComunEvo(c) && ["MCD", "MC", "MCO"].includes(pos(c)) && c.val >= 68 && c.val <= 76,
    etapas: etapas([4, [T.ganar(4)]], [4, [T.quimica(3, 24)], { pos: "MCD/MC/MCO" }], [4, [T.modo(4, "temporada", "Temporada")], { pos: "MI/MD" }],
      [4, [T.clasico(2), T.playoffs()], { pos: "EI/ED" }]) },
  { id: "artillero", nombre: "Artillero histórico", zarpada: true, tope: 93, acepta: "Delantero o extremo común (DC, EI, ED, SD) de 70 a 78 (queda hasta 93)",
    filtro: (c) => esComunEvo(c) && ["DC", "EI", "ED", "SD"].includes(pos(c)) && c.val >= 70 && c.val <= 78,
    etapas: etapas([5, [T.ganarPor2(3)]], [5, [T.modo(4, "libertadores", "Libertadores")], { pos: "DC/EI/ED" }], [5, [T.clasico(2), T.ganar(6)], { pos: "MCO" }]) },
  { id: "patron", nombre: "Patrón de la defensa", zarpada: true, tope: 92, acepta: "Defensor común (DFC, LD, LI) de 68 a 76 (queda hasta 92)",
    filtro: (c) => esComunEvo(c) && ["DFC", "LD", "LI"].includes(pos(c)) && c.val >= 68 && c.val <= 76,
    etapas: etapas([5, [T.cero(3)]], [5, [T.modo(4, "temporada", "Temporada")], { pos: "DFC/LD/LI" }], [6, [T.clasico(2), T.cero(3)], { pos: "MCD" }]) },
  { id: "resurreccion", nombre: "Resurrección", zarpada: true, tope: 91, acepta: "Carta común de 2000 a 2005, de 72 o menos (queda hasta 91)",
    filtro: (c) => esComunEvo(c) && c.anio >= 2000 && c.anio <= 2005 && c.val <= 72,
    etapas: etapas([6, [T.epoca(3, 2000, 2009, 4)]], [7, [T.modo(3, "historia", "Modo Historia")], { pos: posAfines, txt: "posiciones afines" }],
      [6, [T.clasico(2), T.fatal(2)]]) },
  { id: "leyenda", nombre: "Leyenda instantánea", zarpada: true, tope: 93, acepta: "Carta común de 70 a 75: de plata a leyenda (queda hasta 93)",
    filtro: (c) => esComunEvo(c) && c.val >= 70 && c.val <= 75,
    etapas: etapas([4, [T.ganar(6)]], [5, [T.modo(5, "libertadores", "Libertadores")], { pos: posAfines, txt: "posiciones afines" }],
      [4, [T.quimica(3, 26)]], [5, [T.clasico(3), T.playoffs()]]) },
];
// Posiciones parecidas a la principal de la carta (para las evos zarpadas)
function posAfines(c) {
  const p = (c.q || [c.p])[0];
  const mapa = { POR: "POR", DFC: "DFC/LD/LI", LD: "LD/MD/DFC", LI: "LI/MI/DFC", MCD: "MCD/MC/DFC", MC: "MC/MCD/MCO", MCO: "MCO/MC/SD",
    MI: "MI/EI/LI", MD: "MD/ED/LD", EI: "EI/ED/MI", ED: "ED/EI/MD", SD: "SD/DC/MCO", DC: "DC/SD/EI/ED" };
  return mapa[p] || p;
}
const textoPos = (extra) => (typeof extra.pos === "function" ? extra.txt || "posiciones nuevas" : extra.pos);
// Total que sube una evolución (sumando todas sus etapas)
const bonusTotal = (evo) => evo.etapas.reduce((s, e) => s + e.bonus, 0);
const bonusHasta = (evo, k) => evo.etapas.slice(0, k).reduce((s, e) => s + e.bonus, 0);

const evoPorId = (id) => EVOLUCIONES.find((e) => e.id === id);

// Cartas tuyas que puede usar una evolución
function candidatasEvo(evo) {
  return CARTAS.filter((c) => (coleccion.cartas[c.id] || 0) > 0 && evo.filtro(c) && c.promo !== "evo" && !cartaEnEvo(c.id)).sort((a, b) => b.val - a.val);
}

// Cómo queda la carta después de k etapas (sirve para la vista previa y para crear la carta)
function cartaEvolucionada(orig, evo, k) {
  // las zarpadas suben mucho pero cada una tiene su tope (entre 88 y 93)
  const val = Math.max(orig.val, Math.min(evo.tope || 99, orig.val + bonusHasta(evo, k)));
  const suma = val - orig.val;
  const st = typeof statsDe === "function" ? statsDe(orig).map((x) => Math.min(99, x + suma)) : undefined;
  let q = orig.q || [orig.p];
  evo.etapas.slice(0, k).forEach((e) => {
    if (!e.extra || !e.extra.pos) return;
    const nuevas = typeof e.extra.pos === "function" ? e.extra.pos(orig) : e.extra.pos;
    nuevas.split("/").forEach((p) => { if (p !== "POR" && pos(orig) !== "POR" && !q.includes(p)) q = [...q, p]; });
  });
  return {
    n: orig.n, p: orig.p, q, a: [orig.anio], v: [val], s: st ? [st] : undefined, anio: orig.anio, val,
    id: `${orig.n}|Evo ${evo.nombre} ${orig.anio}`, promo: "evo", etiqueta: k >= evo.etapas.length ? "Evolución" : `Evolución ${k}/${evo.etapas.length}`,
    nivelEvo: k, zarpada: evo.zarpada || undefined, base: orig.base || orig.n, persona: persona(orig),
    motivo: `${evo.nombre} (etapa ${k}/${evo.etapas.length}): ${orig.etiqueta || orig.anio} ${orig.val} → ${val}`, desde: orig.id,
  };
}

function empezarEvolucion(evoId, cartaId) {
  if (evos.activas.length >= MAX_EVOS_ACTIVAS || evos.hechas[evoId] || evoActivaDe(evoId) || cartaEnEvo(cartaId)) return;
  evos.activas.push({ evo: evoId, carta: cartaId, orig: cartaId, etapa: 0, prog: {} });
  guardarEvos();
  dibujarEvoluciones();
}

async function abandonarEvolucion(evoId) {
  const a = typeof evoId === "string" ? evoActivaDe(evoId) : evos.activa;
  const texto = a && a.etapa > 0 ? "Las etapas ya completadas quedan: la carta se queda con lo que ya subió." : "Se pierde el progreso (la carta queda como estaba).";
  if (!a || !(await confirmar(texto, { titulo: "¿Abandonar la evolución?", si: "Abandonar", peligro: true }))) return;
  if (a.etapa > 0) evos.hechas[a.evo] = a.carta;
  quitarActiva(a);
  guardarEvos();
  dibujarEvoluciones();
}

// Lo llama registrarEvento (objetivos.js) con cada evento del juego
function progresoEvolucion(ev, d = {}) {
  [...evos.activas].forEach((a) => progresoUnaEvo(a, ev, d));
}
function progresoUnaEvo(a, ev, d) {
  const evo = evoPorId(a.evo);
  if (!evo) return;
  a.etapa = a.etapa || 0;
  const etapa = evo.etapas[a.etapa];
  if (!etapa) return;
  if (ev === "partido") d = { ...d, conCarta: (d.titulares || []).includes(a.carta) };
  let cambio = false;
  etapa.tareas.forEach((t) => {
    const v = a.prog[t.id] || 0;
    if (v < t.meta && t.cuenta(ev, d)) { a.prog[t.id] = v + 1; cambio = true; }
  });
  if (!cambio) return;
  guardarEvos();
  if (etapa.tareas.every((t) => (a.prog[t.id] || 0) >= t.meta)) completarEtapa(a);
}

// Termina una etapa: la carta sube y (si quedan) se habilita la etapa siguiente
function completarEtapa(a = evos.activa) {
  if (!a) return;
  const evo = evoPorId(a.evo);
  const orig = CARTA_POR_ID[a.orig || a.carta];
  if (!orig) { quitarActiva(a); guardarEvos(); return; }
  a.etapa = (a.etapa || 0) + 1;
  const nueva = cartaEvolucionada(orig, evo, a.etapa);
  const anterior = a.carta;
  // la carta evolucionada se guarda una sola vez y se va actualizando etapa a etapa
  const i = evos.cartas.findIndex((c) => c.id === nueva.id);
  if (i >= 0) evos.cartas[i] = nueva; else evos.cartas.push(nueva);
  const yaEstaba = CARTA_POR_ID[nueva.id];
  if (yaEstaba) Object.assign(yaEstaba, nueva); else { CARTAS.push(nueva); CARTA_POR_ID[nueva.id] = nueva; }
  let dadas = [CARTA_POR_ID[nueva.id]];
  if (anterior !== nueva.id) {
    // primera etapa: la evolucionada reemplaza a la original (colección y Squad Builder)
    if ((coleccion.cartas[anterior] || 0) > 0) coleccion.cartas[anterior]--;
    dadas = sumarALaColeccion([CARTA_POR_ID[nueva.id]]);
    if (typeof equipo !== "undefined") {
      equipo.titulares = equipo.titulares.map((id) => (id === anterior ? nueva.id : id));
      equipo.suplentes = equipo.suplentes.map((id) => (id === anterior ? nueva.id : id));
      if (typeof guardarEquipo === "function") guardarEquipo();
    }
    a.carta = nueva.id;
  } else if (typeof guardarColeccion === "function") guardarColeccion();
  const fin = a.etapa >= evo.etapas.length;
  if (fin) { evos.hechas[evo.id] = nueva.id; quitarActiva(a); registrarEvento("evolucion"); }
  guardarEvos();
  // si las dos evoluciones suben en el mismo partido, se muestran juntas
  const titulo = fin ? "¡Evolución completada!" : `¡Etapa ${a.etapa} de ${evo.etapas.length} completada!`;
  if (evoListaParaMostrar && !Array.isArray(evoListaParaMostrar)) evoListaParaMostrar = { cartas: [...evoListaParaMostrar.cartas, ...dadas], titulo: "¡Tus evoluciones subieron!" };
  else evoListaParaMostrar = { cartas: dadas, titulo };
}
// (compatibilidad con el nombre viejo)
const terminarEvolucion = completarEtapa;

// La apertura de la carta evolucionada se muestra después del partido (al volver a una pantalla)
let evoListaParaMostrar = null;
function mostrarEvolucionPendiente() {
  if (!evoListaParaMostrar) return false;
  const { cartas, titulo } = Array.isArray(evoListaParaMostrar) ? { cartas: evoListaParaMostrar, titulo: "¡Evolución completada!" } : evoListaParaMostrar;
  evoListaParaMostrar = null;
  mostrarApertura(cartas, titulo);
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
  const llenas = evos.activas.length >= MAX_EVOS_ACTIVAS;
  const cab = $("#evos-cupo");
  if (cab) cab.innerHTML = `Evoluciones en curso: <b>${evos.activas.length}/${MAX_EVOS_ACTIVAS}</b>`;
  // primero las que están en curso
  const orden = [...EVOLUCIONES].sort((x, y) => (evoActivaDe(y.id) ? 1 : 0) - (evoActivaDe(x.id) ? 1 : 0));
  cont.innerHTML = orden.map((evo) => {
    const hecha = evos.hechas[evo.id];
    const a = evoActivaDe(evo.id);
    const activa = !!a;
    const etapaAct = activa ? a.etapa || 0 : hecha ? evo.etapas.length : 0;
    const carta = activa ? CARTA_POR_ID[a.carta] : hecha ? CARTA_POR_ID[hecha] : null;
    const orig = activa ? CARTA_POR_ID[a.orig || a.carta] : null;
    const etapasHTML = evo.etapas.map((e, k) => {
      const estado = k < etapaAct ? "lista" : k === etapaAct && activa ? "actual" : "bloq";
      const tareas = e.tareas.map((t) => {
        const v = estado === "lista" ? t.meta : estado === "actual" ? Math.min(t.meta, a.prog[t.id] || 0) : 0;
        return `<li><span>${esc(t.txt)}</span><div class="objetivo-pista"><div style="width:${(v / t.meta) * 100}%"></div></div><b>${v}/${t.meta}</b></li>`;
      }).join("");
      const extra = e.extra && e.extra.pos ? ` · ${typeof e.extra.pos === "function" ? "+ " + textoPos(e.extra) : "nueva posición " + e.extra.pos}` : "";
      return `<div class="evo-etapa ${estado}"><div class="evo-etapa-cab"><span class="evo-etapa-num">${estado === "lista" ? "✓" : k + 1}</span>
        <b>Etapa ${k + 1}</b><span class="evo-bonus">+${e.bonus}${extra}</span></div><ul class="evo-tareas">${tareas}</ul></div>`;
    }).join("");
    const n = candidatasEvo(evo).length;
    const accion = hecha ? `<span class="objetivo-estado">✓ Completada</span>`
      : activa ? `<button class="btn chico" data-abandonar="${evo.id}">Abandonar</button>`
      : llenas ? `<small class="evo-nota">Ya tenés ${MAX_EVOS_ACTIVAS} en curso: terminá o abandoná una</small>`
      : `<button class="btn chico principal" data-elegir="${evo.id}"${n ? "" : " disabled"}>${n ? `Elegir carta (${n})` : "No tenés cartas que entren"}</button>`;
    const previa = activa && orig ? cartaEvolucionada(orig, evo, evo.etapas.length) : null;
    return `<div class="evo${activa ? " activa" : ""}${hecha ? " hecha" : ""}${evo.zarpada ? " zarpada" : ""}">
      <div class="evo-cabecera"><div><h3>${evo.zarpada ? `<span class="evo-fuego-tag">🔥 ZARPADA</span> ` : ""}${esc(evo.nombre)} <span class="evo-bonus">+${bonusTotal(evo)} en ${evo.etapas.length} etapas</span></h3><small>${esc(evo.acepta)}</small></div>${accion}</div>
      ${carta ? `<div class="evo-carta"><div class="carta chica nivel-${nivelCarta(carta)}" data-id="${esc(carta.id)}">${cartaHTML(carta)}</div>
        ${previa ? `<span class="evo-flecha">→</span><div class="carta chica nivel-promo-evo evo-previa" title="Así queda al final">${cartaHTML(previa)}</div>` : ""}</div>` : ""}
      <div class="evo-etapas">${etapasHTML}</div></div>`;
  }).join("");
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".carta[data-id]").forEach((el) => (el.onclick = () => abrirFichaCarta(CARTA_POR_ID[el.dataset.id])));
  cont.querySelectorAll("[data-elegir]").forEach((b) => (b.onclick = () => elegirCartaEvo(evoPorId(b.dataset.elegir))));
  cont.querySelectorAll("[data-abandonar]").forEach((b) => (b.onclick = () => abandonarEvolucion(b.dataset.abandonar)));
}

// Elegir la carta: al tocar una se ve la VISTA PREVIA (antes → después de cada etapa) y se confirma
function elegirCartaEvo(evo) {
  const lista = candidatasEvo(evo);
  $("#evo-elegir-titulo").textContent = `${evo.nombre}: elegí la carta`;
  $("#evo-previa").innerHTML = `<p class="evo-previa-ayuda">Tocá una carta para ver cómo queda.</p>`;
  $("#evo-elegir-cartas").innerHTML = lista.slice(0, 120).map((c) =>
    `<div class="carta chica nivel-${nivelCarta(c)}" data-id="${esc(c.id)}">${cartaHTML(c)}</div>`).join("");
  $("#evo-elegir-cartas").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  $("#evo-elegir-cartas").querySelectorAll(".carta[data-id]").forEach((el) => (el.onclick = () => {
    const c = CARTA_POR_ID[el.dataset.id];
    $("#evo-elegir-cartas").querySelectorAll(".carta").forEach((x) => x.classList.toggle("elegida", x === el));
    const pasos = evo.etapas.map((_, k) => cartaEvolucionada(c, evo, k + 1));
    $("#evo-previa").innerHTML = `<div class="evo-previa-fila">
        <div class="evo-previa-item"><div class="carta chica nivel-${nivelCarta(c)}">${cartaHTML(c)}</div><small>Hoy</small></div>
        ${pasos.map((p, k) => `<span class="evo-flecha">→</span><div class="evo-previa-item"><div class="carta chica nivel-promo-evo">${cartaHTML(p)}</div><small>Etapa ${k + 1}</small></div>`).join("")}
      </div>
      <button class="btn principal" id="evo-confirmar">Evolucionar a ${esc(c.n)} (${c.val} → ${pasos[pasos.length - 1].val})</button>`;
    $("#evo-previa").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
    $("#evo-confirmar").onclick = () => { $("#modal-evo").classList.remove("abierto"); empezarEvolucion(evo.id, c.id); };
    $("#evo-previa").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }));
  $("#modal-evo").classList.add("abierto");
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-evoluciones")) $("#btn-evoluciones").onclick = abrirEvoluciones;
  if ($("#evo-cerrar")) $("#evo-cerrar").onclick = () => $("#modal-evo").classList.remove("abierto");
});
