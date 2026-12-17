// ===================== PROMOS DE CARTAS =====================
// Cartas especiales de jugadores que ya existen en el juego: comparten "persona" con su carta común
// (o con su ícono/héroe), así que nunca podés tener a la misma persona dos veces en un equipo.
//
// Cada carta: [promo, nombre en la carta, base, año, bonus o media, por qué está]
//   base: nombre del jugador en la base común (datos.js) o del ícono/héroe (iconos.js)
//   si base es una carta común, la media es la de esa temporada + bonus (tope 99)
//   si base es un ícono o héroe, el número es la media final

const PROMOS = {
  clasico: { simbolo: "⚔", nombre: "Héroes del clásico", rotulo: "⚔ HÉROE DEL CLÁSICO", etiqueta: "Clásico", peso: 8, venta: 1200 },
  campeon: { simbolo: "🏆", nombre: "Campeones", rotulo: "🏆 CAMPEÓN", etiqueta: "Campeón", peso: 15, venta: 900 },
  momento: { simbolo: "✦", nombre: "Momentos", rotulo: "✦ MOMENTO", etiqueta: "Momento", peso: 3, venta: 2500 },
  cantera: { simbolo: "🌱", nombre: "Cantera", rotulo: "🌱 CANTERA", etiqueta: "Cantera", peso: 14, venta: 600 },
  regreso: { simbolo: "↩", nombre: "Regreso a casa", rotulo: "↩ REGRESO A CASA", etiqueta: "Regreso", peso: 14, venta: 900 },
  tots: { simbolo: "★", nombre: "Equipo de la temporada", rotulo: "TOTS", etiqueta: "TOTS", peso: 46, venta: 500 },
  aniversario: { simbolo: "🎂", nombre: "Aniversario", rotulo: "🎂 ANIVERSARIO", etiqueta: "Aniversario", peso: 0, venta: 3000 },
  corazon: { simbolo: "💙", nombre: "Corazón Canalla", rotulo: "💛 CORAZÓN CANALLA", etiqueta: "Corazón", peso: 8, venta: 1500 },
  dupla: { simbolo: "🔗", nombre: "Duplas", rotulo: "🔗 DUPLA", etiqueta: "Dupla", peso: 8, venta: 1500 },
  abandono: { simbolo: "🏳", nombre: "Día del Abandono", rotulo: "🏳 DÍA DEL ABANDONO", etiqueta: "Abandono", peso: 2, venta: 2500 },
  cambio: { simbolo: "🔄", nombre: "Cambio de puesto", rotulo: "🔄 CAMBIO DE PUESTO", etiqueta: "Cambio", peso: 6, venta: 1500 },
  afuera: { simbolo: "✈", nombre: "Brillaron afuera", rotulo: "✈ BRILLÓ AFUERA", etiqueta: "Afuera", peso: 2, venta: 4000 },
  copera: { simbolo: "🌎", nombre: "Noches coperas", rotulo: "🌎 NOCHE COPERA", etiqueta: "Copera", peso: 5, venta: 2000 },
  debut: { simbolo: "🌟", nombre: "Debut soñado", rotulo: "🌟 DEBUT SOÑADO", etiqueta: "Debut", peso: 6, venta: 1200 },
  navidad: { simbolo: "🎄", nombre: "Navidad canalla", rotulo: "🎄 NAVIDAD CANALLA", etiqueta: "Navidad", peso: 1, venta: 2500 },
  extranjero: { simbolo: "🌍", nombre: "Extranjeros", rotulo: "🌍 EXTRANJERO", etiqueta: "Extranjero", peso: 5, venta: 1800 },
  mundial: { simbolo: "🏆", nombre: "Mundialistas", rotulo: "🌐 MUNDIALISTA", etiqueta: "Mundial", peso: 3, venta: 2500 },
  ascenso: { simbolo: "⤴", nombre: "Ascenso 2013", rotulo: "⤴ ASCENSO 2013", etiqueta: "Ascenso 2013", peso: 8, venta: 1000 },
  manos: { simbolo: "🧤", nombre: "Manos mágicas", rotulo: "🧤 MANOS MÁGICAS", etiqueta: "Manos mágicas", peso: 5, venta: 1500 },
  evo: { simbolo: "⬆", nombre: "Evoluciones", rotulo: "⬆ EVOLUCIÓN", etiqueta: "Evolución", peso: 0, venta: 1500 },
};

const DEF_PROMOS = [
  // --- Héroes del clásico: goles en clásicos ganados (temporada +4) ---
  ["clasico", "Alejandro Donatti", "Alejandro Donatti", 2013, 4, "Gol en el 2-1 del Inicial 2013, el clásico de la vuelta a Primera"],
  ["clasico", "Hernán Encina", "Hernán Encina", 2013, 4, "El otro gol del 2-1 de 2013 en Arroyito"],
  ["clasico", "Franco Niell", "Franco Niell", 2014, 4, "Gol en el 2-0 de 2014"],
  ["clasico", "Nery Domínguez", "Nery Domínguez", 2014, 4, "El otro gol del 2-0 de 2014"],
  ["clasico", "Marco Ruben", "Marco Ruben", 2015, 4, "5 goles en clásicos: 2006, 2015, 2016, 2017 y 2021"],
  ["clasico", "Alejo Véliz", "Alejo Véliz", 2022, 4, "Gol de cabeza en un clásico"],
  ["clasico", "Ignacio Malcorra", "Ignacio Malcorra", 2023, 4, "Tiro libre sobre la hora en 2023 y el 1-0 en el Coloso en 2024"],
  ["clasico", "Facundo Mallo", "Facundo Mallo", 2024, 4, "Gol en el final de un 1-0 en el Gigante"],
  ["clasico", "Gaspar Duarte", "Gaspar Duarte", 2025, 4, "Gol en el 2-1 en el Coloso"],
  ["clasico", "Jaminton Campaz", "Jaminton Campaz", 2025, 4, "El otro gol del 2-1 en el Coloso"],
  ["clasico", "Ángel Di María", "Ángel Di María", 2026, 4, "Tiro libre en el 1-0 de 2025 y volea en el 2-0 de 2026"],
  ["clasico", "Enzo Copetti", "Enzo Copetti", 2026, 4, "Gol en el 2-0 del Apertura 2026 (sexto clásico seguido)"],
  ["clasico", "Damián Martínez", "Damián Martínez", 2021, 4, "Gol en el clásico de 2021"],
  ["clasico", "Gastón Ávila", "Gastón Ávila", 2026, 4, "Gol en el clásico de 2026"],
  ["clasico", "Germán Herrera", "Germán Herrera", 2018, 5, "Abrió el 2-1 a Newell's en los cuartos de la Copa Argentina (1/11/2018)"],
  ["clasico", "Fernando Zampedri", "Fernando Zampedri", 2018, 4, "Gol del 2-1 a Newell's en los cuartos de la Copa Argentina (1/11/2018)"],
  ["clasico", "Nicolás Ferreyra", "Nicolás Ferreyra", 2021, 6, "Gol de taco en el 3-0 a Newell's del 2/5/2021"],
  ["clasico", "Luca Martínez Dupuy", "Luca Martínez Dupuy", 2021, 5, "Entró y cerró el 3-0 a Newell's del 2/5/2021"],
  ["clasico", "Mario Kempes", "Mario Kempes", 1975, 96, "El Matador: goleador implacable en los clásicos de los 70"],
  ["clasico", "Aldo Poy", "Aldo Poy", 1971, 96, "La Palomita de 1971: el gol más famoso de la historia del clásico"],
  ["clasico", "Edgardo Bauza", "Edgardo Bauza", 1987, 92, "Capitán y referente en los clásicos de los 80"],
  ["clasico", "Petaco Carbonari", "Petaco Carbonari", 1997, 92, "Gol en el 4-0 del Día del Abandono y referente en los clásicos de los 90"],
  ["clasico", "Kily González", "Kily González", 2006, 92, "Pura garra canalla en los clásicos"],
  ["clasico", "Chacho Coudet", "Chacho Coudet", 1997, 90, "Gol en el 4-0 del Día del Abandono (1997) y referente en los clásicos de los 90"],

  // --- Campeones (temporada +3) ---
  ...[["Jeremías Ledesma", "figura de la final, atajó un penal"], ["Fernando Zampedri", "gol de la final"],
    ["Néstor Ortigoza", "convirtió en los penales"], ["Marco Ruben", "convirtió en los penales"], ["Alfonso Parot", "convirtió en los penales"],
    ["Matías Caruzzo", "convirtió en los penales"], ["Leonardo Gil", "titular de la campaña"], ["Washington Camacho", "titular de la campaña"],
    ["Gonzalo Bettini", "titular de la campaña"], ["Germán Herrera", "plantel campeón"]]
    .map(([n, m]) => ["campeon", n, n, 2018, 3, `Copa Argentina 2018 · ${m}`]),
  ...[["Jorge Broun", "titular en la final"], ["Agustín Sández", "titular en la final"], ["Carlos Quintana", "titular en la final"],
    ["Facundo Mallo", "titular en la final"], ["Damián Martínez", "titular en la final"], ["Tomás O'Connor", "titular en la final"],
    ["Kevin Ortiz", "titular en la final"], ["Jaminton Campaz", "titular en la final"], ["Ignacio Malcorra", "titular en la final"],
    ["Coyote Rodríguez", "plantel campeón"], ["Lautaro Giaccone", "plantel campeón"]]
    .map(([n, m]) => ["campeon", n, n, 2023, 3, `Copa de la Liga 2023 · ${m}`]),
  ["campeon", "Maximiliano Lovera", "Maximiliano Lovera", 2023, 5, "Copa de la Liga 2023 · golazo del 1-0 en la final"],
  ...[["Ángel Di María", "figura del año"], ["Jorge Broun", "arquero del campeón"], ["Ignacio Malcorra", "titular"], ["Jaminton Campaz", "titular"],
    ["Franco Ibarra", "titular"], ["Federico Navarro", "titular"], ["Agustín Sández", "el que más jugó"], ["Carlos Quintana", "titular"],
    ["Emanuel Coronel", "titular"], ["Facundo Mallo", "plantel"], ["Enzo Copetti", "plantel"], ["Gaspar Duarte", "plantel"],
    ["Axel Werner", "plantel"]]
    .map(([n, m]) => ["campeon", n, n, 2025, 3, `Campeón de Liga 2025 · ${m}`]),
  ...[["Ángel Di María", "dos goles en la final", 4], ["Julián Fernández", "gol del 3-1 en la final", 4], ["Marco Ruben", "levantó la copa", 3],
    ["Jeremías Ledesma", "arquero del campeón", 3], ["Emanuel Coronel", "plantel", 3], ["Agustín Sández", "plantel", 3],
    ["Gastón Ávila", "plantel", 3], ["Ignacio Ovando", "plantel", 3], ["Franco Ibarra", "plantel", 3], ["Federico Navarro", "plantel", 3],
    ["Enzo Copetti", "plantel", 3], ["Giovanni Cantizano", "plantel", 3], ["Axel Werner", "plantel", 3]]
    .map(([n, m, b]) => ["campeon", n, n, 2026, b, `Supercopa Internacional 2026 · ${m}`]),

  // --- Momentos (media final para íconos y héroes; bonus para cartas comunes) ---
  ["momento", "Aldo Poy", "Aldo Poy", 1971, 97, "La palomita: 1-0 a Newell's en la semifinal del Nacional 1971 (19/12)"],
  ["momento", "Mario Kempes", "Mario Kempes", 1975, 98, "Gol en el clásico de la Libertadores 1975"],
  ["momento", "Waldino Aguirre", "Waldino Aguirre", 1950, 95, "Dos goles en el 4-3 a Newell's de 1950"],
  ["momento", "Jorge González", "Jorge González", 1971, 88, "Tiró el centro de la palomita de Poy"],
  ["momento", "Rubén Da Silva", "Rubén Da Silva", 1995, 92, "Abrió la remontada 4-0 al Atlético Mineiro en la final de la Conmebol 1995 y metió su penal"],
  ["momento", "Petaco Carbonari", "Petaco Carbonari", 1995, 94, "Dos goles (tiro libre y cabezazo al final) en el 4-0 al Atlético Mineiro de la final de la Conmebol 1995 y su penal en la definición"],
  ["momento", "Jeremías Ledesma", "Jeremías Ledesma", 2018, 6, "Final Copa Argentina 2018: figura y penal atajado"],
  ["momento", "Fernando Zampedri", "Fernando Zampedri", 2018, 6, "Gol en la final de la Copa Argentina 2018"],
  ["momento", "Marco Ruben", "Marco Ruben", 2021, 9, "Doblete a River y máximo goleador de la historia del club (superó a Waldino Aguirre)"],
  ["momento", "Jorge Broun", "Jorge Broun", 2023, 7, "Atajó 3 penales a River en la semifinal de la Copa de la Liga 2023"],
  ["momento", "Javier Toledo", "Javier Toledo", 2013, 84, "3 goles clave para el ascenso de la temporada 2012/13"],
  ["momento", "Jorge Balbis", "Jorge Balbis", 1987, 84, "Gol al Napoli de Maradona (1987)"],
  ["momento", "Maximiliano Lovera", "Maximiliano Lovera", 2023, 14, "Golazo individual en la final de la Copa de la Liga 2023"],
  ["momento", "Ignacio Malcorra", "Ignacio Malcorra", 2023, 6, "Tiro libre al final del clásico de 2023"],
  ["momento", "Germán Rivarola", "Germán Rivarola", 2005, 7, "El Pirulazo: el 1-0 a Newell's del 29/08/2005 que lo eliminó de la Copa Sudamericana"],
  ["momento", "Axel Werner", "Axel Werner", 2026, 6, "Clave en los playoffs del Clausura 2026"],

  // --- Cantera: primera temporada ---
  ["cantera", "Ángel Di María", "Ángel Di María", 2005, 6, "Debutó en Central en 2005"],
  ["cantera", "Giovani Lo Celso", "Giovani Lo Celso", 2015, 5, "Formado en el club desde los 14; debut en 2015"],
  ["cantera", "Facundo Buonanotte", "Facundo Buonanotte", 2021, 8, "Debutó muy joven y fue vendido a los 17"],
  ["cantera", "Alejo Véliz", "Alejo Véliz", 2021, 8, "La venta más cara de la historia del club"],
  ["cantera", "Franco Cervi", "Franco Cervi", 2014, 5, "De las inferiores, vendido a Europa"],
  ["cantera", "Walter Montoya", "Walter Montoya", 2014, 5, "De las inferiores"],
  ["cantera", "Víctor Salazar", "Víctor Salazar", 2014, 5, "De las inferiores"],
  ["cantera", "Nery Domínguez", "Nery Domínguez", 2012, 3, "De las inferiores"],
  ["cantera", "Gastón Ávila", "Gastón Ávila", 2020, 5, "Zaguero formado en el club"],
  ["cantera", "Tomás O'Connor", "Tomás O'Connor", 2021, 6, "De las inferiores; gol en su debut"],
  ["cantera", "Gino Infantino", "Gino Infantino", 2020, 6, "De las inferiores; Sub-20"],
  ["cantera", "Ulises Ciccioli", "Ulises Ciccioli", 2021, 6, "De las inferiores; Sub-20"],
  ["cantera", "Mateo Tanlongo", "Mateo Tanlongo", 2020, 6, "De las inferiores; Sub-20"],
  ["cantera", "Giovanni Cantizano", "Giovanni Cantizano", 2025, 6, "La nueva joya de las inferiores"],
  ["cantera", "Pablo Becker", "Pablo Becker", 2014, 3, "Volante surgido de las inferiores"],
  ["cantera", "Ignacio Ovando", "Ignacio Ovando", 2025, 7, "Zaguero surgido de las inferiores; titular y campeón de la Supercopa 2026"],
  ["cantera", "Juan Giménez", "Juan Giménez", 2024, 5, "Zaguero surgido de las inferiores"],
  ["cantera", "Equi González", "Ezequiel González", 2000, 1, "Enganche surgido de las inferiores"],
  ["cantera", "Paulo Ferrari", "Paulo Ferrari", 2001, 6, "Lateral de las inferiores; después jugó más de 300 partidos en el club"],
  ["cantera", "Marco Ruben", "Marco Ruben", 2004, 7, "Debutó en 2004; terminó siendo el máximo goleador de la historia"],
  ["cantera", "Kily González", "Kily González", 1994, 84, "Rosarino surgido de las inferiores canallas, de ahí al mundo"],
  ["cantera", "Lautaro Blanco", "Lautaro Blanco", 2020, 1, "Lateral izquierdo de las inferiores, vendido a Europa"],

  // --- Regreso a casa: temporada de la vuelta +3 ---
  ...[["Ángel Di María", 2025], ["Marco Ruben", 2015], ["Emiliano Vecchio", 2020], ["Franco Cervi", 2026], ["Gastón Ávila", 2026],
    ["Jorge Broun", 2020], ["Germán Herrera", 2016], ["Paulo Ferrari", 2011], ["Luciano Figueroa", 2009], ["Ezequiel González", 2008],
    ["César Delgado", 2015], ["Federico Carrizo", 2016], ["Walter Montoya", 2022], ["Cristian Villagra", 2015], ["Hernán Encina", 2012],
    ["Germán Rivarola", 2010], ["Maximiliano Lovera", 2023], ["Jeremías Ledesma", 2026]]
    .map(([n, a]) => ["regreso", n, n, a, 3, `Volvió al club en ${a}`]),
  ["regreso", "Kily González", "Cristian González", 2006, 3, "El Kily volvió a Central en 2006"],

  // --- Corazón Canalla: muy queridos por la hinchada, a un paso de ídolos (media final 82-86) ---
  ...[["Sebastián Abreu", 2013, 7, "El Loco del regreso a Primera"], ["Damián Musto", 2015, 5, "El 5 que dejaba todo"],
    ["Leonardo Gil", 2018, 3, "El motor del campeón de la Copa Argentina"], ["Washington Camacho", 2018, 9, "Gambeta y entrega en el campeón 2018"],
    ["Hernán Encina", 2013, 5, "Referente de la vuelta a Primera"], ["Federico Carrizo", 2016, 6, "Gol en el 3-1 en el Parque y muchos años en el club"],
    ["Antonio Medina", 2012, 7, "Goles en el ascenso"], ["Carlos Quintana", 2025, 8, "Un fijo de la defensa de dos títulos"],
    ["Agustín Sández", 2026, 5, "El que más jugó en el campeón 2025"], ["Facundo Mallo", 2023, 4, "Central del campeón 2023 y gol en el clásico"],
    ["Walter Montoya", 2016, 4, "Volante del equipo del Chacho"], ["Franco Ibarra", 2025, 2, "El equilibrio del campeón 2025"],
    ["Emanuel Coronel", 2026, 3, "Lateral derecho querido por la hinchada"], ["Maximiliano Lovera", 2023, 8, "Gambeta, goles y corazón: el ídolo de la tribuna"], ["Gastón Ávila", 2026, 3, "Central zurdo de la casa, de vuelta y querido por la hinchada"], ["Pablo Álvarez", 2015, 6, "Polifuncional y guerrero, querido por la hinchada"],
    ["Damián Martínez", 2024, 10, "Lateral derecho del campeón 2023, querido por la hinchada"], ["Lautaro Blanco", 2021, 2, "El pibe del club que se ganó a la hinchada"]]
    .map(([n, a, b, m]) => ["corazon", n, n, a, b, m]),

  // --- Brillaron afuera: su mejor momento después de irse de Central (media final) ---
  ["afuera", "Mario Kempes", "Mario Kempes", 1978, 97, "Valencia: dos veces Pichichi de la liga española y campeón del mundo en 1978"],
  ["afuera", "Ángel Di María", "Ángel Di María", 2014, 95, "Real Madrid: figura de la final de la Champions 2014 (la Décima)"],
  ["afuera", "Juan Antonio Pizzi", "Juan Antonio Pizzi", 1996, 92, "Tenerife: Pichichi de la liga española 1995/96"],
  ["afuera", "Kily González", "Kily González", 2001, 91, "Valencia: dos finales de Champions seguidas (2000 y 2001)"],
  ["afuera", "Chelito Delgado", "Chelito Delgado", 2012, 88, "Monterrey: ídolo y tricampeón de la Concachampions"],
  ["afuera", "Giovani Lo Celso", "Giovani Lo Celso", 2019, 88, "Betis: la temporada que lo llevó al Tottenham"],

  // --- Noches coperas: partidos grandes en Libertadores y Sudamericana ---
  ["copera", "Juan Pizzi", "Juan Pizzi", 2001, 8, "Libertadores 2001: gol en el 3-3 de la semifinal ante Cruz Azul"],
  ["copera", "Rafael Maceratesi", "Rafael Maceratesi", 2001, 16, "Libertadores 2001: dos goles en el 3-3 de la semifinal ante Cruz Azul"],
  ["copera", "Walter Montoya", "Walter Montoya", 2016, 6, "Libertadores 2016: golazo en el 1-0 a Atlético Nacional en cuartos"],
  ["copera", "Emiliano Vecchio", "Emiliano Vecchio", 2021, 6, "Sudamericana 2021: figura en el pase a cuartos, por primera vez en la historia"],
  ["copera", "Ángel Di María", "Ángel Di María", 2026, 3, "Libertadores 2026: el goleador más veterano de Central en la Copa"],
  ["copera", "Ronald Raldes", "Ronald Raldes", 2005, 6, "Sudamericana 2005: salvó una pelota en la línea en el clásico del Pirulazo"],
  ["copera", "Marco Ruben", "Marco Ruben", 2016, 3, "Libertadores 2016: el 9 de la campaña hasta los cuartos de final"],
  ["copera", "Franco Cervi", "Franco Cervi", 2016, 5, "Libertadores 2016: el extremo de la campaña antes de irse al Benfica"],
  ["copera", "Ignacio Ovando", "Ignacio Ovando", 2026, 5, "Libertadores 2026: el goleador más joven de Central en la Copa"],

  // --- Debut soñado: pibes que arrancaron a lo grande ---
  ["debut", "Tomás O'Connor", "Tomás O'Connor", 2023, 4, "Debutó con gol: el 4-0 a Platense en la última pelota"],
  ["debut", "Nery Domínguez", "Nery Domínguez", 2012, 4, "Debutó con gol en 2012, con Russo de técnico"],
  ["debut", "Emiliano Vecchio", "Emiliano Vecchio", 2005, 12, "El más joven de la historia de Central en hacer un gol en la liga (17 años)"],
  ["debut", "Gino Infantino", "Gino Infantino", 2021, 5, "El primero de su categoría (2003) en hacer un gol en la Primera de AFA"],
  ["debut", "Luca Martínez Dupuy", "Luca Martínez Dupuy", 2021, 5, "Su primer gol en Primera: abrió el 2-1 a Argentinos en la fecha 1 de la Copa de la Liga 2021"],
  ["debut", "Agustín Maziero", "Agustín Maziero", 2018, 19, "Doblete a Chacarita en 2018, recién subido a Primera"],
  ["debut", "Juan Giménez", "Juan Giménez", 2024, 5, "Entró desde el banco y metió el 1-0 a Atlético Tucumán, su primer gol"],

  // --- Navidad canalla (25/12): el plantel de hoy con regalo ---
  ...[["Ángel Di María", 3], ["Jorge Broun", 6], ["Franco Ibarra", 3], ["Jaminton Campaz", 3], ["Enzo Copetti", 6],
    ["Emanuel Coronel", 5], ["Vicente Pizarro", 5], ["Agustín Sández", 4],
    ["Gastón Ávila", 4], ["Ignacio Ovando", 5], ["Axel Werner", 5], ["Jeremías Ledesma", 6], ["Marco Ruben", 5],
  ].map(([n, b]) => ["navidad", n, n, 2026, b, "Navidad canalla 2026"]),
  ["navidad", "Ignacio Malcorra", "Ignacio Malcorra", 2025, 3, "Navidad canalla 2025"],

  // --- Día del Abandono (23/11/1997): los goleadores del 4-0 a Newell's ---
  ["abandono", "Rubén Da Silva", "Rubén Da Silva", 1997, 90, "Día del Abandono (23/11/1997): abrió el 4-0 a Newell's a los 2'"],
  ["abandono", "Chacho Coudet", "Chacho Coudet", 1997, 88, "Día del Abandono (23/11/1997): el 2-0 a los 35'"],
  ["abandono", "Marcelo Carracedo", "Marcelo Carracedo", 1997, 82, "Día del Abandono (23/11/1997): el 3-0 a los 47'"],
  ["abandono", "Petaco Carbonari", "Petaco Carbonari", 1997, 89, "Día del Abandono (23/11/1997): el 4-0 con un remate de lejos"],

  // --- Aniversario (solo el 24 de diciembre): versión Prime +1 ---
  ["aniversario", "Mario Kempes", "Mario Kempes", 1975, 97, "Aniversario del club"],
  ["aniversario", "Aldo Poy", "Aldo Poy", 1971, 95, "Aniversario del club"],
  ["aniversario", "Omar Palma", "Omar Palma", 1987, 96, "Aniversario del club"],
  ["aniversario", "Kily González", "Kily González", 2008, 93, "Aniversario del club"],
  ["aniversario", "Marco Ruben", "Marco Ruben", 2015, 96, "Aniversario del club"],
  ["aniversario", "Petaco Carbonari", "Petaco Carbonari", 1995, 94, "Aniversario del club"],
  ["aniversario", "Edgardo Bauza", "Edgardo Bauza", 1987, 95, "Aniversario del club"],
  ["aniversario", "Ángel Di María", "Ángel Di María", 2026, 96, "Aniversario del club"],
  ["aniversario", "Jorge Broun", "Jorge Broun", 2025, 91, "Aniversario del club"],
  ["aniversario", "Gato Andrada", "Gato Andrada", 1968, 94, "Aniversario del club"],
];

// ---------- construcción de las cartas ----------
const JUG_POR_NOMBRE = {};
JUGADORES.forEach((j) => { if (!JUG_POR_NOMBRE[j.n]) JUG_POR_NOMBRE[j.n] = j; });
const ESPECIAL_POR_NOMBRE = {};
[...ICONOS, ...HEROES].forEach((x) => (ESPECIAL_POR_NOMBRE[x.n] = x));
// jugadores que solo tienen cartas de promo (no están en la base común)
ESPECIAL_POR_NOMBRE["Marcelo Carracedo"] = { n: "Marcelo Carracedo", p: "MED", q: ["MCD", "MC"] };
ESPECIAL_POR_NOMBRE["Jorge Balbis"] = { n: "Jorge Balbis", p: "DEF", q: ["DFC"] };

function cartaPromo([promo, n, base, anio, num, motivo], extra = {}) {
  const P = PROMOS[promo];
  const etiqueta = extra.etiqueta || (["campeon", "clasico", "tots"].includes(promo) ? `${P.etiqueta} ${anio}` : P.etiqueta);
  const id = `${n}|${etiqueta}`;
  const comun = JUGADORES.find((j) => j.n === base && j.a.includes(anio)) || JUG_POR_NOMBRE[base];
  const esp = ESPECIAL_POR_NOMBRE[base];
  // num > 20: es la media final (íconos, héroes, aniversario) · si no, es un bonus sobre la temporada común
  if (num <= 20 && comun && comun.a.includes(anio)) {
    const k = comun.a.indexOf(anio);
    const val = Math.min(99, comun.v[k] + num);
    const s = comun.s && comun.s[k] ? [comun.s[k].map((x) => Math.min(99, x + num))] : undefined;
    return { n, p: comun.p, q: comun.q, a: [anio], v: [val], s, anio, val, id, promo, etiqueta, motivo,
      base, persona: persona(comun), ...extra };
  }
  const x = esp || comun;
  if (!x) throw new Error("Promo sin base: " + n);
  const per = esp ? "P|" + (esp.base || esp.n) : persona(comun);
  return { n, p: x.p, q: x.q, a: [anio], v: [num], anio, val: num, id, promo, etiqueta, motivo,
    base: esp ? esp.base || esp.n : base, persona: per, ...extra };
}

const CARTAS_PROMO = DEF_PROMOS.map((d) => cartaPromo(d));

// Cambio de puesto: el mismo jugador habilitado en otra posición (la nueva es la principal) — [nombre, año, bonus, posiciones, motivo]
CARTAS_PROMO.push(...[
  ["Paulo Ferrari", 2013, 3, ["ED", "LD"], "De lateral a extremo derecho"],
  ["Ezequiel González", 2000, 2, ["DC", "MCO"], "El enganche como falso 9"],
  ["Ángel Di María", 2025, 2, ["DC", "ED"], "El Fideo de 9"],
  ["Giovani Lo Celso", 2016, 3, ["MCD", "MI", "MD", "MC"], "De enganche a 5 o a volante por afuera"],
  ["Carlos Quintana", 2023, 3, ["MCD", "DFC"], "De central a volante central"],
  ["Jaminton Campaz", 2025, 2, ["DC", "EI"], "De extremo a 9"],
  ["Franco Ibarra", 2026, 2, ["DFC", "MCD"], "De 5 a central"],
  ["Ignacio Malcorra", 2023, 3, ["LI", "MI"], "De enganche a lateral izquierdo"],
  ["Agustín Sández", 2024, 3, ["EI", "LI"], "De lateral a extremo izquierdo"],
].map(([n, a, b, q, m]) => cartaPromo(["cambio", n, n, a, b, m], { q, p: { DC: "DEL", ED: "DEL", EI: "DEL", MCD: "MED", MC: "MED", MCO: "MED", MI: "MED", MD: "MED", DFC: "DEF", LI: "DEF", LD: "DEF" }[q[0]] })));

// Equipo de la temporada: 11 ideal de cada año (4-3-3 con los de más media y al menos 8 partidos), +2
const TOTS = {"2000":[["Laureano Tombolini","POR"],["Darío Marra","LD"],["Leandro Diema","LD"],["Daniel Díaz","DFC"],["Gabriel Loeschbor","DFC"],["Ezequiel González","MCO"],["Liber Vespa","MCD"],["Iván Moreno y Fabianesi","MD"],["Juan Pizzi","DC"],["Miguel Cáceres","DC"],["Rafael Maceratesi","DC"]],"2001":[["Laureano Tombolini","POR"],["Germán Rivarola","LI"],["Paulo Ferrari","LD"],["Daniel Díaz","DFC"],["Leonardo Talamonti","DFC"],["Luciano De Bruno","MCO"],["Diego Erroz","MC"],["Daniel Quinteros","MCD"],["Juan Pizzi","DC"],["Luciano Figueroa","DC"],["Federico Arias","DC"]],"2002":[["Julio Gaona","POR"],["Paulo Ferrari","LD"],["Germán Rivarola","LI"],["Horacio Carbonari","DFC"],["Leonardo Talamonti","DFC"],["Gustavo Barros Schelotto","MC"],["Pablo Sánchez","MCO"],["Mariano Messera","MCO"],["Luciano Figueroa","DC"],["César Delgado","ED"],["Martín Mandra","DC"]],"2003":[["Julio Gaona","POR"],["Paulo Ferrari","LD"],["Emiliano Papa","LI"],["Leonardo Talamonti","DFC"],["Horacio Carbonari","DFC"],["Ezequiel González","MCO"],["Pablo Sánchez","MCO"],["Mariano Messera","MCO"],["Germán Herrera","DC"],["Javier Cámpora","DC"],["Gonzalo Belloso","DC"]],"2004":[["Juan Ojeda","POR"],["Germán Rivarola","LI"],["Paulo Ferrari","LD"],["Ronald Raldes","DFC"],["Damián Ledesma","DFC"],["Eduardo Coudet","MD"],["Andrés Díaz","MD"],["Pablo Sánchez","MCO"],["Emanuel Villa","DC"],["Pablo Vitti","DC"],["Marco Ruben","DC"]],"2005":[["Hernán Castellano","POR"],["Germán Rivarola","LI"],["Ricardo Moreira","LD"],["Ronald Raldes","DFC"],["Ramiro Fassi","DFC"],["Eduardo Coudet","MD"],["Andrés Díaz","MD"],["Leonardo Borzani","MCD"],["Marco Ruben","DC"],["Pablo Vitti","DC"],["Emanuel Villa","DC"]],"2006":[["Cristian Álvarez","POR"],["Ricardo Moreira","LD"],["Cristian Villagra","LI"],["Damián Ledesma","DFC"],["Ariel Garcé","DFC"],["Cristian González","MI"],["Leonardo Borzani","MCD"],["Eduardo Coudet","MD"],["Marco Ruben","DC"],["Ángel Di María","ED"],["Paulo Wanchope","DC"]],"2007":[["Cristian Álvarez","POR"],["Emiliano Papa","LI"],["Abel Espinoza","LD"],["Ronald Raldes","DFC"],["Walter Ribonetto","DFC"],["Cristian González","MI"],["Tomás Costa","MCD"],["Leonardo Borzani","MCD"],["José Vizcarra","DC"],["Martín Arzuaga","DC"],["Emilio Zelaya","DC"]],"2008":[["Jorge Broun","POR"],["Alexis Danelón","LD"],["Pablo Lima","LI"],["Walter Ribonetto","DFC"],["Diego Braghieri","DFC"],["Ezequiel González","MCO"],["Cristian González","MI"],["Jesús Méndez","MC"],["Milton Caraglio","DC"],["José Vizcarra","DC"],["Emilio Zelaya","DC"]],"2009":[["Jorge Broun","POR"],["Diego Chitzoff","LD"],["Paúl Ambrosi","LI"],["Guillermo Burdisso","DFC"],["Diego Braghieri","DFC"],["Gervasio Núñez","MI"],["Jonatan Gómez","MCO"],["Mario Paglialunga","MCD"],["Luciano Figueroa","DC"],["Emilio Zelaya","DC"],["Gonzalo Castillejos","DC"]],"2010":[["Jorge Broun","POR"],["Germán Rivarola","LI"],["Diego Chitzoff","LD"],["Nahuel Valentini","DFC"],["Diego Braghieri","DFC"],["Federico Carrizo","MCO"],["Cristian González","MI"],["Martín Rivero","MC"],["Luciano Figueroa","DC"],["Antonio Medina","DC"],["Javier Toledo","DC"]],"2011":[["Jorge Broun","POR"],["Paulo Ferrari","LD"],["Germán Rivarola","LI"],["Matías Lequi","DFC"],["Nahuel Valentini","DFC"],["Jesús Méndez","MC"],["Ricardo Gómez","MI"],["Federico Carrizo","MCO"],["Gonzalo Castillejos","DC"],["Antonio Medina","DC"],["Santiago Biglieri","DC"]],"2012":[["Mauricio Caranta","POR"],["Paulo Ferrari","LD"],["Rafael Delgado","LI"],["Nery Domínguez","DFC"],["Franco Peppino","DFC"],["Jesús Méndez","MC"],["Hernán Encina","MD"],["Diego Lagos","MI"],["Javier Toledo","DC"],["Antonio Medina","DC"],["Néstor Bareiro","DC"]],"2013":[["Mauricio Caranta","POR"],["Paulo Ferrari","LD"],["Rafael Delgado","LI"],["Alejandro Donatti","DFC"],["Nery Domínguez","DFC"],["Federico Carrizo","MCO"],["Hernán Encina","MD"],["Jesús Méndez","MC"],["Franco Niell","DC"],["Sebastián Abreu","DC"],["Gonzalo Castillejos","DC"]],"2014":[["Mauricio Caranta","POR"],["Paulo Ferrari","LD"],["Rafael Delgado","LI"],["Alejandro Donatti","DFC"],["Nery Domínguez","DFC"],["Pablo Becker","MC"],["Damián Musto","MCD"],["Fernando Barrientos","MC"],["Franco Niell","DC"],["Sebastián Abreu","DC"],["José Valencia","DC"]],"2015":[["Mauricio Caranta","POR"],["Javier Pinola","LI"],["Cristian Villagra","LI"],["Alejandro Donatti","DFC"],["Nery Domínguez","DFC"],["Damián Musto","MCD"],["José Fernández","MC"],["Giovani Lo Celso","MCO"],["Marco Ruben","DC"],["Franco Cervi","EI"],["Franco Niell","DC"]],"2016":[["Sebastián Sosa","POR"],["Javier Pinola","LI"],["Víctor Salazar","LD"],["Alejandro Donatti","DFC"],["José Leguizamón","DFC"],["Giovani Lo Celso","MCO"],["Damián Musto","MCD"],["Walter Montoya","MC"],["Marco Ruben","DC"],["Germán Herrera","DC"],["Franco Cervi","EI"]],"2017":[["Jeremías Ledesma","POR"],["Paulo Ferrari","LD"],["Elías Gómez","LI"],["Omar Tobio","DFC"],["Alfonso Parot","DFC"],["Leonardo Gil","MC"],["Federico Carrizo","MCO"],["Washington Camacho","MI"],["Marco Ruben","DC"],["Germán Herrera","DC"],["Fernando Zampedri","DC"]],"2018":[["Jeremías Ledesma","POR"],["Gonzalo Bettini","LD"],["Nahuel Molina","LD"],["Alfonso Parot","DFC"],["Matías Caruzzo","DFC"],["Leonardo Gil","MC"],["Néstor Ortigoza","MCD"],["Washington Camacho","MI"],["Fernando Zampedri","DC"],["Marco Ruben","DC"],["Germán Herrera","DC"]],"2019":[["Jeremías Ledesma","POR"],["Nahuel Molina","LD"],["Damián Martínez","LD"],["Emanuel Brítez","DFC"],["Matías Caruzzo","DFC"],["Fabián Rinaudo","MCD"],["Leonardo Gil","MC"],["Diego Zabala","MCO"],["Ciro Rius","ED"],["Lucas Gamba","DC"],["Claudio Riaño","DC"]],"2020":[["Jorge Broun","POR"],["Lautaro Blanco","LI"],["Damián Martínez","LD"],["Joaquín Laso","DFC"],["Gastón Ávila","DFC"],["Emiliano Vecchio","MCO"],["Fabián Rinaudo","MCD"],["Rodrigo Villagra","MCD"],["Lucas Gamba","DC"],["Luciano Ferreyra","EI"],["Alan Marinelli","EI"]],"2021":[["Jorge Broun","POR"],["Lautaro Blanco","LI"],["Damián Martínez","LD"],["Gastón Ávila","DFC"],["Facundo Almada","DFC"],["Emiliano Vecchio","MCO"],["Emmanuel Ojeda","MCD"],["Gino Infantino","MC"],["Marco Ruben","DC"],["Lucas Gamba","DC"],["Luca Martínez Dupuy","DC"]],"2022":[["Gaspar Servio","POR"],["Lautaro Blanco","LI"],["Damián Martínez","LD"],["Facundo Almada","DFC"],["Javier Báez","DFC"],["Facundo Buonanotte","MCO"],["Walter Montoya","MC"],["Emiliano Vecchio","MCO"],["Marco Ruben","DC"],["Alejo Véliz","DC"],["Lucas Gamba","DC"]],"2023":[["Jorge Broun","POR"],["Damián Martínez","LD"],["Coyote Rodríguez","LI"],["Carlos Quintana","DFC"],["Facundo Mallo","DFC"],["Ignacio Malcorra","MCO"],["Tomás O'Connor","MC"],["Kevin Ortiz","MCD"],["Jaminton Campaz","EI"],["Alejo Véliz","DC"],["Lautaro Giaccone","ED"]],"2024":[["Jorge Broun","POR"],["Agustín Sández","LI"],["Emanuel Coronel","LD"],["Carlos Quintana","DFC"],["Facundo Mallo","DFC"],["Ignacio Malcorra","MCO"],["Franco Ibarra","MCD"],["Tomás O'Connor","MC"],["Jaminton Campaz","EI"],["Agustín Módica","DC"],["Lautaro Giaccone","ED"]],"2025":[["Jorge Broun","POR"],["Emanuel Coronel","LD"],["Agustín Sández","LI"],["Carlos Quintana","DFC"],["Juan Komar","DFC"],["Ignacio Malcorra","MCO"],["Franco Ibarra","MCD"],["Federico Navarro","MCD"],["Ángel Di María","ED"],["Jaminton Campaz","EI"],["Alejo Véliz","DC"]],"2026":[["Jeremías Ledesma","POR"],["Emanuel Coronel","LD"],["Agustín Sández","LI"],["Gastón Ávila","DFC"],["Ignacio Ovando","DFC"],["Franco Ibarra","MCD"],["Vicente Pizarro","MCD"],["Alan Rodríguez","MC"],["Ángel Di María","ED"],["Jaminton Campaz","EI"],["Giovanni Cantizano","EI"]]};
CARTAS_PROMO.push(...Object.entries(TOTS).flatMap(([anio, xi]) =>
  xi.map(([n]) => cartaPromo(["tots", n, n, Number(anio), 2, `Equipo de la temporada ${anio}`]))));

// Duplas: cada jugador tiene su carta de dupla; si las dos juegan de titulares en el mismo equipo, cada una suma +3
// [clave, nombre, motivo, [[nombre, base, año, bonus o media, compañero], [...]]]
const DUPLAS = [
  ["killer", "Los hermanos Killer", "los hermanos de la defensa campeona de 1973", [["Daniel Killer", "Daniel Killer", 1973, 89, "Mario Killer"], ["Mario Killer", "Mario Killer", 1973, 89, "Daniel Killer"]]],
  ["kempes-poy", "Kempes y Poy", "el ataque del campeón de 1973", [["Mario Kempes", "Mario Kempes", 1973, 93, "Poy"], ["Aldo Poy", "Aldo Poy", 1973, 92, "Kempes"]]],
  ["palma-bauza", "Palma y Bauza", "el cerebro y el capitán del campeón 1986/87", [["Omar Palma", "Omar Palma", 1987, 93, "Bauza"], ["Edgardo Bauza", "Edgardo Bauza", 1987, 91, "Palma"]]],
  ["carbonari-bonano", "Carbonari y Bonano", "la defensa de la Conmebol 1995", [["Petaco Carbonari", "Petaco Carbonari", 1995, 90, "Bonano"], ["Roberto Bonano", "Roberto Bonano", 1995, 89, "Carbonari"]]],
  ["dasilva-coudet", "Da Silva y Coudet", "socios del Central de los 90", [["Rubén Da Silva", "Rubén Da Silva", 1995, 90, "Coudet"], ["Chacho Coudet", "Chacho Coudet", 1995, 88, "Da Silva"]]],
  ["figueroa-delgado", "Figueroa y Chelito", "la delantera de 2002", [["Luciano Figueroa", "Luciano Figueroa", 2002, 88, "Chelito"], ["Chelito Delgado", "Chelito Delgado", 2002, 88, "Figueroa"]]],
  ["locelso-cervi", "Lo Celso y Cervi", "los pibes del Chacho (2015)", [["Giovani Lo Celso", "Giovani Lo Celso", 2015, 7, "Cervi"], ["Franco Cervi", "Franco Cervi", 2015, 3, "Lo Celso"]]],
  ["ruben-larrondo", "Ruben y Larrondo", "la dupla de ataque de 2016", [["Marco Ruben", "Marco Ruben", 2016, 3, "Larrondo"], ["Marcelo Larrondo", "Marcelo Larrondo", 2016, 7, "Ruben"]]],
  ["malcorra-campaz", "Malcorra y Campaz", "la sociedad del campeón 2023", [["Ignacio Malcorra", "Ignacio Malcorra", 2023, 3, "Campaz"], ["Jaminton Campaz", "Jaminton Campaz", 2023, 4, "Malcorra"]]],
  ["quintana-mallo", "Quintana y Mallo", "la pareja de centrales 2023-2025", [["Carlos Quintana", "Carlos Quintana", 2023, 4, "Mallo"], ["Facundo Mallo", "Facundo Mallo", 2023, 5, "Quintana"]]],
  ["veliz-buonanotte", "Véliz y Buonanotte", "los pibes de 2022", [["Alejo Véliz", "Alejo Véliz", 2022, 4, "Buonanotte"], ["Facundo Buonanotte", "Facundo Buonanotte", 2022, 4, "Véliz"]]],
  ["dimaria-campaz", "Di María y Campaz", "los extremos del campeón 2025", [["Ángel Di María", "Ángel Di María", 2025, 3, "Campaz"], ["Jaminton Campaz", "Jaminton Campaz", 2025, 4, "Di María"]]],  ["ortigoza-gil", "Ortigoza y Gil", "el medio del campeón de la Copa Argentina 2018", [["Néstor Ortigoza", "Néstor Ortigoza", 2018, 4, "Gil"], ["Leonardo Gil", "Leonardo Gil", 2018, 3, "Ortigoza"]]],
  ["ruben-vecchio", "Ruben y Vecchio", "el goleador y el enganche de 2021", [["Marco Ruben", "Marco Ruben", 2021, 4, "Vecchio"], ["Emiliano Vecchio", "Emiliano Vecchio", 2021, 8, "Ruben"]]],
];
CARTAS_PROMO.push(...DUPLAS.flatMap(([par, nombrePar, motivo, jug]) => jug.map(([n, base, anio, num, con]) =>
  cartaPromo(["dupla", n, base, anio, num, `Dupla con ${con}: ${motivo}. Si juegan los dos de titulares, +3 cada uno`],
    { etiqueta: `Dupla ${con}`, par, nombrePar, companero: con }))));

// Extranjeros: la bandera de su país de fondo. Comunes: su mejor temporada + bonus. Ícono/héroe: media final.
const BANDERA = { uy: "🇺🇾", co: "🇨🇴", cl: "🇨🇱", py: "🇵🇾", bo: "🇧🇴", mx: "🇲🇽", cr: "🇨🇷" };
const NOMBRE_PAIS = { uy: "Uruguay", co: "Colombia", cl: "Chile", py: "Paraguay", bo: "Bolivia", mx: "México", cr: "Costa Rica" };
const mejorAnioDe = (n) => { const j = JUGADORES.find((x) => x.n === n); return j ? j.a[j.v.indexOf(Math.max(...j.v))] : null; };
CARTAS_PROMO.push(...[
  ["Jorge González", "uy", 90, 1973, "El que más partidos jugó en la historia de Central (521)"],
  ["Rubén Da Silva", "uy", 91, 1995, "Goleador de la Conmebol 95"],
  ["Sebastián Abreu", "uy", 6], ["Washington Camacho", "uy", 6], ["Diego Zabala", "uy", 6], ["Sebastián Sosa", "uy", 7], ["Alan Rodríguez", "uy", 6], ["Facundo Mallo", "uy", 5, null, "El segundo uruguayo con más partidos en Central; campeón 2023 y 2025"],
  ["Jaminton Campaz", "co", 3], ["Teófilo Gutiérrez", "co", 7], ["José Valencia", "co", 6],
  ["Alfonso Parot", "cl", 5], ["Vicente Pizarro", "cl", 6],
  ["Néstor Ortigoza", "py", 6], ["Néstor Bareiro", "py", 8],
  ["Ronald Raldes", "bo", 5],
  ["Luca Martínez Dupuy", "mx", 5],
  ["Paulo Wanchope", "cr", 8],
].map(([n, pais, num, anio, motivo]) => cartaPromo(["extranjero", n, n, anio || mejorAnioDe(n), num, motivo || `${NOMBRE_PAIS[pais]} en Arroyito`], { pais })));

// Mundialistas: canallas en una Copa del Mundo (jugando en Central o después). [nombre, año del Mundial, bonus o media, motivo]
CARTAS_PROMO.push(...[
  ["Mario Kempes", 1974, 96, "Mundial 1974 como jugador de Central; campeón y goleador en 1978"],
  ["Aldo Poy", 1974, 93, "Mundial 1974 como jugador de Central"],
  ["Daniel Carnevali", 1974, 91, "Arquero de la Selección en el Mundial 1974"],
  ["Daniel Killer", 1978, 92, "Campeón del mundo en 1978"],
  ["Edgardo Bauza", 1990, 92, "Mundial de Italia 1990"],
  ["Juan Antonio Pizzi", 1998, 92, "Mundial de Francia 1998 con España"],
  ["Kily González", 2002, 92, "Mundial de Corea-Japón 2002"],
  ["Ángel Di María", 2022, 95, "Campeón del mundo en Qatar 2022, con gol en la final"],
  ["Giovani Lo Celso", 2018, 89, "Mundiales de Rusia 2018 y de 2026"],
  ["Jaminton Campaz", 2026, 5, "Mundial 2026 con Colombia: cabezazo al 90+9 ante Uzbekistán, el primer gol de un jugador de Central en un Mundial"],
].map(([n, anio, num, motivo]) => cartaPromo(["mundial", n, n, anio, num, motivo], { etiqueta: `Mundial ${anio}` })));

// Ascenso 2013: el plantel campeón de la B Nacional 2012/13 (cartas de la temporada 2012) — [nombre, bonus, motivo]
CARTAS_PROMO.push(...[
  ["Mauricio Caranta", 4, "El arquero del ascenso"], ["Paulo Ferrari", 4, "Capitán y lateral del ascenso"],
  ["Nahuel Valentini", 4, "Central del ascenso"], ["Nery Domínguez", 4, "Central del ascenso"], ["Rafael Delgado", 4, "Lateral izquierdo del ascenso"],
  ["Jesús Méndez", 4, "El motor del medio en el ascenso"], ["Hernán Encina", 4, "Volante del ascenso"], ["Diego Lagos", 4, "Volante del ascenso"],
  ["Federico Carrizo", 4, "El Pachu del ascenso"], ["Antonio Medina", 4, "Delantero del ascenso"],
  ["Javier Toledo", 5, "Goleador del equipo (10) y triplete en Jujuy para volver a Primera"], ["Néstor Bareiro", 4, "Delantero del ascenso"],
  ["Franco Peppino", 3, "Plantel del ascenso"], ["Pablo Becker", 3, "Plantel del ascenso"], ["Fernando Coniglio", 3, "Plantel del ascenso"],
].map(([n, b, motivo]) => cartaPromo(["ascenso", n, n, 2012, b, `B Nacional 2012/13 · ${motivo}`])));

// Manos mágicas: arqueros en noches grandes — [nombre, año, bonus o media, motivo]
CARTAS_PROMO.push(...[
  ["Jeremías Ledesma", 2018, 5, "Figura de la final de la Copa Argentina 2018: le atajó el penal a Guanini"],
  ["Jorge Broun", 2023, 5, "El arco del campeón de la Copa de la Liga 2023"],
  ["Mauricio Caranta", 2013, 6, "El arquero de la vuelta a Primera"],
  ["Hernán Castellano", 2002, 8, "El arquero de la casa en 2002"],
  ["Roberto Bonano", 1995, 92, "El arco de la Conmebol 1995"],
  ["Gato Andrada", 1968, 93, "El Gato: leyenda del arco canalla antes de brillar en Brasil"],
  ["Roberto Abbondanzieri", 1996, 92, "Del arco de Central a la gloria"],
].map(([n, anio, num, motivo]) => cartaPromo(["manos", n, n, anio, num, motivo])));

const BONUS_DUPLA = 3;
// ¿Está jugando el compañero de dupla (con su carta de dupla) entre los titulares?
const duplaActiva = (c, titulares) => !!(c && c.par && titulares.some((o) => o && o !== c && o.par === c.par && o.id !== c.id));
const marcaDupla = (activa) => (activa ? `<span class="marca-dupla" title="Dupla activa: +${BONUS_DUPLA}">🔗+${BONUS_DUPLA}</span>` : "");

// ---------- rareza en sobres y draft ----------
const PROB_PROMO_SOBRE = 1 / 7;  // chance de que un sobre traiga una carta de promo
const PROB_PROMO_DRAFT = 0.13;   // chance por puesto de que aparezca una promo entre las opciones

// Después de jugar un clásico, los Héroes del clásico salen el triple durante 24 h ("semana del clásico")
const CLAVE_SEMANA_CLASICO = "draftCanalla.semanaClasico";
const semanaDelClasico = () => { try { return Date.now() - Number(localStorage.getItem(CLAVE_SEMANA_CLASICO) || 0) < 24 * 3600e3; } catch (e) { return false; } };
const marcarSemanaClasico = () => { try { localStorage.setItem(CLAVE_SEMANA_CLASICO, String(Date.now())); } catch (e) {} };

// Temporada destacada de la semana (rota por las 27 temporadas)
function anioTotsDeLaSemana() {
  const semana = Math.floor((Date.now() - Date.UTC(2026, 0, 5)) / (7 * 24 * 3600e3));
  const anios = Object.keys(TOTS).map(Number).sort((a, b) => a - b);
  return anios[((semana % anios.length) + anios.length) % anios.length];
}

// Dentro de cada promo, las de más media salen menos. Se normaliza por promo para que cada una
// conserve su peso total (antes las promos de medias altas, como Momentos, quedaban casi en cero).
const rarezaPromo = (c) => Math.exp(-Math.max(0, c.val - 75) / 6);
const SUMA_RAREZA = {};
const sumaRareza = (promo) => (SUMA_RAREZA[promo] ??= CARTAS_PROMO.filter((x) => x.promo === promo).reduce((s, x) => s + rarezaPromo(x), 0));
const pesoTipoPromo = (promo) => (PROMOS[promo].peso || 0) * (promo === "clasico" && semanaDelClasico() ? 3 : 1);

function pesoPromo(c) {
  let w = pesoTipoPromo(c.promo);
  if (!w) return 0;
  if (c.promo === "tots" && c.anio === anioTotsDeLaSemana()) w *= 4;
  return (w * rarezaPromo(c)) / sumaRareza(c.promo);
}

function sortearPromo(filtro = () => true) {
  const lista = CARTAS_PROMO.filter((c) => filtro(c) && pesoPromo(c) > 0);
  const total = lista.reduce((s, c) => s + pesoPromo(c), 0);
  let r = Math.random() * total;
  for (const c of lista) if ((r -= pesoPromo(c)) < 0) return c;
  return lista[lista.length - 1];
}

// En el draft primero se sortea el TIPO de promo (entre los que tienen cartas para ese puesto) y después la carta.
// Así las promos chicas no quedan tapadas por las ~300 TOTS. Momentos y Abandono tienen un plus en el draft.
const EXTRA_TIPO_DRAFT = { momento: 4, abandono: 3 };
// Promos que no salen en sobres pero sí (muy de vez en cuando) en el draft
const PESO_SOLO_DRAFT = { aniversario: 1 };
const cartaPromoParaDraft = (filtro) => {
  const lista = CARTAS_PROMO.filter((c) => filtro(c) && (pesoPromo(c) > 0 || PESO_SOLO_DRAFT[c.promo]));
  if (!lista.length) return null;
  const tipos = [...new Set(lista.map((c) => c.promo))];
  const pesos = tipos.map((t) => (pesoTipoPromo(t) || PESO_SOLO_DRAFT[t] || 0) * (EXTRA_TIPO_DRAFT[t] || 1));
  let r = Math.random() * pesos.reduce((s, w) => s + w, 0);
  const tipo = tipos.find((t, i) => (r -= pesos[i]) < 0) || tipos[tipos.length - 1];
  if (PESO_SOLO_DRAFT[tipo]) { const l = lista.filter((c) => c.promo === tipo); return l[Math.floor(Math.random() * l.length)]; }
  return sortearPromo((c) => c.promo === tipo && lista.includes(c));
};

// ---------- promos de fecha ----------
const CLAVE_FECHAS = "draftCanalla.promosFecha.v1";
const PROMOS_FECHA = [
  { id: "palomita", mes: 12, dia: 19, nombre: "Día de la Palomita",
    texto: "Cada 19 de diciembre se festeja la palomita de Poy (1971). Ese mismo día de 1995 Central ganó la Conmebol.",
    premio: "palomita", nombrePremio: "Sobre Palomita: 1 Momento del 19/12 asegurado + 8 de oro" }, // Poy, Jorge González, Da Silva o Carbonari
  { id: "aniversario", mes: 12, dia: 24, nombre: "Aniversario canalla",
    texto: "Central cumple años: sobre de aniversario con una carta Aniversario y un ícono.",
    premio: "aniversario", nombrePremio: "Sobre Aniversario: 1 carta Aniversario + 1 ícono + 7 de oro" },
  { id: "abandono", mes: 11, dia: 23, nombre: "Día del Abandono",
    texto: "El 23/11/1997 Central le ganaba 4-0 a Newell's y el partido se suspendió porque se quedaron con seis.",
    premio: "abandono", nombrePremio: "Sobre del Abandono: 1 goleador del 4-0 asegurado + 8 de oro" },
  { id: "navidad", mes: 12, dia: 25, nombre: "Navidad canalla",
    texto: "¡Feliz Navidad, canalla! Un sobre de regalo con una carta navideña del plantel.",
    premio: "navidad", nombrePremio: "Sobre Navideño: 1 carta Navidad canalla asegurada + 8 de oro" },
];
function promoDeHoy(fecha = new Date()) {
  return PROMOS_FECHA.find((p) => p.mes === fecha.getMonth() + 1 && p.dia === fecha.getDate()) || null;
}
function promoFechaCobrada(p, fecha = new Date()) {
  try { return !!(JSON.parse(localStorage.getItem(CLAVE_FECHAS)) || {})[`${p.id}|${fecha.getFullYear()}`]; } catch (e) { return false; }
}
function marcarPromoFecha(p, fecha = new Date()) {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(CLAVE_FECHAS)) || {}; } catch (e) {}
  d[`${p.id}|${fecha.getFullYear()}`] = true;
  try { localStorage.setItem(CLAVE_FECHAS, JSON.stringify(d)); } catch (e) {}
}
