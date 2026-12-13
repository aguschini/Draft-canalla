// ===================== AVISOS DEL JUEGO =====================
// Reemplazan a los confirm(), alert() y prompt() del navegador por ventanas con el estilo del juego.
//   confirmar(texto, opciones) -> Promise<true|false>
//   avisar(texto, opciones)    -> Promise (se resuelve al cerrar)
//   notificar(texto)           -> cartelito que se va solo (no bloquea)
//   mostrarParaCopiar(titulo, texto) -> ventana con el texto seleccionado para copiar

function ventanaAviso({ titulo = "", texto = "", html = "", botones = [], cerrarConFondo = true }) {
  return new Promise((listo) => {
    const fondo = document.createElement("div");
    fondo.className = "aviso-juego";
    fondo.innerHTML = `<div class="aviso-juego-caja" role="dialog" aria-modal="true">
      ${titulo ? `<h3>${esc(titulo)}</h3>` : ""}
      ${texto ? `<p>${esc(texto)}</p>` : ""}${html}
      <div class="aviso-juego-botones">${botones.map((b, i) =>
        `<button class="btn${b.principal ? " principal" : ""}${b.peligro ? " peligro" : ""}" data-i="${i}">${esc(b.texto)}</button>`).join("")}</div>
    </div>`;
    const cerrar = (valor) => {
      fondo.classList.remove("abierto");
      document.removeEventListener("keydown", tecla);
      setTimeout(() => fondo.remove(), 160);
      listo(valor);
    };
    const tecla = (e) => {
      if (e.key === "Escape") cerrar(botones.find((b) => b.cancelar)?.valor ?? false);
      if (e.key === "Enter") { e.preventDefault(); cerrar(botones.find((b) => b.principal)?.valor ?? true); }
    };
    fondo.querySelectorAll("button[data-i]").forEach((b) => (b.onclick = () => cerrar(botones[+b.dataset.i].valor)));
    if (cerrarConFondo) fondo.onclick = (e) => e.target === fondo && cerrar(botones.find((b) => b.cancelar)?.valor ?? false);
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fondo);
    requestAnimationFrame(() => fondo.classList.add("abierto"));
    const foco = fondo.querySelector(".btn.principal") || fondo.querySelector(".btn");
    if (foco) foco.focus();
  });
}

function confirmar(texto, { titulo = "", si = "Sí", no = "Cancelar", peligro = false } = {}) {
  return ventanaAviso({ titulo, texto, botones: [
    { texto: no, valor: false, cancelar: true },
    { texto: si, valor: true, principal: !peligro, peligro },
  ] });
}

function avisar(texto, { titulo = "", boton = "Entendido" } = {}) {
  return ventanaAviso({ titulo, texto, botones: [{ texto: boton, valor: true, principal: true, cancelar: true }] });
}

function mostrarParaCopiar(titulo, texto) {
  const p = ventanaAviso({ titulo, html: `<textarea class="aviso-juego-texto" readonly>${esc(texto)}</textarea>
    <small class="aviso-juego-ayuda">Mantené apretado (o Ctrl+C) para copiar.</small>`,
    botones: [{ texto: "Listo", valor: true, principal: true, cancelar: true }] });
  setTimeout(() => { const t = document.querySelector(".aviso-juego-texto"); if (t) { t.focus(); t.select(); } }, 50);
  return p;
}

function notificar(texto, ms = 2600) {
  let zona = document.querySelector(".notis-juego");
  if (!zona) { zona = document.createElement("div"); zona.className = "notis-juego"; document.body.appendChild(zona); }
  const n = document.createElement("div");
  n.className = "noti-juego";
  n.textContent = texto;
  zona.appendChild(n);
  requestAnimationFrame(() => n.classList.add("visible"));
  setTimeout(() => { n.classList.remove("visible"); setTimeout(() => n.remove(), 300); }, ms);
}
