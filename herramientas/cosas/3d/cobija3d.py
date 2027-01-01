"""«Sueño»: el señor dormido en su mostrador, tapado con la cobija de tigre. cobija3d.py <fotos|capas> <escala> <muestras> <salida> f1,f2,…
0-47 respiran los dos (se repite) · desde 100 suena el celular y el que abre el ojo es el tigre."""
import math
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('SOMA_3D', os.path.join(AQUI, 'sale'))
sys.path.insert(0, os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'), '..', '3d'))
sys.path.insert(0, AQUI)
import bpy
import numpy as np
from mathutils import Vector

import base
import capas as capas_
from cobija_sim import BORDE, CUERPO
from muneco import TINTAS, en, revol, vacio
from npc import Gente
from papel import lineal, malla

MODO, MU, SAL = sys.argv[1], int(sys.argv[3]), sys.argv[4]
base.ESCALA = float(sys.argv[2])
ALTO = int(os.environ.get('ALTO', 1350))
S = base.Set('cobija', 1080, ALTO, MU, fondo=(0.34, 0.12, 0.24), luz_fondo=0.34, look=os.environ.get('LOOK', 'AgX - Punchy'))
S.s.cycles.seed = 4
S.dir = os.environ['SOMA_3D']
G = Gente(S, 9)
r = np.random.default_rng(3)
col, rad = S.s.collection, math.radians
T_ = {k: lineal(*q) for k, q in TINTAS.items()}
globals().update(capas_.arma(S, G, r, T_, AQUI))
DECO = os.path.join(AQUI, 'deco')


# ── la cobija ──
def sube(P, k):
    """Más puntos, pasando suave por los que ya hay."""
    for eje in (0, 1):
        P = np.moveaxis(P, eje, 0)
        n = len(P)
        t = np.linspace(0, n - 1, (n - 1) * k + 1)
        i = np.clip(t.astype(int), 0, n - 2)
        f = (t - i)[:, None, None]
        a, b, c, d = P[np.clip(i - 1, 0, n - 1)], P[i], P[i + 1], P[np.clip(i + 2, 0, n - 1)]
        P = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
        P = np.moveaxis(P, 0, eje)
    return P


def plancha(P):
    """Lo que cuelga se acomoda parejo, con dos ondas suaves: así se lee lo que escribió la cola."""
    ny, nx, _ = P.shape
    u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny))
    fila = np.argmax(P[:, :, 2] < 0.02, axis=0).astype(float)  # en qué renglón se dobla en la orilla
    k = np.ones(21) / 21
    fila = np.convolve(np.pad(fila, 10, 'edge'), k, 'valid') / (ny - 1)
    L = ANCHO * 1760 / 2400
    baja = (v - fila[None]) * L
    onda = 0.5 + 0.5 * np.sin(u * 5.2 + 0.7)
    I = np.dstack([0.08 + u * ANCHO * 0.492, BORDE - 0.13 - 0.16 * onda * np.clip(baja / 2.4, 0, 1), 0.06 - np.maximum(baja, 0) * 0.995])
    w = np.clip((baja + 0.10) / 0.55, 0, 1)
    w = (w * w * (3 - 2 * w))[..., None]
    # arriba también se emparejan un poco los lados, para que la cara no salga chueca
    X = P.copy()
    X[:, :, 0] = P[:, :, 0] * 0.35 + (0.08 + u * ANCHO * 0.492) * 0.65
    return X * (1 - w) + I * w


_d = np.load(os.path.join(AQUI, 'tela', 'cobija.npz'))
ANCHO = float(_d['ancho'])
COB = sube(plancha(_d['v']), 3)
FY, FX, _ = COB.shape
im = [bpy.data.images.load(os.path.join(DECO, f'cobija-{k}.png')) for k in (0, 1)]
IW, IH = im[0].size
PX = []
for i_ in im:
    p = np.zeros(IW * IH * 4, np.float32)
    i_.pixels.foreach_get(p)
    PX.append(p.reshape(IH, IW, 4)[::-1, :, :3])  # el renglón de arriba primero
def viva(c):  # la foto deslava un poco los colores: se tejen más encendidos
    g = c @ np.array((0.2126, 0.7152, 0.0722), np.float32)
    c = np.clip(g[..., None] + (c - g[..., None]) * float(os.environ.get('VIVO', 1.48)), 0, 1)
    c[..., 2] *= 0.72  # el naranja, naranja: la luz se lo llevaba a salmón
    return c * float(os.environ.get('OSC', 0.70))


srgb = lambda c: np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0.04045) + 0.055) / 1.055) ** 2.4)


def normales(P):
    a, b = np.gradient(P, axis=1), np.gradient(P, axis=0)
    n = np.cross(b, a)
    n /= np.linalg.norm(n, axis=2)[..., None] + 1e-9
    return n if n[FY // 3, FX // 2, 2] > 0 else -n


NOR = normales(COB)
COB = COB + NOR * 0.05  # que no la cruce la orilla del mostrador
u, v = np.meshgrid(np.linspace(0, 1, FX), np.linspace(0, 1, FY))
PANZA = np.exp(-(((u - 0.5) / 0.20) ** 2 + ((v - 0.24) / 0.26) ** 2))[..., None]
mt = S.mat('tejido', (1, 1, 1), rug=0.9)
nt = mt.node_tree
tx = nt.nodes.new('ShaderNodeTexImage')
tx.image = im[0]
nt.links.new(tx.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
nt.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0.3
PISO = malla('cobija', COB, mt, col)
m = PISO.modifiers.new('grueso', 'SOLIDIFY')
m.thickness, m.offset = 0.05, -1
N = int(os.environ.get('PELOS', 200000))
hu, hv = r.uniform(0.037, 0.963, N), r.uniform(0.05, 0.95, N)
CO = [viva(srgb(p[np.clip((hv * IH).astype(int), 0, IH - 1), np.clip((hu * IW).astype(int), 0, IW - 1)])) * r.normal(1, 0.10, N)[:, None].clip(0.6, 1.4) for p in PX]
LAR = r.uniform(0.040, 0.066, N)
RU = r.normal(size=(N, 3))
if N:
    hc = bpy.data.hair_curves.new('pelo')
    hc.add_curves([4] * N)
    ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT')
    ra.data.foreach_set('value', np.tile(np.array([1, 0.95, 0.75, 0.25]) * 0.0075, N).astype(np.float32))
    hc.attributes.new('tinte', 'FLOAT_COLOR', 'CURVE')
    mp = bpy.data.materials.new('pelo')
    nt = mp.node_tree
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'tinte'
    b = nt.nodes['Principled BSDF']
    nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.62
    b.inputs['Sheen Weight'].default_value, b.inputs['Sheen Roughness'].default_value = 0.25, 0.4
    hc.materials.append(mp)
    PELO = bpy.data.objects.new('pelo', hc)
    col.objects.link(PELO)


def en_la_tela(P, hu, hv):
    x, y = hu * (FX - 1), hv * (FY - 1)
    i, j = np.clip(x.astype(int), 0, FX - 2), np.clip(y.astype(int), 0, FY - 2)
    a, b = (x - i)[:, None], (y - j)[:, None]
    return (P[j, i] * (1 - a) + P[j, i + 1] * a) * (1 - b) + (P[j + 1, i] * (1 - a) + P[j + 1, i + 1] * a) * b


def cobija(resp, ojo):
    P = COB + NOR * PANZA * 0.085 * resp + np.array((0, 0, 0.05)) * PANZA * resp
    PISO.data.vertices.foreach_set('co', P.astype(np.float32).ravel())
    PISO.data.update()
    tx.image = im[ojo]
    if not N:
        return
    Q, M = en_la_tela(P, hu, hv), en_la_tela(NOR, hu, hv)
    cae = np.gradient(P, axis=0)
    cae = en_la_tela(cae / (np.linalg.norm(cae, axis=2)[..., None] + 1e-9), hu, hv)
    X = np.zeros((N, 4, 3))
    X[:, 0] = Q
    for k in range(1, 4):
        d = M * (1.0 - 0.16 * k) + cae * 0.24 * k + RU * 0.26
        X[:, k] = X[:, k - 1] + d / np.linalg.norm(d, axis=1)[:, None] * (LAR / 3)[:, None]
    hc.attributes['position'].data.foreach_set('vector', X.astype(np.float32).ravel())
    hc.attributes['tinte'].data.foreach_set('color', np.c_[CO[ojo], np.ones(N)].astype(np.float32).ravel())
    hc.update_tag()


# ── él ──
CAB = vacio('cabeza', None, (-4.28, -0.10, 0.92))
with en(CAB):
    G.bola((0, 0, 0), 0.82, G.pap('c2', (0.0, 0.08, 1.0, 0.46), tono=1.12, arruga=0.25, clara=0.42), 0.8, n=40, giro=14)
    G.bola((0.42, -0.58, 0.02), 0.20, G.pap('c2', (0.1, 0.1, 0.5, 0.4), tono=1.1, arruga=0.25, clara=0.42), 0.8, n=20, giro=3)  # la oreja
ciru = S.mat('fieltro', T_['CIRUELA'], rug=0.95, relieve=(22, 0.10))
ciru.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0.12
SOM = vacio('sombrero', None, (-4.34, -0.16, 1.44))
with en(SOM):
    a = np.linspace(0, 2 * np.pi, 73)[None]
    pf = np.array([(0.001, 0.86), (0.30, 0.80), (0.52, 0.84), (0.60, 0.74), (0.64, 0.30), (0.66, 0.06), (0.74, 0.01), (1.06, 0.03), (1.24, 0.09), (1.25, 0.06), (1.06, -0.01), (0.72, -0.04), (0.60, 0.02)])
    rr, hh = pf[:, :1], pf[:, 1:]
    hun = 0.20 * np.exp(-(np.cos(a) / 0.34) ** 2) * (hh > 0.72)  # el pellizco de la copa
    malla('sombrero', np.dstack([rr * np.cos(a) * 1.06, rr * np.sin(a), hh - hun + 0.10 * np.sin(a) ** 2 * (rr > 0.9)]), ciru, col)
    malla('cinta', np.dstack([0.668 * np.cos(a) * 1.06 * np.ones((3, 1)), 0.668 * np.sin(a) * np.ones((3, 1)), np.array([[0.30], [0.18], [0.07]]) * np.ones_like(a)]), S.mat('cinta', T_['BERM'], rug=0.5), col)
SOM.rotation_euler = (rad(13), rad(-9), rad(8))
# los pies, con calcetines rotos
cal = S.textura(S.mat('calcetin', (1, 1, 1), rug=0.95, relieve=(30, 0.2)), os.path.join(DECO, 'pij-S.png'))
PIES = []
for s, (y, gx) in enumerate(((-0.05, -10), (0.86, 12))):
    v_ = vacio('pie', None, (3.42 + 0.34 * s, y, 0.44 + 0.06 * s))
    with en(v_):
        t = np.linspace(0, 2 * np.pi, 41)[None]
        h = np.array([(0.0, 0.34), (0.25, 0.33), (0.5, 0.35), (0.68, 0.40), (0.80, 0.42)])
        cu = np.array([(0, 0), (0.24, 0.0), (0.46, 0.05), (0.66, 0.18), (0.76, 0.42), (0.80, 0.70), (0.80, 0.98), (0.78, 1.20), (0.76, 1.34)])
        ra_ = np.array([0.30, 0.30, 0.31, 0.34, 0.33, 0.31, 0.30, 0.26, 0.02])
        tg = np.gradient(cu, axis=0)
        tg /= np.linalg.norm(tg, axis=1)[:, None]
        nn = np.c_[-tg[:, 1], tg[:, 0]]
        P = np.zeros((9, 41, 3))
        for k in range(9):
            P[k, :, 0] = cu[k, 0] + nn[k, 0] * ra_[k] * np.cos(t[0])
            P[k, :, 2] = cu[k, 1] + nn[k, 1] * ra_[k] * np.cos(t[0])
            P[k, :, 1] = ra_[k] * 0.86 * np.sin(t[0])
        o = malla('calcetin', P, cal, col)
        w = o.modifiers.new('s', 'SUBSURF')
        w.levels = w.render_levels = 2
        if s == 0:  # el dedo que se le salió
            G.bola((0.58, -0.10, 1.26), 0.15, G.pap('c2', (0.1, 0.1, 0.4, 0.3), tono=1.1, arruga=0.2, clara=0.42), 0.5, n=18)
    v_.rotation_euler = (rad(gx), rad(8), rad(-6 if s == 0 else 8))
    PIES.append(v_)
# la almohada: un costal
cos_ = S.mat('costal', lineal(214, 176, 124), rug=0.95, relieve=(34, 0.35))
u_, v__ = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(-1, 1, 28))
inf = np.sqrt(np.clip((1 - np.abs(u_) ** 3) * (1 - np.abs(v__) ** 3), 0, 1))
for s in (1, -1):
    COS_ = malla('costal', np.dstack([-4.45 + u_ * 1.15 * (1 - 0.06 * (1 - v__ ** 2)), 0.25 + v__ * 1.1, 0.34 + s * 0.34 * inf * (1 + 0.1 * np.sin(u_ * 7 + v__ * 3))]), cos_, col)

# ── el mostrador y la pared, los mismos del celular ──
mad = S.mat('mad', lineal(34, 104, 88), rug=0.38, relieve=(2.4, 0.10, (0.25, 5, 5)))
S.caja('barra', (60, 9, 0.42), (0, BORDE + 4.44, -0.21), mad, radio=0.07)
fr = S.mat('frente', lineal(26, 80, 68), rug=0.6, relieve=(3, 0.10, (5, 5, 0.25)))
for k in range(34):
    S.caja('tabla', (1.16, 0.3, 7), (-20 + k * 1.2, BORDE + 0.42, -3.95), fr, radio=0.05, pasos=3)
malla('pared', np.array([[(-40, 6.2, 24), (40, 6.2, 24)], [(-40, 6.2, -24), (40, 6.2, -24)]], float), S.mat('muro', lineal(92, 30, 74), rug=0.95, relieve=(2.4, 0.16)), col)
S.luz('key', (-8, -22, 17), (0, 0, 0.6), 3.0, 2900, lineal(255, 226, 190), abre=42)
S.luz('relleno', (10, -22, 4), (0, 0, 0), 8, 640, lineal(226, 170, 232))
S.camara((-0.6, -44, 11.4), (-0.35, 0, 0.95), float(os.environ.get('LENTE', 118)))

for o in bpy.data.objects:
    o.pass_index = 0
for o in [PISO] + ([PELO] if N else []):
    o.pass_index = 1
for o in [x for v_ in [CAB, SOM] + PIES for x in v_.children_recursive] + [o for o in bpy.data.objects if o.name.startswith('costal')]:
    o.pass_index = 2


for o in [CAB, SOM] + PIES:
    o['x0'] = o.location.x


def escena(f):
    w = 2 * math.pi * f / 48
    b = math.sin(w)
    ojo = int(104 <= f < 128)
    tie = (0.035 if f % 4 < 2 else -0.035) if 99 < f < 104 else 0  # suena el celular y tiembla todo
    for o in [CAB, SOM] + PIES:
        o.location.x = o['x0'] + tie
    PISO.location.x = tie
    if N:
        PELO.location.x = tie
    cobija(b, ojo)
    SOM.location.z, SOM.rotation_euler[0] = 1.44 + 0.04 * math.sin(w - 0.7), rad(13 + 2.6 * math.sin(w - 0.7))
    CAB.location.z = 0.92 + 0.012 * b
    PIES[0].rotation_euler[1] = rad(8 + (7 * math.sin((f - 30) * 0.9) if 30 <= f % 48 < 40 else 0))


if MODO == 'capas':
    vl = S.s.view_layers[0]
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_emit = True
i = S.s.render.image_settings
for f in map(int, sys.argv[5].split(',')):
    t0 = time.time()
    escena(f)
    n = os.path.join(S.dir, f'{SAL}-{f:03d}')
    if MODO == 'capas':
        i.media_type = 'MULTI_LAYER_IMAGE'
        i.file_format, i.color_depth, i.exr_codec = 'OPEN_EXR_MULTILAYER', '16', 'DWAB'
        S._render(n + '.exr', MU)
        i.media_type = 'IMAGE'
        i.file_format, i.color_depth = 'PNG', '8'
        bpy.data.images['Render Result'].save_render(n + '.png', scene=S.s)
    else:
        S._render(n + '.png', MU)
    print('cuadro', f, round(time.time() - t0, 1), 's', flush=True)
