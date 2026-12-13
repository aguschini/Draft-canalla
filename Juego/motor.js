// ===================== MOTOR DE PARTIDOS Y RELATO =====================
// Equipos del usuario (draft o Squad Builder), partido de liga (sin penales)
// y el relato minuto a minuto que se muestra antes del resultado.

const LINEA_ROL = { POR: "arq", DFC: "def", LI: "def", LD: "def", CAI: "def", CAD: "def",
  MCD: "med", MC: "med", MCO: "med", MI: "med", MD: "med", EI: "del", ED: "del", DC: "del" };

function plantelDe(titulares) {
  const pl = { arq: "el arquero", def: [], med: [], del: [] };
  titulares.forEach(({ c, rol }) => {
    const l = LINEA_ROL[rol] || "med";
    if (l === "arq") pl.arq = apellido(c.n); else pl[l].push(apellido(c.n));
  });
  ["def", "med", "del"].forEach((k) => { if (!pl[k].length) pl[k] = pl.med.length ? pl.med : ["un volante"]; });
  return pl;
}

function plantelRival(eq) {
  const f = eq.f && eq.f.length ? eq.f : ["su 9"];
  return { arq: "el arquero rival", def: ["el central", "el lateral"], med: f.slice(1).length ? f.slice(1) : f, del: f };
}

// ---------- equipos del usuario ----------
function equipoDelDraft() {
  const tit = estado.puestos.filter((p) => p.grupo === "titular" && p.jugador).map((p) => ({ c: p.jugador, rol: p.rol }));
  return { n: "Draft Canalla", a: "", c: "Tu equipo", s: "RC", ovr: fuerzaDraft(), col: ["#0a3a8c", "#ffd200"], usuario: true, f: [], plantel: plantelDe(tit) };
}

function equipoDelClub() {
  const tit = puestosEquipo().filter((p) => p.grupo === "titular" && p.id).map((p) => ({ c: cartaDe(p.id), rol: p.rol }));
  return { n: "Tu Central", a: "", c: "Tu Central", s: "RC", ovr: fuerzaClub(), col: ["#0a3a8c", "#ffd200"], usuario: true, f: [],
    goleador: goleadorEquipo, plantel: plantelDe(tit) };
}

const clubCompleto = () => equipo.titulares.filter(Boolean).length === 11;

// ---------- partido de liga (puede terminar empatado) ----------
function jugarPartidoLiga(m) {
  const { a, b } = m;
  m.ga = poisson(1.3 * Math.exp((a.ovr - b.ovr) / 12));
  m.gb = poisson(1.3 * Math.exp((b.ovr - a.ovr) / 12));
  m.golesA = goles(a, m.ga);
  m.golesB = goles(b, m.gb);
  m.ganador = m.ga > m.gb ? a : m.gb > m.ga ? b : null;
  m.jugado = true;
  return m;
}

// ---------- relato ----------
const FRASES = {
  gol: ["⚽ ¡GOOOOL de {q}!", "⚽ ¡GOL! {q} la manda a guardar", "⚽ ¡Golazo de {q}!", "⚽ ¡Adentro! Grita {q}", "⚽ ¡GOL! {q} no perdona"],
  atajada: ["🧤 ¡Atajadón de {arq}! Le sacó el gol a {q}", "🧤 {arq} vuela y la saca del ángulo", "🧤 Mano a mano de {q}, ganó {arq}"],
  palo: ["😱 ¡Palo! El remate de {q} se estrelló en el poste", "😱 ¡En el travesaño! Casi {q}"],
  afuera: ["{q} probó de afuera: se fue cerca", "{q} cabeceó solo y la tiró por arriba", "Contra de {e}: {q} la tiró al lateral"],
  amarilla: ["🟨 Amarilla para {d} por una patada fuerte", "🟨 {d} se ganó la amarilla"],
  arranque: ["¡Rueda la pelota!", "Arranca el partido", "Pita el árbitro y arranca"],
};
const frase = (tipo, datos) => azar(FRASES[tipo]).replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");

function eventosDelPartido(m) {
  const pa = m.a.plantel || plantelRival(m.a), pb = m.b.plantel || plantelRival(m.b);
  const ev = [];
  m.golesA.forEach((g) => ev.push({ min: g.min, lado: "a", gol: true, txt: frase("gol", { q: g.quien }) }));
  m.golesB.forEach((g) => ev.push({ min: g.min, lado: "b", gol: true, txt: frase("gol", { q: g.quien }) }));
  const ocupado = new Set(ev.map((e) => e.min));
  const n = 5 + Math.floor(Math.random() * 5);
  for (let i = 0; i < n; i++) {
    let min = 2 + Math.floor(Math.random() * 87);
    if (ocupado.has(min) || min === 45) continue;
    ocupado.add(min);
    // ataca más seguido el equipo más fuerte
    const lado = Math.random() < 1 / (1 + Math.exp((m.b.ovr - m.a.ovr) / 10)) ? "a" : "b";
    const ata = lado === "a" ? pa : pb, def = lado === "a" ? pb : pa;
    const eq = lado === "a" ? m.a.c || m.a.n : m.b.c || m.b.n;
    const tipo = azar(["atajada", "atajada", "palo", "afuera", "afuera", "amarilla"]);
    const q = azar(Math.random() < 0.6 ? ata.del : ata.med);
    ev.push({ min, lado, txt: frase(tipo, { q, arq: def.arq, e: eq, d: azar(def.def) }) });
  }
  ev.push({ min: 45, txt: "⏸️ Fin del primer tiempo" });
  return ev.sort((x, y) => x.min - y.min);
}

// Muestra el partido minuto a minuto. Devuelve una promesa que se cumple al tocar "Ver resultado".
function relatarPartido(m, titulo = "") {
  return new Promise((listo) => {
    const ev = eventosDelPartido(m);
    const nombre = (e) => (e.usuario ? e.c || "Tu equipo" : e.c || e.n);
    const caja = $("#relato-caja");
    caja.innerHTML = `
      <p class="resultado-ronda">${esc(titulo)}</p>
      <div class="relato-marcador">
        <div class="marcador-equipo">${escudoMini(m.a)}<span>${esc(nombre(m.a))}</span></div>
        <div class="relato-goles"><div><span id="relato-ga">0</span> - <span id="relato-gb">0</span></div><small id="relato-min">0'</small></div>
        <div class="marcador-equipo">${escudoMini(m.b)}<span>${esc(nombre(m.b))}</span></div>
      </div>
      <ul class="relato-lista" id="relato-lista"><li class="relato-info">${frase("arranque", {})}</li></ul>
      <div class="acciones"><button class="btn" id="btn-relato-saltar">Saltar</button><button class="btn principal" id="btn-relato-fin" hidden>Ver resultado</button></div>`;
    caja.querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
    $("#relato").classList.add("abierto");
    let min = 0, ga = 0, gb = 0, k = 0, terminado = false;
    const lista = $("#relato-lista");
    const agregar = (e) => {
      const li = document.createElement("li");
      li.className = e.gol ? `relato-gol lado-${e.lado}${(e.lado === "a" ? m.a : m.b).usuario ? " tuyo" : ""}` : e.lado ? `lado-${e.lado}` : "relato-info";
      li.innerHTML = `<b>${e.min}'</b> ${esc(e.txt)}`;
      lista.prepend(li);
      if (e.gol) {
        if (e.lado === "a") ga++; else gb++;
        $("#relato-ga").textContent = ga;
        $("#relato-gb").textContent = gb;
        caja.classList.remove("golazo"); void caja.offsetWidth; caja.classList.add("golazo");
      }
    };
    const terminar = () => {
      if (terminado) return;
      terminado = true;
      clearInterval(reloj);
      while (k < ev.length) agregar(ev[k++]);
      $("#relato-min").textContent = "90'";
      const fin = document.createElement("li");
      fin.className = "relato-info";
      fin.innerHTML = `<b>90'</b> 🏁 ¡Final del partido!${m.pa != null ? ` Se define por penales: ${m.pa} a ${m.pb}` : ""}`;
      lista.prepend(fin);
      $("#btn-relato-saltar").hidden = true;
      $("#btn-relato-fin").hidden = false;
    };
    const reloj = setInterval(() => {
      min++;
      $("#relato-min").textContent = `${min}'`;
      while (k < ev.length && ev[k].min <= min) agregar(ev[k++]);
      if (min >= 90) terminar();
    }, 85);
    $("#btn-relato-saltar").onclick = terminar;
    $("#btn-relato-fin").onclick = () => { $("#relato").classList.remove("abierto"); listo(); };
  });
}
