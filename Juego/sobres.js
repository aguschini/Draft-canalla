// ===================== SOBRES Y COLECCIÓN =====================
// Cada carta es un jugador en una temporada. La colección se guarda en este
// dispositivo (localStorage), así que no se pierde al cerrar el juego.

const CARTAS_POR_SOBRE = 9;
// Desde dic-2026 el Sobre Canalla gratis es ILIMITADO (sin reloj), pero trae poco: casi todo bronce y plata,
// y las especiales salen muy poco (las de más media, todavía menos). Los "sobres guardados" (coleccion.sobres)
// son solo los de premio (objetivos, playoffs, clásico...) y se abren con las chances de siempre.
const SOBRES_MAX = 10;                 // (compatibilidad) ya no hay recarga por tiempo
const MS_POR_SOBRE = 6 * 60 * 1000;
const PROB_NIVEL_GRATIS = { bronce: 0.76, plata: 0.215, oro: 0.025 };
const CHANCE_GRATIS = { icono: 1 / 600, heroe: 1 / 250, promo: 1 / 60 };
// dentro de cada nivel, las de más media salen mucho menos que en un sobre normal
const DURO_GRATIS = 2.2;
const CLAVE_GUARDADO = "draftCanalla.coleccion.v1";
// Jugadores que se unificaron en la base: las cartas viejas pasan al nombre nuevo
const RENOMBRES_CARTAS = { "Franco Farías": "Franco Frías", "Marco Rubén": "Marco Ruben" };
// Renombres de una sola carta (mismo nombre, otro jugador): "id viejo": "id nuevo"
const RENOMBRES_ID = { "Alan Rodríguez|2023": "Coyote Rodríguez|2023", "Alan Rodríguez|2024": "Coyote Rodríguez|2024",
  "Jorge González|Héroe": "Jorge González|Baby" }; // Jorge González pasó de héroe a ícono

// Probabilidad de cada nivel por carta. Dentro de cada nivel, las de más media salen menos.
const PROB_NIVEL = { bronce: 0.62, plata: 0.30, oro: 0.08 };
const RAREZA_DENTRO = { bronce: 9, plata: 6, oro: 4 }; // más chico = más difícil la carta alta del nivel
const PISO_NIVEL = { bronce: 0, plata: 65, oro: 75 };

// Todas las cartas posibles (jugador + temporada)
const CARTAS = JUGADORES.flatMap((j) =>
  j.a.map((anio, k) => ({ ...j, anio, val: j.v[k], id: `${j.n}|${anio}` }))
);
const CARTA_POR_ID = Object.fromEntries(CARTAS.map((c) => [c.id, c]));
// Íconos: las 3 versiones de cada uno también se coleccionan
const CARTAS_ICONO = ICONOS.flatMap((ic) => [0, 1, 2].map((k) => cartaIcono(ic, k)));
const CARTAS_HEROE = HEROES.map(cartaHeroe);
// Promos (promos.js) y cartas evolucionadas (evoluciones.js) también se coleccionan
const CARTAS_EVO = typeof cartasEvolucionadas === "function" ? cartasEvolucionadas() : [];
CARTAS.push(...CARTAS_ICONO, ...CARTAS_HEROE, ...CARTAS_PROMO, ...CARTAS_EVO);
[...CARTAS_ICONO, ...CARTAS_HEROE, ...CARTAS_PROMO, ...CARTAS_EVO].forEach((c) => (CARTA_POR_ID[c.id] = c));
const PROB_ICONO_SOBRE = 1 / 30; // chance de que un sobre traiga un ícono
const PROB_HEROE_SOBRE = 1 / 20; // chance de que un sobre traiga un héroe

const POR_NIVEL = { bronce: [], plata: [], oro: [] };
CARTAS.forEach((c) => {
  if (esEspecial(c)) return;
  const nv = nivel(c.val);
  c.peso = Math.exp(-Math.max(0, c.val - PISO_NIVEL[nv]) / RAREZA_DENTRO[nv]);
  POR_NIVEL[nv].push(c);
});

// ---------- guardado ----------
let coleccion = cargarColeccion();

function idActual(id) {
  if (RENOMBRES_ID[id]) return RENOMBRES_ID[id];
  const [n, anio] = String(id).split("|");
  return RENOMBRES_CARTAS[n] ? `${RENOMBRES_CARTAS[n]}|${anio}` : id;
}

function cargarColeccion() {
  let datos = null;
  try { datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO)); } catch (e) {}
  if (!datos || typeof datos !== "object") datos = {};
  return {
    cartas: Object.fromEntries(Object.entries(datos.cartas && typeof datos.cartas === "object" ? datos.cartas : {}).map(([id, n]) => [idActual(id), n])),
    sobres: Number.isFinite(datos.sobres) ? datos.sobres : 3, // jugador nuevo: 3 sobres de bienvenida
    gratis: datos.gratis && typeof datos.gratis === "object" ? datos.gratis : {}, // copias que vinieron de sobres gratis (no se venden)
    bloqueadas: datos.bloqueadas && typeof datos.bloqueadas === "object" ? datos.bloqueadas : {}, // copias de Modo Historia/objetivos (no se tradean)
    wishlist: Array.isArray(datos.wishlist) ? datos.wishlist.filter((id) => typeof id === "string") : [], // cartas que querés que te tradeen
    desde: Number.isFinite(datos.desde) ? datos.desde : Date.now(),
    abiertos: Number.isFinite(datos.abiertos) ? datos.abiertos : 0,
    monedas: Number.isFinite(datos.monedas) ? datos.monedas : 0,
  };
}

function guardarColeccion() {
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(coleccion)); } catch (e) {}
}

// Ya no hay recarga por tiempo (el sobre gratis es ilimitado). Se deja la función porque la llaman varias pantallas.
function actualizarSobres() {}

const msProximoSobre = () => Math.max(0, coleccion.desde + MS_POR_SOBRE - Date.now());

// ---------- abrir un sobre ----------
function sortearNivel() {
  let r = Math.random();
  for (const nv of ["oro", "plata", "bronce"]) {
    if ((r -= PROB_NIVEL[nv]) < 0) return nv;
  }
  return "bronce";
}

function sortearCarta(excluir) {
  const lista = POR_NIVEL[sortearNivel()].filter((c) => !excluir.has(c.id));
  const total = lista.reduce((s, c) => s + c.peso, 0);
  let r = Math.random() * total;
  for (const c of lista) if ((r -= c.peso) < 0) return c;
  return lista[lista.length - 1];
}

// Sobres de premio (por ejemplo, por salir campeón): se guardan sin límite
function regalarSobres(n) {
  coleccion.sobres += n;
  guardarColeccion();
}

// ---------- sobre gratis ilimitado ----------
const elegirPonderado = (lista, peso) => {
  const total = lista.reduce((s, c) => s + peso(c), 0);
  let r = Math.random() * total;
  for (const c of lista) if ((r -= peso(c)) < 0) return c;
  return lista[lista.length - 1];
};
function sortearCartaGratis(excluir) {
  let r = Math.random(), nv = "bronce";
  for (const x of ["oro", "plata", "bronce"]) if ((r -= PROB_NIVEL_GRATIS[x]) < 0) { nv = x; break; }
  return elegirPonderado(POR_NIVEL[nv].filter((c) => !excluir.has(c.id)), (c) => Math.pow(c.peso, DURO_GRATIS));
}
// especiales del sobre gratis: solo íconos Baby, y héroes/promos mucho más castigados cuanto más media tienen
const especialGratis = {
  icono: () => cartaIcono(ICONOS[Math.floor(Math.random() * ICONOS.length)], 0),
  heroe: () => elegirPonderado(CARTAS_HEROE, (c) => Math.exp(-Math.max(0, c.val - 83) / 1.5)),
  promo: () => elegirPonderado(CARTAS_PROMO.filter((c) => pesoPromo(c) > 0), (c) => pesoPromo(c) * Math.exp(-Math.max(0, c.val - 72) / 3)),
};
function abrirSobreGratis() {
  coleccion.abiertos += 1;
  if (typeof registrarEvento === "function") registrarEvento("sobre");
  const ids = new Set(), cartas = [], especiales = [];
  ["icono", "heroe", "promo"].forEach((k) => { if (Math.random() < CHANCE_GRATIS[k]) especiales.push(especialGratis[k]()); });
  while (cartas.length < CARTAS_POR_SOBRE) {
    const c = especiales.length ? especiales.shift() : sortearCartaGratis(ids);
    ids.add(c.id);
    const antes = coleccion.cartas[c.id] || 0;
    coleccion.cartas[c.id] = antes + 1;
    if (antes > 0) coleccion.gratis[c.id] = (coleccion.gratis[c.id] || 0) + 1; // repetida de sobre gratis: no se vende
    cartas.push({ ...c, nueva: antes === 0 });
  }
  guardarColeccion();
  return cartas.sort((a, b) => rangoCarta(a) - rangoCarta(b) || a.val - b.val);
}

function sortearIcono() {
  const ic = ICONOS[Math.floor(Math.random() * ICONOS.length)];
  return cartaIcono(ic, sortearVersion(PESO_VERSION.sobre));
}

// Sobre guardado (de premio): las chances de siempre
function abrirSobre() {
  if (coleccion.sobres <= 0) return null;
  coleccion.sobres -= 1;
  coleccion.abiertos += 1;
  if (typeof registrarEvento === "function") registrarEvento("sobre");
  const ids = new Set();
  const cartas = [];
  const especiales = [];
  if (Math.random() < PROB_ICONO_SOBRE) especiales.push(sortearIcono());
  if (Math.random() < PROB_HEROE_SOBRE) especiales.push(CARTAS_HEROE[Math.floor(Math.random() * CARTAS_HEROE.length)]);
  if (Math.random() < PROB_PROMO_SOBRE) especiales.push(sortearPromo());
  while (cartas.length < CARTAS_POR_SOBRE) {
    const c = especiales.length ? especiales.shift() : sortearCarta(ids);
    ids.add(c.id);
    const antes = coleccion.cartas[c.id] || 0;
    coleccion.cartas[c.id] = antes + 1;
    cartas.push({ ...c, nueva: antes === 0 });
  }
  guardarColeccion();
  // De menor a mayor: la mejor carta se revela al final
  return cartas.sort((a, b) => rangoCarta(a) - rangoCarta(b) || a.val - b.val);
}

// ---------- pantalla de sobres ----------
let vista = { pestana: "coleccion", mostrar: "tengo", pos: "", niv: "", texto: "", limite: 60, grupo: "" };
try { vista.grupo = localStorage.getItem("draftCanalla.albumGrupo") || ""; } catch (e) {}
// Agrupar el álbum: por año o por tipo de carta (cada promo, íconos, héroes, oro, plata, bronce)
const grupoDe = (c, modo) => {
  if (modo === "anio") return String(c.anio);
  if (c.promo) return "p:" + c.promo;
  return c.icono ? "icono" : c.heroe ? "heroe" : nivel(c.val);
};
const ORDEN_TIPOS = ["icono", "heroe", ...Object.keys(PROMOS).map((k) => "p:" + k), "oro", "plata", "bronce"];
const nombreGrupo = (g, modo) => (modo === "anio" ? `Temporada ${g}` : g.startsWith("p:") ? `${PROMOS[g.slice(2)].simbolo} ${PROMOS[g.slice(2)].nombre}`
  : { icono: "👑 Íconos", heroe: "🦸 Héroes", oro: "🥇 Oro", plata: "🥈 Plata", bronce: "🥉 Bronce" }[g] || g);
let reloj = null;

// Promo del día (23/11 Abandono, 19/12 Palomita, 24/12 Aniversario): un sobre gratis por año
function dibujarPromoFecha() {
  const el = $("#promo-fecha");
  const p = promoDeHoy();
  if (!p) { el.hidden = true; return; }
  const cobrada = promoFechaCobrada(p);
  el.hidden = false;
  el.innerHTML = `<div><b>📅 Hoy: ${esc(p.nombre)}</b><small>${esc(p.texto)}</small></div>
    ${cobrada ? `<span class="objetivo-estado">✓ Ya lo abriste</span>` : `<button class="btn principal" id="btn-promo-fecha">Abrir ${esc(NOMBRE_PREMIO[p.premio])} gratis</button>`}`;
  if ($("#btn-promo-fecha")) $("#btn-promo-fecha").onclick = () => {
    marcarPromoFecha(p);
    const cartas = sumarALaColeccion(generarPremio(p.premio));
    alCerrarApertura = () => { dibujarPromoFecha(); dibujarProgresoSobres(); };
    mostrarApertura(cartas, NOMBRE_PREMIO[p.premio]);
  };
}

function abrirPantallaSobres() {
  mostrarPantalla("pantalla-sobres");
  dibujarPromoFecha();
  dibujarSobres();
  dibujarTienda();
  dibujarProgresoSobres();
  clearInterval(reloj);
  reloj = setInterval(() => {
    if (!$("#pantalla-sobres").classList.contains("activa")) return clearInterval(reloj);
    dibujarSobres();
  }, 1000);
}

function mmss(ms) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function dibujarSobres() {
  const n = coleccion.sobres;
  $("#sobres-cantidad").textContent = `${n}`;
  $("#sobres-reloj").textContent = n > 0 ? "Traen las chances de siempre" : "Se ganan con objetivos, títulos y clásicos";
  $("#btn-abrir-sobre").disabled = n <= 0;
  $("#btn-abrir-sobre").textContent = n > 0 ? `Abrir sobre guardado (${n})` : "Sin sobres guardados";
}

function abrirColeccion() {
  mostrarPantalla("pantalla-coleccion");
  dibujarAlbum();
}

function dibujarProgresoSobres() {
  const { conseguidas, niveles } = resumenColeccion();
  $("#sobres-progreso").innerHTML = `Tu colección: <b>${conseguidas}</b> / ${CARTAS.length} cartas ${niveles}`;
}

function resumenColeccion() {
  const tengo = (c) => (coleccion.cartas[c.id] || 0) > 0;
  const conseguidas = CARTAS.filter(tengo).length;
  const niveles = `<span class="chip nivel-icono">${CARTAS_ICONO.filter(tengo).length}/${CARTAS_ICONO.length}</span>` +
    `<span class="chip nivel-heroe">${CARTAS_HEROE.filter(tengo).length}/${CARTAS_HEROE.length}</span>` +
    `<span class="chip nivel-promo">${CARTAS_PROMO.filter(tengo).length}/${CARTAS_PROMO.length}</span>` + ["oro", "plata", "bronce"].map(
    (nv) => `<span class="chip nivel-${nv}">${POR_NIVEL[nv].filter(tengo).length}/${POR_NIVEL[nv].length}</span>`
  ).join("");
  const repetidas = Object.values(coleccion.cartas).reduce((s, x) => s + Math.max(0, x - 1), 0);
  return { conseguidas, niveles, repetidas };
}

function dibujarAlbum() {
  const { conseguidas, niveles, repetidas } = resumenColeccion();
  const pct = ((conseguidas / CARTAS.length) * 100).toFixed(1).replace(".", ",");
  $("#album-progreso").innerHTML = `<b>${conseguidas}</b> / ${CARTAS.length} cartas (${pct}%) ${niveles}`;
  $("#album-barra").style.width = `${(conseguidas / CARTAS.length) * 100}%`;
  document.querySelectorAll(".pestana").forEach((b) => b.classList.toggle("activa", b.dataset.p === vista.pestana));
  $("#cuenta-repetidas").textContent = repetidas;
  $("#filtro-mostrar").hidden = vista.pestana === "repetidas";

  const texto = vista.texto.trim().toLowerCase();
  // pasa los filtros de posición, nivel y texto (sin mirar si la tenés): sirve para el progreso de cada grupo
  const pasaFiltros = (c) => {
    if (vista.pos && lineaDe(c) !== vista.pos) return false;
    if (vista.niv && (vista.niv === "promo" ? !c.promo : nivelCarta(c) !== vista.niv)) return false;
    if (texto && !c.n.toLowerCase().includes(texto) && String(c.anio) !== texto) return false;
    return true;
  };
  let lista = CARTAS.filter((c) => {
    const n = coleccion.cartas[c.id] || 0;
    if (vista.pestana === "repetidas") { if (n < 2) return false; }
    else if (vista.mostrar === "tengo" && !n) return false;
    else if (vista.mostrar === "faltan" && n) return false;
    if (vista.pos && lineaDe(c) !== vista.pos) return false;
    if (vista.niv && (vista.niv === "promo" ? !c.promo : nivelCarta(c) !== vista.niv)) return false;
    if (texto && !c.n.toLowerCase().includes(texto) && String(c.anio) !== texto) return false;
    return true;
  }).sort((a, b) => b.val - a.val || a.n.localeCompare(b.n) || a.anio - b.anio);

  const cont = $("#album");
  if (!lista.length) {
    cont.innerHTML = `<p class="album-vacio">${
      vista.pestana === "repetidas" ? "Todavía no tenés cartas repetidas." :
      vista.mostrar === "tengo" && !conseguidas ? "Tu colección está vacía. ¡Abrí tu primer sobre!" : "No hay cartas con ese filtro."
    }</p>`;
    $("#btn-mas-cartas").hidden = true;
    return;
  }
  const modo = vista.pestana === "repetidas" ? "" : vista.grupo;
  if (!modo) cont.innerHTML = lista.slice(0, vista.limite).map((c) => cartaAlbumHTML(c, coleccion.cartas[c.id] || 0)).join("");
  else {
    // ordena por grupo (años de más nuevo a más viejo; tipos en orden fijo) y dentro del grupo por media
    const rango = (g) => (modo === "anio" ? -Number(g) : ORDEN_TIPOS.indexOf(g));
    lista = [...lista].sort((a, b) => rango(grupoDe(a, modo)) - rango(grupoDe(b, modo)) || b.val - a.val || a.n.localeCompare(b.n));
    const total = {}, tengo = {};
    CARTAS.forEach((c) => { if (!pasaFiltros(c)) return; const g = grupoDe(c, modo); total[g] = (total[g] || 0) + 1; if (coleccion.cartas[c.id]) tengo[g] = (tengo[g] || 0) + 1; });
    let html = "", actual = null;
    lista.slice(0, vista.limite).forEach((c) => {
      const g = grupoDe(c, modo);
      if (g !== actual) {
        if (actual !== null) html += "</div></section>";
        actual = g;
        const t = tengo[g] || 0, T = total[g] || 1, pct = Math.round((t / T) * 100);
        html += `<section class="album-grupo${t === T ? " completo" : ""}"><header class="album-grupo-cab"><b>${esc(nombreGrupo(g, modo))}</b>
          <span>${t}/${T}${t === T ? " ✓" : ""}</span><div class="album-grupo-barra"><i style="width:${pct}%"></i></div></header><div class="album-grupo-cartas">`;
      }
      html += cartaAlbumHTML(c, coleccion.cartas[c.id] || 0);
    });
    if (actual !== null) html += "</div></section>";
    cont.innerHTML = html;
  }
  cont.classList.toggle("agrupado", !!modo);
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".carta[data-id]").forEach((el) => (el.onclick = () => abrirFichaCarta(CARTA_POR_ID[el.dataset.id])));
  const resto = lista.length - vista.limite;
  $("#btn-mas-cartas").hidden = resto <= 0;
  $("#btn-mas-cartas").textContent = `Mostrar más (${resto})`;
}

function cartaAlbumHTML(c, cantidad) {
  const falta = cantidad === 0;
  return `<div class="carta chica nivel-${nivelCarta(c)}${falta ? " falta" : ""}" data-id="${esc(c.id)}">${cartaHTML(c).replace(`src="${LOGO}"`, "")}${
    cantidad > 1 ? `<span class="copias">×${cantidad}</span>` : ""}${falta ? `<span class="falta-signo">?</span>` : ""}</div>`;
}

// ---------- sobres especiales (premios de desafíos, clásico, etc.) ----------
// Suma cartas a la colección y las marca como nuevas o repetidas
// premioBloqueado: mientras está prendido, lo que se suma queda marcado como no tradeable (Modo Historia, objetivos)
let premioBloqueado = false;
function sumarALaColeccion(cartas) {
  const res = cartas.map((c) => {
    const antes = coleccion.cartas[c.id] || 0;
    coleccion.cartas[c.id] = antes + 1;
    if (premioBloqueado) coleccion.bloqueadas[c.id] = (coleccion.bloqueadas[c.id] || 0) + 1;
    return { ...c, nueva: antes === 0 };
  });
  guardarColeccion();
  return res;
}

// Orden de revelado: comunes, héroes, promos, íconos
const rangoCarta = (c) => (c.icono ? 3 : c.promo ? 2 : c.heroe ? 1 : 0);

function sortearDeNivel(nv, excluir) {
  const lista = POR_NIVEL[nv].filter((c) => !excluir.has(c.id));
  const total = lista.reduce((s, c) => s + c.peso, 0);
  let r = Math.random() * total;
  for (const c of lista) if ((r -= c.peso) < 0) return c;
  return lista[lista.length - 1];
}

// tipo: "plata" (9 de plata o mejor, 1 oro asegurado) · "oro" (9 oro) · "heroe" (1 héroe + 8 oro/plata)
//       "icono-baby" / "icono-medio" / "icono-prime" (1 ícono de esa versión) · "carta:<id>" (una carta puntual)
// Chance de que un Sobre Oro / Plata+ traiga un ícono, un héroe o una promo (cada una por separado)
const CHANCE_ESPECIAL = {
  oro: { icono: 0.03, heroe: 0.06, promo: 0.15 },
  plata: { icono: 0.015, heroe: 0.03, promo: 0.08 },
};

function generarPremio(tipo) {
  const ids = new Set();
  const tomar = (c) => { ids.add(c.id); return c; };
  if (tipo.startsWith("carta:")) return [CARTA_POR_ID[tipo.slice(6)]];
  const relleno = (out, n, pOro = 0.5) => { while (out.length < n) out.push(tomar(sortearDeNivel(Math.random() < pOro ? "oro" : "plata", ids))); return out; };
  const ordenar = (out) => out.sort((a, b) => rangoCarta(a) - rangoCarta(b) || a.val - b.val);
  // "promo:<tipo>[:<año>]": una carta puntual de esa promo
  if (tipo.startsWith("promo:")) {
    const [, pr, anio] = tipo.split(":");
    return [sortearPromo((c) => c.promo === pr && (!anio || c.anio === Number(anio)))];
  }
  if (tipo === "promo") return ordenar(relleno([sortearPromo()], 9));
  // "sp-<promo>": sobre de la tienda con 1 carta asegurada de esa promo + 8 de oro
  if (tipo === "sp-pibes") return ordenar(relleno([sortearPromo((c) => c.promo === "cantera" || c.promo === "debut")], 9, 0.8));
  if (tipo.startsWith("sp-")) { const pr = tipo.slice(3); return ordenar(relleno([sortearPromo((c) => c.promo === pr)], 9, 0.8)); }
  // sobres MUY caros que traen de todo
  if (tipo === "mega") {
    const out = [sortearPromo(), sortearPromo(), sortearPromo(), tomar(azar(CARTAS_HEROE))];
    return ordenar(relleno(out, 30, 0.85));
  }
  if (tipo === "leyenda") {
    const ic = ICONOS[Math.floor(Math.random() * ICONOS.length)];
    const out = [cartaIcono(ic, Math.random() < 0.4 ? 2 : 1), sortearPromo(), sortearPromo(), sortearPromo((c) => c.val >= 86), tomar(azar(CARTAS_HEROE))];
    return ordenar(relleno(out, 25, 1));
  }
  if (tipo === "gigante") {
    const ic = ICONOS[Math.floor(Math.random() * ICONOS.length)];
    const out = [cartaIcono(ic, 2), tomar(azar(CARTAS_HEROE)), tomar(azar(CARTAS_HEROE.filter((c) => !ids.has(c.id))))];
    for (let k = 0; k < 4; k++) out.push(sortearPromo((c) => !out.some((x) => x.id === c.id)));
    for (let k = 0; k < 2; k++) out.push(sortearPromo((c) => c.val >= 88 && !out.some((x) => x.id === c.id)));
    return ordenar(relleno(out, 40, 1));
  }
  if (tipo === "jumbo") { const out = []; for (let k = 0; k < 2; k++) if (Math.random() < 0.5) out.push(sortearPromo()); return ordenar(relleno(out, 18, 0.7)); }
  if (tipo === "tots") { const a = anioTotsDeLaSemana(); return ordenar(relleno([sortearPromo((c) => c.promo === "tots" && c.anio === a)], 9)); }
  if (tipo === "palomita") {
    const del19 = CARTAS_PROMO.filter((c) => c.promo === "momento" && ["Aldo Poy", "Jorge González", "Rubén Da Silva", "Petaco Carbonari"].includes(c.n));
    return ordenar(relleno([azar(del19)], 9, 1));
  }
  if (tipo === "navidad") return ordenar(relleno([azar(CARTAS_PROMO.filter((c) => c.promo === "navidad"))], 9, 1));
  if (tipo === "abandono") return ordenar(relleno([azar(CARTAS_PROMO.filter((c) => c.promo === "abandono"))], 9, 1));
  if (tipo === "aniversario") {
    const an = azar(CARTAS_PROMO.filter((c) => c.promo === "aniversario"));
    return ordenar(relleno([an, sortearIcono()], 9, 1));
  }
  if (tipo.startsWith("icono-")) {
    const k = { "icono-baby": 0, "icono-medio": 1, "icono-prime": 2 }[tipo];
    return [cartaIcono(ICONOS[Math.floor(Math.random() * ICONOS.length)], k)];
  }
  const out = [];
  // Sobre Oro y Plata+: chances bajas de traer alguna carta especial
  const extra = CHANCE_ESPECIAL[tipo];
  if (extra) {
    if (Math.random() < extra.icono) out.push(sortearIcono());
    if (Math.random() < extra.heroe) out.push(CARTAS_HEROE[Math.floor(Math.random() * CARTAS_HEROE.length)]);
    if (Math.random() < extra.promo) out.push(sortearPromo());
  }
  if (tipo === "oro") while (out.length < 9) out.push(tomar(sortearDeNivel("oro", ids)));
  if (tipo === "plata") {
    out.push(tomar(sortearDeNivel("oro", ids)));
    while (out.length < 9) out.push(tomar(sortearDeNivel(Math.random() < 0.25 ? "oro" : "plata", ids)));
  }
  if (tipo === "heroe") {
    out.push(CARTAS_HEROE[Math.floor(Math.random() * CARTAS_HEROE.length)]);
    while (out.length < 9) out.push(tomar(sortearDeNivel(Math.random() < 0.4 ? "oro" : "plata", ids)));
  }
  return ordenar(out);
}

const NOMBRE_PREMIO = { mega: "Mega Sobre Canalla", leyenda: "Sobre Leyenda", gigante: "Cofre del Gigante", jumbo: "Sobre Jumbo", "sp-pibes": "Sobre de Pibes", "sp-corazon": "Sobre Corazón Canalla", "sp-dupla": "Sobre de Duplas",
  "sp-campeon": "Sobre de Campeones", "sp-clasico": "Sobre del Clásico", "sp-momento": "Sobre de Momentos", "sp-copera": "Sobre Copero",
  "sp-afuera": "Sobre Brillaron afuera", "sp-extranjero": "Sobre Extranjero",
  "sp-mundial": "Sobre Mundialista", "sp-ascenso": "Sobre del Ascenso", "sp-manos": "Sobre Manos mágicas",
  plata: "Sobre Plata+", oro: "Sobre Oro", heroe: "Sobre de Héroes",
  "icono-baby": "Ícono Baby asegurado", "icono-medio": "Ícono Medio asegurado", "icono-prime": "Ícono Prime asegurado",
  promo: "Sobre de Promos", tots: "Sobre TOTS de la semana", palomita: "Sobre Palomita", aniversario: "Sobre Aniversario", abandono: "Sobre del Abandono", navidad: "Sobre Navideño" };
const nombrePremio = (tipo) => (typeof esPick === "function" && esPick(tipo) ? nombrePick(tipo) : tipo.startsWith("promo:") ? `Carta ${PROMOS[tipo.split(":")[1]].nombre}${tipo.split(":")[2] ? " " + tipo.split(":")[2] : ""}`
  : tipo.startsWith("carta:") ? (() => { const c = CARTA_POR_ID[tipo.slice(6)]; return c.n + (c.icono ? ` (Ícono ${c.version})` : c.promo ? ` (${PROMOS[c.promo].nombre})` : " (Héroe)"); })() : NOMBRE_PREMIO[tipo]);

// ---------- monedas y tienda ----------
const fmtMonedas = (n) => n.toLocaleString("es-AR");

function sumarMonedas(n) {
  coleccion.monedas = (coleccion.monedas || 0) + n;
  guardarColeccion();
  dibujarMonedas();
  if (typeof registrarEvento === "function") registrarEvento("monedas", { n });
}

function dibujarMonedas() {
  document.querySelectorAll(".saldo-monedas").forEach((el) => (el.textContent = fmtMonedas(coleccion.monedas || 0)));
}

const TIENDA = [
  { tipo: "plata", precio: 600, desc: "9 cartas de plata o mejor, 1 oro asegurado · chance baja de especiales" },
  { tipo: "oro", precio: 1500, desc: "9 cartas de oro · chance de ícono, héroe o promo" },
  { tipo: "heroe", precio: 6000, desc: "1 Héroe asegurado + 8 de oro o plata" },
  { tipo: "promo", precio: 6000, desc: "1 carta de promo asegurada + 8 de oro o plata" },
  { tipo: "tots", precio: 5000, desc: "1 TOTS de la temporada de la semana + 8 de oro o plata" },
  { tipo: "icono-baby", precio: 15000, desc: "1 Ícono Baby al azar" },
  { tipo: "jumbo", precio: 3500, desc: "18 cartas (70% de oro) y chance de 2 promos" },
  { tipo: "mega", precio: 25000, desc: "30 cartas: 3 promos y 1 héroe asegurados, el resto casi todo oro" },
  { tipo: "leyenda", precio: 50000, desc: "25 cartas de oro: 1 ícono Medio o Prime, 1 héroe y 3 promos (una de 86+)" },
  { tipo: "gigante", precio: 100000, desc: "40 cartas de oro: 1 ícono Prime, 2 héroes y 6 promos (dos de 88+)" },
  { tipo: "sp-pibes", precio: 4500, desc: "1 carta de Cantera o Debut soñado + 8 de oro" },
  { tipo: "sp-corazon", precio: 5500, desc: "1 Corazón Canalla asegurado + 8 de oro" },
  { tipo: "sp-dupla", precio: 6500, desc: "1 carta de Dupla asegurada + 8 de oro" },
  { tipo: "sp-campeon", precio: 7000, desc: "1 Campeón asegurado + 8 de oro" },
  { tipo: "sp-clasico", precio: 7500, desc: "1 Héroe del clásico asegurado + 8 de oro" },
  { tipo: "sp-momento", precio: 9000, desc: "1 Momento asegurado + 8 de oro" },
  { tipo: "sp-copera", precio: 9000, desc: "1 Noche copera asegurada + 8 de oro" },
  { tipo: "sp-extranjero", precio: 6000, desc: "1 Extranjero asegurado + 8 de oro" },
  { tipo: "sp-ascenso", precio: 4500, desc: "1 carta del Ascenso 2013 asegurada + 8 de oro" },
  { tipo: "sp-manos", precio: 6000, desc: "1 Manos mágicas asegurada + 8 de oro" },
  { tipo: "sp-mundial", precio: 12000, desc: "1 Mundialista asegurado + 8 de oro" },
  { tipo: "sp-afuera", precio: 20000, desc: "1 carta de Brillaron afuera asegurada + 8 de oro" },
  { tipo: "pick-heroe", precio: 10000, desc: "Te muestra 3 Héroes y te quedás con uno" },
  { tipo: "pick-promo", precio: 12000, desc: "Te muestra 3 cartas de promo y te quedás con una" },
  { tipo: "pick-icono", precio: 35000, desc: "Te muestra 3 Íconos (cualquier versión) y te quedás con uno" },
];

// Rótulo de cada sobre de la tienda (el diseño de cada uno está en estilos.css)
const ROTULO_SOBRE = { plata: "PLATA+", oro: "ORO", heroe: "HÉROE", promo: "PROMO", tots: "TOTS", "icono-baby": "ÍCONO",
  "pick-heroe": "1 DE 3", "pick-promo": "1 DE 3", "pick-icono": "1 DE 3", jumbo: "JUMBO", mega: "MEGA", leyenda: "LEYENDA", gigante: "COFRE", "sp-pibes": "PIBES", "sp-corazon": "CORAZÓN",
  "sp-dupla": "DUPLAS", "sp-campeon": "CAMPEÓN", "sp-clasico": "CLÁSICO", "sp-momento": "MOMENTO", "sp-copera": "COPERA", "sp-afuera": "AFUERA", "sp-extranjero": "EXTRANJ.",
  "sp-mundial": "MUNDIAL", "sp-ascenso": "ASCENSO", "sp-manos": "MANOS" };

function dibujarTienda() {
  $("#tienda").innerHTML = TIENDA.map((t) => `
    <button class="tienda-item tienda-${t.tipo}" data-tipo="${t.tipo}"${(coleccion.monedas || 0) < t.precio ? " disabled" : ""}>
      <span class="tienda-sobre"><img src="${LOGO}" alt=""><i>${ROTULO_SOBRE[t.tipo] || ""}</i></span>
      <b>${esc(nombrePremio(t.tipo))}</b>
      <small>${esc(t.tipo === "tots" ? t.desc.replace("de la semana", `${anioTotsDeLaSemana()}`) : t.desc)}</small>
      <span class="tienda-precio">${(coleccion.monedas || 0) < t.precio ? "🔒" : "🪙"} ${fmtMonedas(t.precio)}</span>${(coleccion.monedas || 0) < t.precio ? `<span class="tienda-falta">Te faltan ${fmtMonedas(t.precio - (coleccion.monedas || 0))}</span>` : ""}
    </button>`).join("");
  document.querySelectorAll(".tienda-item").forEach((b) => (b.onclick = () => comprar(b.dataset.tipo)));
  dibujarMonedas();
}

async function comprar(tipo) {
  const t = TIENDA.find((x) => x.tipo === tipo);
  if (!t || (coleccion.monedas || 0) < t.precio) return;
  if (!(await confirmar(`${t.desc}. Te quedan 🪙 ${fmtMonedas((coleccion.monedas || 0) - t.precio)}.`, { titulo: `¿Comprar ${nombrePremio(tipo)} por 🪙 ${fmtMonedas(t.precio)}?`, si: "Comprar" }))) return;
  if ((coleccion.monedas || 0) < t.precio) return;
  coleccion.monedas -= t.precio;
  guardarColeccion();
  if (typeof registrarEvento === "function") registrarEvento("compra", { tipo });
  dibujarTienda();
  entregarPremio(tipo, nombrePremio(tipo), () => { dibujarTienda(); dibujarProgresoSobres(); });
}

// Precio de venta de una carta repetida
function precioVenta(c) {
  if (c.icono) return [2000, 3500, 6000][VERSIONES.indexOf(c.version)];
  if (c.heroe) return 800;
  if (c.promo) return PROMOS[c.promo].venta + Math.max(0, c.val - 80) * 40;
  const nv = nivel(c.val);
  return nv === "oro" ? 100 + (c.val - 75) * 15 : nv === "plata" ? 40 : 15;
}

async function venderRepetidas() {
  const extras = Object.entries(coleccion.cartas).filter(([id, n]) => n > 1 && CARTA_POR_ID[id]);
  if (!extras.length) return avisar("No tenés cartas repetidas para vender.");
  const copias = extras.reduce((s, [, n]) => s + n - 1, 0);
  // las copias que salieron de sobres gratis no se pagan (si no, el sobre ilimitado daría monedas infinitas)
  const pagas = (id, n) => Math.max(0, n - 1 - (coleccion.gratis[id] || 0));
  const total = extras.reduce((s, [id, n]) => s + pagas(id, n) * precioVenta(CARTA_POR_ID[id]), 0);
  const sinPago = copias - extras.reduce((s, [id, n]) => s + pagas(id, n), 0);
  if (!(await confirmar(`Te quedás con 1 de cada una. Recibís 🪙 ${fmtMonedas(total)}.${sinPago ? ` (${sinPago} ${sinPago === 1 ? "copia salió" : "copias salieron"} de sobres gratis y no se ${sinPago === 1 ? "paga" : "pagan"})` : ""}`, { titulo: `¿Vender ${copias} cartas repetidas?`, si: "Vender" }))) return;
  extras.forEach(([id]) => { coleccion.cartas[id] = 1; delete coleccion.gratis[id]; });
  sumarMonedas(total);
  dibujarAlbum();
}

// ---------- apertura animada ----------
let sobreActual = [];
let modoApertura = "sobre"; // "gratis" (ilimitado), "sobre" (guardado) o "premio"

function mostrarApertura(dadas = null, titulo = "", tipo = "sobre") {
  const cartas = dadas || (tipo === "gratis" ? abrirSobreGratis() : abrirSobre());
  if (!cartas) return;
  modoApertura = dadas ? "premio" : tipo;
  if (dadas && dadas.length > 1 && typeof registrarEvento === "function") registrarEvento("sobre"); // sobres comprados o de premio también cuentan
  tituloPremio = titulo;
  sobreActual = cartas.map((c) => ({ ...c, vista: false }));
  dibujarSobres();
  const cont = $("#apertura-cartas");
  cont.classList.toggle("una", cartas.length === 1);
  cont.innerHTML = sobreActual.map((c, i) =>
    `<button class="carta dorso" data-i="${i}" style="animation-delay:${i * 60}ms" aria-label="Dar vuelta"><img class="dorso-escudo" alt=""></button>`
  ).join("");
  cont.querySelectorAll(".dorso-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".dorso").forEach((b) => (b.onclick = () => revelar(+b.dataset.i)));
  actualizarBotonesApertura();
  $("#apertura").classList.add("abierto");
}
let tituloPremio = "";

// Cartas que merecen walkout: íconos, héroes y oro de 86 o más
const tieneWalkout = (c) => esEspecial(c) || c.val >= 86;
let revelando = Promise.resolve();

function revelar(i) {
  const c = sobreActual[i];
  if (!c || c.vista || c.enCurso) return revelando;
  c.enCurso = true;
  revelando = revelando.then(async () => {
    if (tieneWalkout(c)) await walkout(c);
    c.vista = true;
    const viejo = document.querySelector(`#apertura-cartas [data-i="${i}"]`);
    const nueva = document.createElement("div");
    nueva.className = `carta revelada nivel-${nivelCarta(c)}${c.val >= 80 || esEspecial(c) ? " estrella" : ""}`;
    nueva.dataset.i = i;
    nueva.innerHTML = cartaHTML(c) + (c.nueva ? `<span class="etiqueta-nueva">NUEVA</span>` : `<span class="etiqueta-repe">REPE</span>`);
    if (viejo) viejo.replaceWith(nueva);
    actualizarBotonesApertura();
  });
  return revelando;
}

async function revelarTodas() {
  for (let i = 0; i < sobreActual.length; i++) {
    if (sobreActual[i].vista || sobreActual[i].enCurso) continue;
    revelar(i);
    await new Promise((r) => setTimeout(r, 110));
  }
}

// ---------- walkout ----------
function walkout(c) {
  return new Promise((listo) => {
    const w = $("#walkout");
    const tipo = c.icono ? (c.version === "Prime" ? "prime" : "icono") : c.heroe ? "heroe" : c.promo ? "promo wk-" + c.promo : "oro";
    const rotulo = c.icono ? `ÍCONO ${c.version.toUpperCase()}` : c.heroe ? "HÉROE" : c.promo ? PROMOS[c.promo].nombre.toUpperCase() : "ORO";
    // Animación al azar (según el tipo de carta) y forma de entrada de la carta
    const opciones = c.icono || c.heroe ? ["estadio", "bengalas", "tunel", "rayo"] : c.promo ? ["papelitos", "bengalas", "tunel", "estadio"] : ["estadio", "tunel", "bengalas"];
    const anim = opciones[Math.floor(Math.random() * opciones.length)];
    const entrada = ["giro", "caida", "zoom"][Math.floor(Math.random() * 3)];
    w.className = `walkout abierto wk-${tipo} wk-anim-${anim} wk-entra-${entrada}`;
    w.innerHTML = `
      <div class="wk-rayos"></div>
      ${efectoWalkout(anim)}
      <div class="wk-etapa wk-1"><span class="wk-tipo">${rotulo}</span></div>
      <div class="wk-etapa wk-2"><span class="wk-dato">${(c.q || [c.p])[0]}</span></div>
      <div class="wk-etapa wk-3"><span class="wk-dato">${c.anio}</span></div>
      <div class="wk-etapa wk-4"><div class="carta revelada nivel-${nivelCarta(c)} estrella">${cartaHTML(c)}</div></div>
      <small class="wk-saltar">Tocá para seguir</small>`;
    let etapa = 1, fin = false;
    const pasos = [];
    const ir = (n) => { etapa = n; w.dataset.etapa = n; };
    ir(1);
    pasos.push(setTimeout(() => ir(2), 1100), setTimeout(() => ir(3), 1900), setTimeout(() => ir(4), 2700));
    const cerrar = () => {
      if (fin) return;
      if (etapa < 4) { pasos.forEach(clearTimeout); ir(4); return; }
      fin = true;
      w.className = "walkout";
      w.innerHTML = "";
      w.onclick = null;
      listo();
    };
    w.onclick = cerrar;
  });
}

// Capas de efectos de los walkouts (todo en CSS: luces, bengalas, túnel, rayo y papelitos)
function efectoWalkout(anim) {
  const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
  if (anim === "estadio") return `<div class="wk-fx wk-estadio">${[0, 1, 2, 3].map((i) => `<span class="wk-luz l${i}" style="animation-delay:${i * 0.18}s"></span>`).join("")}</div>`;
  if (anim === "bengalas") return `<div class="wk-fx wk-bengalas">${Array.from({ length: 12 }, (_, i) =>
    `<span class="wk-humo ${i % 2 ? "azul" : "amarillo"}" style="left:${r(-10, 95)}%;animation-delay:${r(0, 1.6)}s;animation-duration:${r(3, 5)}s;--t:${r(.8, 1.6)}"></span>`).join("")}
    ${Array.from({ length: 24 }, () => `<span class="wk-chispa" style="left:${r(0, 100)}%;animation-delay:${r(0, 2.5)}s;--x:${r(-1.5, 1.5)}"></span>`).join("")}</div>`;
  if (anim === "tunel") return `<div class="wk-fx wk-tunel">${Array.from({ length: 7 }, (_, i) => `<span class="wk-anillo" style="animation-delay:${(i * 0.3).toFixed(1)}s"></span>`).join("")}</div>`;
  if (anim === "rayo") return `<div class="wk-fx wk-rayo"><span class="wk-destello"></span><svg class="wk-zigzag" viewBox="0 0 100 300" preserveAspectRatio="none"><path d="M55 0 L38 120 L60 120 L30 300 L70 150 L48 150 L70 0 Z"/></svg></div>`;
  const colores = ["#ffd200", "#1d5fd1", "#ffffff", "#5ad1ff", "#ffe066"];
  return `<div class="wk-fx wk-papelitos">${Array.from({ length: 60 }, () =>
    `<span class="wk-papel" style="left:${r(0, 100)}%;background:${colores[Math.floor(Math.random() * colores.length)]};animation-delay:${r(0, 2.8)}s;animation-duration:${r(2.2, 4)}s;--g:${r(-1, 1) * 360}deg"></span>`).join("")}</div>`;
}

function actualizarBotonesApertura() {
  const todas = sobreActual.every((c) => c.vista);
  $("#btn-revelar").hidden = todas;
  $("#btn-otro-sobre").hidden = !todas || modoApertura === "premio";
  $("#btn-cerrar-apertura").hidden = !todas;
  $("#btn-apertura-coleccion").hidden = !todas;
  const gratis = modoApertura === "gratis";
  $("#btn-otro-sobre").disabled = !gratis && coleccion.sobres <= 0;
  $("#btn-otro-sobre").textContent = gratis ? "Abrir otro gratis" : coleccion.sobres > 0 ? `Abrir otro (${coleccion.sobres})` : "Sin sobres";
  if (todas) {
    const nuevas = sobreActual.filter((c) => c.nueva).length;
    $("#apertura-titulo").textContent = nuevas ? `¡${nuevas} ${nuevas === 1 ? "carta nueva" : "cartas nuevas"}!` : sobreActual.length === 1 ? "Ya la tenías" : "Todas repetidas";
  } else {
    $("#apertura-titulo").textContent = modoApertura === "premio" && tituloPremio ? `${tituloPremio}: tocá para darla vuelta` : "Tocá las cartas para darlas vuelta";
  }
}

function cerrarApertura() {
  if (sobreActual.some((c) => !c.vista)) return revelarTodas();
  $("#apertura").classList.remove("abierto");
  dibujarProgresoSobres();
  if (typeof alCerrarApertura === "function") { const f = alCerrarApertura; alCerrarApertura = null; f(); }
}
let alCerrarApertura = null;

// ---------- respaldo (pasar la colección a otro dispositivo) ----------
function codigoRespaldo() {
  const datos = JSON.stringify({ cartas: coleccion.cartas, abiertos: coleccion.abiertos, monedas: coleccion.monedas });
  return "DC1-" + btoa(unescape(encodeURIComponent(datos)));
}

function importarRespaldo(codigo) {
  try {
    const limpio = codigo.trim().replace(/^DC1-/, "");
    const datos = JSON.parse(decodeURIComponent(escape(atob(limpio))));
    if (!datos || typeof datos.cartas !== "object") throw new Error();
    const cartas = {};
    for (const [id, n] of Object.entries(datos.cartas)) {
      const nuevo = idActual(id);
      if (CARTA_POR_ID[nuevo] && Number.isFinite(n) && n > 0) cartas[nuevo] = Math.floor(n);
    }
    coleccion.cartas = cartas;
    coleccion.abiertos = Number.isFinite(datos.abiertos) ? datos.abiertos : coleccion.abiertos;
    if (Number.isFinite(datos.monedas)) coleccion.monedas = datos.monedas;
    guardarColeccion();
    return Object.keys(cartas).length;
  } catch (e) {
    return -1;
  }
}

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-sobres").onclick = abrirPantallaSobres;
  $("#btn-coleccion").onclick = abrirColeccion;
  $("#btn-sobres-a-coleccion").onclick = abrirColeccion;
  $("#btn-coleccion-a-sobres").onclick = abrirPantallaSobres;
  $("#btn-apertura-coleccion").onclick = () => { $("#apertura").classList.remove("abierto"); abrirColeccion(); };
  $("#btn-abrir-sobre").onclick = () => mostrarApertura();
  $("#sobre").onclick = () => mostrarApertura(null, "", "gratis");
  $("#btn-revelar").onclick = revelarTodas;
  $("#btn-otro-sobre").onclick = () => mostrarApertura(null, "", modoApertura === "gratis" ? "gratis" : "sobre");
  $("#btn-cerrar-apertura").onclick = cerrarApertura;
  document.querySelectorAll(".pestana").forEach((b) => (b.onclick = () => {
    vista.pestana = b.dataset.p;
    vista.limite = 60;
    dibujarAlbum();
  }));
  const filtro = (sel, campo) => ($(sel).oninput = (e) => { vista[campo] = e.target.value; vista.limite = 60; dibujarAlbum(); });
  filtro("#filtro-mostrar", "mostrar");
  $("#filtro-grupo").value = vista.grupo;
  $("#filtro-grupo").oninput = (e) => { vista.grupo = e.target.value; vista.limite = 60; try { localStorage.setItem("draftCanalla.albumGrupo", vista.grupo); } catch (er) {} dibujarAlbum(); };
  filtro("#filtro-pos", "pos");
  // Las promos del filtro salen de PROMOS: así cualquier promo nueva aparece sola
  $("#filtro-nivel").querySelectorAll('option[value^="promo-"]').forEach((o) => o.remove());
  const antesOro = $("#filtro-nivel").querySelector('option[value="oro"]');
  Object.entries(PROMOS).forEach(([k, P]) => {
    const o = document.createElement("option");
    o.value = `promo-${k}`; o.textContent = `${P.simbolo} ${P.nombre}`;
    $("#filtro-nivel").insertBefore(o, antesOro);
  });
  filtro("#filtro-nivel", "niv");
  filtro("#filtro-texto", "texto");
  $("#btn-mas-cartas").onclick = () => { vista.limite += 120; dibujarAlbum(); };

  $("#btn-vender").onclick = venderRepetidas;
  dibujarMonedas();
  $("#btn-respaldo").onclick = () => {
    $("#respaldo-codigo").value = codigoRespaldo();
    $("#respaldo-msj").textContent = "";
    $("#respaldo").classList.add("abierto");
  };
  $("#respaldo-cerrar").onclick = () => $("#respaldo").classList.remove("abierto");
  $("#btn-copiar-respaldo").onclick = async () => {
    try { await navigator.clipboard.writeText($("#respaldo-codigo").value); $("#respaldo-msj").textContent = "Código copiado."; }
    catch (e) { $("#respaldo-codigo").select(); $("#respaldo-msj").textContent = "Seleccionalo y copialo a mano."; }
  };
  $("#btn-importar").onclick = async () => {
    const codigo = $("#respaldo-importar").value;
    if (!codigo.trim()) return ($("#respaldo-msj").textContent = "Pegá un código primero.");
    if (!(await confirmar("Esto reemplaza la colección de este dispositivo por la del código.", { titulo: "¿Cargar el respaldo?", si: "Reemplazar", peligro: true }))) return;
    const n = importarRespaldo(codigo);
    $("#respaldo-msj").textContent = n < 0 ? "El código no es válido." : `Listo: se cargaron ${n} cartas.`;
    if (n >= 0) { $("#respaldo-codigo").value = codigoRespaldo(); dibujarAlbum(); if (typeof limpiarEquipo === "function") limpiarEquipo(); }
  };

  const { conseguidas } = resumenColeccion();
  $("#inicio-coleccion").textContent = `${conseguidas} / ${CARTAS.length} cartas`;
  actualizarSobres();
  $("#inicio-sobres").textContent = `${coleccion.sobres} ${coleccion.sobres === 1 ? "sobre disponible" : "sobres disponibles"}`;
});
