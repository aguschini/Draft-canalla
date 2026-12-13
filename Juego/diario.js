// ===================== DRAFT DEL DÍA =====================
// Un desafío diario que se juega dentro del draft normal: 3 requisitos que salen de una semilla
// con la fecha (son los mismos para todos ese día). Según lo difícil que sean, el premio es mayor.
// El premio se cobra una vez por día, con el primer draft completo que cumpla todo.

const CLAVE_DIARIO = "draftCanalla.diario.v1";

function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const fechaCorta = (iso) => iso.split("-").reverse().slice(0, 2).join("/");

// Generador de números al azar con semilla (mulberry32)
function generadorSemilla(texto) {
  let a = hashTexto(texto);
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function leerDiario() {
  try { return JSON.parse(localStorage.getItem(CLAVE_DIARIO)) || {}; } catch (e) { return {}; }
}
function guardarDiario(d) {
  try { localStorage.setItem(CLAVE_DIARIO, JSON.stringify(d)); } catch (e) {}
}

// ---------- requisitos ----------
// Solo cuentan los 11 titulares.
const plantelDiario = () => estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => p.jugador);
const mediaTitulares = () => { const t = titularesDiario(); return t.length ? Math.round(t.reduce((s, p) => s + valPuesto(p), 0) / t.length) : 0; };
const titularesDiario = () => estado.puestos.filter((p) => p.grupo === "titular" && p.jugador);
const esComun = (c) => !c.icono && !c.heroe;

// Años con muchos jugadores (para que el requisito de "temporada" sea posible)
const ANIOS_DIARIO = (() => {
  const cuenta = {};
  JUGADORES.forEach((j) => j.a.forEach((a) => (cuenta[a] = (cuenta[a] || 0) + 1)));
  return Object.keys(cuenta).map(Number).filter((a) => cuenta[a] >= 25).sort();
})();

// Cada plantilla: nivel 1 (fácil) a 3 (difícil). texto y valor() para ver el avance.
const PLANTILLAS_DIARIO = [
  { id: "media", hacer: (n, r) => { const m = [75, 77, 79][n - 1];
    return { txt: `Media de los titulares de ${m} o más`, meta: m, valor: mediaTitulares, final: true }; } },
  { id: "quimica", hacer: (n) => { const m = [22, 26, 29][n - 1];
    return { txt: `Química de ${m} o más (de 33)`, meta: m, valor: () => quimicaDraft().total, final: true }; } },
  { id: "iconos", hacer: (n) => ({ txt: `Al menos ${n} ${n === 1 ? "ícono titular" : "íconos titulares"}`, meta: n, valor: () => plantelDiario().filter((c) => c.icono).length }) },
  { id: "heroes", hacer: (n) => ({ txt: `Al menos ${n} ${n === 1 ? "héroe titular" : "héroes titulares"}`, meta: n, valor: () => plantelDiario().filter((c) => c.heroe).length }) },
  { id: "decada", hacer: (n, r) => { const d = [2000, 2010, 2020][Math.floor(r() * 3)], m = [4, 5, 7][n - 1];
    return { txt: `Al menos ${m} titulares de los años ${d}`, meta: m, valor: () => plantelDiario().filter((c) => esComun(c) && c.anio >= d && c.anio < d + 10).length }; } },
  { id: "anio", hacer: (n, r) => { const a = ANIOS_DIARIO[Math.floor(r() * ANIOS_DIARIO.length)], m = n + 1;
    return { txt: `Al menos ${m} titulares de la temporada ${a}`, meta: m, valor: () => plantelDiario().filter((c) => esComun(c) && c.anio === a).length }; } },
  { id: "oro", hacer: (n) => { const m = [6, 8, 10][n - 1];
    return { txt: `Al menos ${m} titulares con carta oro (75+)`, meta: m, valor: () => plantelDiario().filter((c) => c.val >= 75).length }; } },
  { id: "posicion", hacer: (n) => {
    if (n === 1) return { txt: "Los 11 titulares en su posición natural", meta: 11, valor: () => titularesDiario().filter((p) => aptitud(p.jugador, p.rol) === 0).length, final: true };
    if (n === 2) return { txt: "Ningún bronce entre los titulares", meta: 11, valor: () => titularesDiario().filter((p) => p.jugador.val >= 65).length, final: true };
    return { txt: "Ningún titular con menos de 70", meta: 11, valor: () => titularesDiario().filter((p) => p.jugador.val >= 70).length, final: true };
  } },
];

const DIFICULTADES = [
  { nombre: "Fácil", hasta: 4, premio: { monedas: 500 } },
  { nombre: "Media", hasta: 6, premio: { monedas: 1000, tipo: "plata" } },
  { nombre: "Difícil", hasta: 7, premio: { monedas: 2000, tipo: "oro" } },
  { nombre: "Leyenda", hasta: 99, premio: { monedas: 4000, tipo: "heroe" } },
];

// El desafío de una fecha: siempre el mismo para todos
function desafioDelDia(fecha = hoyISO()) {
  const r = generadorSemilla(`desafio|${fecha}`);
  const elegidas = [...PLANTILLAS_DIARIO].sort(() => r() - 0.5).slice(0, 3);
  const reqs = elegidas.map((pl) => { const n = 1 + Math.floor(r() * 3); return { ...pl.hacer(n, r), nivel: n, id: pl.id }; });
  const puntos = reqs.reduce((s, q) => s + q.nivel, 0);
  const dif = DIFICULTADES.find((d) => puntos <= d.hasta);
  return { fecha, reqs, dificultad: dif.nombre, premio: dif.premio, nivel: DIFICULTADES.indexOf(dif) };
}

const textoPremioDiario = (p) => `🪙 ${fmtMonedas(p.monedas)}${p.tipo ? ` + ${NOMBRE_PREMIO[p.tipo]}` : ""}`;
const yaCobradoHoy = () => leerDiario().fecha === hoyISO();
const cumplidos = (d) => d.reqs.filter((q) => q.valor() >= q.meta).length;

// ---------- botón y ventana dentro del draft ----------
function dibujarBotonDiario() {
  const b = $("#btn-draft-diario");
  if (!b || !estado || !estado.puestos.length) return;
  // Con el plantel ya completo, si un cambio de lugar hace que se cumpla todo, se cobra en ese momento
  if (estado.contado && !yaCobradoHoy() && estado.puestos.every((p) => p.jugador) && revisarDiario()) {
    estado.resumenVisto = true;
    mostrarResumen(300);
  }
  const d = desafioDelDia();
  b.innerHTML = yaCobradoHoy() ? "📅 Draft del día ✓" : `📅 Draft del día <b>${cumplidos(d)}/3</b>`;
  b.classList.toggle("cumplido", yaCobradoHoy() || cumplidos(d) === 3);
}

function abrirDiario() {
  const d = desafioDelDia();
  const completo = estado.puestos.every((p) => p.jugador);
  const fila = (q) => {
    const v = q.valor(), ok = v >= q.meta;
    // los requisitos de "final" (media, química...) cuentan recién con el plantel completo
    const estadoTxt = ok ? "✓" : q.final && !completo ? `${v}/${q.meta} · al final` : `${v}/${q.meta}`;
    return `<li class="${ok ? "ok" : ""}"><span class="req-check">${ok ? "✓" : "○"}</span><span>${esc(q.txt)}</span><b>${estadoTxt}</b></li>`;
  };
  $("#diario-contenido").innerHTML = `
    <p class="diario-fecha">${fechaCorta(d.fecha)} · Dificultad <b class="dif-${d.nivel}">${d.dificultad}</b></p>
    <ul class="diario-reqs">${d.reqs.map(fila).join("")}</ul>
    <p class="diario-premio">Recompensa: <b>${textoPremioDiario(d.premio)}</b></p>
    <p class="diario-nota">${yaCobradoHoy() ? "✅ Ya cobraste el de hoy. Mañana hay uno nuevo." : "Solo cuentan los 11 titulares. Cumplilo con este draft (o con cualquier otro de hoy) y el premio se cobra solo al completar el plantel."}</p>`;
  $("#modal-diario").classList.add("abierto");
}

// Al completar un draft: si cumple todo y no se cobró hoy, se paga
function revisarDiario() {
  if (yaCobradoHoy()) return null;
  const d = desafioDelDia();
  if (cumplidos(d) < 3) return null;
  guardarDiario({ fecha: d.fecha, media: valoracionEquipo(), dificultad: d.dificultad });
  sumarMonedas(d.premio.monedas);
  // las cartas del sobre van directo a la colección; el botón del resumen solo las muestra
  if (d.premio.tipo) estado.diarioCartas = sumarALaColeccion(generarPremio(d.premio.tipo));
  registrarEvento("diario");
  estado.diarioCumplido = d;
  return d;
}

// Bloque en el resumen del draft
function bloqueResumenDiario() {
  const d = desafioDelDia();
  if (estado.diarioCumplido) return `<div class="resumen-diario cumplido">📅 <b>¡Draft del día cumplido!</b> (${d.dificultad}) +${textoPremioDiario(d.premio)}
    ${d.premio.tipo && !estado.diarioSobreAbierto ? `<button class="btn chico principal" id="btn-cobrar-diario">Abrir ${esc(NOMBRE_PREMIO[d.premio.tipo])}</button>` : ""}</div>`;
  if (yaCobradoHoy()) return `<div class="resumen-diario">📅 Draft del día: ya lo cobraste hoy ✓</div>`;
  return `<div class="resumen-diario">📅 Draft del día: cumpliste ${cumplidos(d)} de 3 requisitos. <button class="btn chico" id="btn-ver-diario-res">Ver requisitos</button></div>`;
}

function conectarResumenDiario() {
  if ($("#btn-ver-diario-res")) $("#btn-ver-diario-res").onclick = abrirDiario;
  const b = $("#btn-cobrar-diario");
  if (b) b.onclick = () => {
    if (!estado.diarioCartas || estado.diarioSobreAbierto) return;
    estado.diarioSobreAbierto = true;
    b.remove();
    $("#resumen").classList.remove("abierto");
    alCerrarApertura = () => mostrarPantalla("pantalla-draft");
    mostrarApertura(estado.diarioCartas, "Draft del día");
  };
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-draft-diario").onclick = abrirDiario;
  $("#diario-cerrar").onclick = () => $("#modal-diario").classList.remove("abierto");
  $("#modal-diario").onclick = (e) => e.target.id === "modal-diario" && $("#modal-diario").classList.remove("abierto");
});
