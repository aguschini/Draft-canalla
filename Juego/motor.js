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
  m.golesA.forEach((g) => ev.push({ min: g.min, lado: "a", gol: true, quien: g.quien, txt: frase("gol", { q: g.quien }) }));
  m.golesB.forEach((g) => ev.push({ min: g.min, lado: "b", gol: true, quien: g.quien, txt: frase("gol", { q: g.quien }) }));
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
    ev.push({ min, lado, tipo, txt: frase(tipo, { q, arq: def.arq, e: eq, d: azar(def.def) }) });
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
      <div class="relato-marcador tablero">
        <div class="marcador-equipo">${escudoMini(m.a)}<span>${esc(nombre(m.a))}</span></div>
        <div class="relato-goles"><div><span id="relato-ga">0</span><i>-</i><span id="relato-gb">0</span></div><small id="relato-min">0'</small></div>
        <div class="marcador-equipo">${escudoMini(m.b)}<span>${esc(nombre(m.b))}</span></div>
      </div>
      <div class="campo-vivo" id="campo-vivo">
        <span class="mc-linea mc-medio"></span><span class="mc-circulo"></span><span class="mc-area izq"></span><span class="mc-area der"></span>
        <span class="mc-arco izq"></span><span class="mc-arco der"></span>
        <span class="mc-pelota" id="mc-pelota"></span>
        <span class="mc-flash" id="mc-flash"></span>
      </div>
      <div class="posesion"><b id="pos-a">50%</b><div class="posesion-barra"><span id="pos-barra" style="width:50%"></span></div><b id="pos-b">50%</b></div>
      <div class="gol-cartel" id="gol-cartel" hidden></div>
      <ul class="relato-lista" id="relato-lista"><li class="relato-info">${frase("arranque", {})}</li></ul>
      <div class="acciones"><button class="btn" id="btn-relato-saltar">Saltar</button><button class="btn principal" id="btn-relato-fin" hidden>Ver resultado</button></div>`;
    caja.querySelectorAll(".escudito img").forEach((img) => (img.src = LOGO));
    $("#relato").classList.add("abierto");
    let min = 0, ga = 0, gb = 0, k = 0, terminado = false;
    const lista = $("#relato-lista");
    // ---- mini cancha: la pelota se mueve según quién tiene la posesión; en cada jugada va hacia el arco ----
    const pelota = $("#mc-pelota"), cancha = $("#campo-vivo");
    const pA = 1 / (1 + Math.exp((m.b.ovr - m.a.ovr) / 10)); // el más fuerte tiene más la pelota
    let ticksA = Math.round(20 * pA), ticksB = 20 - Math.round(20 * pA), conPelota = Math.random() < pA ? "a" : "b", quieta = 0;
    const ponerPelota = (x, y) => { pelota.style.left = x + "%"; pelota.style.top = y + "%"; };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const moverPelota = () => {
      if (quieta > 0) { quieta--; return; }
      if (Math.random() < 0.18) conPelota = Math.random() < pA ? "a" : "b";
      // "a" ataca hacia la derecha, "b" hacia la izquierda
      ponerPelota(conPelota === "a" ? rnd(40, 82) : rnd(18, 60), rnd(14, 86));
    };
    const actualizarPosesion = () => {
      const t = ticksA + ticksB || 1, a = Math.round((ticksA / t) * 100);
      $("#pos-a").textContent = a + "%"; $("#pos-b").textContent = 100 - a + "%"; $("#pos-barra").style.width = a + "%";
    };
    const jugada = (e) => {
      if (!e.lado) { ponerPelota(50, 50); quieta = 3; return; }
      const der = e.lado === "a";
      conPelota = e.lado;
      if (e.gol) ponerPelota(der ? 97 : 3, rnd(42, 58));
      else if (e.tipo === "palo") ponerPelota(der ? 94 : 6, rnd(30, 36));
      else if (e.tipo === "amarilla") ponerPelota(rnd(35, 65), rnd(20, 80));
      else ponerPelota(der ? rnd(84, 92) : rnd(8, 16), rnd(30, 70));
      quieta = e.gol ? 9 : 4;
      if (e.gol) setTimeout(() => { if (!terminado) ponerPelota(50, 50); }, 700);
    };
    const cartelGol = (e) => {
      const c = $("#gol-cartel"), tuyo = (e.lado === "a" ? m.a : m.b).usuario;
      const colores = tuyo ? ["#ffd200", "#1d5fd1", "#ffffff"] : ["#ffffff", "#9aa7c7", "#ff7a7a"];
      c.className = "gol-cartel" + (tuyo ? " tuyo" : "");
      c.innerHTML = `<div class="gol-papelitos">${Array.from({ length: tuyo ? 36 : 14 }, () =>
        `<i style="left:${rnd(0, 100).toFixed(1)}%;background:${colores[Math.floor(Math.random() * colores.length)]};animation-delay:${rnd(0, .5).toFixed(2)}s;--g:${rnd(-360, 360).toFixed(0)}deg"></i>`).join("")}</div>
        <strong>¡GOOOL!</strong><span>${esc(e.quien || "")}</span>`;
      c.hidden = false;
      caja.classList.remove("tiembla"); void caja.offsetWidth; caja.classList.add("tiembla");
      const fl = $("#mc-flash"); fl.className = "mc-flash " + (e.lado === "a" ? "der" : "izq"); void fl.offsetWidth; fl.classList.add("ver");
      if (navigator.vibrate && tuyo) try { navigator.vibrate([60, 40, 120]); } catch (er) {}
      clearTimeout(cartelGol.t); cartelGol.t = setTimeout(() => (c.hidden = true), 1500);
    };
    const agregar = (e) => {
      const li = document.createElement("li");
      li.className = e.gol ? `relato-gol lado-${e.lado}${(e.lado === "a" ? m.a : m.b).usuario ? " tuyo" : ""}` : e.lado ? `lado-${e.lado}` : "relato-info";
      li.innerHTML = `<b>${e.min}'</b> ${esc(e.txt)}`;
      lista.prepend(li);
      if (!terminado) jugada(e);
      if (e.gol && !terminado) cartelGol(e);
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
      $("#gol-cartel").hidden = true;
      ponerPelota(50, 50);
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
      if (conPelota === "a") ticksA++; else ticksB++;
      if (min % 2 === 0) { moverPelota(); actualizarPosesion(); }
      while (k < ev.length && ev[k].min <= min) agregar(ev[k++]);
      if (min >= 90) terminar();
    }, 85);
    $("#btn-relato-saltar").onclick = terminar;
    $("#btn-relato-fin").onclick = () => { $("#relato").classList.remove("abierto"); listo(); };
  });
}
