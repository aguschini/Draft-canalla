// ===================== QUÍMICA =====================
// Cada titular suma de 0 a 3 puntos de química (máximo 33 en el equipo):
//   +1 si juega en una de sus posiciones naturales (fuera de posición "roja" = 0 puntos en total)
//   +1 si comparte temporada con otro titular (jugaron juntos en Central ese año)
//   +1 si hay al menos 2 titulares más de la misma década
// Íconos y héroes (como en el FIFA): química 3 asegurada (salvo fuera de posición "roja") y cuentan doble
// para la década de sus compañeros: con un ícono o héroe de tu década ya tenés el punto de época.
// Las cartas de promo tienen asegurado el punto de "leyenda" (+1) aunque no coincidan con nadie.
// La química suma fuerza para los partidos (no cambia la media que ves): 14+ → +1 · 22+ → +2 · 30+ → +3.

const decada = (anio) => Math.floor(anio / 10) * 10;

const esLeyenda = (c) => !!(c && (c.icono || c.heroe));

function quimicaJugador(c, rol, otros) {
  const apt = aptitud(c, rol);
  if (apt === 2) return 0;
  if (esLeyenda(c)) return 3;
  let pts = apt === 0 ? 1 : 0;
  const juntos = otros.some((o) => o.anio === c.anio && persona(o) !== persona(c));
  const epoca = otros.filter((o) => decada(o.anio) === decada(c.anio)).reduce((s, o) => s + (esLeyenda(o) ? 2 : 1), 0) >= 2;
  if (juntos) pts++;
  if (epoca) pts++;
  if (esEspecial(c) && pts < 3 && !(juntos && epoca)) pts++;
  return Math.min(3, pts);
}

// titulares: [{c, rol}] (solo los que tienen carta)
function quimicaEquipo(titulares) {
  const cartas = titulares.map((t) => t.c);
  const porJugador = titulares.map((t, i) => quimicaJugador(t.c, t.rol, cartas.filter((_, k) => k !== i)));
  const total = porJugador.reduce((a, b) => a + b, 0);
  return { total, porJugador, bonus: bonusQuimica(total) };
}

const bonusQuimica = (q) => (q >= 30 ? 3 : q >= 22 ? 2 : q >= 14 ? 1 : 0);

function puntosQuimicaHTML(pts) {
  return `<span class="quimica q-${pts}" title="Química ${pts}/3">${"◆".repeat(pts)}${"◇".repeat(3 - pts)}</span>`;
}

function textoQuimica(q) {
  return `Química <b>${q.total}</b>/33${q.bonus ? ` <span class="bonus-q">+${q.bonus}</span>` : ""}`;
}

// ---------- draft ----------
function quimicaDraft() {
  const tit = estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => ({ c: p.jugador, rol: p.rol }));
  return quimicaEquipo(tit);
}
// Fuerza para los partidos = media + bonus de química
const fuerzaDraft = () => (valoracionEquipo() || 0) + quimicaDraft().bonus;

// ---------- Squad Builder ----------
function quimicaClub() {
  const tit = puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => ({ c: cartaDe(p.id), rol: p.rol }));
  return quimicaEquipo(tit);
}
const fuerzaClub = () => (mediaEquipo() || 0) + quimicaClub().bonus;

// Ventana que explica la química (se abre tocando "Química x/33" en el draft)
document.addEventListener("DOMContentLoaded", () => {
  $("#quimica-draft").onclick = () => $("#modal-quimica").classList.add("abierto");
  $("#quimica-cerrar").onclick = () => $("#modal-quimica").classList.remove("abierto");
  $("#modal-quimica").onclick = (e) => e.target.id === "modal-quimica" && $("#modal-quimica").classList.remove("abierto");
});
