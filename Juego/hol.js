// ===================== HIGHER OR LOWER =====================
// Te muestran una carta con una estadística y otra carta escondida: ¿tiene más o menos?
// Se juega con las estadísticas de la carta (RIT, TIR, PAS, REG, DEF, FIS) o con la media.
// Los arqueros solo entran cuando se pregunta la media.

const CLAVE_HOL = "draftCanalla.hol.v1";
const HOL_STATS = ["MEDIA", "RIT", "TIR", "PAS", "REG", "DEF", "FIS"];
const HOL_PREMIADAS_DIA = 5; // partidas por día que dan premio
const HOL_MONEDAS_POR_ACIERTO = 40;
// Premio extra según la racha (se da el más alto alcanzado)
const HOL_HITOS = [[20, "pick-heroe", "Elegí 1 de 3 Héroes"], [15, "pick-promo", "Elegí 1 de 3 Promos"], [10, "promo", "Sobre de Promos"], [5, "sobre", "1 sobre gratis"]];

let holHist = cargarHol();
let hol = null; // partida en curso: { a, b, stat, racha, bloqueado }

function cargarHol() {
  const base = { mejor: 0, jugadas: 0, dia: null, premiadas: 0 };
  try { return { ...base, ...(JSON.parse(localStorage.getItem(CLAVE_HOL)) || {}) }; } catch (e) { return base; }
}
function guardarHol() { try { localStorage.setItem(CLAVE_HOL, JSON.stringify(holHist)); } catch (e) {} }
const premiadasHoy = () => (holHist.dia === hoyISO() ? holHist.premiadas : 0);

const esArquero = (c) => (c.q || [c.p])[0] === "POR";
const valorHol = (c, stat) => (stat === "MEDIA" ? c.val : statsDe(c)[NOMBRES_STATS.indexOf(stat)]);
const nombreStatHol = (s) => ({ MEDIA: "Media", RIT: "Ritmo", TIR: "Tiro", PAS: "Pase", REG: "Regate", DEF: "Defensa", FIS: "Físico" }[s]);

// Una carta al azar que sirva para esa estadística (y que no sea el mismo jugador)
function cartaHol(stat, otra) {
  const pool = CARTAS.filter((c) => c.promo !== "evo" && (stat === "MEDIA" || !esArquero(c)) && (!otra || persona(c) !== persona(otra)));
  return pool[Math.floor(Math.random() * pool.length)];
}
// La estadística de la ronda: si la carta de referencia es arquero, solo la media
const statHol = (a) => (a && esArquero(a) ? "MEDIA" : HOL_STATS[Math.floor(Math.random() * HOL_STATS.length)]);

function nuevaPartidaHol() {
  const stat = HOL_STATS[Math.floor(Math.random() * HOL_STATS.length)];
  const a = cartaHol(stat);
  hol = { a, b: cartaHol(stat, a), stat, racha: 0, bloqueado: false };
  dibujarHol();
}

function abrirHol() {
  mostrarPantalla("pantalla-hol");
  window.scrollTo(0, 0);
  hol = null;
  dibujarHol();
}

function cartaHolHTML(c, stat, mostrar, clase = "") {
  const v = valorHol(c, stat);
  return `<div class="hol-lado ${clase}">
    <div class="carta chica nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>
    <div class="hol-valor"><small>${nombreStatHol(stat)}</small><b>${mostrar ? v : "?"}</b></div></div>`;
}

function dibujarHol() {
  const cont = $("#hol-contenido");
  const quedan = Math.max(0, HOL_PREMIADAS_DIA - premiadasHoy());
  $("#hol-historial").textContent = `Mejor racha: ${holHist.mejor} · Partidas con premio hoy: ${quedan} de ${HOL_PREMIADAS_DIA}`;
  if (!hol) {
    cont.innerHTML = `<p class="sbc-intro">Te mostramos una carta con una estadística (media, ritmo, tiro, pase, regate, defensa o físico) y otra escondida.
      ¿La segunda tiene <b>más</b> o <b>menos</b>? Si empatan, vale cualquiera. Los arqueros solo aparecen cuando se pregunta la media.<br>
      Premio: 🪙 ${HOL_MONEDAS_POR_ACIERTO} por acierto, y con racha de 5, 10, 15 y 20 ganás un sobre, un Sobre de Promos, Elegí 1 de 3 Promos o Elegí 1 de 3 Héroes
      (${HOL_PREMIADAS_DIA} partidas con premio por día).</p>
      <div class="acciones"><button class="btn principal" id="hol-empezar">Jugar</button></div>`;
    $("#hol-empezar").onclick = nuevaPartidaHol;
    return;
  }
  cont.innerHTML = `<p class="hol-pregunta">¿<b>${esc(apellido(hol.b.n))}</b> tiene más o menos <b>${nombreStatHol(hol.stat).toLowerCase()}</b> que <b>${esc(apellido(hol.a.n))}</b>?</p>
    <div class="hol-mesa">${cartaHolHTML(hol.a, hol.stat, true)}<span class="hol-vs">VS</span>${cartaHolHTML(hol.b, hol.stat, false, "hol-oculta")}</div>
    <div class="hol-botones"><button class="btn principal hol-mas" id="hol-mas">⬆ Más</button><button class="btn principal hol-menos" id="hol-menos">⬇ Menos</button></div>
    <p class="hol-racha">Racha: <b>${hol.racha}</b></p>`;
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  $("#hol-mas").onclick = () => responderHol(true);
  $("#hol-menos").onclick = () => responderHol(false);
}

async function responderHol(mas) {
  if (!hol || hol.bloqueado) return;
  hol.bloqueado = true;
  const va = valorHol(hol.a, hol.stat), vb = valorHol(hol.b, hol.stat);
  const bien = vb === va || (mas ? vb > va : vb < va);
  const lado = document.querySelector(".hol-oculta");
  lado.classList.remove("hol-oculta");
  lado.classList.add(bien ? "hol-bien" : "hol-mal");
  lado.querySelector(".hol-valor b").textContent = vb;
  await new Promise((r) => setTimeout(r, 1100));
  if (bien) {
    hol.racha++;
    const a = hol.b;
    const stat = statHol(a);
    hol = { a, b: cartaHol(stat, a), stat, racha: hol.racha, bloqueado: false };
    dibujarHol();
  } else terminarHol();
}

async function terminarHol() {
  const racha = hol.racha;
  holHist.jugadas++;
  const record = racha > holHist.mejor;
  if (record) holHist.mejor = racha;
  let premio = "Esta partida no da premio (ya jugaste las 5 de hoy).";
  let hito = null;
  if (premiadasHoy() < HOL_PREMIADAS_DIA) {
    holHist.dia = hoyISO();
    holHist.premiadas = premiadasHoy() + 1;
    const monedas = racha * HOL_MONEDAS_POR_ACIERTO;
    if (monedas) sumarMonedas(monedas);
    hito = HOL_HITOS.find(([n]) => racha >= n) || null;
    premio = monedas ? `Ganaste 🪙 ${fmtMonedas(monedas)}${hito ? ` + ${hito[2]}` : ""}.` : "Sin aciertos, sin premio.";
  }
  guardarHol();
  if (typeof registrarEvento === "function") registrarEvento("hol", { racha });
  hol = null;
  dibujarHol();
  await avisar(`${premio}${record ? " ¡Nuevo récord!" : ""}`, { titulo: `Racha de ${racha} ${racha === 1 ? "acierto" : "aciertos"}` });
  if (hito) {
    if (hito[1] === "sobre") { regalarSobres(1); if (typeof dibujarHoy === "function") dibujarHoy(); }
    else entregarPremio(hito[1], `Higher or Lower: racha de ${racha}`, dibujarHol);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-hol")) $("#btn-hol").onclick = abrirHol;
});
