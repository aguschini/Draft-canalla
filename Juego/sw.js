// Hace que el juego funcione sin internet.
// Con conexión siempre baja la versión nueva (así los cambios llegan solos); sin conexión usa la guardada.
const CACHE = "draft-canalla";
const ARCHIVOS = ["./", "./index.html", "./estilos.css", "./juego.js", "./sobres.js", "./equipo.js", "./playoffs.js", "./sbc.js", "./clasico.js", "./compartir.js", "./quimica.js", "./stats.js", "./motor.js", "./objetivos.js", "./diario.js", "./torneos.js", "./promos.js", "./evoluciones.js", "./avisos.js", "./fatal.js", "./picks.js", "./historia.js", "./logros.js", "./diseno.js", "./perfil.js", "./hol.js", "./online.js", "./batalla.js", "./datos.js", "./iconos.js", "./logo.js",
  "./manifest.webmanifest", "./iconos/icono-192.png", "./iconos/icono-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("./index.html")))
  );
});
