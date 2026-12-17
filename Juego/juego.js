// ===== Draft Canalla — lógica del juego =====

// ---------- posiciones ----------
// Cada jugador tiene sus posiciones naturales (j.q, la primera es la principal).
// En cualquier otro puesto de la cancha queda "fuera de posición":
//   naranja (puesto parecido, ej. un MI de MC) -> −3 · rojo (nada que ver, ej. un arquero de DC) -> −6
const PENALIZACION = [0, 3, 6];
const PARECIDAS = [
  ["DFC", "LI"], ["DFC", "LD"], ["DFC", "CAI"], ["DFC", "CAD"], ["DFC", "MCD"],
  ["LI", "LD"], ["LI", "MI"], ["LD", "MD"], ["CAI", "MI"], ["CAD", "MD"], ["CAI", "EI"], ["CAD", "ED"],
  ["CAI", "LD"], ["CAD", "LI"], ["CAI", "CAD"],
  ["MCD", "MC"], ["MC", "MCO"], ["MC", "MI"], ["MC", "MD"], ["MI", "MD"], ["MCO", "MI"], ["MCO", "MD"],
  ["MCO", "DC"], ["MCO", "EI"], ["MCO", "ED"], ["MI", "EI"], ["MD", "ED"], ["EI", "ED"], ["EI", "DC"], ["ED", "DC"],
];
const CERCA = {};
PARECIDAS.forEach(([a, b]) => { (CERCA[a] = CERCA[a] || new Set()).add(b); (CERCA[b] = CERCA[b] || new Set()).add(a); });
// Un lateral es natural también de carrilero (y al revés)
const EQUIVALE = { CAI: "LI", CAD: "LD", LI: "CAI", LD: "CAD" };

// 0 = en su posición · 1 = fuera de posición leve (naranja) · 2 = muy fuera de posición (rojo)
function aptitud(j, rol) {
  const q = j.q || [];
  if (q.includes(rol) || (EQUIVALE[rol] && q.includes(EQUIVALE[rol]))) return 0;
  if (rol === "POR" || q.includes("POR")) return 2;
  const cerca = CERCA[rol] || new Set();
  return q.some((x) => cerca.has(x) || (EQUIVALE[x] && cerca.has(EQUIVALE[x]))) ? 1 : 2;
}
const valEn = (j, rol) => j.val - PENALIZACION[aptitud(j, rol)];

// Línea de un jugador según su posición principal (para el banco y los filtros)
const LINEA_DE = { POR: "ARQ", DFC: "DEF", LI: "DEF", LD: "DEF", CAI: "DEF", CAD: "DEF",
  MCD: "MED", MC: "MED", MCO: "MED", MI: "MED", MD: "MED", EI: "DEL", ED: "DEL", DC: "DEL" };
const lineaDe = (j) => LINEA_DE[(j.q || [])[0]] || j.p;
const BANCO_LINEA = { POR: "ARQ", SDEF: "DEF", SMED: "MED", SDEL: "DEL" };

// Marca de fuera de posición (para cartas y fichas)
function marcaFuera(apt, rol) {
  if (!apt) return "";
  const txt = apt === 1 ? `Fuera de posición en ${rol} (−${PENALIZACION[1]})` : `Muy fuera de posición en ${rol} (−${PENALIZACION[2]})`;
  return `<span class="fuera fuera-${apt}" title="${txt}">!</span>`;
}

// x: % desde la izquierda, y: % desde arriba (el arco rival está arriba).
// Separación mínima entre fichas: si dos están a menos de 20% en horizontal, quedan a 18,5% o más en vertical.
const DEF4 = [["LI", 12, 67], ["DFC", 37, 72], ["DFC", 63, 72], ["LD", 88, 67]];
const DEF3 = [["DFC", 25, 71], ["DFC", 50, 73], ["DFC", 75, 71]];
const POR = [["POR", 50, 92]]; // (la cancha deja ver lo que sobresale abajo: así se ven los puntos de química del arquero)

const DEF5 = [["CAI", 10, 62], ["DFC", 30, 72], ["DFC", 50, 72], ["DFC", 70, 72], ["CAD", 90, 62]];

// Formaciones estilo EA FC (las "(2)", "(3)"... son variantes con distinto mediocampo o ataque)
const FORMACIONES = {
  // --- línea de 4 ---
  "4-3-3": [["EI", 15, 15], ["DC", 50, 11], ["ED", 85, 15], ["MC", 22, 42], ["MC", 50, 48], ["MC", 78, 42], ...DEF4, ...POR],
  "4-3-3 (2)": [["EI", 15, 15], ["DC", 50, 11], ["ED", 85, 15], ["MC", 22, 42], ["MCD", 50, 50], ["MC", 78, 42], ...DEF4, ...POR],
  "4-3-3 (3)": [["EI", 15, 14], ["DC", 50, 10], ["ED", 85, 14], ["MC", 50, 30], ["MCD", 35, 50], ["MCD", 65, 50], ...DEF4, ...POR],
  "4-3-3 (4)": [["EI", 15, 15], ["DC", 50, 10], ["ED", 85, 15], ["MC", 25, 46], ["MCO", 50, 29], ["MC", 75, 46], ...DEF4, ...POR],
  "4-4-2": [["DC", 35, 12], ["DC", 65, 12], ["MI", 12, 40], ["MC", 37, 45], ["MC", 63, 45], ["MD", 88, 40], ...DEF4, ...POR],
  "4-4-2 (2)": [["DC", 35, 12], ["DC", 65, 12], ["MI", 12, 40], ["MCD", 37, 50], ["MCD", 63, 50], ["MD", 88, 40], ...DEF4, ...POR],
  "4-4-1-1": [["DC", 50, 9], ["MCO", 50, 28], ["MI", 12, 40], ["MC", 34, 47], ["MC", 66, 47], ["MD", 88, 40], ...DEF4, ...POR],
  "4-2-3-1": [["DC", 50, 10], ["MI", 15, 32], ["MCO", 50, 30], ["MD", 85, 32], ["MCD", 35, 51], ["MCD", 65, 51], ...DEF4, ...POR],
  "4-2-3-1 (2)": [["DC", 50, 10], ["MCO", 18, 30], ["MCO", 50, 29], ["MCO", 82, 30], ["MCD", 35, 51], ["MCD", 65, 51], ...DEF4, ...POR],
  "4-2-2-2": [["DC", 35, 12], ["DC", 65, 12], ["MCO", 18, 33], ["MCO", 82, 33], ["MCD", 37, 52], ["MCD", 63, 52], ...DEF4, ...POR],
  "4-2-4": [["EI", 12, 15], ["DC", 37, 11], ["DC", 63, 11], ["ED", 88, 15], ["MC", 35, 44], ["MC", 65, 44], ...DEF4, ...POR],
  "4-2-1-3": [["EI", 15, 15], ["DC", 50, 10], ["ED", 85, 15], ["MCO", 50, 30], ["MCD", 33, 50], ["MCD", 67, 50], ...DEF4, ...POR],
  "4-1-2-1-2": [["DC", 35, 9], ["DC", 65, 9], ["MCO", 50, 29], ["MC", 24, 42], ["MC", 76, 42], ["MCD", 50, 50], ...DEF4, ...POR],
  "4-1-2-1-2 (2)": [["DC", 35, 10], ["DC", 65, 10], ["MCO", 50, 29], ["MI", 14, 40], ["MD", 86, 40], ["MCD", 50, 50], ...DEF4, ...POR],
  "4-1-3-2": [["DC", 35, 11], ["DC", 65, 11], ["MI", 14, 36], ["MC", 50, 33], ["MD", 86, 36], ["MCD", 50, 52], ...DEF4, ...POR],
  "4-1-4-1": [["DC", 50, 10], ["MI", 12, 34], ["MC", 34, 32], ["MC", 66, 32], ["MD", 88, 34], ["MCD", 50, 52], ...DEF4, ...POR],
  "4-3-1-2": [["DC", 35, 9], ["DC", 65, 9], ["MCO", 50, 28], ["MC", 24, 47], ["MCD", 50, 51], ["MC", 76, 47], ...DEF4, ...POR],
  "4-3-2-1": [["DC", 50, 9], ["MCO", 28, 27], ["MCO", 72, 27], ["MC", 22, 48], ["MC", 50, 48], ["MC", 78, 48], ...DEF4, ...POR],
  "4-5-1": [["DC", 50, 10], ["MI", 12, 33], ["MCO", 35, 30], ["MCO", 65, 30], ["MD", 88, 33], ["MCD", 50, 50], ...DEF4, ...POR],
  "4-5-1 (2)": [["DC", 50, 10], ["MI", 10, 36], ["MC", 30, 45], ["MC", 50, 45], ["MC", 70, 45], ["MD", 90, 36], ...DEF4, ...POR],
  // --- línea de 3 ---
  "3-4-3": [["EI", 15, 14], ["DC", 50, 10], ["ED", 85, 14], ["MI", 10, 40], ["MC", 37, 46], ["MC", 63, 46], ["MD", 90, 40], ...DEF3, ...POR],
  "3-4-1-2": [["DC", 35, 10], ["DC", 65, 10], ["MCO", 50, 29], ["MI", 10, 42], ["MC", 37, 48], ["MC", 63, 48], ["MD", 90, 42], ...DEF3, ...POR],
  "3-4-2-1": [["DC", 50, 9], ["MCO", 30, 28], ["MCO", 70, 28], ["MI", 10, 44], ["MC", 37, 49], ["MC", 63, 49], ["MD", 90, 44], ...DEF3, ...POR],
  "3-5-2": [["DC", 35, 10], ["DC", 65, 10], ["MI", 10, 42], ["MC", 31, 50], ["MCO", 50, 30], ["MC", 69, 50], ["MD", 90, 42], ...DEF3, ...POR],
  "3-1-4-2": [["DC", 35, 11], ["DC", 65, 11], ["MI", 10, 36], ["MC", 37, 34], ["MC", 63, 34], ["MD", 90, 36], ["MCD", 50, 54], ...DEF3, ...POR],
  // --- línea de 5 ---
  "5-3-2": [["DC", 35, 12], ["DC", 65, 12], ["MC", 25, 40], ["MC", 50, 45], ["MC", 75, 40], ...DEF5, ...POR],
  "5-2-1-2": [["DC", 35, 10], ["DC", 65, 10], ["MCO", 50, 29], ["MC", 30, 46], ["MC", 70, 46], ...DEF5, ...POR],
  "5-2-3": [["EI", 15, 15], ["DC", 50, 11], ["ED", 85, 15], ["MC", 32, 44], ["MC", 68, 44], ...DEF5, ...POR],
  "5-4-1": [["DC", 50, 11], ["MI", 14, 38], ["MC", 37, 44], ["MC", 63, 44], ["MD", 86, 38], ...DEF5, ...POR],
};

// Banco: 1 arquero, 2 defensores, 2 mediocampistas y 2 delanteros (en ese orden)
const BANCO = ["POR", "SDEF", "SDEF", "SMED", "SMED", "SDEL", "SDEL"];
const ROTULO_BANCO = { POR: "ARQ", SDEF: "DEF", SMED: "MED", SDEL: "DEL", RES: "" };
const N_RESERVAS = 5;
const N_OPCIONES = 5;

// ---------- utilidades ----------
const $ = (sel) => document.querySelector(sel);
const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];
function mezclar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function esc(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Identifica a cada jugador (hay homónimos, p. ej. dos Santiago García)
const clave = (j) => j.n + "|" + j.a.join(",");

// Mejor temporada de cada jugador (solo si tiene más de una carta; si empata, la más reciente)
const MEJOR_TEMPORADA = new Set();
JUGADORES.forEach((j) => {
  if (j.a.length < 2) return;
  let k = 0;
  j.v.forEach((v, i) => { if (v >= j.v[k]) k = i; });
  MEJOR_TEMPORADA.add(`${j.n}|${j.a[k]}`);
});
const esMejor = (j) => !j.icono && !j.heroe && !j.promo && MEJOR_TEMPORADA.has(`${j.n}|${j.anio}`);
const esPrime = (j) => !!j.icono && j.version === "Prime";
// Sello invisible que activa el diseño especial (lo usan cartas y fichas)
const selloEspecial = (j) => (esPrime(j) ? `<span class="sello sello-prime" title="Ícono Prime">★</span>`
  : esMejor(j) ? `<span class="sello sello-mejor" title="Su mejor temporada">★</span>` : "");

// ---------- estado ----------
let estado = null;

function nuevoDraft() {
  const opciones = mezclar(Object.keys(FORMACIONES)).slice(0, 5);
  estado = { formacion: null, puestos: [], usados: new Set(), puestoActivo: null, seleccion: null, ultimo: null, resumenVisto: false };
  mostrarPantalla("pantalla-formacion");
  const cont = $("#lista-formaciones");
  cont.innerHTML = "";
  opciones.forEach((nombre) => {
    const b = document.createElement("button");
    b.className = "tarjeta-formacion";
    b.innerHTML = `<div class="mini-cancha">${FORMACIONES[nombre]
      .map(([rol, x, y]) => `<span style="left:${x}%;top:${y}%">${rol}</span>`)
      .join("")}</div><strong>${nombre}</strong>`;
    b.onclick = () => elegirFormacion(nombre);
    cont.appendChild(b);
  });
}

function elegirFormacion(nombre) {
  estado.formacion = nombre;
  estado.puestos = [
    ...FORMACIONES[nombre].map(([rol, x, y]) => ({ grupo: "titular", rol, x, y, jugador: null })),
    ...BANCO.map((rol) => ({ grupo: "suplente", rol, jugador: null })),
    ...Array.from({ length: N_RESERVAS }, () => ({ grupo: "reserva", rol: "RES", jugador: null })),
  ];
  mostrarPantalla("pantalla-draft");
  dibujarDraft();
}

// ---------- opciones de un puesto ----------
function generarOpciones(rol) {
  const libres = JUGADORES.filter((j) => !estado.usados.has(persona(j)));
  let elegidos;
  if (rol === "RES") {
    elegidos = mezclar(libres).slice(0, N_OPCIONES);
  } else if (BANCO_LINEA[rol] && rol !== "POR") {
    elegidos = mezclar(libres.filter((j) => lineaDe(j) === BANCO_LINEA[rol])).slice(0, N_OPCIONES);
  } else {
    // Titulares (y arquero suplente): jugadores de ese puesto; si no alcanzan, de puestos parecidos
    elegidos = mezclar(libres.filter((j) => aptitud(j, rol) === 0)).slice(0, N_OPCIONES);
    if (elegidos.length < N_OPCIONES) {
      elegidos.push(...mezclar(libres.filter((j) => aptitud(j, rol) === 1)).slice(0, N_OPCIONES - elegidos.length));
    }
  }
  const ops = mezclar(elegidos).map((j) => {
    const k = Math.floor(Math.random() * j.a.length); // temporada al azar, con su valoración
    return { ...j, anio: j.a[k], val: j.v[k] };
  });
  // A veces aparece un ícono y/o un héroe entre las opciones
  const sirve = (x) => rol === "RES" || (BANCO_LINEA[rol] && rol !== "POR" ? x.p === BANCO_LINEA[rol] : aptitud(x, rol) === 0);
  const libresIdx = ops.map((_, i) => i);
  const meter = (lista, crear) => {
    const enLista = new Set(ops.map(persona));
    const cands = lista.filter((x) => sirve(x) && !estado.usados.has("P|" + (x.base || x.n)) && !enLista.has("P|" + (x.base || x.n)));
    if (!cands.length || !libresIdx.length) return;
    const x = cands[Math.floor(Math.random() * cands.length)];
    const k = libresIdx.splice(Math.floor(Math.random() * libresIdx.length), 1)[0];
    ops[k] = crear(x);
  };
  if (ops.length && Math.random() < PROB_ICONO_DRAFT) meter(ICONOS, (ic) => cartaIcono(ic, sortearVersion(PESO_VERSION.draft)));
  if (ops.length && Math.random() < PROB_HEROE_DRAFT) meter(HEROES, cartaHeroe);
  // La carta que estás evolucionando aparece más seguido (si sirve para el puesto)
  const enCurso = typeof evos !== "undefined" ? evos.activas : [];
  const evoC = enCurso.length ? CARTA_POR_ID[enCurso[Math.floor(Math.random() * enCurso.length)].carta] : null;
  if (evoC && ops.length && libresIdx.length && Math.random() < PROB_EVO_DRAFT && sirve(evoC) && !estado.usados.has(persona(evoC))) {
    const k = ops.findIndex((o) => persona(o) === persona(evoC));
    ops[k >= 0 ? k : libresIdx.splice(Math.floor(Math.random() * libresIdx.length), 1)[0]] = { ...evoC };
  }
  // A veces, una carta de promo (Campeón, TOTS, Momento...) de ese puesto
  if (ops.length && libresIdx.length && Math.random() < PROB_PROMO_DRAFT) {
    const enLista = new Set(ops.map(persona));
    const c = cartaPromoParaDraft((x) => sirve(x) && !estado.usados.has(x.persona) && !enLista.has(x.persona));
    if (c) ops[libresIdx.splice(Math.floor(Math.random() * libresIdx.length), 1)[0]] = { ...c };
  }
  // Si ya elegiste una carta de dupla, su compañero (con su carta de dupla) aparece mucho más seguido
  if (ops.length && libresIdx.length && Math.random() < PROB_COMPANERO_DUPLA) {
    const pares = new Set(estado.puestos.filter((p) => p.jugador && p.jugador.par).map((p) => p.jugador.par));
    const enLista = new Set(ops.map(persona));
    const comp = CARTAS_PROMO.filter((x) => x.promo === "dupla" && pares.has(x.par) && sirve(x) && !estado.usados.has(x.persona) && !enLista.has(x.persona));
    if (comp.length) ops[libresIdx.splice(Math.floor(Math.random() * libresIdx.length), 1)[0]] = { ...comp[Math.floor(Math.random() * comp.length)] };
  }
  return ops;
}
// Chance por puesto de que aparezca el compañero de una dupla que ya tenés en el draft
const PROB_COMPANERO_DUPLA = 0.35;

// Chance de que un puesto del draft traiga un héroe entre sus 5 opciones
const PROB_HEROE_DRAFT = 0.10;

// Chance por puesto de que aparezca la carta que estás evolucionando (si es de ese puesto)
const PROB_EVO_DRAFT = 0.15;

// Chance de que un puesto del draft traiga un ícono entre sus 5 opciones
const PROB_ICONO_DRAFT = 0.10;

function abrirPuesto(i) {
  const puesto = estado.puestos[i];
  if (puesto.jugador) return;
  if (!puesto.opciones) puesto.opciones = generarOpciones(puesto.rol); // las opciones no cambian si cerrás y volvés a abrir
  estado.puestoActivo = i;
  const etiqueta = puesto.grupo === "titular" ? puesto.rol : puesto.grupo === "suplente" ? `${ROTULO_BANCO[puesto.rol]} suplente` : "Reserva";
  $("#modal-titulo").textContent = `Elegí tu ${etiqueta}`;
  const cont = $("#opciones");
  cont.innerHTML = "";
  if (!puesto.opciones.length) cont.innerHTML = "<p>No quedan jugadores disponibles para este puesto.</p>";
  puesto.opciones.forEach((op, k) => {
    const b = document.createElement("button");
    b.className = `carta nivel-${nivelCarta(op)}`;
    b.style.animationDelay = `${k * 70}ms`;
    b.innerHTML = cartaHTML(op, puesto.grupo === "titular" ? puesto.rol : null);
    b.onclick = () => elegirJugador(op);
    cont.appendChild(b);
  });
  $("#modal").classList.add("abierto");
}

function cerrarModal() {
  $("#modal").classList.remove("abierto");
  estado.puestoActivo = null;
}

function elegirJugador(op) {
  const puesto = estado.puestos[estado.puestoActivo];
  puesto.jugador = op;
  estado.ultimo = estado.puestoActivo;
  estado.usados.add(persona(op));
  cerrarModal();
  // draft completo: se cuenta para objetivos y, si es el del día, se guarda el resultado (antes del resumen)
  if (!estado.contado && estado.puestos.every((p) => p.jugador)) {
    estado.contado = true;
    if (typeof registrarEvento === "function") registrarEvento("draft", { quimica: quimicaDraft().total, media: valoracionEquipo() });
    if (typeof revisarDiario === "function") revisarDiario();
  }
  dibujarDraft();
}

// Bronce < 65 · Plata 65-74 · Oro 75+
const nivel = (val) => (val >= 75 ? "oro" : val >= 65 ? "plata" : "bronce");

// Media de un jugador en su lugar: en la cancha se descuenta si está fuera de posición
const titularesDraft = () => estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => p.jugador);
const duplaEnDraft = (p) => p.grupo === "titular" && duplaActiva(p.jugador, titularesDraft());
const valPuesto = (p) => (p.grupo === "titular" ? valEn(p.jugador, p.rol) + (duplaEnDraft(p) ? BONUS_DUPLA : 0) : p.jugador.val);

function valoracionEquipo() {
  const vals = estado.puestos.filter((p) => p.grupo !== "reserva" && p.jugador).map(valPuesto);
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

// rol: puesto de la cancha donde iría (para mostrar si queda fuera de posición)
function cartaHTML(j, rol = null) {
  const apt = rol ? aptitud(j, rol) : 0;
  const q = j.q && j.q.length ? j.q : [j.p];
  return `${j.pais ? `<span class="bandera bandera-${j.pais}"></span><span class="pais-chip">${BANDERA[j.pais] || ""}</span>` : ""}${j.promo ? `<span class="promo-arte promo-arte-${j.promo}"></span>` : ""}${j.promo === "evo" && j.nivelEvo ? `<span class="evo-nivel${j.zarpada ? " max" : ""}">${j.zarpada ? "🔥" : "⬆"} NIV ${j.nivelEvo}</span>${j.zarpada ? `<span class="evo-llamas"></span>` : ""}` : ""}
    <span class="carta-val">${apt ? j.val - PENALIZACION[apt] : j.val}</span>${marcaFuera(apt, rol)}
    <span class="carta-pos">${q[0]}</span>
    <span class="carta-anio">${j.anio}</span>
    <img class="carta-escudo" src="${LOGO}" alt="">
    <span class="carta-nombre">${esc(j.n)}</span>
    <span class="carta-extra">${q.join(" · ")}</span>${typeof statsMiniHTML === "function" ? statsMiniHTML(j) : ""}${j.promo ? `<span class="carta-version promo">${PROMOS[j.promo].rotulo}</span>` : j.icono ? `<span class="carta-version">ÍCONO · ${j.version.toUpperCase()}</span>` : j.heroe ? `<span class="carta-version heroe">★ HÉROE ★</span>` : esMejor(j) ? `<span class="carta-version mejor">★ MEJOR TEMPORADA</span>` : ""}${selloEspecial(j)}${marcaEvolucion(j)}${tieneBrillo(j) ? `<span class="brillo"></span>` : ""}`;
}
// Brillo animado: íconos, héroes, promos y oros de 86 o más
const tieneBrillo = (j) => !!(j && (j.icono || j.heroe || j.promo || j.val >= 86));

// La carta que se está evolucionando lleva una marca (evoluciones.js)
const enEvolucion = (j) => !!(j && j.id && typeof evos !== "undefined" && evos.activas.some((a) => a.carta === j.id));
const marcaEvolucion = (j) => (enEvolucion(j) ? `<span class="marca-evo" title="Evolucionando">⬆ EVOLUCIONANDO</span>` : "");

// Recuadro con la media de una carta: color de su nivel o de su promo, con un símbolo si es especial
function mediaHTML(c, v = c.val, tag = "span") {
  const sim = c.promo ? PROMOS[c.promo].simbolo : c.icono ? (c.version === "Prime" ? "👑" : "◆") : c.heroe ? "★" : "";
  const clase = c.icono && c.version === "Prime" ? "nivel-icono prime" : `nivel-${nivelCarta(c)}`;
  return `<${tag} class="${tag === "span" ? "val-num " : ""}${clase}${sim ? " con-simbolo" : ""}"${sim ? ` data-sim="${sim}"` : ""}>${v}</${tag}>`;
}

// ---------- dibujo ----------
function fichaPuesto(p, i) {
  if (p.jugador) {
    const clases = ["ficha", "llena", `nivel-${nivelCarta(p.jugador)}`];
    const sel = estado.seleccion;
    if (i === estado.ultimo) clases.push("nueva");
    if (sel !== null) {
      if (i === sel) clases.push("seleccionada");
      else if (puedeCambiar(sel, i)) clases.push("destino", `destino-${aptitudCambio(sel, i)}`);
      else clases.push("apagada");
    }
    const apt = p.grupo === "titular" ? aptitud(p.jugador, p.rol) : 0;
    return `<button class="${clases.join(" ")}" data-i="${i}" title="${esc(p.jugador.n)}"><span class="ficha-val">${valPuesto(p)}</span>${marcaFuera(apt, p.rol)}<span class="ficha-nombre">${esc(apellido(p.jugador.n))}</span><span class="ficha-pie"><span class="ficha-rol">${rotuloElegido(p)}</span><span class="ficha-anio">${String(p.jugador.anio).slice(2)}</span></span>${p.grupo === "titular" && estado.qPorPuesto ? puntosQuimicaHTML(estado.qPorPuesto[i] ?? 0) : ""}${selloEspecial(p.jugador)}${marcaDupla(duplaEnDraft(p))}</button>`;
  }
  const rotulo = p.grupo === "titular" ? p.rol : ROTULO_BANCO[p.rol] || "";
  return `<button class="ficha vacia${estado.seleccion !== null ? " apagada" : ""}" data-i="${i}"><span class="ficha-mas">+</span><span class="ficha-rol">${rotulo}</span></button>`;
}

function rotuloElegido(p) {
  if (p.grupo === "titular") return p.rol;
  return (p.jugador.q || [p.jugador.p])[0];
}

// ---------- cambios entre jugadores ----------
// Se puede cambiar a cualquiera con cualquiera: si alguno queda fuera de posición en la cancha,
// aparece la marca naranja o roja y se le descuenta la media.
function puedeCambiar(a, b) {
  const pa = estado.puestos[a], pb = estado.puestos[b];
  return a !== b && !!pa.jugador && !!pb.jugador;
}

// Cómo quedarían los dos después del cambio (el peor de los dos): 0 bien, 1 naranja, 2 rojo
function aptitudCambio(a, b) {
  const pa = estado.puestos[a], pb = estado.puestos[b];
  const en = (j, p) => (p.grupo === "titular" ? aptitud(j, p.rol) : 0);
  return Math.max(en(pa.jugador, pb), en(pb.jugador, pa));
}

function tocarJugador(i) {
  const sel = estado.seleccion;
  if (sel === i) {
    estado.seleccion = null; // deseleccionar
  } else if (sel !== null && puedeCambiar(sel, i)) {
    const a = estado.puestos[sel], b = estado.puestos[i];
    [a.jugador, b.jugador] = [b.jugador, a.jugador];
    estado.seleccion = null;
  } else {
    estado.seleccion = i; // seleccionar (o cambiar de selección)
  }
  dibujarDraft();
}

function dibujarAviso() {
  const sel = estado.seleccion;
  const aviso = $("#aviso");
  if (sel === null) {
    aviso.textContent = estado.puestos.some((p) => p.jugador) ? "Tocá un jugador para cambiarlo de lugar." : "";
    return;
  }
  const nombre = estado.puestos[sel].jugador.n;
  const hay = estado.puestos.some((_, j) => puedeCambiar(sel, j));
  aviso.textContent = hay
    ? `Elegí con quién cambiar a ${nombre}. Verde: quedan en su posición · naranja/rojo: alguno queda fuera de posición.`
    : `${nombre} todavía no tiene con quién cambiarse.`;
}

function apellido(nombre) {
  const partes = nombre.split(" ");
  return partes.length > 1 ? partes.slice(1).join(" ") : nombre;
}

function dibujarDraft() {
  $("#titulo-formacion").textContent = estado.formacion;
  // química de los titulares (puntos por ficha)
  const q = quimicaDraft();
  estado.qPorPuesto = {};
  estado.puestos.map((p, i) => i).filter((i) => estado.puestos[i].grupo === "titular" && estado.puestos[i].jugador)
    .forEach((i, k) => (estado.qPorPuesto[i] = q.porJugador[k]));
  $("#quimica-draft").innerHTML = textoQuimica(q) + ' <span class="quimica-ayuda-icono">?</span>';
  const cancha = $("#cancha-jugadores");
  cancha.innerHTML = "";
  const banco = { suplente: $("#banco-suplentes"), reserva: $("#banco-reservas") };
  banco.suplente.innerHTML = "";
  banco.reserva.innerHTML = "";

  estado.puestos.forEach((p, i) => {
    const div = document.createElement("div");
    div.innerHTML = fichaPuesto(p, i);
    const el = div.firstElementChild;
    if (p.grupo === "titular") {
      el.style.left = p.x + "%";
      el.style.top = p.y + "%";
      el.classList.add("en-cancha");
      cancha.appendChild(el);
    } else {
      banco[p.grupo].appendChild(el);
    }
  });
  document.querySelectorAll(".ficha.vacia").forEach((b) => (b.onclick = () => {
    if (estado.seleccion !== null) {
      estado.seleccion = null;
      return dibujarDraft();
    }
    abrirPuesto(+b.dataset.i);
  }));
  document.querySelectorAll(".ficha.llena").forEach((b) => (b.onclick = () => tocarJugador(+b.dataset.i)));
  estado.ultimo = null;
  dibujarAviso();

  const total = estado.puestos.length;
  const hechos = estado.puestos.filter((p) => p.jugador).length;
  $("#progreso-texto").textContent = `${hechos} / ${total}`;
  $("#progreso-barra").style.width = `${(hechos / total) * 100}%`;
  const ve = valoracionEquipo();
  $("#val-equipo").textContent = ve ?? "–";
  $("#val-equipo").className = ve ? `val-num nivel-${nivel(ve)}` : "val-num";
  $("#btn-ver-plantel").hidden = hechos !== total;
  $("#btn-draft-playoffs").hidden = hechos !== total;
  actualizarBotonesJugar();
  if (typeof dibujarBotonDiario === "function") dibujarBotonDiario();
  if (hechos === total && !estado.resumenVisto) {
    estado.resumenVisto = true;
    mostrarResumen();
  }
}

function mostrarResumen(demora = 400) {
  const fila = (p) => {
    const apt = p.grupo === "titular" ? aptitud(p.jugador, p.rol) : 0;
    const v = valPuesto(p);
    return `<li><b>${rotuloElegido(p)}</b> ${mediaHTML(p.jugador, v, "i")} ${esc(p.jugador.n)}${apt ? ` <em class="fuera-txt fuera-${apt}">fuera de posición</em>` : ""} <span>${p.jugador.anio}</span></li>`;
  };
  const grupo = (g) => estado.puestos.filter((p) => p.grupo === g).map(fila).join("");
  $("#resumen-contenido").innerHTML = `
    <div class="resumen-val"><span class="val-num nivel-${nivel(valoracionEquipo())}">${valoracionEquipo()}</span><span>Valoración del equipo<small>Promedio de titulares y suplentes · ${textoQuimica(quimicaDraft())}</small></span></div>
    ${typeof bloqueResumenDiario === "function" ? bloqueResumenDiario() : ""}
    <h3>Titulares (${estado.formacion})</h3><ol>${grupo("titular")}</ol>
    <h3>Suplentes</h3><ol>${grupo("suplente")}</ol>
    <h3>Reservas</h3><ol>${grupo("reserva")}</ol>`;
  setTimeout(() => $("#resumen").classList.add("abierto"), demora);
  if (typeof conectarResumenDiario === "function") conectarResumenDiario();
}

function textoPlantel() {
  const linea = (p) => `${rotuloElegido(p)} - ${p.jugador.n} (${p.jugador.anio}) ${valPuesto(p)}${p.grupo === "titular" && aptitud(p.jugador, p.rol) ? " (!)" : ""}`;
  const g = (x) => estado.puestos.filter((p) => p.grupo === x).map(linea).join("\n");
  return `Mi Draft Canalla ${estado.formacion} · Valoración ${valoracionEquipo()}\n\nTITULARES\n${g("titular")}\n\nSUPLENTES\n${g("suplente")}\n\nRESERVAS\n${g("reserva")}`;
}

// Transición entre pantallas: las de la barra de abajo se deslizan hacia el lado en que están;
// entrar a un modo (draft, torneos...) viene desde la derecha y volver al inicio desde la izquierda.
const ORDEN_NAV = ["pantalla-inicio", "pantalla-equipo", "pantalla-sobres", "pantalla-coleccion", "pantalla-perfil"];
function mostrarPantalla(id) {
  const antes = document.querySelector(".pantalla.activa");
  const de = antes ? antes.id : null;
  let dir = "fundido";
  if (de && de !== id) {
    const a = ORDEN_NAV.indexOf(de), b = ORDEN_NAV.indexOf(id);
    if (a >= 0 && b >= 0) dir = b > a ? "der" : "izq";
    else if (id === "pantalla-inicio" || (b >= 0 && a < 0)) dir = "izq";
    else dir = "der";
  }
  document.querySelectorAll(".pantalla").forEach((p) => {
    const es = p.id === id;
    if (es && !p.classList.contains("activa")) {
      p.classList.remove("entra-der", "entra-izq", "entra-fundido"); void p.offsetWidth;
      p.classList.add("entra-" + dir);
      if (de !== id) try { window.scrollTo({ top: 0 }); } catch (e) {}
    }
    p.classList.toggle("activa", es);
  });
  $("#resumen").classList.remove("abierto");
}

// ---------- inicio ----------
const hayDraft = () => !!(estado && estado.formacion && estado.puestos.some((p) => p.jugador));

function irAlInicio() {
  document.querySelectorAll(".modal").forEach((m) => m.classList.remove("abierto"));
  mostrarPantalla("pantalla-inicio");
  $("#btn-continuar").hidden = !hayDraft();
  $("#btn-empezar").textContent = hayDraft() ? "Nuevo FUT Draft" : "Jugar FUT Draft";
  if (typeof resumenColeccion === "function") {
    $("#inicio-coleccion").textContent = `${resumenColeccion().conseguidas} / ${CARTAS.length} cartas`;
    actualizarSobres();
    if (typeof dibujarAvisoObjetivos === "function") dibujarAvisoObjetivos();
    $("#inicio-sobres").textContent = coleccion.sobres > 0 ? `${coleccion.sobres} ${coleccion.sobres === 1 ? "sobre guardado" : "sobres guardados"} + gratis ilimitado` : "Sobre gratis ilimitado";
  }
}

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  const confirmarNuevoDraft = () => confirmar("Se pierde el draft actual.", { titulo: "¿Empezar un draft nuevo?", si: "Nuevo draft", peligro: true });
  $("#btn-empezar").onclick = async () => (!hayDraft() || (await confirmarNuevoDraft())) && nuevoDraft();
  $("#btn-continuar").onclick = () => { mostrarPantalla("pantalla-draft"); dibujarDraft(); };
  $("#btn-inicio").onclick = irAlInicio;
  $("#btn-menu").onclick = irAlInicio;
  $("#btn-reiniciar").onclick = async () => (await confirmarNuevoDraft()) && nuevoDraft();
  $("#btn-nuevo").onclick = nuevoDraft;
  $("#btn-ver-cancha").onclick = () => $("#resumen").classList.remove("abierto");
  $("#modal-cerrar").onclick = cerrarModal;
  $("#btn-ver-plantel").onclick = () => mostrarResumen(0);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("#modal").classList.contains("abierto")) cerrarModal();
    else if ($("#respaldo").classList.contains("abierto")) $("#respaldo").classList.remove("abierto");
    else if (estado && estado.seleccion !== null) {
      estado.seleccion = null;
      dibujarDraft();
    }
  });
  $("#modal").onclick = (e) => e.target.id === "modal" && cerrarModal();
  $("#btn-copiar").onclick = async () => {
    try {
      await navigator.clipboard.writeText(textoPlantel());
      $("#btn-copiar").textContent = "¡Copiado!";
    } catch {
      mostrarParaCopiar("Copiá tu plantel", textoPlantel());
    }
  };
  $("#total-jugadores").textContent = JUGADORES.length;
  // Escudo: en la barra, en el inicio y como ícono de la pestaña
  document.querySelectorAll("img.escudo").forEach((img) => (img.src = LOGO));
  const icono = document.createElement("link");
  icono.rel = "icon";
  icono.href = LOGO;
  document.head.appendChild(icono);
  // Modo app: funciona sin internet (solo cuando está publicado en una web, no al abrirlo con doble clic)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
});
