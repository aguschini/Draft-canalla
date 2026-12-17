// ===================== CLÁSICO ROSARINO =====================
// Tu equipo del Squad Builder contra un Newell's histórico. Un clásico por hora.
// Premio: ganar = 2 sobres · empatar = 1 sobre.

const CLAVE_CLASICO = "draftCanalla.clasico.v1";
const MS_ENTRE_CLASICOS = 60 * 60 * 1000;
const PREMIO_CLASICO = { G: 2, E: 1, P: 0 };

// ovr en la escala de la media del equipo (como los playoffs, pero un poco más difíciles)
const NEWELLS = [
  { n: "Newell's", a: 1974, ovr: 78, f: ["Obberti", "Zanabria", "Santamaría", "Capurro", "Rocha"] },
  { n: "Newell's", a: 1988, ovr: 80, f: ["Balbo", "Almirón", "Alfaro", "Rossi", "Martino"] },
  { n: "Newell's", a: 1991, ovr: 79, f: ["Zamora", "Martino", "Berizzo", "Pochettino", "Gamboa"] },
  { n: "Newell's", a: 2013, ovr: 79, f: ["Scocco", "Maxi Rodríguez", "Bernardi", "Heinze"] },
].map((r) => ({ ...r, ovr: r.ovr + 1 })); // 15-dic-2026: rivales +1

let clasico = cargarClasico();
let relojClasico = null;

function cargarClasico() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CLAVE_CLASICO)); } catch (e) {}
  return { G: 0, E: 0, P: 0, ultimo: 0, rival: null, ...(d || {}) };
}
function guardarClasico() {
  try { localStorage.setItem(CLAVE_CLASICO, JSON.stringify(clasico)); } catch (e) {}
}

const msProximoClasico = () => Math.max(0, clasico.ultimo + MS_ENTRE_CLASICOS - Date.now());

function rivalClasico() {
  if (clasico.rival == null || !NEWELLS[clasico.rival]) clasico.rival = Math.floor(Math.random() * NEWELLS.length);
  return NEWELLS[clasico.rival];
}

function abrirClasico() {
  limpiarEquipo();
  mostrarPantalla("pantalla-clasico");
  dibujarClasico();
  clearInterval(relojClasico);
  relojClasico = setInterval(() => {
    if (!$("#pantalla-clasico").classList.contains("activa")) return clearInterval(relojClasico);
    dibujarClasico();
  }, 1000);
}

function dibujarClasico() {
  const titulares = equipo.titulares.filter(Boolean).length;
  const media = mediaEquipo();
  const qc = quimicaClub();
  const r = rivalClasico();
  $("#clasico-historial").innerHTML = `Historial: <b>${clasico.G}</b> ganados · <b>${clasico.E}</b> empatados · <b>${clasico.P}</b> perdidos`;
  $("#clasico-tuyo").innerHTML = `<span class="escudito grande" style="--c1:#0a3a8c;--c2:#ffd200"><img src="${LOGO}" alt=""></span>
    <b>Tu Central</b><span class="val-num ${media ? `nivel-${nivel(media)}` : ""}">${media ?? "–"}</span><small>${equipo.formacion} · ${titulares}/11 titulares<br>${textoQuimica(qc)}</small>`;
  $("#clasico-rival").innerHTML = `<span class="escudito grande" style="--c1:#d71920;--c2:#111111"></span>
    <b>${r.n} ${r.a}</b><span class="val-num nivel-${nivel(r.ovr)}">${r.ovr}</span><small>${esc(r.f.slice(0, 3).join(", "))}</small>`;
  const espera = msProximoClasico();
  const btn = $("#btn-jugar-clasico");
  let aviso = "";
  if (titulares < 11) aviso = "Completá los 11 titulares en el Squad Builder para jugar el clásico.";
  else if (espera > 0) aviso = `Próximo clásico en ${mmss(espera)}`;
  else aviso = `Premio: ganar ${PREMIO_CLASICO.G} sobres · empatar ${PREMIO_CLASICO.E} sobre`;
  $("#clasico-aviso").textContent = aviso;
  btn.disabled = titulares < 11 || espera > 0;
  $("#btn-clasico-equipo").hidden = titulares >= 11;
}

function goleadorEquipo() {
  const PESO = { DC: 5, EI: 3.5, ED: 3.5, MCO: 3, MI: 2, MD: 2, MC: 1.4, MCD: 0.7, LI: 0.6, LD: 0.6, CAI: 0.7, CAD: 0.7, DFC: 0.5, POR: 0 };
  const tit = puestosEquipo().filter((p) => p.grupo === "titular" && p.id);
  const pesos = tit.map((p) => (PESO[p.rol] ?? 1) * (valEquipo(cartaDe(p.id), p) / 70) ** 2);
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < tit.length; i++) if ((r -= pesos[i]) < 0) return apellido(cartaDe(tit[i].id).n);
  return apellido(cartaDe(tit[0].id).n);
}

function jugarClasico() {
  if (equipo.titulares.filter(Boolean).length < 11 || msProximoClasico() > 0) return;
  const r = rivalClasico();
  const tuyo = equipoDelClub();
  const rival = { n: `${r.n} ${r.a}`, c: `${r.n} '${String(r.a).slice(2)}`, ovr: r.ovr, col: ["#d71920", "#111111"], f: r.f };
  const partido = jugarPartidoLiga({ a: tuyo, b: rival });
  const { ga, gb, golesA, golesB } = partido;
  const res = ga > gb ? "G" : ga === gb ? "E" : "P";
  registrarEvento("partido", { modo: "clasico", gano: res === "G", marcados: ga, recibidos: gb, titulares: titularesClub(), quimica: quimicaClub().total });
  clasico[res]++;
  clasico.ultimo = Date.now();
  clasico.rival = null; // el próximo clásico es contra otro Newell's al azar
  guardarClasico();
  const premio = PREMIO_CLASICO[res];
  if (premio) regalarSobres(premio);
  registrarEvento("clasico", { res });
  if (typeof marcarSemanaClasico === "function") marcarSemanaClasico(); // los Héroes del clásico salen más por 24 h
  dibujarClasico();
  relatarPartido(partido, "Clásico rosarino").then(() => mostrarResultadoClasico({ tuyo, rival, ga, gb, golesA, golesB, res, premio }));
}

function mostrarResultadoClasico(m) {
  const linea = (lista) => lista.map((g) => `<li>${g.min}' ${esc(g.quien)}</li>`).join("") || "<li class='sin-goles'>—</li>";
  const titulo = { G: "¡GANASTE EL CLÁSICO!", E: "Empate", P: "Perdiste el clásico" }[m.res];
  $("#resultado-caja").innerHTML = `
    <p class="resultado-ronda">Clásico rosarino</p>
    <h2 class="${m.res === "G" ? "gano" : "perdio"}">${titulo}</h2>
    <div class="marcador">
      <div class="marcador-equipo">${escudoMini(m.tuyo)}<span>Tu Central</span></div>
      <div class="marcador-goles">${m.ga} - ${m.gb}</div>
      <div class="marcador-equipo">${escudoMini(m.rival)}<span>${esc(m.rival.c)}</span></div>
    </div>
    <div class="goleadores"><ul>${linea(m.golesA)}</ul><ul>${linea(m.golesB)}</ul></div>
    ${m.premio ? `<p class="premio-final">🎁 Premio: ${m.premio} ${m.premio === 1 ? "sobre" : "sobres"}</p>` : ""}
    <div class="acciones"><button class="btn" id="btn-resultado-ok">Cerrar</button>${m.premio ? `<button class="btn principal" id="btn-resultado-sobres">Abrir sobres</button>` : ""}</div>`;
  $("#resultado-caja").querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
  $("#btn-resultado-ok").onclick = () => { $("#resultado").classList.remove("abierto"); if (typeof mostrarEvolucionPendiente === "function") mostrarEvolucionPendiente(); };
  if ($("#btn-resultado-sobres")) $("#btn-resultado-sobres").onclick = () => { $("#resultado").classList.remove("abierto"); abrirPantallaSobres(); };
  $("#resultado").classList.add("abierto");
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-clasico").onclick = abrirClasico;
  $("#btn-jugar-clasico").onclick = jugarClasico;
  $("#btn-clasico-equipo").onclick = abrirEquipo;
});
