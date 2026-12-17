// ===================== HIGHER OR LOWER =====================
// Te muestran una carta con una estadística y otra carta escondida: ¿tiene más o menos?
// Se juega con las estadísticas de la carta (RIT, TIR, PAS, REG, DEF, FIS) o con la media.
// Los arqueros solo entran cuando se pregunta la media.

const CLAVE_HOL = "draftCanalla.hol.v1";
const HOL_STATS = ["MEDIA", "RIT", "TIR", "PAS", "REG", "DEF", "FIS"];
// Desde dic-2026 TODAS las partidas dan premio (sin límite por día) y cuanto más larga la racha, mejor:
// monedas que crecen con la racha + el sobre del escalón más alto que alcanzaste.
const HOL_PREMIADAS_DIA = Infinity;
const monedasHol = (r) => 10 + r * (15 + 5 * r); // 0→10 · 1→30 · 5→210 · 10→660 · 15→1.360 · 20→2.310
const HOL_HITOS = [
  [30, "pick-icono", "Elegí 1 de 3 Íconos"], [25, "mega", "Mega Sobre Canalla"], [21, "pick-heroe", "Elegí 1 de 3 Héroes"],
  [18, "jumbo", "Sobre Jumbo"], [15, "pick-promo", "Elegí 1 de 3 Promos"], [12, "promo", "Sobre de Promos"],
  [9, "oro", "Sobre Oro"], [6, "plata", "Sobre Plata+"], [3, "sobre", "1 sobre guardado"],
];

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
  $("#hol-historial").textContent = `Mejor racha: ${holHist.mejor} · Partidas jugadas: ${holHist.jugadas}`;
  if (!hol) {
    cont.innerHTML = `<p class="sbc-intro">Te mostramos una carta con una estadística (media, ritmo, tiro, pase, regate, defensa o físico) y otra escondida.
      ¿La segunda tiene <b>más</b> o <b>menos</b>? Si empatan, vale cualquiera. Los arqueros solo aparecen cuando se pregunta la media.<br>
      <b>Siempre hay premio</b>, y cuanto más larga la racha, mejor: monedas que crecen con cada acierto y, según hasta dónde llegues, un premio extra:</p>
      <ul class="hol-escalera">${[...HOL_HITOS].reverse().map(([n, , txt]) => `<li><b>${n}+</b> ${esc(txt)}</li>`).join("")}</ul>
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
  const monedas = monedasHol(racha);
  sumarMonedas(monedas);
  const hito = HOL_HITOS.find(([n]) => racha >= n) || null;
  const prox = [...HOL_HITOS].reverse().find(([n]) => racha < n);
  const premio = `Ganaste 🪙 ${fmtMonedas(monedas)}${hito ? ` + ${hito[2]}` : ""}.${prox ? ` Con ${prox[0]} aciertos te llevás ${prox[2]}.` : ""}`;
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
