// ===== Draft Canalla — lógica del juego =====

// Qué posiciones del Excel puede ocupar cada puesto
const ROLES = {
  POR: ["ARQ"],
  LI: ["DEF", "COM"], LD: ["DEF", "COM"], DFC: ["DEF", "COM"], CAI: ["DEF", "COM"], CAD: ["DEF", "COM"],
  MCD: ["MED", "COM"], MC: ["MED", "COM"], MCO: ["MED", "COM"], MI: ["MED", "COM"], MD: ["MED", "COM"],
  EI: ["MED", "DEL", "COM"], ED: ["MED", "DEL", "COM"],
  DC: ["DEL", "COM"],
  SDEF: ["DEF", "COM"], SMED: ["MED", "COM"], SDEL: ["DEL", "COM"], // suplentes por línea
  RES: ["ARQ", "DEF", "MED", "DEL", "COM"],  // reservas: cualquier puesto
};

const NOMBRE_POS = { ARQ: "Arquero", DEF: "Defensor", MED: "Mediocampista", DEL: "Delantero", COM: "Sin posición" };

// x: % desde la izquierda, y: % desde arriba (el arco rival está arriba).
// Separación mínima entre fichas: si dos están a menos de 20% en horizontal, quedan a 18,5% o más en vertical.
const DEF4 = [["LI", 12, 67], ["DFC", 37, 72], ["DFC", 63, 72], ["LD", 88, 67]];
const DEF3 = [["DFC", 25, 71], ["DFC", 50, 73], ["DFC", 75, 71]];
const POR = [["POR", 50, 92]];

const FORMACIONES = {
  "4-3-3": [["EI", 15, 15], ["DC", 50, 11], ["ED", 85, 15], ["MC", 22, 42], ["MC", 50, 48], ["MC", 78, 42], ...DEF4, ...POR],
  "4-4-2": [["DC", 35, 12], ["DC", 65, 12], ["MI", 12, 40], ["MC", 37, 45], ["MC", 63, 45], ["MD", 88, 40], ...DEF4, ...POR],
  "4-2-3-1": [["DC", 50, 10], ["MI", 15, 32], ["MCO", 50, 30], ["MD", 85, 32], ["MCD", 35, 51], ["MCD", 65, 51], ...DEF4, ...POR],
  "3-5-2": [["DC", 35, 10], ["DC", 65, 10], ["MI", 10, 42], ["MC", 31, 50], ["MCO", 50, 30], ["MC", 69, 50], ["MD", 90, 42], ...DEF3, ...POR],
  "5-3-2": [["DC", 35, 12], ["DC", 65, 12], ["MC", 25, 40], ["MC", 50, 45], ["MC", 75, 40], ["CAI", 10, 62], ["DFC", 30, 72], ["DFC", 50, 72], ["DFC", 70, 72], ["CAD", 90, 62], ...POR],
  "4-1-2-1-2": [["DC", 35, 9], ["DC", 65, 9], ["MCO", 50, 29], ["MC", 24, 42], ["MC", 76, 42], ["MCD", 50, 50], ...DEF4, ...POR],
  "3-4-3": [["EI", 15, 14], ["DC", 50, 10], ["ED", 85, 14], ["MI", 10, 40], ["MC", 37, 46], ["MC", 63, 46], ["MD", 90, 40], ...DEF3, ...POR],
  "4-5-1": [["DC", 50, 10], ["MI", 12, 33], ["MCO", 35, 30], ["MCO", 65, 30], ["MD", 88, 33], ["MCD", 50, 50], ...DEF4, ...POR],
  "4-3-1-2": [["DC", 35, 9], ["DC", 65, 9], ["MCO", 50, 28], ["MC", 24, 47], ["MCD", 50, 51], ["MC", 76, 47], ...DEF4, ...POR],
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
      .map(([, x, y]) => `<span style="left:${x}%;top:${y}%"></span>`)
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
  const permitidas = ROLES[rol];
  const libres = JUGADORES.filter((j) => permitidas.includes(j.p) && !estado.usados.has(clave(j)));
  // Para puestos con varias posiciones posibles, priorizamos las "reales" sobre los sin posición
  const reales = mezclar(libres.filter((j) => j.p !== "COM"));
  const comodines = mezclar(libres.filter((j) => j.p === "COM"));
  // De vez en cuando (15%) aparece un jugador sin posición cargada, para que también tengan chance
  const nComodines = comodines.length && Math.random() < 0.15 ? 1 : 0;
  let elegidos = [...reales.slice(0, N_OPCIONES - nComodines), ...comodines.slice(0, nComodines)];
  // Si no alcanzan los jugadores con posición, completamos con los sin posición
  for (const c of comodines) {
    if (elegidos.length >= N_OPCIONES) break;
    if (!elegidos.includes(c)) elegidos.push(c);
  }
  return mezclar(elegidos).map((j) => {
    const k = Math.floor(Math.random() * j.a.length); // temporada al azar, con su valoración
    return { ...j, anio: j.a[k], val: j.v[k] };
  });
}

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
    b.className = `carta nivel-${nivel(op.val)}`;
    b.style.animationDelay = `${k * 70}ms`;
    b.innerHTML = cartaHTML(op);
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
  estado.usados.add(clave(op));
  cerrarModal();
  dibujarDraft();
}

// Bronce < 65 · Plata 65-74 · Oro 75+
const nivel = (val) => (val >= 75 ? "oro" : val >= 65 ? "plata" : "bronce");

function valoracionEquipo() {
  const vals = estado.puestos.filter((p) => p.grupo !== "reserva" && p.jugador).map((p) => p.jugador.val);
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

function cartaHTML(j) {
  const temps = j.a.length;
  return `
    <span class="carta-val">${j.val}</span>
    <span class="carta-pos pos-${j.p}">${j.p === "COM" ? "—" : j.p}</span>
    <span class="carta-anio">${j.anio}</span>
    <img class="carta-escudo" src="${LOGO}" alt="">
    <span class="carta-nombre">${esc(j.n)}</span>
    <span class="carta-extra">${NOMBRE_POS[j.p]} · ${temps} ${temps === 1 ? "temporada" : "temporadas"}</span>`;
}

// ---------- dibujo ----------
function fichaPuesto(p, i) {
  if (p.jugador) {
    const clases = ["ficha", "llena", `nivel-${nivel(p.jugador.val)}`];
    const sel = estado.seleccion;
    if (i === estado.ultimo) clases.push("nueva");
    if (sel !== null) {
      if (i === sel) clases.push("seleccionada");
      else if (puedeCambiar(sel, i)) clases.push("destino");
      else clases.push("apagada");
    }
    return `<button class="${clases.join(" ")}" data-i="${i}" title="${esc(p.jugador.n)}"><span class="ficha-val">${p.jugador.val}</span><span class="ficha-nombre">${esc(apellido(p.jugador.n))}</span><span class="ficha-pie"><span class="ficha-rol">${rotuloElegido(p)}</span><span class="ficha-anio">${String(p.jugador.anio).slice(2)}</span></span></button>`;
  }
  const rotulo = p.grupo === "titular" ? p.rol : ROTULO_BANCO[p.rol] || "";
  return `<button class="ficha vacia${estado.seleccion !== null ? " apagada" : ""}" data-i="${i}"><span class="ficha-mas">+</span><span class="ficha-rol">${rotulo}</span></button>`;
}

function rotuloElegido(p) {
  if (p.grupo === "titular") return p.rol;
  return p.jugador.p === "COM" ? "—" : p.jugador.p;
}

// ---------- cambios entre jugadores ----------
// Un jugador "encaja" en un puesto titular si su posición está permitida ahí (mismas reglas que el draft).
// En el banco (suplentes y reservas) entra cualquiera: la posición solo importa al elegir las opciones.
const encaja = (jugador, puesto) => puesto.grupo !== "titular" || ROLES[puesto.rol].includes(jugador.p);

function puedeCambiar(a, b) {
  const pa = estado.puestos[a], pb = estado.puestos[b];
  return a !== b && !!pa.jugador && !!pb.jugador && encaja(pa.jugador, pb) && encaja(pb.jugador, pa);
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
    ? `Elegí con quién cambiar a ${nombre} (los marcados en verde).`
    : `${nombre} todavía no tiene con quién cambiarse.`;
}

function apellido(nombre) {
  const partes = nombre.split(" ");
  return partes.length > 1 ? partes.slice(1).join(" ") : nombre;
}

function dibujarDraft() {
  $("#titulo-formacion").textContent = estado.formacion;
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
  if (hechos === total && !estado.resumenVisto) {
    estado.resumenVisto = true;
    mostrarResumen();
  }
}

function mostrarResumen(demora = 400) {
  const fila = (p) => `<li><b>${rotuloElegido(p)}</b> <i class="nivel-${nivel(p.jugador.val)}">${p.jugador.val}</i> ${esc(p.jugador.n)} <span>${p.jugador.anio}</span></li>`;
  const grupo = (g) => estado.puestos.filter((p) => p.grupo === g).map(fila).join("");
  $("#resumen-contenido").innerHTML = `
    <div class="resumen-val"><span class="val-num nivel-${nivel(valoracionEquipo())}">${valoracionEquipo()}</span><span>Valoración del equipo<small>Promedio de titulares y suplentes</small></span></div>
    <h3>Titulares (${estado.formacion})</h3><ol>${grupo("titular")}</ol>
    <h3>Suplentes</h3><ol>${grupo("suplente")}</ol>
    <h3>Reservas</h3><ol>${grupo("reserva")}</ol>`;
  setTimeout(() => $("#resumen").classList.add("abierto"), demora);
}

function textoPlantel() {
  const linea = (p) => `${rotuloElegido(p)} - ${p.jugador.n} (${p.jugador.anio}) ${p.jugador.val}`;
  const g = (x) => estado.puestos.filter((p) => p.grupo === x).map(linea).join("\n");
  return `Mi Draft Canalla ${estado.formacion} · Valoración ${valoracionEquipo()}\n\nTITULARES\n${g("titular")}\n\nSUPLENTES\n${g("suplente")}\n\nRESERVAS\n${g("reserva")}`;
}

function mostrarPantalla(id) {
  document.querySelectorAll(".pantalla").forEach((p) => p.classList.toggle("activa", p.id === id));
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
  }
}

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-empezar").onclick = () => (!hayDraft() || confirm("¿Empezar un draft nuevo? Se pierde el actual.")) && nuevoDraft();
  $("#btn-continuar").onclick = () => { mostrarPantalla("pantalla-draft"); dibujarDraft(); };
  $("#btn-inicio").onclick = irAlInicio;
  $("#btn-reiniciar").onclick = () => confirm("¿Empezar un draft nuevo? Se pierde el actual.") && nuevoDraft();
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
      prompt("Copiá tu plantel:", textoPlantel());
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
