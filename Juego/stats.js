// ===================== ESTADÍSTICAS DE LAS CARTAS =====================
// Cartas comunes: las 6 stats calculadas para cada temporada (datos.js, campo s).
// Íconos y héroes: salen de un perfil por posición a partir de su media.

const NOMBRES_STATS = ["RIT", "TIR", "PAS", "REG", "DEF", "FIS"];
const NOMBRES_STATS_ARQ = ["EST", "PAR", "SAQ", "REF", "VEL", "POS"];

const PERFIL_STATS = {
  POR: [1, 0, -6, 2, -8, 1],
  DFC: [-8, -30, -12, -14, 5, 3],
  LI: [2, -22, -4, -3, 1, -2], LD: [2, -22, -4, -3, 1, -2], CAI: [3, -20, -3, -1, -1, -3], CAD: [3, -20, -3, -1, -1, -3],
  MCD: [-10, -12, -1, -6, 3, 3],
  MC: [-6, -4, 3, 1, -12, -3],
  MCO: [-2, 1, 3, 4, -35, -10],
  MI: [3, -4, 0, 2, -25, -8], MD: [3, -4, 0, 2, -25, -8],
  EI: [5, -2, -3, 4, -40, -12], ED: [5, -2, -3, 4, -40, -12],
  DC: [0, 4, -10, -1, -40, 1],
};

function hashTexto(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function statsDe(c) {
  if (c.s && !c.icono && !c.heroe) {
    const k = c.a.indexOf(c.anio);
    if (k >= 0 && c.s[k]) return c.s[k];
  }
  const perfil = PERFIL_STATS[(c.q || [])[0]] || PERFIL_STATS.MC;
  const h = hashTexto(c.n + (c.version || ""));
  return perfil.map((d, i) => Math.max(20, Math.min(99, c.val + d + (((h >> (i * 3)) & 7) - 3))));
}

const nombresStats = (c) => ((c.q || [])[0] === "POR" ? NOMBRES_STATS_ARQ : NOMBRES_STATS);
const claseStat = (v) => (v >= 85 ? "s-alta" : v >= 70 ? "s-media" : v >= 50 ? "s-baja" : "s-muybaja");

// Bloque chico de 6 stats para mostrar dentro de una carta (opciones del draft)
function statsMiniHTML(c) {
  const st = statsDe(c), nom = nombresStats(c);
  return `<span class="carta-stats">${st.map((v, i) => `<span><i>${nom[i]}</i><b class="${claseStat(v)}">${v}</b></span>`).join("")}</span>`;
}

// ---------- ficha de la carta (dada vuelta) ----------
function abrirFichaCarta(c) {
  const st = statsDe(c), nom = nombresStats(c);
  const copias = (typeof coleccion !== "undefined" && coleccion.cartas[c.id]) || 0;
  const tipo = c.promo ? PROMOS[c.promo].nombre : c.icono ? `Ícono ${c.version}` : c.heroe ? "Héroe" : esMejor(c) ? `${nivel(c.val)[0].toUpperCase() + nivel(c.val).slice(1)} · Mejor temporada` : nivel(c.val)[0].toUpperCase() + nivel(c.val).slice(1);
  // Todas las cartas de la misma persona: versiones de ícono, héroe y cartas comunes (oro, plata, bronce)
  const idDe = (x) => x.id || `${x.n}|${x.anio}`;
  const quien = persona(c);
  const orden = (x) => (x.icono ? VERSIONES.indexOf(x.version) : x.heroe ? 3 : x.promo ? 4 + Number(x.anio) / 10000 : 6 + Number(x.anio) / 10000);
  const familia = CARTAS.filter((x) => persona(x) === quien).sort((a, b) => orden(a) - orden(b));
  const etiqueta = (x) => (x.promo ? x.etiqueta.replace(/ \d{4}$/, "") + (["momento", "cantera", "regreso", "evo", "aniversario"].includes(x.promo) ? "" : " " + String(x.anio).slice(2)) : x.icono ? `Ícono ${x.version}` : x.heroe ? "Héroe" : x.anio);
  const otras = familia.length > 1 ? familia.map((x) => {
    const tengo = typeof coleccion !== "undefined" && coleccion.cartas[x.id];
    return `<button class="otra-carta nivel-${nivelCarta(x)}${idDe(x) === idDe(c) ? " actual" : ""}" data-id="${esc(x.id)}" title="${tengo ? "La tenés" : "No la tenés"}">
      <span>${esc(String(etiqueta(x)))}</span><b>${x.val}</b>${tengo ? '<i>✓</i>' : ""}</button>`;
  }).join("") : "";
  const tituloOtras = familia.some(esEspecial) ? "Todas sus cartas:" : "Sus temporadas:";
  $("#ficha-caja").innerHTML = `
    <div class="modal-cabecera"><h2>${esc(c.n)}</h2><button class="cerrar" id="ficha-cerrar" aria-label="Cerrar">×</button></div>
    <div class="ficha-detalle">
      <div class="carta3d-zona">
        <div class="carta3d" id="carta3d">
          <div class="carta3d-giro">
            <div class="carta3d-cara frente"><div class="carta nivel-${nivelCarta(c)}">${cartaHTML(c)}</div><span class="carta3d-brillo"></span></div>
            <div class="carta3d-cara dorso nivel-${nivelCarta(c)}">
              <img class="dorso-escudo" src="${LOGO}" alt="">
              <b class="dorso-nombre">${esc(c.n)}</b>
              <small class="dorso-tipo">${esc(tipo)} · ${c.anio}</small>
              <div class="dorso-stats">${st.map((v, i) => `<span><i>${nom[i]}</i><b class="${claseStat(v)}">${v}</b></span>`).join("")}</div>
              <small class="dorso-pos">${(c.q || [c.p]).join(" · ")}</small>
              ${c.motivo ? `<p class="dorso-motivo">${esc(c.motivo)}</p>` : ""}
            </div>
          </div>
        </div>
        <small class="carta3d-ayuda">Mové el dedo para inclinarla · tocala para darla vuelta</small>
      </div>
      <div>
        <p class="ficha-tipo">${esc(tipo)} · ${c.anio}${copias ? ` · Tenés ${copias}` : ""}</p>
        <div class="stats-barras">${st.map((v, i) => `
          <div class="stat-fila"><span>${nom[i]}</span><div class="stat-pista"><div class="stat-barra ${claseStat(v)}" style="width:${v}%"></div></div><b class="${claseStat(v)}">${v}</b></div>`).join("")}
        </div>
        <p class="ficha-pos">Posiciones: <b>${(c.q || [c.p]).join(" · ")}</b></p>
        ${typeof fatalDe === "function" ? `<p class="ficha-pos">Modo Fatal: ${fatalHTML(c)}</p>` : ""}
        ${c.motivo ? `<p class="ficha-motivo">${esc(c.motivo)}</p>` : ""}
        ${otras ? `<p class="ficha-pos">${tituloOtras}</p><div class="ficha-temporadas">${otras}</div>` : ""}
        ${typeof alternarWishlist === "function" && !/\|Evo /.test(c.id) ? `<button class="btn chico btn-wish${enWishlist(c.id) ? " en-wish" : ""}" id="ficha-wish">${enWishlist(c.id) ? "🎯 En tu wishlist · quitar" : "🎯 Agregar a mi wishlist"}</button>` : ""}
      </div>
    </div>`;
  activarCarta3d($("#carta3d"));
  if ($("#ficha-wish")) $("#ficha-wish").onclick = () => { if (alternarWishlist(c.id) !== false) abrirFichaCarta(c); };
  $("#ficha-caja").querySelectorAll(".otra-carta").forEach((b) => (b.onclick = () => { if (!b.classList.contains("actual")) abrirFichaCarta(CARTA_POR_ID[b.dataset.id]); }));
  $("#ficha-cerrar").onclick = () => $("#ficha-carta").classList.remove("abierto");
  $("#ficha-carta").onclick = (e) => e.target.id === "ficha-carta" && $("#ficha-carta").classList.remove("abierto");
  $("#ficha-carta").classList.add("abierto");
}

// Carta 3D de la ficha: se inclina siguiendo el dedo o el mouse (con un brillo que se mueve) y se da vuelta al tocarla
function activarCarta3d(el) {
  if (!el) return;
  const giro = el.querySelector(".carta3d-giro");
  let rx = 0, ry = 0, vuelta = false, mov = 0, x0 = 0, y0 = 0, abajo = false;
  const pintar = () => {
    giro.style.transform = `rotateX(${rx}deg) rotateY(${ry + (vuelta ? 180 : 0)}deg)`;
    el.style.setProperty("--mx", `${50 + ry * 2.2}%`); el.style.setProperty("--my", `${50 - rx * 2.2}%`);
  };
  const mover = (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    ry = Math.max(-22, Math.min(22, px * 40)); rx = Math.max(-22, Math.min(22, -py * 40));
    if (abajo) mov += Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0);
    x0 = e.clientX; y0 = e.clientY;
    el.classList.add("tocando"); pintar();
  };
  el.onpointerdown = (e) => { abajo = true; mov = 0; x0 = e.clientX; y0 = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (er) {} mover(e); };
  el.onpointermove = mover;
  el.onpointerup = (e) => { abajo = false; if (mov < 14) { vuelta = !vuelta; } rx = 0; ry = 0; el.classList.remove("tocando"); pintar(); };
  el.onpointerleave = () => { if (abajo) return; rx = 0; ry = 0; el.classList.remove("tocando"); pintar(); };
  el.onpointercancel = el.onpointerleave;
  pintar();
}

document.addEventListener("DOMContentLoaded", () => {
  // En las opciones del draft: mostrar/ocultar stats (se recuerda la preferencia)
  let ver = false;
  try { ver = localStorage.getItem("draftCanalla.verStats") === "1"; } catch (e) {}
  const aplicar = () => { $("#opciones").classList.toggle("ver-stats", ver); $("#btn-ver-stats").classList.toggle("activo", ver); };
  aplicar();
  $("#btn-ver-stats").onclick = () => {
    ver = !ver;
    try { localStorage.setItem("draftCanalla.verStats", ver ? "1" : "0"); } catch (e) {}
    aplicar();
  };
});

// ---------- estadísticas de todo el plantel del draft ----------
function abrirStatsDraft() {
  const llenos = estado.puestos.map((p, i) => ({ p, i })).filter(({ p }) => p.jugador);
  const cont = $("#stats-draft-contenido");
  if (!llenos.length) {
    cont.innerHTML = `<p class="sbc-intro">Todavía no elegiste jugadores. Tocá un puesto vacío para empezar.</p>`;
  } else {
    const grupos = [["titular", "Titulares"], ["suplente", "Suplentes"], ["reserva", "Reservas"]];
    cont.innerHTML = grupos.map(([g, titulo]) => {
      const filas = llenos.filter(({ p }) => p.grupo === g);
      if (!filas.length) return "";
      return `<h3 class="stats-draft-grupo">${titulo}</h3><div class="tabla-scroll"><table class="tabla-stats-draft">
        <thead><tr><th>Pos</th><th>Med</th><th class="izq">Jugador</th><th>Año</th>${NOMBRES_STATS.map((n) => `<th>${n}</th>`).join("")}</tr></thead>
        <tbody>${filas.map(({ p, i }) => {
          const c = p.jugador, st = statsDe(c);
          return `<tr data-i="${i}"><td class="pos">${esc(rotuloElegido(p))}</td><td>${mediaHTML(c)}</td>
            <td class="izq nombre"><span class="n-largo">${esc(c.n)}</span><span class="n-corto">${esc(apellido(c.n))}</span></td><td>${esc(String(c.anio).length === 4 ? "'" + String(c.anio).slice(2) : String(c.anio))}</td>
            ${st.map((v) => `<td class="${claseStat(v)}">${v}</td>`).join("")}</tr>`;
        }).join("")}</tbody></table></div>`;
    }).join("") + `<p class="diario-nota">Tocá un jugador para ver su ficha completa. Para los arqueros, las columnas son EST (estirada), PAR (paradas), SAQ, REF, VEL y POS.</p>`;
    cont.querySelectorAll("tr[data-i]").forEach((tr) => (tr.onclick = () => abrirFichaCarta(estado.puestos[+tr.dataset.i].jugador)));
  }
  $("#modal-stats-draft").classList.add("abierto");
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-stats-draft").onclick = abrirStatsDraft;
  $("#stats-draft-cerrar").onclick = () => $("#modal-stats-draft").classList.remove("abierto");
  $("#modal-stats-draft").onclick = (e) => e.target.id === "modal-stats-draft" && $("#modal-stats-draft").classList.remove("abierto");
});
