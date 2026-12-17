// Diseño: franja "Hoy" del inicio y barra de navegación inferior.

// ---------- franja "Hoy" ----------
function proximaPromoFecha() {
  if (typeof PROMOS_FECHA === "undefined") return null;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  let mejor = null;
  for (const p of PROMOS_FECHA) {
    let f = new Date(hoy.getFullYear(), p.mes - 1, p.dia);
    if (f < hoy) f = new Date(hoy.getFullYear() + 1, p.mes - 1, p.dia);
    const dias = Math.round((f - hoy) / 864e5);
    if (!mejor || dias < mejor.dias) mejor = { ...p, dias };
  }
  return mejor;
}

function chipHoy(ico, titulo, texto, accion, destacado = false) {
  return `<button class="hoy-chip${destacado ? " destacado" : ""}" data-accion="${accion}">
    <span class="hoy-ico">${ico}</span><span class="hoy-txt"><b>${esc(titulo)}</b><small>${esc(texto)}</small></span></button>`;
}

function dibujarHoy() {
  const caja = $("#hoy");
  if (!caja || typeof coleccion === "undefined") return;
  const chips = [];
  // sobres gratis
  const n = coleccion.sobres || 0;
  chips.push(chipHoy("🎁", n > 0 ? `${n} ${n === 1 ? "sobre" : "sobres"}` : "Sobre gratis",
    n > 0 ? "guardados para abrir" : "ilimitado", "btn-sobres", n > 0));
  // draft del día
  if (typeof yaCobradoHoy === "function") {
    const hecho = yaCobradoHoy();
    chips.push(chipHoy("📅", "Draft del día", hecho ? "completado ✓" : "con premio", "btn-empezar", !hecho));
  }
  // promo de fecha
  const pf = proximaPromoFecha();
  if (pf) chips.push(chipHoy("✨", pf.nombre, pf.dias === 0 ? "¡hoy! sobre gratis" : pf.dias === 1 ? "mañana" : `en ${pf.dias} días`, "btn-sobres", pf.dias === 0));
  // evolución en curso
  if (typeof evos !== "undefined" && evos.activas.length) {
    const nombres = evos.activas.map((a) => (typeof CARTA_POR_ID !== "undefined" && CARTA_POR_ID[a.carta] ? CARTA_POR_ID[a.carta].n : "en curso"));
    chips.push(chipHoy("⬆", evos.activas.length > 1 ? "Evoluciones" : "Evolución", nombres.join(" y "), "btn-evoluciones"));
  }
  // objetivos pendientes de cobrar
  const aviso = $("#aviso-objetivos");
  if (aviso && !aviso.hidden && Number(aviso.textContent) > 0)
    chips.push(chipHoy("🎯", "Objetivos", `${aviso.textContent} para cobrar`, "btn-objetivos", true));
  caja.innerHTML = chips.join("");
  caja.querySelectorAll(".hoy-chip").forEach((b) => (b.onclick = () => $("#" + b.dataset.accion).click()));
}

// ---------- barra inferior ----------
const PANTALLAS_CON_NAV = new Set(["pantalla-inicio", "pantalla-equipo", "pantalla-sobres", "pantalla-coleccion",
  "pantalla-logros", "pantalla-objetivos", "pantalla-evoluciones", "pantalla-sbc", "pantalla-historia", "pantalla-perfil", "pantalla-hol", "pantalla-online"]);

function actualizarNav() {
  const nav = $("#nav-inferior");
  if (!nav) return;
  const activa = document.querySelector(".pantalla.activa");
  const id = activa ? activa.id : "";
  const ver = PANTALLAS_CON_NAV.has(id);
  nav.hidden = !ver;
  document.body.classList.toggle("con-nav", ver);
  nav.querySelectorAll("button").forEach((b) => b.classList.toggle("activo", b.dataset.pantalla === id || (id === "pantalla-logros" && b.dataset.pantalla === "pantalla-perfil")));
  const av = $("#nav-aviso-sobres");
  if (av && typeof coleccion !== "undefined") {
    av.hidden = !(coleccion.sobres > 0) || id === "pantalla-sobres";
    av.textContent = coleccion.sobres;
  }
}

// El inicio vuelve a dibujar la franja "Hoy"
const irAlInicioBase = irAlInicio;
irAlInicio = function () {
  irAlInicioBase();
  dibujarHoy();
  actualizarNav();
  window.scrollTo(0, 0);
};

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("#nav-inferior button").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.ir === "inicio") return irAlInicio();
      $("#" + b.dataset.ir).click();
      window.scrollTo(0, 0);
    };
  });
  // Cualquier cambio de pantalla actualiza la barra
  const obs = new MutationObserver(actualizarNav);
  document.querySelectorAll(".pantalla").forEach((p) => obs.observe(p, { attributes: true, attributeFilter: ["class"] }));
  setTimeout(() => { dibujarHoy(); actualizarNav(); }, 0);
  setInterval(() => { if ($("#pantalla-inicio").classList.contains("activa")) dibujarHoy(); actualizarNav(); }, 15000);
});
