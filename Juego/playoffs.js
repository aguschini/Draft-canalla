// ===================== PLAYOFFS CONTRA EQUIPOS HISTÓRICOS =====================
// Al terminar el draft, tu equipo juega un cuadro de 16 desde octavos de final contra
// 15 equipos históricos del fútbol argentino elegidos al azar. Partido único y, si hay
// empate, penales. La fuerza de tu equipo es la valoración del draft (titulares + suplentes).

// ovr: en la misma escala que la valoración del equipo del draft (un buen draft ronda 74-78).
// (dic-2026: todos los rivales +1, porque los drafts traen más especiales)
// Con 75 salís campeón ~4% de las veces; con 77, ~8%; con 79, ~18%; con 82, ~38% (15-dic-2026, rivales +1 otra vez).
// figuras: jugadores que pueden aparecer en el marcador cuando ese equipo hace un gol
const EQUIPOS_HISTORICOS = [
  { n: "Boca Juniors", a: 2000, c: "Boca '00", s: "CABJ", ovr: 79, col: ["#0b3d91", "#f5c400"], f: ["Palermo", "Riquelme", "Guillermo Barros Schelotto", "Bermúdez"] },
  { n: "Boca Juniors", a: 2003, c: "Boca '03", s: "CABJ", ovr: 78, col: ["#0b3d91", "#f5c400"], f: ["Tevez", "Marcelo Delgado", "Schiavi", "Battaglia"] },
  { n: "Boca Juniors", a: 2007, c: "Boca '07", s: "CABJ", ovr: 78, col: ["#0b3d91", "#f5c400"], f: ["Riquelme", "Palermo", "Palacio", "Banega"] },
  { n: "River Plate", a: 1986, c: "River '86", s: "CARP", ovr: 79, col: ["#ffffff", "#d3121b"], f: ["Alzamendi", "Norberto Alonso", "Funes", "Ruggeri"] },
  { n: "River Plate", a: 1996, c: "River '96", s: "CARP", ovr: 79, col: ["#ffffff", "#d3121b"], f: ["Francescoli", "Crespo", "Ortega", "Gallardo"] },
  { n: "River Plate", a: 2015, c: "River '15", s: "CARP", ovr: 77, col: ["#ffffff", "#d3121b"], f: ["Alario", "Mora", "Carlos Sánchez", "Kranevitter"] },
  { n: "River Plate", a: 2018, c: "River '18", s: "CARP", ovr: 78, col: ["#ffffff", "#d3121b"], f: ["Pity Martínez", "Pratto", "Quintero", "Borré"] },
  { n: "Vélez Sarsfield", a: 1994, c: "Vélez '94", s: "CAVS", ovr: 78, col: ["#ffffff", "#1d4fa3"], f: ["Turu Flores", "Asad", "Chilavert", "Trotta"] },
  { n: "Vélez Sarsfield", a: 2011, c: "Vélez '11", s: "CAVS", ovr: 75, col: ["#ffffff", "#1d4fa3"], f: ["Santiago Silva", "Juan Manuel Martínez", "Moralez", "Augusto Fernández"] },
  { n: "Estudiantes", a: 1968, c: "Estud. '68", s: "EDLP", ovr: 76, col: ["#d71920", "#ffffff"], f: ["Conigliaro", "Juan Ramón Verón", "Bilardo", "Madero"] },
  { n: "Estudiantes", a: 2006, c: "Estud. '06", s: "EDLP", ovr: 73, col: ["#d71920", "#ffffff"], f: ["Pavone", "Juan Sebastián Verón", "José Sosa", "Calderón"] },
  { n: "Estudiantes", a: 2009, c: "Estud. '09", s: "EDLP", ovr: 77, col: ["#d71920", "#ffffff"], f: ["Boselli", "Juan Sebastián Verón", "Leandro Benítez", "Desábato"] },
  { n: "Independiente", a: 1973, c: "Indep. '73", s: "CAI", ovr: 76, col: ["#d71920", "#d71920"], f: ["Bochini", "Bertoni", "Pastoriza"] },
  { n: "Independiente", a: 1984, c: "Indep. '84", s: "CAI", ovr: 78, col: ["#d71920", "#d71920"], f: ["Bochini", "Burruchaga", "Percudani", "Marangoni"] },
  { n: "Independiente", a: 2017, c: "Indep. '17", s: "CAI", ovr: 74, col: ["#d71920", "#d71920"], f: ["Gigliotti", "Meza", "Barco"] },
  { n: "Racing Club", a: 1967, c: "Racing '67", s: "RAC", ovr: 76, col: ["#6cb4e4", "#ffffff"], f: ["Cárdenas", "Raffo", "Perfumo"] },
  { n: "Racing Club", a: 2001, c: "Racing '01", s: "RAC", ovr: 72, col: ["#6cb4e4", "#ffffff"], f: ["Diego Milito", "Chatruc", "Bastía"] },
  { n: "Racing Club", a: 2014, c: "Racing '14", s: "RAC", ovr: 73, col: ["#6cb4e4", "#ffffff"], f: ["Diego Milito", "Bou", "Hauche"] },
  { n: "Racing Club", a: 2019, c: "Racing '19", s: "RAC", ovr: 74, col: ["#6cb4e4", "#ffffff"], f: ["Lisandro López", "Cvitanich", "Zaracho"] },
  { n: "San Lorenzo", a: 2014, c: "S. Lorenzo '14", s: "CASLA", ovr: 75, col: ["#1d2d6b", "#c8102e"], f: ["Cauteruccio", "Romagnoli", "Ortigoza", "Mercier"] },
  { n: "Lanús", a: 2017, c: "Lanús '17", s: "CAL", ovr: 74, col: ["#7a1f2b", "#7a1f2b"], f: ["Sand", "Lautaro Acosta", "Alejandro Silva"] },
  { n: "Newell's Old Boys", a: 1992, c: "Newell's '92", s: "NOB", ovr: 75, col: ["#d71920", "#111111"], f: ["Martino", "Berizzo", "Pochettino"] },
  { n: "Newell's Old Boys", a: 2013, c: "Newell's '13", s: "NOB", ovr: 74, col: ["#d71920", "#111111"], f: ["Scocco", "Maxi Rodríguez", "Bernardi", "Heinze"] },
  { n: "Argentinos Juniors", a: 1985, c: "Argentinos '85", s: "AAAJ", ovr: 76, col: ["#d71920", "#ffffff"], f: ["Borghi", "Batista", "Olguín"] },
  { n: "Huracán", a: 1973, c: "Huracán '73", s: "CAH", ovr: 76, col: ["#ffffff", "#d71920"], f: ["Houseman", "Babington", "Brindisi"] },
  { n: "Arsenal de Sarandí", a: 2007, c: "Arsenal '07", s: "ARS", ovr: 70, col: ["#6cb4e4", "#d71920"], f: ["José Luis Calderón", "Papu Gómez", "Yacuzzi"] },
  { n: "Banfield", a: 2009, c: "Banfield '09", s: "CAB", ovr: 71, col: ["#118c4f", "#ffffff"], f: ["Santiago Silva", "Erviti", "Lucchetti"] },
  { n: "Defensa y Justicia", a: 2020, c: "Defensa '20", s: "DyJ", ovr: 72, col: ["#118c4f", "#f5c400"], f: ["Braian Romero", "Pizzini", "Unsain"] },
  // agregados (dic-2026)
  { n: "Ferro Carril Oeste", a: 1982, c: "Ferro '82", s: "FCO", ovr: 74, col: ["#118c4f", "#ffffff"], f: ["Márcico", "Garré", "Cúper"] },
  { n: "San Lorenzo", a: 2007, c: "San Lorenzo '07", s: "CASLA", ovr: 74, col: ["#1d3a8c", "#d71920"], f: ["Bergessio", "Silvera", "Orión"] },
  { n: "Lanús", a: 2007, c: "Lanús '07", s: "CAL", ovr: 73, col: ["#7a1f2b", "#7a1f2b"], f: ["Sand", "Lautaro Acosta", "Valeri"] },
  { n: "Huracán", a: 2009, c: "Huracán '09", s: "CAH", ovr: 73, col: ["#ffffff", "#d71920"], f: ["Pastore", "Defederico", "Bolatti"] },
  { n: "Argentinos Juniors", a: 2010, c: "Argentinos '10", s: "AAAJ", ovr: 73, col: ["#d71920", "#ffffff"], f: ["Mercier", "Ortigoza", "Hauche"] },
  { n: "Colón", a: 2021, c: "Colón '21", s: "CAC", ovr: 73, col: ["#d71920", "#111111"], f: ["Pulga Rodríguez", "Bernardi", "Farías"] },
  { n: "Vélez Sarsfield", a: 2024, c: "Vélez '24", s: "CAVS", ovr: 75, col: ["#ffffff", "#1d4fa3"], f: ["Braian Romero", "Claudio Aquino", "Thiago Fernández"] },
  { n: "Estudiantes", a: 2024, c: "Estudiantes '24", s: "EDLP", ovr: 75, col: ["#d71920", "#ffffff"], f: ["Guido Carrillo", "José Sosa", "Enzo Pérez"] },
  // agregados (15-dic-2026). noLib: no jugaron (ni ganaron) la Libertadores de ese año, no entran a la Copa
  { n: "Boca Juniors", a: 1978, c: "Boca '78", s: "CABJ", ovr: 77, col: ["#0b3d91", "#f5c400"], f: ["Mastrángelo", "Mouzo", "Gatti", "Suñé"] },
  { n: "River Plate", a: 1997, c: "River '97", s: "CARP", ovr: 79, col: ["#ffffff", "#d3121b"], f: ["Salas", "Francescoli", "Gallardo", "Ortega"], noLib: true },
  { n: "River Plate", a: 2023, c: "River '23", s: "CARP", ovr: 75, col: ["#ffffff", "#d3121b"], f: ["Borja", "Nacho Fernández", "Solari"], noLib: true },
  { n: "Independiente", a: 1994, c: "Indep. '94", s: "CAI", ovr: 75, col: ["#d71920", "#d71920"], f: ["Rambert", "Gustavo López", "Garnero"], noLib: true },
  { n: "Estudiantes", a: 1982, c: "Estud. '82", s: "EDLP", ovr: 75, col: ["#d71920", "#ffffff"], f: ["Sabella", "Trobbiani", "Ponce"], noLib: true },
  { n: "Vélez Sarsfield", a: 2005, c: "Vélez '05", s: "CAVS", ovr: 74, col: ["#ffffff", "#1d4fa3"], f: ["Zárate", "Castromán", "Somoza"], noLib: true },
  { n: "Lanús", a: 2016, c: "Lanús '16", s: "CAL", ovr: 74, col: ["#7a1f2b", "#7a1f2b"], f: ["Sand", "Lautaro Acosta", "Román Martínez"] },
  { n: "Racing Club", a: 2024, c: "Racing '24", s: "RAC", ovr: 76, col: ["#6cb4e4", "#ffffff"], f: ["Maravilla Martínez", "Juanfer Quintero", "Maxi Salas"] },
  { n: "Platense", a: 2025, c: "Platense '25", s: "CAP", ovr: 72, col: ["#ffffff", "#6b3a1f"], f: ["Ignacio Schor", "Vicente Taborda", "Mainero"] },
].map((e) => ({ ...e, ovr: e.ovr + 1 })); // 15-dic-2026: todos los rivales +1 otra vez

// Abreviatura para pantallas chicas (ej. "BOC '00")
const SIGLA_CLUB = { "Boca Juniors": "BOC", "River Plate": "RIV", "Vélez Sarsfield": "VEL", "Estudiantes": "EST",
  "Independiente": "IND", "Racing Club": "RAC", "San Lorenzo": "SLO", "Lanús": "LAN", "Newell's Old Boys": "NOB",
  "Argentinos Juniors": "ARG", "Huracán": "HUR", "Arsenal de Sarandí": "ARS", "Banfield": "BAN", "Defensa y Justicia": "DYJ",
  "Ferro Carril Oeste": "FER", "Colón": "COL", "Platense": "PLA" };
const mini = (e) => (e.usuario ? "VOS" : `${SIGLA_CLUB[e.n] || e.s} '${String(e.a).slice(2)}`);

const RONDAS = ["Octavos de final", "Cuartos de final", "Semifinal", "Final"];
const CLAVE_PALMARES = "draftCanalla.palmares.v1";
const SOBRES_POR_TITULO = 3;
// Monedas según hasta dónde llegaste: quedar en octavos, cuartos, semis, perder la final, salir campeón
const MONEDAS_PLAYOFFS = [150, 300, 600, 1000, 2000];

// Variantes de los playoffs: algunas piden requisitos al draft y pagan más (t = los 11 titulares del draft)
const VARIANTES_PO = [
  { id: "clasica", nombre: "🏟️ Clásica", txt: "Sin requisitos.", mult: 1, sobres: 0 },
  { id: "comunes", nombre: "🥉 Solo comunes", txt: "Los 11 titulares sin íconos, héroes ni promos.", mult: 1.8, sobres: 1, req: (t) => t.every((c) => !esEspecial(c)) },
  { id: "tope", nombre: "📉 Media máxima 78", txt: "Tu equipo con 78 o menos de media.", mult: 1.5, sobres: 1, req: () => valoracionEquipo() <= 78 },
  { id: "pibes", nombre: "🌱 Los pibes", txt: "Al menos 6 titulares de 2018 en adelante.", mult: 1.3, sobres: 0, req: (t) => t.filter((c) => c.anio >= 2018).length >= 6 },
  { id: "viejos", nombre: "📼 Vieja escuela", txt: "Al menos 6 titulares de antes de 2010.", mult: 1.3, sobres: 0, req: (t) => t.filter((c) => c.anio < 2010).length >= 6 },
  { id: "quimica", nombre: "🧪 Química perfecta", txt: "Química 28 o más.", mult: 1.25, sobres: 0, req: () => quimicaDraft().total >= 28 },
  { id: "leyendas", nombre: "👑 Rivales legendarios", txt: "Sin requisitos, pero todos los rivales juegan con +4.", mult: 2, sobres: 2, rivales: 4 },
];
const varPO = () => VARIANTES_PO.find((v) => v.id === (estado.playoffs && estado.playoffs.variante)) || VARIANTES_PO[0];
const monedasPO = (r, v = varPO()) => Math.round((MONEDAS_PLAYOFFS[r] * v.mult) / 50) * 50;
const sobresPO = (v = varPO()) => SOBRES_POR_TITULO + (v.sobres || 0);
const titularesDraftLista = () => estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => p.jugador);

// ---------- simulación ----------
function poisson(lambda) {
  lambda = Math.min(lambda, 8);
  let k = 0, p = 1;
  const L = Math.exp(-lambda);
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
}

function goleadorUsuario() {
  // Más chances para los de arriba; según el puesto que ocupa en la cancha
  const PESO = { DC: 5, EI: 3.5, ED: 3.5, MCO: 3, MI: 2, MD: 2, MC: 1.4, MCD: 0.7, LI: 0.6, LD: 0.6, CAI: 0.7, CAD: 0.7, DFC: 0.5, POR: 0 };
  const tit = estado.puestos.filter((p) => p.grupo === "titular" && p.jugador);
  const pesos = tit.map((p) => (PESO[p.rol] ?? 1) * (valPuesto(p) / 70) ** 2);
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < tit.length; i++) if ((r -= pesos[i]) < 0) return apellido(tit[i].jugador.n);
  return apellido(tit[0].jugador.n);
}

function goleadorRival(eq) {
  const pesos = eq.f.map((_, i) => [4, 3, 2, 1.5][i] || 1);
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < eq.f.length; i++) if ((r -= pesos[i]) < 0) return eq.f[i];
  return eq.f[0];
}

function goles(eq, n) {
  const mins = new Set();
  while (mins.size < n) mins.add(1 + Math.floor(Math.random() * 90));
  return [...mins].sort((a, b) => a - b).map((m) => ({ min: m, quien: eq.goleador ? eq.goleador() : eq.usuario ? goleadorUsuario() : goleadorRival(eq) }));
}

function penales(a, b) {
  const p = (x, y) => Math.min(0.9, Math.max(0.6, 0.75 + (x.ovr - y.ovr) * 0.006));
  let ga = 0, gb = 0;
  for (let i = 0; i < 5; i++) { ga += Math.random() < p(a, b); gb += Math.random() < p(b, a); }
  while (ga === gb) { ga += Math.random() < p(a, b); gb += Math.random() < p(b, a); }
  return [ga, gb];
}

function jugarPartido(m) {
  const { a, b } = m;
  const la = 1.3 * Math.exp((a.ovr - b.ovr) / 12);
  const lb = 1.3 * Math.exp((b.ovr - a.ovr) / 12);
  m.ga = poisson(la);
  m.gb = poisson(lb);
  m.golesA = goles(a, m.ga);
  m.golesB = goles(b, m.gb);
  if (m.ga === m.gb) [m.pa, m.pb] = penales(a, b);
  m.ganador = m.ga > m.gb || (m.ga === m.gb && m.pa > m.pb) ? a : b;
  m.jugado = true;
}

// ---------- armado del cuadro ----------
function iniciarPlayoffs(variante = "clasica") {
  const v = VARIANTES_PO.find((x) => x.id === variante) || VARIANTES_PO[0];
  const tuyo = equipoDelDraft();
  const rivales = mezclar(EQUIPOS_HISTORICOS).slice(0, 15).map((e) => ({ ...e, ovr: e.ovr + (v.rivales || 0) }));
  const equipos = mezclar([tuyo, ...rivales]);
  const octavos = [];
  for (let i = 0; i < 16; i += 2) octavos.push({ a: equipos[i], b: equipos[i + 1] });
  estado.playoffs = { rondas: [octavos], ronda: 0, eliminado: false, terminado: false, campeon: null, ultimo: null, variante: v.id };
  abrirPlayoffs();
}

function partidoUsuario(ronda) {
  return (estado.playoffs.rondas[ronda] || []).find((m) => m.a.usuario || m.b.usuario);
}

function jugarRonda() {
  const po = estado.playoffs;
  const ronda = po.rondas[po.ronda];
  // Si cambiaste jugadores de lugar entre partidos, tu equipo juega con la valoración actual
  ronda.forEach((m) => [m.a, m.b].forEach((e) => { if (e.usuario && !po.eliminado) { const n = equipoDelDraft(); e.ovr = n.ovr; e.plantel = n.plantel; } }));
  ronda.forEach((m) => m.jugado || jugarPartido(m));
  const mio = ronda.find((m) => m.a.usuario || m.b.usuario);
  if (mio) {
    po.ultimo = mio;
    if (!mio.ganador.usuario) {
      po.eliminado = true;
      po.monedas = monedasPO(po.ronda);
      sumarMonedas(po.monedas);
      if (typeof registrarEvento === "function") registrarEvento("playoffs", { ronda: po.ronda, campeon: false });
    } else if (typeof registrarEvento === "function") registrarEvento("partidoGanado", {});
  }
  if (po.ronda === 3) {
    po.terminado = true;
    po.campeon = ronda[0].ganador;
    if (po.campeon.usuario) {
      sumarTitulo();
      regalarSobres(sobresPO());
      po.monedas = monedasPO(4);
      sumarMonedas(po.monedas);
      if (typeof registrarEvento === "function") registrarEvento("playoffs", { ronda: 4, campeon: true, media: valoracionEquipo() });
    }
  } else {
    const sig = [];
    for (let i = 0; i < ronda.length; i += 2) sig.push({ a: ronda[i].ganador, b: ronda[i + 1].ganador });
    po.rondas.push(sig);
    po.ronda++;
  }
  return mio;
}

function simularResto() {
  while (!estado.playoffs.terminado) jugarRonda();
  dibujarPlayoffs();
}

// ---------- palmarés (se guarda en el dispositivo) ----------
function leerPalmares() {
  try { return JSON.parse(localStorage.getItem(CLAVE_PALMARES)) || { titulos: 0, jugados: 0 }; } catch (e) { return { titulos: 0, jugados: 0 }; }
}
function sumarTitulo() {
  const p = leerPalmares();
  p.titulos++;
  try { localStorage.setItem(CLAVE_PALMARES, JSON.stringify(p)); } catch (e) {}
}
function sumarJugado() {
  const p = leerPalmares();
  p.jugados++;
  try { localStorage.setItem(CLAVE_PALMARES, JSON.stringify(p)); } catch (e) {}
}

// ---------- dibujo ----------
function escudoMini(e) {
  const [c1, c2] = e.col;
  return `<span class="escudito" style="--c1:${c1};--c2:${c2}">${e.usuario ? `<img src="${LOGO}" alt="">` : ""}</span>`;
}

function filaEquipo(e, m, lado) {
  const g = m && m.jugado ? (lado === "a" ? m.ga : m.gb) : "";
  const pen = m && m.jugado && m.pa != null ? `<sup>(${lado === "a" ? m.pa : m.pb})</sup>` : "";
  const gano = m && m.jugado && m.ganador === e;
  const perdio = m && m.jugado && m.ganador !== e;
  return `<div class="cuadro-equipo${e.usuario ? " tuyo" : ""}${gano ? " gano" : ""}${perdio ? " perdio" : ""}" title="${esc(e.n)} ${e.a} · ${e.ovr}">
    ${escudoMini(e)}
    <span class="cuadro-nombre"><span class="largo">${esc(e.usuario ? "Tu equipo" : `${e.n} ${e.a}`)}</span><span class="corto">${esc(mini(e))}</span></span>
    <span class="cuadro-ovr">${e.ovr}</span>
    <span class="cuadro-gol">${g}${pen}</span>
  </div>`;
}

function dibujarPlayoffs() {
  const po = estado.playoffs;
  const cols = RONDAS.map((nombre, r) => {
    const partidos = po.rondas[r] || Array.from({ length: 8 >> r }, () => null);
    const cajas = partidos.map((m) => m
      ? `<div class="cuadro-partido${m.a.usuario || m.b.usuario ? " con-tuyo" : ""}">${filaEquipo(m.a, m, "a")}${filaEquipo(m.b, m, "b")}</div>`
      : `<div class="cuadro-partido vacio"><div class="cuadro-equipo"><span class="cuadro-nombre">—</span></div><div class="cuadro-equipo"><span class="cuadro-nombre">—</span></div></div>`
    ).join("");
    return `<div class="cuadro-col"><h4>${nombre.replace(" de final", "")}</h4><div class="cuadro-partidos">${cajas}</div></div>`;
  }).join("");
  const campeon = po.campeon
    ? `<div class="cuadro-col campeon-col"><h4>Campeón</h4><div class="cuadro-partidos"><div class="campeon${po.campeon.usuario ? " tuyo" : ""}">🏆 ${escudoMini(po.campeon)}<b>${esc(po.campeon.usuario ? "Tu equipo" : po.campeon.c)}</b></div></div></div>`
    : "";
  $("#cuadro").innerHTML = cols + campeon;
  $("#cuadro").querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));

  // Panel de abajo
  const panel = $("#playoffs-panel");
  const pal = leerPalmares();
  $("#playoffs-palmares").textContent = `Tus títulos: ${pal.titulos} · Variante: ${varPO().nombre}${varPO().mult !== 1 ? ` (premios x${String(varPO().mult).replace(".", ",")})` : ""}`;
  if (po.terminado) {
    const gane = po.campeon.usuario;
    panel.innerHTML = gane
      ? `<p class="playoffs-msj campeon-msj">🏆 ¡Campeón! Tu Draft Canalla le ganó a la historia.</p>
         <p class="playoffs-msj premio">🎁 Ganaste ${sobresPO()} sobres y 🪙 ${fmtMonedas(po.monedas || 0)} monedas <button class="btn chico principal" id="btn-ir-sobres">Abrirlos</button></p>`
      : `<p class="playoffs-msj"><span>Campeón: <b>${esc(po.campeon.n)} ${po.campeon.a}</b>.</span>${po.eliminado ? `<span>Quedaste afuera, ¡la próxima! Premio: 🪙 ${fmtMonedas(po.monedas || 0)} monedas.</span>` : ""}</p>`;
    $("#btn-jugar-partido").hidden = true;
    $("#btn-simular-resto").hidden = true;
    $("#btn-playoffs-nuevo").hidden = false;
    if ($("#btn-ir-sobres")) $("#btn-ir-sobres").onclick = abrirPantallaSobres;
  } else if (po.eliminado) {
    panel.innerHTML = `<p class="playoffs-msj">Quedaste eliminado en ${RONDAS[po.ronda - 1].toLowerCase()}. Premio: 🪙 ${fmtMonedas(po.monedas || 0)} monedas. ¿Querés ver quién sale campeón?</p>`;
    $("#btn-jugar-partido").hidden = true;
    $("#btn-simular-resto").hidden = false;
    $("#btn-playoffs-nuevo").hidden = false;
  } else {
    const m = partidoUsuario(po.ronda);
    const rival = m.a.usuario ? m.b : m.a;
    panel.innerHTML = `<p class="playoffs-msj"><b>${RONDAS[po.ronda]}</b> · Tu equipo <span class="val-num nivel-${nivel(m.a.usuario ? m.a.ovr : m.b.ovr)}">${m.a.usuario ? m.a.ovr : m.b.ovr}</span> vs ${esc(rival.n)} ${rival.a} <span class="val-num nivel-${nivel(rival.ovr)}">${rival.ovr}</span></p>`;
    $("#btn-jugar-partido").hidden = false;
    $("#btn-jugar-partido").textContent = po.ronda === 3 ? "Jugar la final" : "Jugar partido";
    $("#btn-simular-resto").hidden = true;
    $("#btn-playoffs-nuevo").hidden = true;
  }
}

function mostrarResultado(m) {
  const linea = (lista) => lista.map((g) => `<li>${g.min}' ${esc(g.quien)}</li>`).join("") || "<li class='sin-goles'>—</li>";
  const gane = m.ganador.usuario;
  const ronda = RONDAS[estado.playoffs.rondas.findIndex((r) => r.includes(m))];
  let titulo = gane ? "¡Ganaste!" : "Perdiste";
  if (gane && ronda === "Final") titulo = "🏆 ¡CAMPEÓN!";
  $("#resultado-caja").innerHTML = `
    <p class="resultado-ronda">${ronda}</p>
    <h2 class="${gane ? "gano" : "perdio"}">${titulo}</h2>
    <div class="marcador">
      <div class="marcador-equipo">${escudoMini(m.a)}<span>${esc(m.a.usuario ? "Tu equipo" : m.a.c)}</span></div>
      <div class="marcador-goles">${m.ga} - ${m.gb}${m.pa != null ? `<small>Penales ${m.pa} - ${m.pb}</small>` : ""}</div>
      <div class="marcador-equipo">${escudoMini(m.b)}<span>${esc(m.b.usuario ? "Tu equipo" : m.b.c)}</span></div>
    </div>
    <div class="goleadores"><ul>${linea(m.golesA)}</ul><ul>${linea(m.golesB)}</ul></div>
    ${gane && ronda === "Final" ? `<p class="premio-final">🎁 Premio: ${sobresPO()} sobres y 🪙 ${fmtMonedas(monedasPO(4))} monedas</p>` : ""}
    ${!gane ? `<p class="premio-final">🪙 Premio por llegar a ${ronda.toLowerCase()}: ${fmtMonedas(monedasPO(RONDAS.indexOf(ronda)))} monedas</p>` : ""}
    <div class="acciones"><button class="btn principal" id="btn-resultado-ok">Ver el cuadro</button></div>`;
  $("#resultado-caja").querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
  $("#btn-resultado-ok").onclick = () => $("#resultado").classList.remove("abierto");
  $("#resultado").classList.add("abierto");
}

// ---------- "Jugar": elegir modalidad con el draft terminado ----------
// Cada draft se usa para una sola modalidad: los playoffs completos o UN partido de la Libertadores del Draft.
function textoBotonJugar() {
  if (estado.modo === "playoffs") return "Volver a los playoffs";
  if (estado.modo === "libertadores") return "Ver la Libertadores";
  if (estado.modo === "fatal") return "Volver a Fatal";
  return "Jugar";
}

function botonJugarDraft() {
  if (estado.modo === "playoffs") return abrirPlayoffs();
  if (estado.modo === "libertadores") { $("#resumen").classList.remove("abierto"); return abrirLibertadores("draft"); }
  if (estado.modo === "fatal") { $("#resumen").classList.remove("abierto"); return abrirFatal(); }
  abrirElegirModo();
}

function proximoPartidoLibDraft() {
  usarLib("draft");
  if (!lib || lib.campeon || lib.eliminado) return "Empezás una Libertadores nueva: fecha 1 de 6 de la fase de grupos";
  if (lib.fase === "grupos") return `Te toca la fecha ${lib.fecha + 1} de 6 de la fase de grupos`;
  return `Te toca la ${NOMBRE_FASE[lib.fase].toLowerCase()}`;
}

function abrirElegirModo() {
  const opcion = (id, titulo, texto, extra) => `<button class="opcion-modo" id="${id}"><strong>${titulo}</strong><span>${texto}</span><small>${extra}</small></button>`;
  $("#modo-opciones").innerHTML =
    opcion("modo-playoffs", "🏟️ Playoffs históricos", "Cuadro de 16 desde octavos contra equipos históricos argentinos. Elegís una variante: algunas piden requisitos y pagan más.",
      `Premio: 🪙 150 a 🪙 ${fmtMonedas(2000)} + 3 sobres (hasta x2 y +2 sobres según la variante)`) +
    opcion("modo-lib", "🏆 Libertadores del Draft", `Un solo partido con este draft. ${proximoPartidoLibDraft()}; la fecha siguiente la jugás con otro draft.`,
      `Premio: 🪙 ${fmtMonedas(PREMIO_LIB.grupos)} a 🪙 ${fmtMonedas(PREMIO_LIB.campeon)} + ${SOBRES_LIB} sobres si salís campeón`) +
    opcion("modo-fatal", "⚡ Draft Fatal", "Duelo de cartas por turnos: ataque contra defensa. 4 partidos contra rivales cada vez más fuertes.",
      `Premio: 🪙 ${fmtMonedas(PREMIO_FATAL_DRAFT[1])} a 🪙 ${fmtMonedas(PREMIO_FATAL_DRAFT[4])} + Sobre de Promos si ganás los 4`);
  $("#modo-playoffs").onclick = elegirVariantePlayoffs;
  $("#modo-lib").onclick = () => {
    $("#elegir-modo").classList.remove("abierto");
    $("#resumen").classList.remove("abierto");
    abrirLibertadores("draft");
    if (!lib || lib.campeon || lib.eliminado) { nuevaLibertadores(); dibujarLibertadores(); }
  };
  $("#modo-fatal").onclick = () => {
    $("#elegir-modo").classList.remove("abierto");
    $("#resumen").classList.remove("abierto");
    empezarSerieFatal("draft");
  };
  $("#elegir-modo").classList.add("abierto");
}

// Segundo paso: elegir la variante de los playoffs (las que no cumplís aparecen bloqueadas)
function elegirVariantePlayoffs() {
  const t = titularesDraftLista();
  $("#modo-opciones").innerHTML = `<p class="sbc-intro">Elegí la variante. Las que piden requisitos los controlan con tu draft actual.</p>` +
    VARIANTES_PO.map((v) => {
      const ok = !v.req || v.req(t);
      const premio = `🪙 ${fmtMonedas(monedasPO(0, v))} a 🪙 ${fmtMonedas(monedasPO(4, v))} + ${sobresPO(v)} sobres si salís campeón`;
      return `<button class="opcion-modo variante-po${ok ? "" : " bloqueada"}" data-v="${v.id}"${ok ? "" : " disabled"}>
        <strong>${v.nombre}${v.mult !== 1 ? ` <span class="mult-po">x${String(v.mult).replace(".", ",")}</span>` : ""}</strong>
        <span>${esc(v.txt)}${ok ? "" : " <b class='no-cumple'>(no lo cumplís)</b>"}</span><small>${premio}</small></button>`;
    }).join("") + `<button class="btn" id="modo-volver">← Volver</button>`;
  $("#modo-opciones").querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => {
    $("#elegir-modo").classList.remove("abierto");
    estado.modo = "playoffs";
    actualizarBotonesJugar();
    sumarJugado();
    iniciarPlayoffs(b.dataset.v);
  }));
  $("#modo-volver").onclick = abrirElegirModo;
}

function actualizarBotonesJugar() {
  $("#btn-draft-playoffs").textContent = textoBotonJugar();
  $("#btn-jugar-playoffs").textContent = textoBotonJugar();
}

function abrirPlayoffs() {
  $("#resumen").classList.remove("abierto");
  mostrarPantalla("pantalla-playoffs");
  dibujarPlayoffs();
}

document.addEventListener("DOMContentLoaded", () => {
  $("#modo-cerrar").onclick = () => $("#elegir-modo").classList.remove("abierto");
  $("#elegir-modo").onclick = (e) => e.target.id === "elegir-modo" && $("#elegir-modo").classList.remove("abierto");
  $("#btn-jugar-playoffs").onclick = botonJugarDraft;
  $("#btn-draft-playoffs").onclick = botonJugarDraft;
  $("#btn-jugar-partido").onclick = () => {
    const ronda = estado.playoffs.ronda;
    const m = jugarRonda();
    if (!m) return dibujarPlayoffs();
    relatarPartido(m, RONDAS[ronda]).then(() => { dibujarPlayoffs(); mostrarResultado(m); });
  };
  $("#btn-simular-resto").onclick = simularResto;
  $("#btn-playoffs-nuevo").onclick = () => nuevoDraft();
  $("#btn-playoffs-plantel").onclick = () => { mostrarPantalla("pantalla-draft"); dibujarDraft(); };
});
