"""Cómo se hace: tres números de focos, 1, 2 y 3, y junto a cada uno lo que pasa en ese paso. Dos cafés, porque se
platica; un celular con su negocio adentro, porque se ve funcionando; una lista palomeada, porque se queda instalado.

    SOMA_3D=<salida> python pasos.py <ancha|alta> [--prof] [--borrador]

Un color y una luz, como los demás lugares (lugares.py). En compu los tres están parados en la mesa; en teléfono, cada
uno en su repisa y a su derecha la pared limpia, que ahí va el texto. Salen dos fotos iguales, una apagada y otra
prendida, y en set.json dónde quedó cada foco y en qué orden se prende: la página las mezcla foco por foco
(src/web/motor/foto.js). Las alista pasos_hojas.py."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from base import PROF, Set, azar
from cosas import utileria

ALTA = 'alta' in sys.argv
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
LETRA = os.path.join(RAIZ, 'src', 'web', 'letra', 'soma-orbita.woff2')
hexa = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
S = Set('pasos-' + ('alta' if ALTA else 'ancha'), *((1200, 2200) if ALTA else (2800, 1400)), muestras=56, fondo=(0.30, 0.28, 0.32), luz_fondo=0.20)
r = azar(8)
c = utileria(S, r)
VIOLETA = hexa('#7610c6' if ALTA else '#5c0fc4')  # en la pared le pega más la luz de arriba, que es fría
ALTO, GRUESO = 6.0, 0.95  # los números se arman a este tamaño y luego se escalan

# ── Los números: la letra de Soma, en contornos ──
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

fuente = TTFont(LETRA)
juego = fuente.getGlyphSet()


def contorno(letra):
    p = DecomposingRecordingPen(juego); juego[fuente.getBestCmap()[ord(letra)]].draw(p)
    partes, a = [], None
    for op, q in p.value:
        if op == 'moveTo': a = q[0]; sale = [a]; partes.append(sale)
        elif op == 'lineTo': a = q[0]; sale.append(a)
        elif op == 'qCurveTo':
            q = list(q)
            for i, k in enumerate(q[:-1]):
                fin = q[-1] if i == len(q) - 2 else ((k[0] + q[i + 1][0]) / 2, (k[1] + q[i + 1][1]) / 2)
                for t in [n / 7 for n in range(1, 8)]: sale.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * k[j] + t * t * fin[j] for j in (0, 1)))
                a = fin
        elif op == 'curveTo':
            for t in [n / 14 for n in range(1, 15)]: sale.append(tuple((1 - t) ** 3 * a[j] + 3 * t * (1 - t) ** 2 * q[0][j] + 3 * t * t * (1 - t) * q[1][j] + t ** 3 * q[2][j] for j in (0, 1)))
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
pintura = S.mat('pintura', (0.90, 0.23, 0.022), rug=0.30, relieve=(6, 0.10), Coat_Weight=0.5, Coat_Roughness=0.12)
blanco = S.mat('blanco', (0.82, 0.78, 0.72), rug=0.38, relieve=(9, 0.10), Coat_Weight=0.2)
casquillo = S.mat('casquillo', (0.74, 0.62, 0.40), metal=1, rug=0.30)
foco_no = S.mat('foco', (0.92, 0.84, 0.70), rug=0.10, Subsurface_Weight=0.6, Subsurface_Scale=0.10, Coat_Weight=1.0, Coat_Roughness=0.03)
foco_si = S.brilla('foco-si', (1.0, 0.52, 0.17), 15)


def numero(letra, x, y, z, k):
    """Un letrero de focos parado en (x, y, z), de `k` veces su tamaño. Devuelve sus focos y sus orillas."""
    ps = contorno(letra); n = len(ps); piezas = []
    # hacia afuera de la orilla, cuidando las esquinas
    a, b = np.roll(ps, 1, 0) - ps, np.roll(ps, -1, 0) - ps
    na, nb = np.stack([-a[:, 1], a[:, 0]], 1), np.stack([b[:, 1], -b[:, 0]], 1)
    na, nb = na / np.linalg.norm(na, axis=1, keepdims=True), nb / np.linalg.norm(nb, axis=1, keepdims=True)
    m = na + nb; m = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-6); m = m / np.maximum(np.sum(m * na, 1, keepdims=True), 0.5)
    f, t = -GRUESO / 2, GRUESO / 2
    # caja: pared de afuera, la orilla redondeada de enfrente y la pared de adentro
    capas = [(0.09, t, 0), (0.09, f + 0.04, 0), (0.078, f + 0.012, 0), (0.05, f, 0), (0.022, f, 0), (0.002, f + 0.012, 0), (0.0, f + 0.04, 0), (0.0, f + 0.42, 1)]
    v = [(ps[i][0] + m[i][0] * q, yy, ps[i][1] + m[i][1] * q) for q, yy, _ in capas for i in range(n)]
    me = bpy.data.meshes.new('caja'); me.from_pydata(v, [], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(capas) - 1) for i in range(n)])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38))
    o = S._pon('caja', me, pintura, (0, 0, 0.09)); o.data.materials.append(blanco); piezas.append(o)
    for p in o.data.polygons: p.material_index = 1 if p.index >= (len(capas) - 2) * n else 0
    for yy, mat in ((f + 0.40, blanco), (t, pintura)):
        cu = bpy.data.curves.new('cara', 'CURVE'); cu.dimensions, cu.fill_mode, cu.extrude = '2D', 'BOTH', 0.01
        s = cu.splines.new('POLY'); s.points.add(n - 1); s.use_cyclic_u = True
        for q, (px, pz) in zip(s.points, ps): q.co = (px, pz, 0, 1)
        piezas.append(S._pon('cara', cu, mat, (0, yy, 0.09), (90, 0, 0)))
    sale = []
    for px, pz, orden in focos_de(letra):
        q = (px, f + 0.40, pz + 0.09)
        piezas.append(S.torno('casquillo', [(0.0001, 0), (0.13, 0), (0.13, 0.05), (0.10, 0.07), (0.10, 0.15), (0.0001, 0.15)], casquillo, q, 24, (90, 0, 0)))
        g = S.torno('foco', [(0.075, 0.13), (0.10, 0.19)] + [(0.165 * math.sin(e), 0.335 - 0.165 * math.cos(e)) for e in [math.pi * (0.24 + 0.76 * i / 14) for i in range(15)]][:-1] + [(0.0001, 0.50)], foco_no, q, 28, (90, 0, 0))
        piezas.append(g); sale.append((g, (x + q[0] * k, y + (q[1] - 0.335) * k, z + q[2] * k), orden))
    e = bpy.data.objects.new('numero', None); S.s.collection.objects.link(e)
    for p in piezas: p.parent = e
    e.location, e.scale = (x, y, z), (k, k, k)
    return sale, (x + (ps[:, 0].min() - 0.09) * k, x + (ps[:, 0].max() + 0.09) * k)


# ── Lo de cada paso ──
def pinta(nombre, im):
    p = os.path.join(S.dir, nombre + '.png'); im.save(p); return p


def ttf():
    p = os.path.join(S.dir, 'orbita.ttf')
    if not os.path.exists(p): f = TTFont(LETRA); f.flavor = None; f.save(p)
    return p


def cuadro(nombre, esquinas, ruta, rug=0.6):
    """Una imagen puesta en cuatro esquinas (desde arriba a la izquierda, como el reloj)."""
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(p) for p in esquinas], [], [(3, 2, 1, 0)])
    uv = me.uv_layers.new()
    for li, vi in zip(me.polygons[0].loop_indices, me.polygons[0].vertices): uv.data[li].uv = ((0, 1), (1, 1), (1, 0), (0, 0))[vi]
    m = bpy.data.materials.new(nombre); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(ruta)
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rug
    return S._pon(nombre, me, m)


def demo():
    """Lo que se ve en el celular: el negocio de quien visita, ya funcionando."""
    im = Image.new('RGB', (600, 1240), (255, 198, 41)); d = ImageDraw.Draw(im); T = lambda n: ImageFont.truetype(ttf(), n); n = (24, 16, 6)
    d.text((54, 132), 'Su', font=T(118), fill=n); d.text((54, 244), 'negocio', font=T(118), fill=n)
    for i, h in enumerate((150, 210, 180, 290, 250, 360)):
        d.rounded_rectangle((52 + i * 85, 880 - h, 52 + i * 85 + 66, 880), 16, fill=n if i < 5 else (10, 75, 255))
    d.text((52, 940), 'Hoy', font=T(62), fill=n); d.text((52, 1010), '$7,480', font=T(140), fill=n)
    return pinta('demo', im)


def lista():
    """Tres cosas y sus tres palomas, hechas con plumón."""
    im = Image.new('RGB', (900, 1160), (250, 248, 242)); d = ImageDraw.Draw(im); f = ImageFont.truetype(ttf(), 118)
    for i, t in enumerate(('puesto', 'enseñado', 'andando')):
        y = 250 + i * 290
        d.rounded_rectangle((80, y, 210, y + 130), 22, outline=(24, 22, 30), width=11)
        d.text((262, y - 8), t, font=f, fill=(24, 22, 30))
        ps = [(100, y + 62), (142, y + 112), (252, y - 46)]
        for (x0, y0), (x1, y1) in zip(ps, ps[1:]):
            for k in range(60):
                x, z = x0 + (x1 - x0) * k / 59, y0 + (y1 - y0) * k / 59; d.ellipse((x - 17, z - 17, x + 17, z + 17), fill=(10, 75, 255))
    return pinta('lista', im)


def tabla(x, y, z, k, gira_):
    """La tabla con clip, recargada hacia atrás."""
    ma, me_ = S.mat('fibra', (0.30, 0.135, 0.050), rug=0.55, relieve=(40, 0.15), varia=0.2), c.cepillado
    a, b, t = 1.62, 2.16, math.radians(15)
    e = bpy.data.objects.new('tabla', None); S.s.collection.objects.link(e)
    ps = [S.caja('fibra', (a, 0.075, b), (0, 0, b / 2), ma, radio=0.10, pasos=5), S.caja('clip', (0.74, 0.10, 0.20), (0, -0.075, b - 0.13), me_, radio=0.04, pasos=4),
          c.alambre('clip-a', [(-0.20, -0.09, b - 0.06), (-0.20, -0.10, b + 0.10), (0, -0.10, b + 0.17), (0.20, -0.10, b + 0.10), (0.20, -0.09, b - 0.06)], 0.030, me_)]
    p = cuadro('papel', [(-a / 2 + 0.10, -0.046, b - 0.16), (a / 2 - 0.10, -0.046, b - 0.16), (a / 2 - 0.10, -0.046, 0.12), (-a / 2 + 0.10, -0.046, 0.12)], lista(), rug=0.75)
    for q in (*ps, p): q.parent = e
    e.location, e.rotation_euler, e.scale = (x, y, z), (-t, 0, math.radians(gira_)), (k, k, k)


def mueve(antes, x, y, z, k=1.0, giro=0):
    """Lo que se acaba de poner con la utilería, a su lugar."""
    e = bpy.data.objects.new('grupo', None); S.s.collection.objects.link(e)
    for o in [o for o in bpy.data.objects if o not in antes and o is not e and o.parent is None]: o.parent = e
    e.location, e.scale, e.rotation_euler = (x, y, z), (k, k, k), (0, 0, math.radians(giro))
    return e


def cafes(x, y, z, k):
    a = set(bpy.data.objects); c.taza(-0.92, 0.30, 0.86); c.taza(0.98, -0.42, 0.86); mueve(a, x, y, z, k)


pantallas = []


def celular(x, y, z, k, gira_):
    a = set(bpy.data.objects); es = c.celular('pro17', 0, 0, 13, gira_, hexa('#23242b'), (1, 0.76, 0.2), 0); e = mueve(a, x, y, z, k)
    bpy.context.view_layer.update()
    es = [e.matrix_world @ __import__('mathutils').Vector(p) for p in es]
    demo(); pantallas.append(es)  # la imagen se pone al final (pasos_hojas.py): pintada por la cámara se le apaga el amarillo


todos, orillas = [], []
muro = S.mat('muro', VIOLETA, rug=0.86, relieve=(2.4, 0.05))
barra = S.mat('barra', tuple(min(1, v * 1.06) for v in VIOLETA), rug=0.62, relieve=(1.6, 0.012), Specular_IOR_Level=0.3)
if ALTA:
    # tres repisas en la pared; a la derecha de cada una, nada
    K, PASO, Z0 = 0.545, 4.85, 1.36
    S.caja('muro', (90, 0.4, 90), (0, 1.35, 0), muro, radio=0)
    for i, n in enumerate('123'):
        z = Z0 - PASO * i
        S.caja('repisa', (6.6, 2.3, 0.26), (-4.69, 0.25, z - 0.13), barra, radio=0.07, pasos=5)
        f, o = numero(n, (-4.35, -4.18, -4.18)[i], 0.42, z, K); todos += [(i + 1, *q) for q in f]; orillas.append((*o, z))
    cafes(-2.45, -0.20, Z0, 0.50); celular(-2.28, -0.30, Z0 - PASO, 0.66, -9); tabla(-2.18, -0.32, Z0 - PASO * 2, 0.74, -7)
    S.camara((0, -52, 0.9), (0, 0, 0.45), lente=100, enfoque=(-3.4, -0.2, 0.9), f=8)
    bpy.context.view_layer.update()
else:
    K, PASO, X0 = 0.80, 5.19, -7.96  # de orilla a orilla: cada texto empieza donde empieza su número
    S.caja('muro', (120, 0.4, 60), (0, 5.4, 20), muro, radio=0)
    S.caja('barra', (120, 60, 1.2), (0, -24.6, -0.6), barra, radio=0.16, pasos=6)
    X = [X0 + PASO * i for i in range(3)]
    for i, n in enumerate('123'):
        f, o = numero(n, X[i] - (contorno(n)[:, 0].min() - 0.09) * K, 0.6, 0, K); todos += [(i + 1, *q) for q in f]; orillas.append((*o, 0))
    cafes(orillas[0][1] + 1.42, -0.75, 0, 0.74); celular(orillas[1][1] + 0.55, -0.80, 0, 0.76, -10); tabla(orillas[2][1] + 0.72, -0.75, 0, 1.0, -8)
    S.camara((0, -30, 3.7), (0, 0, 2.3), lente=52, enfoque=(0, 0.2, 2.4), f=6.3)
print(f'{len(todos)} focos', flush=True)

# ── La luz: la misma de los otros lugares, de arriba a la derecha. Apagado, apenas para que se adivinen ──
luces = [S.luz('sol', (13, -12, 16) if not ALTA else (16, -20, 22), (-0.8, 0, 1.4), 2.6, 4300 if not ALTA else 9000, (1, 0.955, 0.90)), S.luz('techo', (-3, -3, 15) if not ALTA else (-4, -8, 24), (-1, 0.5, 0), 14, 720 if not ALTA else 900, (0.92, 0.94, 1.0)),
         S.luz('frente', (-12, -16, 6), (-1, 0, 2.2), 8, 430 if not ALTA else 1100, (0.94, 0.95, 1.0))]
llenas = [q.data.energy for q in luces]


def enciende(si):
    for q, e, k in zip(luces, llenas, (0.045, 0.16, 0.24)): q.data.energy = e * (1 if si else k)
    S.s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.20 if si else 0.07
    for _, g, *_ in todos: g.data.materials[0] = foco_si if si else foco_no


if ALTA:
    # que el borde de las repisas quede donde toca en la pantalla: la foto llena un teléfono de 390 × 664
    S.encaja([(-6.05, 0, 10.2), (5.95, 0, 10.2), (5.95, 0, -11.8), (-6.05, 0, -11.8)], (0, 0, 1, 1))
S.rango, S.fino = ((48, 56) if ALTA else (28.0, 38.0)), 2
enciende(False)
if '--prendida' not in sys.argv: S.foto('apagada')
if not PROF:
    enciende(True)
    # lo que se les sale a los focos y le pega a la pared y a la mesa
    for i, (a, b, z) in enumerate(orillas):
        x = (a + b) / 2
        S.luz('halo', (x, 0.95 if ALTA else 1.15, z + 3.2 * K), (x, 9, z + 3.2 * K), 2.4 * K, 62 if ALTA else 420, (1.0, 0.46, 0.15), alto=5.0 * K)
    S.foto('prendida')
px = lambda p: [round(v / d, 5) for v, d in zip(S.px(p), (S.W, S.H))]
S.guarda(pantalla=[px(p) for p in pantallas[0]], focos=[[n, *px(q), round(o, 4)] for n, _, q, o in todos], numeros=[[*[px((v, 0.2, z))[0] for v in (a, b)], px((a, 0.2, z + ALTO * K))[1], px((a, 0.2, z))[1]] for a, b, z in orillas])
