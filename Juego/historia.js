// ===================== MODO HISTORIA CANALLA =====================
// Capítulos con los partidos más importantes de la historia del club. Los jugás con tu equipo del Squad Builder,
// cada partido tiene un objetivo y se puede reintentar todas las veces que quieras.
// Completar un capítulo da su premio y desbloquea el siguiente.

const CLAVE_HISTORIA = "draftCanalla.historia.v1";
let historia = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_HISTORIA)) || {}; } catch (e) { return {}; } })();
const guardarHistoria = () => { try { localStorage.setItem(CLAVE_HISTORIA, JSON.stringify(historia)); } catch (e) {} };

// rivales: { n (nombre), c (como se muestra), s (sigla), col, ovr, f (goleadores del relato) }
// DIFICULTAD_HISTORIA: los rivales del modo historia juegan con +1 (se subió la dificultad en dic-2026)
const DIFICULTAD_HISTORIA = 2; // 15-dic-2026: +2
const R_ = (c, s, col, ovr, f) => ({ n: c, c, s, col, ovr: ovr + DIFICULTAD_HISTORIA, f });

// objetivo: tipo ganar | ganarPor n | noPerder | golesMin n | vallaInvicta | noPerderPorMas n
// penales: true = si empatan, se define por penales (cuenta como ganar si ganás la tanda)
const CAPITULOS = [
  { id: "1971", anio: 1971, titulo: "La primera estrella", dt: "Ángel Labruna",
    intro: "Nacional 1971. Central nunca había sido campeón en el profesionalismo. Con Labruna en el banco, un equipo duro y un Poy encendido, va por la primera estrella de un club del interior.",
    partidos: [
      { titulo: "Debut del Nacional", rival: R_("San Martín de Tucumán '71", "SMT", ["#d71920", "#ffffff"], 74, ["su 9", "su 10"]),
        texto: "La campaña arrancó con un 4-1 en casa.", obj: { tipo: "ganarPor", n: 2 } },
      { titulo: "Semifinal: el clásico de la palomita", rival: R_("Newell's '71", "NOB", ["#d71920", "#111111"], 79, ["Obberti", "su 10"]),
        texto: "19 de diciembre: Poy vuela de palomita y Central gana 1-0.", obj: { tipo: "ganar" }, penales: true },
      { titulo: "La final", rival: R_("San Lorenzo '71", "CASLA", ["#1d3f8f", "#c8102e"], 80, ["Scotta", "Fischer"]),
        texto: "San Lorenzo se puso arriba, pero Gramajo y Colman lo dieron vuelta: 2-1 y campeón.", obj: { tipo: "ganar" }, penales: true },
    ],
    premio: { monedas: 1500, tipo: "pick-ids:Aldo Poy|Momento,Jorge González|Momento,Aldo Poy|Prime" } },
  { id: "1973", anio: 1973, titulo: "Bicampeón con Griguol", dt: "Carlos Griguol",
    intro: "Nacional 1973. Central llega al cuadrangular final contra River, Atlanta y San Lorenzo, todo en cancha neutral.",
    partidos: [
      { titulo: "Cuadrangular: River", rival: R_("River '73", "CARP", ["#ffffff", "#d71920"], 80, ["Más", "su 10"]),
        texto: "Arranque con un 3-1 a River.", obj: { tipo: "ganarPor", n: 2 } },
      { titulo: "Cuadrangular: Atlanta", rival: R_("Atlanta '73", "CAA", ["#1d3f8f", "#f5c400"], 77, ["su 9", "su 10"]),
        texto: "Segunda victoria seguida para quedar a un paso.", obj: { tipo: "ganar" } },
      { titulo: "El empate del título", rival: R_("San Lorenzo '73", "CASLA", ["#1d3f8f", "#c8102e"], 81, ["Scotta", "su 10"]),
        texto: "29 de diciembre: el 1-1 en cancha de River alcanzó para dar la vuelta.", obj: { tipo: "noPerder" } },
    ],
    premio: { monedas: 2000, tipo: "heroe" } },
  { id: "1975", anio: 1975, titulo: "Kempes en la Copa", dt: "Carlos Griguol",
    intro: "Copa Libertadores 1975. Central y Newell's se cruzan en la Copa y el Matador Kempes aparece en el clásico más importante.",
    partidos: [
      { titulo: "El clásico de la Libertadores", rival: R_("Newell's '75", "NOB", ["#d71920", "#111111"], 81, ["Zanabria", "su 9"]),
        texto: "Gol de Kempes y victoria en el clásico de la Copa.", obj: { tipo: "ganar" } },
    ],
    premio: { monedas: 2500, tipo: "carta:Mario Kempes|Momento" } },
  { id: "1980", anio: 1980, titulo: "El Nacional del 80", dt: "Ángel Tulio Zof",
    intro: "Nacional 1980. El equipo de Zof, con Bauza, Palma y compañía, elimina a Newell's y aplasta a Racing de Córdoba en la final.",
    partidos: [
      { titulo: "Semifinal ida: Newell's", rival: R_("Newell's '80", "NOB", ["#d71920", "#111111"], 81, ["su 9", "su 10"]),
        texto: "En la ida fue 3-0 para Central.", obj: { tipo: "ganarPor", n: 2 } },
      { titulo: "Final ida: Racing de Córdoba", rival: R_("Racing de Córdoba '80", "RAC", ["#7fc4ef", "#ffffff"], 80, ["Oyola", "su 10"]),
        texto: "Goleada histórica: 5-1 con goles de Bauza, Palma, Marchetti, Agonil y Trama.", obj: { tipo: "golesMin", n: 3 } },
      { titulo: "Final vuelta: a cuidar la ventaja", rival: R_("Racing de Córdoba '80", "RAC", ["#7fc4ef", "#ffffff"], 82, ["Oyola", "su 10"]),
        texto: "Perdió 2-0 en Córdoba, pero el 5-1 de la ida alcanzó: campeón 5-3 en el global.", obj: { tipo: "noPerderPorMas", n: 3 } },
    ],
    premio: { monedas: 2500, tipo: "pick-icono" } },
  { id: "8687", anio: 1987, titulo: "De la B a campeón", dt: "Ángel Tulio Zof",
    intro: "Temporada 1986/87. Recién ascendido, Central pelea el campeonato con Newell's e Independiente hasta la última fecha. Palma termina goleador con 20 goles.",
    partidos: [
      { titulo: "El clásico de la pelea", rival: R_("Newell's '87", "NOB", ["#d71920", "#111111"], 82, ["su 9", "su 10"]),
        texto: "El título se definió por un punto sobre Newell's: cada clásico pesaba doble.", obj: { tipo: "ganar" } },
      { titulo: "Visita a Independiente", rival: R_("Independiente '87", "CAI", ["#d71920", "#ffffff"], 83, ["su 9", "su 10"]),
        texto: "Otro rival directo en la recta final.", obj: { tipo: "noPerder" } },
      { titulo: "Última fecha en Temperley", rival: R_("Temperley '87", "CAT", ["#7fc4ef", "#ffffff"], 78, ["su 9", "su 10"]),
        texto: "2 de mayo de 1987: el 1-1 alcanzó para ser el primer campeón de Primera recién ascendido.", obj: { tipo: "noPerder" } },
    ],
    premio: { monedas: 3000, tipo: "promo" } },
  { id: "1995", anio: 1995, titulo: "La epopeya de la Conmebol", dt: "Ángel Tulio Zof",
    intro: "Copa Conmebol 1995. En la ida de la final, Atlético Mineiro gana 4-0 en Brasil. Parecía imposible.",
    partidos: [
      { titulo: "Final ida en Belo Horizonte", rival: R_("Atlético Mineiro '95", "CAM", ["#111111", "#ffffff"], 85, ["su 9", "su 10"]),
        texto: "El 0-4 de la ida. Tu objetivo: que no sea tan grave.", obj: { tipo: "noPerderPorMas", n: 2 } },
      { titulo: "Final vuelta: la remontada", rival: R_("Atlético Mineiro '95", "CAM", ["#111111", "#ffffff"], 84, ["su 9", "su 10"]),
        texto: "19 de diciembre: Da Silva, Carbonari (2) y Cardetti hacen el 4-0 y Central gana por penales.", obj: { tipo: "ganarPor", n: 2 }, penales: false },
    ],
    premio: { monedas: 3000, tipo: "pick-ids:Rubén Da Silva|Momento,Petaco Carbonari|Momento,Omar Palma|Prime" } },
  { id: "2018", anio: 2018, titulo: "Copa Argentina 2018", dt: "Edgardo Bauza",
    intro: "El Patón Bauza, campeón como jugador en el 80, vuelve a dar una vuelta como DT. La final es contra Gimnasia en Mendoza.",
    partidos: [
      { titulo: "La final contra Gimnasia", rival: R_("Gimnasia '18", "GELP", ["#ffffff", "#1d3f8f"], 82, ["su 9", "su 10"]),
        texto: "1-1 con gol de Zampedri y Ledesma figura en los penales.", obj: { tipo: "ganar" }, penales: true },
    ],
    premio: { monedas: 3000, tipo: "pick-ids:Jeremías Ledesma|Momento,Fernando Zampedri|Momento,Marco Ruben|Campeón 2018" } },
  { id: "2023", anio: 2023, titulo: "Copa de la Liga 2023", dt: "Miguel Ángel Russo",
    intro: "El equipo de Russo llega a las semifinales contra River y a la final contra Platense en Santiago del Estero.",
    partidos: [
      { titulo: "Semifinal contra River", rival: R_("River '23", "CARP", ["#ffffff", "#d71920"], 86, ["su 9", "su 10"]),
        texto: "0-0 y Broun ataja tres penales.", obj: { tipo: "vallaInvicta" }, penales: true },
      { titulo: "La final contra Platense", rival: R_("Platense '23", "CAP", ["#ffffff", "#5c3a21"], 82, ["su 9", "su 10"]),
        texto: "Golazo de Lovera y 1-0: campeón.", obj: { tipo: "ganar" }, penales: true },
    ],
    premio: { monedas: 3500, tipo: "pick-ids:Jorge Broun|Momento,Maximiliano Lovera|Momento,Ignacio Malcorra|Momento" } },
  { id: "2026", anio: 2026, titulo: "Fideo, la Liga y la Supercopa", dt: "",
    intro: "Con Di María de vuelta en casa, Central termina 2025 como el mejor del año y en 2026 va por la Supercopa Internacional y un clásico más.",
    partidos: [
      { titulo: "Supercopa Internacional", rival: R_("Estudiantes '26", "EDLP", ["#d71920", "#ffffff"], 85, ["Alexis Castro", "su 10"]),
        texto: "Estudiantes golpeó primero, pero Di María (2) y Julián Fernández lo dieron vuelta: 3-1.", obj: { tipo: "golesMin", n: 2 }, penales: true },
      { titulo: "El clásico del Apertura 2026", rival: R_("Newell's '26", "NOB", ["#d71920", "#111111"], 84, ["su 9", "su 10"]),
        texto: "2-0 en el Coloso con goles de Di María y Copetti.", obj: { tipo: "vallaInvicta" } },
    ],
    premio: { monedas: 5000, tipo: "pick-campeon" } },
];

const textoObjetivo = (o) => ({
  ganar: "Ganá el partido",
  ganarPor: `Ganá por ${o.n} goles o más`,
  noPerder: "No pierdas",
  golesMin: `Hacé ${o.n} goles o más`,
  vallaInvicta: "No recibas goles",
  noPerderPorMas: `No pierdas por más de ${o.n} goles`,
}[o.tipo]);

function cumpleObjetivo(o, gf, gc, ganoPenales) {
  if (o.tipo === "ganar") return gf > gc || ganoPenales;
  if (o.tipo === "ganarPor") return gf - gc >= o.n;
  if (o.tipo === "noPerder") return gf >= gc;
  if (o.tipo === "golesMin") return gf >= o.n;
  if (o.tipo === "vallaInvicta") return gc === 0;
  if (o.tipo === "noPerderPorMas") return gc - gf <= o.n;
  return false;
}

const estadoCap = (cap) => (historia[cap.id] = historia[cap.id] || { ok: [], cobrado: false, intentos: 0 });
const capCompleto = (cap) => cap.partidos.every((_, i) => estadoCap(cap).ok[i]);
const capitulosCompletos = () => CAPITULOS.filter(capCompleto).length;
const capDesbloqueado = (i) => i === 0 || capCompleto(CAPITULOS[i - 1]);

function abrirHistoria() {
  mostrarPantalla("pantalla-historia");
  window.scrollTo(0, 0);
  dibujarHistoria();
}

let capAbierto = null;

function dibujarHistoria() {
  const cont = $("#historia-contenido");
  if (capAbierto !== null) return dibujarCapitulo(capAbierto);
  cont.innerHTML = `<p class="sbc-intro">Reviví los partidos más grandes de Central con tu equipo del Squad Builder. Cada partido tiene un objetivo y podés reintentarlo todas las veces que quieras. Al completar un capítulo cobrás su premio y se abre el siguiente.</p>
    <p class="logros-resumen">📖 <b>${capitulosCompletos()}</b> de ${CAPITULOS.length} capítulos completos</p>
    <div class="historia-lista">${CAPITULOS.map((cap, i) => {
      const abierto = capDesbloqueado(i), hecho = capCompleto(cap);
      const ok = estadoCap(cap).ok.filter(Boolean).length;
      return `<button class="historia-cap${hecho ? " hecho" : ""}${abierto ? "" : " bloqueado"}" data-i="${i}" ${abierto ? "" : "disabled"}>
        <span class="historia-anio">${cap.anio}</span>
        <div><b>${esc(cap.titulo)}</b><small>${abierto ? `${ok}/${cap.partidos.length} partidos · ${hecho ? "✓ Completo" : esc(nombrePremio(cap.premio.tipo))}` : "🔒 Completá el capítulo anterior"}</small></div>
      </button>`;
    }).join("")}</div>`;
  cont.querySelectorAll(".historia-cap:not([disabled])").forEach((b) => (b.onclick = () => { capAbierto = +b.dataset.i; dibujarHistoria(); window.scrollTo(0, 0); }));
}

function dibujarCapitulo(i) {
  const cap = CAPITULOS[i];
  const st = estadoCap(cap);
  const listo = clubCompleto();
  const cont = $("#historia-contenido");
  cont.innerHTML = `
    <div class="historia-cabecera"><span class="historia-anio grande">${cap.anio}</span>
      <div><h3>${esc(cap.titulo)}</h3>${cap.dt ? `<small>DT: ${esc(cap.dt)}</small>` : ""}</div></div>
    <p class="historia-intro">${esc(cap.intro)}</p>
    ${listo ? "" : `<p class="lib-draft-aviso">Necesitás los 11 titulares en tu Squad Builder para jugar. <button class="btn chico" id="btn-hist-club">Ir al Squad Builder</button></p>`}
    <div class="historia-partidos">${cap.partidos.map((p, k) => `
      <div class="historia-partido${st.ok[k] ? " ok" : ""}">
        <div class="historia-partido-cab">${escudoMini(p.rival)}<div><b>${esc(p.titulo)}</b><small>vs ${esc(p.rival.c)} (${p.rival.ovr})</small></div></div>
        <p class="historia-dato">📜 ${esc(p.texto)}</p>
        <p class="historia-obj">🎯 ${textoObjetivo(p.obj)}${p.penales ? " · si empatan, penales" : ""}</p>
        ${st.ok[k] ? `<span class="objetivo-estado">✓ Cumplido</span> <button class="btn chico" data-k="${k}"${listo ? "" : " disabled"}>Jugar de nuevo</button>`
          : `<button class="btn principal" data-k="${k}"${listo ? "" : " disabled"}>Jugar</button>`}
      </div>`).join("")}</div>
    <p class="historia-premio">Premio del capítulo: <b>🪙 ${fmtMonedas(cap.premio.monedas)} + ${esc(nombrePremio(cap.premio.tipo))}</b>${st.cobrado ? " · ✓ cobrado" : ""}</p>
    <div class="acciones"><button class="btn" id="btn-hist-volver">← Todos los capítulos</button></div>`;
  cont.querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
  cont.querySelectorAll("button[data-k]").forEach((b) => (b.onclick = () => jugarHistoria(i, +b.dataset.k)));
  $("#btn-hist-volver").onclick = () => { capAbierto = null; dibujarHistoria(); };
  if ($("#btn-hist-club")) $("#btn-hist-club").onclick = abrirEquipo;
}

async function jugarHistoria(i, k) {
  if (!clubCompleto()) return;
  const cap = CAPITULOS[i], p = cap.partidos[k], st = estadoCap(cap);
  const m = { a: equipoDelClub(), b: { ...p.rival } };
  if (p.penales) jugarPartido(m); else jugarPartidoLiga(m);
  st.intentos = (st.intentos || 0) + 1;
  const ganoPenales = m.pa !== undefined && m.pa > m.pb;
  const cumplio = cumpleObjetivo(p.obj, m.ga, m.gb, ganoPenales);
  const yaEstaba = !!st.ok[k];
  if (cumplio) st.ok[k] = true;
  guardarHistoria();
  registrarEvento("partido", { modo: "historia", gano: m.ga > m.gb || ganoPenales, marcados: m.ga, recibidos: m.gb, titulares: titularesClub(), quimica: quimicaClub().total });
  await relatarPartido(m, `${cap.anio} · ${p.titulo}`);
  const pen = m.pa !== undefined ? ` (penales ${m.pa}-${m.pb})` : "";
  if (cumplio && !yaEstaba) notificar(`🎯 ¡Objetivo cumplido! ${m.ga}-${m.gb}${pen}`);
  else if (!cumplio) notificar(`❌ No alcanzó: ${m.ga}-${m.gb}${pen}. ${textoObjetivo(p.obj)}. ¡Probá de nuevo!`, 3600);
  if (capCompleto(cap) && !st.cobrado) {
    st.cobrado = true;
    guardarHistoria();
    sumarMonedas(cap.premio.monedas);
    registrarEvento("historia", { capitulo: cap.id });
    const sigue = CAPITULOS[i + 1];
    await avisar(`Cobraste 🪙 ${fmtMonedas(cap.premio.monedas)} y ${nombrePremio(cap.premio.tipo)}.${sigue ? ` Se desbloqueó "${sigue.anio}: ${sigue.titulo}".` : " ¡Completaste toda la historia!"}`, { titulo: `📖 ¡Capítulo ${cap.anio} completo!`, boton: "Ver premio" });
    entregarPremio(cap.premio.tipo, `Historia ${cap.anio}`, () => { mostrarPantalla("pantalla-historia"); dibujarHistoria(); }, { bloquear: true });
  }
  dibujarHistoria();
  if (typeof mostrarEvolucionPendiente === "function") mostrarEvolucionPendiente();
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("#btn-historia")) $("#btn-historia").onclick = () => { capAbierto = null; abrirHistoria(); };
});
