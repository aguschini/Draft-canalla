// ===================== ELEGÍ 1 DE 3 =====================
// Premios donde te muestran 3 cartas y te quedás con una. Salen en la tienda (caros), en SBC y en el Modo Historia.
// Si cerrás el juego antes de elegir, el pick queda guardado y te lo vuelve a ofrecer.

const CLAVE_PICKS = "draftCanalla.picks.v1";

// tipo -> nombre y cómo se arman las 3 opciones
const PICKS = {
  "pick-heroe": { nombre: "Elegí 1 de 3 Héroes", lista: () => CARTAS_HEROE },
  "pick-promo": { nombre: "Elegí 1 de 3 Promos", sortear: () => sortearPromo() },
  "pick-icono": { nombre: "Elegí 1 de 3 Íconos", sortear: () => sortearIcono() },
  "pick-campeon": { nombre: "Elegí 1 de 3 Campeones", lista: () => CARTAS_PROMO.filter((c) => c.promo === "campeon") },
  "pick-momento": { nombre: "Elegí 1 de 3 Momentos", lista: () => CARTAS_PROMO.filter((c) => c.promo === "momento") },
  "pick-tots": { nombre: "Elegí 1 de 3 TOTS 84+", lista: () => CARTAS_PROMO.filter((c) => c.promo === "tots" && c.val >= 84) },
  "pick-oro86": { nombre: "Elegí 1 de 3 Oros 86+", lista: () => CARTAS.filter((c) => !esEspecial(c) && c.val >= 86) },
};

const esPick = (tipo) => typeof tipo === "string" && (tipo in PICKS || tipo.startsWith("pick-ids:"));
const nombrePick = (tipo) => (PICKS[tipo] ? PICKS[tipo].nombre : tipo.startsWith("pick-ids:") ? `Elegí 1 de 3 (${tipo.slice(9).split(",").map((id) => (CARTA_POR_ID[id] ? CARTA_POR_ID[id].n.split(" ").pop() : "?")).join(", ")})` : "Elegí 1 de 3");

// 3 opciones de personas distintas (y, si se puede, que no tengas)
function opcionesPick(tipo) {
  if (tipo.startsWith("pick-ids:")) return tipo.slice(9).split(",").map((id) => CARTA_POR_ID[id]).filter(Boolean).slice(0, 3);
  const P = PICKS[tipo];
  const out = [];
  const personas = new Set();
  for (let intento = 0; out.length < 3 && intento < 200; intento++) {
    const lista = P.lista ? P.lista() : null;
    const c = lista ? lista[Math.floor(Math.random() * lista.length)] : P.sortear();
    if (!c || personas.has(persona(c))) continue;
    // las primeras vueltas evita las que ya tenés
    if (intento < 60 && (coleccion.cartas[c.id] || 0) > 0) continue;
    personas.add(persona(c));
    out.push(c);
  }
  return out;
}

function leerPicks() { try { return JSON.parse(localStorage.getItem(CLAVE_PICKS)) || []; } catch (e) { return []; } }
function guardarPicks(l) { try { localStorage.setItem(CLAVE_PICKS, JSON.stringify(l)); } catch (e) {} }

let alTerminarPick = null;

// Crea el pick, lo guarda como pendiente y lo muestra
function abrirPick(tipo, titulo, alCerrar, bloquear = false) {
  const ops = opcionesPick(tipo);
  const pendientes = leerPicks();
  pendientes.push({ tipo, titulo: titulo || nombrePick(tipo), ids: ops.map((c) => c.id), bloquear });
  guardarPicks(pendientes);
  alTerminarPick = alCerrar || null;
  mostrarPickPendiente();
}

function mostrarPickPendiente() {
  const p = leerPicks()[0];
  if (!p) return false;
  const ops = p.ids.map((id) => CARTA_POR_ID[id]).filter(Boolean);
  $("#pick-titulo").textContent = p.titulo;
  $("#pick-cartas").innerHTML = ops.map((c) => `<button class="pick-opcion" data-id="${esc(c.id)}">
      <div class="carta nivel-${nivelCarta(c)}">${cartaHTML(c)}</div>
      <span class="pick-tengo">${(coleccion.cartas[c.id] || 0) > 0 ? "Ya la tenés" : "✨ Nueva"}</span></button>`).join("");
  $("#pick-cartas").querySelectorAll("img.carta-escudo").forEach((img) => (img.src = LOGO));
  $("#pick-cartas").querySelectorAll(".pick-opcion").forEach((b) => (b.onclick = async () => {
    const c = CARTA_POR_ID[b.dataset.id];
    if (!(await confirmar(`${c.n} · ${c.val}${c.promo ? ` · ${PROMOS[c.promo].nombre}` : c.icono ? ` · Ícono ${c.version}` : c.heroe ? " · Héroe" : ""}`, { titulo: "¿Te quedás con esta carta?", si: "Elegir" }))) return;
    elegirPick(c);
  }));
  $("#modal-pick").classList.add("abierto");
  return true;
}

function elegirPick(c) {
  const pendientes = leerPicks();
  const p = pendientes.shift();
  guardarPicks(pendientes);
  $("#modal-pick").classList.remove("abierto");
  premioBloqueado = !!(p && p.bloquear);
  let dadas;
  try { dadas = sumarALaColeccion([c]); } finally { premioBloqueado = false; }
  registrarEvento("pick", { id: c.id });
  const despues = alTerminarPick;
  alTerminarPick = null;
  alCerrarApertura = () => { if (!mostrarPickPendiente() && despues) despues(); };
  mostrarApertura(dadas, p ? p.titulo : "Elegí 1 de 3");
}

// Entrega cualquier premio: los "Elegí 1 de 3" abren la elección; el resto, la apertura de sobre
// opciones.bloquear: las cartas quedan marcadas como no tradeables (premios del Modo Historia y de objetivos)
function entregarPremio(tipo, titulo, alCerrar, opciones = {}) {
  if (esPick(tipo)) return abrirPick(tipo, titulo, alCerrar, !!opciones.bloquear);
  premioBloqueado = !!opciones.bloquear;
  let cartas;
  try { cartas = sumarALaColeccion(generarPremio(tipo)); } finally { premioBloqueado = false; }
  alCerrarApertura = alCerrar || null;
  mostrarApertura(cartas, titulo);
}

// si quedó un pick sin elegir (se cerró el juego), se ofrece de nuevo al entrar
document.addEventListener("DOMContentLoaded", () => setTimeout(() => leerPicks().length && mostrarPickPendiente(), 700));
