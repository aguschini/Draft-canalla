// ===================== SOBRES Y COLECCIÓN =====================
// Cada carta es un jugador en una temporada. La colección se guarda en este
// dispositivo (localStorage), así que no se pierde al cerrar el juego.

const CARTAS_POR_SOBRE = 9;
const SOBRES_MAX = 10;                 // 10 sobres por hora:
const MS_POR_SOBRE = 6 * 60 * 1000;    // se recupera 1 cada 6 minutos, hasta 10 guardados
const CLAVE_GUARDADO = "draftCanalla.coleccion.v1";
// Jugadores que se unificaron en la base: las cartas viejas pasan al nombre nuevo
const RENOMBRES_CARTAS = { "Franco Farías": "Franco Frías" };

// Probabilidad de cada nivel por carta. Dentro de cada nivel, las de más media salen menos.
const PROB_NIVEL = { bronce: 0.62, plata: 0.30, oro: 0.08 };
const RAREZA_DENTRO = { bronce: 9, plata: 6, oro: 4 }; // más chico = más difícil la carta alta del nivel
const PISO_NIVEL = { bronce: 0, plata: 65, oro: 75 };

// Todas las cartas posibles (jugador + temporada)
const CARTAS = JUGADORES.flatMap((j) =>
  j.a.map((anio, k) => ({ ...j, anio, val: j.v[k], id: `${j.n}|${anio}` }))
);
const CARTA_POR_ID = Object.fromEntries(CARTAS.map((c) => [c.id, c]));
const POR_NIVEL = { bronce: [], plata: [], oro: [] };
CARTAS.forEach((c) => {
  const nv = nivel(c.val);
  c.peso = Math.exp(-Math.max(0, c.val - PISO_NIVEL[nv]) / RAREZA_DENTRO[nv]);
  POR_NIVEL[nv].push(c);
});

// ---------- guardado ----------
let coleccion = cargarColeccion();

function idActual(id) {
  const [n, anio] = String(id).split("|");
  return RENOMBRES_CARTAS[n] ? `${RENOMBRES_CARTAS[n]}|${anio}` : id;
}

function cargarColeccion() {
  let datos = null;
  try { datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO)); } catch (e) {}
  if (!datos || typeof datos !== "object") datos = {};
  return {
    cartas: Object.fromEntries(Object.entries(datos.cartas && typeof datos.cartas === "object" ? datos.cartas : {}).map(([id, n]) => [idActual(id), n])),
    sobres: Number.isFinite(datos.sobres) ? datos.sobres : SOBRES_MAX,
    desde: Number.isFinite(datos.desde) ? datos.desde : Date.now(),
    abiertos: Number.isFinite(datos.abiertos) ? datos.abiertos : 0,
  };
}

function guardarColeccion() {
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(coleccion)); } catch (e) {}
}

// Recupera los sobres que correspondan por el tiempo que pasó
function actualizarSobres() {
  const ahora = Date.now();
  if (coleccion.desde > ahora) coleccion.desde = ahora; // reloj atrasado
  if (coleccion.sobres >= SOBRES_MAX) {
    coleccion.sobres = SOBRES_MAX;
    coleccion.desde = ahora;
    return;
  }
  const ganados = Math.floor((ahora - coleccion.desde) / MS_POR_SOBRE);
  if (ganados > 0) {
    coleccion.sobres = Math.min(SOBRES_MAX, coleccion.sobres + ganados);
    coleccion.desde = coleccion.sobres >= SOBRES_MAX ? ahora : coleccion.desde + ganados * MS_POR_SOBRE;
    guardarColeccion();
  }
}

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

function abrirSobre() {
  actualizarSobres();
  if (coleccion.sobres <= 0) return null;
  if (coleccion.sobres >= SOBRES_MAX) coleccion.desde = Date.now(); // empieza a correr el reloj
  coleccion.sobres -= 1;
  coleccion.abiertos += 1;
  const ids = new Set();
  const cartas = [];
  while (cartas.length < CARTAS_POR_SOBRE) {
    const c = sortearCarta(ids);
    ids.add(c.id);
    const antes = coleccion.cartas[c.id] || 0;
    coleccion.cartas[c.id] = antes + 1;
    cartas.push({ ...c, nueva: antes === 0 });
  }
  guardarColeccion();
  // De menor a mayor: la mejor carta se revela al final
  return cartas.sort((a, b) => a.val - b.val);
}

// ---------- pantalla de sobres ----------
let vista = { pestana: "coleccion", mostrar: "tengo", pos: "", niv: "", texto: "", limite: 60 };
let reloj = null;

function abrirPantallaSobres() {
  mostrarPantalla("pantalla-sobres");
  dibujarSobres();
  dibujarAlbum();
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
  actualizarSobres();
  const n = coleccion.sobres;
  $("#sobres-cantidad").textContent = `${n} / ${SOBRES_MAX}`;
  $("#sobres-reloj").textContent = n >= SOBRES_MAX ? "Sobres al máximo" : `Próximo sobre en ${mmss(msProximoSobre())}`;
  $("#btn-abrir-sobre").disabled = n <= 0;
  $("#sobre").classList.toggle("vacio", n <= 0);
}

function resumenColeccion() {
  const tengo = (c) => (coleccion.cartas[c.id] || 0) > 0;
  const conseguidas = CARTAS.filter(tengo).length;
  const niveles = ["oro", "plata", "bronce"].map(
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
  let lista = CARTAS.filter((c) => {
    const n = coleccion.cartas[c.id] || 0;
    if (vista.pestana === "repetidas") { if (n < 2) return false; }
    else if (vista.mostrar === "tengo" && !n) return false;
    else if (vista.mostrar === "faltan" && n) return false;
    if (vista.pos && lineaDe(c) !== vista.pos) return false;
    if (vista.niv && nivel(c.val) !== vista.niv) return false;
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
  cont.innerHTML = lista.slice(0, vista.limite).map((c) => cartaAlbumHTML(c, coleccion.cartas[c.id] || 0)).join("");
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  const resto = lista.length - vista.limite;
  $("#btn-mas-cartas").hidden = resto <= 0;
  $("#btn-mas-cartas").textContent = `Mostrar más (${resto})`;
}

function cartaAlbumHTML(c, cantidad) {
  const falta = cantidad === 0;
  return `<div class="carta chica nivel-${nivel(c.val)}${falta ? " falta" : ""}">${cartaHTML(c).replace(`src="${LOGO}"`, "")}${
    cantidad > 1 ? `<span class="copias">×${cantidad}</span>` : ""}</div>`;
}

// ---------- apertura animada ----------
let sobreActual = [];

function mostrarApertura() {
  const cartas = abrirSobre();
  if (!cartas) return;
  sobreActual = cartas.map((c) => ({ ...c, vista: false }));
  dibujarSobres();
  const cont = $("#apertura-cartas");
  cont.innerHTML = sobreActual.map((c, i) =>
    `<button class="carta dorso" data-i="${i}" style="animation-delay:${i * 60}ms" aria-label="Dar vuelta"><img class="dorso-escudo" alt=""></button>`
  ).join("");
  cont.querySelectorAll(".dorso-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".dorso").forEach((b) => (b.onclick = () => revelar(+b.dataset.i)));
  actualizarBotonesApertura();
  $("#apertura").classList.add("abierto");
}

function revelar(i) {
  const c = sobreActual[i];
  if (!c || c.vista) return;
  c.vista = true;
  const viejo = document.querySelector(`#apertura-cartas [data-i="${i}"]`);
  const nueva = document.createElement("div");
  nueva.className = `carta revelada nivel-${nivel(c.val)}${c.val >= 80 ? " estrella" : ""}`;
  nueva.dataset.i = i;
  nueva.innerHTML = cartaHTML(c) + (c.nueva ? `<span class="etiqueta-nueva">NUEVA</span>` : `<span class="etiqueta-repe">REPE</span>`);
  viejo.replaceWith(nueva);
  actualizarBotonesApertura();
}

function revelarTodas() {
  sobreActual.forEach((c, i) => setTimeout(() => revelar(i), i * 120));
}

function actualizarBotonesApertura() {
  const todas = sobreActual.every((c) => c.vista);
  $("#btn-revelar").hidden = todas;
  $("#btn-otro-sobre").hidden = !todas;
  $("#btn-cerrar-apertura").hidden = !todas;
  actualizarSobres();
  $("#btn-otro-sobre").disabled = coleccion.sobres <= 0;
  $("#btn-otro-sobre").textContent = coleccion.sobres > 0 ? `Abrir otro (${coleccion.sobres})` : "Sin sobres";
  if (todas) {
    const nuevas = sobreActual.filter((c) => c.nueva).length;
    $("#apertura-titulo").textContent = nuevas ? `¡${nuevas} ${nuevas === 1 ? "carta nueva" : "cartas nuevas"}!` : "Todas repetidas";
  } else {
    $("#apertura-titulo").textContent = "Tocá las cartas para darlas vuelta";
  }
}

function cerrarApertura() {
  if (sobreActual.some((c) => !c.vista)) return revelarTodas();
  $("#apertura").classList.remove("abierto");
  dibujarAlbum();
}

// ---------- respaldo (pasar la colección a otro dispositivo) ----------
function codigoRespaldo() {
  const datos = JSON.stringify({ cartas: coleccion.cartas, abiertos: coleccion.abiertos });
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
    guardarColeccion();
    return Object.keys(cartas).length;
  } catch (e) {
    return -1;
  }
}

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-sobres").onclick = abrirPantallaSobres;
  $("#btn-abrir-sobre").onclick = mostrarApertura;
  $("#sobre").onclick = mostrarApertura;
  $("#btn-revelar").onclick = revelarTodas;
  $("#btn-otro-sobre").onclick = mostrarApertura;
  $("#btn-cerrar-apertura").onclick = cerrarApertura;
  document.querySelectorAll(".pestana").forEach((b) => (b.onclick = () => {
    vista.pestana = b.dataset.p;
    vista.limite = 60;
    dibujarAlbum();
  }));
  const filtro = (sel, campo) => ($(sel).oninput = (e) => { vista[campo] = e.target.value; vista.limite = 60; dibujarAlbum(); });
  filtro("#filtro-mostrar", "mostrar");
  filtro("#filtro-pos", "pos");
  filtro("#filtro-nivel", "niv");
  filtro("#filtro-texto", "texto");
  $("#btn-mas-cartas").onclick = () => { vista.limite += 120; dibujarAlbum(); };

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
  $("#btn-importar").onclick = () => {
    const codigo = $("#respaldo-importar").value;
    if (!codigo.trim()) return ($("#respaldo-msj").textContent = "Pegá un código primero.");
    if (!confirm("Esto reemplaza la colección de este dispositivo por la del código. ¿Seguir?")) return;
    const n = importarRespaldo(codigo);
    $("#respaldo-msj").textContent = n < 0 ? "El código no es válido." : `Listo: se cargaron ${n} cartas.`;
    if (n >= 0) { $("#respaldo-codigo").value = codigoRespaldo(); dibujarAlbum(); if (typeof limpiarEquipo === "function") limpiarEquipo(); }
  };

  const { conseguidas } = resumenColeccion();
  $("#inicio-coleccion").textContent = `${conseguidas} / ${CARTAS.length} cartas`;
});
