// ===================== LOGROS E INSIGNIAS =====================
// Metas permanentes: al cumplirlas se desbloquea la insignia (para siempre) y se cobran monedas al instante.
// Se revisan solas cada vez que cambia la colección o pasa algo en el juego.

const CLAVE_LOGROS = "draftCanalla.logros.v1";
let logros = (() => {
  try { const d = JSON.parse(localStorage.getItem(CLAVE_LOGROS)); return { hechos: { ...(d && d.hechos) }, max: { ...(d && d.max) } }; }
  catch (e) { return { hechos: {}, max: {} }; }
})();
const guardarLogros = () => { try { localStorage.setItem(CLAVE_LOGROS, JSON.stringify(logros)); } catch (e) {} };

const cont = (k) => (typeof objetivos !== "undefined" && objetivos.cont[k]) || 0;
const tengo = (c) => (coleccion.cartas[c.id] || 0) > 0;
const cuantasTengo = (lista) => lista.filter(tengo).length;
const comunes = () => CARTAS.filter((c) => !esEspecial(c));
const personasIcono = () => new Set(CARTAS_ICONO.filter(tengo).map((c) => c.n)).size;
const promosDe = (pr, anio) => CARTAS_PROMO.filter((c) => c.promo === pr && (!anio || c.anio === anio));
const historiaHechos = () => (typeof capitulosCompletos === "function" ? capitulosCompletos() : 0);
const totsCompleto = () => Object.keys(TOTS).some((a) => promosDe("tots", Number(a)).every(tengo));
const tituloCompleto = () => [2018, 2023, 2025, 2026].some((a) => promosDe("campeon", a).every(tengo));
const fatalHist = () => (typeof leerFatal === "function" ? leerFatal() : {});

// nivel: bronce, plata, oro · valor/meta para mostrar el progreso
const LOGROS = [
  // --- Colección ---
  { id: "sobre1", cat: "Colección", ico: "📦", nombre: "Primer sobre", desc: "Abrí tu primer sobre", nivel: "bronce", premio: 100, valor: () => cont("sobres"), meta: 1 },
  { id: "sobre50", cat: "Colección", ico: "📦", nombre: "Fanático de los sobres", desc: "Abrí 50 sobres", nivel: "plata", premio: 600, valor: () => cont("sobres"), meta: 50 },
  { id: "sobre250", cat: "Colección", ico: "📦", nombre: "Adicto a los sobres", desc: "Abrí 250 sobres", nivel: "oro", premio: 2500, valor: () => cont("sobres"), meta: 250 },
  { id: "album50", cat: "Colección", ico: "📒", nombre: "Medio álbum", desc: "Conseguí la mitad de las cartas comunes", nivel: "plata", premio: 1500, valor: () => cuantasTengo(comunes()), meta: () => Math.ceil(comunes().length / 2) },
  { id: "album100", cat: "Colección", ico: "📗", nombre: "Álbum completo", desc: "Conseguí todas las cartas comunes", nivel: "oro", premio: 10000, valor: () => cuantasTengo(comunes()), meta: () => comunes().length },
  { id: "icono1", cat: "Colección", ico: "◆", nombre: "Primer ícono", desc: "Conseguí un ícono", nivel: "bronce", premio: 500, valor: () => cuantasTengo(CARTAS_ICONO), meta: 1 },
  { id: "prime", cat: "Colección", ico: "👑", nombre: "Prime", desc: "Conseguí un Ícono Prime", nivel: "plata", premio: 1500, valor: () => cuantasTengo(CARTAS_ICONO.filter((c) => c.version === "Prime")), meta: 1 },
  { id: "panteon", cat: "Colección", ico: "🏛", nombre: "Panteón canalla", desc: "Tené 10 íconos distintos", nivel: "oro", premio: 4000, valor: personasIcono, meta: 10 },
  { id: "heroes10", cat: "Colección", ico: "★", nombre: "Héroes de Arroyito", desc: "Conseguí 10 héroes", nivel: "plata", premio: 1500, valor: () => cuantasTengo(CARTAS_HEROE), meta: 10 },
  { id: "promos25", cat: "Colección", ico: "🎴", nombre: "Coleccionista de promos", desc: "Conseguí 25 cartas de promo", nivel: "plata", premio: 1500, valor: () => cuantasTengo(CARTAS_PROMO), meta: 25 },
  { id: "titulo", cat: "Colección", ico: "🏆", nombre: "Plantel campeón", desc: "Completá todas las cartas Campeón de un título", nivel: "oro", premio: 4000, valor: () => (tituloCompleto() ? 1 : 0), meta: 1 },
  { id: "tots", cat: "Colección", ico: "★", nombre: "Equipo ideal", desc: "Completá los 11 TOTS de una temporada", nivel: "oro", premio: 3000, valor: () => (totsCompleto() ? 1 : 0), meta: 1 },
  { id: "momentos", cat: "Colección", ico: "✦", nombre: "Memoria canalla", desc: "Conseguí todos los Momentos", nivel: "oro", premio: 6000, valor: () => cuantasTengo(promosDe("momento")), meta: () => promosDe("momento").length },
  { id: "picks5", cat: "Colección", ico: "🃏", nombre: "Indeciso", desc: "Resolvé 5 'Elegí 1 de 3'", nivel: "plata", premio: 1000, valor: () => cont("picks"), meta: 5 },
  { id: "rico", cat: "Colección", ico: "🪙", nombre: "Bolsillo lleno", desc: "Juntá 50.000 monedas al mismo tiempo", nivel: "oro", premio: 2500, valor: () => coleccion.monedas || 0, meta: 50000 },
  // --- Draft ---
  { id: "draft1", cat: "Draft", ico: "📋", nombre: "Debut", desc: "Completá tu primer draft", nivel: "bronce", premio: 100, valor: () => cont("drafts"), meta: 1 },
  { id: "draft25", cat: "Draft", ico: "📋", nombre: "Drafteador serial", desc: "Completá 25 drafts", nivel: "plata", premio: 1200, valor: () => cont("drafts"), meta: 25 },
  { id: "quimica33", cat: "Draft", ico: "◆", nombre: "Química perfecta", desc: "Terminá un draft con química 33/33", nivel: "oro", premio: 3000, valor: () => logros.max.quimica || 0, meta: 33 },
  { id: "media85", cat: "Draft", ico: "📈", nombre: "Equipazo", desc: "Terminá un draft con 85 de valoración o más", nivel: "plata", premio: 1500, valor: () => logros.max.media || 0, meta: 85 },
  { id: "po1", cat: "Draft", ico: "🏟", nombre: "Campeón de playoffs", desc: "Ganá los playoffs del draft", nivel: "bronce", premio: 500, valor: () => cont("titulos"), meta: 1 },
  { id: "po10", cat: "Draft", ico: "🏟", nombre: "Dinastía", desc: "Ganá los playoffs del draft 10 veces", nivel: "oro", premio: 4000, valor: () => cont("titulos"), meta: 10 },
  { id: "humilde", cat: "Draft", ico: "💪", nombre: "Con lo justo", desc: "Ganá los playoffs con un draft de 74 o menos", nivel: "plata", premio: 1500, valor: () => cont("titulosHumildes"), meta: 1 },
  { id: "diario7", cat: "Draft", ico: "📅", nombre: "Constante", desc: "Cumplí 7 drafts del día", nivel: "plata", premio: 1500, valor: () => cont("diarios"), meta: 7 },
  // --- Tu club ---
  { id: "clasico1", cat: "Tu club", ico: "⚔", nombre: "Ciudad auriazul", desc: "Ganá un clásico", nivel: "bronce", premio: 300, valor: () => cont("clasicosGanados"), meta: 1 },
  { id: "clasico10", cat: "Tu club", ico: "⚔", nombre: "Dueños de Rosario", desc: "Ganá 10 clásicos", nivel: "oro", premio: 3000, valor: () => cont("clasicosGanados"), meta: 10 },
  { id: "lib1", cat: "Tu club", ico: "🏆", nombre: "Rey de América", desc: "Ganá una Copa Libertadores", nivel: "oro", premio: 3000, valor: () => cont("libertadores"), meta: 1 },
  { id: "temp1", cat: "Tu club", ico: "📊", nombre: "Campeón de liga", desc: "Ganá una Temporada", nivel: "plata", premio: 2000, valor: () => cont("temporadas"), meta: 1 },
  { id: "sbc10", cat: "Tu club", ico: "🧩", nombre: "Arquitecto", desc: "Completá 10 desafíos (SBC)", nivel: "plata", premio: 1500, valor: () => cont("sbc"), meta: 10 },
  { id: "evo1", cat: "Tu club", ico: "⬆", nombre: "Entrenador", desc: "Completá una evolución", nivel: "bronce", premio: 500, valor: () => cont("evoluciones"), meta: 1 },
  { id: "evo6", cat: "Tu club", ico: "⬆", nombre: "Formador de cracks", desc: "Completá las 6 evoluciones", nivel: "oro", premio: 5000, valor: () => cont("evoluciones"), meta: 6 },
  // --- Fatal ---
  { id: "fatal1", cat: "Fatal", ico: "⚡", nombre: "Primer duelo", desc: "Ganá un partido en el modo Fatal", nivel: "bronce", premio: 200, valor: () => cont("fatalGanados"), meta: 1 },
  { id: "fatal4", cat: "Fatal", ico: "⚡", nombre: "Fatal", desc: "Ganá una serie Fatal completa (4 de 4)", nivel: "plata", premio: 2000, valor: () => cont("fatalTitulos"), meta: 1 },
  { id: "fatal3t", cat: "Fatal", ico: "⚡", nombre: "Imparable", desc: "Ganá 3 series Fatal completas", nivel: "oro", premio: 4000, valor: () => cont("fatalTitulos"), meta: 3 },
  // --- Historia ---
  { id: "hist1", cat: "Modo Historia", ico: "📖", nombre: "Primer capítulo", desc: "Completá un capítulo del Modo Historia", nivel: "bronce", premio: 500, valor: historiaHechos, meta: 1 },
  { id: "hist5", cat: "Modo Historia", ico: "📖", nombre: "Memoria viva", desc: "Completá 5 capítulos", nivel: "plata", premio: 2500, valor: historiaHechos, meta: 5 },
  { id: "histTodo", cat: "Modo Historia", ico: "📚", nombre: "Toda la historia", desc: "Completá todos los capítulos", nivel: "oro", premio: 10000, valor: historiaHechos, meta: () => (typeof CAPITULOS !== "undefined" ? CAPITULOS.length : 9) },
];

const metaDe = (l) => (typeof l.meta === "function" ? l.meta() : l.meta);
const logrosHechos = () => LOGROS.filter((l) => logros.hechos[l.id]).length;

// Revisa todo y desbloquea lo nuevo (con aviso y monedas)
let revisando = false;
function revisarLogros() {
  if (revisando || typeof coleccion === "undefined") return;
  revisando = true;
  const nuevos = [];
  LOGROS.forEach((l) => {
    if (logros.hechos[l.id]) return;
    let ok = false;
    try { ok = l.valor() >= metaDe(l); } catch (e) {}
    if (ok) { logros.hechos[l.id] = hoyISO(); nuevos.push(l); }
  });
  if (nuevos.length) {
    guardarLogros();
    const total = nuevos.reduce((s, l) => s + l.premio, 0);
    nuevos.forEach((l, i) => setTimeout(() => notificar(`🏅 Logro desbloqueado: ${l.nombre} · +🪙 ${fmtMonedas(l.premio)}`, 3200), i * 900));
    sumarMonedas(total);
    dibujarBotonLogros();
  }
  revisando = false;
}
let timerLogros = null;
const programarRevisionLogros = () => { clearTimeout(timerLogros); timerLogros = setTimeout(revisarLogros, 400); };

// Récords de draft (química y media)
function registrarRecordDraft(d) {
  logros.max.quimica = Math.max(logros.max.quimica || 0, d.quimica || 0);
  logros.max.media = Math.max(logros.max.media || 0, d.media || 0);
  guardarLogros();
}

function dibujarBotonLogros() {
  const s = $("#inicio-logros");
  if (s) s.textContent = `${logrosHechos()} de ${LOGROS.length} insignias`;
}

function abrirLogros() {
  mostrarPantalla("pantalla-logros");
  revisarLogros();
  const cats = [...new Set(LOGROS.map((l) => l.cat))];
  $("#logros-contenido").innerHTML = `<p class="logros-resumen">🏅 <b>${logrosHechos()}</b> de ${LOGROS.length} insignias desbloqueadas</p>` +
    cats.map((cat) => `<h3 class="logros-cat">${esc(cat)}</h3><div class="logros-grilla">${LOGROS.filter((l) => l.cat === cat).map((l) => {
      const hecho = logros.hechos[l.id];
      const meta = metaDe(l);
      let v = 0; try { v = Math.min(meta, l.valor()); } catch (e) {}
      return `<div class="insignia ${l.nivel}${hecho ? " hecha" : ""}">
        <span class="insignia-ico">${l.ico}</span>
        <div><b>${esc(l.nombre)}</b><small>${esc(l.desc)}</small>
        ${hecho ? `<em>✓ ${hecho.split("-").reverse().join("/")} · +🪙 ${fmtMonedas(l.premio)}</em>`
          : `<div class="objetivo-pista"><div style="width:${meta ? (v / meta) * 100 : 0}%"></div></div><em>${meta > 1 ? `${fmtMonedas(v)}/${fmtMonedas(meta)} · ` : ""}premio 🪙 ${fmtMonedas(l.premio)}</em>`}</div></div>`;
    }).join("")}</div>`).join("");
}

// Se revisa cada vez que se guarda la colección o pasa un evento del juego
if (typeof guardarColeccion === "function") {
  const guardarOriginal = guardarColeccion;
  guardarColeccion = function () { guardarOriginal(); programarRevisionLogros(); };
}
if (typeof registrarEvento === "function") {
  const registrarOriginal = registrarEvento;
  registrarEvento = function (tipo, d = {}) {
    if (tipo === "pick" && typeof objetivos !== "undefined") { objetivos.cont.picks = (objetivos.cont.picks || 0) + 1; }
    if (tipo === "draft") registrarRecordDraft(d);
    registrarOriginal(tipo, d);
    programarRevisionLogros();
  };
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-logros")) $("#btn-logros").onclick = abrirLogros;
  dibujarBotonLogros();
  setTimeout(revisarLogros, 1500);
});
