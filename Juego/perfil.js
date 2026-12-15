// ===================== PERFIL =====================
// Nombre de DT, escudo de época (se desbloquean con objetivos), carta favorita, título y estadísticas.

const CLAVE_PERFIL = "draftCanalla.perfil.v1";
let perfil = cargarPerfil();

function cargarPerfil() {
  const base = { nombre: "", escudo: "fundacion", favorita: null, titulo: null };
  try { return { ...base, ...(JSON.parse(localStorage.getItem(CLAVE_PERFIL)) || {}) }; } catch (e) { return base; }
}
function guardarPerfil() {
  try { localStorage.setItem(CLAVE_PERFIL, JSON.stringify(perfil)); } catch (e) {}
}

const tengoId = (id) => (coleccion.cartas[id] || 0) > 0;
const cartasDistintasDe = (anio) => CARTAS.filter((c) => c.anio === anio && tengoId(c.id)).length;
const capituloOk = (id) => typeof CAPITULOS !== "undefined" && CAPITULOS.some((c) => c.id === id && capCompleto(c));
const iconosDistintos = () => new Set(CARTAS.filter((c) => c.icono && tengoId(c.id)).map((c) => c.base || c.n)).size;

// Escudos conmemorativos de cada época del club (el escudo del club con un marco y una cinta propios).
// Si algún día tenés las imágenes de los escudos históricos, se pueden poner en "img" y reemplazan al dibujo.
const ESCUDOS = [
  { id: "fundacion", cinta: "1889", nombre: "Fundación", txt: "El de siempre. Viene desbloqueado.", ok: () => true },
  { id: "e1971", cinta: "1971", nombre: "La primera estrella", txt: "Completá el capítulo 1971 del Modo Historia.", ok: () => capituloOk("1971") },
  { id: "e1973", cinta: "1973", nombre: "Bicampeón", txt: "Completá el capítulo 1973 del Modo Historia.", ok: () => capituloOk("1973") },
  { id: "e1980", cinta: "1980", nombre: "El Nacional del 80", txt: "Completá el capítulo 1980 del Modo Historia.", ok: () => capituloOk("1980") },
  { id: "e1987", cinta: "86/87", nombre: "De la B a campeón", txt: "Completá el capítulo 86/87 del Modo Historia.", ok: () => capituloOk("8687") },
  { id: "e1995", cinta: "1995", nombre: "Conmebol", txt: "Completá el capítulo 1995 del Modo Historia.", ok: () => capituloOk("1995") },
  { id: "e2018", cinta: "2018", nombre: "Copa Argentina", txt: "Completá el capítulo 2018 del Modo Historia.", ok: () => capituloOk("2018") },
  { id: "e2023", cinta: "2023", nombre: "Copa de la Liga", txt: "Completá el capítulo 2023 del Modo Historia.", ok: () => capituloOk("2023") },
  { id: "e2026", cinta: "2026", nombre: "Liga y Supercopa", txt: "Completá el capítulo 2026 del Modo Historia.", ok: () => capituloOk("2026") },
  { id: "anio2018", cinta: "★ 2018 ★", nombre: "Año 2018 completo", txt: "Tené 25 cartas distintas de 2018.", ok: () => cartasDistintasDe(2018) >= 25 },
  { id: "anio2023", cinta: "★ 2023 ★", nombre: "Año 2023 completo", txt: "Tené 25 cartas distintas de 2023.", ok: () => cartasDistintasDe(2023) >= 25 },
  { id: "iconos", cinta: "ÍCONOS", nombre: "Gigante de oro", txt: "Conseguí 10 Íconos distintos.", ok: () => iconosDistintos() >= 10 },
  { id: "clasico", cinta: "ROSARIO", nombre: "Dueño de Rosario", txt: "Ganá 10 clásicos con tu club.", ok: () => typeof clasico !== "undefined" && (clasico.G || 0) >= 10 },
  { id: "libertadores", cinta: "AMÉRICA", nombre: "Rey de América", txt: "Ganá una Libertadores (club o draft).", ok: () => libertadoresGanadas() >= 1 },
];

function libertadoresGanadas() {
  const leer = (k) => { try { return (JSON.parse(localStorage.getItem(k)) || {}).titulos || 0; } catch (e) { return 0; } };
  return leer("draftCanalla.libertadores.v1.h") + leer("draftCanalla.libertadores.v1.draft.h");
}

const escudoPorId = (id) => ESCUDOS.find((e) => e.id === id) || ESCUDOS[0];
function escudoEpocaHTML(e, chico = false) {
  return `<span class="escudo-epoca ee-${e.id}${chico ? " chico" : ""}"><img src="${e.img || LOGO}" alt=""><i>${esc(e.cinta)}</i></span>`;
}

// Títulos que se desbloquean con los logros
const TITULOS = [
  [0, "Hincha"], [5, "Socio"], [10, "De la popular"], [18, "Ídolo"], [26, "Leyenda canalla"], [Infinity, "Gigante de Arroyito"],
];
const titulosDesbloqueados = () => {
  const n = typeof logrosHechos === "function" ? logrosHechos() : 0;
  const total = typeof LOGROS !== "undefined" ? LOGROS.length : 99;
  return TITULOS.filter(([min]) => n >= (min === Infinity ? total : min)).map(([, t]) => t);
};
const tituloActual = () => {
  const ok = titulosDesbloqueados();
  return perfil.titulo && ok.includes(perfil.titulo) ? perfil.titulo : ok[ok.length - 1];
};

// ---------- estadísticas ----------
function estadisticasPerfil() {
  const lp = typeof leerPalmares === "function" ? leerPalmares() : { titulos: 0, jugados: 0 };
  const ht = typeof historialTemp === "function" ? historialTemp() : { titulos: 0 };
  const lf = typeof leerFatal === "function" ? leerFatal() : {};
  const cl = typeof clasico !== "undefined" ? clasico : { G: 0, E: 0, P: 0 };
  const distintas = CARTAS.filter((c) => tengoId(c.id));
  const mejor = distintas.reduce((m, c) => (!m || c.val > m.val ? c : m), null);
  return [
    ["FUT Drafts", (typeof objetivos !== "undefined" && objetivos.cont.drafts) || 0],
    ["Títulos de playoffs", lp.titulos || 0],
    ["Libertadores", libertadoresGanadas()],
    ["Temporadas ganadas", ht.titulos || 0],
    ["Clásicos (G-E-P)", `${cl.G || 0}-${cl.E || 0}-${cl.P || 0}`],
    ["Títulos Fatal", lf.titulos || 0],
    ["Modo Historia", `${typeof capitulosCompletos === "function" ? capitulosCompletos() : 0}/${typeof CAPITULOS !== "undefined" ? CAPITULOS.length : 0}`],
    ["Cartas distintas", `${distintas.length}/${CARTAS.length}`],
    ["Mejor carta", mejor ? `${mejor.n} ${mejor.val}` : "–"],
    ["Logros", `${typeof logrosHechos === "function" ? logrosHechos() : 0}/${typeof LOGROS !== "undefined" ? LOGROS.length : 0}`],
    ["Mejor racha Higher or Lower", typeof holHist !== "undefined" ? holHist.mejor || 0 : 0],
  ];
}

// ---------- pantalla ----------
function abrirPerfil() {
  mostrarPantalla("pantalla-perfil");
  dibujarPerfil();
  window.scrollTo(0, 0);
}

function dibujarPerfil() {
  const e = escudoPorId(perfil.escudo);
  const fav = perfil.favorita && CARTA_POR_ID[perfil.favorita] && tengoId(perfil.favorita) ? CARTA_POR_ID[perfil.favorita] : null;
  const titulos = titulosDesbloqueados();
  $("#perfil-contenido").innerHTML = `
    <div class="perfil-tarjeta">
      ${escudoEpocaHTML(e)}
      <div class="perfil-datos">
        <input id="perfil-nombre" maxlength="24" placeholder="Tu nombre de DT" value="${esc(perfil.nombre)}">
        <span class="perfil-titulo">${esc(tituloActual())}</span>
        <select id="perfil-titulo-sel" aria-label="Título">${titulos.map((t) => `<option${t === tituloActual() ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
      </div>
      <div class="perfil-fav">
        ${fav ? `<div class="carta chica nivel-${nivelCarta(fav)}">${cartaHTML(fav)}</div>` : `<div class="perfil-fav-vacia">⭐<small>Sin carta favorita</small></div>`}
        <button class="btn chico" id="perfil-elegir-fav">${fav ? "Cambiar" : "Elegir"} favorita</button>
      </div>
    </div>
    <h3 class="perfil-sub">📊 Estadísticas</h3>
    <div class="perfil-stats">${estadisticasPerfil().map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(String(v))}</b></div>`).join("")}</div>
    <h3 class="perfil-sub">🛡 Escudos de época <small>${ESCUDOS.filter((x) => x.ok()).length}/${ESCUDOS.length}</small></h3>
    <div class="perfil-escudos">${ESCUDOS.map((x) => {
      const ok = x.ok();
      return `<button class="perfil-escudo${ok ? "" : " bloqueado"}${x.id === e.id ? " elegido" : ""}" data-escudo="${x.id}"${ok ? "" : " disabled"}>
        ${escudoEpocaHTML(x, true)}<b>${esc(x.nombre)}</b><small>${ok ? (x.id === e.id ? "✓ En uso" : "Tocá para usarlo") : "🔒 " + esc(x.txt)}</small></button>`;
    }).join("")}</div>
    <div class="acciones"><button class="btn" id="perfil-logros">🏅 Ver logros</button></div>`;
  $("#perfil-contenido").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  $("#perfil-nombre").onchange = (ev) => { perfil.nombre = ev.target.value.trim().slice(0, 24); guardarPerfil(); dibujarCabeceraPerfil(); };
  $("#perfil-titulo-sel").oninput = (ev) => { perfil.titulo = ev.target.value; guardarPerfil(); dibujarPerfil(); dibujarCabeceraPerfil(); };
  $("#perfil-elegir-fav").onclick = elegirFavorita;
  $("#perfil-logros").onclick = () => $("#btn-logros").click();
  $("#perfil-contenido").querySelectorAll("[data-escudo]").forEach((b) => (b.onclick = () => {
    perfil.escudo = b.dataset.escudo; guardarPerfil(); dibujarPerfil(); dibujarCabeceraPerfil();
  }));
}

// Elegir la carta favorita (de las que tenés)
function elegirFavorita() {
  const dibujar = (texto = "") => {
    const t = texto.trim().toLowerCase();
    const lista = CARTAS.filter((c) => tengoId(c.id) && (!t || c.n.toLowerCase().includes(t))).sort((a, b) => b.val - a.val).slice(0, 90);
    $("#favorita-cartas").innerHTML = lista.map((c) => `<div class="carta chica nivel-${nivelCarta(c)}" data-id="${esc(c.id)}">${cartaHTML(c)}</div>`).join("")
      || `<p class="album-vacio">No tenés cartas con ese nombre.</p>`;
    $("#favorita-cartas").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
    $("#favorita-cartas").querySelectorAll("[data-id]").forEach((el) => (el.onclick = () => {
      perfil.favorita = el.dataset.id; guardarPerfil();
      $("#modal-favorita").classList.remove("abierto");
      dibujarPerfil(); dibujarCabeceraPerfil();
    }));
  };
  $("#favorita-buscar").value = "";
  $("#favorita-buscar").oninput = (ev) => dibujar(ev.target.value);
  dibujar();
  $("#modal-favorita").classList.add("abierto");
}

// En el inicio: escudo elegido, nombre de DT, título y carta favorita
function dibujarCabeceraPerfil() {
  const caja = document.querySelector(".inicio-cabeza");
  if (!caja) return;
  const e = escudoPorId(perfil.escudo);
  const img = caja.querySelector(".escudo.grande");
  let marco = caja.querySelector(".inicio-escudo-epoca");
  if (!marco) {
    marco = document.createElement("button");
    marco.className = "inicio-escudo-epoca";
    marco.title = "Tu perfil";
    marco.onclick = abrirPerfil;
    caja.insertBefore(marco, caja.firstChild);
  }
  if (img) img.style.display = "none";
  marco.innerHTML = escudoEpocaHTML(e);
  let dt = caja.querySelector(".inicio-dt");
  if (!dt) { dt = document.createElement("small"); dt.className = "inicio-dt"; caja.querySelector("div:not(.inicio-escudo-epoca)")?.appendChild(dt); }
  dt.textContent = `${perfil.nombre ? "DT " + perfil.nombre + " · " : ""}${tituloActual()}`;
}

const irAlInicioSinPerfil = irAlInicio;
irAlInicio = function () {
  irAlInicioSinPerfil();
  dibujarCabeceraPerfil();
};

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-perfil")) $("#btn-perfil").onclick = abrirPerfil;
  if ($("#favorita-cerrar")) $("#favorita-cerrar").onclick = () => $("#modal-favorita").classList.remove("abierto");
  setTimeout(dibujarCabeceraPerfil, 0);
});
