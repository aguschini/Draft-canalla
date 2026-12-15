// ===================== DESAFÍOS DE CREACIÓN DE PLANTILLAS (SBC) =====================
// Entregás cartas de tu colección (se gastan) y a cambio recibís un premio.
// Están pensados para ser difíciles: los premios grandes piden muchas cartas buenas.

const CLAVE_SBC = "draftCanalla.sbc.v1";

// Requisitos: cada uno es [texto, función que recibe la lista de cartas y dice si se cumple]
const promedio = (cs) => (cs.length ? cs.reduce((s, c) => s + c.val, 0) / cs.length : 0);
const cuantos = (cs, f) => cs.filter(f).length;
const R = {
  todas: (n) => [`${n} cartas`, (cs) => cs.length === n],
  media: (m) => [`Media del grupo: ${m} o más`, (cs) => cs.length > 0 && Math.round(promedio(cs) * 10) / 10 >= m],
  minNivel: (n, nv, txt) => [`Mínimo ${n} ${txt}`, (cs) => cuantos(cs, (c) => !esEspecial(c) && nivel(c.val) === nv) >= n],
  soloNivel: (nv, txt) => [`Todas ${txt}`, (cs) => cs.length > 0 && cs.every((c) => !esEspecial(c) && nivel(c.val) === nv)],
  epoca: (desde, hasta) => [`Todas de ${desde} a ${hasta}`, (cs) => cs.length > 0 && cs.every((c) => c.anio >= desde && c.anio <= hasta)],
  distintos: (n) => [`Mínimo ${n} jugadores distintos`, (cs) => new Set(cs.map(persona)).size >= n],
  mejores: (n) => [`Mínimo ${n} cartas de "Mejor temporada"`, (cs) => cuantos(cs, esMejor) >= n],
  heroes: (n) => [`Mínimo ${n} ${n === 1 ? "Héroe" : "Héroes"}`, (cs) => cuantos(cs, (c) => c.heroe) >= n],
  iconos: (n) => [`Mínimo ${n} ${n === 1 ? "Ícono" : "Íconos"}`, (cs) => cuantos(cs, (c) => c.icono) >= n],
  temporada: (n, anio) => [`Mínimo ${n} cartas de ${anio}`, (cs) => cuantos(cs, (c) => c.anio === anio) >= n],
  promos: (n) => [`Mínimo ${n} ${n === 1 ? "carta de promo" : "cartas de promo"}`, (cs) => cuantos(cs, (c) => c.promo) >= n],
  promoTipo: (n, tipo) => [`Mínimo ${n} ${n === 1 ? "carta" : "cartas"} ${PROMOS[tipo].nombre}`, (cs) => cuantos(cs, (c) => c.promo === tipo) >= n],
  noventa: (n) => [`Mínimo ${n} ${n === 1 ? "carta" : "cartas"} de 90 o más`, (cs) => cuantos(cs, (c) => c.val >= 90) >= n],
  quimica: (n) => [`Química del equipo: ${n} o más`, () => sbcQuimica().total >= n],
  linea: (n, ln, txt) => [`Mínimo ${n} ${txt}`, (cs) => cuantos(cs, (c) => lineaDe(c) === ln) >= n],
};

const DESAFIOS = [
  { id: "bronce", nombre: "Bronce de barrio", repetible: true, premio: "plata",
    desc: "Para darle uso a las repetidas de bronce.",
    req: [R.todas(11), R.soloNivel("bronce", "de bronce"), R.distintos(8)] },
  { id: "plata", nombre: "Plata pura", repetible: true, premio: "oro",
    desc: "Once de plata que valgan la pena.",
    req: [R.todas(11), R.soloNivel("plata", "de plata"), R.media(70), R.distintos(10)] },
  { id: "cantera", nombre: "Pibes de la cantera", repetible: false, premio: "heroe",
    desc: "Los de ahora: todo de 2019 en adelante.",
    req: [R.todas(11), R.epoca(2019, 2026), R.media(73), R.minNivel(5, "oro", "de oro"), R.distintos(11)] },
  { id: "dosmil", nombre: "Los 2000", repetible: false, premio: "carta:Chelito Delgado|Héroe",
    desc: "La década de Chelito y Figueroa.",
    req: [R.todas(11), R.epoca(2000, 2009), R.media(76), R.minNivel(7, "oro", "de oro"), R.distintos(11)] },
  { id: "conmebol", nombre: "Noche de la Conmebol", repetible: false, premio: "carta:Rubén Da Silva|Héroe",
    desc: "Para el goleador de la remontada al Mineiro.",
    req: [R.todas(11), R.media(78), R.minNivel(9, "oro", "de oro"), R.linea(3, "DEL", "delanteros"), R.heroes(1), R.distintos(11)] },
  // --- Elegí 1 de 3 ---
  { id: "pickheroe", nombre: "Elegí tu héroe", repetible: true, premio: "pick-heroe",
    desc: "Te muestran 3 Héroes y te quedás con uno.",
    req: [R.todas(11), R.media(82), R.minNivel(9, "oro", "de oro"), R.distintos(11)] },
  { id: "pickcampeon", nombre: "Elegí tu campeón", repetible: true, premio: "pick-campeon",
    desc: "Te muestran 3 Campeones y te quedás con uno.",
    req: [R.todas(11), R.media(81), R.promos(1), R.distintos(11)] },
  { id: "pickmomento", nombre: "Elegí tu momento", repetible: true, premio: "pick-momento",
    desc: "Te muestran 3 Momentos y te quedás con uno.",
    req: [R.todas(11), R.media(85), R.promos(3), R.heroes(1), R.distintos(11)] },
  { id: "pickicono", nombre: "Elegí tu ícono", repetible: false, premio: "pick-icono",
    desc: "El más difícil: te muestran 3 Íconos y te quedás con uno.",
    req: [R.todas(11), R.media(87), R.iconos(1), R.heroes(2), R.promos(3), R.distintos(11)] },
  // --- Promos ---
  { id: "camp2018", nombre: "Campeones de la Copa Argentina", repetible: true, premio: "promo:campeon:2018",
    desc: "Mendoza 2018: un Campeón de la Copa Argentina al azar.",
    req: [R.todas(11), R.temporada(3, 2018), R.media(74), R.distintos(11)] },
  { id: "camp2023", nombre: "Campeones de la Copa de la Liga", repetible: true, premio: "promo:campeon:2023",
    desc: "Santiago del Estero 2023: un Campeón de la Copa de la Liga al azar.",
    req: [R.todas(11), R.temporada(3, 2023), R.media(76), R.distintos(11)] },
  { id: "camp2025", nombre: "Campeones de Liga 2025", repetible: true, premio: "promo:campeon:2025",
    desc: "El mejor equipo del año: un Campeón de Liga 2025 al azar.",
    req: [R.todas(11), R.temporada(3, 2025), R.media(78), R.distintos(11)] },
  { id: "camp2026", nombre: "Campeones de la Supercopa", repetible: true, premio: "promo:campeon:2026",
    desc: "Supercopa Internacional 2026: un Campeón de la Supercopa al azar.",
    req: [R.todas(11), R.temporada(3, 2026), R.media(79), R.distintos(11)] },
  { id: "clasico", nombre: "Semana del clásico", repetible: true, premio: "promo:clasico",
    desc: "Un Héroe del clásico al azar.",
    req: [R.todas(11), R.media(80), R.minNivel(8, "oro", "de oro"), R.heroes(1), R.distintos(11)] },
  { id: "momento", nombre: "Momento histórico", repetible: true, premio: "promo:momento",
    desc: "Un Momento al azar (Poy, Kempes, Da Silva, Broun, Ruben...).",
    req: [R.todas(11), R.media(84), R.promos(2), R.heroes(1), R.iconos(1), R.distintos(11)] },
  // --- Promos nuevas (dic-2026) ---
  { id: "corazon", nombre: "Corazón canalla", repetible: true, premio: "promo:corazon",
    desc: "Los que dejaban todo: un Corazón Canalla al azar.",
    req: [R.todas(11), R.media(79), R.minNivel(7, "oro", "de oro"), R.distintos(11)] },
  { id: "pibes", nombre: "Hechos en Arroyito", repetible: true, premio: "promo:cantera",
    desc: "Todo de 2018 en adelante: una carta de Cantera al azar.",
    req: [R.todas(11), R.epoca(2018, 2026), R.media(77), R.distintos(11)] },
  { id: "debut", nombre: "Primera vez", repetible: true, premio: "promo:debut",
    desc: "Un Debut soñado al azar.",
    req: [R.todas(11), R.media(78), R.promoTipo(1, "cantera"), R.distintos(11)] },
  { id: "regreso", nombre: "Vuelta a casa", repetible: true, premio: "promo:regreso",
    desc: "Un Regreso a casa al azar.",
    req: [R.todas(11), R.media(80), R.promos(1), R.distintos(11)] },
  { id: "dupla", nombre: "Socios", repetible: true, premio: "promo:dupla",
    desc: "Una carta de Dupla al azar.",
    req: [R.todas(11), R.media(81), R.linea(3, "MED", "volantes"), R.linea(3, "DEL", "delanteros"), R.promos(1), R.distintos(11)] },
  { id: "cambio", nombre: "Todoterreno", repetible: true, premio: "promo:cambio",
    desc: "Un Cambio de puesto al azar.",
    req: [R.todas(11), R.media(81), R.linea(4, "DEF", "defensores"), R.linea(4, "MED", "volantes"), R.heroes(1), R.distintos(11)] },
  { id: "copera", nombre: "Noche de Copa", repetible: true, premio: "promo:copera",
    desc: "Una Noche copera al azar.",
    req: [R.todas(11), R.media(83), R.promoTipo(1, "campeon"), R.heroes(1), R.distintos(11)] },
  { id: "decada10", nombre: "La década del 2010", repetible: false, premio: "pick-promo",
    desc: "Todo de 2010 a 2019. Te muestran 3 promos y elegís una.",
    req: [R.todas(11), R.epoca(2010, 2019), R.media(80), R.minNivel(8, "oro", "de oro"), R.distintos(11)] },
  { id: "picktots", nombre: "Elegí tu TOTS", repetible: true, premio: "pick-tots",
    desc: "Te muestran 3 TOTS de 84 o más y te quedás con uno.",
    req: [R.todas(11), R.media(82), R.promoTipo(2, "tots"), R.distintos(11)] },
  { id: "noventa", nombre: "Club de los 90", repetible: false, premio: "pick-icono",
    desc: "Cinco cartas de 90 o más en el mismo equipo.",
    req: [R.todas(11), R.media(86), R.noventa(5), R.promos(3), R.distintos(11)] },
  { id: "afuera", nombre: "Brillaron afuera", repetible: true, premio: "promo:afuera",
    desc: "El más caro de las promos: una carta de Brillaron afuera.",
    req: [R.todas(11), R.media(87), R.iconos(1), R.heroes(2), R.promos(4), R.distintos(11)] },
  // --- con química (se arman en la cancha, como en el FIFA) ---
  { id: "oncequimica", nombre: "Once con química", repetible: true, premio: "pick-promo",
    desc: "Armalo bien en la cancha: posiciones y química cuentan.",
    req: [R.todas(11), R.media(79), R.quimica(25), R.distintos(11)] },
  { id: "quimicatotal", nombre: "Química perfecta", repetible: false, premio: "pick-icono",
    desc: "33 de química: todos en su puesto y bien conectados.",
    req: [R.todas(11), R.media(82), R.quimica(33), R.distintos(11)] },
  { id: "dorado", nombre: "Equipo de oro", repetible: false, premio: "icono-baby",
    desc: "Once de oro de verdad.",
    req: [R.todas(11), R.soloNivel("oro", "de oro"), R.media(80), R.mejores(4), R.distintos(11)] },
  { id: "leyenda", nombre: "Leyenda canalla", repetible: false, premio: "icono-medio",
    desc: "Solo para colecciones grandes.",
    req: [R.todas(11), R.media(83), R.heroes(2), R.iconos(1), R.distintos(11)] },
  { id: "matador", nombre: "El Matador", repetible: false, premio: "carta:Mario Kempes|Prime",
    desc: "El desafío más difícil del juego: Kempes Prime 96.",
    req: [R.todas(11), R.media(86), R.iconos(3), R.heroes(3), R.distintos(11)] },
];

let sbcHechos = cargarSbc();
let sbcActual = null;      // desafío abierto
let sbcElegidas = Array(11).fill(null); // id de la carta en cada puesto de la cancha (null = vacío)
let sbcFormacion = "4-3-3";
let sbcDestino = null;                  // puesto vacío elegido para la próxima carta
let sbcFiltro = { texto: "", niv: "", orden: "rep", limite: 80 };

function cargarSbc() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SBC)) || {}; } catch (e) { return {}; }
}
function guardarSbc() {
  try { localStorage.setItem(CLAVE_SBC, JSON.stringify(sbcHechos)); } catch (e) {}
}

// ---------- lista de desafíos ----------
function abrirDesafios() {
  mostrarPantalla("pantalla-sbc");
  dibujarDesafios();
}

function dibujarDesafios() {
  $("#sbc-lista").innerHTML = DESAFIOS.map((d) => {
    const hecho = !d.repetible && sbcHechos[d.id];
    const veces = sbcHechos[d.id] || 0;
    return `<button class="sbc-tarjeta${hecho ? " hecho" : ""}" data-id="${d.id}"${hecho ? " disabled" : ""}>
      <span class="sbc-premio">🎁 ${esc(nombrePremio(d.premio))}</span>
      <b>${esc(d.nombre)}</b>
      <small>${esc(d.desc)}</small>
      <ul>${d.req.map(([txt]) => `<li>${esc(txt)}</li>`).join("")}</ul>
      <span class="sbc-estado">${hecho ? "✓ Completado" : d.repetible ? `Repetible${veces ? ` · hecho ${veces} ${veces === 1 ? "vez" : "veces"}` : ""}` : "Una sola vez"}</span>
    </button>`;
  }).join("");
  document.querySelectorAll(".sbc-tarjeta:not(.hecho)").forEach((b) => (b.onclick = () => abrirDesafio(b.dataset.id)));
}

// ---------- armado de un desafío ----------
function abrirDesafio(id) {
  sbcActual = DESAFIOS.find((d) => d.id === id);
  sbcElegidas = Array(11).fill(null);
  sbcDestino = null;
  sbcFiltro = { texto: "", niv: "", orden: sbcFiltro.orden || "rep", limite: 80 };
  $("#sbc-texto").value = "";
  $("#sbc-nivel").value = "";
  mostrarPantalla("pantalla-sbc-armado");
  dibujarArmado();
}

const cartasElegidas = () => sbcElegidas.filter(Boolean).map((id) => CARTA_POR_ID[id]);
const puestosSbc = () => FORMACIONES[sbcFormacion].slice(0, 11).map(([rol, x, y]) => ({ rol, x, y }));
// Química del equipo del SBC (misma regla que el draft y el Squad Builder)
function sbcQuimica() {
  const P = puestosSbc();
  return quimicaEquipo(sbcElegidas.map((id, i) => (id ? { c: CARTA_POR_ID[id], rol: P[i].rol } : null)).filter(Boolean));
}
// Pone una carta en la cancha: en el puesto elegido, o en el primero donde juega de titular natural
function ponerEnSbc(id) {
  const c = CARTA_POR_ID[id], P = puestosSbc();
  let i = sbcDestino != null && !sbcElegidas[sbcDestino] ? sbcDestino : -1;
  if (i < 0) i = P.findIndex((p, k) => !sbcElegidas[k] && aptitud(c, p.rol) === 0);
  if (i < 0) i = P.findIndex((p, k) => !sbcElegidas[k] && aptitud(c, p.rol) === 1);
  if (i < 0) i = sbcElegidas.findIndex((x) => !x);
  if (i < 0) return;
  sbcElegidas[i] = id;
  sbcDestino = null;
}
const usadasDe = (id) => sbcElegidas.filter((x) => x === id).length;

function dibujarArmado() {
  const d = sbcActual;
  const cs = cartasElegidas();
  const n = 11;
  $("#sbc-titulo").textContent = d.nombre;
  $("#sbc-premio").textContent = `Premio: ${nombrePremio(d.premio)}`;
  // la cancha: 11 puestos de la formación, con la química de cada uno
  const P = puestosSbc();
  const q = sbcQuimica();
  let k = 0;
  $("#sbc-casilleros").innerHTML = P.map((p, i) => {
    const id = sbcElegidas[i];
    const pos = `style="left:${p.x}%;top:${p.y}%"`;
    if (!id) return `<button class="ficha vacia en-cancha${sbcDestino === i ? " destino destino-0" : ""}" data-i="${i}" ${pos}><span class="ficha-mas">+</span><span class="ficha-rol">${p.rol}</span></button>`;
    const c = CARTA_POR_ID[id];
    const apt = aptitud(c, p.rol);
    const pts = q.porJugador[k++] ?? 0;
    return `<button class="ficha llena en-cancha nivel-${nivelCarta(c)}" data-i="${i}" ${pos} title="Sacar a ${esc(c.n)}"><span class="ficha-val">${c.val}</span>${marcaFuera(apt, p.rol)}<span class="ficha-nombre">${esc(apellido(c.n))}</span><span class="ficha-pie"><span class="ficha-rol">${p.rol}</span><span class="ficha-anio">${String(c.anio).slice(2)}</span></span>${puntosQuimicaHTML(pts)}</button>`;
  }).join("");
  $("#sbc-casilleros").querySelectorAll(".ficha").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i;
    if (sbcElegidas[i]) sbcElegidas[i] = null; else sbcDestino = sbcDestino === i ? null : i;
    dibujarArmado();
  }));
  $("#sbc-quimica").innerHTML = textoQuimica(q);
  // requisitos
  const estados = d.req.map(([txt, f]) => [txt, f(cs)]);
  $("#sbc-requisitos").innerHTML = estados.map(([txt, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? "✓" : "✗"} ${esc(txt)}</li>`).join("") +
    `<li class="sbc-media">Media actual: <b>${cs.length ? (Math.round(promedio(cs) * 10) / 10).toString().replace(".", ",") : "–"}</b></li>`;
  const listo = estados.every(([, ok]) => ok);
  $("#btn-sbc-canjear").disabled = !listo;
  // cartas disponibles (de tu colección)
  const texto = sbcFiltro.texto.trim().toLowerCase();
  const lista = CARTAS.filter((c) => {
    const tengo = coleccion.cartas[c.id] || 0;
    if (tengo - usadasDe(c.id) <= 0) return false;
    if (sbcFiltro.niv && (sbcFiltro.niv === "promo" ? !c.promo : sbcFiltro.niv === "especial" ? !esEspecial(c) : nivelCarta(c) !== sbcFiltro.niv)) return false;
    if (texto && !c.n.toLowerCase().includes(texto) && String(c.anio) !== texto) return false;
    return true;
  }).sort((a, b) => {
    const o = sbcFiltro.orden;
    if (o === "mayor") return b.val - a.val || a.anio - b.anio;
    if (o === "menor") return a.val - b.val || a.anio - b.anio;
    if (o === "anio") return a.anio - b.anio || a.val - b.val;
    // primero las repetidas, después de menor a mayor media (así gastás lo que menos sirve)
    const ra = (coleccion.cartas[a.id] || 0) > 1 ? 0 : 1, rb = (coleccion.cartas[b.id] || 0) > 1 ? 0 : 1;
    return ra - rb || a.val - b.val;
  });
  const cont = $("#sbc-cartas");
  cont.innerHTML = lista.length ? lista.slice(0, sbcFiltro.limite).map((c) => {
    const libres = (coleccion.cartas[c.id] || 0) - usadasDe(c.id);
    const enEquipo = typeof equipo !== "undefined" && [...equipo.titulares, ...equipo.suplentes].includes(c.id);
    return `<button class="carta chica elegible nivel-${nivelCarta(c)}" data-id="${esc(c.id)}">${cartaHTML(c).replace(`src="${LOGO}"`, "")}${
      libres > 1 ? `<span class="copias">×${libres}</span>` : ""}${enEquipo && libres === 1 ? `<span class="etiqueta-repe">EN TU EQUIPO</span>` : ""}</button>`;
  }).join("") : `<p class="album-vacio">No tenés más cartas con ese filtro.</p>`;
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".elegible").forEach((b) => (b.onclick = () => {
    if (sbcElegidas.every(Boolean)) return;
    ponerEnSbc(b.dataset.id);
    dibujarArmado();
  }));
  const resto = lista.length - sbcFiltro.limite;
  $("#btn-sbc-mas").hidden = resto <= 0;
  $("#btn-sbc-mas").textContent = `Mostrar más (${resto})`;
}

async function canjear() {
  const d = sbcActual;
  const cs = cartasElegidas();
  if (!d.req.every(([, f]) => f(cs))) return;
  if (!(await confirmar(`Vas a entregar estas ${cs.length} cartas (se van de tu colección) a cambio de: ${nombrePremio(d.premio)}.`, { titulo: "¿Canjear el desafío?", si: "Canjear" }))) return;
  sbcElegidas.filter(Boolean).forEach((id) => {
    coleccion.cartas[id] = (coleccion.cartas[id] || 0) - 1;
    if (coleccion.cartas[id] <= 0) delete coleccion.cartas[id];
  });
  guardarColeccion();
  if (typeof limpiarEquipo === "function") limpiarEquipo();
  sbcHechos[d.id] = (sbcHechos[d.id] || 0) + 1;
  guardarSbc();
  if (typeof registrarEvento === "function") registrarEvento("sbc");
  sbcElegidas = Array(11).fill(null);
  entregarPremio(d.premio, d.nombre, abrirDesafios);
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-sbc").onclick = abrirDesafios;
  $("#btn-sbc-volver").onclick = abrirDesafios;
  $("#btn-sbc-limpiar").onclick = () => { sbcElegidas = Array(11).fill(null); sbcDestino = null; dibujarArmado(); };
  // formación del SBC (si cambia, las cartas se reacomodan)
  $("#sbc-formacion").innerHTML = Object.keys(FORMACIONES).map((f) => `<option value="${f}">${f}</option>`).join("");
  $("#sbc-formacion").value = sbcFormacion;
  $("#sbc-formacion").oninput = (e) => {
    const ids = sbcElegidas.filter(Boolean);
    sbcFormacion = e.target.value;
    sbcElegidas = Array(11).fill(null);
    sbcDestino = null;
    ids.forEach(ponerEnSbc);
    dibujarArmado();
  };
  $("#btn-sbc-canjear").onclick = canjear;
  $("#btn-sbc-mas").onclick = () => { sbcFiltro.limite += 120; dibujarArmado(); };
  $("#sbc-texto").oninput = (e) => { sbcFiltro.texto = e.target.value; sbcFiltro.limite = 80; dibujarArmado(); };
  $("#sbc-nivel").oninput = (e) => { sbcFiltro.niv = e.target.value; sbcFiltro.limite = 80; dibujarArmado(); };
  $("#sbc-orden").oninput = (e) => { sbcFiltro.orden = e.target.value; sbcFiltro.limite = 80; dibujarArmado(); };
  // cada promo como opción del filtro (salen de PROMOS)
  Object.entries(PROMOS).forEach(([k, P]) => {
    const o = document.createElement("option");
    o.value = `promo-${k}`; o.textContent = `${P.simbolo} ${P.nombre}`;
    $("#sbc-nivel").appendChild(o);
  });
});
