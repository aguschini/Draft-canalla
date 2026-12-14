// ===================== MODO FATAL =====================
// Duelo de cartas por turnos (inspirado en los juegos de cartas de fútbol):
//   · Cada carta tiene ATAQUE (⚔) y DEFENSA (🛡), que salen de sus stats.
//   · 10 turnos alternados: 5 veces atacás vos y 5 ataca el rival.
//   · El que ataca elige una carta; el que defiende responde con otra. Si el ataque supera a la defensa, es gol.
//     Cuando ataca el rival, su carta queda oculta hasta que elegís quién defiende.
//   · Cada carta se usa una sola vez por partido (de tus 11 titulares, una queda sin jugar).
//   · Si terminan empatados, se define por penales.
// Dos formas de jugar:
//   · Draft Fatal: con un draft terminado (elegís "Fatal" en el botón Jugar). 4 partidos contra rivales cada vez más fuertes.
//   · Fatal con tu club: con los titulares del Squad Builder, con un tope de media que cambia cada semana.

// ---------- stats Fatal ----------
function fatalDe(c) {
  const st = statsDe(c);
  const esArq = (c.q || [c.p])[0] === "POR";
  let atq, def;
  if (esArq) {
    def = Math.round((st[0] + st[1] + st[3] + st[5]) / 4); // estirada, paradas, reflejos, posicionamiento
    atq = Math.round(c.val * 0.35);
  } else {
    atq = Math.round(st[1] * 0.35 + st[3] * 0.25 + st[0] * 0.2 + st[2] * 0.2); // tiro, regate, ritmo, pase
    def = Math.round(st[4] * 0.65 + st[5] * 0.35);                           // defensa, físico
  }
  const bonus = c.icono ? (c.version === "Prime" ? 5 : 3) : c.promo ? (["momento", "aniversario"].includes(c.promo) ? 3 : 2) : c.heroe ? 2 : 0;
  return { atq: Math.min(99, atq + bonus), def: Math.min(99, def + bonus) };
}

const fatalHTML = (c) => { const f = fatalDe(c); return `<span class="fatal-stats"><b class="f-atq">⚔ ${f.atq}</b><b class="f-def">🛡 ${f.def}</b></span>`; };

// ---------- rivales (equipos armados por la máquina) ----------
const NOMBRES_RIVAL = ["Los Pibes del Barrio", "La Banda del Oeste", "Arroyito FC", "Los del Fondo", "Deportivo Gigante", "Atlético Saladillo",
  "Unión Echesortu", "Sportivo Alberdi", "Los Matadores", "La Máquina Auriazul", "Real Ludueña", "Juventud Tablada"];

function armarRival(media, nombre) {
  const forms = Object.keys(FORMACIONES);
  const form = forms[Math.floor(Math.random() * forms.length)];
  const usados = new Set();
  const cartas = FORMACIONES[form].map(([rol]) => {
    let cands = [];
    for (let margen = 2; margen <= 12 && !cands.length; margen += 2) {
      cands = CARTAS.filter((c) => !c.evo && c.promo !== "aniversario" && aptitud(c, rol) === 0 && Math.abs(c.val - media) <= margen && !usados.has(persona(c)));
    }
    if (!cands.length) cands = CARTAS.filter((c) => aptitud(c, rol) === 0 && !usados.has(persona(c)));
    const c = cands[Math.floor(Math.random() * cands.length)];
    usados.add(persona(c));
    return { ...c, rol };
  });
  return { nombre, formacion: form, cartas, media: Math.round(cartas.reduce((s, c) => s + c.val, 0) / cartas.length) };
}

// ---------- series ----------
const CLAVE_FATAL = "draftCanalla.fatal.v1";
const PREMIO_FATAL_DRAFT = [100, 300, 700, 1500, 3000];   // por partidos ganados (0..4)
const PREMIO_FATAL_CLUB = [150, 400, 900, 1800, 3500];
const SERIES_CLUB_POR_DIA = 3;
// Media de los 4 rivales: en el draft es fija; con tu club depende del tope de la semana
const MEDIAS_RIVAL_DRAFT = [70, 74, 78, 81];
const mediasRivalClub = (tope) => (tope >= 99 ? [78, 82, 86, 90] : [-6, -3, 0, 3].map((d) => tope + d));
const TOPES_SEMANA = [99, 78, 81, 84, 87];

function leerFatal() { try { return JSON.parse(localStorage.getItem(CLAVE_FATAL)) || {}; } catch (e) { return {}; } }
function guardarFatalHist(d) { try { localStorage.setItem(CLAVE_FATAL, JSON.stringify(d)); } catch (e) {} }

function topeDeLaSemana() {
  const semana = Math.floor((Date.now() - Date.UTC(2026, 0, 5)) / (7 * 24 * 3600e3));
  return TOPES_SEMANA[((semana % TOPES_SEMANA.length) + TOPES_SEMANA.length) % TOPES_SEMANA.length];
}
const hoyFatal = () => hoyISO();
function seriesClubHoy() { const h = leerFatal(); return h.dia === hoyFatal() ? h.seriesHoy || 0 : 0; }

let fatal = null; // serie en curso (en memoria)

function cartasFatalDraft() {
  return estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => ({ ...p.jugador, rol: p.rol }));
}
function cartasFatalClub() {
  return puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => ({ ...cartaDe(p.id), rol: p.rol }));
}
const mediaTitularesClub = () => { const cs = cartasFatalClub(); return cs.length ? Math.round(cs.reduce((s, c) => s + c.val, 0) / cs.length) : 0; };

function empezarSerieFatal(modo) {
  const mios = modo === "draft" ? cartasFatalDraft() : cartasFatalClub();
  const nombres = mezclar(NOMBRES_RIVAL);
  fatal = {
    modo, mios, partido: 0, ganados: 0, terminada: false,
    rivales: (modo === "draft" ? MEDIAS_RIVAL_DRAFT : mediasRivalClub(topeDeLaSemana())).map((m, i) => armarRival(m + Math.floor(Math.random() * 3) - 1, nombres[i])),
    conPremio: modo === "draft" || seriesClubHoy() < SERIES_CLUB_POR_DIA,
  };
  if (modo === "club" && fatal.conPremio) {
    const h = leerFatal();
    guardarFatalHist({ ...h, dia: hoyFatal(), seriesHoy: seriesClubHoy() + 1 });
  }
  if (modo === "draft") estado.modo = "fatal";
  if (typeof actualizarBotonesJugar === "function" && modo === "draft") actualizarBotonesJugar();
  empezarPartidoFatal();
}

function empezarPartidoFatal() {
  const rival = fatal.rivales[fatal.partido];
  fatal.p = {
    rival, ronda: 0, golesYo: 0, golesRival: 0, usadosYo: [], usadosRival: [],
    empiezoYo: fatal.partido % 2 === 0, ataqueRival: null, ultimo: null, log: [], penales: null,
  };
  if (!yoAtaco()) elegirAtaqueRival();
  mostrarPantalla("pantalla-fatal");
  window.scrollTo(0, 0);
  dibujarFatal();
}

const yoAtaco = () => (fatal.p.ronda % 2 === 0) === fatal.p.empiezoYo;
const RONDAS_FATAL = 10;

// La máquina ataca con una carta de buen ataque que no necesite para defender
function elegirAtaqueRival() {
  const p = fatal.p;
  const libres = p.rival.cartas.map((c, i) => i).filter((i) => !p.usadosRival.includes(i));
  const puntaje = (i) => { const f = fatalDe(p.rival.cartas[i]); return f.atq - 0.6 * f.def; };
  const orden = libres.sort((a, b) => puntaje(b) - puntaje(a)).slice(0, 3);
  p.ataqueRival = orden[Math.floor(Math.random() * orden.length)];
}

// La máquina defiende: la carta más barata que alcance; si ninguna alcanza, sacrifica la de menos ataque
function elegirDefensaRival(atq) {
  const p = fatal.p;
  const libres = p.rival.cartas.map((c, i) => i).filter((i) => !p.usadosRival.includes(i));
  const f = (i) => fatalDe(p.rival.cartas[i]);
  const tapan = libres.filter((i) => f(i).def >= atq).sort((a, b) => f(a).atq - f(b).atq || f(a).def - f(b).def);
  if (tapan.length) return tapan[0];
  return libres.sort((a, b) => f(a).atq - f(b).atq)[0];
}

function jugarCartaFatal(i) {
  const p = fatal.p;
  if (p.usadosYo.includes(i) || p.ronda >= RONDAS_FATAL || p.ocupado) return;
  const mia = fatal.mios[i];
  let atacante, defensor, gol, ataqueMio;
  if (yoAtaco()) {
    const k = elegirDefensaRival(fatalDe(mia).atq);
    atacante = mia; defensor = p.rival.cartas[k]; ataqueMio = true;
    p.usadosRival.push(k);
  } else {
    atacante = p.rival.cartas[p.ataqueRival]; defensor = mia; ataqueMio = false;
    p.usadosRival.push(p.ataqueRival);
    p.ataqueRival = null;
  }
  p.usadosYo.push(i);
  const fa = fatalDe(atacante).atq, fd = fatalDe(defensor).def;
  gol = fa > fd;
  if (gol) ataqueMio ? p.golesYo++ : p.golesRival++;
  p.ultimo = { atacante, defensor, fa, fd, gol, ataqueMio };
  p.log.unshift(p.ultimo);
  p.ronda++;
  p.ocupado = true;
  dibujarFatal();
  setTimeout(() => {
    p.ocupado = false;
    if (p.ronda >= RONDAS_FATAL) return terminarPartidoFatal();
    if (!yoAtaco()) elegirAtaqueRival();
    dibujarFatal();
  }, 900);
}

// Penales: 5 por lado (después muerte súbita). Patea cualquiera contra el arquero rival.
function penalesFatal() {
  const p = fatal.p;
  const arq = (cs) => cs.find((c) => (c.q || [])[0] === "POR") || cs.reduce((a, b) => (fatalDe(b).def > fatalDe(a).def ? b : a));
  const pateadores = (cs) => [...cs].sort((a, b) => fatalDe(b).atq - fatalDe(a).atq);
  const mios = pateadores(fatal.mios), suyos = pateadores(p.rival.cartas);
  const arqMio = arq(fatal.mios), arqSuyo = arq(p.rival.cartas);
  const tiro = (pat, arquero) => Math.random() < Math.max(0.35, Math.min(0.9, 0.62 + (fatalDe(pat).atq - fatalDe(arquero).def) / 80));
  let yo = 0, el = 0, k = 0;
  const serie = [];
  while (true) {
    const a = tiro(mios[k % mios.length], arqSuyo), b = tiro(suyos[k % suyos.length], arqMio);
    yo += a; el += b; serie.push([a, b]); k++;
    if (k >= 5 && yo !== el) break;
    if (k < 5 && (yo > el + (5 - k) || el > yo + (5 - k))) break;
    if (k > 12) { yo++; break; }
  }
  p.penales = { yo, el, serie };
  return yo > el;
}

function terminarPartidoFatal() {
  const p = fatal.p;
  let gane = p.golesYo > p.golesRival;
  if (p.golesYo === p.golesRival) gane = penalesFatal();
  p.gane = gane;
  if (gane) fatal.ganados++;
  registrarEvento("fatal-partido", { gano: gane });
  const ultimo = fatal.partido === fatal.rivales.length - 1;
  if (!gane || ultimo) terminarSerieFatal();
  dibujarFatal();
}

function terminarSerieFatal() {
  fatal.terminada = true;
  const tabla = fatal.modo === "draft" ? PREMIO_FATAL_DRAFT : PREMIO_FATAL_CLUB;
  fatal.premio = fatal.conPremio ? tabla[fatal.ganados] : 0;
  fatal.campeon = fatal.ganados === fatal.rivales.length;
  if (fatal.premio) sumarMonedas(fatal.premio);
  if (fatal.campeon && fatal.conPremio) fatal.cartas = sumarALaColeccion(generarPremio(fatal.modo === "draft" ? "promo" : "promo:momento"));
  const h = leerFatal();
  h.series = (h.series || 0) + 1;
  h.mejor = Math.max(h.mejor || 0, fatal.ganados);
  if (fatal.campeon) h.titulos = (h.titulos || 0) + 1;
  guardarFatalHist(h);
  registrarEvento("fatal-serie", { ganados: fatal.ganados, campeon: fatal.campeon, modo: fatal.modo });
}

function siguientePartidoFatal() {
  fatal.partido++;
  empezarPartidoFatal();
}

// ---------- pantalla ----------
function abrirFatal() {
  mostrarPantalla("pantalla-fatal");
  if (fatal && !fatal.terminada && fatal.p) return dibujarFatal();
  fatal = null;
  dibujarInicioFatal();
}

function dibujarInicioFatal() {
  const h = leerFatal();
  const tope = topeDeLaSemana();
  const mc = typeof puestosEquipo === "function" ? mediaTitularesClub() : 0;
  const clubListo = typeof clubCompleto === "function" && clubCompleto();
  const quedan = Math.max(0, SERIES_CLUB_POR_DIA - seriesClubHoy());
  const draftListo = typeof draftCompleto === "function" && draftCompleto() && !estado.modo;
  $("#fatal-contenido").innerHTML = `
    <p class="sbc-intro">Duelo de cartas: cada carta tiene <b class="f-atq">⚔ ataque</b> y <b class="f-def">🛡 defensa</b>. Son 10 turnos: cuando atacás elegís una carta y el rival defiende con otra; cuando ataca el rival, elegís quién defiende. Si el ataque supera a la defensa es gol. Cada carta se usa una sola vez por partido. Empate: penales.</p>
    <p class="fatal-palmares">Series jugadas: <b>${h.series || 0}</b> · Mejor racha: <b>${h.mejor || 0}</b> victorias · Títulos: <b>${h.titulos || 0}</b></p>
    <div class="fatal-modos">
      <div class="fatal-modo">
        <h3>⚡ Draft Fatal</h3>
        <p>Jugás con los 11 titulares de un draft terminado: 4 partidos contra rivales cada vez más fuertes.</p>
        <small>Premio: 🪙 ${fmtMonedas(PREMIO_FATAL_DRAFT[1])} a 🪙 ${fmtMonedas(PREMIO_FATAL_DRAFT[4])} + Sobre de Promos si ganás los 4</small>
        ${draftListo ? `<button class="btn principal" id="btn-fatal-draft">Jugar con mi draft (${valoracionEquipo()})</button>`
          : `<button class="btn principal" id="btn-fatal-nuevo-draft">Hacer un draft nuevo</button><small>Al terminarlo, tocá "Jugar" y elegí ⚡ Fatal.</small>`}
      </div>
      <div class="fatal-modo">
        <h3>🛡 Fatal con tu club</h3>
        <p>Con los titulares de tu Squad Builder. Requisito de esta semana: <b>${tope >= 99 ? "sin tope de media" : `media de titulares ${tope} o menos`}</b>.</p>
        <small>Premio: 🪙 ${fmtMonedas(PREMIO_FATAL_CLUB[1])} a 🪙 ${fmtMonedas(PREMIO_FATAL_CLUB[4])} + un Momento si ganás los 4 · Con premio hoy: ${quedan} de ${SERIES_CLUB_POR_DIA}</small>
        ${!clubListo ? `<button class="btn" id="btn-fatal-ir-club">Completá tus 11 titulares</button>`
          : mc > tope ? `<button class="btn" id="btn-fatal-ir-club">Tu media es ${mc}: bajala a ${tope}</button>`
          : `<button class="btn principal" id="btn-fatal-club">Jugar con mi club (${mc})${quedan ? "" : " · sin premio"}</button>`}
      </div>
    </div>`;
  if ($("#btn-fatal-draft")) $("#btn-fatal-draft").onclick = () => empezarSerieFatal("draft");
  if ($("#btn-fatal-nuevo-draft")) $("#btn-fatal-nuevo-draft").onclick = nuevoDraft;
  if ($("#btn-fatal-club")) $("#btn-fatal-club").onclick = () => empezarSerieFatal("club");
  if ($("#btn-fatal-ir-club")) $("#btn-fatal-ir-club").onclick = abrirEquipo;
}

function cartaFatalHTML(c, extra = "", attrs = "") {
  return `<div class="fatal-item ${extra}" ${attrs}><div class="carta chica fatal-carta nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>${fatalHTML(c)}</div>`;
}

function dibujarFatal() {
  const cont = $("#fatal-contenido");
  const p = fatal.p;
  const r = p.rival;
  const partidoN = `${fatal.modo === "draft" ? "Draft Fatal" : "Fatal con tu club"} · Partido ${fatal.partido + 1} de ${fatal.rivales.length}`;
  let centro = "";
  const u = p.ultimo;
  const duelo = u ? `<div class="fatal-duelo ${u.gol ? (u.ataqueMio ? "gol-mio" : "gol-rival") : "atajado"}">
      ${cartaFatalHTML(u.atacante, "mini")}<div class="fatal-vs"><b>${u.fa}</b><span>vs</span><b>${u.fd}</b>
      <strong>${u.gol ? (u.ataqueMio ? "¡GOOOL!" : "Gol del rival") : u.ataqueMio ? "Atajado" : "¡Bien defendido!"}</strong></div>
      ${cartaFatalHTML(u.defensor, "mini")}</div>` : "";
  if (p.ronda >= RONDAS_FATAL && !p.ocupado) {
    const pen = p.penales ? `<p class="fatal-pen">Penales: <b>${p.penales.yo} - ${p.penales.el}</b> ${p.penales.serie.map(([a, b]) => `<span>${a ? "⚽" : "❌"}${b ? "⚽" : "❌"}</span>`).join("")}</p>` : "";
    const fin = fatal.terminada;
    const premio = fin ? `<p class="fatal-premio">${fatal.campeon ? "🏆 ¡GANASTE LOS 4!" : `Serie terminada: ${fatal.ganados} ${fatal.ganados === 1 ? "victoria" : "victorias"}`}${fatal.premio ? ` · +🪙 ${fmtMonedas(fatal.premio)}` : fatal.conPremio ? "" : " · sin premio (ya jugaste las de hoy)"}</p>` : "";
    centro = `<div class="fatal-final ${p.gane ? "gane" : "perdi"}"><h3>${p.gane ? "¡Ganaste!" : "Perdiste"} ${p.golesYo} - ${p.golesRival}</h3>${pen}${premio}
      <div class="acciones">${fin ? `${fatal.cartas ? `<button class="btn principal" id="btn-fatal-sobre">Abrir premio</button>` : ""}<button class="btn${fatal.cartas ? "" : " principal"}" id="btn-fatal-volver">Volver a Fatal</button>`
        : `<button class="btn principal" id="btn-fatal-sig">Siguiente partido</button>`}</div></div>`;
  } else if (p.ocupado) {
    centro = duelo;
  } else if (yoAtaco()) {
    centro = `${duelo}<p class="fatal-turno ataco">⚔ Te toca ATACAR: elegí una carta de tu equipo</p>`;
  } else {
    // El atacante del rival queda oculto hasta que elegís quién defiende
    centro = `${duelo}<div class="fatal-ataque-rival"><p class="fatal-turno defiendo">🛡 Ataca el rival: elegí quién defiende</p>
      <div class="fatal-item grande"><div class="carta chica fatal-oculta"><span class="fatal-oculta-signo">?</span><img class="carta-escudo" src="" alt=""></div>
      <span class="fatal-stats"><b class="f-atq">⚔ ??</b></span></div><small class="fatal-pista">No sabés con quién ataca: ${r.cartas.length - p.usadosRival.length} cartas le quedan</small></div>`;
  }
  const manoRival = r.cartas.map((c, i) => `<span class="fatal-ficha-rival${p.usadosRival.includes(i) ? " usada" : ""}" title="${esc(c.n)}">${c.rol}</span>`).join("");
  const miMano = fatal.mios.map((c, i) => cartaFatalHTML(c, p.usadosYo.includes(i) ? "usada" : "", `data-i="${i}"`)).join("");
  cont.innerHTML = `
    <div class="fatal-marcador">
      <div><small>Tu equipo</small><b>${p.golesYo}</b></div>
      <div class="fatal-info"><small>${esc(partidoN)}</small><span>Turno ${Math.min(p.ronda + 1, RONDAS_FATAL)} de ${RONDAS_FATAL}</span></div>
      <div><small>${esc(r.nombre)} (${r.media})</small><b>${p.golesRival}</b></div>
    </div>
    <div class="fatal-rival-mano">${manoRival}</div>
    <div class="fatal-centro">${centro}</div>
    <h3 class="fatal-sub">Tu equipo <small>(${p.usadosYo.length}/11 usadas)</small></h3>
    <div class="fatal-mano">${miMano}</div>`;
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".fatal-mano .fatal-item:not(.usada)").forEach((el) => (el.onclick = () => jugarCartaFatal(+el.dataset.i)));
  if ($("#btn-fatal-sig")) $("#btn-fatal-sig").onclick = siguientePartidoFatal;
  if ($("#btn-fatal-volver")) $("#btn-fatal-volver").onclick = () => { fatal = null; dibujarInicioFatal(); };
  if ($("#btn-fatal-sobre")) $("#btn-fatal-sobre").onclick = () => {
    const cs = fatal.cartas; fatal.cartas = null;
    alCerrarApertura = () => { mostrarPantalla("pantalla-fatal"); dibujarFatal(); };
    mostrarApertura(cs, "Premio Fatal");
  };
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-fatal")) $("#btn-fatal").onclick = abrirFatal;
});
