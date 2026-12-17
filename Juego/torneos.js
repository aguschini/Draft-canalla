// ===================== TORNEOS CON TU CLUB: LIBERTADORES Y TEMPORADA =====================
// Se juegan con el equipo del Squad Builder y se guardan en el dispositivo (podés seguir otro día).

// ---------- utilidades de tabla ----------
function filaTabla(eq) { return { eq, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }; }

function anotarResultado(tabla, a, b, ga, gb) {
  const fa = tabla.find((f) => f.eq.id === a.id), fb = tabla.find((f) => f.eq.id === b.id);
  [[fa, ga, gb], [fb, gb, ga]].forEach(([f, gf, gc]) => {
    f.pj++; f.gf += gf; f.gc += gc;
    if (gf > gc) { f.g++; f.pts += 3; } else if (gf === gc) { f.e++; f.pts++; } else f.p++;
  });
}

const ordenarTabla = (t) => [...t].sort((x, y) => y.pts - x.pts || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf || y.eq.ovr - x.eq.ovr);

function tablaHTML(tabla, { clasifican = 0, titulo = "" } = {}) {
  const filas = ordenarTabla(tabla).map((f, i) => `
    <tr class="${f.eq.usuario ? "tuyo" : ""}${i < clasifican ? " clasifica" : ""}">
      <td>${i + 1}</td><td class="t-equipo">${escudoMini(f.eq)} ${esc(f.eq.usuario ? f.eq.c : f.eq.corto || f.eq.c || f.eq.n)}</td>
      <td>${f.pj}</td><td>${f.g}</td><td>${f.e}</td><td>${f.p}</td><td>${f.gf - f.gc > 0 ? "+" : ""}${f.gf - f.gc}</td><td><b>${f.pts}</b></td>
    </tr>`).join("");
  return `<div class="tabla-caja">${titulo ? `<h4>${esc(titulo)}</h4>` : ""}<table class="tabla">
    <thead><tr><th>#</th><th class="t-equipo">Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr></thead>
    <tbody>${filas}</tbody></table></div>`;
}

// Fixture todos contra todos (método del círculo). Devuelve una lista de fechas, cada una con pares [i, j].
function fixture(n) {
  const ids = [...Array(n).keys()];
  if (n % 2) ids.push(-1);
  const m = ids.length, fechas = [];
  for (let r = 0; r < m - 1; r++) {
    const f = [];
    for (let i = 0; i < m / 2; i++) {
      const a = ids[i], b = ids[m - 1 - i];
      if (a !== -1 && b !== -1) f.push(r % 2 ? [b, a] : [a, b]);
    }
    fechas.push(f);
    ids.splice(1, 0, ids.pop());
  }
  return fechas;
}

// El equipo del usuario se guarda "liviano" y antes de cada partido se refresca con el Squad Builder
function equipoUsuarioGuardable() {
  return { id: "TU", usuario: true, n: "Tu Central", c: "Tu Central", s: "RC", col: ["#0a3a8c", "#ffd200"], f: [], ovr: fuerzaClub() };
}
function refrescarUsuario(eq) {
  if (!eq.usuario) return eq;
  const vivo = eq.fuente === "draft" ? equipoDelDraft() : equipoDelClub();
  return Object.assign(eq, { ovr: vivo.ovr, plantel: vivo.plantel, goleador: vivo.goleador });
}

// Juega un partido entre dos equipos guardados. conPenales: si empatan, penales (eliminación directa)
// local: "a" o "b" (ese equipo juega en su cancha y suma LOCALIA a su media) o null (cancha neutral)
const LOCALIA = 2;
function partidoTorneo(a, b, conPenales, modo, local = null) {
  refrescarUsuario(a); refrescarUsuario(b);
  const casa = local === "a" ? a : local === "b" ? b : null;
  const m = { a, b, local: casa ? casa.id : null };
  if (casa) casa.ovr += LOCALIA;
  try { if (conPenales) jugarPartido(m); else jugarPartidoLiga(m); } finally { if (casa) casa.ovr -= LOCALIA; }
  avisarPartidoClub(m, modo);
  return m;
}
const textoLocalia = (m) => (!m || !m.local ? " (cancha neutral)" : m.local === "TU" ? " (de local)" : " (de visitante)");

// Avisa un partido del equipo del Squad Builder (lo usan las evoluciones)
function avisarPartidoClub(m, modo) {
  const yo = m.a.usuario ? "a" : m.b.usuario ? "b" : null;
  if (!yo || m[yo].fuente === "draft") return;
  const gf = yo === "a" ? m.ga : m.gb, gc = yo === "a" ? m.gb : m.ga;
  const gano = m.ganador ? m.ganador === m[yo] || m.ganador.id === m[yo].id : gf > gc;
  registrarEvento("partido", { modo, gano, marcados: gf, recibidos: gc, titulares: titularesClub(), quimica: quimicaClub().total });
}

// Resumen liviano de un partido para guardar
const guardarPartido = (m) => ({ a: m.a.id, b: m.b.id, ga: m.ga, gb: m.gb, pa: m.pa ?? null, pb: m.pb ?? null, g: m.ganador ? m.ganador.id : null });

function avisoSinEquipo() {
  return `<p class="clasico-aviso">Completá los 11 titulares en el Squad Builder para jugar.</p>
    <div class="acciones"><button class="btn principal" onclick="abrirEquipo()">Ir al Squad Builder</button></div>`;
}

// ===================== COPA LIBERTADORES =====================
// 16 equipos: 4 grupos de 4 (ida y vuelta, 6 fechas), pasan 2 por grupo; cuartos, semis y final a partido único.
const CLAVE_LIBERTADORES = "draftCanalla.libertadores.v1";
const PREMIO_LIB = { grupos: 300, cuartos: 800, semis: 1500, final: 2500, campeon: 5000 };
const SOBRES_LIB = 3;
// Cuanto más baja la media de tu equipo, mejor el premio (se usa el promedio de los partidos que jugaste)
const TRAMOS_LIB = [[74, 2, "74 o menos"], [77, 1.6, "75 a 77"], [80, 1.3, "78 a 80"], [83, 1, "81 a 83"], [99, 0.8, "84 o más"]];
const multLib = (media) => (TRAMOS_LIB.find(([tope]) => media <= tope) || TRAMOS_LIB[TRAMOS_LIB.length - 1])[1];
const mediaLib = () => (lib && lib.medias && lib.medias.length ? Math.round(lib.medias.reduce((s, x) => s + x, 0) / lib.medias.length) : null);
const multActualLib = () => multLib(mediaLib() ?? (esLibDraft() ? (draftCompleto() ? fuerzaDraft() : 80) : fuerzaClub()));
const monedasLib = (base) => Math.round((base * multActualLib()) / 50) * 50;
const sobresLib = () => Math.max(1, Math.round(SOBRES_LIB * multActualLib()));

const CAMPEONES_AMERICA = [
  { n: "Santos", a: 1962, corto: "Santos '62", s: "SAN", ovr: 85, col: ["#ffffff", "#111111"], f: ["Pelé", "Coutinho", "Pepe", "Zito"] },
  { n: "Peñarol", a: 1966, corto: "Peñarol '66", s: "PEÑ", ovr: 82, col: ["#f5c400", "#111111"], f: ["Spencer", "Pedro Rocha", "Abbadie"] },
  { n: "Nacional", a: 1971, corto: "Nacional '71", s: "NAC", ovr: 80, col: ["#ffffff", "#1d4fa3"], f: ["Artime", "Cubilla", "Espárrago"] },
  { n: "Cruzeiro", a: 1976, corto: "Cruzeiro '76", s: "CRU", ovr: 80, col: ["#1d4fa3", "#ffffff"], f: ["Jairzinho", "Palhinha", "Nelinho"] },
  { n: "Flamengo", a: 1981, corto: "Flamengo '81", s: "FLA", ovr: 84, col: ["#d71920", "#111111"], f: ["Zico", "Nunes", "Júnior", "Adílio"] },
  { n: "Grêmio", a: 1983, corto: "Grêmio '83", s: "GRE", ovr: 80, col: ["#3a8fd6", "#111111"], f: ["Renato Gaúcho", "Tarciso", "De León"] },
  { n: "Atlético Nacional", a: 1989, corto: "At. Nacional '89", s: "ATN", ovr: 79, col: ["#118c4f", "#ffffff"], f: ["Usuriaga", "Leonel Álvarez", "Andrés Escobar", "Higuita"] },
  { n: "Colo-Colo", a: 1991, corto: "Colo-Colo '91", s: "COL", ovr: 78, col: ["#ffffff", "#111111"], f: ["Barticciotto", "Yáñez", "Pizarro"] },
  { n: "São Paulo", a: 1992, corto: "São Paulo '92", s: "SAO", ovr: 83, col: ["#ffffff", "#d71920"], f: ["Raí", "Müller", "Palhinha", "Cafu"] },
  { n: "LDU Quito", a: 2008, corto: "LDU '08", s: "LDU", ovr: 77, col: ["#ffffff", "#c8102e"], f: ["Bieler", "Guerrón", "Manso"] },
  { n: "Internacional", a: 2010, corto: "Inter '10", s: "INT", ovr: 79, col: ["#d71920", "#ffffff"], f: ["D'Alessandro", "Giuliano", "Tinga"] },
  { n: "Corinthians", a: 2012, corto: "Corinthians '12", s: "COR", ovr: 79, col: ["#ffffff", "#111111"], f: ["Emerson Sheik", "Paulinho", "Danilo"] },
  { n: "Atlético Mineiro", a: 2013, corto: "At. Mineiro '13", s: "CAM", ovr: 80, col: ["#111111", "#ffffff"], f: ["Jô", "Ronaldinho", "Bernard", "Diego Tardelli"] },
  { n: "Flamengo", a: 2019, corto: "Flamengo '19", s: "FLA", ovr: 83, col: ["#d71920", "#111111"], f: ["Gabigol", "Bruno Henrique", "Arrascaeta", "Éverton Ribeiro"] },
  { n: "Palmeiras", a: 2021, corto: "Palmeiras '21", s: "PAL", ovr: 81, col: ["#0b6b3a", "#ffffff"], f: ["Rony", "Raphael Veiga", "Dudu", "Gustavo Gómez"] },
  { n: "Fluminense", a: 2023, corto: "Fluminense '23", s: "FLU", ovr: 80, col: ["#7a1f2b", "#0b6b3a"], f: ["Germán Cano", "Jhon Arias", "Ganso", "Marcelo"] },
  { n: "Grêmio", a: 1995, corto: "Grêmio '95", s: "GRE", ovr: 80, col: ["#3a8fd6", "#111111"], f: ["Jardel", "Paulo Nunes", "Arce"] },
  { n: "Cruzeiro", a: 1997, corto: "Cruzeiro '97", s: "CRU", ovr: 78, col: ["#1d4fa3", "#ffffff"], f: ["Marcelo Ramos", "Elivélton", "Dida"] },
  { n: "Palmeiras", a: 1999, corto: "Palmeiras '99", s: "PAL", ovr: 80, col: ["#0b6b3a", "#ffffff"], f: ["Alex", "Paulo Nunes", "Zinho", "Marcos"] },
  { n: "São Paulo", a: 2005, corto: "São Paulo '05", s: "SAO", ovr: 81, col: ["#ffffff", "#d71920"], f: ["Amoroso", "Luizão", "Rogério Ceni", "Lugano"] },
  { n: "Internacional", a: 2006, corto: "Inter '06", s: "INT", ovr: 80, col: ["#d71920", "#ffffff"], f: ["Fernandão", "Rafael Sobis", "Iarley"] },
  { n: "Santos", a: 2011, corto: "Santos '11", s: "SAN", ovr: 82, col: ["#ffffff", "#111111"], f: ["Neymar", "Ganso", "Elano"] },
  { n: "Grêmio", a: 2017, corto: "Grêmio '17", s: "GRE", ovr: 80, col: ["#3a8fd6", "#111111"], f: ["Luan", "Arthur", "Geromel"] },
  { n: "Peñarol", a: 1987, corto: "Peñarol '87", s: "PEÑ", ovr: 78, col: ["#f5c400", "#111111"], f: ["Diego Aguirre"] },
  { n: "Flamengo", a: 2022, corto: "Flamengo '22", s: "FLA", ovr: 83, col: ["#d71920", "#111111"], f: ["Pedro", "Gabigol", "Arrascaeta", "Everton Ribeiro"] },
  { n: "Botafogo", a: 2024, corto: "Botafogo '24", s: "BOT", ovr: 81, col: ["#111111", "#ffffff"], f: ["Igor Jesus", "Luiz Henrique", "Almada", "Savarino"] },
  // agregados (15-dic-2026)
  { n: "Peñarol", a: 1961, corto: "Peñarol '61", s: "PEÑ", ovr: 81, col: ["#f5c400", "#111111"], f: ["Spencer", "Sasía", "Joya"] },
  { n: "Nacional", a: 1980, corto: "Nacional '80", s: "NAC", ovr: 79, col: ["#ffffff", "#1d4fa3"], f: ["Victorino", "Morales", "Rodolfo Rodríguez"] },
  { n: "São Paulo", a: 1993, corto: "São Paulo '93", s: "SAO", ovr: 83, col: ["#ffffff", "#d71920"], f: ["Müller", "Palhinha", "Leonardo", "Cafu"] },
  { n: "Vasco da Gama", a: 1998, corto: "Vasco '98", s: "VAS", ovr: 80, col: ["#111111", "#ffffff"], f: ["Juninho Pernambucano", "Luizão", "Donizete", "Felipe"] },
  { n: "Once Caldas", a: 2004, corto: "Once Caldas '04", s: "OC", ovr: 77, col: ["#ffffff", "#111111"], f: ["Valentierra", "Viáfara", "Elkin Soto"] },
  { n: "Atlético Nacional", a: 2016, corto: "At. Nacional '16", s: "ATN", ovr: 79, col: ["#118c4f", "#ffffff"], f: ["Miguel Borja", "Marlos Moreno", "Berrío"] },
  { n: "Palmeiras", a: 2020, corto: "Palmeiras '20", s: "PAL", ovr: 80, col: ["#0b6b3a", "#ffffff"], f: ["Rony", "Luiz Adriano", "Breno Lopes", "Gustavo Gómez"] },
  { n: "Flamengo", a: 2025, corto: "Flamengo '25", s: "FLA", ovr: 83, col: ["#d71920", "#111111"], f: ["Arrascaeta", "Pedro", "Bruno Henrique", "Danilo"] },
].map((e) => ({ ...e, ovr: e.ovr + 1 })); // 15-dic-2026: rivales +1
// Campeones argentinos de América que ya están en los playoffs
const ARG_LIBERTADORES = ["Boca Juniors", "River Plate", "Vélez Sarsfield", "Estudiantes", "Independiente", "Racing Club", "Argentinos Juniors", "San Lorenzo"];

function poolLibertadores() {
  const arg = EQUIPOS_HISTORICOS.filter((e) => ARG_LIBERTADORES.includes(e.n) && !e.noLib && !(e.n === "Estudiantes" && e.a === 2006) && !(e.n === "Racing Club" && e.a !== 1967) && !(e.n === "Vélez Sarsfield" && e.a === 2011) && !(e.n === "Independiente" && e.a === 2017))
    .map((e) => ({ ...e, corto: e.c, ovr: e.ovr + 1 }));
  return [...CAMPEONES_AMERICA, ...arg];
}

// Hay dos Libertadores separadas: la del club (Squad Builder) y la del draft (cada fecha se juega con un draft nuevo)
let libModo = "club";
const esLibDraft = () => libModo === "draft";
const claveLib = () => CLAVE_LIBERTADORES + (esLibDraft() ? ".draft" : "");
let lib = cargarLib();
function cargarLib() { try { return JSON.parse(localStorage.getItem(claveLib())) || null; } catch (e) { return null; } }
function guardarLib() { try { localStorage.setItem(claveLib(), JSON.stringify(lib)); } catch (e) {} }
function usarLib(modo) { libModo = modo; lib = cargarLib(); }
const historialLib = () => { try { return JSON.parse(localStorage.getItem(claveLib() + ".h")) || { titulos: 0, jugadas: 0 }; } catch (e) { return { titulos: 0, jugadas: 0 }; } };
const guardarHistorialLib = (h) => { try { localStorage.setItem(claveLib() + ".h", JSON.stringify(h)); } catch (e) {} };

// Draft completo y todavía sin usar (cada draft juega una sola modalidad; en la Libertadores, un solo partido)
const draftCompleto = () => !!(estado && estado.puestos && estado.puestos.length && estado.puestos.every((p) => p.jugador));
const draftDisponibleLib = () => draftCompleto() && !estado.modo;

function nuevaLibertadores() {
  const rivales = mezclar(poolLibertadores()).slice(0, 15).map((e, i) => ({ ...e, id: "L" + i }));
  const yo = esLibDraft()
    ? { id: "TU", usuario: true, fuente: "draft", n: "Tu Central", c: "Tu Central", s: "RC", col: ["#0a3a8c", "#ffd200"], f: [], ovr: draftCompleto() ? fuerzaDraft() : 75 }
    : equipoUsuarioGuardable();
  const equipos = mezclar([yo, ...rivales]);
  lib = {
    equipos,
    grupos: [0, 1, 2, 3].map((g) => equipos.slice(g * 4, g * 4 + 4).map((e) => e.id)),
    tablas: [0, 1, 2, 3].map((g) => equipos.slice(g * 4, g * 4 + 4).map(filaTabla)),
    fecha: 0, fase: "grupos", llave: [], eliminado: false, campeon: null, premio: 0, ultimos: [], medias: [], pierna: 0,
  };
  const h = historialLib(); h.jugadas++; guardarHistorialLib(h);
  guardarLib();
}

const eqLib = (id) => lib.equipos.find((e) => e.id === id);
const FECHAS_GRUPO = (() => { const f = fixture(4); return [...f, ...f.map((x) => x.map(([a, b]) => [b, a]))]; })();
const NOMBRE_FASE = { cuartos: "Cuartos de final", semis: "Semifinal", final: "Final" };

function abrirLibertadores(modo = "club") {
  usarLib(modo);
  $("#lib-titulo").textContent = esLibDraft() ? "🏆 Libertadores del Draft" : "🏆 Copa Libertadores";
  mostrarPantalla("pantalla-libertadores");
  window.scrollTo(0, 0);
  dibujarLibertadores();
}

// Botón para jugar la próxima fecha (o aviso de que hace falta un draft nuevo)
function botonJugarLib(texto) {
  if (!esLibDraft()) return `<div class="acciones"><button class="btn principal" id="btn-lib-jugar">Jugar ${texto}</button></div>`;
  if (draftDisponibleLib()) return `<p class="lib-draft-aviso">Jugás con tu draft actual (${valoracionEquipo()} de media). Después de este partido, ese draft queda usado.</p>
    <div class="acciones"><button class="btn principal" id="btn-lib-jugar">Jugar ${texto} con este draft</button></div>`;
  return `<p class="lib-draft-aviso">Cada partido se juega con un draft distinto. Armá uno nuevo para jugar ${texto}.</p>
    <div class="acciones">${draftCompleto() ? `<button class="btn" id="btn-lib-ver-draft">Ver draft actual</button>` : ""}<button class="btn principal" id="btn-lib-draft">Nuevo draft</button></div>`;
}

function dibujarLibertadores() {
  const cont = $("#libertadores-contenido");
  const h = historialLib();
  $("#lib-historial").textContent = `Libertadores ganadas: ${h.titulos} · jugadas: ${h.jugadas}`;
  if (!esLibDraft() && !clubCompleto()) return (cont.innerHTML = avisoSinEquipo());
  if (!lib) {
    cont.innerHTML = `<p class="sbc-intro">${esLibDraft() ? "<b>Modo draft:</b> cada fecha la jugás con un draft distinto (un partido por draft). " : ""}16 equipos campeones de América en 4 grupos (ida y vuelta). Pasan 2 por grupo a cuartos.
      Premios: 🪙 ${fmtMonedas(PREMIO_LIB.grupos)} si quedás en grupos, hasta 🪙 ${fmtMonedas(PREMIO_LIB.campeon)} + ${SOBRES_LIB} sobres si salís campeón.
      Cuartos y semis se juegan <b>ida y vuelta</b> (de local sumás +${LOCALIA}); la final es a partido único en cancha neutral.</p>
      ${tramosLibHTML()}
      <div class="acciones"><button class="btn principal" id="btn-lib-nueva">Empezar la Libertadores</button></div>`;
    $("#btn-lib-nueva").onclick = () => { nuevaLibertadores(); dibujarLibertadores(); };
    return;
  }
  // grupos
  const letras = "ABCD";
  const miGrupo = lib.grupos.findIndex((g) => g.includes("TU"));
  let html = "";
  if (lib.fase === "grupos") {
    html += `<p class="torneo-estado"><b>Fase de grupos</b> · Fecha ${lib.fecha + 1} de 6</p>`;
    html += botonJugarLib(`la fecha ${lib.fecha + 1}`);
  } else if (lib.campeon) {
    const c = eqLib(lib.campeon);
    html += `<p class="torneo-estado ${c.usuario ? "campeon-msj" : ""}">${c.usuario ? "🏆 ¡CAMPEÓN DE AMÉRICA!" : `Campeón: <b>${esc(c.n)} ${c.a}</b>`} · Tu premio: 🪙 ${fmtMonedas(lib.premio)}${c.usuario ? ` + ${lib.sobres || SOBRES_LIB} sobres` : ""}${lib.mult && lib.mult !== 1 ? ` (x${String(lib.mult).replace(".", ",")} por tu media de ${lib.mediaFinal})` : ""}</p>
      <div class="acciones"><button class="btn principal" id="btn-lib-nueva2">Jugar otra Libertadores</button></div>`;
  } else if (lib.eliminado) {
    html += `<p class="torneo-estado">Quedaste afuera en ${lib.eliminadoEn}. Premio: 🪙 ${fmtMonedas(lib.premio)}.</p>
      <div class="acciones"><button class="btn" id="btn-lib-resto">Ver quién sale campeón</button><button class="btn principal" id="btn-lib-nueva2">Jugar otra</button></div>`;
  } else {
    const pierna = lib.fase === "final" ? "" : (lib.pierna || 0) === 0 ? " · ida" : " · vuelta";
    html += `<p class="torneo-estado"><b>${NOMBRE_FASE[lib.fase]}${pierna}</b></p>` + botonJugarLib(`la ${NOMBRE_FASE[lib.fase].toLowerCase()}${pierna.replace(" · ", " (") + (pierna ? ")" : "")}`);
  }
  if (!lib.campeon && !lib.eliminado) html += tramosLibHTML();
  if (lib.llave.length) html += llaveHTML();
  html += `<div class="grupos">${lib.tablas.map((t, g) => tablaHTML(t, { clasifican: 2, titulo: `Grupo ${letras[g]}${g === miGrupo ? " · el tuyo" : ""}` })).join("")}</div>`;
  if (lib.ultimos.length) html += `<div class="ultimos"><h4>Última fecha</h4>${lib.ultimos.map((r) => resultadoCortoHTML(r, eqLib)).join("")}</div>`;
  cont.innerHTML = html;
  cont.querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
  if (typeof mostrarEvolucionPendiente === "function") mostrarEvolucionPendiente();
  if ($("#btn-lib-jugar")) $("#btn-lib-jugar").onclick = jugarLibertadores;
  if ($("#btn-lib-draft")) $("#btn-lib-draft").onclick = nuevoDraft;
  if ($("#btn-lib-ver-draft")) $("#btn-lib-ver-draft").onclick = () => mostrarPantalla("pantalla-draft");
  if ($("#btn-lib-nueva2")) $("#btn-lib-nueva2").onclick = () => { nuevaLibertadores(); dibujarLibertadores(); };
  if ($("#btn-lib-resto")) $("#btn-lib-resto").onclick = () => { while (!lib.campeon) jugarLlave(false); guardarLib(); dibujarLibertadores(); };
}

// Tabla de premios según la media de tu equipo
function tramosLibHTML() {
  const actual = multActualLib();
  return `<div class="tramos-lib"><b>Premio según la media de tu equipo</b>${TRAMOS_LIB.map(([, m, txt]) =>
    `<span class="${m === actual ? "actual" : ""}">${txt}: <b>x${String(m).replace(".", ",")}</b></span>`).join("")}</div>`;
}

function resultadoCortoHTML(r, buscar) {
  const a = buscar(r.a), b = buscar(r.b);
  const nom = (e) => esc(e.usuario ? e.c : e.corto || e.c || e.n);
  return `<div class="res-corto${a.usuario || b.usuario ? " tuyo" : ""}">${nom(a)} <b>${r.ga} - ${r.gb}</b>${r.pa != null ? ` <small>(${r.pa}-${r.pb} pen.)</small>` : ""} ${nom(b)}</div>`;
}

function llaveHTML() {
  const col = (nombre, partidos) => `<div class="cuadro-col"><h4>${nombre}</h4><div class="cuadro-partidos">${partidos.map((p) => {
    const a = eqLib(p.a), b = eqLib(p.b);
    const fila = (e, g, pen) => `<div class="cuadro-equipo${e.usuario ? " tuyo" : ""}${p.g ? (p.g === e.id ? " gano" : " perdio") : ""}">${escudoMini(e)}<span class="cuadro-nombre">${esc(e.usuario ? "Tu Central" : e.corto || e.n)}</span><span class="cuadro-gol">${p.g ? g : ""}${p.g && pen != null ? `<sup>(${pen})</sup>` : ""}${!p.g && p.ida ? `<small class="ida" title="Resultado de la ida">${e.id === p.a ? p.ida.ga : p.ida.gb}</small>` : ""}</span></div>`;
    return `<div class="cuadro-partido${a.usuario || b.usuario ? " con-tuyo" : ""}">${fila(a, p.ga, p.pa)}${fila(b, p.gb, p.pb)}${!p.g && p.ida ? `<small class="ida-nota">ida · falta la vuelta</small>` : ""}</div>`;
  }).join("")}</div></div>`;
  const fases = ["cuartos", "semis", "final"];
  return `<div class="cuadro cuadro-lib">${fases.map((f, i) => col(NOMBRE_FASE[f], lib.llave[i] || [])).join("")}</div>`;
}

async function jugarLibertadores() {
  if (esLibDraft() ? !draftDisponibleLib() : !clubCompleto()) return dibujarLibertadores();
  if (esLibDraft()) estado.modo = "libertadores"; // este draft ya jugó su partido
  lib.medias = lib.medias || [];
  lib.medias.push(esLibDraft() ? fuerzaDraft() : fuerzaClub());
  if (lib.fase === "grupos") {
    const fecha = FECHAS_GRUPO[lib.fecha];
    let mio = null;
    lib.ultimos = [];
    lib.grupos.forEach((g, gi) => fecha.forEach(([i, j]) => {
      const a = eqLib(g[i]), b = eqLib(g[j]);
      const m = partidoTorneo(a, b, false, "libertadores", "a");
      anotarResultado(lib.tablas[gi], a, b, m.ga, m.gb);
      lib.ultimos.push(guardarPartido(m));
      if (a.usuario || b.usuario) mio = m;
    }));
    lib.fecha++;
    if (lib.fecha === 6) cerrarGrupos();
    guardarLib();
    if (mio) await relatarPartido(mio, `Libertadores · Fecha ${lib.fecha}${textoLocalia(mio)}`);
    if (esLibDraft()) actualizarBotonesJugar();
    dibujarLibertadores();
    return;
  }
  const mio = jugarLlave(true);
  guardarLib();
  if (mio) await relatarPartido(mio, `Libertadores · ${mio.fase}${textoLocalia(mio)}`);
  if (esLibDraft()) actualizarBotonesJugar();
  dibujarLibertadores();
}

function cerrarGrupos() {
  const pos = lib.tablas.map((t) => ordenarTabla(t).map((f) => f.eq.id));
  const [A, B, C, D] = pos;
  lib.llave = [[
    { a: A[0], b: B[1] }, { a: C[0], b: D[1] }, { a: B[0], b: A[1] }, { a: D[0], b: C[1] },
  ]];
  lib.fase = "cuartos";
  if (!lib.llave[0].some((p) => p.a === "TU" || p.b === "TU")) terminarLib(PREMIO_LIB.grupos, "la fase de grupos");
}

// Cuartos y semis: ida y vuelta (el mejor clasificado, "a", define de local). Final: partido único en cancha neutral.
function jugarLlave(conRelato) {
  const i = { cuartos: 0, semis: 1, final: 2 }[lib.fase];
  const idaYVuelta = lib.fase !== "final";
  const pierna = idaYVuelta ? lib.pierna || 0 : 1;
  let mio = null;
  lib.llave[i].forEach((p) => {
    if (p.g) return;
    const A = eqLib(p.a), B = eqLib(p.b);
    let m;
    if (!idaYVuelta) {
      m = partidoTorneo(A, B, true, "libertadores", null);
      Object.assign(p, guardarPartido(m));
    } else if (pierna === 0) {
      m = partidoTorneo(B, A, false, "libertadores", "a"); // ida: en la cancha del peor clasificado
      p.ida = { ga: m.gb, gb: m.ga };
      p.ga = p.ida.ga; p.gb = p.ida.gb;
    } else {
      m = partidoTorneo(A, B, false, "libertadores", "a");
      p.vuelta = { ga: m.ga, gb: m.gb };
      p.ga = p.ida.ga + m.ga; p.gb = p.ida.gb + m.gb;
      if (p.ga === p.gb) { [p.pa, p.pb] = penales(A, B); m.pa = p.pa; m.pb = p.pb; }
      p.g = p.ga > p.gb || (p.ga === p.gb && p.pa > p.pb) ? p.a : p.b;
    }
    if (p.a === "TU" || p.b === "TU") {
      mio = m;
      // en la vuelta se muestra cómo salió la ida (el global se ve recién al terminar)
      const ida = p.ida ? (p.a === "TU" ? `${p.ida.ga}-${p.ida.gb}` : `${p.ida.gb}-${p.ida.ga}`) : "";
      mio.fase = NOMBRE_FASE[lib.fase] + (idaYVuelta ? (pierna === 0 ? " (ida)" : ` (vuelta · la ida salió ${ida})`) : "");
    }
  });
  if (idaYVuelta && pierna === 0) { lib.pierna = 1; return conRelato ? mio : null; }
  lib.pierna = 0;
  const ganadores = lib.llave[i].map((p) => p.g);
  const miLlave = lib.llave[i].find((p) => p.a === "TU" || p.b === "TU");
  if (miLlave && !lib.eliminado && miLlave.g !== "TU") {
    terminarLib({ cuartos: PREMIO_LIB.cuartos, semis: PREMIO_LIB.semis, final: PREMIO_LIB.final }[lib.fase], NOMBRE_FASE[lib.fase].toLowerCase());
  }
  if (lib.fase === "final") {
    lib.campeon = ganadores[0];
    if (lib.campeon === "TU") {
      lib.mult = multActualLib(); lib.mediaFinal = mediaLib();
      lib.premio = monedasLib(PREMIO_LIB.campeon);
      lib.sobres = sobresLib();
      sumarMonedas(lib.premio);
      regalarSobres(lib.sobres);
      const h = historialLib(); h.titulos++; guardarHistorialLib(h);
      registrarEvento("libertadores", { campeon: true });
    }
  } else {
    const sig = [];
    for (let k = 0; k < ganadores.length; k += 2) sig.push({ a: ganadores[k], b: ganadores[k + 1] });
    lib.llave.push(sig);
    lib.fase = lib.fase === "cuartos" ? "semis" : "final";
  }
  return conRelato ? mio : null;
}

function terminarLib(monedas, donde) {
  lib.eliminado = true;
  lib.eliminadoEn = donde;
  lib.mult = multActualLib(); lib.mediaFinal = mediaLib();
  lib.premio = monedasLib(monedas);
  sumarMonedas(lib.premio);
  registrarEvento("libertadores", { campeon: false });
}

// ===================== MODO TEMPORADA =====================
// 14 equipos históricos argentinos (y un Newell's), todos contra todos a una rueda (13 fechas). De local sumás +LOCALIA.
const CLAVE_TEMPORADA = "draftCanalla.temporada.v1";
const PREMIO_TEMP = [5000, 2500, 1500, 1000, 700, 600, 500, 400, 300, 300, 300, 300, 300, 300];
const EQUIPOS_TEMP = 14;

let temp = cargarTemp();
function cargarTemp() { try { return JSON.parse(localStorage.getItem(CLAVE_TEMPORADA)) || null; } catch (e) { return null; } }
function guardarTemp() { try { localStorage.setItem(CLAVE_TEMPORADA, JSON.stringify(temp)); } catch (e) {} }
const historialTemp = () => { try { return JSON.parse(localStorage.getItem(CLAVE_TEMPORADA + ".h")) || { titulos: 0, jugadas: 0 }; } catch (e) { return { titulos: 0, jugadas: 0 }; } };
const guardarHistorialTemp = (h) => { try { localStorage.setItem(CLAVE_TEMPORADA + ".h", JSON.stringify(h)); } catch (e) {} };
const eqTemp = (id) => temp && temp.equipos.find((e) => e.id === id);

function nuevaTemporada() {
  const nob = NEWELLS[Math.floor(Math.random() * NEWELLS.length)];
  const newells = { n: "Newell's Old Boys", a: nob.a, c: `Newell's '${String(nob.a).slice(2)}`, s: "NOB", ovr: nob.ovr, col: ["#d71920", "#111111"], f: nob.f };
  const otros = mezclar(EQUIPOS_HISTORICOS.filter((e) => e.n !== "Newell's Old Boys")).slice(0, EQUIPOS_TEMP - 2);
  const rivales = [newells, ...otros].map((e, i) => ({ ...e, corto: e.c, id: "T" + i }));
  const equipos = mezclar([equipoUsuarioGuardable(), ...rivales]);
  temp = { equipos, tabla: equipos.map(filaTabla), fechas: fixture(EQUIPOS_TEMP), fecha: 0, terminado: false, ultimos: [], premio: 0 };
  const h = historialTemp(); h.jugadas++; guardarHistorialTemp(h);
  guardarTemp();
}

function abrirTemporada() {
  mostrarPantalla("pantalla-temporada");
  dibujarTemporada();
}

function dibujarTemporada() {
  const cont = $("#temporada-contenido");
  const h = historialTemp();
  $("#temp-historial").textContent = `Temporadas ganadas: ${h.titulos} · jugadas: ${h.jugadas}`;
  if (!clubCompleto()) return (cont.innerHTML = avisoSinEquipo());
  if (!temp) {
    cont.innerHTML = `<p class="sbc-intro">Tu club contra ${EQUIPOS_TEMP - 1} equipos históricos del fútbol argentino (incluido un Newell's), todos contra todos en ${EQUIPOS_TEMP - 1} fechas. De local sumás +${LOCALIA}.
      Premios según tu posición final: 🪙 ${fmtMonedas(PREMIO_TEMP[0])} al campeón, ${fmtMonedas(PREMIO_TEMP[1])} al segundo, ${fmtMonedas(PREMIO_TEMP[2])} al tercero…</p>
      <div class="acciones"><button class="btn principal" id="btn-temp-nueva">Empezar temporada</button></div>`;
    $("#btn-temp-nueva").onclick = () => { nuevaTemporada(); dibujarTemporada(); };
    return;
  }
  const orden = ordenarTabla(temp.tabla);
  const mipos = orden.findIndex((f) => f.eq.usuario) + 1;
  let html = "";
  if (temp.terminado) {
    html += `<p class="torneo-estado ${mipos === 1 ? "campeon-msj" : ""}">${mipos === 1 ? "🏆 ¡SALISTE CAMPEÓN!" : `Terminaste ${mipos}°`} · Premio: 🪙 ${fmtMonedas(temp.premio)}</p>
      <div class="acciones"><button class="btn principal" id="btn-temp-nueva2">Nueva temporada</button></div>`;
  } else {
    const rivalId = temp.fechas[temp.fecha].map(([i, j]) => [temp.equipos[i], temp.equipos[j]]).find(([a, b]) => a.usuario || b.usuario);
    const rival = rivalId ? (rivalId[0].usuario ? rivalId[1] : rivalId[0]) : null;
    const deLocal = rivalId && rivalId[0].usuario;
    html += `<p class="torneo-estado"><b>Fecha ${temp.fecha + 1} de ${temp.fechas.length}</b> · Vas ${mipos}°${rival ? ` · Próximo rival: <b>${esc(rival.n)} ${rival.a}</b> (${rival.ovr}) · ${deLocal ? "🏟 de local" : "✈ de visitante"}` : ""}</p>
      <div class="acciones"><button class="btn principal" id="btn-temp-jugar">Jugar fecha ${temp.fecha + 1}</button></div>`;
  }
  html += tablaHTML(temp.tabla, { clasifican: 1, titulo: "Tabla de posiciones" });
  if (temp.ultimos.length) html += `<div class="ultimos"><h4>Fecha ${temp.fecha}</h4>${temp.ultimos.map((r) => resultadoCortoHTML(r, eqTemp)).join("")}</div>`;
  cont.innerHTML = html;
  if (typeof mostrarEvolucionPendiente === "function") setTimeout(mostrarEvolucionPendiente, 100);
  cont.querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
  if ($("#btn-temp-jugar")) $("#btn-temp-jugar").onclick = jugarFechaTemporada;
  if ($("#btn-temp-nueva2")) $("#btn-temp-nueva2").onclick = () => { nuevaTemporada(); dibujarTemporada(); };
}

async function jugarFechaTemporada() {
  if (!clubCompleto() || temp.terminado) return dibujarTemporada();
  let mio = null;
  temp.ultimos = [];
  temp.fechas[temp.fecha].forEach(([i, j]) => {
    const a = temp.equipos[i], b = temp.equipos[j];
    const m = partidoTorneo(a, b, false, "temporada", "a");
    anotarResultado(temp.tabla, a, b, m.ga, m.gb);
    temp.ultimos.push(guardarPartido(m));
    if (a.usuario || b.usuario) mio = m;
  });
  temp.fecha++;
  if (temp.fecha === temp.fechas.length) {
    temp.terminado = true;
    const pos = ordenarTabla(temp.tabla).findIndex((f) => f.eq.usuario);
    temp.premio = PREMIO_TEMP[pos] ?? 300;
    sumarMonedas(temp.premio);
    if (pos === 0) { const h = historialTemp(); h.titulos++; guardarHistorialTemp(h); }
    registrarEvento("temporada", { posicion: pos + 1 });
  }
  guardarTemp();
  if (mio) await relatarPartido(mio, `Temporada · Fecha ${temp.fecha}${textoLocalia(mio)}`);
  dibujarTemporada();
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-libertadores").onclick = () => abrirLibertadores("club");
  $("#btn-temporada").onclick = abrirTemporada;
});
