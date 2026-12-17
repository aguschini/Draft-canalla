// ===================== OBJETIVOS Y LOGROS =====================
// Metas con premio. El juego avisa los eventos con registrarEvento(tipo, datos).

const CLAVE_OBJ = "draftCanalla.objetivos.v1";
let objetivos = cargarObjetivos();

function cargarObjetivos() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CLAVE_OBJ)); } catch (e) {}
  return { cont: { ...(d && d.cont) }, reclamados: { ...(d && d.reclamados) } };
}
function guardarObjetivos() {
  try { localStorage.setItem(CLAVE_OBJ, JSON.stringify(objetivos)); } catch (e) {}
}

const sumar = (k, n = 1) => (objetivos.cont[k] = (objetivos.cont[k] || 0) + n);

function registrarEvento(tipo, d = {}) {
  if (tipo === "sobre") sumar("sobres");
  if (tipo === "draft") {
    sumar("drafts");
    if (d.media >= 80) sumar("drafts80");
    if (d.media >= 83) sumar("drafts83");
    if (d.quimica >= 30) sumar("draftsQuimica");
  }
  if (tipo === "playoffs" && d.campeon) { sumar("titulos"); if (d.media && d.media <= 74) sumar("titulosHumildes"); }
  if (tipo === "clasico" && d.res === "G") sumar("clasicosGanados");
  if (tipo === "sbc") sumar("sbc");
  if (tipo === "libertadores" && d.campeon) sumar("libertadores");
  if (tipo === "temporada" && d.posicion === 1) sumar("temporadas");
  if (tipo === "diario") sumar("diarios");
  if (tipo === "evolucion") sumar("evoluciones");
  if (tipo === "fatal-partido" && d.gano) sumar("fatalGanados");
  if (tipo === "fatal-serie" && d.campeon) sumar("fatalTitulos");
  if (typeof progresoEvolucion === "function" && tipo !== "evolucion") progresoEvolucion(tipo, d);
  guardarObjetivos();
  dibujarAvisoObjetivos();
}

const tengoCarta = (c) => (coleccion.cartas[c.id] || 0) > 0;
const cartasDe = (f) => CARTAS.filter((c) => f(c) && tengoCarta(c)).length;
const personasConseguidas = (lista) => new Set(lista.filter(tengoCarta).map((c) => c.n)).size;
const ICONOS_7173 = ["Aldo Poy", "Carlos Aimar", "Eduardo Solari", "Ramón Bóveda", "Daniel Killer", "Mario Killer", "Aurelio Pascuttini", "Carlos Biasutto"];

// meta: número a alcanzar · valor(): progreso actual · premio: {monedas} | {sobres} | {tipo} (sobre especial)
const OBJETIVOS = [
  { id: "sobres10", txt: "Abrí 10 sobres", meta: 10, valor: () => objetivos.cont.sobres || 0, premio: { monedas: 500 } },
  { id: "sobres100", txt: "Abrí 100 sobres", meta: 100, valor: () => objetivos.cont.sobres || 0, premio: { tipo: "oro" } },
  { id: "drafts5", txt: "Completá 5 drafts", meta: 5, valor: () => objetivos.cont.drafts || 0, premio: { sobres: 2 } },
  { id: "drafts25", txt: "Completá 25 drafts", meta: 25, valor: () => objetivos.cont.drafts || 0, premio: { monedas: 3000 } },
  { id: "campeon1", txt: "Salí campeón de los playoffs del draft", meta: 1, valor: () => objetivos.cont.titulos || 0, premio: { monedas: 1000 } },
  { id: "campeon5", txt: "Salí campeón de los playoffs 5 veces", meta: 5, valor: () => objetivos.cont.titulos || 0, premio: { tipo: "heroe" } },
  { id: "humilde", txt: "Salí campeón de los playoffs con media 74 o menos", meta: 1, valor: () => objetivos.cont.titulosHumildes || 0, premio: { tipo: "heroe" } },
  { id: "clasicos3", txt: "Ganá 3 clásicos", meta: 3, valor: () => objetivos.cont.clasicosGanados || 0, premio: { monedas: 1500 } },
  { id: "clasicos10", txt: "Ganá 10 clásicos", meta: 10, valor: () => objetivos.cont.clasicosGanados || 0, premio: { tipo: "icono-baby" } },
  { id: "sbc3", txt: "Completá 3 desafíos (SBC)", meta: 3, valor: () => objetivos.cont.sbc || 0, premio: { tipo: "oro" } },
  { id: "heroes5", txt: "Conseguí 5 Héroes distintos", meta: 5, valor: () => personasConseguidas(CARTAS_HEROE), premio: { monedas: 1000 } },
  { id: "iconos3", txt: "Conseguí 3 Íconos distintos", meta: 3, valor: () => personasConseguidas(CARTAS_ICONO), premio: { tipo: "heroe" } },
  { id: "iconos71", txt: "Juntá a los íconos del 71 y el 73 (Poy, Aimar, Solari, Bóveda, los Killer, Pascuttini y Biasutto)", meta: ICONOS_7173.length,
    valor: () => personasConseguidas(CARTAS_ICONO.filter((c) => ICONOS_7173.includes(c.n))), premio: { tipo: "icono-medio" } },
  { id: "album25", txt: "Completá el 25% del álbum (cartas comunes)", meta: 276,
    valor: () => CARTAS.filter((c) => !esEspecial(c) && tengoCarta(c)).length, premio: { monedas: 2000 } },
  { id: "libertadores", txt: "Ganá la Copa Libertadores", meta: 1, valor: () => objetivos.cont.libertadores || 0, premio: { tipo: "heroe", monedas: 3000 } },
  { id: "temporada", txt: "Salí campeón de una temporada", meta: 1, valor: () => objetivos.cont.temporadas || 0, premio: { tipo: "heroe", monedas: 2000 } },
  { id: "diarios7", txt: "Cumplí 7 drafts del día", meta: 7, valor: () => objetivos.cont.diarios || 0, premio: { monedas: 1500 } },
  // --- promos ---
  { id: "clasicos5", txt: "Ganá 5 clásicos", meta: 5, valor: () => objetivos.cont.clasicosGanados || 0, premio: { tipo: "promo:clasico" } },
  { id: "promos10", txt: "Conseguí 10 cartas de promo distintas", meta: 10, valor: () => CARTAS_PROMO.filter(tengoCarta).length, premio: { tipo: "promo:momento" } },
  { id: "campeones5", txt: "Conseguí 5 cartas de Campeones", meta: 5, valor: () => CARTAS_PROMO.filter((c) => c.promo === "campeon" && tengoCarta(c)).length, premio: { tipo: "promo", monedas: 1000 } },
  { id: "fatal5", txt: "Ganá 5 partidos en el modo Fatal", meta: 5, valor: () => objetivos.cont.fatalGanados || 0, premio: { monedas: 1500 } },
  { id: "fatal1", txt: "Ganá una serie Fatal completa (4 de 4)", meta: 1, valor: () => objetivos.cont.fatalTitulos || 0, premio: { tipo: "promo:clasico" } },
  { id: "evo1", txt: "Completá una evolución", meta: 1, valor: () => objetivos.cont.evoluciones || 0, premio: { tipo: "tots" } },
  // --- valoraciones altas ---
  { id: "val90", txt: "Conseguí una carta de 90 o más", meta: 1, valor: () => cartasDe((c) => c.val >= 90), premio: { tipo: "promo", monedas: 500 } },
  { id: "val90x10", txt: "Conseguí 10 cartas de 90 o más", meta: 10, valor: () => cartasDe((c) => c.val >= 90), premio: { tipo: "pick-promo" } },
  { id: "val95", txt: "Conseguí una carta de 95 o más", meta: 1, valor: () => cartasDe((c) => c.val >= 95), premio: { tipo: "pick-heroe" } },
  { id: "oro86x10", txt: "Conseguí 10 oros comunes de 86 o más", meta: 10, valor: () => cartasDe((c) => !esEspecial(c) && c.val >= 86), premio: { tipo: "pick-oro86" } },
  { id: "draft80", txt: "Terminá un FUT Draft con media 80 o más", meta: 1, valor: () => objetivos.cont.drafts80 || 0, premio: { tipo: "promo", monedas: 1000 } },
  { id: "draft83", txt: "Terminá un FUT Draft con media 83 o más", meta: 1, valor: () => objetivos.cont.drafts83 || 0, premio: { tipo: "pick-promo", monedas: 2000 } },
  { id: "draftq30", txt: "Terminá 3 FUT Drafts con química 30 o más", meta: 3, valor: () => objetivos.cont.draftsQuimica || 0, premio: { tipo: "promo:dupla" } },
  { id: "club85", txt: "Armá en el Squad Builder un equipo con media 85 o más", meta: 1,
    valor: () => (typeof mediaEquipo === "function" && clubCompleto() && mediaEquipo() >= 85 ? 1 : 0), premio: { tipo: "pick-heroe", monedas: 2000 } },
  // --- tipos de carta ---
  { id: "tiposPromo6", txt: "Conseguí cartas de 6 promos distintas", meta: 6, valor: () => new Set(CARTAS_PROMO.filter(tengoCarta).map((c) => c.promo)).size, premio: { tipo: "pick-promo" } },
  { id: "tiposPromo12", txt: "Conseguí cartas de 12 promos distintas", meta: 12, valor: () => new Set(CARTAS_PROMO.filter(tengoCarta).map((c) => c.promo)).size, premio: { tipo: "icono-baby" } },
  { id: "prime3", txt: "Conseguí 3 Íconos Prime", meta: 3, valor: () => cartasDe((c) => c.icono && c.version === "Prime"), premio: { tipo: "pick-icono" } },
  { id: "heroes10", txt: "Conseguí 10 Héroes distintos", meta: 10, valor: () => personasConseguidas(CARTAS_HEROE), premio: { tipo: "pick-heroe" } },
  { id: "momentos3", txt: "Conseguí 3 cartas Momento", meta: 3, valor: () => cartasDe((c) => c.promo === "momento"), premio: { tipo: "pick-momento" } },
  { id: "tots5", txt: "Conseguí 5 cartas TOTS", meta: 5, valor: () => cartasDe((c) => c.promo === "tots"), premio: { tipo: "tots", monedas: 1000 } },
  { id: "corazon3", txt: "Conseguí 3 cartas Corazón Canalla", meta: 3, valor: () => cartasDe((c) => c.promo === "corazon"), premio: { tipo: "promo:corazon", monedas: 1000 } },
  { id: "dupla1", txt: "Completá una dupla (las dos cartas)", meta: 1,
    valor: () => { const tengo = CARTAS_PROMO.filter((c) => c.promo === "dupla" && tengoCarta(c)); return tengo.some((c) => tengo.some((o) => o !== c && o.par === c.par)) ? 1 : 0; }, premio: { tipo: "promo:dupla", monedas: 1500 } },
  { id: "cantera5", txt: "Conseguí 5 cartas de Cantera", meta: 5, valor: () => cartasDe((c) => c.promo === "cantera"), premio: { tipo: "promo:debut" } },
  { id: "afuera1", txt: "Conseguí una carta de Brillaron afuera", meta: 1, valor: () => cartasDe((c) => c.promo === "afuera"), premio: { monedas: 5000 } },
  { id: "evo3", txt: "Completá 3 evoluciones", meta: 3, valor: () => objetivos.cont.evoluciones || 0, premio: { tipo: "promo:regreso", monedas: 2000 } },
];

const listoParaReclamar = (o) => !objetivos.reclamados[o.id] && o.valor() >= o.meta;

function textoPremio(p) {
  const partes = [];
  if (p.tipo) partes.push(nombrePremio(p.tipo));
  if (p.sobres) partes.push(`${p.sobres} sobres`);
  if (p.monedas) partes.push(`🪙 ${fmtMonedas(p.monedas)}`);
  return partes.join(" + ");
}

function abrirObjetivos() {
  mostrarPantalla("pantalla-objetivos");
  dibujarObjetivos();
}

function dibujarObjetivos() {
  const orden = [...OBJETIVOS].sort((a, b) => (listoParaReclamar(b) - listoParaReclamar(a)) || (!!objetivos.reclamados[a.id] - !!objetivos.reclamados[b.id]));
  $("#objetivos-lista").innerHTML = orden.map((o) => {
    const v = Math.min(o.valor(), o.meta), hecho = objetivos.reclamados[o.id], listo = listoParaReclamar(o);
    return `<div class="objetivo${hecho ? " hecho" : ""}${listo ? " listo" : ""}">
      <div class="objetivo-txt"><b>${esc(o.txt)}</b><small>Premio: ${esc(textoPremio(o.premio))}</small>
        <div class="objetivo-pista"><div style="width:${(v / o.meta) * 100}%"></div></div></div>
      ${hecho ? `<span class="objetivo-estado">✓</span>` : listo ? `<button class="btn chico principal" data-id="${o.id}">Reclamar</button>` : `<span class="objetivo-estado">${v}/${o.meta}</span>`}
    </div>`;
  }).join("");
  document.querySelectorAll("#objetivos-lista button[data-id]").forEach((b) => (b.onclick = () => reclamar(b.dataset.id)));
  dibujarAvisoObjetivos();
}

function reclamar(id) {
  const o = OBJETIVOS.find((x) => x.id === id);
  if (!o || !listoParaReclamar(o)) return;
  objetivos.reclamados[id] = true;
  guardarObjetivos();
  if (o.premio.monedas) sumarMonedas(o.premio.monedas);
  if (o.premio.sobres) regalarSobres(o.premio.sobres);
  if (o.premio.tipo) {
    entregarPremio(o.premio.tipo, o.txt, abrirObjetivos, { bloquear: true });
  } else {
    notificar(`🎁 ¡Listo! Recibiste ${textoPremio(o.premio)}.`);
  }
  dibujarObjetivos();
}

function dibujarAvisoObjetivos() {
  const n = OBJETIVOS.filter(listoParaReclamar).length;
  const b = $("#aviso-objetivos");
  if (b) { b.textContent = n; b.hidden = !n; }
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-objetivos").onclick = abrirObjetivos;
  dibujarAvisoObjetivos();
});
