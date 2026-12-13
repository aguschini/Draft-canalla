"""
Genera datos.js (jugadores + medias) y valoraciones.csv a partir de:
  - el Excel de jugadores de Rosario Central
  - herramientas/datos_web.csv (datos completados desde FBref, StatsCrew y ESPN)
  - la columna "Ajuste" de valoraciones.csv (tus correcciones a mano; se respetan siempre)

Uso (desde la carpeta herramientas):
    python generar_datos.py "ruta\\al\\jugadores_rosario_central.xlsx" ..\\datos.js

Necesita: pip install openpyxl

Cálculo estilo EA Sports FC (cartas base):
  1. Rendimiento de la temporada: titularidades y partidos (comparados con el más usado
     del plantel ese año) + producción según el puesto (goles, asistencias, vallas invictas).
  2. Media (OVR) ponderada por posición: delanteros dependen más de la producción,
     defensores casi solo de la titularidad, arqueros de titularidad + vallas/goles recibidos.
  3. Escala de liga sudamericana: 55 a 81 de base (techo: DEL 81, MED 80, ARQ 79, DEF 78)
     + Reputación internacional (0 a +3).
  4. Las 6 estadísticas de la carta (RIT, TIR, PAS, REG, DEF, FIS; en arqueros
     EST, PAR, SAQ, REF, VEL, POS) salen de un perfil por puesto, ajustado por
     goles/asistencias por partido y por la edad (ritmo y físico).
"""
import csv
import hashlib
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict

import openpyxl

# ---------------------------------------------------------------- datos manuales
POSICIONES_MANUALES = {
    "Horacio Carbonari": "DEF", "José Chamot": "DEF", "Gonzalo Belloso": "DEL",
    "Yovanny Arrechea": "DEL", "Javier Yacuzzi": "MED",
    # Completados por Agus (listado de posiciones, dic. 2026)
    "Fabián Pérez": "MED", "Juan Rochi": "DEF", "Marcelo Argañaraz": "MED", "Pablo Vacaría": "DEL",
    "Hugo González": "MED", "Javier Becerra": "MED", "Javier García": "MED", "Maximiliano Cuberas": "MED",
    "Fernando Pierucci": "DEL", "Emiliano Buttazzoni": "MED", "Martín Mandra": "DEL", "Renzo Ruggiero": "MED",
    "Claudio González": "DEL", "Matías Irace": "MED", "Diego Villagra": "DEF", "Germán Alemanno": "DEL",
    "Mauro Monges": "MED", "Federico Pallaro": "MED", "Roberto Acuña": "MED", "Eduardo Farías": "DEF",
    "Martín Arzuaga": "DEL", "Germán Medina": "MED", "Walter Acuña": "DEL", "Jonatan Schulze": "DEF",
    "David Ojeda": "MED", "Ezequiel Rodríguez": "DEL", "Ángel Gómez": "DEF", "Facundo Gutiérrez": "MED",
    "Oscar Retamal": "DEL", "Ismael Cortéz": "DEF", "Julián Jerkovic": "DEF", "Dannovi Quiñonez": "MED",
    "Agustín Toledo": "MED",
}

# Nombres mal cargados en el Excel: "nombre en el Excel": "nombre correcto"
RENOMBRES = {
    "Omar Medina": "Germán Medina",
    "Guillermo Fernández": "Pol Fernández",  # mismo jugador (2013 y 2026)
    "Franco Farías": "Franco Frías",  # mismo jugador (2020-21 y 2022)
    "Marco Rubén": "Marco Ruben",  # sin tilde (pedido de Agus)
}

# Mismo nombre, jugadores distintos según la temporada: ("nombre en el Excel", año): "nombre correcto"
RENOMBRES_ANIO = {
    ("Alan Rodríguez", 2023): "Coyote Rodríguez",  # lateral paraguayo (2023-24)
    ("Alan Rodríguez", 2024): "Coyote Rodríguez",  # el Alan Rodríguez de 2026 es el volante uruguayo
}

# Nombres distintos en las fuentes web -> nombre de la base
ALIAS_WEB = {
    "pedro ojeda": "Emmanuel Ojeda", "cristian baez": "Javier Báez", "fernando tobio": "Omar Tobio",
    "nicolas da campo": "Hernán Da Campo", "victor malcorra": "Ignacio Malcorra", "alex werner": "Axel Werner",
    "kevin facundo gutierrez": "Facundo Gutiérrez", "joel pissano": "Joel López Pissano",
    "agustin coscia": "Coscia", "franco farias": "Franco Frías", "diego matias rodriguez": "Diego Rodríguez", "juan romero": "Juan Pablo Romero",
    "alan rodriguez": "Coyote Rodríguez",
    "marco ruben": "Marco Ruben",  # los datos web de Alan Rodríguez son de 2023-24 (el Coyote)
}

# Reputación internacional (modificador oculto +0..+3): nombre -> [(desde, hasta, puntos)]
REPUTACION = {
    "Ángel Di María": [(2025, 2099, 3)],
    "Teófilo Gutiérrez": [(2016, 2017, 2)], "Sebastián Abreu": [(2013, 2014, 2)],
    "José Chamot": [(2004, 2005, 2)], "Paulo Wanchope": [(2006, 2006, 2)],
    "Juan Pizzi": [(2000, 2001, 1)], "Diego Latorre": [(2000, 2000, 1)],
    "Gustavo Barros Schelotto": [(2002, 2004, 1)], "Clarence Acuña": [(2003, 2004, 1)],
    "Ronald Raldes": [(2003, 2007, 1)], "Robinson Zapata": [(2004, 2004, 1)],
    "Horacio Carbonari": [(2002, 2004, 1)], "Jorge Bava": [(2009, 2010, 1)],
    "Luciano Figueroa": [(2009, 2010, 1)], "César Delgado": [(2015, 2016, 1)],
    "Javier Pinola": [(2015, 2016, 1)], "Walter Montoya": [(2015, 2016, 1)],
    "Giovani Lo Celso": [(2016, 2016, 1)], "Marco Ruben": [(2015, 2022, 1)],
    "Claudio Yacob": [(2022, 2022, 1)], "Abel Hernández": [(2024, 2024, 1)],
    "Franco Cervi": [(2026, 2026, 1)], "Pol Fernández": [(2026, 2026, 1)],
    "Vicente Pizarro": [(2026, 2026, 1)],
}

SIN_DATOS, SIN_MINUTOS = 57, 55   # sin partidos cargados / 0 partidos confirmados
MINIMO, MAXIMO = 40, 99

# Columnas de la hoja Temporadas (0 = A)
C = dict(ap=6, sup=7, g_liga=8, a_liga=9, ga_liga=11, pj_fb=12, g_fb=13, a_fb=14, ga_fb=15, cs_fb=16,
         pj_blog=17, g_blog=18, ga_blog=19)


def num(x):
    return x if isinstance(x, (int, float)) else None


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z ]", "", s).strip()


# ---------------------------------------------------------------- lectura
def candidatos_excel(r):
    out = []
    if num(r[C["pj_fb"]]) is not None:
        out.append(dict(src="FBref (Excel)", pj=r[C["pj_fb"]], tit=None, g=num(r[C["g_fb"]]), a=num(r[C["a_fb"]]),
                        ga=num(r[C["ga_fb"]]), cs=num(r[C["cs_fb"]])))
    if num(r[C["pj_blog"]]) is not None:
        out.append(dict(src="Blog (Excel)", pj=r[C["pj_blog"]], tit=None, g=num(r[C["g_blog"]]), a=None,
                        ga=num(r[C["ga_blog"]]), cs=None))
    if num(r[C["ap"]]) is not None:
        sup = num(r[C["sup"]])
        out.append(dict(src="ESPN/StatsCrew (Excel)", pj=r[C["ap"]], tit=(r[C["ap"]] - sup) if sup is not None else None,
                        g=num(r[C["g_liga"]]), a=num(r[C["a_liga"]]), ga=num(r[C["ga_liga"]]), cs=None))
    return out


def leer_web(ruta):
    filas = []
    if not os.path.exists(ruta):
        print(f"(No encontré {ruta}: se usan solo los datos del Excel)")
        return filas
    with open(ruta, encoding="utf-8-sig", newline="") as f:
        for d in csv.DictReader(f, delimiter=";"):
            n = lambda k: int(d[k]) if d.get(k, "").strip() not in ("", "-") else None
            filas.append(dict(anio=int(d["Año"]), src={"fbref": "FBref", "sc": "StatsCrew", "espn": "ESPN"}.get(d["Fuente"], d["Fuente"]),
                              nombre=d["Jugador"], pj=n("PJ"), tit=n("Titular"), g=n("Goles"), a=n("Asist"),
                              ga=n("GolesRecibidos"), cs=n("VallasInvictas")))
    return filas


def emparejar(nombre_web, anio, por_anio):
    """Busca al jugador de la base que corresponde a un nombre de la web en esa temporada."""
    nw = norm(nombre_web)
    if nw in ALIAS_WEB:
        objetivo = ALIAS_WEB[nw]
        return objetivo if objetivo in por_anio[anio] else None
    exactos = [n for n in por_anio[anio] if norm(n) == nw]
    if len(exactos) == 1:
        return exactos[0]
    toks = nw.split()
    if not toks:
        return None
    ape, ini = toks[-1], toks[0][0]
    cand = [n for n in por_anio[anio] if ape in norm(n).split() and norm(n)[0] == ini]
    if len(cand) == 1:
        return cand[0]
    cand = [n for n in por_anio[anio] if ape in norm(n).split()]
    return cand[0] if len(cand) == 1 else None


# ---------------------------------------------------------------- unión de fuentes
def unir(cands):
    cands = [c for c in cands if c["pj"] is not None]
    if not cands:
        return None
    pj = max(c["pj"] for c in cands)
    con_tit = [c for c in cands if c["tit"] is not None and c["pj"]]
    if con_tit:
        mejor = max(con_tit, key=lambda c: c["pj"])
        tit = round(pj * mejor["tit"] / mejor["pj"]) if mejor["pj"] else 0
        tit_estimada = False
    else:
        tit, tit_estimada = round(pj * 0.7), True
    g = max((c["g"] for c in cands if c["g"] is not None), default=0)
    a_vals = [c["a"] for c in cands if c["a"] is not None]
    a = max(a_vals) if a_vals else None
    gk = [c for c in cands if c["ga"] is not None and c["pj"]]
    ga_pp = cs_pp = None
    if gk:
        m = max(gk, key=lambda c: c["pj"])
        ga_pp = m["ga"] / m["pj"]
        cs_pp = (m["cs"] / m["pj"]) if m["cs"] is not None else None
    fuentes = sorted(set(c["src"] for c in cands))
    return dict(pj=pj, tit=min(tit, pj), tit_est=tit_estimada, g=g, a=a, ga_pp=ga_pp, cs_pp=cs_pp, fuentes=fuentes)


# ---------------------------------------------------------------- modelo EA
PERFIL = {  # desvío de cada estadística respecto de la media, por rol
    "DC": (0, 4, -12, -2, -42, 3), "EXT": (7, -2, -4, 4, -40, -10), "MCO": (0, 0, 4, 4, -25, -8),
    "MC": (-4, -6, 2, 0, -6, 0), "MCD": (-8, -14, -1, -6, 3, 4), "DFC": (-12, -35, -14, -16, 3, 5),
    "LAT": (3, -22, -5, -4, -1, -2), "ARQ": (1, -1, -8, 2, -25, 0),
}
REF_GOL = {"DC": .35, "EXT": .20, "MCO": .12, "MC": .06, "MCD": .03, "DFC": .04, "LAT": .03}
REF_ASI = {"DC": .08, "EXT": .15, "MCO": .15, "MC": .08, "MCD": .05, "DFC": .02, "LAT": .08}
NOMBRE_ROL = {"DC": "Delantero centro", "EXT": "Extremo", "MCO": "Mediapunta", "MC": "Mediocentro",
              "MCD": "Mediocentro defensivo", "DFC": "Defensor central", "LAT": "Lateral", "ARQ": "Arquero"}
CLAVE_ROL = {
    "DC": "Definición, Posicionamiento, Potencia de tiro, Control y Reacciones",
    "EXT": "Ritmo, Regate, Agilidad, Centros y Posicionamiento",
    "MCO": "Pase corto, Visión, Control de balón y Reacciones",
    "MC": "Pase corto y largo, Visión, Control y Reacciones",
    "MCD": "Intercepciones, Pase corto, Reacciones y Fuerza",
    "DFC": "Percepción defensiva, Entradas, Intercepciones, Cabeceo y Fuerza",
    "LAT": "Ritmo, Resistencia, Centros, Entradas e Intercepciones",
    "ARQ": "Estirada, Paradas, Reflejos y Posicionamiento",
}


def rol(pos, d):
    if pos == "ARQ":
        return "ARQ"
    if not d or not d["pj"]:
        return {"DEL": "DC", "MED": "MC", "DEF": "DFC"}.get(pos, "MC")
    gpg, apg = d["g"] / d["pj"], (d["a"] or 0) / d["pj"]
    if pos == "DEL":
        return "EXT" if d["a"] is not None and apg > 0.5 * gpg and gpg < 0.3 else "DC"
    if pos in ("MED", "COM"):
        if gpg + apg >= 0.2:
            return "MCO"
        return "MCD" if gpg + apg < 0.08 and d["tit"] / d["pj"] > 0.6 else "MC"
    return "LAT" if d["a"] is not None and apg > gpg and apg >= 0.05 else "DFC"


def jitter(semilla, i):
    return int(hashlib.md5(f"{semilla}{i}".encode()).hexdigest(), 16) % 3 - 1


def ajuste_edad(edad):
    if edad is None:
        return 0, 0
    rit = 5 if edad <= 21 else 3 if edad <= 24 else 1 if edad <= 28 else -2 if edad <= 31 else -5 if edad <= 33 else -9
    fis = -3 if edad <= 21 else -1 if edad <= 24 else 1 if edad <= 31 else 0
    return rit, fis


def reputacion(nombre, anio):
    return max((p for d, h, p in REPUTACION.get(nombre, []) if d <= anio <= h), default=0)


def calcular(nombre, anio, pos, d, maxpj, maxtit, edad):
    r = rol(pos, d)
    rep = reputacion(nombre, anio)
    notas = []
    if d is None:
        ovr, part, gpg, apg = SIN_DATOS, 0.25, 0, 0
        notas.append("Sin partidos cargados: media de jugador de plantel")
    elif not d["pj"]:
        ovr, part, gpg, apg = SIN_MINUTOS, 0.0, 0, 0
        notas.append("No sumó minutos esa temporada")
    else:
        pj, tit = d["pj"], d["tit"]
        part = min(1.0, 0.6 * (tit / maxtit if maxtit else 0) + 0.4 * (pj / maxpj if maxpj else 0))
        gpg, apg = d["g"] / pj, (d["a"] or 0) / pj
        w = min(1.0, pj / 12)
        if r == "ARQ":
            if d["ga_pp"] is not None:
                q = 0.5 * (1 - min(1.0, d["ga_pp"] / 1.6)) + 0.5 * min(1.0, (d["cs_pp"] if d["cs_pp"] is not None else 0.25) / 0.35)
            else:
                q = 0.5
            s = 0.75 * part + 0.25 * q * w
        else:
            if pos == "DEL":
                prod, wp = (gpg + 0.5 * apg) / 0.45, 0.5
            elif pos in ("MED", "COM"):
                prod, wp = (0.8 * gpg + apg) / 0.28, 0.32
            else:
                prod, wp = (gpg + apg) / 0.12, 0.12
            s = (1 - wp) * part + wp * min(1.0, prod) * w
        # Techo según puesto: a un defensor no le alcanza con jugar todo para ser figura
        ovr = round(57 + {"ARQ": 22, "DEL": 24, "MED": 23}.get(pos, 21) * s ** 0.9)
        if pj < 5:
            ovr = min(ovr, 64)
    ovr_base = min(90, ovr + rep)

    # --- 6 estadísticas
    base = PERFIL[r]
    e_rit, e_fis = ajuste_edad(edad)
    stats = [ovr_base + x for x in base]
    if r == "ARQ":
        stats[4] += e_rit  # velocidad
    else:
        stats[0] += e_rit
        stats[5] += e_fis
        if d and d["pj"]:
            stats[1] += max(-6, min(6, round((gpg - REF_GOL[r]) * 20)))
            if d["a"] is not None:
                stats[2] += max(-5, min(5, round((apg - REF_ASI[r]) * 25)))
        if r in ("DFC", "LAT", "MCD"):
            stats[4] += round((part - 0.5) * 6)
    stats = [max(20, min(95, v + jitter(nombre + str(anio), i))) for i, v in enumerate(stats)]

    # --- justificación
    partes = [NOMBRE_ROL[r]]
    if d and d["pj"]:
        t = f"{d['tit']}{'~' if d['tit_est'] else ''}/{d['pj']} titular"
        if r != "ARQ":
            t += f", {d['g']} gol{'es' if d['g'] != 1 else ''}"
            if d["a"]:
                t += f", {d['a']} asist."
        elif d["ga_pp"] is not None:
            t += f", {d['ga_pp']:.2f} goles recibidos por partido"
        partes.append(t)
    partes += notas
    partes.append("Clave: " + CLAVE_ROL[r])
    partes.append("PlayStyles: " + playstyles(r, gpg, apg, part))
    if rep:
        partes.append(f"Reputación +{rep}")
    return ovr_base, stats, " · ".join(partes), r


def playstyles(r, gpg, apg, part):
    if r == "DC":
        return "Finesse Shot+, Power Shot" if gpg >= .45 else "Finesse Shot, Power Header" if gpg >= .25 else "Power Header, Press Proven"
    if r == "EXT":
        return "Rapid, Technical" + (", Incisive Pass" if apg >= .2 else ", Trickster")
    if r == "MCO":
        return "Incisive Pass, Technical" + (", Finesse Shot" if gpg > .15 else "")
    if r == "MC":
        return "Tiki Taka, Press Proven"
    if r == "MCD":
        return "Intercept, Bruiser" + (", Long Ball Pass" if part > .8 else "")
    if r == "DFC":
        return "Block, Aerial" + (", Anticipate" if part > .8 else "")
    if r == "LAT":
        return "Whipped Pass, Relentless"
    return "Far Reach, Footwork" + (", Deflector" if part > .8 else "")


# ---------------------------------------------------------------- principal
def leer_ajustes(ruta):
    ajustes = {}
    if not os.path.exists(ruta):
        return ajustes
    with open(ruta, encoding="utf-8-sig", newline="") as f:
        for fila in csv.DictReader(f, delimiter=";"):
            texto = (fila.get("Ajuste") or "").strip().replace("+", "")
            if texto:
                try:
                    ajustes[(fila["Jugador"], int(fila["Año"]))] = int(float(texto.replace(",", ".")))
                except ValueError:
                    print(f"Ajuste inválido ignorado: {fila['Jugador']} {fila['Año']} -> {texto!r}")
    return ajustes


ROLES_VALIDOS = {"POR", "LI", "LD", "DFC", "CAI", "CAD", "MCD", "MC", "MCO", "MI", "MD", "EI", "ED", "DC"}
POS_DEFECTO = {"ARQ": ["POR"], "DEF": ["DFC"], "MED": ["MC"], "DEL": ["DC"], "COM": ["MC"]}


def leer_posiciones(ruta):
    """posiciones.csv: (jugador, primera temporada) -> lista de posiciones naturales (la primera es la principal)."""
    pos = {}
    if not os.path.exists(ruta):
        return pos
    with open(ruta, encoding="utf-8-sig", newline="") as f:
        for fila in csv.DictReader(f, delimiter=";"):
            lista = [x for x in (fila.get("Posiciones") or "").upper().replace(",", " ").split() if x in ROLES_VALIDOS]
            if lista:
                pos[(fila["Jugador"].strip(), int(fila["Primera temporada"]))] = list(dict.fromkeys(lista))
    return pos


def main(xlsx, salida, ruta_csv=None):
    carpeta = os.path.dirname(os.path.abspath(salida))
    ruta_csv = ruta_csv or os.path.join(carpeta, "valoraciones.csv")
    ruta_web = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datos_web.csv")
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)

    pos_ficha = {}
    for r in wb["Jugadores"].iter_rows(min_row=2, values_only=True):
        if r[0]:
            pos_ficha[(r[0], r[2])] = r[1]

    filas, nacimientos = [], defaultdict(set)
    for r in wb["Temporadas"].iter_rows(min_row=2, values_only=True):
        nombre, anio, pos, nac = r[2], r[1], r[3], r[4]
        if not nombre or not anio:
            continue
        nombre = nombre.strip()
        if (nombre, int(anio)) in RENOMBRES_ANIO:
            filas.append((RENOMBRES_ANIO[(nombre, int(anio))], int(anio), pos, nac, False, candidatos_excel(r)))
            continue
        filas.append((RENOMBRES.get(nombre, nombre), int(anio), pos, nac, nombre in RENOMBRES, candidatos_excel(r)))
        if nac:
            nacimientos[nombre].add(nac)

    temporadas, posiciones, nac_de = defaultdict(dict), defaultdict(Counter), {}
    for nombre, anio, pos, nac, renombrado, cands in filas:
        if renombrado and len(nacimientos[nombre]) == 1:
            nac = next(iter(nacimientos[nombre]))
        clave = (nombre, nac)
        temporadas[clave].setdefault(anio, []).extend(cands)
        if pos:
            posiciones[clave][pos] += 1
        nac_de[clave] = nac

    # Datos de la web
    por_anio = defaultdict(set)
    for (nombre, _), anios in temporadas.items():
        for anio in anios:
            por_anio[anio].add(nombre)
    clave_por_nombre_anio = {(n, a): k for k, anios in temporadas.items() for a in anios for n in [k[0]]}
    sin_match = 0
    for w in leer_web(ruta_web):
        n = emparejar(w["nombre"], w["anio"], por_anio)
        if not n:
            sin_match += 1
            continue
        temporadas[clave_por_nombre_anio[(n, w["anio"])]][w["anio"]].append(w)

    unidos = {(k, a): unir(c) for k, anios in temporadas.items() for a, c in anios.items()}
    maxpj, maxtit = defaultdict(int), defaultdict(int)
    for (k, a), d in unidos.items():
        if d:
            maxpj[a] = max(maxpj[a], d["pj"])
            maxtit[a] = max(maxtit[a], d["tit"])

    ajustes = leer_ajustes(ruta_csv)
    pos_finas = leer_posiciones(os.path.join(os.path.dirname(os.path.abspath(__file__)), "posiciones.csv"))
    jugadores, filas_csv = [], []
    for clave, anios in temporadas.items():
        nombre, nac = clave
        if posiciones[clave]:
            pos = posiciones[clave].most_common(1)[0][0]
        else:
            pos = pos_ficha.get(clave) or POSICIONES_MANUALES.get(nombre) or "COM"
        nacio = None
        if nac:
            try:
                nacio = int(str(nac)[:4])
            except ValueError:
                pass
        la, lv, ls = [], [], []
        for anio in sorted(anios):
            d = unidos[(clave, anio)]
            edad = anio - nacio if nacio else None
            base, stats, justif, r = calcular(nombre, anio, pos, d, maxpj[anio], maxtit[anio], edad)
            ajuste = ajustes.get((nombre, anio), 0)
            final = max(MINIMO, min(MAXIMO, base + ajuste))
            if ajuste:
                stats = [max(20, min(99, s + ajuste)) for s in stats]
            la.append(anio)
            lv.append(final)
            ls.append(stats)
            filas_csv.append([nombre, anio, r, final, *stats, justif,
                              d["pj"] if d else "", d["tit"] if d else "", d["g"] if d else "",
                              (d["a"] if d and d["a"] is not None else ""), " + ".join(d["fuentes"]) if d else "",
                              base, f"{ajuste:+d}" if ajuste else ""])
        q = pos_finas.get((nombre, la[0])) or POS_DEFECTO[pos]
        jugadores.append({"n": nombre, "p": pos, "q": q, "a": la, "v": lv, "s": ls})

    jugadores.sort(key=lambda j: j["n"])
    with open(salida, "w", encoding="utf-8") as f:
        f.write("// Generado automáticamente con herramientas/generar_datos.py\n")
        f.write("// p: línea (ARQ, DEF, MED, DEL) · q: posiciones naturales (la 1ª es la principal) · a: temporadas · v: media (OVR)\n")
        f.write("// s: estadísticas de cada temporada [RIT, TIR, PAS, REG, DEF, FIS] (arqueros: [EST, PAR, SAQ, REF, VEL, POS])\n")
        f.write("const JUGADORES = ")
        json.dump(jugadores, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    filas_csv.sort(key=lambda x: (x[0], x[1]))
    encabezado = ["Jugador", "Año", "Posición", "Media (OVR)", "RIT", "TIR", "PAS", "REG", "DEF", "FIS",
                  "Justificación", "PJ", "Titular", "Goles", "Asist", "Fuentes", "Base", "Ajuste"]
    try:
        with open(ruta_csv, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(encabezado)
            w.writerows(filas_csv)
    except PermissionError:
        print(f"No pude actualizar {ruta_csv}: cerralo en Excel y volvé a correr el script.")

    print(f"{len(jugadores)} jugadores -> {salida}")
    print(f"{len(filas_csv)} cartas -> {ruta_csv} ({len(ajustes)} ajustes manuales; {sin_match} filas web sin emparejar)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "datos.js", sys.argv[3] if len(sys.argv) > 3 else None)
