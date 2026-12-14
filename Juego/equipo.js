// ===================== SQUAD BUILDER =====================
// Armá tu equipo con las cartas de tu colección: 11 titulares y 7 suplentes.
// Se guarda en el dispositivo, igual que la colección.

const CLAVE_EQUIPO = "draftCanalla.equipo.v1";
const N_SUPLENTES_EQUIPO = 7;

let equipo = cargarEquipo();
let selEquipo = null;          // índice del puesto seleccionado para cambiar
let puestoEditando = null;     // índice del puesto que se está eligiendo en el modal
let filtroEquipo = { texto: "", pos: "", limite: 60 };

// Puestos: 0..10 titulares (según formación), 11..17 suplentes
function puestosEquipo() {
  const tit = FORMACIONES[equipo.formacion].map(([rol, x, y], i) => ({ grupo: "titular", rol, x, y, id: equipo.titulares[i] }));
  const sup = equipo.suplentes.map((id) => ({ grupo: "suplente", rol: "RES", id }));
  return [...tit, ...sup];
}

function cargarEquipo() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CLAVE_EQUIPO)); } catch (e) {}
  const formacion = d && FORMACIONES[d.formacion] ? d.formacion : "4-3-3";
  const lista = (arr, n) => Array.from({ length: n }, (_, i) => (arr && typeof arr[i] === "string" ? idActual(arr[i]) : null));
  return { formacion, titulares: lista(d && d.titulares, 11), suplentes: lista(d && d.suplentes, N_SUPLENTES_EQUIPO) };
}

function guardarEquipo() {
  try { localStorage.setItem(CLAVE_EQUIPO, JSON.stringify(equipo)); } catch (e) {}
}

// Saca del equipo las cartas que ya no estén en la colección (p. ej. después de cargar un respaldo)
function limpiarEquipo() {
  const vale = (id) => (id && CARTA_POR_ID[id] && (coleccion.cartas[id] || 0) > 0 ? id : null);
  equipo.titulares = equipo.titulares.map(vale);
  equipo.suplentes = equipo.suplentes.map(vale);
  guardarEquipo();
}

const cartaDe = (id) => (id ? CARTA_POR_ID[id] : null);
const lugarDe = (i) => (i < 11 ? ["titulares", i] : ["suplentes", i - 11]);
const idEn = (i) => { const [g, k] = lugarDe(i); return equipo[g][k]; };
const ponerEn = (i, id) => { const [g, k] = lugarDe(i); equipo[g][k] = id; };

// Un jugador (persona) no puede estar dos veces, aunque sea en temporadas distintas
function personaEnEquipo(carta, salvo) {
  const quien = persona(carta);
  return puestosEquipo().some((p, i) => i !== salvo && p.id && persona(cartaDe(p.id)) === quien);
}

// En la cancha cualquiera puede ir a cualquier puesto, pero fuera de posición pierde media
const aptEquipo = (carta, puesto) => (!carta || puesto.grupo !== "titular" ? 0 : aptitud(carta, puesto.rol));
const cartasTitularesClub = () => puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => cartaDe(p.id));
const duplaEnClub = (carta, puesto) => puesto.grupo === "titular" && duplaActiva(carta, cartasTitularesClub());
const valEquipo = (carta, puesto) => carta.val - PENALIZACION[aptEquipo(carta, puesto)] + (duplaEnClub(carta, puesto) ? BONUS_DUPLA : 0);
const puedeMover = (a, b) => a !== b;

function aptitudMovida(a, b) {
  const P = puestosEquipo();
  return Math.max(aptEquipo(cartaDe(P[a].id), P[b]), aptEquipo(cartaDe(P[b].id), P[a]));
}

function mediaEquipo() {
  const vals = puestosEquipo().filter((p) => p.id).map((p) => valEquipo(cartaDe(p.id), p));
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

// ---------- pantalla ----------
function abrirEquipo() {
  limpiarEquipo();
  selEquipo = null;
  mostrarPantalla("pantalla-equipo");
  const sel = $("#equipo-formacion");
  if (!sel.options.length) {
    const grupo = (d) => Object.keys(FORMACIONES).filter((f) => f[0] === d).sort().map((f) => `<option value="${f}">${f}</option>`).join("");
    sel.innerHTML = `<optgroup label="Línea de 4">${grupo("4")}</optgroup><optgroup label="Línea de 3">${grupo("3")}</optgroup><optgroup label="Línea de 5">${grupo("5")}</optgroup>`;
  }
  sel.value = equipo.formacion;
  dibujarEquipo();
}

function fichaEquipo(p, i) {
  const c = cartaDe(p.id);
  const rotulo = p.grupo === "titular" ? p.rol : "SUP";
  if (!c) {
    const clase = selEquipo !== null ? ` destino destino-${aptitudMovida(selEquipo, i)}` : "";
    return `<button class="ficha vacia${clase}" data-i="${i}"><span class="ficha-mas">+</span><span class="ficha-rol">${rotulo}</span></button>`;
  }
  const clases = ["ficha", "llena", `nivel-${nivelCarta(c)}`];
  if (selEquipo !== null) clases.push(...(i === selEquipo ? ["seleccionada"] : ["destino", `destino-${aptitudMovida(selEquipo, i)}`]));
  const rol = p.grupo === "titular" ? p.rol : c.q[0];
  const apt = aptEquipo(c, p);
  return `<button class="${clases.join(" ")}" data-i="${i}" title="${esc(c.n)} ${c.anio}"><span class="ficha-val">${valEquipo(c, p)}</span>${marcaFuera(apt, p.rol)}<span class="ficha-nombre">${esc(apellido(c.n))}</span><span class="ficha-pie"><span class="ficha-rol">${rol}</span><span class="ficha-anio">${String(c.anio).slice(2)}</span></span>${p.grupo === "titular" && qEquipoPorPuesto ? puntosQuimicaHTML(qEquipoPorPuesto[i] ?? 0) : ""}${selloEspecial(c)}${marcaEvolucion(c)}${marcaDupla(duplaEnClub(c, p))}${i === selEquipo ? `<span class="ficha-sacar" data-sacar="${i}" title="Sacar del equipo">✕</span>` : ""}</button>`;
}

// Saca a un solo jugador del equipo (deja el puesto vacío)
function sacarDelEquipo(i) {
  ponerEn(i, null);
  selEquipo = null;
  guardarEquipo();
  dibujarEquipo();
}

let qEquipoPorPuesto = null;

function dibujarEquipo() {
  const qc = quimicaClub();
  qEquipoPorPuesto = {};
  puestosEquipo().map((p, i) => i).filter((i) => i < 11 && equipo.titulares[i]).forEach((i, k) => (qEquipoPorPuesto[i] = qc.porJugador[k]));
  $("#quimica-equipo").innerHTML = textoQuimica(qc);
  const cancha = $("#equipo-cancha");
  const banco = $("#equipo-banco");
  cancha.innerHTML = "";
  banco.innerHTML = "";
  puestosEquipo().forEach((p, i) => {
    const div = document.createElement("div");
    div.innerHTML = fichaEquipo(p, i);
    const el = div.firstElementChild;
    if (p.grupo === "titular") {
      el.style.left = p.x + "%";
      el.style.top = p.y + "%";
      el.classList.add("en-cancha");
      cancha.appendChild(el);
    } else banco.appendChild(el);
    el.onclick = (e) => (e.target.closest("[data-sacar]") ? sacarDelEquipo(i) : tocarPuestoEquipo(i));
  });

  const P = puestosEquipo();
  const hechos = P.filter((p) => p.id).length;
  const m = mediaEquipo();
  $("#equipo-media").textContent = m ?? "–";
  $("#equipo-media").className = m ? `val-num nivel-${nivel(m)}` : "val-num";
  $("#equipo-cuenta").textContent = `${hechos} / ${P.length}`;
  const tengo = Object.values(coleccion.cartas).filter((n) => n > 0).length;
  let aviso = "";
  if (!tengo) aviso = "Todavía no tenés cartas: abrí sobres para armar tu equipo.";
  else if (selEquipo !== null) aviso = `Tocá dónde mover a ${cartaDe(idEn(selEquipo)).n} (verde: en su posición · naranja/rojo: fuera de posición), o tocalo de nuevo para cambiarlo.`;
  else if (hechos) aviso = "Tocá un jugador para moverlo, cambiarlo o sacarlo.";
  else aviso = "Tocá un puesto para elegir una carta de tu colección.";
  $("#equipo-aviso").textContent = aviso;
  if (selEquipo !== null) {
    const b = document.createElement("button");
    b.className = "btn chico btn-sacar";
    b.id = "btn-sacar-sel";
    b.textContent = `✕ Sacar a ${apellido(cartaDe(idEn(selEquipo)).n)}`;
    b.onclick = () => sacarDelEquipo(selEquipo);
    $("#equipo-aviso").append(" ", b);
  }
}

function tocarPuestoEquipo(i) {
  if (selEquipo === null) {
    if (idEn(i)) selEquipo = i;
    else return abrirSelector(i);
  } else if (selEquipo === i) {
    selEquipo = null;
    return abrirSelector(i);
  } else if (puedeMover(selEquipo, i)) {
    const a = idEn(selEquipo), b = idEn(i);
    ponerEn(selEquipo, b);
    ponerEn(i, a);
    selEquipo = null;
    guardarEquipo();
  } else {
    selEquipo = idEn(i) ? i : null;
  }
  dibujarEquipo();
}

function cambiarFormacion(nueva) {
  // Reubica a los titulares en la nueva formación: primero en su mismo puesto, después donde
  // estén en su posición, después en puestos parecidos y por último donde haya lugar.
  const viejos = FORMACIONES[equipo.formacion].map(([rol], i) => ({ rol, id: equipo.titulares[i] })).filter((x) => x.id);
  const nuevos = FORMACIONES[nueva].map(([rol]) => ({ rol, id: null }));
  const ubicar = (cond) => viejos.forEach((v) => {
    if (v.ok) return;
    const c = cartaDe(v.id);
    const k = nuevos.findIndex((n) => !n.id && cond(c, v, n));
    if (k >= 0) { nuevos[k].id = v.id; v.ok = true; }
  });
  ubicar((c, v, n) => v.rol === n.rol);
  ubicar((c, v, n) => aptitud(c, n.rol) === 0);
  ubicar((c, v, n) => aptitud(c, n.rol) === 1);
  ubicar(() => true);
  equipo.formacion = nueva;
  equipo.titulares = nuevos.map((n) => n.id);
  selEquipo = null;
  guardarEquipo();
  dibujarEquipo();
}

// ---------- elegir carta para un puesto ----------
function abrirSelector(i) {
  puestoEditando = i;
  filtroEquipo = { texto: "", pos: "", limite: 60 };
  $("#selector-texto").value = "";
  $("#selector-pos").value = "";
  const p = puestosEquipo()[i];
  $("#selector-titulo").textContent = p.grupo === "titular" ? `Elegí tu ${p.rol}` : "Elegí un suplente";
  $("#selector-pos").hidden = false;
  $("#btn-quitar").hidden = !p.id;
  dibujarSelector();
  $("#selector").classList.add("abierto");
}

function dibujarSelector() {
  const i = puestoEditando;
  const p = puestosEquipo()[i];
  const texto = filtroEquipo.texto.trim().toLowerCase();
  const lista = CARTAS.filter((c) => {
    if (!(coleccion.cartas[c.id] > 0)) return false;
    if (filtroEquipo.pos && lineaDe(c) !== filtroEquipo.pos) return false;
    if (texto && !c.n.toLowerCase().includes(texto) && String(c.anio) !== texto) return false;
    return true;
  }).sort((a, b) => aptEquipo(a, p) - aptEquipo(b, p) || valEquipo(b, p) - valEquipo(a, p) || a.n.localeCompare(b.n));

  const cont = $("#selector-cartas");
  if (!lista.length) {
    cont.innerHTML = `<p class="album-vacio">${
      Object.keys(coleccion.cartas).length ? "No tenés cartas para este puesto todavía. ¡Abrí más sobres!" : "Tu colección está vacía. ¡Abrí sobres primero!"
    }</p>`;
    $("#btn-mas-selector").hidden = true;
    return;
  }
  cont.innerHTML = lista.slice(0, filtroEquipo.limite).map((c) => {
    const actual = c.id === p.id;
    const ocupado = !actual && personaEnEquipo(c, i);
    const html = cartaHTML(c, p.grupo === "titular" ? p.rol : null).replace(`src="${LOGO}"`, "");
    const marca = actual ? `<span class="etiqueta-repe">ELEGIDA</span>` : ocupado ? `<span class="etiqueta-repe">EN EL EQUIPO</span>` : "";
    return `<button class="carta chica elegible nivel-${nivelCarta(c)}${ocupado ? " ocupada" : ""}${actual ? " actual" : ""}" data-id="${esc(c.id)}"${ocupado ? " disabled" : ""}>${html}${marca}</button>`;
  }).join("");
  cont.querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll(".elegible:not(.ocupada)").forEach((b) => (b.onclick = () => elegirCartaEquipo(b.dataset.id)));
  const resto = lista.length - filtroEquipo.limite;
  $("#btn-mas-selector").hidden = resto <= 0;
  $("#btn-mas-selector").textContent = `Mostrar más (${resto})`;
}

function elegirCartaEquipo(id) {
  ponerEn(puestoEditando, id);
  guardarEquipo();
  cerrarSelector();
}

function cerrarSelector() {
  $("#selector").classList.remove("abierto");
  puestoEditando = null;
  dibujarEquipo();
}

function textoEquipo() {
  const P = puestosEquipo();
  const linea = (p) => {
    const c = cartaDe(p.id);
    const rol = p.grupo === "titular" ? p.rol : c ? c.q[0] : "SUP";
    return c ? `${rol} - ${c.n} (${c.anio}) ${valEquipo(c, p)}${aptEquipo(c, p) ? " (!)" : ""}` : `${rol} - (vacío)`;
  };
  return `Mi equipo Draft Canalla ${equipo.formacion} · Media ${mediaEquipo() ?? "–"}\n\nTITULARES\n${P.filter((p) => p.grupo === "titular").map(linea).join("\n")}\n\nSUPLENTES\n${P.filter((p) => p.grupo === "suplente").map(linea).join("\n")}`;
}

// ---------- eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-equipo").onclick = abrirEquipo;
  $("#btn-equipo-sobres").onclick = abrirEquipo;
  $("#btn-equipo-a-sobres").onclick = abrirPantallaSobres;
  $("#btn-equipo-a-coleccion").onclick = abrirColeccion;
  $("#btn-sobres-a-equipo").onclick = abrirEquipo;
  $("#equipo-formacion").onchange = (e) => cambiarFormacion(e.target.value);
  $("#selector-cerrar").onclick = cerrarSelector;
  $("#selector").onclick = (e) => e.target.id === "selector" && cerrarSelector();
  $("#btn-quitar").onclick = () => { ponerEn(puestoEditando, null); guardarEquipo(); cerrarSelector(); };
  $("#selector-texto").oninput = (e) => { filtroEquipo.texto = e.target.value; filtroEquipo.limite = 60; dibujarSelector(); };
  $("#selector-pos").oninput = (e) => { filtroEquipo.pos = e.target.value; filtroEquipo.limite = 60; dibujarSelector(); };
  $("#btn-mas-selector").onclick = () => { filtroEquipo.limite += 120; dibujarSelector(); };
  $("#btn-vaciar-equipo").onclick = async () => {
    if (!(await confirmar("Las cartas siguen en tu colección.", { titulo: "¿Sacar a todos los jugadores del equipo?", si: "Vaciar", peligro: true }))) return;
    equipo.titulares = equipo.titulares.map(() => null);
    equipo.suplentes = equipo.suplentes.map(() => null);
    selEquipo = null;
    guardarEquipo();
    dibujarEquipo();
  };
  $("#btn-copiar-equipo").onclick = async () => {
    try { await navigator.clipboard.writeText(textoEquipo()); $("#btn-copiar-equipo").textContent = "¡Copiado!"; }
    catch (e) { mostrarParaCopiar("Copiá tu equipo", textoEquipo()); }
    setTimeout(() => ($("#btn-copiar-equipo").textContent = "Copiar equipo"), 1500);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("#selector").classList.contains("abierto")) cerrarSelector();
    else if (selEquipo !== null && $("#pantalla-equipo").classList.contains("activa")) { selEquipo = null; dibujarEquipo(); }
  });
});
