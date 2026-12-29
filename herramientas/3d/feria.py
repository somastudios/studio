"""El 3, 2, 1: tres números gigantes de focos frente a una cortina de flecos, como en las fiestas.

    SOMA_3D=<salida> python feria.py [--borrador]

Salen dos fotos iguales, una apagada y otra prendida, y en set.json dónde quedó cada foco y en qué orden se prende.
La página las mezcla foco por foco (src/web/motor/feria.js)."""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from base import PROF, Set, azar

S = Set('feria', 2240, 1200, muestras=72, fondo=(0.24, 0.09, 0.32), luz_fondo=0.05)
r = azar(8)
ALTO, SEPARA, GRUESO = 6.0, 6.61, 0.95  # de los números, de centro a centro, y su fondo

# ── Los números: la letra de Soma, en contornos ──
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

fuente = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'web', 'letra', 'soma-orbita.woff2'))
juego = fuente.getGlyphSet()


def contorno(letra):
    p = DecomposingRecordingPen(juego); juego[fuente.getBestCmap()[ord(letra)]].draw(p)
    partes, a = [], None
    for op, q in p.value:
        if op == 'moveTo': a = q[0]; sale = [a]; partes.append(sale)
        elif op == 'lineTo': a = q[0]; sale.append(a)
        elif op == 'qCurveTo':
            q = list(q)
            for i, c in enumerate(q[:-1]):
                fin = q[-1] if i == len(q) - 2 else ((c[0] + q[i + 1][0]) / 2, (c[1] + q[i + 1][1]) / 2)
                for t in [k / 7 for k in range(1, 8)]: sale.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * c[j] + t * t * fin[j] for j in (0, 1)))
                a = fin
        elif op == 'curveTo':
            for t in [k / 14 for k in range(1, 15)]: sale.append(tuple((1 - t) ** 3 * a[j] + 3 * t * (1 - t) ** 2 * q[0][j] + 3 * t * t * (1 - t) * q[1][j] + t ** 3 * q[2][j] for j in (0, 1)))
            a = q[2]
    # el número viene en varias partes encimadas: se funden en una sola silueta
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    u = unary_union([Polygon(q).buffer(0) for q in partes]).buffer(26).buffer(-29).buffer(3)
    u = max(getattr(u, 'geoms', [u]), key=lambda q: q.area).simplify(0.6)
    ps = np.array(u.exterior.coords[:-1], 'f8'); k = ALTO / (ps[:, 1].max() - ps[:, 1].min())
    ps = (ps - [(ps[:, 0].max() + ps[:, 0].min()) / 2, ps[:, 1].min()]) * k
    area = 0.5 * np.sum(ps[:, 0] * np.roll(ps[:, 1], -1) - np.roll(ps[:, 0], -1) * ps[:, 1])
    return ps if area > 0 else ps[::-1]  # siempre en contra del reloj


# Por dónde pasa el trazo de cada número, como se escribe: ahí van los focos, a la misma distancia uno de otro
gira = lambda cx, cz, rx, rz, a, b: [(cx + rx * math.cos(math.radians(a + (b - a) * k / 60)), cz + rz * math.sin(math.radians(a + (b - a) * k / 60))) for k in range(61)]
CAMINO = {
    '3': [gira(-0.11, 4.37, 1.26, 1.13, 143, -50), [(0.10, 3.24), (-0.52, 3.24)], gira(-0.11, 1.78, 1.51, 1.27, 52, -141)],
    '2': [gira(-0.02, 4.02, 1.54, 1.44, 154, -22), [(1.02, 3.0), (-1.10, 1.12)], [(-1.70, 0.53), (1.72, 0.53)]],
    '1': [[(-0.86, 5.12), (-0.20, 5.30)], [(0.58, 5.46), (0.58, 0.50)]],
}


def focos_de(letra, cada=0.60):
    """Los focos de un número: (x, z, en qué orden se prende, de 0 a 1)."""
    sale, van = [], 0
    for tramo in CAMINO[letra]:
        d = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(tramo, tramo[1:])])]; n = max(1, round(d[-1] / cada))
        for j in range(n + 1): sale.append((float(np.interp(d[-1] * j / n, d, [p[0] for p in tramo])), float(np.interp(d[-1] * j / n, d, [p[1] for p in tramo])), van + d[-1] * j / n))
        van += d[-1] + cada
    return [(x, z, o / sale[-1][2]) for x, z, o in sale]


# ── Materiales ──
pintura = S.mat('pintura', (0.86, 0.20, 0.018), rug=0.30, relieve=(6, 0.10), Coat_Weight=0.5, Coat_Roughness=0.12)
blanco = S.mat('blanco', (0.80, 0.77, 0.72), rug=0.38, relieve=(9, 0.10), Coat_Weight=0.2)
casquillo = S.mat('casquillo', (0.74, 0.62, 0.40), metal=1, rug=0.30)
foco_no = S.mat('foco', (0.92, 0.84, 0.70), rug=0.10, Subsurface_Weight=0.6, Subsurface_Scale=0.10, Coat_Weight=1.0, Coat_Roughness=0.03)
foco_si = S.brilla('foco-si', (1.0, 0.50, 0.15), 17)


def numero(letra, x):
    ps = contorno(letra); n = len(ps)
    # hacia afuera de la orilla, cuidando las esquinas
    a, b = np.roll(ps, 1, 0) - ps, np.roll(ps, -1, 0) - ps
    na, nb = np.stack([-a[:, 1], a[:, 0]], 1), np.stack([b[:, 1], -b[:, 0]], 1)
    na, nb = na / np.linalg.norm(na, axis=1, keepdims=True), nb / np.linalg.norm(nb, axis=1, keepdims=True)
    m = na + nb; m = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6); m = m / np.maximum(np.sum(m * na, 1, keepdims=True), 0.5)
    f, t = -GRUESO / 2, GRUESO / 2
    # caja: pared de afuera, la orilla redondeada de enfrente y la pared de adentro
    capas = [(0.09, t, 0), (0.09, f + 0.04, 0), (0.078, f + 0.012, 0), (0.05, f, 0), (0.022, f, 0), (0.002, f + 0.012, 0), (0.0, f + 0.04, 0), (0.0, f + 0.42, 1)]
    v = [(ps[i][0] + m[i][0] * k, y, ps[i][1] + m[i][1] * k) for k, y, _ in capas for i in range(n)]
    me = bpy.data.meshes.new('caja'); me.from_pydata(v, [], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(capas) - 1) for i in range(n)])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38))
    o = S._pon('caja', me, pintura, (x, 0, 0.09)); o.data.materials.append(blanco)
    for p in o.data.polygons: p.material_index = 1 if p.index >= (len(capas) - 2) * n else 0
    for y, mat in ((f + 0.40, blanco), (t, pintura)):
        c = bpy.data.curves.new('cara', 'CURVE'); c.dimensions, c.fill_mode, c.extrude = '2D', 'BOTH', 0.01
        s = c.splines.new('POLY'); s.points.add(n - 1); s.use_cyclic_u = True
        for q, (px, pz) in zip(s.points, ps): q.co = (px, pz, 0, 1)
        S._pon('cara', c, mat, (x, y, 0.09), (90, 0, 0))
    sale = []
    for px, pz, orden in focos_de(letra):
        c = (x + px, f + 0.40, pz + 0.09)
        S.torno('casquillo', [(0.0001, 0), (0.13, 0), (0.13, 0.05), (0.10, 0.07), (0.10, 0.15), (0.0001, 0.15)], casquillo, c, 24, (90, 0, 0))
        g = S.torno('foco', [(0.075, 0.13), (0.10, 0.19)] + [(0.165 * math.sin(q), 0.335 - 0.165 * math.cos(q)) for q in [math.pi * (0.24 + 0.76 * k / 14) for k in range(15)]][:-1] + [(0.0001, 0.50)], foco_no, c, 28, (90, 0, 0))
        sale.append((g, (c[0], c[1] - 0.335, c[2]), orden))
    return sale


todos = [(n, *f) for n, x in ((3, -SEPARA), (2, 0), (1, SEPARA)) for f in numero(str(n), x)]
print(f'{len(todos)} focos', flush=True)

# ── La cortina de flecos metálicos ──
fleco = S.mat('fleco', (0.46, 0.055, 0.66), metal=1, rug=0.17, varia=0.35, relieve=(1.6, 0.55, (2.2, 2.2, 0.55)))
for capa, (y, n) in enumerate(((3.3, 330), (3.62, 330), (3.95, 300))):
    for i in range(n):
        x = -17 + 34 * (i + r.uniform(-0.35, 0.35)) / n; w = r.uniform(0.045, 0.075); g0, g1, g2 = r.uniform(-0.9, 0.9), r.uniform(0.2, 1.1), r.uniform(0, 6.28)
        sx, sy, fz = r.uniform(0.01, 0.06), r.uniform(0.01, 0.07), r.uniform(0.5, 1.1)
        pts = []
        for j in range(27):
            z = 11.2 - 11.2 * j / 26; k = j / 26; q = g0 + g1 * math.sin(z * fz + g2) * k ** 0.5
            cx, cy = x + sx * math.sin(z * 0.9 + g2) * k, y + sy * math.sin(z * 1.3 + g2 * 2) * k
            pts.append([(cx + s * w * math.cos(q), cy + s * w * math.sin(q), max(0.01, z)) for s in (-1, 1)])
        S.hoja('fleco', pts, fleco)
S.caja('fondo', (60, 0.3, 30), (0, 4.8, 10), S.mat('fondo', (0.020, 0.006, 0.05), rug=0.8), radio=0)
S.caja('piso', (80, 60, 1), (0, -24.5, -0.5), S.mat('piso', (0.070, 0.012, 0.120), rug=0.50, relieve=(0.9, 0.012), Specular_IOR_Level=0.26), radio=0)
# confeti que quedó de la fiesta de ayer
colores = [S.mat('confeti', q, metal=me_, rug=0.3) for q, me_ in (((0.95, 0.62, 0.16), 1), ((0.86, 0.84, 0.80), 0), ((0.86, 0.16, 0.02), 0), ((0.62, 0.30, 0.95), 1))]
for i in range(260):
    x, y = r.uniform(-14, 14), -abs(r.gauss(0, 1.5)) + 1.6
    S.hoja('confeti', [[(0.085 * a * (1 + 0.5 * (i % 3 == 0)), 0.075 * b, 0.03 * a * a * r.uniform(0.2, 1.6)) for a in (-1, 0, 1)] for b in (-1, 1)], colores[i % 4], (x, y, 0.012), (r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 360)))

# ── La luz de la sala a oscuras: apenas para que se adivinen ──
S.luz('contra', (-9, 1.5, 12), (-4, 0, 2), 5, 520, (0.80, 0.40, 1.0), alto=2)
S.luz('lado', (15, -9, 9), (0, 0, 2), 6, 620, (0.95, 0.36, 0.92))
S.luz('frente', (-10, -20, 7), (0, 0, 2.5), 9, 300, (0.62, 0.42, 1.0))

S.camara((0, -26, 2.35), (0, 0, 2.95), lente=42, enfoque=(0, -0.4, 3), f=5.6)
# los tres completos: del 21 al 79 % en una compu, y uno por pantalla en un teléfono
S.encaja([(-SEPARA, 0, 0.09), (SEPARA, 0, 0.09), (SEPARA, 0, 0.09 + ALTO), (-SEPARA, 0, 0.09 + ALTO)], (706 / 2800, 0.268, 2094 / 2800, 0.678))
S.rango, S.fino = (24.9, 28.8), 2  # de los números a la cortina, que se queda pareja
S.foto('apagada')
if not PROF:
    for _, g, *_ in todos: g.data.materials[0] = foco_si
    # lo que se les sale por atrás y le pega a la cortina
    for x in (-SEPARA, 0, SEPARA):
        S.luz('halo', (x, 0.75, 3.0), (x, 3.4, 3.2), 2.6, 460, (1.0, 0.46, 0.15), alto=5.2)
        S.luz('techo', (x, -2.2, 6.6), (x, 3.4, 6.0), 2.2, 120, (1.0, 0.46, 0.15), alto=0.6)
    S.foto('prendida')
q = {n: [f for f in todos if f[0] == n] for n in (3, 2, 1)}
S.guarda(focos=[[n, *[round(v / d, 5) for v, d in zip(S.px(c), (S.W, S.H))], round(o, 4)] for n, _, c, o in todos], numeros=[[round(S.px((x + s * 1.9, -0.45, 0))[0] / S.W, 5) for s in (-1, 1)] for x in (-SEPARA, 0, SEPARA)])
