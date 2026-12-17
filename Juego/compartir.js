// ===================== COMPARTIR EL EQUIPO COMO IMAGEN =====================
// Dibuja el equipo en un canvas (1080x1350, formato vertical para redes) y lo comparte
// con el menú del celular (WhatsApp, Instagram...) o lo descarga si no se puede compartir.

const ANCHO_IMG = 1080, ALTO_IMG = 1350;

const COLOR_PROMO = {
  clasico: { fondo: ["#3a3a3a", "#141414", "#000000"], texto: "#ffd200", borde: "#ffd200" },
  campeon: { fondo: ["#fff3a8", "#f2b705", "#6b4a00"], texto: "#3d2600", borde: "#fff6c4" },
  momento: { fondo: ["#f6ead0", "#d9bf91", "#a8875c"], texto: "#2a1a0a", borde: "#6b4a2a" },
  cantera: { fondo: ["#7ee08a", "#2fa65a", "#0f6b38"], texto: "#ffffff", borde: "#d9ff8a" },
  regreso: { fondo: ["#6fb7ff", "#ff9ec2", "#6a3c6e"], texto: "#1a1440", borde: "#ffe0b5" },
  tots: { fondo: ["#2350b8", "#0a1f4f", "#030a1f"], texto: "#ffd200", borde: "#ffd200" },
  aniversario: { fondo: ["#3d1580", "#24094f", "#120326"], texto: "#ffffff", borde: "#ffd200" },
  cambio: { fondo: ["#1f4f4a", "#143633", "#0b2220"], texto: "#ffffff", borde: "#c9b48a" },
  afuera: { fondo: ["#2a4a8a", "#101c45", "#070b1f"], texto: "#ffffff", borde: "#d7dde8" },
  copera: { fondo: ["#1a1450", "#0b0f2e", "#050510"], texto: "#ffffff", borde: "#7fe7ff" },
  debut: { fondo: ["#ffd6f5", "#c9f2ff", "#e3d4ff"], texto: "#2b1a5c", borde: "#ffffff" },
  navidad: { fondo: ["#f4fbff", "#cfeaff", "#8cc4ee"], texto: "#0d3b24", borde: "#ffd200" },
  extranjero: { fondo: ["#1d2a55", "#0b1430", "#050814"], texto: "#ffffff", borde: "#ffd200" },
  mundial: { fondo: ["#f7d774", "#b8860b", "#2a1a00"], texto: "#1a0f00", borde: "#fff3c4" },
  ascenso: { fondo: ["#ffd200", "#1d5fd1", "#041a4a"], texto: "#ffffff", borde: "#ffd200" },
  manos: { fondo: ["#2be0a8", "#0b6b55", "#021f19"], texto: "#ffffff", borde: "#b8ffe6" },
  corazon: { fondo: ["#ffe45c", "#ffd200", "#0a3a8c"], texto: "#04173f", borde: "#0a3a8c" },
  dupla: { fondo: ["#ffb347", "#ff6a00", "#6a0b3d"], texto: "#ffffff", borde: "#ffe08a" },
  abandono: { fondo: ["#2b66c9", "#0a3a8c", "#04173f"], texto: "#ffffff", borde: "#ffffff" },
  evo: { fondo: ["#ff9ad5", "#d1307a", "#5a0b33"], texto: "#ffffff", borde: "#ffd200" },
};

function colorCarta(c) {
  if (c.icono && c.version === "Prime") return { fondo: ["#fff6c8", "#e0a800", "#8a5d00"], texto: "#04173f", borde: "#0a3a8c" };
  if (c.icono) return { fondo: ["#ffffff", "#f7f4e6", "#efe6bd"], texto: "#04173f", borde: "#ffd200", franja: "#ffd200" };
  if (c.heroe) return { fondo: ["#2d6fe0", "#0a3a8c", "#04173f"], texto: "#ffd200", borde: "#ffd200" };
  if (c.promo && COLOR_PROMO[c.promo]) return COLOR_PROMO[c.promo];
  const nv = nivel(c.val);
  if (nv === "oro") return { fondo: ["#fff6c4", "#ffd200", "#c79100"], texto: "#04173f", borde: "#fff3b0" };
  if (nv === "plata") return { fondo: ["#ffffff", "#d5dbe2", "#9ea8b3"], texto: "#04173f", borde: "#eef2f6" };
  return { fondo: ["#f6dcc3", "#cf9563", "#95603a"], texto: "#3a2110", borde: "#f3d6bb" };
}

function rectRedondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dibujarFichaImg(ctx, cx, cy, w, h, f) {
  const x = cx - w / 2, y = cy - h / 2;
  const col = colorCarta(f.c);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, col.fondo[0]); g.addColorStop(0.45, col.fondo[1]); g.addColorStop(1, col.fondo[2]);
  rectRedondo(ctx, x, y, w, h, 14); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  if (col.franja) { ctx.fillStyle = col.franja; ctx.fillRect(x + 3, y + h * 0.6, w - 6, h * 0.07); }
  rectRedondo(ctx, x, y, w, h, 14); ctx.lineWidth = 4; ctx.strokeStyle = col.borde; ctx.stroke();
  ctx.fillStyle = f.apt === 1 ? "#b85400" : f.apt === 2 ? "#b3160e" : col.texto;
  ctx.textAlign = "center";
  ctx.font = `900 ${Math.round(h * 0.3)}px system-ui, sans-serif`;
  ctx.fillText(String(f.val), cx, y + h * 0.36);
  ctx.fillStyle = col.texto;
  ctx.font = `800 ${Math.round(h * 0.13)}px system-ui, sans-serif`;
  let nom = apellido(f.c.n);
  while (ctx.measureText(nom).width > w - 12 && nom.length > 3) nom = nom.slice(0, -1);
  ctx.fillText(nom, cx, y + h * 0.58);
  // rótulo de puesto y año
  ctx.font = `800 ${Math.round(h * 0.11)}px system-ui, sans-serif`;
  const rot = `${f.rol} '${String(f.c.anio).slice(2)}`;
  const tw = ctx.measureText(rot).width + 14;
  rectRedondo(ctx, cx - tw / 2, y + h * 0.7, tw, h * 0.17, 6); ctx.fillStyle = "#0a3a8c"; ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.fillText(rot, cx, y + h * 0.83);
  if (f.c.icono || f.c.heroe || f.c.promo) {
    ctx.font = `900 ${Math.round(h * 0.09)}px system-ui, sans-serif`;
    ctx.fillStyle = f.c.heroe ? "#ffd200" : "#b07f00";
    ctx.fillText(f.c.promo ? PROMOS[f.c.promo].etiqueta.toUpperCase() : f.c.heroe ? "HÉROE" : f.c.version === "Prime" ? "PRIME" : "ÍCONO", cx, y + h * 0.97);
  }
  if (f.apt) {
    ctx.beginPath(); ctx.arc(x + w - 4, y + 4, 15, 0, Math.PI * 2);
    ctx.fillStyle = f.apt === 1 ? "#ff8a1f" : "#e5342b"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "900 20px system-ui, sans-serif"; ctx.fillText("!", x + w - 4, y + 11);
  }
}

function cargarImagen(src) {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

// datos: { titulo, sub, media, formacion, titulares: [{c, rol, x, y, val, apt}], suplentes: [{c, rol, val}] }
async function generarImagenEquipo(datos) {
  const cv = document.createElement("canvas");
  cv.width = ANCHO_IMG; cv.height = ALTO_IMG;
  const ctx = cv.getContext("2d");
  // fondo
  const g = ctx.createLinearGradient(0, 0, 0, ALTO_IMG);
  g.addColorStop(0, "#0a3a8c"); g.addColorStop(1, "#04173f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, ANCHO_IMG, ALTO_IMG);
  ctx.fillStyle = "#ffd200"; ctx.fillRect(0, 150, ANCHO_IMG, 6);
  // cabecera
  const logo = await cargarImagen(LOGO);
  if (logo) ctx.drawImage(logo, 40, 25, 100, 100);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd200"; ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText(datos.titulo, 160, 80);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 30px system-ui, sans-serif";
  ctx.fillText(datos.sub, 160, 122);
  // media
  if (datos.media) {
    rectRedondo(ctx, ANCHO_IMG - 190, 35, 150, 90, 16); ctx.fillStyle = "#ffd200"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#04173f"; ctx.font = "900 54px system-ui, sans-serif";
    ctx.fillText(String(datos.media), ANCHO_IMG - 115, 113);
    ctx.font = "800 16px system-ui, sans-serif"; ctx.fillText("MEDIA", ANCHO_IMG - 115, 57);
  }
  // cancha
  const cx0 = 60, cy0 = 185, cw = ANCHO_IMG - 120, ch = 870;
  const pasto = ctx.createLinearGradient(0, cy0, 0, cy0 + ch);
  pasto.addColorStop(0, "#2f8f3a"); pasto.addColorStop(1, "#1f6e2a");
  rectRedondo(ctx, cx0, cy0, cw, ch, 18); ctx.fillStyle = pasto; ctx.fill();
  for (let i = 0; i < 8; i += 2) { ctx.fillStyle = "rgba(255,255,255,.04)"; ctx.fillRect(cx0, cy0 + (ch / 8) * i, cw, ch / 8); }
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 4;
  rectRedondo(ctx, cx0 + 14, cy0 + 14, cw - 28, ch - 28, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx0 + 14, cy0 + ch / 2); ctx.lineTo(cx0 + cw - 14, cy0 + ch / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx0 + cw / 2, cy0 + ch / 2, 90, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(cx0 + cw / 2 - 190, cy0 + 14, 380, 130);
  ctx.strokeRect(cx0 + cw / 2 - 190, cy0 + ch - 144, 380, 130);
  // titulares
  // las coordenadas de la formación (x 10-90 %, y 9-92 %) se reparten en la cancha sin que se pisen
  const fw = 118, fh = 150;
  datos.titulares.forEach((f) => {
    const px = cx0 + fw / 2 + 12 + (cw - fw - 24) * ((f.x - 10) / 80);
    const py = cy0 + fh / 2 + 10 + (ch - fh - 20) * ((f.y - 9) / 83);
    dibujarFichaImg(ctx, px, py, fw, fh, f);
  });
  // suplentes
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd200"; ctx.font = "900 26px system-ui, sans-serif";
  ctx.fillText("SUPLENTES", 60, 1092);
  const sw = 128, sh = 158, gap = (ANCHO_IMG - 120 - sw * 7) / 6;
  datos.suplentes.slice(0, 7).forEach((f, i) => dibujarFichaImg(ctx, 60 + sw / 2 + i * (sw + gap), 1110 + sh / 2, sw, sh, f));
  // pie
  ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "700 24px system-ui, sans-serif";
  ctx.fillText("draft-canalla.netlify.app", ANCHO_IMG / 2, ALTO_IMG - 12);
  return new Promise((ok) => cv.toBlob(ok, "image/png"));
}

async function compartirImagen(datos, nombreArchivo) {
  const blob = await generarImagenEquipo(datos);
  if (!blob) return;
  const archivo = new File([blob], nombreArchivo, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo], title: datos.titulo, text: `${datos.titulo} · ${datos.sub}` });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return; // el usuario cerró el menú de compartir
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nombreArchivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---------- datos de cada modo ----------
function datosImagenDraft() {
  const tit = estado.puestos.filter((p) => p.grupo === "titular" && p.jugador)
    .map((p) => ({ c: p.jugador, rol: p.rol, x: p.x, y: p.y, val: valPuesto(p), apt: aptitud(p.jugador, p.rol) }));
  const sup = estado.puestos.filter((p) => p.grupo === "suplente" && p.jugador)
    .map((p) => ({ c: p.jugador, rol: rotuloElegido(p), val: p.jugador.val, apt: 0 }));
  return { titulo: "Mi Draft Canalla", sub: `Formación ${estado.formacion}`, media: valoracionEquipo(), titulares: tit, suplentes: sup };
}

function datosImagenEquipo() {
  const P = puestosEquipo();
  const tit = P.filter((p) => p.grupo === "titular" && p.id)
    .map((p) => { const c = cartaDe(p.id); return { c, rol: p.rol, x: p.x, y: p.y, val: valEquipo(c, p), apt: aptEquipo(c, p) }; });
  const sup = P.filter((p) => p.grupo === "suplente" && p.id)
    .map((p) => { const c = cartaDe(p.id); return { c, rol: c.q[0], val: c.val, apt: 0 }; });
  return { titulo: "Mi equipo canalla", sub: `Squad Builder · ${equipo.formacion}`, media: mediaEquipo(), titulares: tit, suplentes: sup };
}

document.addEventListener("DOMContentLoaded", () => {
  $("#btn-imagen-draft").onclick = () => compartirImagen(datosImagenDraft(), "draft-canalla.png");
  $("#btn-imagen-equipo").onclick = () => compartirImagen(datosImagenEquipo(), "mi-equipo-canalla.png");
});
