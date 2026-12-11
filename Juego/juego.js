// ===== Draft Canalla — lógica del juego =====

// Qué posiciones del Excel puede ocupar cada puesto
const ROLES = {
  POR: ["ARQ"],
  LI: ["DEF", "COM"], LD: ["DEF", "COM"], DFC: ["DEF", "COM"], CAI: ["DEF", "COM"], CAD: ["DEF", "COM"],
  MCD: ["MED", "COM"], MC: ["MED", "COM"], MCO: ["MED", "COM"], MI: ["MED", "COM"], MD: ["MED", "COM"],
  EI: ["MED", "DEL", "COM"], ED: ["MED", "DEL", "COM"],
  DC: ["DEL", "COM"],
  SUP: ["DEF", "MED", "DEL", "COM"],        // suplentes de campo
  RES: ["ARQ", "DEF", "MED", "DEL", "COM"],  // reservas: cualquier puesto
};

const NOMBRE_POS = { ARQ: "Arquero", DEF: "Defensor", MED: "Mediocampista", DEL: "Delantero", COM: "Sin posición" };

// x: % desde la izquierda, y: % desde arriba (el arco rival está arriba)
const DEF4 = [["LI", 12, 70], ["DFC", 37, 76], ["DFC", 63, 76], ["LD", 88, 70]];
const DEF3 = [["DFC", 25, 75], ["DFC", 50, 78], ["DFC", 75, 75]];
const POR = [["POR", 50, 92]];

const FORMACIONES = {
  "4-3-3": [["EI", 17, 17], ["DC", 50, 11], ["ED", 83, 17], ["MC", 27, 44], ["MC", 50, 49], ["MC", 73, 44], ...DEF4, ...POR],
  "4-4-2": [["DC", 35, 13], ["DC", 65, 13], ["MI", 12, 41], ["MC", 37, 47], ["MC", 63, 47], ["MD", 88, 41], ...DEF4, ...POR],
  "4-2-3-1": [["DC", 50, 11], ["MI", 15, 31], ["MCO", 50, 31], ["MD", 85, 31], ["MCD", 35, 53], ["MCD", 65, 53], ...DEF4, ...POR],
  "3-5-2": [["DC", 35, 13], ["DC", 65, 13], ["MI", 10, 42], ["MC", 31, 50], ["MCO", 50, 33], ["MC", 69, 50], ["MD", 90, 42], ...DEF3, ...POR],
  "5-3-2": [["DC", 35, 13], ["DC", 65, 13], ["MC", 27, 42], ["MC", 50, 47], ["MC", 73, 42], ["CAI", 9, 62], ["DFC", 29, 75], ["DFC", 50, 78], ["DFC", 71, 75], ["CAD", 91, 62], ...POR],
  "4-1-2-1-2": [["DC", 35, 11], ["DC", 65, 11], ["MCO", 50, 28], ["MC", 25, 44], ["MC", 75, 44], ["MCD", 50, 55], ...DEF4, ...POR],
  "3-4-3": [["EI", 17, 17], ["DC", 50, 11], ["ED", 83, 17], ["MI", 11, 44], ["MC", 37, 50], ["MC", 63, 50], ["MD", 89, 44], ...DEF3, ...POR],
  "4-5-1": [["DC", 50, 11], ["MI", 11, 34], ["MCO", 35, 32], ["MCO", 65, 32], ["MD", 89, 34], ["MCD", 50, 53], ...DEF4, ...POR],
  "4-3-1-2": [["DC", 35, 11], ["DC", 65, 11], ["MCO", 50, 29], ["MC", 25, 48], ["MCD", 50, 54], ["MC", 75, 48], ...DEF4, ...POR],
};

const N_SUPLENTES = 7;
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
    { grupo: "suplente", rol: "POR", jugador: null }, // un arquero suplente
    ...Array.from({ length: N_SUPLENTES - 1 }, () => ({ grupo: "suplente", rol: "SUP", jugador: null })),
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
  const etiqueta = puesto.grupo === "titular" ? puesto.rol : puesto.rol === "POR" ? "ARQ suplente" : puesto.grupo === "suplente" ? "Suplente" : "Reserva";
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
  const rotulo = p.grupo === "titular" ? p.rol : p.rol === "POR" ? "ARQ" : "";
  return `<button class="ficha vacia${estado.seleccion !== null ? " apagada" : ""}" data-i="${i}"><span class="ficha-mas">+</span><span class="ficha-rol">${rotulo}</span></button>`;
}

function rotuloElegido(p) {
  if (p.grupo === "titular") return p.rol;
  return p.jugador.p === "COM" ? "—" : p.jugador.p;
}

// ---------- cambios entre jugadores ----------
// Un jugador "encaja" en un puesto si su posición está permitida ahí (mismas reglas que el draft)
const encaja = (jugador, puesto) => ROLES[puesto.rol].includes(jugador.p);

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

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-empezar").onclick = nuevoDraft;
  $("#btn-reiniciar").onclick = () => confirm("¿Empezar un draft nuevo? Se pierde el actual.") && nuevoDraft();
  $("#btn-nuevo").onclick = nuevoDraft;
  $("#btn-ver-cancha").onclick = () => $("#resumen").classList.remove("abierto");
  $("#modal-cerrar").onclick = cerrarModal;
  $("#btn-ver-plantel").onclick = () => mostrarResumen(0);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("#modal").classList.contains("abierto")) cerrarModal();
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
