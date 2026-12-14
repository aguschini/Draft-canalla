// ===================== ÍCONOS Y HÉROES DE ROSARIO CENTRAL =====================
// Leyendas de toda la historia del club, cada una con 3 versiones:
//   Baby (85-90) · Medio (88-92) · Prime (90 o más)
// n: nombre en la carta · base: nombre con el que figura en la base normal (si tiene carta común)
// q: posiciones naturales (la 1ª es la principal) · p: línea
// a: años de cada versión [baby, medio, prime] · v: media de cada versión
// Años: etapas del jugador en Central según Wikipedia y Transfermarkt.

const VERSIONES = ["Baby", "Medio", "Prime"];

const ICONOS = [
  // --- arqueros ---
  { n: "Carlos Biasutto", p: "ARQ", q: ["POR"], a: [1971, 1972, 1973], v: [85, 88, 90] },
  { n: "Daniel Carnevali", p: "ARQ", q: ["POR"], a: [1969, 1978, 1980], v: [85, 88, 91] },
  { n: "Roberto Bonano", p: "ARQ", q: ["POR"], a: [1992, 1994, 1995], v: [85, 88, 91] },
  { n: "Roberto Abbondanzieri", p: "ARQ", q: ["POR"], a: [1994, 1995, 1996], v: [86, 89, 91] },
  { n: "Gato Andrada", p: "ARQ", q: ["POR"], a: [1962, 1965, 1968], v: [86, 89, 92] }, // el arquero con más partidos (284)
  // --- defensores ---
  { n: "Edgardo Bauza", p: "DEF", q: ["DFC"], a: [1977, 1980, 1987], v: [87, 90, 93] },
  { n: "Daniel Killer", p: "DEF", q: ["DFC", "LD"], a: [1968, 1971, 1973], v: [85, 88, 91] },
  { n: "Mario Killer", p: "DEF", q: ["LI", "DFC"], a: [1971, 1972, 1973], v: [85, 88, 90] },
  { n: "Aurelio Pascuttini", p: "DEF", q: ["DFC"], a: [1966, 1971, 1973], v: [85, 88, 90] },
  { n: "Hernán Díaz", p: "DEF", q: ["LD", "MD"], a: [1985, 1986, 1987], v: [85, 88, 91] },
  { n: "Petaco Carbonari", base: "Horacio Carbonari", p: "DEF", q: ["DFC"], a: [1993, 1994, 1995], v: [86, 89, 91] },
  // --- mediocampistas ---
  { n: "Omar Palma", p: "MED", q: ["MCO", "MC"], a: [1980, 1983, 1987], v: [88, 91, 95] },
  { n: "Carlos Aimar", p: "MED", q: ["MC", "MCD"], a: [1971, 1972, 1973], v: [86, 89, 92] },
  { n: "Eduardo Solari", p: "MED", q: ["MCD", "MC"], a: [1967, 1971, 1973], v: [85, 88, 91] },
  { n: "César Luis Menotti", p: "MED", q: ["MCO", "DC"], a: [1960, 1961, 1963], v: [85, 88, 91] },
  { n: "Vitamina Sánchez", base: "Pablo Sánchez", p: "MED", q: ["MCO", "ED", "MC"], a: [1993, 1994, 1995], v: [86, 89, 92] },
  { n: "Chacho Coudet", base: "Eduardo Coudet", p: "MED", q: ["MD", "MC"], a: [1995, 1997, 1998], v: [85, 88, 90] },
  { n: "Kily González", base: "Cristian González", p: "MED", q: ["MI", "EI"], a: [1994, 2006, 2008], v: [86, 89, 92] },
  // --- delanteros ---
  { n: "Mario Kempes", p: "DEL", q: ["DC", "MCO"], a: [1974, 1975, 1976], v: [89, 92, 96] },
  { n: "Marco Ruben", base: "Marco Ruben", p: "DEL", q: ["DC"], a: [2006, 2021, 2015], v: [89, 92, 95] },
  { n: "Aldo Poy", p: "DEL", q: ["ED", "DC"], a: [1966, 1969, 1971], v: [88, 91, 94] },
  { n: "Waldino Aguirre", p: "DEL", q: ["DC"], a: [1941, 1943, 1945], v: [87, 90, 93] },
  { n: "Harry Hayes", p: "DEL", q: ["DC"], a: [1908, 1911, 1913], v: [88, 91, 94] },
  { n: "Luis Indaco", p: "DEL", q: ["DC"], a: [1923, 1926, 1928], v: [85, 88, 91] },
  { n: "Juan Antonio Pizzi", base: "Juan Pizzi", p: "DEL", q: ["DC"], a: [1988, 1989, 1990], v: [86, 89, 91] },
  { n: "Ramón Bóveda", p: "DEL", q: ["ED", "EI"], a: [1969, 1971, 1973], v: [85, 88, 90] },
  // agregados: récords de presencias
  { n: "Jorge González", p: "DEF", q: ["LD"], a: [1971, 1973, 1976], v: [85, 88, 91] }, // José Jorge González: el que más partidos jugó (521). Antes era héroe
  { n: "Alfredo Fogel", p: "MED", q: ["MCD", "MC"], a: [1948, 1952, 1956], v: [84, 87, 90] }, // 423 partidos (2.º)
];

// ===================== HÉROES =====================
// Jugadores con un gran paso por Central que no llegan a ser leyendas. Una sola carta cada uno (84-89).
// a: año de la carta · v: media
const HEROES = [
  // era amateur y primeros años
  { n: "Ennis Hayes", p: "DEL", q: ["DC"], a: 1915, v: 88 },
  { n: "Rubén Bravo", p: "DEL", q: ["DC"], a: 1942, v: 86 },
  { n: "Miguel Juárez", p: "DEL", q: ["DC"], a: 1960, v: 87 },
  // campeones 71 y 73
  { n: "Norberto Menutti", p: "ARQ", q: ["POR"], a: 1971, v: 85 },
  { n: "Alberto Fanesi", p: "DEF", q: ["DFC"], a: 1971, v: 84 },
  { n: "Ángel Landucci", p: "MED", q: ["MC"], a: 1971, v: 85 },
  { n: "Carlos Colman", p: "MED", q: ["MC"], a: 1971, v: 84 },
  { n: "Roberto Gramajo", p: "DEL", q: ["EI"], a: 1971, v: 85 },
  { n: "Roberto Cabral", p: "DEL", q: ["DC"], a: 1973, v: 85 },
  // campeones 80 y 86-87
  { n: "Víctor Marchetti", p: "DEL", q: ["DC"], a: 1980, v: 86 },
  { n: "Félix Orte", p: "DEL", q: ["ED"], a: 1980, v: 85 },
  { n: "Daniel Teglia", p: "DEL", q: ["EI"], a: 1980, v: 85 },
  { n: "Alejandro Lanari", p: "ARQ", q: ["POR"], a: 1987, v: 85 },
  { n: "Hugo Galloni", p: "DEL", q: ["DC"], a: 1987, v: 86 },
  { n: "Osvaldo Escudero", p: "DEL", q: ["ED"], a: 1987, v: 86 },
  // Conmebol 95 y los 90
  { n: "Rubén Da Silva", p: "DEL", q: ["DC"], a: 1997, v: 89 },
  { n: "Martín Cardetti", p: "DEL", q: ["DC"], a: 1995, v: 85 },
  { n: "Federico Lussenhoff", p: "DEF", q: ["DFC"], a: 1995, v: 84 },
  { n: "Patricio Graff", p: "DEF", q: ["LI", "DFC"], a: 1995, v: 84 },
  { n: "Raúl Gordillo", base: "Raúl Gordillo", p: "MED", q: ["MC"], a: 1995, v: 84 },
  // siglo XXI
  { n: "Equi González", base: "Ezequiel González", p: "MED", q: ["MCO", "MI", "MD"], a: 2000, v: 87 },
  { n: "Luciano Figueroa", base: "Luciano Figueroa", p: "DEL", q: ["DC", "MCO"], a: 2002, v: 87 },
  { n: "Chelito Delgado", base: "César Delgado", p: "DEL", q: ["ED", "MCO", "EI"], a: 2002, v: 87 },
  { n: "Hernán Castellano", base: "Hernán Castellano", p: "ARQ", q: ["POR"], a: 2005, v: 86 },
  { n: "Jorge Broun", base: "Jorge Broun", p: "ARQ", q: ["POR"], a: 2023, v: 87 },
  { n: "Ignacio Malcorra", base: "Ignacio Malcorra", p: "MED", q: ["MCO", "MI", "EI", "MC"], a: 2023, v: 89 },
  // agregados
  { n: "Paulo Ferrari", base: "Paulo Ferrari", p: "DEF", q: ["LD", "MD"], a: 2013, v: 84 },
  { n: "Mauricio Caranta", base: "Mauricio Caranta", p: "ARQ", q: ["POR"], a: 2013, v: 84 },
  { n: "Alejandro Donatti", base: "Alejandro Donatti", p: "DEF", q: ["DFC", "LI"], a: 2013, v: 84 },
  { n: "Germán Herrera", base: "Germán Herrera", p: "DEL", q: ["DC", "EI", "ED"], a: 2016, v: 85 },
];

function cartaHeroe(h) {
  return { n: h.n, p: h.p, q: h.q, a: [h.a], v: [h.v], anio: h.a, val: h.v, heroe: true, base: h.base || h.n, id: `${h.n}|Héroe` };
}

// Una carta de ícono (misma forma que las cartas comunes, con marca de ícono)
function cartaIcono(ic, k) {
  return {
    n: ic.n, p: ic.p, q: ic.q, a: [ic.a[k]], v: [ic.v[k]], anio: ic.a[k], val: ic.v[k],
    icono: true, version: VERSIONES[k], base: ic.base || ic.n, id: `${ic.n}|${VERSIONES[k]}`,
  };
}

// Probabilidad de cada versión cuando sale un ícono (draft / sobres)
const PESO_VERSION = { draft: [0.6, 0.3, 0.1], sobre: [0.7, 0.25, 0.05] };

function sortearVersion(pesos) {
  let r = Math.random();
  for (let k = 0; k < 3; k++) if ((r -= pesos[k]) < 0) return k;
  return 0;
}

// Persona detrás de una carta: impide tener al mismo jugador dos veces
// (dos versiones del mismo ícono, o el ícono y su carta común)
const BASES_ICONO = new Set([...ICONOS, ...HEROES].map((x) => x.base || x.n));
const persona = (j) => (j.promo ? j.persona : j.icono || j.heroe ? "P|" + j.base : BASES_ICONO.has(j.n) ? "P|" + j.n : j.n + "|" + j.a.join(","));

// Clase de nivel de una carta (los íconos tienen su propio diseño)
const nivelCarta = (j) => (j.promo ? "promo-" + j.promo : j.icono ? "icono" : j.heroe ? "heroe" : nivel(j.val));
// Cartas "especiales" (no son comunes): íconos, héroes y promos
const esEspecial = (j) => !!(j.icono || j.heroe || j.promo);
